// Entry point: 3D room (WebGL) + live Windows desktop (DOM, placed in 3D with CSS3D).
import * as THREE from '../vendor/three.module.js';
import { CSS3DRenderer, CSS3DObject } from '../vendor/CSS3DRenderer.js';
import { buildRoom, SCREEN } from './room.js';
import { buildCintiq, CINTIQ } from './cintiq.js';
import { createDesktop, SCREEN_PX } from './os.js';
import { createRainAudio } from './audio.js';
import { noiseTexture } from './art.js';

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x06070b, 1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const cssRenderer = new CSS3DRenderer({ element: document.getElementById('css3d') });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 20);
const room = buildRoom(scene, renderer);
const cintiq = buildCintiq(scene, room.plastic);

// ---- the Windows desktop lives in the DOM, glued onto the monitor ----------
const desktopEl = createDesktop();
const cssObj = new CSS3DObject(desktopEl);
// Browsers mis-hit-test elements whose CSS matrix has a tiny scale (metres -> pixels), so the DOM
// desktop lives in a twin scene that is the same world multiplied by K, viewed by a twin camera.
const K = 1000, cssScene = new THREE.Scene(), cssCam = new THREE.PerspectiveCamera();
cssObj.position.set(SCREEN.x, SCREEN.y, SCREEN.z).multiplyScalar(K);
cssObj.scale.setScalar((SCREEN.w / SCREEN_PX.w) * K);
cssScene.add(cssObj);

// Exact mouse -> desktop pixel mapping (used for dragging windows in perspective).
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const aim = (cx, cy) => { ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); };
window.screenPoint = (cx, cy) => {
  aim(cx, cy);
  const t = (SCREEN.z - ray.ray.origin.z) / ray.ray.direction.z;
  const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
  return { x: ((p.x - SCREEN.x) / SCREEN.w + 0.5) * SCREEN_PX.w, y: (0.5 - (p.y - SCREEN.y) / SCREEN.h) * SCREEN_PX.h };
};

// ---- camera views ------------------------------------------------------------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cNormal = V(0, Math.sin(CINTIQ.tilt), Math.cos(CINTIQ.tilt));
const cCenter = V(CINTIQ.x, CINTIQ.y, CINTIQ.z);
const poses = {
  room: { pos: V(1.55, 1.65, 2.45), look: V(-0.75, 1.15, -0.1), amp: 0.035 },
  desk: { pos: V(), look: V(0, 1.12, -0.3), amp: 0.05 },
  monitor: { pos: V(), look: V(SCREEN.x, SCREEN.y - 0.004, SCREEN.z), amp: 0.015 },
  cintiq: { pos: V(), look: cCenter.clone(), amp: 0.015 },
};
// ---- implied gaming chair: only two armrest pads, only at the Room viewpoint --
// Built in the camera's own frame (origin = your eyes, +z = where you look) and kept
// to the bottom corners so nothing overlaps the screens.
const chair = new THREE.Group();
chair.position.copy(poses.room.pos); chair.lookAt(poses.room.look); scene.add(chair);
const leatherBump = new THREE.CanvasTexture(noiseTexture(7, 120)); leatherBump.wrapS = leatherBump.wrapT = THREE.RepeatWrapping; leatherBump.repeat.set(3, 6);
const leather = new THREE.MeshStandardMaterial({ color: 0x1b1b20, roughness: 0.48, bumpMap: leatherBump, bumpScale: 1.2 });
const stitch = new THREE.MeshStandardMaterial({ color: 0xc01624, roughness: 0.6 });
const chairLight = new THREE.PointLight(0xffd2a8, 0.3, 1.2, 1.5); chairLight.position.set(0, -0.05, 0.4); chair.add(chairLight);
const arms = [-1, 1].map((s) => {
  const g = new THREE.Group(); chair.add(g);
  const pad = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.22, 6, 16), leather); pad.rotation.x = Math.PI / 2; pad.scale.set(1, 1, 0.45); g.add(pad);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.004, 0.24), stitch); seam.position.set(-s * 0.026, 0.017, 0); g.add(seam);
  return g;
});
function layoutChair(tanV, tanH) {
  const az = 0.6, ax = Math.min(0.34, az * tanH * 0.84);
  arms.forEach((g, i) => { const s = i ? 1 : -1; g.position.set(s * ax, -az * tanV * 0.94, az); g.rotation.set(-0.08, s * 0.12, 0); });
}
let mode = 'room';
const cur = { pos: poses.room.pos.clone(), look: poses.room.look.clone() };
const mouse = { x: 0.5, y: 0.5, cx: 0, cy: 0 };

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  cssRenderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  cssCam.fov = camera.fov; cssCam.aspect = camera.aspect; cssCam.near = camera.near * K; cssCam.far = camera.far * K; cssCam.updateProjectionMatrix();
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  layoutChair(tan, tan * camera.aspect);
  const fit = (sw, sh, fh, fw) => Math.max(sh / fh / (2 * tan), sw / fw / (2 * tan * camera.aspect));
  poses.monitor.pos.set(SCREEN.x, SCREEN.y + 0.012, SCREEN.z + fit(SCREEN.w, SCREEN.h, 0.76, 0.94));
  poses.cintiq.pos.copy(cCenter).addScaledVector(cNormal, fit(CINTIQ.w + 0.1, CINTIQ.h + 0.09, 0.8, 0.94));
  const d = fit(1.95, 1.0, 0.92, 0.96);                 // both screens in view
  poses.desk.pos.copy(poses.desk.look).add(V(0, 0.36, 0.93).normalize().multiplyScalar(d));
}
addEventListener('resize', resize);
resize();

