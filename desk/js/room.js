// Jerry's studio: the room around the desk, built for physically based rendering (units are metres).
// Bevelled geometry, tileable PBR textures (desk/tex), scanned glTF props (desk/models, Khronos sample
// assets), physical glass with real thickness, and a real HDR photograph outside the window.
import * as THREE from '../vendor/three.module.js';
import { RoundedBoxGeometry, GLTFLoader, mergeGeometries } from '../vendor/addons.js';
import { worldVert, glassScreenFrag, rainDropsFrag } from './studio-shaders.js';
import { notebookPage, ucscPoster, steamSprite, speckle, gpuLabel, detail } from './art.js';
import { subnauticaPoster, genshinPoster, eldenPoster } from './posters.js';

export const SCREEN = { w: 0.86, h: 0.86 * 720 / 1680, x: 0, y: 1.15, z: -0.5 };   // 21:9 ultrawide on a short stand, clear of the pen display
export const WIN = { w: 1.5, y0: 1.05, y1: 2.2, z: -0.8 };

// ---- textures ------------------------------------------------------------------------------------
const TL = new THREE.TextureLoader();
const srcCache = {};
let maxAniso = 8;
export function tex(name, { srgb = false, rx = 1, ry = 1 } = {}) {
  let entry = srcCache[name];
  if (!entry) {
    entry = srcCache[name] = { clones: [], loaded: false };
    entry.base = TL.load(name.includes('/') ? name : `tex/${name}.jpg`, () => { entry.loaded = true; entry.clones.forEach((c) => { c.needsUpdate = true; }); });
  }
  const t = entry.base.clone();
  if (!entry.loaded) { t.version = 0; entry.clones.push(t); }      // uploaded once the shared image arrives
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = maxAniso;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return t;
}
const canvasTex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; };
const pbr = (set, rx, ry, opt = {}) => new THREE.MeshPhysicalMaterial({
  map: tex(`${set}_albedo`, { srgb: true, rx, ry }), roughnessMap: tex(`${set}_rough`, { rx, ry }), normalMap: tex(`${set}_normal`, { rx, ry }),
  roughness: 1, ...opt,
});
// kept for cintiq.js: lays the old canvas detail texture over a material
const detailCache = {};
export const skin = (mat, kind, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(detailCache[kind] || (detailCache[kind] = detail(kind)));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (!mat.map) mat.map = t;
  return mat;
};

