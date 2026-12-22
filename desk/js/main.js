// Entry point: Jerry's studio. WebGL room (physically based, HDR post-processing) + the live Windows desktop
// (real DOM, placed in 3D with CSS3D and seen through the monitor's glass) + an optional path-traced photo mode.
import * as THREE from '../vendor/three.module.js';
import { CSS3DRenderer, CSS3DObject } from '../vendor/CSS3DRenderer.js';
import { EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, GTAOPass, BokehPass, OutputPass, Pass, FullScreenQuad, CopyShader, RGBELoader, RectAreaLightUniformsLib } from '../vendor/addons.js';
import { buildRoom, SCREEN } from './room.js';
import { buildCintiq, CINTIQ } from './cintiq.js';
import { buildClutter } from './clutter.js';
import { createDesktop, SCREEN_PX } from './os.js';
import { createAmbientAudio } from './audio.js';
import { lensShader } from './studio-shaders.js';

const params = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- loading screen (shows real progress within a frame of the first request: Doherty threshold) -------------
const loader = $('#loader'), loaderBar = $('#loader-bar'), loaderTxt = $('#loader-txt');
const manager = new THREE.LoadingManager();
let ready = false;
manager.onProgress = (url, done, total) => { loaderBar.style.transform = `scaleX(${(done / total).toFixed(3)})`; loaderTxt.textContent = `Loading the studio · ${done}/${total}`; };

// ---- renderer -------------------------------------------------------------------------------------------------
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x06070b, 1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.outputColorSpace = THREE.SRGBColorSpace;
RectAreaLightUniformsLib.init();

const QUALITY = {
  ultra: { dpr: 2, msaa: 4, ao: true, dof: true, bloom: true, shadows: 4096 },
  high: { dpr: 1.5, msaa: 4, ao: true, dof: false, bloom: true, shadows: 2048 },
  balanced: { dpr: 1, msaa: 2, ao: false, dof: false, bloom: true, shadows: 1024 },
};
const autoQ = params.get('q') || (matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4 ? 'balanced' : 'high');
let quality = QUALITY[autoQ] ? autoQ : 'high';

const cssRenderer = new CSS3DRenderer({ element: document.getElementById('css3d') });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.03, 90);
const room = buildRoom(scene, renderer, manager);
const cintiq = buildCintiq(scene);
const clutter = buildClutter(scene);

// ---- the Windows desktop lives in the DOM, glued onto the monitor --------------------------------------------------
const desktopEl = createDesktop();
const cssObj = new CSS3DObject(desktopEl);
// Browsers mis-hit-test elements whose CSS matrix has a tiny scale (metres -> pixels), so the DOM
// desktop lives in a twin scene that is the same world multiplied by K, viewed by a twin camera.
const K = 1000, cssScene = new THREE.Scene(), cssCam = new THREE.PerspectiveCamera();
cssObj.position.set(SCREEN.x, SCREEN.y, SCREEN.z).multiplyScalar(K);
cssObj.scale.setScalar((SCREEN.w / SCREEN_PX.w) * K);
cssScene.add(cssObj);

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const aim = (cx, cy) => { ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); };
window.screenPoint = (cx, cy) => {
  aim(cx, cy);
  const t = (SCREEN.z - ray.ray.origin.z) / ray.ray.direction.z;
  const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
  return { x: ((p.x - SCREEN.x) / SCREEN.w + 0.5) * SCREEN_PX.w, y: (0.5 - (p.y - SCREEN.y) / SCREEN.h) * SCREEN_PX.h };
};

