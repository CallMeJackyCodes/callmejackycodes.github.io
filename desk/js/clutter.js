// Desk clutter: the phone (raise-to-wake lock screen), a mixed-reality headset charging, a trading card binder buried
// under the notebook with cards spilling out, crumpled paper, sticky notes, loose sheets, pens.
// Flat things are physics bodies (physics.js): click them and they jump, flip and land.
// Product names are only descriptive; no logos or trademarks are drawn.
import * as THREE from '../vendor/three.module.js';
import { RoundedBoxGeometry, mergeVertices } from '../vendor/addons.js';
import { tex, SCREEN } from './room.js';
import { createBody, impulse, step, restAt } from './physics.js';

const DY = 0.75;
const DESK = [-1.05, 1.05, -0.74, 0.17];                     // where loose things may slide to
// what loose things can land on, and what they can't pass through (footprints on the desk, metres)
export const WORLD = {
  base: DY,
  surfaces: [{ x0: 0.72, x1: 1.0, z0: -0.165, z1: 0.165, top: DY + 0.031 }],          // the card binder (under the notebook)
  solids: [
    { x0: 0.607, x1: 1.033, z0: -0.678, z1: -0.162 },  // PC tower (front to the viewer, glass on its left)
    { x0: -1.06, x1: -0.735, z0: -0.35, z1: -0.005 },   // headset (inside towards you, band looped in front)
    { x0: -0.82, x1: -0.42, z0: 0.03, z1: 0.17 },       // keyboard
    { x0: -0.16, x1: 0.16, z0: -0.66, z1: -0.46 },      // monitor stand
  ],
};
// the headset: where it rests (desk-top centre of its footprint), how it is turned, and its battery pack
export const HEADSET = { pos: [-0.915, DY, -0.2], ry: 0.5, tilt: 0.42, battery: [-0.79, DY, -0.4] };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// sticky notes stuck to the monitor bezel's side edges near the lower corners, hanging off so they never cover the picture
export function stickyOnBezel(i, screen = SCREEN) {
  return { x: screen.x + (i ? -1 : 1) * (screen.w / 2 + 0.03), y: screen.y - screen.h / 2 + 0.04 + i * 0.05, z: screen.z + 0.004 };
}

// lock screen clock text, like a phone does it: "9:41" and "Saturday, December 20"
export function lockScreenText(d, locale = 'en-US') {
  const time = d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '');
  const date = d.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' });
  return { time, date };
}

// is a point roughly where the camera is looking, and close enough to notice?
export function inGaze(camPos, camDir, p, maxAngleDeg = 34, maxDist = 1.8) {
  const dx = p.x - camPos.x, dy = p.y - camPos.y, dz = p.z - camPos.z, d = Math.hypot(dx, dy, dz);
  if (d > maxDist || d === 0) return false;
  const cos = (dx * camDir.x + dy * camDir.y + dz * camDir.z) / d;
  return cos >= Math.cos(maxAngleDeg * Math.PI / 180);
}