// ---- small helpers ---------------------------------------------------------------------------------
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export function buildRoom(scene, renderer, manager) {
  maxAniso = renderer.capabilities.getMaxAnisotropy();
  TL.manager = manager || THREE.DefaultLoadingManager;
  const gltf = new GLTFLoader(manager);
  const pulses = [];                                          // per-frame animation callbacks
  const shadowy = (m, cast = true, receive = true) => { m.castShadow = cast; m.receiveShadow = receive; return m; };
  const place = (m, x, y, z, o = {}) => {
    m.position.set(x, y, z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    shadowy(m, o.cast !== false, o.receive !== false); (o.parent || scene).add(m); return m;
  };
  const mesh = (geo, mat, x, y, z, o) => place(new THREE.Mesh(geo, mat), x, y, z, o);
  const rbox = (w, h, d, r, mat, x, y, z, o = {}) => mesh(new RoundedBoxGeometry(w, h, d, o.seg || 3, Math.min(r, w / 2, h / 2, d / 2) - 1e-5), mat, x, y, z, o);
  const cyl = (r1, r2, h, mat, x, y, z, o = {}) => mesh(new THREE.CylinderGeometry(r1, r2, h, o.seg || 48, 1, o.open || false), mat, x, y, z, o);
  const lathe = (pts, mat, x, y, z, o = {}) => mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), o.seg || 64), mat, x, y, z, o);
  const group = (x, y, z, ry = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; };
  const UP = new THREE.Vector3(0, 1, 0);
  const rod = (a, b, r, mat, parent) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 24), mat, 0, 0, 0, { parent });
    m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  };
  const tube = (pts, r, mat, parent, seg = 48) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 12), mat, 0, 0, 0, { parent });

  // ---- materials ---------------------------------------------------------------------------------------
  const M = {
    wall: pbr('plaster', 2.4, 1.6, { color: 0xf1ebe2 }),
    ceiling: pbr('plaster', 3, 3, { color: 0xf4efe8 }),
    floor: pbr('oak', 2.2, 2.2, { clearcoat: 0.25, clearcoatRoughness: 0.35, color: 0xe6d6c4 }),
    walnut: pbr('walnut', 1.2, 0.55, { clearcoat: 0.3, clearcoatRoughness: 0.3 }),
    oakDark: pbr('oak', 0.6, 1.4, { color: 0x8a6a52 }),
    trim: new THREE.MeshPhysicalMaterial({ color: 0xf3efe7, roughness: 0.45, clearcoat: 0.3, normalMap: tex('plaster_normal', { rx: 4, ry: 4 }), normalScale: new THREE.Vector2(0.2, 0.2) }),
    alu: new THREE.MeshPhysicalMaterial({ color: 0x2b2e33, metalness: 1, roughness: 1, roughnessMap: tex('brushed_rough', { rx: 2, ry: 2 }), normalMap: tex('brushed_normal', { rx: 2, ry: 2 }), normalScale: new THREE.Vector2(0.25, 0.25) }),
    silverAlu: new THREE.MeshPhysicalMaterial({ color: 0xc9ccd1, metalness: 1, roughness: 1, roughnessMap: tex('brushed_rough', { rx: 1, ry: 3 }), normalMap: tex('brushed_normal', { rx: 1, ry: 3 }), normalScale: new THREE.Vector2(0.2, 0.2) }),
    steel: new THREE.MeshPhysicalMaterial({ color: 0x1a1b1e, metalness: 0.9, roughness: 0.38 }),
    chrome: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.08 }),
    blackPlastic: new THREE.MeshPhysicalMaterial({ color: 0x0d0d0f, roughness: 0.42, clearcoat: 0.15, clearcoatRoughness: 0.5 }),
    matteBlack: new THREE.MeshPhysicalMaterial({ color: 0x111113, roughness: 0.75 }),
    softTouch: new THREE.MeshPhysicalMaterial({ color: 0x18181b, roughness: 0.9, sheen: 0.3, sheenRoughness: 0.8, sheenColor: new THREE.Color(0x444448) }),
    ceramic: new THREE.MeshPhysicalMaterial({ color: 0xf2eee6, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
    paper: new THREE.MeshPhysicalMaterial({ color: 0xf6f3ec, roughness: 0.92, sheen: 0.4, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.9 }),
    fabric: new THREE.MeshPhysicalMaterial({ color: 0xded6c8, roughness: 0.95, normalMap: tex('weave_normal', { rx: 30, ry: 6 }), normalScale: new THREE.Vector2(0.6, 0.6), sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xfff6e8) }),
    rug: new THREE.MeshPhysicalMaterial({ map: tex('rug_albedo', { srgb: true, rx: 1, ry: 0.65 }), normalMap: tex('rug_normal', { rx: 1, ry: 0.65 }), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 1, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xd8c7ad) }),
    // window / picture glass: real refraction through a thin slab, faint green body tint, smudges on the surface
    // window glass: thin float glass. Reflects the room (fresnel), faint green body tint, smudges change the gloss.
    glass: new THREE.MeshPhysicalMaterial({ color: 0xe8f4ee, metalness: 0, roughness: 0.25, roughnessMap: tex('smudge_rough', { rx: 1, ry: 1 }), transparent: true, opacity: 0.08,
      ior: 1.52, specularIntensity: 1, depthWrite: false }),
    // tempered, smoked side-panel glass for the PC: 4 mm thick, the edge shows its green body colour
    smokedGlass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, roughnessMap: tex('smudge_rough', { rx: 0.6, ry: 0.6 }), transmission: 1, thickness: 0.004, ior: 1.52,
      attenuationColor: new THREE.Color(0x5a6a66), attenuationDistance: 0.02, specularIntensity: 1 }),
    acrylic: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transmission: 1, thickness: 0.008, ior: 1.49, attenuationColor: new THREE.Color(0xeaf6ff), attenuationDistance: 0.4, clearcoat: 1, clearcoatRoughness: 0.02 }),
  };
  M.floor.normalScale = new THREE.Vector2(0.8, 0.8);
  M.wall.normalScale = new THREE.Vector2(0.45, 0.45);
  // the PC's side glass mirrors the bright room at a glancing angle and would hide the red build inside: tone its reflection down
  M.smokedGlass.envMapIntensity = 0.35; M.smokedGlass.userData.envSet = true;

  // ---- shell: walls, floor, ceiling, trim -----------------------------------------------------------------
  const WZ = WIN.z, WH = WIN.y1 - WIN.y0, WCY = (WIN.y0 + WIN.y1) / 2, RW = 3.8, RD = 3.3, RH = 2.5, ZB = WZ + RD;   // a compact study: 3.8 x 3.3 m, 2.5 m ceiling
  const wallBox = (w, h, d, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), M.wall, x, y, z);
  wallBox(RW, WIN.y0, 0.12, 0, WIN.y0 / 2, WZ - 0.06);
  wallBox(RW, RH - WIN.y1, 0.12, 0, (RH + WIN.y1) / 2, WZ - 0.06);
  for (const s of [-1, 1]) wallBox(RW / 2 - WIN.w / 2, WH, 0.12, s * (RW / 2 + WIN.w / 2) / 2, WCY, WZ - 0.06);
  wallBox(0.12, RH, RD, -RW / 2 - 0.06, RH / 2, WZ + RD / 2);
  wallBox(0.12, RH, RD, RW / 2 + 0.06, RH / 2, WZ + RD / 2);
  wallBox(RW, RH, 0.12, 0, RH / 2, ZB + 0.06);
  mesh(new THREE.BoxGeometry(RW, 0.04, RD), M.floor, 0, -0.02, WZ + RD / 2, { cast: false });
  mesh(new THREE.BoxGeometry(RW, 0.04, RD), M.ceiling, 0, RH + 0.02, WZ + RD / 2);
  // window reveal (the wall's thickness shows around the opening) and skirting / crown moulding
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.01, WH, 0.12), M.wall, s * (WIN.w / 2 + 0.005), WCY, WZ - 0.06);
  mesh(new THREE.BoxGeometry(WIN.w, 0.01, 0.12), M.wall, 0, WIN.y1 + 0.005, WZ - 0.06);
  const skirt = (len, x, z, ry) => { rbox(len, 0.09, 0.016, 0.004, M.trim, x, 0.045, z, { ry }); rbox(len, 0.05, 0.03, 0.01, M.trim, x, RH - 0.025, z, { ry }); };
  skirt(RW, 0, WZ + 0.008, 0); skirt(RD, -RW / 2 + 0.008, WZ + RD / 2, Math.PI / 2); skirt(RD, RW / 2 - 0.008, WZ + RD / 2, Math.PI / 2); skirt(RW, 0, ZB - 0.008, 0);
  // power outlet + light switch: the small things that make a room read as real
  const plate = (x, y, z, ry, two) => { const g = group(x, y, z, ry); rbox(0.07, 0.115, 0.008, 0.003, M.trim, 0, 0, 0, { parent: g });
    for (const dy of two ? [-0.025, 0.025] : [0]) rbox(0.034, 0.036, 0.004, 0.006, new THREE.MeshPhysicalMaterial({ color: 0xe9e4da, roughness: 0.35 }), 0, dy, 0.005, { parent: g }); };
  plate(0.62, 0.3, WZ + 0.004, 0, true); plate(RW / 2 - 0.004, 1.15, 1.95, -Math.PI / 2, false);

  // ---- the view outside is scene.background: a 2048 px-per-face photographic cubemap of a campus park by day
  //      (Humus, desk/hdr/park), an HDR panorama of a golf course at night. See setMood().

  // ---- window: aluminium frame, two panes of real glass, sill, roller blind -------------------------------------
  const frameBar = (w, h, x, y, z, d = 0.07) => rbox(w, h, d, 0.006, M.alu, x, y, z);
  frameBar(WIN.w, 0.05, 0, WIN.y1 - 0.025, WZ - 0.05); frameBar(WIN.w, 0.06, 0, WIN.y0 + 0.03, WZ - 0.05);
  for (const s of [-1, 1]) frameBar(0.05, WH, s * (WIN.w / 2 - 0.025), WCY, WZ - 0.05);
  frameBar(0.045, WH - 0.1, 0.0, WCY, WZ - 0.035, 0.05);                         // sliding sash meeting rail
  for (const s of [-1, 1]) {
    const pane = mesh(new THREE.BoxGeometry(WIN.w / 2 - 0.06, WH - 0.1, 0.006), M.glass, s * (WIN.w / 4 - 0.005), WCY, WZ - 0.05 + s * 0.012, { cast: false });
    pane.userData.isWindowGlass = true;
  }
  rbox(WIN.w + 0.16, 0.03, 0.2, 0.008, M.trim, 0, WIN.y0 - 0.015, WZ + 0.05);  // sill
  // roller blind, part-way down: woven linen with a weighted bottom rail
  const blindH = 0.26;
  rbox(WIN.w - 0.02, blindH, 0.004, 0.001, M.fabric, 0, WIN.y1 - blindH / 2 - 0.03, WZ - 0.005, { seg: 1 });
  rbox(WIN.w - 0.01, 0.018, 0.012, 0.005, M.alu, 0, WIN.y1 - blindH - 0.03, WZ - 0.005);
  cyl(0.024, 0.024, WIN.w + 0.03, M.trim, 0, WIN.y1 - 0.012, WZ - 0.005, { rz: Math.PI / 2 });
  rod([0.68, WIN.y1 - blindH - 0.03, WZ + 0.002], [0.68, WIN.y1 - blindH - 0.4, WZ + 0.002], 0.0015, new THREE.MeshPhysicalMaterial({ color: 0xd9d4ca, roughness: 0.6 }));
  // rain beads on the outside of the glass (night only)
  const rainMat = new THREE.ShaderMaterial({ vertexShader: worldVert, fragmentShader: rainDropsFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uAspect: { value: WIN.w / WH }, uAmount: { value: 0 }, uFlash: { value: 0 } } });
  const rainPlane = mesh(new THREE.PlaneGeometry(WIN.w - 0.1, WH - 0.1), rainMat, 0, WCY, WZ - 0.075, { cast: false, receive: false });
  rainPlane.userData.ptSkip = true;
  // ...and real water for the night: beads of water on the outside of both panes (refracting, so the path tracer sees them
  // too) plus thin falling rain streaks just beyond the glass, which the raster loop scrolls downward.
  const rain = buildRain();
  function buildRain() {
    const r = (() => { let s = 977; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
    const drops = [], bead = new THREE.SphereGeometry(1, 10, 7);
    const paneW = WIN.w / 2 - 0.06, paneH = WH - 0.1;
    for (const s of [-1, 1]) {
      const cx = s * (WIN.w / 4 - 0.005), face = WZ - 0.05 + s * 0.012 - 0.003;          // outside face of that pane
      for (let i = 0; i < 210; i++) {
        const big = r() < 0.18, rad = big ? 0.0032 + r() * 0.0028 : 0.0009 + r() * 0.0018;
        const x = cx + (r() - 0.5) * (paneW - 0.02), y = WCY + (r() - 0.5) * (paneH - 0.02);
        const g = bead.clone(); g.scale(rad, rad * (big ? 1.35 + r() * 0.5 : 1.05), rad * 0.42);   // a flattened bead, the heavy ones sag
        g.translate(x, y - (big ? rad * 0.2 : 0), face - rad * 0.45); drops.push(g);
        if (big && r() < 0.45) {                                                              // a short wet trail above a runner
          const len = 0.02 + r() * 0.06, tr = new THREE.CapsuleGeometry(rad * 0.28, len, 3, 6); tr.scale(1, 1, 0.4);
          tr.translate(x + (r() - 0.5) * 0.002, y + len / 2 + rad, face - rad * 0.12); drops.push(tr);
        }
      }
    }
    const water = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.02, transmission: 1, ior: 1.33, thickness: 0.002,
      specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6 });
    const beads = mesh(mergeGeometries(drops), water, 0, 0, 0, { cast: false, receive: false });
    beads.userData.isWater = true;
    // falling rain: thin slanted streaks in a slab of air 0.12-0.9 m outside the window. Built twice, one window-height apart,
    // so scrolling the mesh down by up to that height and wrapping is seamless.
    const streaks = [], SH = 1.6, lean = 0.08;
    for (let k = 0; k < 2; k++) for (let i = 0; i < 260; i++) {
      const len = 0.07 + r() * 0.12, w = 0.0007 + r() * 0.0007;
      const g = new THREE.BoxGeometry(w, len, w); g.rotateZ(lean);
      g.translate((r() - 0.5) * (WIN.w + 0.9), 0.85 + r() * SH + k * SH, WZ - 0.2 - r() * 0.8);
      streaks.push(g);
    }
    const streakMat = new THREE.MeshStandardMaterial({ color: 0xbfd0e6, roughness: 0.15, metalness: 0, emissive: 0x2a3547, emissiveIntensity: 0.6,
      transparent: true, opacity: 0.32, depthWrite: false });
    const fall = mesh(mergeGeometries(streaks), streakMat, 0, 0, 0, { cast: false, receive: false });
    beads.visible = fall.visible = false;
    let on = false;
    pulses.push((t) => { if (!on) return; const d = (t * 5.5) % SH; fall.position.set(Math.sin(lean) * d, -d, 0); });
    return { beads, fall, streakMat, set(v) { on = v; beads.visible = fall.visible = v; } };
  }

  // scanned glTF props (CC0 Khronos sample assets)
  const props = {};
  const loadProp = (name, setup) => gltf.load(`models/${name}.glb`, (g) => {
    g.scene.traverse((o) => {
      if (o.isLight) o.visible = false;
      if (o.isMesh) {
        o.castShadow = o.receiveShadow = true;
        for (const m of [].concat(o.material || [])) {             // a texture that wants a 2nd UV set the mesh doesn't have falls back to the 1st
          for (const k in m) { const v = m[k]; if (v && v.isTexture && v.channel > 0 && !o.geometry.attributes['uv' + v.channel]) v.channel = 0; }
        }
      }
    });
    props[name] = g.scene; setup(g.scene);
  });

  // ---- desk: walnut top on black steel legs ----------------------------------------------------------------------
  const DY = 0.75;
  rbox(2.2, 0.035, 0.98, 0.006, M.walnut, 0, DY - 0.0175, -0.285);
  for (const x of [-1.04, 1.04]) {                                               // sled legs
    rbox(0.04, DY - 0.04, 0.04, 0.004, M.steel, x, (DY - 0.035) / 2, -0.66);
    rbox(0.04, DY - 0.04, 0.04, 0.004, M.steel, x, (DY - 0.035) / 2, 0.09);
    rbox(0.04, 0.03, 0.8, 0.004, M.steel, x, DY - 0.055, -0.285);
    rbox(0.04, 0.02, 0.8, 0.004, M.steel, x, 0.01, -0.285);
  }
  rbox(2.04, 0.06, 0.02, 0.004, M.steel, 0, DY - 0.06, -0.72);                  // modesty rail
  // a felt desk mat under the keyboard and mouse
  rbox(0.9, 0.003, 0.36, 0.0015, new THREE.MeshPhysicalMaterial({ color: 0x3d3f44, roughness: 1, sheen: 1, sheenRoughness: 0.7, sheenColor: new THREE.Color(0x6a6c72),
    normalMap: tex('weave_normal', { rx: 40, ry: 16 }), normalScale: new THREE.Vector2(0.4, 0.4) }), -0.2, DY + 0.0015, 0.12, { seg: 1 });

  // ---- ultrawide monitor: thin bezel, curved-back housing, short desk stand -------------------------------------------
  //      A normal 34" ultrawide stand (foot plate + short neck with a cable pass-through) holding the panel low, with a clear
  //      gap between the screen's bottom edge and the top of the reclined pen display in front of it.
  const B = 0.008, SB = SCREEN.y - SCREEN.h / 2;                                 // SB: bottom edge of the glass
  rbox(SCREEN.w + B * 2, SCREEN.h + B * 2 + 0.012, 0.012, 0.004, M.blackPlastic, SCREEN.x, SCREEN.y - 0.006, SCREEN.z - 0.007);
  rbox(SCREEN.w * 0.9, SCREEN.h * 0.8, 0.045, 0.02, M.matteBlack, SCREEN.x, SCREEN.y - 0.01, SCREEN.z - 0.035);   // back housing
  rbox(SCREEN.w * 0.6, SCREEN.h * 0.55, 0.02, 0.01, M.matteBlack, SCREEN.x, SCREEN.y - 0.012, SCREEN.z - 0.062);  // rear bulge (electronics)
  rbox(0.15, 0.11, 0.022, 0.01, M.silverAlu, SCREEN.x, SCREEN.y - 0.03, SCREEN.z - 0.08);                       // VESA mount / hinge
  {
    const NZ = SCREEN.z - 0.104, NT = 0.024, base = DY + 0.012, top = SCREEN.y - 0.005, NW = 0.072, NH = top - base;
    // neck: extruded with a real cable pass-through cut out of its lower half, small bevels on every edge
    const nk = new THREE.Shape(), r = 0.012, hw = NW / 2;
    nk.moveTo(-hw + r, 0); nk.lineTo(hw - r, 0); nk.quadraticCurveTo(hw, 0, hw, r); nk.lineTo(hw * 0.86, NH - r); nk.quadraticCurveTo(hw * 0.86, NH, hw * 0.86 - r, NH);
    nk.lineTo(-hw * 0.86 + r, NH); nk.quadraticCurveTo(-hw * 0.86, NH, -hw * 0.86, NH - r); nk.lineTo(-hw, r); nk.quadraticCurveTo(-hw, 0, -hw + r, 0);
    const hole = new THREE.Path(), hr = 0.013, hy0 = 0.045, hy1 = Math.min(NH * 0.42, 0.11);
    hole.absarc(0, hy0, hr, Math.PI, 0, false); hole.absarc(0, hy1, hr, 0, Math.PI, false); nk.holes.push(hole);
    const neckGeo = new THREE.ExtrudeGeometry(nk, { depth: NT - 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 3, curveSegments: 16 });
    neckGeo.translate(0, 0, -(NT - 0.004) / 2);
    mesh(neckGeo, M.silverAlu, SCREEN.x, base, NZ);
    // foot: a slim crescent-fronted plate, the neck sits at its back
    const ft = new THREE.Shape(), FW = 0.36, FD = 0.21, fr = 0.05;
    ft.moveTo(-FW / 2 + fr, 0); ft.lineTo(FW / 2 - fr, 0); ft.quadraticCurveTo(FW / 2, 0, FW / 2, fr * 0.8);
    ft.quadraticCurveTo(FW / 2 - 0.02, FD * 0.75, 0, FD); ft.quadraticCurveTo(-FW / 2 + 0.02, FD * 0.75, -FW / 2, fr * 0.8); ft.quadraticCurveTo(-FW / 2, 0, -FW / 2 + fr, 0);
    const footGeo = new THREE.ExtrudeGeometry(ft, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 4, curveSegments: 24 });
    footGeo.rotateX(Math.PI / 2); footGeo.translate(0, 0.011, 0);              // shape y -> +z (toward the viewer), plate top at y≈0.014
    mesh(footGeo, M.silverAlu, SCREEN.x, DY, NZ - 0.035);
    rbox(0.09, 0.006, 0.05, 0.003, M.matteBlack, SCREEN.x, DY + 0.0145, NZ, { cast: false });      // collar where the neck meets the foot
    // the display cable running down the back of the neck and out through the pass-through
    tube([[0.012, SCREEN.y - 0.09, SCREEN.z - 0.093], [0.006, top - 0.06, NZ - 0.02], [0, base + hy1 + 0.01, NZ - 0.004], [0, base + (hy0 + hy1) / 2, NZ], [0, base + hy0 - 0.008, NZ - 0.02], [-0.012, DY + 0.006, NZ - 0.06], [-0.06, DY + 0.004, NZ - 0.15]],
      0.0028, M.matteBlack, scene, 64);
  }
  // logo strip on the chin catches the light
  rbox(0.05, 0.002, 0.001, 0.0005, M.chrome, 0, SB - 0.009, SCREEN.z - 0.0005, { cast: false });
  const screenMat = new THREE.ShaderMaterial({
    vertexShader: worldVert, fragmentShader: glassScreenFrag, blending: THREE.NoBlending,
    uniforms: { uCube: { value: null }, uCam: { value: new THREE.Vector3() }, uFlash: { value: 0 }, uStrength: { value: 1 } },
  });
  const screen = mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat, SCREEN.x, SCREEN.y, SCREEN.z, { cast: false, receive: false });
  const monitorLight = new THREE.RectAreaLight(0xb4c4ff, 1.7, SCREEN.w, SCREEN.h);   // the screen's glow (kept modest: the room's light is warm)
  monitorLight.position.set(SCREEN.x, SCREEN.y, SCREEN.z + 0.01); monitorLight.lookAt(SCREEN.x, SCREEN.y, 2); scene.add(monitorLight);

  // ---- mechanical keyboard (75%): aluminium case, individual sculpted keycaps -------------------------------------------
  {
    const kb = group(-0.62, DY, 0.1, 0.1), u = 0.019, rows = [15, 15, 15, 14, 14, 10];
    rbox(0.33, 0.024, 0.128, 0.006, M.silverAlu, 0, 0.012, 0, { parent: kb });
    rbox(0.316, 0.004, 0.114, 0.002, M.matteBlack, 0, 0.0245, 0, { parent: kb, cast: false });
    const caps = [], accents = [], capGeo = (w) => new RoundedBoxGeometry(w - 0.0025, 0.009, u - 0.0025, 2, 0.0022);
    rows.forEach((n, r) => {
      const z = -0.047 + r * u, widths = Array(n).fill(1);
      if (r === 2) { widths[0] = 1.5; widths[n - 1] = 1.5; } if (r === 3) { widths[0] = 1.75; widths[n - 1] = 2.25; }
      if (r === 4) { widths[0] = 2.25; widths[n - 1] = 1.75; } if (r === 5) { widths.splice(3, 4, 6.25); }
      const total = widths.reduce((a, b) => a + b, 0); let x = -total * u / 2;
      widths.forEach((w, i) => {
        const g = capGeo(w * u); g.translate(x + w * u / 2, 0.031 - r * 0.0006, z); g.rotateX(0);
        ((r === 0 && i === 0) || (r === 3 && i === widths.length - 1) ? accents : caps).push(g); x += w * u;
      });
    });
    mesh(mergeGeometries(caps), new THREE.MeshPhysicalMaterial({ color: 0xe9e4d8, roughness: 0.55, sheen: 0.2, sheenColor: new THREE.Color(0xffffff) }), 0, 0, 0, { parent: kb });
    mesh(mergeGeometries(accents), new THREE.MeshPhysicalMaterial({ color: 0xd9653b, roughness: 0.5 }), 0, 0, 0, { parent: kb });
    tube([[0, 0.012, -0.064], [0.01, 0.004, -0.12], [0.08, 0.003, -0.2], [0.3, 0.004, -0.28]], 0.0022, M.matteBlack, kb, 32);
  }
  // ---- mouse: sculpted shell, scroll wheel, cable-free -----------------------------------------------------------------------
  {
    const mg = group(0.36, DY, 0.12, -0.08);
    const shell = lathe([[0, 0], [0.026, 0.002], [0.03, 0.012], [0.027, 0.026], [0.016, 0.036], [0, 0.038]], M.softTouch, 0, 0, 0, { parent: mg, seg: 48 });
    shell.scale.set(1, 1, 1.9);
    rbox(0.006, 0.01, 0.016, 0.003, M.matteBlack, 0, 0.036, -0.02, { parent: mg });
    rbox(0.001, 0.008, 0.05, 0.0005, M.blackPlastic, 0, 0.034, -0.03, { parent: mg, cast: false });
  }

  // ---- architect desk lamp: weighted base, two arms with springs, aluminium shade, warm LED ----------------------------------------
  const LX = -0.93, LZ = -0.6, J1 = [LX, DY + 0.035, LZ], J2 = [LX - 0.07, DY + 0.36, LZ], J3 = [LX + 0.22, DY + 0.52, LZ + 0.04];
  cyl(0.08, 0.085, 0.025, M.steel, LX, DY + 0.0125, LZ);
  for (const [a, b] of [[J1, J2], [J2, J3]]) for (const o of [-0.008, 0.008]) rod([a[0], a[1], a[2] + o], [b[0], b[1], b[2] + o], 0.0045, M.steel);
  rod([J1[0] + 0.015, J1[1] + 0.03, J1[2]], [J2[0] + 0.02, J2[1] - 0.06, J2[2]], 0.0025, M.chrome);
  for (const j of [J1, J2, J3]) cyl(0.012, 0.012, 0.026, M.chrome, ...j, { rx: Math.PI / 2 });
  const shade = group(...J3); shade.rotation.z = 0.55;
  lathe([[0.016, 0], [0.02, -0.02], [0.03, -0.045], [0.07, -0.11], [0.072, -0.115], [0.0715, -0.116]], new THREE.MeshPhysicalMaterial({ color: 0x1e3b33, roughness: 0.35, clearcoat: 0.8, side: THREE.DoubleSide }), 0, 0, 0, { parent: shade });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd9a8, emissiveIntensity: 6 });
  mesh(new THREE.SphereGeometry(0.022, 24, 16), bulbMat, 0, -0.07, 0, { parent: shade, cast: false, receive: false });
  const lamp = new THREE.SpotLight(0xffc98f, 6, 4, 0.78, 0.6, 2);
  lamp.position.set(J3[0] + 0.04, J3[1] - 0.08, J3[2]); lamp.target.position.set(-0.55, DY, -0.25);
  lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0002; lamp.shadow.normalBias = 0.01; lamp.shadow.radius = 6; lamp.shadow.camera.near = 0.02;
  scene.add(lamp, lamp.target);

  // ---- ceramic mug of hot chocolate, steaming ------------------------------------------------------------------------------
  const MX = -0.47, MZ = -0.3;
  lathe([[0, 0], [0.034, 0], [0.036, 0.004], [0.038, 0.09], [0.0405, 0.095], [0.036, 0.095], [0.034, 0.09], [0.032, 0.008], [0, 0.008]], M.ceramic, MX, DY, MZ);
  cyl(0.0335, 0.0335, 0.002, new THREE.MeshPhysicalMaterial({ color: 0x3b1d0e, roughness: 0.15, clearcoat: 1 }), MX, DY + 0.079, MZ, { cast: false });
  mesh(new THREE.TorusGeometry(0.024, 0.0065, 16, 40, Math.PI * 1.25), M.ceramic, MX - 0.04, DY + 0.05, MZ, { rz: Math.PI * 0.62 + Math.PI });
  const steamMat = new THREE.SpriteMaterial({ map: canvasTex(steamSprite()), transparent: true, depthWrite: false, opacity: 0.5 });
  const steam = [];
  for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(steamMat.clone()); s.userData.o = i / 9; s.userData.ptSkip = true; scene.add(s); steam.push(s); }
  pulses.push((t) => steam.forEach((s) => {
    const p = (t * 0.22 + s.userData.o) % 1;
    s.position.set(MX + Math.sin(t * 0.9 + s.userData.o * 20) * 0.012 * (0.3 + p), DY + 0.085 + p * 0.18, MZ + Math.cos(t * 0.7 + s.userData.o * 13) * 0.01 * p);
    const sc = 0.035 + p * 0.09; s.scale.set(sc, sc * 1.4, 1); s.material.opacity = 0.42 * Math.sin(Math.sqrt(p) * Math.PI) * (1 - p * 0.5);
  }));

  // ---- lab notebooks, sketches, pencils ---------------------------------------------------------------------------------------
  {
    const nb = group(0.86, DY + 0.03, 0.02, -0.22);                             // lying on the card binder (clutter.js)
    rbox(0.41, 0.01, 0.275, 0.003, new THREE.MeshPhysicalMaterial({ color: 0x17171c, roughness: 0.7, sheen: 0.3 }), 0, 0.005, 0, { parent: nb });
    for (const [i, x] of [[0, -0.1], [1, 0.1]]) {
      const page = mesh(new THREE.BoxGeometry(0.195, 0.008, 0.262), M.paper, x, 0.014, 0, { parent: nb });
      const top = mesh(new THREE.PlaneGeometry(0.193, 0.26), new THREE.MeshPhysicalMaterial({ map: canvasTex(notebookPage(i)), roughness: 0.9 }), x, 0.0182, 0, { parent: nb, cast: false, rx: -Math.PI / 2 });
      top.rotation.z = 0; page.rotation.z = (i ? -1 : 1) * 0.015;
    }
    const comp = canvasTex(speckle('#101010', ['#f4f4f4', '#e0e0e0', '#bdbdbd'], 21));
    [[new THREE.MeshPhysicalMaterial({ map: comp, roughness: 0.7 }), 0.3], [new THREE.MeshPhysicalMaterial({ color: 0x2f5d8a, roughness: 0.6 }), 0.12],
      [new THREE.MeshPhysicalMaterial({ map: comp, roughness: 0.7 }), -0.2], [new THREE.MeshPhysicalMaterial({ color: 0x7a2f38, roughness: 0.6 }), 0.05]].forEach(([m, ry], i) =>
      rbox(0.19 - i * 0.004, 0.015, 0.25, 0.002, m, -0.62 + i * 0.006, DY + 0.0075 + i * 0.0155, -0.63, { ry }));
  }
  [[-0.9, -0.14, 0.5], [-0.76, -0.32, -0.25], [-0.36, -0.52, 0.9], [0.4, -0.4, -0.4], [-0.98, 0.1, 1.3], [0.2, -0.56, 0.2]].forEach(([x, z, ry], i) => {
    const y = DY + 0.0008 + i * 0.0009;
    const sheet = mesh(new THREE.PlaneGeometry(0.297, 0.21), new THREE.MeshPhysicalMaterial({ map: tex(`../media/sketches/s${i + 1}.jpg`, { srgb: true }), roughness: 0.95, sheen: 0.3, sheenColor: new THREE.Color(0xffffff) }), x, y, z, { cast: false, rx: -Math.PI / 2 });
    sheet.rotation.z = ry; sheet.material.map.wrapS = sheet.material.map.wrapT = THREE.ClampToEdgeWrapping;
  });
  const pencil = (x, z, ry, color) => {
    const g = group(x, DY + 0.0036, z, ry), o = { parent: g, rz: Math.PI / 2 };
    cyl(0.0036, 0.0036, 0.15, new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.6 }), 0, 0, 0, { ...o, seg: 6 });
    cyl(0.0009, 0.0036, 0.014, new THREE.MeshPhysicalMaterial({ color: 0xd8b48a, roughness: 0.8 }), -0.082, 0, 0, { ...o, seg: 6 });
    cyl(0.0002, 0.0009, 0.004, M.matteBlack, -0.091, 0, 0, o);
    cyl(0.0038, 0.0038, 0.008, M.silverAlu, 0.079, 0, 0, o);
    cyl(0.0035, 0.0035, 0.008, new THREE.MeshPhysicalMaterial({ color: 0xe58f9a, roughness: 0.9 }), 0.087, 0, 0, o);
  };
  [[-0.67, -0.17, 0.4, 0xe8b923], [-0.6, -0.42, 2.1, 0xe8b923], [0.42, -0.3, -0.7, 0x2d6fb8], [-0.62, -0.02, 1.1, 0xc0392b], [0.24, -0.58, 2.8, 0xe8b923]]   // kept clear of the headset (clutter.js HEADSET).forEach((p) => pencil(...p));

  // ---- the PC: mid-tower with a 4 mm tempered-glass side, AIO, three front fans, big GPU ------------------------------------------
  const pc = buildPC();
  function buildPC() {
    // Local frame: -x is the tempered-glass side, +x the motherboard tray, +z the front (mesh, radiator, fans), -z the rear I/O.
    // Turned so the glass faces the room nearly square-on (pi/2 would be dead straight), a sliver of the front mesh showing.
    const W = 0.235, H = 0.49, D = 0.46, g = group(0.82, DY + 0.012, -0.42, 0.5), P = { parent: g };   // front (fans) toward the camera, turned ~28 deg so the left glass side shows
    const caseM = new THREE.MeshPhysicalMaterial({ color: 0x0e0e10, metalness: 0.6, roughness: 0.45, clearcoat: 0.2, normalMap: tex('brushed_normal', { rx: 3, ry: 3 }), normalScale: new THREE.Vector2(0.05, 0.05) });
    const mesh8 = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: 0.6, metalness: 0.4, normalMap: tex('weave_normal', { rx: 18, ry: 30 }), normalScale: new THREE.Vector2(1.5, 1.5) });
    const sleeve = (rx) => new THREE.MeshPhysicalMaterial({ color: 0x141416, roughness: 0.75, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x3c3c42),
      normalMap: tex('weave_normal', { rx, ry: 1 }), normalScale: new THREE.Vector2(0.7, 0.7) });
    const V = (a) => new THREE.Vector3(...a);
    const bezierTube = (p0, d0, p3, d3, k0, k3, r, mat) => mesh(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(V(p0), V(p0).addScaledVector(V(d0), k0), V(p3).addScaledVector(V(d3), k3), V(p3)), 72, r, 16), mat, 0, 0, 0, P);
    // ribbon of individually sleeved wires (24-pin, 16-pin) following one path, spread along `side`
    const wires = (pts, n, gap, r, side, mat) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * gap; tube(pts.map((p) => p.map((v, j) => v + side[j] * o)), r, mat, g, 56); } };

    // shell: solid right panel, top, bottom, front mesh, rear
    rbox(0.006, H, D, 0.003, caseM, W / 2 - 0.003, H / 2, 0, P);
    rbox(W, 0.01, D, 0.004, caseM, 0, H - 0.005, 0, P);
    rbox(W, 0.018, D, 0.006, caseM, 0, 0.009, 0, P);
    // perforated front: a hex-hole steel mesh, so the front fans and their light show through like a real mesh case
    const holes = document.createElement('canvas'); holes.width = holes.height = 64;
    { const g2 = holes.getContext('2d'); if (g2) { g2.fillStyle = '#fff'; g2.fillRect(0, 0, 64, 64); g2.fillStyle = '#000';
      for (const [hx, hy] of [[16, 16], [48, 16], [0, 48], [32, 48], [64, 48]]) { g2.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; g2.lineTo(hx + Math.cos(a) * 12, hy + Math.sin(a) * 12); } g2.fill(); } } }
    const holeMap = new THREE.CanvasTexture(holes); holeMap.wrapS = holeMap.wrapT = THREE.RepeatWrapping; holeMap.repeat.set(22, 46);
    const frontMesh = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0e, roughness: 0.55, metalness: 0.6, alphaMap: holeMap, alphaTest: 0.5, side: THREE.DoubleSide });
    rbox(W, H, 0.004, 0.002, frontMesh, 0, H / 2, D / 2 - 0.004, P);
    for (const [fw, fh, fx, fy] of [[W, 0.02, 0, 0.01], [W, 0.02, 0, H - 0.01], [0.012, H, -W / 2 + 0.006, H / 2], [0.012, H, W / 2 - 0.006, H / 2]])
      rbox(fw, fh, 0.012, 0.003, mesh8, fx, fy, D / 2 - 0.006, P);                       // solid frame around the mesh
    rbox(W, H, 0.006, 0.002, caseM, 0, H / 2, -D / 2 + 0.003, P);
    for (const [x, z] of [[-0.09, -0.19], [0.09, -0.19], [-0.09, 0.19], [0.09, 0.19]]) cyl(0.012, 0.014, 0.012, M.softTouch, x, -0.006, z, P);
    // glass side: 4 mm slab with polished edges, held by four thumb screws
    const glass = rbox(0.004, H - 0.012, D - 0.012, 0.0018, M.smokedGlass, -W / 2 + 0.002, H / 2, 0, { ...P, cast: false });
    glass.userData.isGlass = true;
    for (const y of [0.03, H - 0.03]) for (const z of [-D / 2 + 0.025, D / 2 - 0.025]) cyl(0.006, 0.006, 0.008, M.chrome, -W / 2 - 0.002, y, z, { ...P, rz: Math.PI / 2, seg: 24 });

    // motherboard (ATX, 305 x 244 mm) against the tray, top-rear corner under the top panel by the rear I/O
    const MBF = W / 2 - 0.032;                                                     // front face of the board (x)
    rbox(0.004, 0.305, 0.244, 0.002, new THREE.MeshPhysicalMaterial({ map: canvasTex(pcbTexture()), roughness: 0.55, metalness: 0.2, clearcoat: 0.4 }), MBF + 0.002, 0.315, -0.093, P);
    rbox(0.02, 0.1, 0.024, 0.003, M.silverAlu, MBF - 0.01, 0.39, -0.19, P);       // VRM heatsinks, rear and top
    rbox(0.02, 0.024, 0.1, 0.003, M.silverAlu, MBF - 0.01, 0.445, -0.12, P);
    rbox(0.024, 0.1, 0.022, 0.003, caseM, MBF - 0.012, 0.395, -0.208, P);         // rear I/O shroud
    rbox(0.01, 0.05, 0.05, 0.004, caseM, MBF - 0.005, 0.2, -0.02, P);             // chipset
    rbox(0.006, 0.05, 0.13, 0.002, M.silverAlu, MBF - 0.003, 0.215, -0.125, P);   // lower M.2 heatsink plate
    for (const y of [0.235, 0.205]) rbox(0.001, 0.002, 0.11, 0.0005, M.matteBlack, MBF - 0.0062, y, -0.125, { ...P, cast: false });
    rbox(0.006, 0.022, 0.08, 0.002, M.silverAlu, MBF - 0.003, 0.322, -0.1, P);     // M.2 shield
    rbox(0.008, 0.007, 0.09, 0.002, M.silverAlu, MBF - 0.004, 0.29, -0.13, P);     // reinforced PCIe x16 slot
    // 24-pin: connector on the board's front edge, wires through the tray grommet
    rbox(0.012, 0.055, 0.012, 0.002, M.blackPlastic, MBF - 0.006, 0.33, 0.02, P);
    wires([[MBF - 0.008, 0.33, 0.026], [MBF - 0.008, 0.33, 0.04], [MBF + 0.01, 0.33, 0.052], [W / 2 - 0.008, 0.33, 0.056]], 6, 0.0085, 0.0028, [0, 1, 0], sleeve(6));

    // RAM: four DIMMs with diffused RGB light bars (facing the glass)
    const RED = 0xff1a1a;                                                         // every RGB element in the build is one deep, clean red
    const ramLED = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: RED, emissiveIntensity: 3, roughness: 0.3 });
    for (let i = 0; i < 4; i++) {
      const z = -0.027 + i * 0.0095;
      rbox(0.04, 0.133, 0.007, 0.002, caseM, MBF - 0.02, 0.38, z, P);
      rbox(0.002, 0.128, 0.0072, 0.0008, M.silverAlu, MBF - 0.03, 0.38, z, { ...P, cast: false });
      rbox(0.007, 0.13, 0.006, 0.002, ramLED, MBF - 0.0435, 0.38, z, { ...P, cast: false });
    }

    // AIO pump head on the CPU, LCD + LED ring facing the glass
    const PZ = -0.115, PY = 0.38;
    const pump = group(MBF - 0.02, PY, PZ, 0, g); pump.rotation.z = -Math.PI / 2;
    cyl(0.032, 0.034, 0.04, M.blackPlastic, 0, 0, 0, { parent: pump });
    cyl(0.035, 0.035, 0.006, M.silverAlu, 0, 0.012, 0, { parent: pump });
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: RED, emissiveIntensity: 4 });
    mesh(new THREE.TorusGeometry(0.0305, 0.0018, 12, 64), ringMat, 0, -0.0205, 0, { parent: pump, rx: Math.PI / 2, cast: false });
    cyl(0.027, 0.027, 0.002, new THREE.MeshStandardMaterial({ color: 0x050405, emissive: 0x4a0606, emissiveIntensity: 2, roughness: 0.1 }), 0, -0.021, 0, { parent: pump, cast: false });

    // 280 mm radiator at the front: two 140 mm fans pulling through it, end tank on top with both barbed fittings
    const RZ = D / 2 - 0.031, RTOP = 0.42, ETY = RTOP + 0.017;
    rbox(0.126, 0.28, 0.027, 0.002, mesh8, 0, RTOP - 0.14, RZ, P);                // fin core
    for (const s of [-1, 1]) rbox(0.009, 0.296, 0.028, 0.002, caseM, s * 0.067, RTOP - 0.148, RZ, P);   // side rails
    rbox(0.143, 0.034, 0.036, 0.008, M.blackPlastic, 0, ETY, RZ, P);              // end tank
    rbox(0.143, 0.016, 0.03, 0.005, M.blackPlastic, 0, RTOP - 0.288, RZ, P);      // return cap
    const tankFace = RZ - 0.018, pumpSide = Math.sqrt(0.034 * 0.034 - 0.012 * 0.012);
    const aio = sleeve(60), ferrule = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0e, roughness: 0.35, clearcoat: 0.6 });
    const pumpDir = [-0.62, 0, 0.785];                                             // swivel elbows angle toward the glass and front
    [[0.012, -0.018], [-0.012, 0.016]].forEach(([dy, tx]) => {
      // pump side: stub out of the housing, swivel elbow, crimped ferrule
      const b0 = [MBF - 0.026, PY + dy, PZ + pumpSide - 0.002], b1 = [b0[0], b0[1], b0[2] + 0.008];
      rod(b0, b1, 0.0068, M.blackPlastic, g);
      const f1 = b1.map((v, i) => v + pumpDir[i] * 0.016);
      rod(b1, f1, 0.0074, ferrule, g); cyl(0.0078, 0.0078, 0.0015, M.silverAlu, ...b1.map((v, i) => v + pumpDir[i] * 0.003), { parent: g, ry: 0 }).quaternion.setFromUnitVectors(UP, V(pumpDir).normalize());
      // end-tank side: barbed fitting + ferrule pointing back into the case
      const e0 = [tx, ETY, tankFace], e1 = [tx, ETY, tankFace - 0.008], e2 = [tx, ETY, tankFace - 0.022];
      rod(e0, e1, 0.0062, M.silverAlu, g); rod(e1, e2, 0.0074, ferrule, g);
      bezierTube(f1, pumpDir, e2, [0, 0, -1], 0.075, 0.095, 0.0062, aio);
    });
    const fans = [];
    const fan = (x, y, z, ry, size, ledColor) => {
      const fg = group(x, y, z, ry, g);
      const s = size, frameShape = new THREE.Shape(); const r = 0.008;
      frameShape.moveTo(-s / 2 + r, -s / 2); frameShape.lineTo(s / 2 - r, -s / 2); frameShape.quadraticCurveTo(s / 2, -s / 2, s / 2, -s / 2 + r);
      frameShape.lineTo(s / 2, s / 2 - r); frameShape.quadraticCurveTo(s / 2, s / 2, s / 2 - r, s / 2); frameShape.lineTo(-s / 2 + r, s / 2);
      frameShape.quadraticCurveTo(-s / 2, s / 2, -s / 2, s / 2 - r); frameShape.lineTo(-s / 2, -s / 2 + r); frameShape.quadraticCurveTo(-s / 2, -s / 2, -s / 2 + r, -s / 2);
      const hole = new THREE.Path(); hole.absarc(0, 0, s * 0.47, 0, Math.PI * 2, true); frameShape.holes.push(hole);
      const fr = mesh(new THREE.ExtrudeGeometry(frameShape, { depth: 0.025, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2, curveSegments: 48 }), M.blackPlastic, 0, 0, -0.0125, { parent: fg });
      fr.castShadow = false;
      const led = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: ledColor, emissiveIntensity: 3.5 });
      mesh(new THREE.TorusGeometry(s * 0.47, 0.0025, 10, 96), led, 0, 0, 0.012, { parent: fg, cast: false });
      const rotor = new THREE.Group(); fg.add(rotor);
      cyl(s * 0.13, s * 0.13, 0.02, M.blackPlastic, 0, 0, 0, { parent: rotor, rx: Math.PI / 2 });
      const bladeShape = new THREE.Shape(); bladeShape.moveTo(0, 0); bladeShape.quadraticCurveTo(s * 0.16, s * 0.18, s * 0.08, s * 0.45); bladeShape.quadraticCurveTo(-s * 0.06, s * 0.3, -s * 0.03, 0);
      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.0012, bevelEnabled: false, curveSegments: 16 });
      const translucent = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, transmission: 0.6, thickness: 0.001, emissive: ledColor, emissiveIntensity: 0.35 });
      for (let i = 0; i < 9; i++) { const b = mesh(bladeGeo, translucent, 0, 0, 0, { parent: rotor, cast: false }); b.rotation.set(0.5, 0, (i / 9) * Math.PI * 2); b.translateY(s * 0.1); }
      fans.push({ rotor, speed: 9 + Math.random() * 3 }); return led;
    };
    const frontLED = RED;
    [RTOP - 0.21, RTOP - 0.07].forEach((y) => fan(0, y, RZ - 0.0265, Math.PI, 0.14, frontLED));   // LED side faces into the case
    fan(0, 0.385, -D / 2 + 0.02, 0, 0.12, RED);                                              // rear exhaust

    // GPU: RTX 5090 Founders-Edition-like, 304 x 137 x 2 slots. In the x16 slot it lies flat: length front-to-back (z),
    // height out from the board toward the glass (x), thickness vertical (y), fans facing down, backplate up.
    const GL = 0.304, GH = 0.137, GT = 0.04, gpu = group(MBF - 0.004 - GH / 2, 0.278, -D / 2 + 0.006 + 0.0015 + GL / 2, 0, g), GP = { parent: gpu };
    const gun = new THREE.MeshPhysicalMaterial({ color: 0x2a2c31, metalness: 0.9, roughness: 0.33, clearcoat: 0.35, clearcoatRoughness: 0.3,
      normalMap: tex('brushed_normal', { rx: 1, ry: 4 }), normalScale: new THREE.Vector2(0.12, 0.12) });
    const fin = new THREE.MeshStandardMaterial({ color: 0xaeb2b8, metalness: 1, roughness: 0.32 });
    const plate = (holes, y) => {                                                 // a die-cast face (x = card height, z = length)
      const sh = new THREE.Shape(), a = GH / 2 - 0.0015, b = GL / 2 - 0.002, r = 0.006;
      sh.moveTo(-a + r, -b); sh.lineTo(a - r, -b); sh.quadraticCurveTo(a, -b, a, -b + r); sh.lineTo(a, b - r); sh.quadraticCurveTo(a, b, a - r, b);
      sh.lineTo(-a + r, b); sh.quadraticCurveTo(-a, b, -a, b - r); sh.lineTo(-a, -b + r); sh.quadraticCurveTo(-a, -b, -a + r, -b);
      holes.forEach((h) => sh.holes.push(h));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.0024, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 1, curveSegments: 40 });
      geo.rotateX(-Math.PI / 2); return mesh(geo, gun, 0, y, 0, GP);
    };
    const FZ = 0.077, FR = 0.056, WZ0 = 0.056, WZ1 = 0.142;
    plate([FZ, -FZ].map((z) => { const p = new THREE.Path(); p.absarc(0, z, FR + 0.001, 0, Math.PI * 2, true); return p; }), -GT / 2);
    plate([1, -1].map((s) => { const p = new THREE.Path(); p.moveTo(-0.056, s * WZ0); p.lineTo(0.056, s * WZ0); p.lineTo(0.056, s * WZ1); p.lineTo(-0.056, s * WZ1); p.closePath(); return p; }), GT / 2 - 0.0032);
    // frame: glass-side edge with the lit centre block, board-side rail, end caps
    for (const y of [GT / 2 - 0.004, -GT / 2 + 0.004]) rbox(0.005, 0.007, GL, 0.002, gun, -GH / 2 + 0.0025, y, 0, GP);
    rbox(0.0016, 0.0016, GL - 0.012, 0.0007, M.silverAlu, -GH / 2 - 0.0002, GT / 2 - 0.0085, 0, { ...GP, cast: false });
    rbox(0.0016, 0.0016, GL - 0.012, 0.0007, M.silverAlu, -GH / 2 - 0.0002, -GT / 2 + 0.0085, 0, { ...GP, cast: false });
    rbox(0.007, GT, 2 * WZ0, 0.002, gun, -GH / 2 + 0.0035, 0, 0, GP);
    rbox(0.005, GT, GL, 0.002, gun, GH / 2 - 0.0025, 0, 0, GP);
    for (const s of [-1, 1]) rbox(GH, GT, 0.01, 0.003, gun, 0, 0, s * (GL / 2 - 0.005), GP);
    rbox(GH - 0.012, GT - 0.008, 2 * WZ0 - 0.004, 0.002, M.matteBlack, 0, 0, 0, GP);   // PCB + vapour chamber core
    // flow-through fin stacks at both ends, seen through the edge and the backplate windows
    const fins = [];
    for (const s of [-1, 1]) for (let z = WZ0 + 0.0015; z < WZ1; z += 0.0021) { const fg2 = new THREE.BoxGeometry(GH - 0.014, GT - 0.01, 0.0004); fg2.translate(0, 0, s * z); fins.push(fg2); }
    mesh(mergeGeometries(fins), fin, 0, 0, 0, { ...GP, cast: false });
    for (const s of [-1, 1]) for (const x of [-0.03, 0, 0.03]) cyl(0.003, 0.003, WZ1 - WZ0, M.chrome, x, 0.004, s * (WZ0 + WZ1) / 2, { ...GP, rx: Math.PI / 2, seg: 12 });   // heat pipes
    // two fans, facing down, with tip rings like the FE's
    const gpuBlade = new THREE.Shape(); gpuBlade.moveTo(0, 0); gpuBlade.quadraticCurveTo(0.017, 0.016, 0.011, 0.04); gpuBlade.quadraticCurveTo(-0.004, 0.028, -0.006, 0);
    const bladeGeo2 = new THREE.ExtrudeGeometry(gpuBlade, { depth: 0.001, bevelEnabled: false, curveSegments: 12 });
    const gpuFanMat = new THREE.MeshPhysicalMaterial({ color: 0x111114, roughness: 0.5, clearcoat: 0.3 });
    for (const z of [FZ, -FZ]) {
      const fg = new THREE.Group(); fg.position.set(0, -GT / 2 + 0.008, z); fg.rotation.x = Math.PI / 2; gpu.add(fg);   // local +z points down
      const rotor = new THREE.Group(); fg.add(rotor);
      cyl(0.019, 0.019, 0.01, gpuFanMat, 0, 0, 0, { parent: rotor, rx: Math.PI / 2, cast: false });
      cyl(0.012, 0.012, 0.001, M.silverAlu, 0, 0, 0.0055, { parent: rotor, rx: Math.PI / 2, cast: false });
      for (let i = 0; i < 7; i++) { const b = mesh(bladeGeo2, gpuFanMat, 0, 0, 0, { parent: rotor, cast: false }); b.rotation.set(0.45, 0, (i / 7) * Math.PI * 2); b.translateY(0.014); }
      mesh(new THREE.TorusGeometry(FR - 0.003, 0.0015, 8, 64), gpuFanMat, 0, 0, 0, { parent: rotor, cast: false });
      fans.push({ rotor, speed: 6 + Math.random() * 2 });
    }
    // the lit edge text, facing the glass
    const strip = new THREE.MeshStandardMaterial({ map: canvasTex(gpuLabel()), emissive: 0xffffff, emissiveMap: canvasTex(gpuLabel()), emissiveIntensity: 1.6, roughness: 0.4 });
    mesh(new THREE.PlaneGeometry(0.068, 0.0106), strip, -GH / 2 - 0.0002, 0.001, -0.016, { ...GP, ry: -Math.PI / 2, cast: false });
    // PCIe bracket at the rear, through the slot covers
    rbox(0.12, 0.042, 0.0015, 0.0006, M.silverAlu, 0.006, 0, -GL / 2 - 0.0015, GP);
    // angled 16-pin power connector recessed in the edge, sleeved 12V-2x6 cable down into the PSU shroud
    const conn = rbox(0.016, 0.011, 0.02, 0.002, M.blackPlastic, -GH / 2 - 0.002, 0.004, 0.032, { ...GP, rz: 0.35 });
    conn.castShadow = false;
    const c0 = [gpu.position.x - GH / 2 - 0.009, gpu.position.y + 0.007, gpu.position.z + 0.032];
    wires([c0, [c0[0] - 0.014, c0[1] + 0.003, c0[2] + 0.001], [-0.094, c0[1] - 0.03, c0[2] + 0.006], [-0.098, 0.19, c0[2] + 0.016], [-0.094, 0.118, c0[2] + 0.026], [-0.09, 0.098, c0[2] + 0.03]],
      6, 0.0034, 0.0016, [0, 0, 1], sleeve(30));

    // PSU shroud with a ventilated cut-out
    rbox(W - 0.012, 0.09, D - 0.02, 0.004, caseM, 0, 0.063, 0, P);
    rbox(0.003, 0.05, 0.1, 0.002, mesh8, -W / 2 + 0.008, 0.07, 0.12, P);
    // RGB light inside the case (it's what lights the desk around it)
    const caseLight = new THREE.PointLight(0xff2020, 0.24, 1.0, 2); caseLight.position.set(-0.05, 0.22, 0.05); g.add(caseLight);   // kept low and soft so the black AIO tubes still read black
    const caseLight2 = new THREE.PointLight(0xff2020, 0.22, 0.9, 2); caseLight2.position.set(0.0, 0.36, -0.15); g.add(caseLight2);
    caseLight.userData.ptSkip = caseLight2.userData.ptSkip = true;                  // the path tracer lights the case from the LEDs themselves
    const glows = [ramLED, ringMat];
    pulses.push((t, dt) => {
      fans.forEach((f) => { f.rotor.rotation.z += f.speed * dt; });
      const k = 0.75 + 0.25 * Math.sin(t * 1.4);
      caseLight.intensity = 0.17 * k + 0.07;                                      // a slow breathe, no colour cycling
      ringMat.emissiveIntensity = 3 + Math.sin(t * 2.2) * 0.8;
    });
    return { group: g, glows };
  }

  // ---- bookcases along the left wall: real-looking books (varied heights, leaning, stacked) ---------------------------------------------
  {
    const bookGeos = [], bindings = [new THREE.Color(0x6b2a2a), new THREE.Color(0x1f3a52), new THREE.Color(0x2e4a3a), new THREE.Color(0xc9b99a), new THREE.Color(0x2a2a2e),
      new THREE.Color(0x8a6a3a), new THREE.Color(0x4a3b5c), new THREE.Color(0xd9d2c2), new THREE.Color(0x9c4a2a), new THREE.Color(0x3c5a6a)];
    const bookcase = (z) => {
      const g = group(-RW / 2 + 0.16, 0, z, Math.PI / 2), Wd = 0.82, Hh = 1.9, Dp = 0.3, P = { parent: g };
      rbox(0.025, Hh, Dp, 0.004, M.oakDark, -Wd / 2, Hh / 2, 0, P); rbox(0.025, Hh, Dp, 0.004, M.oakDark, Wd / 2, Hh / 2, 0, P);
      rbox(Wd, Hh, 0.01, 0.002, M.oakDark, 0, Hh / 2, -Dp / 2 + 0.005, P);
      g.updateMatrixWorld();
      for (let s = 0; s < 6; s++) {
        const y = 0.06 + s * 0.365;
        rbox(Wd - 0.02, 0.022, Dp - 0.01, 0.004, M.oakDark, 0, y, 0, P);
        if (s === 5) break;
        let x = -Wd / 2 + 0.03, lean = 0;
        while (x < Wd / 2 - 0.05) {
          const rr = hash(x * 91.7 + s * 13.3 + z * 7.1);
          if (rr < 0.08) { x += 0.06; continue; }
          if (rr > 0.94 && x < Wd / 2 - 0.25) {                        // a small stack lying flat
            for (let k = 0; k < 4; k++) {
              const w = 0.17 + hash(rr + k) * 0.05, d = 0.022 + hash(rr * 3 + k) * 0.012, hh = 0.13 + hash(k + rr * 7) * 0.05;
              const geo = new RoundedBoxGeometry(w, d, hh, 2, 0.003); geo.translate(x + 0.1, y + 0.011 + d / 2 + k * 0.034, 0.02 - hh / 2 + 0.07);
              bookGeos.push(colourise(geo.applyMatrix4(g.matrixWorld), bindings[(k * 3 + s) % bindings.length]));
            }
            x += 0.23; continue;
          }
          const w = 0.016 + rr * 0.032, h = 0.19 + hash(rr * 5) * 0.13, dd = 0.16 + hash(rr * 9) * 0.07;
          const geo = new RoundedBoxGeometry(w, h, dd, 2, 0.0025);
          geo.translate(0, h / 2, 0);
          if (hash(rr * 17) > 0.86 && lean === 0) { geo.rotateZ(-0.18); lean = 1; } else lean = 0;
          geo.translate(x + w / 2, y + 0.011, Dp / 2 - dd / 2 - 0.02);
          const c = bindings[Math.floor(hash(rr * 31) * bindings.length)].clone().offsetHSL(0, (hash(rr * 41) - 0.5) * 0.1, (hash(rr * 51) - 0.5) * 0.08);
          bookGeos.push(colourise(geo.applyMatrix4(g.matrixWorld), c));
          x += w + 0.001 + lean * 0.03;
        }
      }
    };
    bookcase(0.2); bookcase(1.06);
    const bookMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.7, normalMap: tex('weave_normal', { rx: 6, ry: 6 }), normalScale: new THREE.Vector2(0.3, 0.3), sheen: 0.4, sheenRoughness: 0.7, sheenColor: new THREE.Color(0x888888) });
    mesh(mergeGeometries(bookGeos), bookMat, 0, 0, 0);
  }
  function colourise(geo, c) {
    const n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
  }

  // ---- wall shelves above the right of the desk: speaker, art blocks, books ------------------------------------------------------------------
  for (const [x, y, w] of [[1.3, 1.42, 0.8], [1.4, 1.9, 0.66]]) {
    rbox(w, 0.028, 0.2, 0.004, M.oakDark, x, y, WZ + 0.1);
    for (const s of [-1, 1]) rbox(0.02, 0.12, 0.17, 0.003, M.steel, x + s * (w / 2 - 0.08), y - 0.074, WZ + 0.085);
  }
  [0x9c3b2e, 0x2f5d62, 0xd1b06b, 0x4b3f72, 0x6a8f4e].forEach((c, i) => rbox(0.03 + (i % 2) * 0.012, 0.19 + (i % 3) * 0.025, 0.14, 0.0025,
    new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.7, sheen: 0.3 }), 0.96 + i * 0.05, 1.434 + 0.095 + (i % 3) * 0.0125, WZ + 0.1, { rz: i === 4 ? -0.22 : 0 }));

  // acrylic art blocks: my own frames printed inside 8 mm of clear acrylic (you can see the thickness and the edge glow)
  const acrylicBlock = (img, w, h, x, y, z, ry) => {
    const g = group(x, y, z, ry);
    const ab = rbox(w, h, 0.014, 0.003, M.acrylic, 0, h / 2 + 0.01, 0, { parent: g }); ab.userData.isGlass = true;
    const art = tex(img, { srgb: true }); art.wrapS = art.wrapT = THREE.ClampToEdgeWrapping;
    mesh(new THREE.PlaneGeometry(w - 0.006, h - 0.006), new THREE.MeshPhysicalMaterial({ map: art, roughness: 0.5 }), 0, h / 2 + 0.01, -0.0055, { parent: g, cast: false });
    rbox(w + 0.01, 0.01, 0.03, 0.004, M.matteBlack, 0, 0.005, 0, { parent: g });
  };
  acrylicBlock('../media/previews/titan-and-ships.jpg', 0.16, 0.09, 1.3, 1.434, WZ + 0.12, 0.12);
  acrylicBlock('../media/previews/duel.jpg', 0.12, 0.068, 1.3, 1.914, WZ + 0.12, -0.1);
  acrylicBlock('../media/art/exoplanet-exploration-2023.jpg', 0.08, 0.108, 1.55, 1.914, WZ + 0.11, -0.25);

  // ---- framed prints behind real glazing -----------------------------------------------------------------------------------------
  const frameM = new THREE.MeshPhysicalMaterial({ color: 0x161412, roughness: 0.4, clearcoat: 0.5, normalMap: tex('walnut_normal', { rx: 0.4, ry: 2 }), normalScale: new THREE.Vector2(0.4, 0.4) });
  const framed = (map, w, h, x, y, z, ry = 0, mat = 0.03) => {
    const g = group(x, y, z, ry);
    const fw = 0.022;
    for (const [bw, bh, bx, by] of [[w + mat * 2 + fw * 2, fw, 0, h / 2 + mat + fw / 2], [w + mat * 2 + fw * 2, fw, 0, -h / 2 - mat - fw / 2], [fw, h + mat * 2, -w / 2 - mat - fw / 2, 0], [fw, h + mat * 2, w / 2 + mat + fw / 2, 0]])
      rbox(bw, bh, 0.025, 0.004, frameM, bx, by, 0.0125, { parent: g });
    mesh(new THREE.PlaneGeometry(w + mat * 2, h + mat * 2), new THREE.MeshPhysicalMaterial({ color: 0xf2efe8, roughness: 0.95 }), 0, 0, 0.004, { parent: g, cast: false });
    map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
    // the print sits under glazing: modelled as a clearcoat (sharp reflection of the room, no refraction needed for 2 mm glass on paper)
    mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ map, roughness: 0.85, clearcoat: 1, clearcoatRoughness: 0.03 }), 0, 0, 0.006, { parent: g, cast: false });
    return g;
  };
  // three original fan posters in a row on the window wall, left of the window (posters.js; not official art)
  const GP = { w: 0.25, h: 0.375, mat: 0.016, y: 1.66 }, gpOuter = GP.w + GP.mat * 2 + 0.044;
  [eldenPoster, genshinPoster, subnauticaPoster].forEach((draw, i) => {
    const x = -WIN.w / 2 - 0.05 - gpOuter / 2 - (2 - i) * (gpOuter + 0.03);
    framed(canvasTex(draw()), GP.w, GP.h, x, GP.y, WZ + 0.002, 0, GP.mat).userData.poster = draw.name;
  });
  framed(tex('../media/art/rocket-district-2024.jpg', { srgb: true }), 0.3, 0.15, 1.4, 2.12, WZ + 0.1, 0, 0.015);
  framed(tex('../media/poster.jpg', { srgb: true }), 0.64, 0.36, RW / 2 - 0.002, 1.55, -0.1, -Math.PI / 2, 0.05);
  framed(tex('../media/art/wish-upon-a-star-2024.jpg', { srgb: true }), 0.8, 0.4, RW / 2 - 0.002, 1.55, 0.9, -Math.PI / 2, 0.05);
  // the two UC Santa Cruz prints moved to the right-hand wall, towards the back
  framed(canvasTex(ucscPoster('slug')), 0.32, 0.48, RW / 2 - 0.002, 1.62, 1.72, -Math.PI / 2);
  framed(canvasTex(ucscPoster('redwood')), 0.32, 0.48, RW / 2 - 0.002, 1.62, 2.2, -Math.PI / 2);
  // felt pennant pinned to the left wall
  const pen = mesh(new THREE.PlaneGeometry(0.75, 0.29, 24, 4), new THREE.MeshPhysicalMaterial({ map: canvasTex(ucscPoster('pennant')), transparent: true, alphaTest: 0.5, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0x335577), side: THREE.DoubleSide }), -RW / 2 + 0.006, 2.16, 0.62, { ry: Math.PI / 2, cast: false });
  { const p = pen.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.004 + (p.getX(i) + 0.37) * 0.01); pen.geometry.computeVertexNormals(); }

  // ---- rug -------------------------------------------------------------------------------------------------------------------------
  rbox(1.5, 0.012, 0.95, 0.004, M.rug, -0.3, 0.006, 0.72, { ry: 0.1, cast: false });

  // ---- Himalayan salt lamp on the sill: the glow comes from inside the rock ---------------------------------------------------------------------
  const saltGeo = new THREE.IcosahedronGeometry(0.06, 4), sp = saltGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
    const k = 0.85 + 0.12 * Math.sin(x * 60 + y * 31) * Math.cos(z * 47 - y * 23) + 0.06 * Math.sin(x * 140 + z * 120);
    sp.setXYZ(i, x * k, y * k * 1.5, z * k);
  }
  saltGeo.computeVertexNormals();
  const saltMat = new THREE.MeshPhysicalMaterial({ color: 0xffa070, roughness: 0.55, transmission: 0.5, thickness: 0.08, attenuationColor: new THREE.Color(0xff6a2a), attenuationDistance: 0.05, emissive: 0xff5a1e, emissiveIntensity: 0.8 });
  const SX = -0.6, SY = WIN.y0, SZ = WZ + 0.08;
  cyl(0.055, 0.06, 0.022, M.oakDark, SX, SY + 0.011, SZ);
  mesh(saltGeo, saltMat, SX, SY + 0.11, SZ, { cast: false });
  const saltLight = new THREE.PointLight(0xff6a2a, 0.6, 3, 2); saltLight.position.set(SX, SY + 0.14, SZ + 0.09); scene.add(saltLight);
  pulses.push((t) => { const k = 1 + 0.06 * Math.sin(t * 1.3) + 0.03 * Math.sin(t * 7.1); saltMat.emissiveIntensity = 0.8 * k * salt.level; saltLight.intensity = 0.6 * k * salt.level; });
  const salt = { level: 1 };

  // ---- zebra haworthia (Haworthiopsis attenuata) in a speckled stoneware pot, on the desk ----------------------------------------------------------
  buildHaworthia(0.5, DY, -0.34);                                   // in front of the monitor's right corner, clear of the PC
  function buildHaworthia(x, y, z) {
    const g = group(x, y, z, 0.4);
    const potMat = new THREE.MeshPhysicalMaterial({ map: canvasTex(speckle('#e9e4da', ['#5a514a', '#8a7f75', '#c3b8aa'], 9)), roughness: 0.55, clearcoat: 0.6, clearcoatRoughness: 0.3 });
    lathe([[0, 0], [0.042, 0], [0.046, 0.006], [0.052, 0.06], [0.055, 0.075], [0.05, 0.076], [0.046, 0.068], [0.04, 0.01], [0, 0.01]], potMat, 0, 0, 0, { parent: g });
    cyl(0.047, 0.047, 0.004, new THREE.MeshPhysicalMaterial({ color: 0x3a2a1e, roughness: 1, normalMap: tex('plaster_normal', { rx: 0.3, ry: 0.3 }), normalScale: new THREE.Vector2(3, 3) }), 0, 0.064, 0, { parent: g, cast: false });
    const pebbleGeos = [];
    for (let i = 0; i < 40; i++) { const a = hash(i) * 6.283, r = Math.sqrt(hash(i + 50)) * 0.042; const pg = new THREE.IcosahedronGeometry(0.003 + hash(i + 9) * 0.003, 1); pg.scale(1, 0.6, 1); pg.translate(Math.cos(a) * r, 0.067, Math.sin(a) * r); pebbleGeos.push(colourise(pg, new THREE.Color().setHSL(0.08, 0.1, 0.55 + hash(i + 3) * 0.3))); }
    mesh(mergeGeometries(pebbleGeos), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.7 }), 0, 0, 0, { parent: g });
    // leaves: thick, keeled, tapering to a point; white tubercle bands on the outer face
    const leafTex = canvasTex(haworthiaTexture());
    const leafMat = new THREE.MeshPhysicalMaterial({ map: leafTex, roughness: 0.55, bumpMap: leafTex, bumpScale: 1.5, sheen: 0.3, sheenColor: new THREE.Color(0xccffcc), clearcoat: 0.25, clearcoatRoughness: 0.5 });
    const leafGeo = haworthiaLeaf();
    const N = 26;
    for (let i = 0; i < N; i++) {
      const t = i / N, a = i * 2.39996, size = 0.55 + 0.45 * (1 - t);
      const leaf = mesh(leafGeo, leafMat, 0, 0.068, 0, { parent: g });
      leaf.scale.setScalar(size); leaf.rotation.order = 'YXZ';
      leaf.rotation.set(-(0.25 + (1 - t) * 0.75), a, 0);                // outer leaves splay out, the centre stays upright
    }
  }
  function haworthiaLeaf() {
    const L = 0.075, segs = 18, ring = 10, pos = [], uv = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs, w = 0.011 * Math.pow(1 - u, 0.85) * (0.6 + 0.4 * Math.sin(Math.min(1, u * 3) * Math.PI / 2)), th = w * 0.75;
      const bend = Math.pow(u, 1.6) * 0.012;
      for (let j = 0; j <= ring; j++) {
        const v = j / ring, ang = v * Math.PI * 2;
        let cx = Math.cos(ang) * w, cz = Math.sin(ang) * th;
        if (cz < 0) cz *= 1.25; else cz *= 0.45;                            // keeled back (outer), flat-ish front
        pos.push(cx, u * L, cz - bend); uv.push(v, u);
      }
    }
    for (let i = 0; i < segs; i++) for (let j = 0; j < ring; j++) { const a = i * (ring + 1) + j, b = a + ring + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    geo.computeVertexNormals(); return geo;
  }

  // ---- air plants (Tillandsia) in a hand-blown glass globe on the sill, behind the monitor --------------------------------------------------
  buildAirPlantOrb(0.575, WIN.y0, WZ + 0.055);
  function buildAirPlantOrb(x, y, z) {
    const g = group(x, y, z, -0.5), R = 0.078, T = 0.0025, cy = R * 0.94, neckR = 0.036;
    // one closed lathe profile: outer skin from the flat foot up to a short rolled lip, back down the inner skin
    const prof = [], outer = [], a0 = Math.acos((cy - 0.0) / R), a1 = Math.PI - Math.asin(neckR / R);
    for (let i = 0; i <= 28; i++) { const a = a0 + (a1 - a0) * (i / 28); outer.push([Math.sin(a) * R, cy - Math.cos(a) * R]); }
    const yTop = outer[outer.length - 1][1];
    prof.push([0, 0], [Math.sin(a0) * R * 0.98, 0]);
    for (const p of outer) prof.push(p);
    prof.push([neckR, yTop + 0.008], [neckR + 0.0035, yTop + 0.0105], [neckR + 0.0015, yTop + 0.0135], [neckR - T * 0.6, yTop + 0.012], [neckR - T, yTop + 0.006]);  // short neck + rolled lip
    for (let i = outer.length - 1; i >= 0; i--) { const [px, py] = outer[i], k = (R - T) / R; prof.push([px * k, cy + (py - cy) * k]); }
    prof.push([0, T * 1.8]);
    const orbMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 1, thickness: 0.005, ior: 1.5, specularIntensity: 1,
      attenuationColor: new THREE.Color(0xd9efe4), attenuationDistance: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.03, side: THREE.DoubleSide });
    const orb = lathe(prof, orbMat, 0, 0, 0, { parent: g, seg: 72 }); orb.userData.isGlass = true; orb.castShadow = false;
    // bed: pale sand, a cushion of reindeer moss and a few river pebbles inside the globe
    cyl(0.05, 0.034, 0.016, new THREE.MeshPhysicalMaterial({ color: 0xd8cbb0, roughness: 1, normalMap: tex('plaster_normal', { rx: 0.4, ry: 0.4 }), normalScale: new THREE.Vector2(2, 2) }), 0, 0.011, 0, { parent: g, cast: false, seg: 40 });
    const bedGeos = [];
    for (let i = 0; i < 22; i++) {
      const a = hash(i + 300) * 6.283, r = 0.012 + Math.sqrt(hash(i + 320)) * 0.03, moss = i < 14;
      const bg = new THREE.IcosahedronGeometry(moss ? 0.008 + hash(i + 340) * 0.005 : 0.005 + hash(i + 360) * 0.004, moss ? 2 : 1);
      const bp = bg.attributes.position;
      for (let k = 0; k < bp.count; k++) { const f = moss ? 0.8 + 0.35 * hash(k * 7 + i) : 1; bp.setXYZ(k, bp.getX(k) * f, bp.getY(k) * f * (moss ? 0.7 : 0.55), bp.getZ(k) * f); }
      bg.computeVertexNormals(); bg.translate(Math.cos(a) * r, 0.021, Math.sin(a) * r);
      bedGeos.push(colourise(bg, moss ? new THREE.Color().setHSL(0.17 + hash(i) * 0.05, 0.25, 0.62 + hash(i + 1) * 0.12) : new THREE.Color().setHSL(0.07, 0.06, 0.35 + hash(i + 2) * 0.35)));
    }
    mesh(mergeGeometries(bedGeos), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.95, sheen: 0.6, sheenRoughness: 0.8, sheenColor: new THREE.Color(0xe8eedd) }), 0, 0, 0, { parent: g, cast: false });
    // the air plants: rosettes of thin, channelled, tapering leaves that curl outward; silver trichome fuzz = sheen + roughness
    const leafMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.78, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xe9efe2), side: THREE.DoubleSide });
    const rosette = (ox, oz, tilt, tiltDir, n, L, seed) => {
      const geos = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      for (let i = 0; i < n; i++) {
        const t = i / n, h = (k) => hash(seed * 97 + i * 13 + k);
        const len = L * (0.55 + 0.45 * (1 - t) + 0.15 * h(1)), w0 = 0.0048 * (0.8 + 0.4 * h(2)), splay = 0.15 + (1 - t) * 0.85 + h(3) * 0.15, curl = 0.5 + (1 - t) * 0.7 + h(4) * 0.5;
        const geo = airLeaf(len, w0, curl, seed + i);
        e.set(0, i * 2.39996 + h(5) * 0.3, 0, 'YXZ'); q.setFromEuler(e);
        const tiltQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-splay, 0, 0)); q.multiply(tiltQ);
        geos.push(geo.applyMatrix4(m4.compose(new THREE.Vector3(0, 0.004 * t, 0), q, new THREE.Vector3(1, 1, 1))));
      }
      const r = mesh(mergeGeometries(geos), leafMat, ox, 0.03, oz, { parent: g });
      r.rotation.set(tilt * Math.cos(tiltDir), seed, tilt * Math.sin(tiltDir));
      return r;
    };
    rosette(-0.008, 0.004, 0.12, 0.6, 30, 0.062, 1);   // Tillandsia ionantha-style, the bigger one
    rosette(0.02, -0.012, 0.3, 2.4, 20, 0.04, 7);    // a smaller pup leaning the other way
  }
  function airLeaf(L, w0, curl, seed) {
    const segs = 16, ring = 6, pos = [], col = [], idx = [];
    const base = new THREE.Color(0x76875f), mid = new THREE.Color(0x9fae8c), tip = new THREE.Color(0xc9cfb8), c = new THREE.Color();
    const jitter = 0.03 * (hash(seed) - 0.5);
    let py = 0, pz = 0;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs, w = w0 * Math.pow(1 - u, 0.9) * (0.7 + 0.3 * Math.min(1, u * 6)) + 0.0002;
      const ang = curl * Math.pow(u, 1.5), ny = Math.sin(ang), nz = Math.cos(ang);         // centreline curls outward; (0,ny,nz) faces the rosette's heart
      c.copy(u < 0.35 ? base.clone().lerp(mid, u / 0.35) : mid.clone().lerp(tip, (u - 0.35) / 0.65)).offsetHSL(jitter, 0, jitter);
      for (let j = 0; j <= ring; j++) {
        const a = (j / ring - 0.5) * Math.PI * 0.9, depth = (1 - Math.cos(a)) * w * 0.6;   // channelled (U-shaped) cross-section
        pos.push(Math.sin(a) * w, py + depth * ny, pz + depth * nz); col.push(c.r, c.g, c.b);
      }
      py += Math.cos(ang) * L / segs; pz -= Math.sin(ang) * L / segs;
    }
    for (let i = 0; i < segs; i++) for (let j = 0; j < ring; j++) { const a = i * (ring + 1) + j, b = a + ring + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
    geo.computeVertexNormals(); return geo;
  }


  // ---- scanned props: houseplant in the corner, speaker, chair, water bottle ----------------------------------------------------
  loadProp('DiffuseTransmissionPlant', (o) => { o.scale.setScalar(1.45); o.position.set(-1.56, 0, -0.5); o.rotation.y = 0.8; scene.add(o); });
  loadProp('BoomBox', (o) => { o.scale.setScalar(5.5); o.position.set(1.56, 1.434 + 0.06, WZ + 0.11); o.rotation.y = -0.25; scene.add(o); });
  loadProp('SheenChair', (o) => { o.scale.setScalar(0.95); o.position.set(-1.28, 0, 1.92); o.rotation.y = 0.75 + Math.PI / 2; scene.add(o); });   // turned to face into the room
  loadProp('WaterBottle', (o) => { o.scale.setScalar(0.9); o.position.set(-0.32, DY + 0.1, -0.52); scene.add(o); });

  // ---- light ---------------------------------------------------------------------------------------------------------------------------
  // the sun (golden hour) comes in low through the window and sweeps slowly across the room
  const sun = new THREE.DirectionalLight(0xffcf9a, 7);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 0.5, far: 14 });
  sun.target.position.set(0, 0.8, 1.2); scene.add(sun, sun.target);
  // skylight through the glass: a soft area light filling the opening
  const sky = new THREE.RectAreaLight(0xbcd2ff, 3.5, WIN.w, WH);
  sky.position.set(0, WCY, WZ - 0.02); sky.lookAt(0, WCY, 3); scene.add(sky);
  // night moonlight + a little bounce so blacks aren't dead
  const moon = new THREE.DirectionalLight(0x8ea6e0, 0); moon.position.set(-2, 4, -6); moon.target.position.set(0, 0.5, 1); scene.add(moon, moon.target);
  const hemi = new THREE.HemisphereLight(0xffe2c4, 0x3a2a1e, 0.15); scene.add(hemi);

  // warm interior light (~2700 K): an opal-glass flush mount on the ceiling and a linen-shaded floor lamp in the reading corner
  const WARM = 0xffb46b;
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xc9a46a, metalness: 1, roughness: 0.32 });
  const opalMat = new THREE.MeshStandardMaterial({ color: 0xfff4e6, emissive: 0xffc58a, emissiveIntensity: 2.2, roughness: 0.6 });
  const CL = [0.05, RH, 0.75];
  cyl(0.17, 0.17, 0.018, brass, CL[0], RH - 0.009, CL[2], { cast: false });
  { const dome = mesh(new THREE.SphereGeometry(0.16, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), opalMat, CL[0], RH - 0.018, CL[2], { cast: false, receive: false }); dome.scale.y = 0.42; }
  const ceiling = new THREE.PointLight(WARM, 3.2, 0, 2); ceiling.position.set(CL[0], RH - 0.12, CL[2]); scene.add(ceiling);
  // floor lamp: weighted brass base, slim stem, drum shade glowing from inside
  const FL = [-1.62, 0, 2.22];
  cyl(0.13, 0.14, 0.022, brass, FL[0], 0.011, FL[2]);
  cyl(0.009, 0.009, 1.42, brass, FL[0], 0.73, FL[2]);
  const shadeMat = new THREE.MeshPhysicalMaterial({ color: 0xf3e6cf, roughness: 0.95, emissive: 0xffb36a, emissiveIntensity: 1.1, side: THREE.DoubleSide,
    sheen: 0.6, sheenColor: new THREE.Color(0xfff1dc), normalMap: tex('weave_normal', { rx: 10, ry: 3 }), normalScale: new THREE.Vector2(0.5, 0.5) });
  cyl(0.19, 0.22, 0.3, shadeMat, FL[0], 1.5, FL[2], { open: true, cast: false });
  const floorBulb = mesh(new THREE.SphereGeometry(0.035, 20, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffc38a, emissiveIntensity: 6 }), FL[0], 1.46, FL[2], { cast: false, receive: false });
  floorBulb.userData.bulb = true;
  const floorLamp = new THREE.PointLight(WARM, 1.6, 0, 2); floorLamp.position.set(FL[0], 1.46, FL[2]); scene.add(floorLamp);

  const lights = { sun, sky, moon, hemi, lamp, monitorLight, saltLight, ceiling, floorLamp };

  // ---- time of day ---------------------------------------------------------------------------------------------------------------------------
  const setMood = (mood, bg) => {
    const day = mood === 'day';
    scene.background = bg; scene.backgroundIntensity = day ? 1.8 : 1.2; scene.backgroundBlurriness = 0;
    sun.visible = day; sun.intensity = day ? 7 : 0;
    sky.color.set(day ? 0xffd9b0 : 0x4a5a80); sky.intensity = day ? 4 : 0.4;     // the cold night fill through the glass stays faint
    moon.intensity = day ? 0 : 0.4; hemi.intensity = day ? 0.12 : 0.05;
    lamp.intensity = day ? 2.6 : 6; bulbMat.emissiveIntensity = day ? 4 : 7;
    salt.level = day ? 0.4 : 1;
    ceiling.intensity = day ? 1.4 : 3.2; opalMat.emissiveIntensity = day ? 1.4 : 2.4;
    floorLamp.intensity = day ? 0.7 : 1.6; shadeMat.emissiveIntensity = day ? 0.6 : 1.1;
    rainMat.uniforms.uAmount.value = day ? 0 : 0.7;
    rain.set(!day);
  };

  return {
    screen, screenMat, rainMat, rain, lights, soft: steam, props, pc, setMood, sunBase: new THREE.Vector3(1.05, 1.5, -2.8),
    update: (t, dt) => pulses.forEach((f) => f(t, dt)),
  };
}