// ---- post-processing: HDR, ambient occlusion, depth of field, bloom, lens ----------------------------------------------
// The scene's alpha (the see-through monitor) is saved straight after the render and restored at the end,
// because AO / bokeh write opaque alpha.
class SaveAlphaPass extends Pass {
  constructor() { super(); this.needsSwap = false; this.rt = new THREE.WebGLRenderTarget(1, 1); this.quad = new FullScreenQuad(new THREE.ShaderMaterial(CopyShader)); this.quad.material.uniforms.opacity.value = 1; }
  setSize(w, h) { this.rt.setSize(w, h); }
  render(r, write, read) { this.quad.material.uniforms.tDiffuse.value = read.texture; r.setRenderTarget(this.rt); this.quad.render(r); }
}
let composer, passes = {};
function buildComposer() {
  const Q = QUALITY[quality], w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, Q.dpr);
  renderer.setPixelRatio(dpr);
  if (composer) { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); }
  const rt = new THREE.WebGLRenderTarget(w * dpr, h * dpr, { type: THREE.HalfFloatType, samples: Q.msaa });
  composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(dpr);
  composer.addPass(new RenderPass(scene, camera));
  const save = new SaveAlphaPass(); composer.addPass(save);
  if (Q.ao) {
    const ao = new GTAOPass(scene, camera, w, h);
    ao.output = GTAOPass.OUTPUT.Default; ao.blendIntensity = 0.85;
    ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 12 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    composer.addPass(ao); passes.ao = ao;
  } else passes.ao = null;
  if (Q.dof) { const dof = new BokehPass(scene, camera, { focus: 2.6, aperture: 0.0016, maxblur: 0.006 }); composer.addPass(dof); passes.dof = dof; } else passes.dof = null;
  // AO and DoF re-render the scene with a depth/normal override: soft sprites (steam) would come out as solid quads
  for (const p of [passes.ao, passes.dof]) if (p) { const r = p.render.bind(p); p.render = (...a) => { room.soft.forEach((o) => { o.visible = false; }); r(...a); room.soft.forEach((o) => { o.visible = true; }); }; }
  if (Q.bloom) { const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.32, 0.55, 0.92); composer.addPass(bloom); passes.bloom = bloom; }
  composer.addPass(new OutputPass());
  const lens = new ShaderPass(lensShader); lens.uniforms.tAlpha.value = save.rt.texture; composer.addPass(lens); passes.lens = lens;
  composer.setSize(w, h);
  for (const l of [room.lights.sun, room.lights.lamp]) { l.shadow.mapSize.set(l === room.lights.sun ? Q.shadows : Math.min(2048, Q.shadows), l === room.lights.sun ? Q.shadows : Math.min(2048, Q.shadows)); if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } }
}

// ---- camera views ------------------------------------------------------------------------------------------------------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cNormal = V(0, Math.sin(CINTIQ.tilt), Math.cos(CINTIQ.tilt));
const cCenter = V(CINTIQ.x, CINTIQ.y, CINTIQ.z);
const poses = {
  room: { pos: V(1.2, 1.55, 1.85), look: V(-0.62, 1.1, -0.3), amp: 0.035, focus: 2.5 },   // inside the compact room, near its back-right corner
  desk: { pos: V(), look: V(0, 1.12, -0.3), amp: 0.05, focus: 1.6 },
  monitor: { pos: V(), look: V(SCREEN.x, SCREEN.y - 0.004, SCREEN.z), amp: 0.015, focus: 0.7 },
  cintiq: { pos: V(), look: cCenter.clone(), amp: 0.015, focus: 0.5 },
};
// implied gaming chair: two armrest pads at the Room viewpoint, built in the camera's own frame
const chair = new THREE.Group();
chair.position.copy(poses.room.pos); chair.lookAt(poses.room.look); scene.add(chair);
const leather = new THREE.MeshPhysicalMaterial({ color: 0x18181c, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.4, sheen: 0.4, sheenColor: new THREE.Color(0x333338) });
const stitch = new THREE.MeshStandardMaterial({ color: 0xb8a68a, roughness: 0.7 });
const arms = [-1, 1].map((s) => {
  const g = new THREE.Group(); chair.add(g);
  const pad = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.22, 8, 24), leather); pad.rotation.x = Math.PI / 2; pad.scale.set(1, 1, 0.45); g.add(pad);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.003, 0.24), stitch); seam.position.set(-s * 0.026, 0.017, 0); g.add(seam);
  return g;
});
function layoutChair(tanV, tanH) {
  const az = 0.6, ax = Math.min(0.34, az * tanH * 0.84);
  arms.forEach((g, i) => { const s = i ? 1 : -1; g.position.set(s * ax, -az * tanV * 0.94, az); g.rotation.set(-0.08, s * 0.12, 0); });
}
let mode = 'room';
const cur = { pos: poses.room.pos.clone(), look: poses.room.look.clone(), focus: poses.room.focus };
const mouse = { x: 0.5, y: 0.5, cx: 0, cy: 0 };
let lastInput = performance.now();

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  cssRenderer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  cssCam.fov = camera.fov; cssCam.aspect = camera.aspect; cssCam.near = camera.near * K; cssCam.far = camera.far * K; cssCam.updateProjectionMatrix();
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  layoutChair(tan, tan * camera.aspect);
  const fit = (sw, sh, fh, fw) => Math.max(sh / fh / (2 * tan), sw / fw / (2 * tan * camera.aspect));
  poses.monitor.pos.set(SCREEN.x, SCREEN.y + 0.012, SCREEN.z + fit(SCREEN.w, SCREEN.h, 0.76, 0.94));
  poses.cintiq.pos.copy(cCenter).addScaledVector(cNormal, fit(CINTIQ.w + 0.1, CINTIQ.h + 0.09, 0.8, 0.94));
  const d = Math.min(2.6, fit(1.95, 1.0, 0.92, 0.96));   // on tall phone screens the full-width fit would put the camera behind the back wall
  poses.desk.pos.copy(poses.desk.look).add(V(0, 0.36, 0.93).normalize().multiplyScalar(d));
  buildComposer();
}
addEventListener('resize', resize);

