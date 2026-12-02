// Builds the cozy rainy dorm room around the desk (everything in metres).
import * as THREE from '../vendor/three.module.js';
import { basicVert, rainFrag, screenFrag } from './shaders.js';
import { notebookPage, ucscPoster, steamSprite, speckle, courtyard, gpuLabel, rugTexture, detail, iceNormal, frost } from './art.js';

export const SCREEN = { w: 0.86, h: 0.86 * 720 / 1680, x: 0, y: 1.37, z: -0.5 };   // 21:9 ultrawide

const std = (color, rough = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const tex = (canvas) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
// Lay a surface texture (wood grain, brushed steel, moulded plastic, fabric...) over a material.
const detailCache = {};
export const skin = (mat, kind, rx = 1, ry = 1, bump = 0.8) => {
  const t = new THREE.CanvasTexture(detailCache[kind] || (detailCache[kind] = detail(kind)));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (!mat.map) mat.map = t;
  t.anisotropy = 16;
  if (bump > 0 && (kind === 'wood' || kind === 'planks' || kind === 'plaster')) { mat.bumpMap = t; mat.bumpScale = bump * 0.35; }   // fine grains (plastic, steel, weave) sparkle if bumped
  return mat;
};
const load = (url) => { const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export function buildRoom(scene) {
  const add = (geo, mat, x, y, z, opt = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(opt.rx || 0, opt.ry || 0, opt.rz || 0);
    m.castShadow = opt.cast !== false;
    m.receiveShadow = opt.receive !== false;
    (opt.parent || scene).add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, opt) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, opt);
  const cyl = (r1, r2, h, mat, x, y, z, opt = {}) => add(new THREE.CylinderGeometry(r1, r2, h, opt.seg || 24), mat, x, y, z, opt);
  const flat = (w, d, mat, x, y, z, ry = 0, parent) => { const m = add(new THREE.PlaneGeometry(w, d), mat, x, y, z, { cast: false, parent }); m.rotation.set(-Math.PI / 2, 0, ry); return m; };
  const UP = new THREE.Vector3(0, 1, 0);
  const rod = (a, b, r, mat, parent) => {                 // cylinder between two points
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const m = add(new THREE.CylinderGeometry(r, r, d.length(), 12), mat, 0, 0, 0, { parent });
    m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  };
  const group = (x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); return g; };
  const pulses = [];                                       // things that animate in update()

  // ---- shell -------------------------------------------------------------
  const wall = std(0x8a7262, 0.95), wood = std(0x5b3c27, 0.55), darkWood = std(0x3b2617, 0.6), black = std(0x0c0c0e, 0.35, { metalness: 0.3 });
  skin(wall, 'plaster', 3, 2, 1.2); skin(wood, 'wood', 2, 1, 0.9); skin(darkWood, 'wood', 1, 2, 0.9); skin(black, 'plastic', 3, 3, 0.5);
  const WZ = -0.8, WIN = { w: 1.5, y0: 1.05, y1: 2.2 }, WH = WIN.y1 - WIN.y0, WCY = (WIN.y0 + WIN.y1) / 2;
  box(4.4, WIN.y0, 0.1, wall, 0, WIN.y0 / 2, WZ - 0.05);
  box(4.4, 2.6 - WIN.y1, 0.1, wall, 0, (2.6 + WIN.y1) / 2, WZ - 0.05);
  for (const s of [-1, 1]) box(2.2 - WIN.w / 2, WH, 0.1, wall, s * (2.2 + WIN.w / 2) / 2, WCY, WZ - 0.05);
  add(new THREE.PlaneGeometry(4.2, 2.6), wall, -2.2, 1.3, 1.3, { ry: Math.PI / 2, cast: false });
  add(new THREE.PlaneGeometry(4.2, 2.6), wall, 2.2, 1.3, 1.3, { ry: -Math.PI / 2, cast: false });
  add(new THREE.PlaneGeometry(4.4, 4.2), skin(std(0x9a6238, 0.42), 'planks', 3, 3, 1), 0, 0, 1.3, { rx: -Math.PI / 2, cast: false });
  add(new THREE.PlaneGeometry(4.4, 4.2), skin(std(0x6f6259, 1), 'plaster', 3, 3, 1), 0, 2.6, 1.3, { rx: Math.PI / 2, cast: false });
  box(4.4, 0.09, 0.02, darkWood, 0, 0.045, WZ + 0.01); box(0.02, 0.09, 4.2, darkWood, -2.19, 0.045, 1.3);

  // ---- dorm window: dark metal frame, slider + lower vent panes, roller blind
  const alu = skin(std(0x3a3f48, 0.38, { metalness: 0.75 }), 'metal', 1, 3, 0.6);
  box(WIN.w + 0.1, 0.05, 0.12, alu, 0, WIN.y1 + 0.025, WZ - 0.03);
  box(WIN.w + 0.1, 0.05, 0.12, alu, 0, WIN.y0 - 0.025, WZ - 0.03);
  for (const s of [-1, 1]) box(0.05, WH, 0.12, alu, s * (WIN.w / 2 + 0.025), WCY, WZ - 0.03);
  box(0.035, WH, 0.05, alu, 0, WCY, WZ - 0.06);
  box(WIN.w, 0.035, 0.05, alu, 0, WIN.y0 + 0.36, WZ - 0.066);
  box(WIN.w + 0.24, 0.035, 0.24, skin(std(0xcfc6b8, 0.6), 'plastic', 4, 1, 0.4), 0, WIN.y0 - 0.0165, WZ + 0.075);          // deep sill (top 1mm above the frame bar)
  box(WIN.w, 0.2, 0.012, skin(std(0xd8cfbd, 0.95), 'fabric', 8, 1, 1), 0, WIN.y1 - 0.1, WZ - 0.015);                  // blind, part-way down
  cyl(0.022, 0.022, WIN.w + 0.04, std(0xbfb6a4, 0.7), 0, WIN.y1 - 0.01, WZ - 0.005, { rz: Math.PI / 2 });
  const sceneTex = new THREE.CanvasTexture(courtyard());
  const rainMat = new THREE.ShaderMaterial({
    vertexShader: basicVert, fragmentShader: rainFrag,
    uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uAspect: { value: WIN.w / WH }, uScene: { value: sceneTex } },
  });
  add(new THREE.PlaneGeometry(WIN.w, WH), rainMat, 0, WCY, WZ - 0.09, { cast: false, receive: false });

  // ---- Himalayan salt lamp on the sill -----------------------------------
  const saltGeo = new THREE.IcosahedronGeometry(0.06, 1), sp = saltGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) { const k = 0.82 + 0.36 * Math.abs(Math.sin(sp.getX(i) * 91.3 + sp.getY(i) * 47.7 + sp.getZ(i) * 23.1) * 43758.5453 % 1); sp.setXYZ(i, sp.getX(i) * k, sp.getY(i) * k * 1.55, sp.getZ(i) * k); }
  saltGeo.computeVertexNormals();
  const saltMat = std(0xff9a62, 0.9, { emissive: 0xff5a1e, emissiveIntensity: 1.5, flatShading: true });
  const SX = -0.6, SY = WIN.y0, SZ = WZ + 0.08;
  cyl(0.055, 0.06, 0.022, darkWood, SX, SY + 0.011, SZ);
  add(saltGeo, saltMat, SX, SY + 0.105, SZ, { cast: false });
  const saltLight = new THREE.PointLight(0xff6a2a, 1.1, 3.2, 1.7); saltLight.position.set(SX, SY + 0.14, SZ + 0.08); scene.add(saltLight);
  pulses.push((t) => { const k = 1 + 0.06 * Math.sin(t * 1.3) + 0.03 * Math.sin(t * 7.1); saltMat.emissiveIntensity = 1.5 * k; saltLight.intensity = 1.1 * k; });

  // ---- desk --------------------------------------------------------------
  const DY = 0.75;
  box(2.2, 0.04, 0.98, wood, 0, DY - 0.02, -0.285);
  for (const [x, z] of [[-1.04, -0.72], [1.04, -0.72], [-1.04, 0.15], [1.04, 0.15]])
    box(0.05, DY - 0.04, 0.05, skin(std(0x2a2a2e, 0.35, { metalness: 0.8 }), 'metal', 1, 6, 0.5), x, (DY - 0.04) / 2, z);

  // ---- ultrawide monitor (raised behind the pen display) ------------------
  box(SCREEN.w + 0.024, SCREEN.h + 0.024, 0.03, black, SCREEN.x, SCREEN.y, SCREEN.z - 0.0165);
  box(0.05, SCREEN.y - DY, 0.03, black, 0, (SCREEN.y + DY) / 2, SCREEN.z - 0.05);
  box(0.32, 0.012, 0.2, black, 0, DY + 0.006, SCREEN.z - 0.04);
  const screenMat = new THREE.ShaderMaterial({
    vertexShader: basicVert, fragmentShader: screenFrag,
    uniforms: { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uFlash: { value: 0 } },
    blending: THREE.NoBlending,
  });
  const screen = add(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat, SCREEN.x, SCREEN.y, SCREEN.z, { cast: false, receive: false });
  const glow = new THREE.PointLight(0x8fb4ff, 0.4, 2.5, 2); glow.position.set(0, SCREEN.y, SCREEN.z + 0.3); scene.add(glow);

  // ---- keyboard + mouse --------------------------------------------------
  const kc = document.createElement('canvas'); kc.width = 512; kc.height = 180;
  const k = kc.getContext('2d'); k.fillStyle = '#18181b'; k.fillRect(0, 0, 512, 180);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) { if (r === 4 && c > 3 && c < 10) continue; k.fillStyle = '#2b2b31'; k.fillRect(8 + c * 33.2, 8 + r * 33.5, 28, 28); }
  k.fillStyle = '#2b2b31'; k.fillRect(8 + 4 * 33.2, 8 + 4 * 33.5, 6 * 33.2 - 5, 28);
  box(0.36, 0.014, 0.125, [black, black, std(0xffffff, 0.6, { map: tex(kc) }), black, black, black], -0.68, DY + 0.007, 0.06, { ry: 0.14 });
  box(0.22, 0.003, 0.19, std(0x1d1d22, 0.95), 0.51, DY + 0.0015, 0.07);
  const mouse = add(new THREE.SphereGeometry(0.03, 24, 16), std(0x18181b, 0.35), 0.5, DY + 0.012, 0.08);
  mouse.scale.set(1, 0.6, 1.75);
  cyl(0.005, 0.005, 0.008, std(0x666670, 0.4), 0.5, DY + 0.029, 0.055, { rz: Math.PI / 2 });

  // ---- desk lamp (base, two jointed arms, shade aimed at the desk) --------
  const metal = skin(std(0x2c3036, 0.35, { metalness: 0.8 }), 'metal', 1, 2, 0.5);
  const LX = -0.93, LZ = -0.6, J1 = [LX, DY + 0.03, LZ], J2 = [LX - 0.07, DY + 0.33, LZ], J3 = [LX + 0.2, DY + 0.5, LZ + 0.04];
  cyl(0.075, 0.085, 0.02, metal, LX, DY + 0.01, LZ);
  rod([LX, DY + 0.02, LZ], J1, 0.012, metal);
  rod(J1, J2, 0.008, metal); rod(J2, J3, 0.008, metal);
  for (const j of [J1, J2, J3]) add(new THREE.SphereGeometry(0.014, 12, 10), metal, ...j);
  const shade = new THREE.Group(); shade.position.set(...J3); shade.rotation.z = 0.5; scene.add(shade);
  add(new THREE.CylinderGeometry(0.028, 0.085, 0.11, 28, 1, true), std(0xc8553d, 0.5, { side: THREE.DoubleSide }), 0, -0.06, 0, { parent: shade });
  cyl(0.028, 0.028, 0.004, std(0xc8553d, 0.5), 0, -0.006, 0, { parent: shade });
  add(new THREE.SphereGeometry(0.022, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe9c4 }), 0, -0.075, 0, { parent: shade, cast: false, receive: false });
  const lamp = new THREE.PointLight(0xffa757, 1.8, 6, 1.6);
  lamp.position.set(J3[0] + 0.075, J3[1] - 0.13, J3[2]);
  lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.025; lamp.shadow.radius = 4;
  lamp.shadow.camera.near = 0.03; lamp.shadow.camera.far = 6;
  scene.add(lamp);

  // ---- mug of hot chocolate, steaming ------------------------------------
  const MX = -0.5, MZ = -0.3, mugM = std(0xe8e0d2, 0.35);
  add(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 28, 1, true), std(0xe8e0d2, 0.35, { side: THREE.DoubleSide }), MX, DY + 0.045, MZ);
  cyl(0.035, 0.035, 0.004, mugM, MX, DY + 0.002, MZ);
  cyl(0.038, 0.038, 0.002, std(0x4a2714, 0.25), MX, DY + 0.078, MZ, { cast: false });
  add(new THREE.TorusGeometry(0.024, 0.006, 8, 16), mugM, MX - 0.045, DY + 0.045, MZ);
  for (const [dx, dz] of [[0.008, 0.006], [-0.012, -0.004], [0.002, -0.016]])
    box(0.012, 0.008, 0.012, std(0xfaf5ee, 0.9), MX + dx, DY + 0.081, MZ + dz, { ry: dx * 60, cast: false });
  const steamMat = new THREE.SpriteMaterial({ map: tex(steamSprite()), transparent: true, depthWrite: false, opacity: 0.5 });
  const steam = [];
  for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(steamMat.clone()); s.userData.o = i / 9; scene.add(s); steam.push(s); }
  pulses.push((t) => steam.forEach((s) => {
    const p = (t * 0.22 + s.userData.o) % 1;
    s.position.set(MX + Math.sin(t * 0.9 + s.userData.o * 20) * 0.012 * (0.3 + p), DY + 0.09 + p * 0.2, MZ + Math.cos(t * 0.7 + s.userData.o * 13) * 0.01 * p);
    const sc = 0.04 + p * 0.09; s.scale.set(sc, sc * 1.4, 1);
    s.material.opacity = 0.7 * Math.sin(p * Math.PI) * (1 - p * 0.4);
  }));

  // ---- lab notebooks: one open (IR notes) + a stack of closed ones --------
  const nb = group(0.88, DY, 0.0, -0.22);
  box(0.41, 0.012, 0.275, std(0x15151a, 0.8), 0, 0.006, 0, { parent: nb });
  for (const [i, x] of [[0, -0.1], [1, 0.1]]) {
    box(0.195, 0.006, 0.262, std(0xefe9d6, 0.9), x, 0.015, 0, { parent: nb });
    flat(0.195, 0.262, std(0xffffff, 0.9, { map: tex(notebookPage(i)) }), x, 0.0198, 0, 0, nb);
  }
  box(0.006, 0.004, 0.262, std(0x8a8472, 0.9), 0, 0.019, 0, { parent: nb });
  const comp = tex(speckle('#101010', ['#f4f4f4', '#e0e0e0', '#bdbdbd'], 21));
  [[std(0xffffff, 0.8, { map: comp }), 0.3], [std(0x2f5d8a, 0.8), 0.12], [std(0xffffff, 0.8, { map: comp }), -0.2], [std(0x7a2f38, 0.8), 0.05]].forEach(([m, ry], i) =>
    box(0.19 - i * 0.004, 0.016, 0.25, m, -0.62 + i * 0.006, DY + 0.008 + i * 0.016, -0.63, { ry }));

  // ---- papers with sketches from the animation + pencils -------------------
  const paper = std(0xf4f1ea, 0.95);
  [[-0.9, -0.14, 0.5], [-0.76, -0.32, -0.25], [-0.36, -0.52, 0.9], [0.4, -0.4, -0.4], [-0.98, 0.1, 1.3], [0.2, -0.56, 0.2]].forEach(([x, z, ry], i) => {
    const y = DY + 0.0015 + i * 0.0022;
    flat(0.3, 0.2, paper, x, y, z, ry);
    flat(0.27, 0.152, std(0xffffff, 0.95, { map: load(`../media/sketches/s${i + 1}.jpg`) }), x, y + 0.0011, z, ry);
  });
  const pencil = (x, z, ry, color) => {
    const g = group(x, DY + 0.006, z, ry), opt = { parent: g, rz: Math.PI / 2, seg: 6 };
    cyl(0.0036, 0.0036, 0.15, std(color, 0.5), 0, 0, 0, opt);
    cyl(0.0008, 0.0036, 0.014, std(0xd8b48a, 0.8), -0.082, 0, 0, opt);
    cyl(0.0002, 0.001, 0.004, std(0x222222, 0.5), -0.09, 0, 0, opt);
    cyl(0.0038, 0.0038, 0.008, std(0xb9bcc2, 0.3, { metalness: 0.8 }), 0.079, 0, 0, opt);
    cyl(0.0035, 0.0035, 0.008, std(0xe58f9a, 0.9), 0.087, 0, 0, opt);
  };
  [[-0.84, -0.2, 0.4, 0xe8b923], [-0.6, -0.42, 2.1, 0xe8b923], [0.42, -0.3, -0.7, 0x2d6fb8], [-0.95, 0.02, 1.1, 0xc0392b], [0.24, -0.58, 2.8, 0xe8b923], [-0.36, -0.44, -1.2, 0x333338]]
    .forEach((p) => pencil(...p));

  // ---- gaming PC: black case, glass side, RTX 5090 on a custom water loop --
  {
    const W = 0.22, H = 0.47, D = 0.45, pc = group(0.9, DY, -0.5, 0.6), P = { parent: pc };
    pc.scale.setScalar(1.28);
    const caseM = skin(std(0x17171b, 0.32, { metalness: 0.85 }), 'metal', 2, 3, 0.6);
    const led = std(0x220004, 0.4, { emissive: 0xff0a1e, emissiveIntensity: 1 });
    const coolant = std(0xff2a3a, 0.2, { emissive: 0xb00012, emissiveIntensity: 0.8 });
    box(0.008, H, D, caseM, W / 2, H / 2, 0, P); box(W, 0.008, D, caseM, 0, H, 0, P); box(W, 0.012, D, caseM, 0, 0.012, 0, P);
    box(W, H, 0.008, caseM, 0, H / 2, -D / 2, P); box(W, H, 0.008, caseM, 0, H / 2, D / 2, P);
    box(0.006, H - 0.06, 0.004, led, -W / 2 + 0.02, H / 2, D / 2 + 0.005, { ...P, cast: false });
    box(W - 0.02, 0.08, D - 0.02, caseM, 0, 0.055, 0, P);                                    // PSU shroud
    box(0.004, 0.3, 0.3, std(0x16161b, 0.7), W / 2 - 0.012, 0.28, -0.04, P);                 // motherboard
    const lab = tex(gpuLabel());
    const gpuM = skin(std(0x101014, 0.35, { metalness: 0.4 }), 'plastic', 3, 1, 0.5);
    box(0.13, 0.05, 0.31, [gpuM, std(0xffffff, 0.4, { map: lab, emissive: 0xffffff, emissiveMap: lab, emissiveIntensity: 0.5 }), gpuM, led, gpuM, gpuM], W / 2 - 0.08, 0.2, 0.0, P);
    cyl(0.03, 0.03, 0.022, std(0x1c1c22, 0.3, { metalness: 0.6 }), W / 2 - 0.03, 0.36, -0.06, { ...P, rz: Math.PI / 2 });
    add(new THREE.TorusGeometry(0.03, 0.004, 8, 28), led, W / 2 - 0.043, 0.36, -0.06, { ...P, ry: Math.PI / 2, cast: false });
    for (let i = 0; i < 4; i++) { box(0.03, 0.1, 0.006, gpuM, W / 2 - 0.03, 0.36, 0.02 + i * 0.013, P); box(0.03, 0.006, 0.006, led, W / 2 - 0.03, 0.413, 0.02 + i * 0.013, { ...P, cast: false }); }
    cyl(0.026, 0.026, 0.2, std(0xdfe8ff, 0.05, { transparent: true, opacity: 0.25, depthWrite: false }), -0.04, 0.21, 0.16, { ...P, cast: false });
    cyl(0.021, 0.021, 0.15, coolant, -0.04, 0.19, 0.16, { ...P, cast: false });
    box(0.12, 0.03, 0.38, caseM, 0, H - 0.025, 0, P);                                        // top radiator
    for (const z of [-0.125, 0, 0.125]) add(new THREE.TorusGeometry(0.052, 0.005, 8, 32), led, 0, H - 0.05, z, { ...P, rx: Math.PI / 2, cast: false });
    add(new THREE.TorusGeometry(0.052, 0.005, 8, 32), led, 0, 0.36, -D / 2 + 0.02, { ...P, cast: false });
    const tube = (pts) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, 0.0075, 8), coolant, 0, 0, 0, { ...P, cast: false });
    tube([[-0.04, 0.31, 0.16], [-0.04, 0.38, 0.16], [-0.03, 0.43, 0.13]]);
    tube([[-0.03, 0.43, -0.1], [0.0, 0.41, -0.09], [0.06, 0.385, -0.06]]);
    tube([[0.06, 0.335, -0.06], [0.03, 0.29, -0.07], [0.0, 0.228, -0.08]]);
    tube([[0.0, 0.228, 0.11], [-0.03, 0.2, 0.15], [-0.04, 0.115, 0.16]]);
    // side panel as a slab of "ice": thick refracting glass with a lumpy surface, bevelled
    // edges, frost creeping in from the rim, hairline cracks and trapped bubbles
    const iceN = new THREE.CanvasTexture(iceNormal()); iceN.wrapS = iceN.wrapT = THREE.RepeatWrapping; iceN.repeat.set(1.6, 1.6);
    const ice = new THREE.MeshPhysicalMaterial({
      color: 0xeaf5ff, transmission: 0, transparent: true, opacity: 0.1, depthWrite: false, thickness: 0.01, ior: 1.5, roughness: 0.02, metalness: 0,
      normalMap: iceN, normalScale: new THREE.Vector2(0.05, 0.05), clearcoat: 1, clearcoatRoughness: 0.12,
      attenuationColor: new THREE.Color(0xc4e2ff), attenuationDistance: 0.5,
    });
    box(0.016, H - 0.02, D - 0.02, ice, -W / 2, H / 2, 0, { ...P, cast: false });
    for (const y of [0.018, H - 0.018]) box(0.024, 0.02, D - 0.01, ice, -W / 2, y, 0, { ...P, cast: false });
    for (const z of [-D / 2 + 0.012, D / 2 - 0.012]) box(0.024, H - 0.02, 0.02, ice, -W / 2, H / 2, z, { ...P, cast: false });
    const frostM = new THREE.MeshStandardMaterial({ map: tex(frost()), transparent: true, opacity: 0, roughness: 1, depthWrite: false });
    add(new THREE.PlaneGeometry(D - 0.02, H - 0.02), frostM, -W / 2 - 0.0085, H / 2, 0, { ...P, ry: -Math.PI / 2, cast: false, receive: false }).renderOrder = 4;
    const bubbleM = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0, roughness: 0.1, depthWrite: false });
    for (let i = 0; i < 16; i++) {
      const h1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, h2 = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1;
      add(new THREE.SphereGeometry(0.003 + h1 * 0.005, 8, 6), bubbleM, -W / 2 - 0.006, 0.05 + h2 * (H - 0.1), (h1 - 0.5) * (D - 0.08), { ...P, cast: false, receive: false }).renderOrder = 4;
    }
    const pcLight = new THREE.PointLight(0xff1428, 0.5, 1.6, 1.8); pcLight.position.set(-0.05, 0.3, 0.02); pc.add(pcLight);
    pulses.push((t) => {                                   // slow red breathing with a short double flash
      const beat = t % 5, flash = (beat < 0.12 || (beat > 0.22 && beat < 0.34)) ? 0.9 : 0;
      const k = 0.45 + 0.35 * Math.sin(t * 1.8) + flash;
      led.emissiveIntensity = 0.5 + k * 1.3; coolant.emissiveIntensity = 0.4 + k * 0.7; pcLight.intensity = 0.2 + k * 0.5;
    });
  }

  // ---- bookcases along the left wall --------------------------------------
  const bookGeo = new THREE.BoxGeometry(1, 1, 1), bookList = [];
  const bookcase = (z) => {
    const g = group(-2.04, 0, z, Math.PI / 2), Wd = 0.82, Hh = 1.9, Dp = 0.3, P = { parent: g };
    box(0.03, Hh, Dp, darkWood, -Wd / 2, Hh / 2, 0, P); box(0.03, Hh, Dp, darkWood, Wd / 2, Hh / 2, 0, P);
    box(Wd, Hh, 0.015, std(0x2b1b10, 0.8), 0, Hh / 2, -Dp / 2 + 0.008, P);
    for (let s = 0; s < 6; s++) {
      const y = 0.06 + s * 0.365;
      box(Wd, 0.025, Dp, darkWood, 0, y, 0, P);
      if (s === 5) break;
      let x = -Wd / 2 + 0.035;
      while (x < Wd / 2 - 0.07) {
        const rr = Math.abs(Math.sin(x * 91.7 + s * 13.3 + z * 7.1) * 43758.5) % 1, w = 0.022 + rr * 0.03, h = 0.2 + ((rr * 7) % 1) * 0.11;
        if (rr < 0.12) { x += 0.07; continue; }            // a gap now and then
        g.updateMatrixWorld();
        const m = new THREE.Matrix4().compose(new THREE.Vector3(x + w / 2, y + 0.0125 + h / 2, 0.02 - rr * 0.03), new THREE.Quaternion(), new THREE.Vector3(w - 0.003, h, 0.2));
        bookList.push([m.premultiply(g.matrixWorld), new THREE.Color().setHSL((rr * 13) % 1, 0.35 + rr * 0.3, 0.28 + ((rr * 5) % 1) * 0.3)]);
        x += w;
      }
    }
  };
  bookcase(0.05); bookcase(0.9);
  const books = new THREE.InstancedMesh(bookGeo, std(0xffffff, 0.85), bookList.length);
  bookList.forEach(([m, c], i) => { books.setMatrixAt(i, m); books.setColorAt(i, c); });
  books.receiveShadow = true; scene.add(books);

  // ---- cozy armchair with cushion + throw ---------------------------------
  {
    const ch = group(-1.25, 0, 1.25, 1.05), P = { parent: ch }, fab = skin(std(0x2f5560, 0.95), 'fabric', 5, 4, 1.2), fab2 = skin(std(0x3a6672, 0.95), 'fabric', 5, 4, 1.2);
    box(0.66, 0.26, 0.62, fab, 0, 0.27, 0, P); box(0.56, 0.1, 0.52, fab2, 0, 0.44, 0.03, P);
    box(0.7, 0.62, 0.16, fab, 0, 0.66, -0.28, { ...P, rx: -0.14 });
    for (const s of [-1, 1]) { box(0.15, 0.4, 0.66, fab, s * 0.39, 0.4, 0, P); cyl(0.075, 0.075, 0.66, fab2, s * 0.39, 0.6, 0, { ...P, rx: Math.PI / 2 }); }
    for (const [x, z] of [[-0.3, -0.26], [0.3, -0.26], [-0.3, 0.26], [0.3, 0.26]]) cyl(0.025, 0.018, 0.14, darkWood, x, 0.07, z, P);
    box(0.34, 0.3, 0.1, std(0xe6d3a8, 0.95), -0.05, 0.62, -0.14, { ...P, rx: -0.3, rz: 0.15 });
    box(0.2, 0.012, 0.5, std(0xa63a2e, 1), 0.39, 0.682, 0.02, P); box(0.012, 0.3, 0.5, std(0xa63a2e, 1), 0.47, 0.54, 0.02, P);
    add(new THREE.CircleGeometry(0.95, 40), skin(std(0x7a4a3a, 1), 'fabric', 12, 12, 1.5), -1.15, 0.004, 1.2, { rx: -Math.PI / 2, cast: false });
  }

  // ---- potted broadleaf plants: a big one in the corner, another on the desk
  const broadleaf = (x, y, z, s, potM, n) => {
    const hp = group(x, y, z), P = { parent: hp }, leafM = std(0x2f6b3c, 0.7, { side: THREE.DoubleSide }), leafM2 = std(0x3f8a4c, 0.7, { side: THREE.DoubleSide });
    hp.scale.setScalar(s);
    cyl(0.19, 0.14, 0.36, potM, 0, 0.18, 0, P); cyl(0.172, 0.172, 0.02, std(0x2a1a0e, 1), 0, 0.358, 0, { ...P, cast: false });
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, lean = 0.12 + (i % 4) * 0.11, h = 0.55 + (i % 5) * 0.2;
      const top = [Math.cos(a) * lean * h, 0.36 + h, Math.sin(a) * lean * h];
      rod([Math.cos(a) * 0.04, 0.36, Math.sin(a) * 0.04], top, 0.008, std(0x3c5a2c, 0.8), hp);
      const leaf = add(new THREE.SphereGeometry(0.13, 12, 8), i % 2 ? leafM : leafM2, top[0] + Math.cos(a) * 0.09, top[1] + 0.02, top[2] + Math.sin(a) * 0.09, P);
      leaf.scale.set(1, 0.06, 0.62); leaf.rotation.order = 'YXZ'; leaf.rotation.set(0, -a, -0.5 - (i % 3) * 0.2);
    }
  };
  broadleaf(-1.82, 0, -0.42, 1, skin(std(0xe6ded0, 0.6), 'plaster', 2, 1, 0), 11);
  broadleaf(0.6, DY, -0.3, 0.4, skin(std(0xb5654a, 0.85), 'plaster', 2, 1, 0), 10);
  // ---- wall furniture: floating shelves, framed art, posters --------------
  const frame = std(0x15120f, 0.6);
  const framed = (map, w, h, x, y, z, ry = 0) => { box(w + 0.04, h + 0.04, 0.02, frame, x, y, z, { ry }); const p = add(new THREE.PlaneGeometry(w, h), std(0xffffff, 0.9, { map }), x, y, z, { ry, cast: false }); p.translateZ(0.0125); };
  framed(tex(ucscPoster('slug')), 0.44, 0.66, -1.12, 1.78, WZ + 0.012);
  framed(tex(ucscPoster('redwood')), 0.44, 0.66, -1.66, 1.9, WZ + 0.012);
  add(new THREE.PlaneGeometry(0.75, 0.29), std(0xffffff, 0.95, { map: tex(ucscPoster('pennant')), transparent: true, alphaTest: 0.5 }), -2.19, 2.22, 0.5, { ry: Math.PI / 2, cast: false });
  for (const [x, y, w] of [[1.5, 1.42, 0.85], [1.72, 1.9, 0.7]]) {
    box(w, 0.03, 0.2, wood, x, y, WZ + 0.1);
    for (const s of [-1, 1]) box(0.02, 0.1, 0.16, metal, x + s * (w / 2 - 0.08), y - 0.06, WZ + 0.08);
  }
  [0x9c3b2e, 0x2f5d62, 0xd1b06b, 0x4b3f72, 0x6a8f4e].forEach((c, i) => box(0.035 + (i % 2) * 0.012, 0.19 + (i % 3) * 0.025, 0.14, std(c, 0.85), 1.16 + i * 0.058, 1.53 + (i % 3) * 0.0125, WZ + 0.1, { rz: i === 4 ? -0.22 : 0 }));
  cyl(0.045, 0.035, 0.07, std(0xd9d2c4, 0.7), 1.8, 1.47, WZ + 0.1);
  add(new THREE.SphereGeometry(0.05, 10, 8), std(0x4f8a5a, 0.8), 1.8, 1.54, WZ + 0.1).scale.set(1, 1.3, 1);
  framed(load('../media/art/rocket-district-2024.jpg'), 0.3, 0.2, 1.58, 2.035, WZ + 0.1);
  box(0.09, 0.12, 0.09, std(0x1c1c22, 0.5), 1.95, 1.975, WZ + 0.1);
  framed(load('../media/poster.jpg'), 0.64, 0.36, 2.19, 1.55, -0.1, -Math.PI / 2);

  // ---- small woven rug in front of the desk
  add(new THREE.PlaneGeometry(1.5, 0.94), std(0xffffff, 1, { map: tex(rugTexture()) }), -0.25, 0.012, 0.6, { rx: -Math.PI / 2, rz: 0.12, cast: false });

  // ---- base lighting -----------------------------------------------------
  scene.add(new THREE.AmbientLight(0x5d6a94, 0.6));
  const moon = new THREE.PointLight(0x6f8fdc, 0.6, 5, 1.6); moon.position.set(0, 1.8, WZ + 0.3); scene.add(moon);
  const fill = new THREE.PointLight(0xffc08a, 0.9, 5, 1.6); fill.position.set(-1.1, 2.1, 0.9); scene.add(fill);

  return { screen, screenMat, rainMat, moon, update: (t) => pulses.forEach((f) => f(t)) };
}