// ---- generated textures for parts that need artwork ---------------------------------------------------------------------------------------------
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function pcbTexture() {
  const [c, g] = mk(1024, 1024), r = (n) => hash(n);
  g.fillStyle = '#0d1110'; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = 'rgba(70,90,80,.35)'; g.lineWidth = 2;
  for (let i = 0; i < 260; i++) { let x = r(i) * 1024, y = r(i + 99) * 1024; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { if (k % 2) x += (r(i * 7 + k) - 0.5) * 300; else y += (r(i * 5 + k) - 0.5) * 300; g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = '#1b1f1e'; g.fillRect(380, 300, 260, 260);                        // CPU socket
  g.strokeStyle = '#8a8f92'; g.lineWidth = 6; g.strokeRect(390, 310, 240, 240);
  for (let i = 0; i < 4; i++) { g.fillStyle = '#242a29'; g.fillRect(700 + i * 44, 180, 26, 620); g.fillStyle = '#c9a43b'; g.fillRect(700 + i * 44, 182, 26, 8); }
  for (let i = 0; i < 3; i++) { g.fillStyle = '#2a2f30'; g.fillRect(120, 640 + i * 110, 560, 30); g.fillStyle = '#9aa0a3'; g.fillRect(120, 640 + i * 110, 30, 30); }
  g.fillStyle = '#e6e6e6'; g.font = 'bold 30px monospace'; g.fillText('PCIe 5.0 x16', 160, 625);
  for (let i = 0; i < 60; i++) { g.fillStyle = r(i + 400) > 0.5 ? '#c8c8c8' : '#3a3a3a'; g.fillRect(r(i + 1) * 900 + 40, r(i + 2) * 900 + 40, 10 + r(i) * 14, 6 + r(i + 3) * 8); }
  return c;
}
function haworthiaTexture() {
  const [c, g] = mk(256, 512);
  const grd = g.createLinearGradient(0, 512, 0, 0); grd.addColorStop(0, '#2f4a2c'); grd.addColorStop(0.5, '#23381f'); grd.addColorStop(1, '#3d4a2a');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 512);
  // bands of raised white tubercles across the outer (back) face of the leaf: u in [0.5, 1] of the ring
  for (let row = 0; row < 26; row++) {
    const y = 512 - (row + 0.5) * (512 / 27);
    for (let k = 0; k < 18; k++) {
      const x = 128 + (k / 17) * 128 + (hash(row * 31 + k) - 0.5) * 6, rr = 2 + hash(row + k * 7) * 2.5;
      g.fillStyle = `rgba(236,240,226,${0.75 + hash(k + row) * 0.25})`; g.beginPath(); g.ellipse(x, y + (hash(k * 3 + row) - 0.5) * 4, rr * 1.4, rr, 0, 0, 7); g.fill();
    }
  }
  for (let k = 0; k < 80; k++) { g.fillStyle = 'rgba(230,236,220,.5)'; g.beginPath(); g.arc(hash(k) * 128, hash(k + 5) * 512, 1.2, 0, 7); g.fill(); }   // a few on the inner face
  return c;
}