addEventListener('pointermove', (e) => { mouse.cx = e.clientX; mouse.cy = e.clientY; mouse.x = e.clientX / innerWidth; mouse.y = e.clientY / innerHeight; lastInput = performance.now(); });

// ---- HUD --------------------------------------------------------------------------------------------------------------------
const viewBtns = [...document.querySelectorAll('[data-view]')];
const viewInd = $('#view-ind');
function setMode(m) {
  if (photo.active || photo.building) photo.stop();
  if (m === 'monitor' && mode !== 'monitor') desktopEl.boot(1600);
  mode = m; lastInput = performance.now();
  viewBtns.forEach((b) => { const on = b.dataset.view === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); if (on) moveIndicator(b); });
  document.body.dataset.view = m;
}
function moveIndicator(b) {                                            // the pill slides to the chosen view (origin-aware)
  const r = b.getBoundingClientRect(), pr = b.parentElement.getBoundingClientRect();
  viewInd.style.transform = `translateX(${(r.left - pr.left).toFixed(1)}px)`; viewInd.style.width = `${r.width.toFixed(1)}px`;
}
viewBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.view)));
addEventListener('resize', () => { const on = viewBtns.find((b) => b.classList.contains('on')); if (on) moveIndicator(on); });
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || document.querySelector('.start-menu.open')) return;
  if (photo.active || photo.building) { photo.stop(); return; }
  setMode(mode === 'monitor' || mode === 'cintiq' ? 'desk' : 'room');
});
addEventListener('pointerdown', (e) => {
  lastInput = performance.now();
  if (e.target.closest('#hud button, #hud a')) return;
  if (photo.active || photo.building) { photo.stop(); return; }
  if (e.target.closest('#screen')) { if (mode !== 'monitor') setMode('monitor'); return; }
  aim(e.clientX, e.clientY);
  const near = ray.intersectObjects(clutter.pickables, true)[0], far = ray.intersectObject(cintiq.screen)[0];
  if (near && (!far || near.distance < far.distance) && clutter.poke(near.object)) return;     // flick loose things on the desk
  if (far) { if (mode !== 'cintiq') setMode('cintiq'); else cintiq.next(); }
}, true);

// time of day
let mood = params.get('mood') === 'night' ? 'night' : 'day';
const hdr = {};
const moodBtn = $('#btn-mood');
const ptSky = {};                                                     // equirect skies for the path tracer
new THREE.CubeTextureLoader(manager).setPath('hdr/park/').load(['posx.jpg', 'negx.jpg', 'posy.jpg', 'negy.jpg', 'posz.jpg', 'negz.jpg'], (t) => { t.colorSpace = THREE.SRGBColorSpace; hdr.day = t; if (mood === 'day' && ready) applyMood(); });
new THREE.TextureLoader(manager).load('hdr/park/park_equirect.jpg', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; ptSky.day = t; });
new RGBELoader(manager).setDataType(THREE.HalfFloatType).load('hdr/moonless_golf_1k.hdr', (t) => { t.mapping = THREE.EquirectangularReflectionMapping; hdr.night = t; ptSky.night = t; if (mood === 'night' && ready) applyMood(); });
function applyMood() {
  if (!hdr[mood]) return;
  room.setMood(mood, hdr[mood]);
  moodBtn.textContent = mood === 'day' ? 'Golden hour' : 'Night rain';
  moodBtn.setAttribute('aria-pressed', String(mood === 'night'));
  document.body.dataset.mood = mood;
  audio.setMood(mood);                                                // rain at night, birdsong at golden hour
  captureEnvironment();
}
moodBtn.addEventListener('click', () => { mood = mood === 'day' ? 'night' : 'day'; applyMood(); });