export function buildClutter(scene) {
  const bodies = [], updates = [];
  const mk = (geo, mat, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const rb = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2) - 1e-5);
    const hitGeo = new THREE.BoxGeometry(0.1, 0.04, 0.12), hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const phys = (mesh, opt = {}) => {
    const lift = opt.rest !== undefined ? opt.rest - restAt(WORLD, DY, mesh.position.x, mesh.position.z) : 0;
    const b = createBody({ x: mesh.position.x, y: mesh.position.y, z: mesh.position.z, ry: mesh.rotation.y, bounds: DESK, world: WORLD, lift: Math.max(0, lift), ...opt });
    b.mesh = mesh; mesh.userData.body = b; bodies.push(b);
    // a generous invisible hit box: small things on a moving camera are hard to click (Fitts's law)
    const hit = new THREE.Mesh(hitGeo, hitMat); hit.userData.ptSkip = true; hit.userData.hit = true; mesh.add(hit); b.hit = hit;
    if (mesh.geometry && mesh.geometry.type === 'PlaneGeometry') hit.rotation.x = Math.PI / 2;
    return b;
  };

  // ---- materials -------------------------------------------------------------------------------------------------
  const titanium = new THREE.MeshPhysicalMaterial({ color: 0xbab3a8, metalness: 1, roughness: 0.32, normalMap: tex('brushed_normal', { rx: 0.3, ry: 0.3 }), normalScale: new THREE.Vector2(0.05, 0.05) });
  const blackGlass = new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, metalness: 0, roughnessMap: tex('smudge_rough', { rx: 0.4, ry: 0.4 }) });
  const aluminium = new THREE.MeshPhysicalMaterial({ color: 0xd4d6d9, metalness: 1, roughness: 0.28, normalMap: tex('brushed_normal', { rx: 0.5, ry: 0.5 }), normalScale: new THREE.Vector2(0.1, 0.1) });
  const knit = new THREE.MeshPhysicalMaterial({ color: 0x8f949a, roughness: 0.95, normalMap: tex('weave_normal', { rx: 30, ry: 3 }), normalScale: new THREE.Vector2(1.4, 1.4), sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xd8dde4) });
  const sealKnit = new THREE.MeshPhysicalMaterial({ color: 0x55585e, roughness: 1, normalMap: tex('weave_normal', { rx: 40, ry: 4 }), normalScale: new THREE.Vector2(1, 1), sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x9aa0a8) });
  const braided = new THREE.MeshPhysicalMaterial({ color: 0xe9e6e1, roughness: 0.8, normalMap: tex('weave_normal', { rx: 60, ry: 1 }), normalScale: new THREE.Vector2(1, 1), sheen: 0.6, sheenColor: new THREE.Color(0xffffff) });
  const paper = new THREE.MeshPhysicalMaterial({ color: 0xf4f1ea, roughness: 0.93, sheen: 0.4, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide });

  // ---- phone, face up near the mouse. Screen wakes when you look at it ------------------------------------------------------
  const phone = new THREE.Group(); phone.position.set(0.5, DY, -0.13); phone.rotation.y = -0.45; scene.add(phone);
  const PW = 0.0716, PL = 0.1476, PT = 0.0078;
  mk(rb(PW, PT, PL, 0.009), titanium, phone).position.y = PT / 2;
  const front = mk(rb(PW - 0.0012, 0.0008, PL - 0.0012, 0.0088), blackGlass, phone); front.position.y = PT + 0.0001;
  const lockCanvas = document.createElement('canvas'); lockCanvas.width = 590; lockCanvas.height = 1278;
  const lockTex = new THREE.CanvasTexture(lockCanvas); lockTex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: lockTex, emissiveIntensity: 0, roughness: 0.05, transparent: true, opacity: 0.999 });
  const scr = mk(new THREE.PlaneGeometry(PW - 0.006, PL - 0.006), screenMat, phone);
  scr.rotation.x = -Math.PI / 2; scr.position.y = PT + 0.0006; scr.castShadow = false;
  mk(new THREE.CylinderGeometry(0.0006, 0.0006, 0.0005, 12), new THREE.MeshStandardMaterial({ color: 0x111111 }), phone).position.set(0, PT + 0.0007, -PL / 2 + 0.006);  // dynamic island hint
  let lastMinute = -1, wake = 0, awakeUntil = 0;
  const drawLock = (d) => {
    const g = lockCanvas.getContext('2d'); if (!g) return;
    const W = lockCanvas.width, H = lockCanvas.height;
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#1c2b4a'); bg.addColorStop(0.55, '#3a2b52'); bg.addColorStop(1, '#f3a64a');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const { time, date } = lockScreenText(d);
    g.fillStyle = 'rgba(255,255,255,.92)'; g.textAlign = 'center';
    g.font = '500 30px system-ui, sans-serif'; g.fillText(date, W / 2, 190);
    g.font = '600 170px system-ui, sans-serif'; g.fillText(time, W / 2, 360);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.roundRect(W / 2 - 70, H - 40, 140, 9, 5); g.fill();
    lockTex.needsUpdate = true;
  };
  // the phone is upside down relative to the viewer's chair? No: the top of the screen points away from you, as it would lie.
  phone.userData.screenPoint = new THREE.Vector3();
  updates.push((t, dt, cam) => {
    const now = new Date();
    if (now.getMinutes() !== lastMinute) { lastMinute = now.getMinutes(); drawLock(now); }
    if (cam) {
      phone.getWorldPosition(phone.userData.screenPoint);
      const dir = cam.getWorldDirection(new THREE.Vector3());
      if (inGaze(cam.position, dir, phone.userData.screenPoint)) awakeUntil = t + 5;      // stays on a few seconds, then sleeps
    }
    const target = t < awakeUntil ? 1 : 0;
    wake += (target - wake) * (1 - Math.exp(-dt * (target ? 6 : 2.5)));
    screenMat.emissiveIntensity = wake * 0.9;
  });

  // ---- mixed-reality headset, resting on the desk charging, tipped back so its inside faces you --------------------------
  // An original procedural design (no scan, no logos): curved glass front in a metal frame, a knit face gasket with a
  // cushion roll and nose cut-out, two lens assemblies, rigid audio arms, a ribbed knit band with a dial, a battery on a
  // woven cable. Local frame: the glass faces -z (the wall), the gasket +z (the chair). The body wraps round the face: z += BEND * x².
  {
    const avp = new THREE.Group(); avp.name = 'headset'; avp.position.set(...HEADSET.pos); avp.rotation.y = HEADSET.ry; scene.add(avp);
    const A = 0.096, B = 0.05, YC = 0.054, BEND = 2.4;                          // half width, half height, centre height
    // the front outline: a superellipse, a touch wider at the top, with a soft dip over the nose
    const outline = (s, nose = 0.012, n = 3.4, N = 120) => {
      const pts = [];
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t);
        let x = A * s * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y = B * s * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / n);
        x *= 1 + 0.05 * (y / B);
        if (y < 0) y += nose * Math.exp(-((x / (0.024 + nose * 0.6)) ** 2));
        pts.push(new THREE.Vector2(x, y));
      }
      return pts;
    };
    // bend a geometry round the face (and turn its normals exactly with it)
    const bend = (g) => {
      const p = g.attributes.position, nr = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        p.setZ(i, p.getZ(i) + BEND * x * x);
        if (nr) { const nx = nr.getX(i) - 2 * BEND * x * nr.getZ(i), ny = nr.getY(i), nz = nr.getZ(i), l = Math.hypot(nx, ny, nz) || 1; nr.setXYZ(i, nx / l, ny / l, nz / l); }
      }
      return g;
    };
    const smooth = (g) => { g.deleteAttribute('normal'); g.deleteAttribute('uv'); const m = mergeVertices(g, 1e-5); m.computeVertexNormals(); return m; };
    const zb = (x) => BEND * x * x;                                             // bend offset for things placed by hand
    const put = (m, x, y, z) => { m.position.set(x, YC + y, z + zb(x)); return m; };
    const body = new THREE.Group(); avp.add(body);
    const part = (geo, mat) => { const m = mk(geo, mat, body); m.position.y = YC; return m; };

    const glassFrontMat = new THREE.MeshPhysicalMaterial({ color: 0x07080a, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, metalness: 0.2, iridescence: 0.35, iridescenceIOR: 1.5, iridescenceThicknessRange: [300, 600] });
    const innerFabric = new THREE.MeshPhysicalMaterial({ color: 0x3b3e43, roughness: 1, normalMap: tex('weave_normal', { rx: 18, ry: 18 }), normalScale: new THREE.Vector2(0.5, 0.5), sheen: 0.8, sheenRoughness: 0.7, sheenColor: new THREE.Color(0x6a6f78) });
    const cushionKnit = new THREE.MeshPhysicalMaterial({ color: 0x9a9ea5, roughness: 1, normalMap: tex('weave_normal', { rx: 80, ry: 2 }), normalScale: new THREE.Vector2(1.2, 1.2), sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xe4e8ee) });
    const strapMat = new THREE.MeshPhysicalMaterial({ color: 0xa7aaae, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.6 });
    const housing = new THREE.MeshPhysicalMaterial({ color: 0x15161a, roughness: 0.45, metalness: 0.1 });
    const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x050608, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [380, 640], specularIntensity: 1 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.6 });

    // aluminium alloy frame: the band round the rim (front at z -0.061, back at -0.034)
    const frameShape = new THREE.Shape(outline(1)); frameShape.holes.push(new THREE.Path(outline(0.88, 0.02).reverse()));
    const frameGeo = new THREE.ExtrudeGeometry(frameShape, { depth: 0.021, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.0035, bevelSegments: 5, curveSegments: 1, steps: 1 });
    frameGeo.translate(0, 0, -0.058);
    part(bend(frameGeo), aluminium);
    // a cap over an outline, meshed in rings (so it bends smoothly): zf(f) gives the depth at ring fraction f (1 = rim)
    const cap = (ring, zf, R = 14, flip = false) => {
      const pos = [], idx = [], N = ring.length;
      for (let r = 0; r <= R; r++) { const f = 1 - r / R; ring.forEach((v) => pos.push(v.x * f, v.y * f + (1 - f) * 0.002, zf(f))); }
      for (let r = 0; r < R; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N, c = a + N, d = b + N; if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    // laminated glass front, 3D-formed: a domed cap sitting in the frame
    part(bend(cap(outline(1.0), (f) => -0.0615 - 0.016 * (1 - f * f))), glassFrontMat);
    // the inside: a dark fabric shroud behind the seal, with the two lens assemblies and the nose bridge
    part(bend(cap(outline(0.9, 0.022), () => -0.0335, 14, true)), innerFabric);
    for (const s of [-1, 1]) {
      const lx = s * 0.0335, ly = 0.006;
      const tilt = Math.atan(2 * BEND * lx);                                     // lenses follow the wrap a little
      const lens = new THREE.Group(); put(lens, lx, ly, -0.0335); lens.rotation.y = tilt * 0.6; body.add(lens);
      const hous = mk(new THREE.CylinderGeometry(0.025, 0.026, 0.011, 64, 1), housing, lens); hous.rotation.x = Math.PI / 2; hous.position.z = 0.0055;
      const bezel = mk(new THREE.TorusGeometry(0.0236, 0.0018, 12, 72), new THREE.MeshPhysicalMaterial({ color: 0x1d1e22, roughness: 0.3, metalness: 0.6 }), lens); bezel.position.z = 0.011;
      const ring2 = mk(new THREE.TorusGeometry(0.0207, 0.0007, 8, 72), new THREE.MeshPhysicalMaterial({ color: 0x8a8d93, roughness: 0.2, metalness: 1 }), lens); ring2.position.z = 0.0105;
      // the lens itself: a shallow dome of dark coated glass
      const dome = mk(new THREE.SphereGeometry(0.05, 48, 8, 0, Math.PI * 2, 0, Math.asin(0.0204 / 0.05)), lensMat, lens);
      dome.rotation.x = Math.PI / 2; dome.position.z = 0.0105 - 0.05 * Math.cos(Math.asin(0.0204 / 0.05)) + 0.0;
      dome.castShadow = false;
      const inner = mk(new THREE.CircleGeometry(0.0204, 48), new THREE.MeshStandardMaterial({ color: 0x0d0f14, roughness: 0.35, metalness: 0.4 }), lens); inner.position.z = 0.0085;
      // a ring of eye-tracking illuminators round each lens
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + 0.3; const d = mk(new THREE.CircleGeometry(0.0007, 10), dark, lens); d.position.set(Math.cos(a) * 0.0222, Math.sin(a) * 0.0222, 0.0128); d.castShadow = false; }
    }
    // nose bridge: a soft fabric saddle between the lenses
    const bridge = mk(new THREE.CapsuleGeometry(0.006, 0.012, 6, 16), innerFabric, body); bridge.rotation.z = Math.PI / 2; bridge.scale.set(1, 1, 0.6); put(bridge, 0, -0.012, -0.03);

    // face gasket: knit, clipped to the back of the frame, its face side contoured (forehead, cheeks, nose cut-out)
    const sealShape = new THREE.Shape(outline(0.985));
    sealShape.holes.push(new THREE.Path(outline(0.84, 0.032).reverse()));
    let sealGeo = new THREE.ExtrudeGeometry(sealShape, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 4, curveSegments: 1 });
    sealGeo = smooth(sealGeo);
    const Z0 = -0.034, contour = (x, y, f) => f * (0.007 * (1 - (x / A) ** 2) + 0.004 * Math.max(0, y / B) - 0.016 * Math.exp(-((x / 0.028) ** 2)) * Math.max(0, -y / B));
    {
      const p = sealGeo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = Math.max(0, Math.min(1, z / 0.029)); p.setZ(i, Z0 + z + contour(x, y, f)); p.setX(i, x * (1 - 0.03 * f)); p.setY(i, y * (1 - 0.03 * f)); }
      sealGeo.computeVertexNormals();
    }
    part(bend(sealGeo), sealKnit);
    // cushion: the soft face-contact roll along the gasket's back edge, following the nose cut-out
    {
      const ring = outline(0.905, 0.03, 3.4, 96).map((v) => { const x = v.x * 0.97, y = v.y * 0.97; return new THREE.Vector3(x, YC + y, Z0 + 0.029 + 0.002 + contour(x, y, 1) + zb(x)); });
      const cushionCurve = new THREE.CatmullRomCurve3(ring, true, 'centripetal');
      const cg = new THREE.TubeGeometry(cushionCurve, 240, 0.0068, 18, true);
      const cushion = mk(cg, cushionKnit, body); cushion.scale.set(1, 1, 1);
    }

    // audio straps: rigid, light grey, from the temples back towards you, a speaker pod near the ears
    const strapEnd = [];
    for (const s of [-1, 1]) {
      const x0 = s * (A + 0.003), z0 = -0.04 + zb(x0);
      const strap = new THREE.Group(); strap.position.set(x0, YC + 0.012, z0); strap.rotation.y = -s * 0.12; body.add(strap);
      const arm = mk(rb(0.006, 0.011, 0.06, 0.003), strapMat, strap); arm.position.z = 0.03;
      const pod = mk(rb(0.0085, 0.016, 0.024, 0.004), strapMat, strap); pod.position.set(s * 0.001, -0.003, 0.022);
      for (let k = 0; k < 6; k++) { const slot = mk(new THREE.BoxGeometry(0.0006, 0.0006, 0.012), dark, strap); slot.position.set(s * 0.0025, -0.0112, 0.022); slot.position.x += -s * 0.003 + s * k * 0.0011; slot.castShadow = false; }
      const hinge = mk(new THREE.CylinderGeometry(0.0045, 0.0045, 0.009, 24), aluminium, strap); hinge.position.set(0, 0, 0.002); hinge.rotation.z = Math.PI / 2;
      strap.updateMatrix(); strapEnd.push(new THREE.Vector3(0, 0, 0.06).applyMatrix4(strap.matrix));
    }
    // battery connector: twist-locks into the left side of the frame (the wearer's left is -x)
    const cx = -(A + 0.004), cz = -0.05 + zb(cx);
    const conn = mk(new THREE.CylinderGeometry(0.0042, 0.0046, 0.012, 24), aluminium, body); conn.position.set(cx - 0.004, YC - 0.006, cz); conn.rotation.z = Math.PI / 2 - 0.5;
    // it lies tipped back onto the curve of its glass, inside turned up towards you; settle it onto the desk
    body.rotation.x = -HEADSET.tilt; body.updateMatrixWorld(true);
    { const bb = new THREE.Box3(); body.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); body.position.y = 0.0004 - bb.min.y; }
    body.updateMatrix(); strapEnd.forEach((v) => v.applyMatrix4(body.matrix));
    // knit band: ribbed, a wide ribbon that clips into the straps and flops onto the desk in a loop
    {
      const [L, R] = strapEnd, HW = 0.016, TH = 0.0024;
      const pts = [[R.x, R.y, R.z], [R.x + 0.006, 0.04, R.z + 0.022], [0.1, 0.03, 0.1], [0.07, 0.027, 0.128], [0, 0.026, 0.142], [-0.07, 0.027, 0.128], [-0.1, 0.03, 0.1], [L.x - 0.006, 0.04, L.z + 0.022], [L.x, L.y, L.z]];
      const path = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
      const NS = 160, NU = 40, pos = [], uv = [], idx = [], up = new THREE.Vector3(0, 1, 0), C = new THREE.Vector3(0, 0, 0.06);
      for (let i = 0; i <= NS; i++) {
        const t = i / NS, P = path.getPointAt(t), T = path.getTangentAt(t);
        const out = new THREE.Vector3(P.x - C.x, 0, P.z - C.z).normalize();
        const flop = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.08) / 0.84)));        // the back of the band leans outwards as it lies
        const Wd = up.clone().multiplyScalar(1 - 0.75 * flop).addScaledVector(out, 1.2 * flop).normalize();
        Wd.addScaledVector(T, -Wd.dot(T)).normalize();
        const Nn = new THREE.Vector3().crossVectors(T, Wd).normalize();
        // rest the lower edge on the desk where the band lies down
        const rest = HW * Math.abs(Wd.y) + TH * Math.abs(Nn.y) + 0.0004, lie = Math.min(1, Math.max(0, (t - 0.1) / 0.12, 0) * Math.min(1, (0.9 - t) / 0.12));
        P.y += (rest - P.y) * Math.max(0, lie);
        const low = P.y - HW * Math.abs(Wd.y) - TH; if (low < 0.0004) P.y += 0.0004 - low;
        for (let j = 0; j <= NU; j++) {
          const side = j < NU / 2 + 1 ? 1 : -1, u = side > 0 ? -1 + 2 * j / (NU / 2) : 1 - 2 * (j - NU / 2 - 1) / (NU / 2 - 1);
          const uu = Math.max(-1, Math.min(1, u));
          const rib = 0.7 + 0.3 * Math.abs(Math.cos(uu * Math.PI * 13));               // ribs run along the band
          const edge = Math.sqrt(Math.max(0, 1 - uu ** 8));
          const v = P.clone().addScaledVector(Wd, uu * HW).addScaledVector(Nn, side * TH * rib * edge);
          pos.push(v.x, v.y, v.z); uv.push(t * 14, (uu + 1) / 2);
        }
      }
      const W = NU + 1;
      for (let i = 0; i < NS; i++) for (let j = 0; j < NU; j++) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
      for (let i = 0; i < NS; i++) { const a = i * W + NU, b = i * W, c = a + W, d = b + W; idx.push(a, c, b, b, c, d); }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setIndex(idx); bg.computeVertexNormals();
      const bandKnit = knit.clone(); bandKnit.color = new THREE.Color(0x5d6b7a); bandKnit.sheen = 0.6; bandKnit.sheenColor = new THREE.Color(0x8d9cae); bandKnit.side = THREE.DoubleSide; bandKnit.normalMap = tex('weave_normal', { rx: 1, ry: 8 }); bandKnit.normalScale = new THREE.Vector2(0.9, 0.9);
      mk(bg, bandKnit, avp);
      // fit dial on the right: knurled metal crown on the band, just behind the right strap
      const dp = path.getPointAt(0.11), dT = path.getTangentAt(0.11);
      const dial = new THREE.Group(); dial.position.copy(dp); dial.lookAt(dp.clone().add(new THREE.Vector3(dT.z, 0, -dT.x))); avp.add(dial);
      const crown = mk(new THREE.CylinderGeometry(0.0105, 0.0105, 0.007, 40), new THREE.MeshPhysicalMaterial({ color: 0xd4d6d9, metalness: 1, roughness: 0.35, flatShading: true }), dial); crown.rotation.x = Math.PI / 2; crown.position.z = 0.006;
      const cap = mk(new THREE.CylinderGeometry(0.0085, 0.0085, 0.0012, 40), aluminium, dial); cap.rotation.x = Math.PI / 2; cap.position.z = 0.0101;
      // clips where the band meets the straps
      for (const e of strapEnd) { const clip = mk(rb(0.008, 0.017, 0.008, 0.0028), strapMat, avp); clip.position.copy(e); clip.rotation.y = Math.sign(e.x) * -0.12; }
    }
    // battery cable: woven, twist-locks into the left side of the frame, runs down and round the back to the battery
    avp.updateMatrixWorld(true);
    const W2L = (x, y, z) => avp.localToWorld(new THREE.Vector3(x, y, z)).toArray();
    const B2W = (x, y, z) => body.localToWorld(new THREE.Vector3(x, y, z)).toArray();
    const bp = new THREE.Vector3(...HEADSET.battery);
    const batt = mk(rb(0.0925, 0.024, 0.056, 0.008), aluminium, scene); batt.position.set(bp.x, DY + 0.012, bp.z); batt.rotation.y = 0.2;
    const curve = (pts, r, mat) => mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 96, r, 10), mat);
    const bEnd = new THREE.Vector3(-0.05, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.2).add(bp);
    const drop = W2L(...new THREE.Vector3(cx - 0.03, 0, cz).applyMatrix4(body.matrix).setY(0.0028).toArray());
    curve([B2W(cx - 0.009, YC - 0.011, cz), B2W(cx - 0.02, YC - 0.03, cz), drop, W2L(-0.09, 0.0028, -0.1), W2L(-0.02, 0.0028, -0.12),
      [bEnd.x - 0.03, DY + 0.0028, bEnd.z + 0.01], [bEnd.x - 0.008, DY + 0.009, bEnd.z], [bEnd.x + 0.002, DY + 0.012, bEnd.z]], 0.0028, braided);
    const uEnd = new THREE.Vector3(0.05, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.2).add(bp);
    curve([[uEnd.x - 0.002, DY + 0.012, uEnd.z], [uEnd.x + 0.02, DY + 0.004, uEnd.z - 0.04], [uEnd.x + 0.01, DY + 0.0024, uEnd.z - 0.2], [uEnd.x, DY - 0.01, -0.775], [uEnd.x + 0.02, 0.3, -0.79], [uEnd.x + 0.1, 0.3, -0.79]], 0.0022, braided);
  }

  // ---- trading card binder under the notebook, cards spilling out --------------------------------------------------------
  {
    const binderMat = new THREE.MeshPhysicalMaterial({ color: 0x16161a, roughness: 0.55, clearcoat: 0.3, normalMap: tex('weave_normal', { rx: 6, ry: 6 }), normalScale: new THREE.Vector2(0.5, 0.5) });
    const binder = mk(rb(0.27, 0.03, 0.33, 0.01), binderMat); binder.position.set(0.86, DY + 0.015, 0.0); binder.rotation.y = -0.1;
    mk(rb(0.012, 0.022, 0.3, 0.004), new THREE.MeshPhysicalMaterial({ color: 0xf3a64a, roughness: 0.6 })).position.set(0.73, DY + 0.016, 0.0);
    const cardTex = (i) => { const c = tradingCard(i); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const backTex = (() => { const t = new THREE.CanvasTexture(cardBack()); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const cardGeo = new THREE.BoxGeometry(0.063, 0.0009, 0.088);
    const spill = [[0.68, 0.06, 0.5], [0.76, 0.1, -0.4], [0.64, -0.02, 1.3], [0.95, 0.09, 2.2], [0.82, 0.04, 0.2]];
    spill.forEach(([x, z, ry], i) => {
      const front = new THREE.MeshPhysicalMaterial({ map: cardTex(i), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: i % 2 ? 1 : 0.3, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 700] });
      const back = new THREE.MeshPhysicalMaterial({ map: backTex, roughness: 0.3, clearcoat: 0.6 });
      const edge = new THREE.MeshPhysicalMaterial({ color: 0xf2f0ea, roughness: 0.8 });
      const card = mk(cardGeo, [edge, edge, front, back, edge, edge]);
      card.position.set(x, restAt(WORLD, DY, x, z) + 0.0005 + i * 0.0009, z); card.rotation.y = ry;
      phys(card, { rest: card.position.y });
    });
    // two cards half out of the binder's pocket
    for (let k = 0; k < 2; k++) { const c = mk(cardGeo, [paper, paper, new THREE.MeshPhysicalMaterial({ map: cardTex(5 + k), roughness: 0.3, clearcoat: 1 }), paper, paper, paper]); c.position.set(0.96 + k * 0.01, DY + 0.031 + k * 0.001, -0.1 + k * 0.03); c.rotation.y = 0.5 + k * 0.2; }
  }

  // ---- papers, sticky notes, crumpled paper, pens ------------------------------------------------------------------------------
  const sheetGeo = new THREE.PlaneGeometry(0.216, 0.279, 8, 8);
  const linedTex = (() => { const t = new THREE.CanvasTexture(linedPaper()); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  [[0.25, 0.16, 0.4], [-0.12, -0.36, -0.9], [0.3, -0.62, 0.3], [-0.6, 0.0, 1.9]].forEach(([x, z, ry], i) => {
    const g = sheetGeo.clone(), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 18 + i) * 0.0015 + Math.pow(Math.max(0, p.getY(k) - 0.09), 2) * 0.25 * (i % 2));   // a corner curls up
    g.computeVertexNormals();
    const s = mk(g, new THREE.MeshPhysicalMaterial({ map: linedTex, roughness: 0.9, side: THREE.DoubleSide, sheen: 0.3 }));
    s.rotation.set(-Math.PI / 2, 0, ry); s.position.set(x, DY + 0.0025 + i * 0.0006, z);
    phys(s, { rest: s.position.y });
  });
  const stickies = [['scene 21 lineart', 0xffe27a], ['orgo quiz fri', 0xff9fb8], ['render farm?', 0xa8e4ff]];
  stickies.forEach(([txt, col], i) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
    if (g) { g.fillStyle = '#' + col.toString(16).padStart(6, '0'); g.fillRect(0, 0, 256, 256); g.fillStyle = '#2a2a33'; g.font = 'italic 34px "Segoe Print", "Comic Sans MS", cursive'; g.fillText(txt, 18, 120); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const n = mk(new THREE.PlaneGeometry(0.076, 0.076), new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide }));
    n.castShadow = false;
    if (i < 2) { const p = stickyOnBezel(i); n.position.set(p.x, p.y, p.z); n.rotation.z = (i ? -1 : 1) * 0.08; }   // stuck on the bezel edge, hanging off the side
    else { n.rotation.set(-Math.PI / 2, 0, 0.3); n.position.set(-0.28, DY + 0.0035, 0.2); phys(n, { rest: n.position.y }); }
  });
  for (let i = 0; i < 2; i++) {                                                          // crumpled paper balls
    const g = new THREE.IcosahedronGeometry(0.03, 3), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(p, k); const f = 0.75 + 0.35 * hash(Math.floor(v.x * 90) * 7 + Math.floor(v.y * 90) * 13 + Math.floor(v.z * 90) * 17 + i); v.multiplyScalar(f); p.setXYZ(k, v.x, v.y, v.z); }
    g.computeVertexNormals();
    const ball = mk(g, new THREE.MeshPhysicalMaterial({ color: 0xf1ede4, roughness: 0.95, flatShading: true }));
    ball.position.set(i ? 0.3 : -0.42, DY + 0.026, i ? -0.2 : -0.06);
    phys(ball, { rest: ball.position.y, mass: 0.6 }).round = true;
  }
  const pen = (x, z, ry, body, cap) => {
    const g = new THREE.Group(); g.position.set(x, DY + 0.005, z); g.rotation.y = ry; scene.add(g);
    const b = mk(new THREE.CylinderGeometry(0.0048, 0.0048, 0.13, 24), new THREE.MeshPhysicalMaterial({ color: body, roughness: 0.3, clearcoat: 0.6 }), g); b.rotation.z = Math.PI / 2;
    const c = mk(new THREE.CylinderGeometry(0.0055, 0.0055, 0.04, 24), new THREE.MeshPhysicalMaterial({ color: cap, roughness: 0.4 }), g); c.rotation.z = Math.PI / 2; c.position.x = 0.05;
    phys(g, { rest: g.position.y });
  };
  pen(-0.05, 0.22, 0.9, 0xf7e14b, 0xf7e14b);                 // highlighter
  pen(0.48, -0.08, -1.3, 0x1b1d22, 0x2d6fb8);                // gel pen

  // ---- physics + per-frame updates ---------------------------------------------------------------------------------------
  const tmpE = new THREE.Euler();
  const update = (t, dt, cam) => {
    updates.forEach((f) => f(t, dt, cam));
    bodies.forEach((b) => {
      if (b.sleeping) return;
      step(b, dt);
      const m = b.mesh;
      m.position.set(b.x, b.y + (b.sleeping ? 0 : Math.abs(Math.sin(b.flip)) * 0.03), b.z);
      if (m.geometry && m.geometry.type === 'PlaneGeometry') { tmpE.set(-Math.PI / 2 + b.flip, 0, b.ry, 'XYZ'); m.rotation.copy(tmpE); }
      else if (b.round) m.rotation.set(b.flip, b.ry, b.flip * 0.5);
      else m.rotation.set(m.isGroup ? 0 : b.flip, b.ry, m.isGroup ? b.flip * 0.1 : 0);
    });
  };
  const poke = (object) => {
    let o = object; while (o && !o.userData.body) o = o.parent;
    if (!o) return false;
    const b = o.userData.body, flat = !b.round && !o.isGroup;
    impulse(b, { up: flat ? 1.2 : 0.9, side: 0.4, spin: 7, flips: flat || b.round });
    return true;
  };
  return { update, poke, bodies, pickables: bodies.map((b) => b.hit) };
}