addEventListener('pointermove', (e) => { mouse.cx = e.clientX; mouse.cy = e.clientY; mouse.x = e.clientX / innerWidth; mouse.y = e.clientY / innerHeight; });

const viewBtns = [...document.querySelectorAll('[data-view]')];
function setMode(m) {
  if (m === 'monitor' && mode !== 'monitor') desktopEl.boot(1600);   // loading circle each time you sit down at it
  mode = m;
  viewBtns.forEach((b) => b.classList.toggle('on', b.dataset.view === m));
}
viewBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.view)));
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || document.querySelector('.start-menu.open')) return;
  setMode(mode === 'monitor' || mode === 'cintiq' ? 'desk' : 'room');
});
// click a screen to move in on it; click the pen display again to skip to the next clip
addEventListener('pointerdown', (e) => {
  if (e.target.closest('#hud button, #hud a')) return;
  if (e.target.closest('#screen')) { if (mode !== 'monitor') setMode('monitor'); return; }
  aim(e.clientX, e.clientY);
  if (ray.intersectObject(cintiq.screen).length) { if (mode !== 'cintiq') setMode('cintiq'); else cintiq.next(); }
}, true);

// ---- rain sound + thunder ---------------------------------------------------
const audio = createRainAudio();
const soundBtn = document.getElementById('btn-sound');
soundBtn.addEventListener('click', () => { soundBtn.textContent = audio.toggle() ? 'Rain sound: on' : 'Rain sound: off'; });

// ---- main loop ---------------------------------------------------------------
const clock = new THREE.Clock();
let flash = 0, nextStrike = 9 + Math.random() * 10, strikes = [];
const tmp = new THREE.Vector3(), penTarget = V(0.18, -0.06, 0.004);

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;

  if (t > nextStrike) {                                   // lightning
    strikes = [0, 0.09, 0.2].map((o) => t + o + Math.random() * 0.05);
    nextStrike = t + 14 + Math.random() * 22;
    audio.thunder(0.6 + Math.random() * 1.4);
  }
  if (strikes.length && t > strikes[0]) { strikes.shift(); flash = 0.55 + Math.random() * 0.45; }
  flash *= Math.exp(-dt * 7);

  const target = poses[mode], k = 1 - Math.exp(-dt * 2.6);  // camera glide + mouse parallax
  tmp.copy(target.pos); tmp.x += (mouse.x - 0.5) * target.amp * 2; tmp.y -= (mouse.y - 0.5) * target.amp;
  cur.pos.lerp(tmp, k); cur.look.lerp(target.look, k);
  camera.position.copy(cur.pos); camera.lookAt(cur.look);
  camera.updateMatrixWorld();
  chair.visible = cur.pos.distanceTo(poses.room.pos) < 0.5;

  aim(mouse.cx, mouse.cy);                                // stylus follows the pointer over the pen display
  const hit = ray.intersectObject(cintiq.screen)[0];
  if (hit) penTarget.set((hit.uv.x - 0.5) * CINTIQ.w, (hit.uv.y - 0.5) * CINTIQ.h, 0.004);
  cintiq.pen.position.lerp(penTarget, 0.3);

  room.update(t);
  cintiq.update(t, dt);
  room.rainMat.uniforms.uTime.value = t;
  room.rainMat.uniforms.uFlash.value = flash;
  room.screenMat.uniforms.uTime.value = t;
  room.screenMat.uniforms.uFlash.value = flash;
  room.screenMat.uniforms.uCam.value.copy(camera.position);
  room.moon.intensity = 0.7 + flash * 9;

  renderer.render(scene, camera);
  cssCam.position.copy(camera.position).multiplyScalar(K); cssCam.quaternion.copy(camera.quaternion);
  cssRenderer.render(cssScene, cssCam);
  requestAnimationFrame(frame);
}
frame();

setTimeout(() => { if (mode === 'room') setMode('desk'); }, 2600);
setMode('room');
