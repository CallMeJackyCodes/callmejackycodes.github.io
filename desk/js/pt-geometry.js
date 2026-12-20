import * as THREE from '../vendor/three.module.js';

// The path tracer merges every mesh into one geometry, so all of them must share one layout:
// indexed, float position / normal / uv / color (scanned glTF meshes arrive quantised or interleaved).
export function normalisedGeometry(geo) {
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

