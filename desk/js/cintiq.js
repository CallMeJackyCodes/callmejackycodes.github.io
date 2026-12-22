// Large pen display (Cintiq-style) on the desk. It plays long stretches of the reel (short clips as a fallback) with a
// GLSL glitch: a band that sweeps the screen, a patch that wanders around, and full
// glitch transitions that sometimes cut to a classic "Aero hills" home screen and back.
import * as THREE from '../vendor/three.module.js';
import { basicVert } from './shaders.js';
import { skin } from './room.js';
import { aeroHome, wipScreen } from './art.js';
import { clips } from './content.js';

const frag = /* glsl */`
precision highp float;
uniform sampler2D uVideo, uHome;
uniform float uTime, uMix, uGlitch, uBandY, uBandAmp, uPatchAmp;
uniform vec4 uPatch;                      // xy = centre, zw = half size
varying vec2 vUv;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 src(vec2 uv, float m){
  uv = clamp(uv, 0.0, 1.0);
  return mix(texture2D(uVideo, uv).rgb, texture2D(uHome, uv).rgb, m);
}
void main(){
  vec2 uv = vUv;
  float band = smoothstep(0.09, 0.0, abs(uv.y - uBandY)) * uBandAmp;                 // sweeping band
  vec2 pd = abs(uv - uPatch.xy) / uPatch.zw;
  float pat = step(max(pd.x, pd.y), 1.0) * uPatchAmp;                               // wandering patch
  // idle flickers (band / patch) stay light; only clip cuts (uGlitch) go all the way
  float g = clamp(max(uGlitch, max(band * 0.35, pat * 0.5)), 0.0, 1.0);

  float tick = floor(uTime * 18.0);
  float rows = mix(18.0, 70.0, h1(tick));
  float row = floor(uv.y * rows);
  float tear = (h2(vec2(row, tick)) - 0.5) * step(1.0 - g * 0.75, h2(vec2(row + 9.0, tick)));
  uv.x += tear * 0.35 * g;
  vec2 blk = floor(vUv * vec2(10.0, 6.0));
  float bh = h2(blk + tick * 0.37);
  if (uGlitch > 0.3 && bh < uGlitch * 0.25) uv += (vec2(h2(blk + 1.3), h2(blk + 2.7)) - 0.5) * 0.2 * uGlitch;   // block shifts: cuts only

  float m = uMix;
  if (uGlitch > 0.25 && h2(blk + floor(uTime * 14.0)) < 0.4) m = 1.0 - m;           // both sources flicker through
  float ca = 0.0008 + 0.02 * g;
  vec3 col = vec3(src(uv + vec2(ca, 0.0), m).r, src(uv, m).g, src(uv - vec2(ca, 0.0), m).b);

  // inverted blocks and coloured rows belong to the cut itself, never to the resting screen
  if (uGlitch > 0.5 && bh > 1.0 - uGlitch * 0.08) col = 1.0 - col;
  if (uGlitch > 0.4 && h2(vec2(row, tick + 3.0)) > 1.0 - uGlitch * 0.05) col = mix(col, vec3(1.0, 0.1, 0.8), 0.45);
  if (uGlitch > 0.4 && h2(vec2(row, tick + 5.0)) > 1.0 - uGlitch * 0.05) col = mix(col, vec3(0.0, 1.0, 0.95), 0.45);
  col += (h2(vUv * 700.0 + uTime) - 0.5) * (0.012 + 0.22 * g);                        // static
  col *= 0.97 + 0.03 * sin(vUv.y * 360.0 * 3.14159);                                            // scanlines
  col *= 1.0 - 0.25 * pow(length(vUv - 0.5) * 1.3, 3.0);
  gl_FragColor = vec4(col, 1.0);
}`;

function shuffle(n, avoid) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if (n > 1 && a[0] === avoid) [a[0], a[n - 1]] = [a[n - 1], a[0]];
  return a;
}

export const CINTIQ = { w: 0.62, h: 0.349, tilt: THREE.MathUtils.degToRad(55), x: 0, y: 0.888, z: -0.02 };