const qBtn = $('#btn-quality');
const qNames = { ultra: 'Ultra', high: 'High', balanced: 'Balanced' };
const setQ = (q) => { quality = q; qBtn.textContent = `Quality: ${qNames[q]}`; buildComposer(); };
qBtn.addEventListener('click', () => setQ(quality === 'ultra' ? 'high' : quality === 'high' ? 'balanced' : 'ultra'));
qBtn.textContent = `Quality: ${qNames[quality]}`;

// ambience follows the mood: rain + thunder at night, birdsong at golden hour. The button only switches sound on and off.
const audio = createAmbientAudio();
audio.setMood(mood);
const soundBtn = $('#btn-sound');
soundBtn.addEventListener('click', () => { const on = audio.toggle(); soundBtn.textContent = on ? 'Sound: on' : 'Sound: off'; soundBtn.setAttribute('aria-pressed', String(on)); });

// ---- image-based lighting captured from the room itself (two bounces) ---------------------------------------------------------
const pmrem = new THREE.PMREMGenerator(renderer);
const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const cubeCam = new THREE.CubeCamera(0.05, 60, cubeRT);
cubeCam.position.set(0.1, 1.25, 0.7); scene.add(cubeCam);
let envRT = null;
function captureEnvironment() {
  room.screen.visible = false; chair.visible = false;
  const bgI = scene.backgroundIntensity; scene.backgroundIntensity = bgI * 0.45;     // the sky shouldn't flood the bounce light
  scene.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.envMapIntensity !== undefined && !m.userData.envSet) { m.envMapIntensity = m.transmission > 0 || m.opacity < 1 ? 1 : 0.55; m.userData.envSet = true; } });
  for (let bounce = 0; bounce < 2; bounce++) {
    cubeCam.update(renderer, scene);
    const next = pmrem.fromCubemap(cubeRT.texture);
    if (envRT) envRT.dispose();
    envRT = next; scene.environment = envRT.texture;
  }
  scene.backgroundIntensity = bgI;
  room.screen.visible = true;
  room.screenMat.uniforms.uCube.value = cubeRT.texture;
}

// ---- path-traced photo mode (loaded on demand) -----------------------------------------------------------------------------------
// The button toggles it; while it runs the button reads "Exit path trace" and a chip shows progress. Any click on the scene,
// Esc, a camera-view change or a resize ends it and hands the frame back to the live renderer.
const photoBtn = $('#btn-photo'), photoChip = $('#photo-chip');
const ptOpts = { samples: +params.get('spp') || undefined, maxPixels: +params.get('ptpx') || undefined };
const photo = {
  active: false, building: false, mod: null, token: 0,
  async start() {
    if (this.active || this.building) return;
    const token = ++this.token;
    this.building = true; photoBtn.disabled = true; photoChip.hidden = false; photoChip.textContent = 'Building the ray tracing scene…';
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));       // let the chip paint before the heavy, blocking scene build
    try {
      if (token !== this.token) return;
      this.mod = this.mod || await import('./photo.js');
      if (token !== this.token) return;                                              // cancelled while loading
      this.active = true; document.body.classList.add('photo'); photoBtn.textContent = 'Exit path trace'; photoBtn.setAttribute('aria-pressed', 'true');
      await this.mod.startPathTracing({ renderer, scene, camera, room, env: ptSky[mood], mood, ...ptOpts,
        onProgress: (s, n, done) => { photoChip.textContent = done ? `Path traced · ${n} samples, denoised · Esc or click to exit` : `Path tracing · ${s} / ${n} samples · Esc or click to exit`; } });
    } catch (err) {
      console.error(err); this.stop(); photoChip.hidden = false; photoChip.textContent = 'Path tracing is not available on this device';
      setTimeout(() => { if (!this.active) photoChip.hidden = true; }, 2600);
    } finally { this.building = false; photoBtn.disabled = false; }
  },
  stop() {
    this.token++;
    if (this.active && this.mod) this.mod.stopPathTracing();
    this.active = false; document.body.classList.remove('photo'); photoChip.hidden = true;
    photoBtn.textContent = 'Path trace'; photoBtn.setAttribute('aria-pressed', 'false');
    clock.getDelta();                                                                 // no camera jump from the frozen time
  },
};
photoBtn.addEventListener('click', () => (photo.active ? photo.stop() : photo.start()));
addEventListener('resize', () => { if (photo.active || photo.building) photo.stop(); });

// ---- main loop --------------------------------------------------------------------------------------------------------------------
const clock = new THREE.Clock();
let flash = 0, nextStrike = 9 + Math.random() * 10, strikes = [];
const tmp = new THREE.Vector3(), penTarget = V(0.18, -0.06, 0.004), sunDir = new THREE.Vector3();

