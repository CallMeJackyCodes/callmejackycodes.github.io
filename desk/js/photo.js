// Path-traced photo mode. Freezes the camera and renders the studio with a progressive GPU path tracer
// (three-gpu-pathtracer, MIT): real global illumination, soft shadows, glass that refracts and tints by thickness,
// light from the HDR sky coming in through the window. Things the path tracer can't take (the DOM desktop,
// sprites, shader effects) are swapped for physical stand-ins while it runs.
import * as THREE from '../vendor/three.module.js';
import { PathTracingRenderer, PathTracingSceneGenerator, PhysicalPathTracingMaterial } from '../vendor/pathtracer.js';
import { FullScreenQuad } from '../vendor/addons.js';
import { win10Wallpaper } from './art.js';

let pt = null, quad = null, restore = [], ctx = null;

// The path tracer merges every mesh into one geometry, so all of them must share one layout:
// indexed, float position / normal / uv / color (scanned glTF meshes arrive quantised or interleaved).
function normalisedGeometry(geo) {
  const g = geo.index ? geo : geo.clone();
  const n = g.attributes.position.count, out = new THREE.BufferGeometry();
  const take = (name, size, fill) => {
    const a = g.attributes[name], arr = new Float32Array(n * size);
    const get = a && [a.getX, a.getY, a.getZ, a.getW];          // these work for interleaved and normalised attributes too
    if (a) for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) arr[i * size + c] = c < a.itemSize ? get[c].call(a, i) : fill;
    else arr.fill(fill);
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  };
  take('position', 3, 0);
  if (!g.attributes.normal) g.computeVertexNormals();
  take('normal', 3, 0); take('uv', 2, 0); take('color', 3, 1);
  out.setIndex(g.index ? Array.from(g.index.array) : [...Array(n).keys()]);
  out.groups = geo.groups.slice();
  return out;
}

export async function startPathTracing({ renderer, scene, camera, room, env, mood, onProgress }) {
  ctx = { renderer, scene, camera, mood };
  restore = [];
  const swap = (o, key, v) => { restore.push([o, key, o[key]]); o[key] = v; };

  // physical stand-ins
  const wall = new THREE.CanvasTexture(win10Wallpaper()); wall.colorSpace = THREE.SRGBColorSpace;
  swap(room.screen, 'material', new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: wall, emissiveIntensity: 1.4, roughness: 0.2 }));
  const pts = [];
  scene.traverse((o) => {
    if (o.userData.ptSkip || o.isSprite || o.isPoints || o.isLine) { swap(o, 'visible', false); return; }
    if (o.isMesh && o.material && o.material.isShaderMaterial && o !== room.screen) {
      // e.g. the pen display's glitch shader: show its current frame as a lit panel instead
      swap(o, 'material', new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xdde4ee, emissiveIntensity: 0.9, roughness: 0.3 }));
    }
    if (o.isMesh && o.visible) pts.push(o);
  });
  // one shared geometry layout for every mesh (kept only for the render)
  const cache = new Map();
  pts.forEach((o) => { if (!cache.has(o.geometry)) cache.set(o.geometry, normalisedGeometry(o.geometry)); swap(o, 'geometry', cache.get(o.geometry)); });

  scene.updateMatrixWorld(true);
  const generator = new PathTracingSceneGenerator();
  const { bvh, textures, materials, lights } = generator.generate(scene);
  const geometry = bvh.geometry;

  const mat = new PhysicalPathTracingMaterial();
  mat.bvh.updateFrom(bvh);
  mat.attributesArray.updateFrom(geometry.attributes.normal, geometry.attributes.tangent, geometry.attributes.uv, geometry.attributes.color);
  mat.materialIndexAttribute.updateFrom(geometry.attributes.materialIndex);
  mat.textures.setTextures(renderer, 1024, 1024, textures);
  mat.materials.updateFrom(materials, textures);
  mat.lights.updateFrom(lights);
  mat.bounces = 5; mat.transmissiveBounces = 8; mat.filterGlossyFactor = 0.5;
  // the sky: the same HDR photograph that sits outside the window, turned to match it
  mat.envMapInfo.updateFrom(env.image && env.image.data ? env : toFloatEnv(env));
  mat.environmentIntensity = mood === 'day' ? 1.6 : 2.5;
  mat.environmentRotation.identity();
  restore.push([scene, 'background', scene.background]);

  pt = new PathTracingRenderer(renderer);
  pt.camera = camera; pt.material = mat; pt.alpha = false;
  pt.tiles.set(2, 2);
  const dpr = Math.min(devicePixelRatio, 1.5);
  pt.setSize(innerWidth * dpr, innerHeight * dpr);
  camera.updateMatrixWorld();
  pt.reset();
  quad = new FullScreenQuad(new THREE.MeshBasicMaterial({ map: pt.target.texture }));
  ctx.onProgress = onProgress;
}

// photographic (8-bit sRGB) sky -> linear float data, which the path tracer needs for importance sampling
function toFloatEnv(t) {
  const img = t.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0); const px = g.getImageData(0, 0, c.width, c.height).data;
  const out = new Float32Array(c.width * c.height * 4), lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  for (let i = 0; i < px.length; i += 4) { const k = 2.2; out[i] = lin(px[i]) * k; out[i + 1] = lin(px[i + 1]) * k; out[i + 2] = lin(px[i + 2]) * k; out[i + 3] = 1; }
  // flip rows: canvas is top-down, DataTexture is bottom-up
  const row = c.width * 4, flipped = new Float32Array(out.length);
  for (let y = 0; y < c.height; y++) flipped.set(out.subarray(y * row, (y + 1) * row), (c.height - 1 - y) * row);
  const d = new THREE.DataTexture(flipped, c.width, c.height, THREE.RGBAFormat, THREE.FloatType);
  d.mapping = THREE.EquirectangularReflectionMapping; d.minFilter = d.magFilter = THREE.LinearFilter; d.needsUpdate = true;
  return d;
}

export function renderPathTracing() {
  if (!pt) return;
  const { renderer } = ctx;
  pt.update();
  quad.material.map = pt.target.texture;
  renderer.setRenderTarget(null);
  renderer.autoClear = false; quad.render(renderer); renderer.autoClear = true;
  if (ctx.onProgress && (Math.floor(pt.samples) % 4 === 0)) ctx.onProgress(Math.floor(pt.samples));
}

export function stopPathTracing() {
  for (let i = restore.length - 1; i >= 0; i--) { const [o, k, v] = restore[i]; o[k] = v; }
  restore = [];
  if (pt) { pt.material.dispose(); pt.target.dispose(); pt = null; }
  if (quad) { quad.dispose(); quad = null; }
}