export function buildCintiq(scene, bodyMat) {
  const group = new THREE.Group();
  group.position.set(CINTIQ.x, CINTIQ.y, CINTIQ.z);
  group.rotation.x = -CINTIQ.tilt;
  scene.add(group);
  const dark = skin(new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.45, metalness: 0.2 }), 'plastic', 4, 3, 0.5);
  const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  part(new THREE.BoxGeometry(CINTIQ.w + 0.1, CINTIQ.h + 0.09, 0.022), dark, 0, 0, -0.0115);
  for (const x of [-0.25, 0.25]) part(new THREE.BoxGeometry(0.035, 0.02, 0.26), dark, x, 0.12, -0.15);
  for (let i = 0; i < 4; i++) part(new THREE.BoxGeometry(0.012, 0.03, 0.004), new THREE.MeshStandardMaterial({ color: 0x2a2a2f, roughness: 0.4 }), -CINTIQ.w / 2 - 0.028, 0.09 - i * 0.045, 0.001);

  const video = document.createElement('video');
  Object.assign(video, { muted: true, playsInline: true, preload: 'auto' });
  video.setAttribute('playsinline', '');
  const vTex = new THREE.VideoTexture(video);
  const hTex = new THREE.CanvasTexture(aeroHome()), wTex = new THREE.CanvasTexture(wipScreen());
  let cuts = 0;
  const mat = new THREE.ShaderMaterial({
    vertexShader: basicVert, fragmentShader: frag,
    uniforms: {
      uVideo: { value: vTex }, uHome: { value: hTex }, uTime: { value: 0 }, uMix: { value: 0 }, uGlitch: { value: 1 },
      uBandY: { value: 0 }, uBandAmp: { value: 0.5 }, uPatch: { value: new THREE.Vector4(0.5, 0.5, 0.1, 0.1) }, uPatchAmp: { value: 0 },
    },
  });
  const screen = part(new THREE.PlaneGeometry(CINTIQ.w, CINTIQ.h), mat, 0, 0, 0.0018);
  screen.castShadow = false;
  const glow = new THREE.PointLight(0xdfe6ff, 0.35, 1.6, 2); glow.position.set(0, 0, 0.3); group.add(glow);
  glow.userData.ptSkip = true;                                                  // path tracing: the lit panel itself does this

  // stylus
  const pen = new THREE.Group();
  const pm = (r1, r2, h, c, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 16), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })); m.position.y = y; m.castShadow = true; pen.add(m); };
  // Pro Pen style: replaceable nib, tapered cone, rubber grip with a two-way side switch,
  // silver band, glossy barrel, rounded eraser end
  const pmat = (c, rough, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
  const seg = (r1, r2, h, y, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 24), mat); m.position.y = y; m.castShadow = true; pen.add(m); return m; };
  const barrel = pmat(0x0b0b0d, 0.22), grip = pmat(0x26262b, 0.9), silver = pmat(0xbfc3c9, 0.25, 0.9);
  seg(0.00045, 0.00012, 0.004, 0.002, pmat(0xe9e9e9, 0.5));          // nib
  seg(0.0042, 0.0007, 0.026, 0.017, barrel);                          // front cone
  seg(0.0052, 0.0047, 0.05, 0.055, grip);                             // grip
  seg(0.0053, 0.0053, 0.0016, 0.0808, silver);                        // band
  seg(0.0047, 0.0053, 0.068, 0.1156, barrel);                         // barrel
  seg(0.0046, 0.0047, 0.006, 0.1526, pmat(0x1c1c20, 0.6));            // eraser
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), pmat(0x1c1c20, 0.6)); cap.position.y = 0.1556; pen.add(cap);
  const sw = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.02, 0.0034), pmat(0x3a3a40, 0.5)); sw.position.set(0.0051, 0.062, 0); pen.add(sw);
  const swMid = new THREE.Mesh(new THREE.BoxGeometry(0.0024, 0.0012, 0.0036), pmat(0x111114, 0.5)); swMid.position.set(0.0052, 0.062, 0); pen.add(swMid);
  pen.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.42, -0.5, 0.76).normalize());
  pen.position.set(0.18, -0.06, 0.004);
  group.add(pen);

  // ---- playback / glitch director ----------------------------------------
  // Playback: long stretches of the full reel (media/loop.mp4, ~12 min) so you actually watch the animation,
  // each SEGMENT seconds from a shuffled point in the reel; a glitch cut only at the hand-over to the next stretch.
  // Falls back to the short clips if the reel can't be loaded.
  const REEL = '../media/loop.mp4';
  const SEGMENT = 25;          // seconds of animation per stretch before cutting to the next
  const HOME_EVERY = [4, 6];   // the classic home screen shows up once every 4-6 stretches
  let useReel = true, reelSlots = [], segEnd = Infinity;
  let order = shuffle(clips.length, -1), idx = -1, sinceHome = 0;
  let homeEvery = HOME_EVERY[0] + Math.floor(Math.random() * (HOME_EVERY[1] - HOME_EVERY[0] + 1));
  let glitchStart = -10, glitchDur = 0.8, pending = null, busy = false, now = 0, homeUntil = 0, onHome = false;
  let patchNext = 2, patchEnd = 0; const patchVel = new THREE.Vector2();

  function nextReelStart(duration) {
    if (!reelSlots.length) {                             // every stretch of the reel once, in random order, then reshuffle
      const n = Math.max(1, Math.floor((duration - 2) / SEGMENT));
      reelSlots = shuffle(n, -1).map((k) => 1 + k * SEGMENT);
    }
    return reelSlots.shift();
  }
  function playReel() {
    const go = () => {
      const start = nextReelStart(video.duration);
      segEnd = Math.min(video.duration - 0.3, start + SEGMENT);
      video.currentTime = start;
      video.play().catch(() => {});
    };
    if (!video.src.endsWith('/media/loop.mp4')) {
      video.src = REEL;
      video.addEventListener('loadedmetadata', go, { once: true });
    } else go();
  }
  function loadNext() {
    if (useReel) { playReel(); return; }
    segEnd = Infinity;
    idx++;
    if (idx >= order.length) { order = shuffle(clips.length, order[order.length - 1]); idx = 0; }
    video.src = clips[order[idx]];
    video.play().catch(() => {});
  }
  function transition(action, dur = 0.85) { glitchStart = now; glitchDur = dur; pending = action; busy = true; }
  function next() {
    if (busy) return;
    if (onHome) return transition(() => { onHome = false; mat.uniforms.uMix.value = 0; loadNext(); });
    sinceHome++;
    if (sinceHome >= homeEvery) {                       // cut to the classic home screen for a moment
      sinceHome = 0; homeEvery = HOME_EVERY[0] + Math.floor(Math.random() * (HOME_EVERY[1] - HOME_EVERY[0] + 1));
      transition(() => { onHome = true; mat.uniforms.uHome.value = (++cuts % 4 === 0) ? wTex : hTex; mat.uniforms.uMix.value = 1; video.pause(); homeUntil = now + 2.8 + Math.random() * 1.5; });
    } else transition(loadNext);
  }
  video.addEventListener('ended', next);
  video.addEventListener('error', () => { busy = false; if (useReel) useReel = false; next(); });   // reel unavailable: short clips
  loadNext();
  addEventListener('pointerdown', () => { if (video.paused && !onHome) video.play().catch(() => {}); }, { once: true });

  function update(t, dt) {
    now = t;
    const u = mat.uniforms;
    u.uTime.value = t;
    const p = (t - glitchStart) / glitchDur;             // 0..1 through a transition
    if (p < 1) {
      u.uGlitch.value = Math.sin(Math.min(p, 1) * Math.PI) * 0.6 + 0.4;
      if (p > 0.45 && pending) { pending(); pending = null; }
    } else { u.uGlitch.value = 0; busy = false; }
    if (onHome && !busy && t > homeUntil) next();
    if (!onHome && !busy && video.currentTime >= segEnd) next();          // end of this stretch of the reel

    const sweep = (t % 11) / 2.4;                          // a faint band sweeps down once every 11 s, then the screen is clean
    u.uBandY.value = 1.15 - sweep * 1.3;
    u.uBandAmp.value = sweep < 1 ? 0.5 * Math.sin(sweep * Math.PI) : 0;
    if (t > patchNext) {                                 // patch jumps somewhere new, then drifts
      u.uPatch.value.set(0.15 + Math.random() * 0.7, 0.15 + Math.random() * 0.7, 0.06 + Math.random() * 0.16, 0.04 + Math.random() * 0.12);
      patchVel.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.3);
      patchEnd = t + 0.18 + Math.random() * 0.3; patchNext = t + 7 + Math.random() * 8;      // a brief flicker now and then
    }
    u.uPatch.value.x += patchVel.x * dt; u.uPatch.value.y += patchVel.y * dt;
    u.uPatchAmp.value = t < patchEnd ? 0.6 : 0;
    glow.intensity = 0.3 + u.uGlitch.value * 0.5;
  }
  return { group, screen, pen, next, update, video };
}