function frame() {
  requestAnimationFrame(frame);
  const rawDt = clock.getDelta(), dt = Math.min(rawDt, 0.05), camDt = Math.min(rawDt, 0.25), t = clock.elapsedTime;   // the camera keeps pace on slow machines
  if (photo.active) { photo.mod.renderPathTracing(); return; }

  if (mood === 'night') {
    if (t > nextStrike) { strikes = [0, 0.09, 0.2].map((o) => t + o + Math.random() * 0.05); nextStrike = t + 14 + Math.random() * 22; audio.thunder(0.6 + Math.random() * 1.4); }
    if (strikes.length && t > strikes[0]) { strikes.shift(); flash = 0.55 + Math.random() * 0.45; }
  }
  flash *= Math.exp(-dt * 7);

  // camera: eased glide between views + pointer parallax; when idle in the room view it drifts like a slow dolly
  const target = poses[mode], k = 1 - Math.exp(-camDt * 2.4), idle = Math.min(1, Math.max(0, (performance.now() - lastInput - 4000) / 4000));
  tmp.copy(target.pos); tmp.x += (mouse.x - 0.5) * target.amp * 2; tmp.y -= (mouse.y - 0.5) * target.amp;
  if (mode === 'room' && !reduced) { tmp.x += Math.sin(t * 0.07) * 0.28 * idle; tmp.y += Math.sin(t * 0.05) * 0.04 * idle; tmp.z += Math.cos(t * 0.06) * 0.12 * idle; }
  cur.pos.lerp(tmp, k); cur.look.lerp(target.look, k); cur.focus += (target.focus - cur.focus) * k;
  camera.position.copy(cur.pos); camera.lookAt(cur.look); camera.updateMatrixWorld();
  chair.visible = cur.pos.distanceTo(poses.room.pos) < 0.6;
  if (passes.dof) { passes.dof.uniforms.focus.value = cur.focus; passes.dof.uniforms.aperture.value = mode === 'room' ? 0.0016 : 0.0007; }
  document.getElementById('css3d').style.filter = mode === 'room' && passes.dof ? 'blur(0.6px)' : '';

  // golden hour: the sun crawls across the sky, so its patch of light slides slowly over the floor and up the side wall
  if (mood === 'day') {
    const a = reduced ? 0 : Math.sin(t * 0.018) * 0.32;
    sunDir.copy(room.sunBase).applyAxisAngle(THREE.Object3D.DEFAULT_UP, a);
    room.lights.sun.position.copy(room.lights.sun.target.position).addScaledVector(sunDir.normalize(), 8);
    room.lights.sun.intensity = 7 * (0.85 + 0.15 * Math.sin(t * 0.03 + 1));
  }

  aim(mouse.cx, mouse.cy);
  const hit = ray.intersectObject(cintiq.screen)[0];
  if (hit) penTarget.set((hit.uv.x - 0.5) * CINTIQ.w, (hit.uv.y - 0.5) * CINTIQ.h, 0.004);
  cintiq.pen.position.lerp(penTarget, 0.3);

  room.update(t, dt);
  clutter.update(t, dt, camera);
  cintiq.update(t, dt);
  room.rainMat.uniforms.uTime.value = t; room.rainMat.uniforms.uFlash.value = flash;
  room.screenMat.uniforms.uFlash.value = flash; room.screenMat.uniforms.uCam.value.copy(camera.position);
  room.lights.moon.intensity = mood === 'night' ? 0.4 + flash * 6 : 0;
  if (mood === 'night') scene.backgroundIntensity = 1.2 + flash * 8;
  passes.lens.uniforms.uTime.value = t;

  composer.render(dt);
  cssCam.position.copy(camera.position).multiplyScalar(K); cssCam.quaternion.copy(camera.quaternion);
  cssRenderer.render(cssScene, cssCam);
}

resize();
setMode('room');
manager.onLoad = () => {
  if (ready) return;
  ready = true; applyMood();
  loader.classList.add('done'); setTimeout(() => loader.remove(), 900);
  setTimeout(() => { if (mode === 'room' && !params.has('view')) setMode('desk'); }, 3400);
};
if (params.get('view') && poses[params.get('view')]) setMode(params.get('view'));
if (params.has('debug')) window.__studio = { THREE, scene, camera, room, renderer, setMode, poses, cintiq, photo, audio, cur };
frame();
