// Jerry's Portfolio - small interactive preview of the 3D studio for the homepage tablet card.
// Self-hosted three.js (same copy the full studio uses). Loaded on demand by site.js.
// Drag (mouse or touch) to turn the room; it drifts on its own when left alone.
import * as THREE from '../desk/vendor/three.module.js';

export function mount(host, { reduced = false } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
  catch (e) { return null; }                       // no WebGL: the poster image underneath stays visible
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 50);
  camera.position.set(3.6, 2.6, 4.2);
  camera.lookAt(0, .75, 0);

  const room = new THREE.Group();
  scene.add(room);
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, metalness: .05, ...o });
  const box = (w, h, d, m, x, y, z, parent = room) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); parent.add(b); return b;
  };

  // ---- shell: floor, two walls (cut-away diorama)
  box(3, .08, 3, mat(0x2a1d18), 0, -.04, 0);                               // wood floor
  box(3, 2.4, .08, mat(0x16203a), 0, 1.2, -1.5);                           // back wall
  box(.08, 2.4, 3, mat(0x121a30), -1.5, 1.2, 0);                           // side wall
  box(1.4, .02, 1, mat(0x3b4a6b, { roughness: 1 }), .2, .01, .4);          // rug

  // ---- window with rainy night outside
  const win = new THREE.Group(); win.position.set(.35, 1.45, -1.455); room.add(win);
  box(1.3, .9, .02, new THREE.MeshBasicMaterial({ color: 0x0b2440 }), 0, 0, 0, win);
  const glow = box(1.22, .82, .01, new THREE.MeshBasicMaterial({ color: 0x7cc8ff, transparent: true, opacity: .22 }), 0, 0, .012, win);
  const frame = mat(0x0a0d16, { metalness: .4 });
  box(1.36, .05, .05, frame, 0, .46, .02, win); box(1.36, .05, .05, frame, 0, -.46, .02, win);
  box(.05, .96, .05, frame, -.66, 0, .02, win); box(.05, .96, .05, frame, .66, 0, .02, win);
  box(.03, .9, .04, frame, 0, 0, .02, win);
  const rain = [];
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: .55 });
  for (let i = 0; i < 46; i++) {
    const d = box(.006, .07 + Math.random() * .06, .004, dropMat, -.58 + Math.random() * 1.16, -.4 + Math.random() * .8, .02, win);
    d.userData.v = .5 + Math.random() * .6; rain.push(d);
  }

  // ---- desk, monitor, pen display, lamp, chair, shelf
  const wood = mat(0x6b4a33), dark = mat(0x111318, { metalness: .3, roughness: .5 });
  box(1.7, .06, .72, wood, .2, .76, -1.05);
  [[-.6, -1.36], [1, -1.36], [-.6, -.74], [1, -.74]].forEach(([x, z]) => box(.05, .76, .05, dark, x, .38, z));

  // monitor screen: a tiny Windows-style desktop painted on a canvas (no network)
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 144;
  const g = cv.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 256, 144); grad.addColorStop(0, '#0a3d91'); grad.addColorStop(1, '#2fb8ff');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 144);
  g.fillStyle = 'rgba(255,255,255,.9)'; [[104, 46], [130, 46], [104, 72], [130, 72]].forEach(([x, y]) => g.fillRect(x, y, 22, 22));
  g.fillStyle = '#0d1220'; g.fillRect(0, 134, 256, 10);
  const screenTex = new THREE.CanvasTexture(cv); screenTex.colorSpace = THREE.SRGBColorSpace;
  box(.92, .54, .04, dark, .15, 1.2, -1.3);
  box(.86, .48, .005, new THREE.MeshBasicMaterial({ map: screenTex }), .15, 1.2, -1.278);
  box(.06, .2, .06, dark, .15, .89, -1.32); box(.3, .02, .18, dark, .15, .8, -1.3);
  const tab = new THREE.Group(); tab.position.set(.3, .86, -.88); tab.rotation.x = -1.15; room.add(tab);
  box(.62, .4, .03, dark, 0, 0, 0, tab);
  box(.56, .34, .004, new THREE.MeshBasicMaterial({ color: 0x9bd8ff }), 0, 0, .017, tab);

  const lampGroup = new THREE.Group(); lampGroup.position.set(-.45, .79, -1.2); room.add(lampGroup);
  box(.16, .03, .16, dark, 0, 0, 0, lampGroup);
  box(.03, .5, .03, dark, 0, .25, 0, lampGroup).rotation.z = .25;
  const shade = new THREE.Mesh(new THREE.ConeGeometry(.12, .14, 20, 1, true), mat(0xf3a64a, { side: THREE.DoubleSide, emissive: 0x7a3c08, emissiveIntensity: .6 }));
  shade.position.set(.12, .52, .02); shade.rotation.z = -.5; lampGroup.add(shade);
  const lamp = new THREE.PointLight(0xffb45c, 2.4, 3.2, 1.6); lamp.position.set(-.3, 1.2, -1.1); room.add(lamp);

  const chair = new THREE.Group(); chair.position.set(.25, 0, -.25); chair.rotation.y = .35; room.add(chair);
  box(.46, .06, .44, mat(0x1d2b4a), 0, .48, 0, chair); box(.46, .52, .06, mat(0x1d2b4a), 0, .8, .2, chair);
  box(.05, .46, .05, dark, 0, .23, 0, chair); box(.5, .03, .5, dark, 0, .03, 0, chair);

  box(.24, .03, .9, wood, -1.36, 1.55, -.6);                                 // shelf
  [0x6fd9bd, 0xf2849a, 0xf3a64a, 0x5b8cff, 0xe8e4ff, 0x3b6ea8].forEach((c, i) =>
    box(.16, .2 + (i % 3) * .04, .07, mat(c), -1.34, 1.67 + (i % 3) * .02, -.98 + i * .1));
  box(.9, .08, .5, mat(0x2b3550), -1.0, .2, .85);                           // bed base
  box(.9, .1, .5, mat(0xd9e6f5), -1.0, .29, .85);
  box(.3, .08, .2, mat(0xf2849a), -1.25, .38, .7);

  // ---- light: cool night from the window, warm lamp, soft fill
  scene.add(new THREE.HemisphereLight(0x8fb8ff, 0x140c08, .55));
  const moon = new THREE.DirectionalLight(0x9fd4ff, 1.1); moon.position.set(1, 2.5, -3); scene.add(moon);
  const screenLight = new THREE.PointLight(0x4aa3ff, 1.2, 2); screenLight.position.set(.15, 1.15, -.9); room.add(screenLight);

  // ---- interaction: drag to rotate, gentle drift when idle
  const YMIN = -1.05, YMAX = .3;               // keep the open side of the diorama facing the camera
  let yaw = -.35, target = -.35, pitch = 0, targetPitch = 0, dragging = false, lastX = 0, lastY = 0, idle = 0;
  const el = renderer.domElement;
  el.style.touchAction = 'pan-y';                  // CSSOM (allowed by the CSP): let vertical page scrolling through
  el.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; el.setPointerCapture(e.pointerId); host.classList.add('grabbing'); });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    target = Math.max(YMIN, Math.min(YMAX, target + (e.clientX - lastX) * .006)); targetPitch = Math.max(-.25, Math.min(.2, targetPitch + (e.clientY - lastY) * .003));
    lastX = e.clientX; lastY = e.clientY; idle = 0;
  });
  const up = () => { dragging = false; host.classList.remove('grabbing'); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);

  function size() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(host); size();

  let visible = true, raf = 0, last = performance.now();
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    idle += dt;
    if (!reduced && !dragging && idle > 2.5) target += (-.38 + Math.sin(now / 4200) * .4 - target) * dt * .6;
    yaw += (target - yaw) * .08; pitch += (targetPitch - pitch) * .08;
    room.rotation.y = yaw; room.rotation.x = pitch;
    if (!reduced) rain.forEach((d) => { d.position.y -= d.userData.v * dt; if (d.position.y < -.42) d.position.y = .42; });
    lamp.intensity = 2.4 + Math.sin(now / 900) * .08;
    renderer.render(scene, camera);
    if (visible) raf = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting && !document.hidden;
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }).observe(host);
  host.classList.add('live');
  return { renderer };
}