// ---- artwork for cards and paper (all original; no trademarked designs) -----------------------------------------------------------
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tradingCard(i) {
  const [c, g] = cv(252, 352); if (!g) return c;
  const types = [['#f26b3a', '#ffd36b'], ['#2f8fd8', '#b8ecff'], ['#3aa35a', '#d5f5a6'], ['#8a5cd6', '#e8d5ff'], ['#e8c13a', '#fff4b8'], ['#d8445e', '#ffd0d8'], ['#2fb5a8', '#c8fff6']][i % 7];
  g.fillStyle = '#f2cf3d'; g.fillRect(0, 0, 252, 352);                                   // yellow border
  g.fillStyle = types[1]; g.fillRect(10, 10, 232, 332);
  g.fillStyle = '#20232a'; g.font = 'bold 17px system-ui'; g.fillText(['Emberkit', 'Tidewing', 'Mossling', 'Duskmoth', 'Voltbun', 'Rosequill', 'Reefling'][i % 7], 18, 32);
  g.fillText(`${60 + i * 10} HP`, 178, 32);
  const gr = g.createRadialGradient(126, 120, 10, 126, 120, 110); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, types[0]);
  g.fillStyle = gr; g.fillRect(18, 44, 216, 150); g.strokeStyle = '#b89a2a'; g.lineWidth = 4; g.strokeRect(18, 44, 216, 150);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; g.ellipse(126 + Math.cos(a) * 34, 120 + Math.sin(a) * 34, 14, 6, a, 0, 7); } g.fill();
  g.fillStyle = types[0]; g.beginPath(); g.arc(126, 120, 22, 0, 7); g.fill();
  g.fillStyle = '#20232a'; g.font = 'bold 15px system-ui'; g.fillText('Spark Burst', 22, 232); g.fillText(`${20 + i * 10}`, 206, 232);
  g.font = '12px system-ui'; g.fillStyle = '#444'; g.fillText('Flip a coin. If heads, this', 22, 254); g.fillText('attack does 10 more damage.', 22, 270);
  g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(18, 300, 216, 1); g.font = '10px system-ui'; g.fillText(`${String(i + 1).padStart(3, '0')}/120  ★`, 22, 330);
  return c;
}
function cardBack() {
  const [c, g] = cv(252, 352); if (!g) return c;
  g.fillStyle = '#1f3c8a'; g.fillRect(0, 0, 252, 352);
  const gr = g.createRadialGradient(126, 176, 10, 126, 176, 180); gr.addColorStop(0, '#5db2ff'); gr.addColorStop(1, '#14245a'); g.fillStyle = gr; g.fillRect(14, 14, 224, 324);
  g.strokeStyle = '#f2cf3d'; g.lineWidth = 6; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.moveTo(126, 176); g.lineTo(126 + Math.cos(a) * 70, 176 + Math.sin(a) * 70); } g.stroke();
  g.fillStyle = '#f2cf3d'; g.beginPath(); g.arc(126, 176, 26, 0, 7); g.fill();
  return c;
}
function linedPaper() {
  const [c, g] = cv(432, 558); if (!g) return c;
  g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, 432, 558);
  g.strokeStyle = 'rgba(80,130,200,.35)'; g.lineWidth = 1.5; for (let y = 70; y < 558; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(432, y); g.stroke(); }
  g.strokeStyle = 'rgba(220,80,90,.45)'; g.beginPath(); g.moveTo(56, 0); g.lineTo(56, 558); g.stroke();
  g.fillStyle = 'rgba(40,40,60,.75)'; g.font = 'italic 17px "Segoe Print", cursive';
  ['- hydrolysis of esters', '- SN1 vs SN2: carbocation!', '- telomerase = RT', 'scene 14 timing: 6f hold'].forEach((s, k) => g.fillText(s, 64, 106 + k * 40));
  return c;
}
