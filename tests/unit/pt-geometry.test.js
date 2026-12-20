import { describe, it, expect } from 'vitest';
import * as THREE from '../../desk/vendor/three.module.js';
import { normalisedGeometry } from '../../desk/js/pt-geometry.js';

describe('path tracer geometry layout', () => {
  const layout = (g) => Object.keys(g.attributes).sort().join(',') + (g.index ? '+index' : '');
  it('gives indexed and non-indexed meshes the same float layout', () => {
    const a = normalisedGeometry(new THREE.BoxGeometry(1, 1, 1));
    const b = normalisedGeometry(new THREE.BoxGeometry(1, 1, 1).toNonIndexed());
    expect(layout(a)).toBe('color,normal,position,uv+index');
    expect(layout(b)).toBe(layout(a));
    for (const g of [a, b]) for (const k in g.attributes) expect(g.attributes[k].array).toBeInstanceOf(Float32Array);
  });
  it('reads interleaved and normalised (quantised) attributes as real values', () => {
    const ib = new THREE.InterleavedBuffer(new Float32Array([0, 0, 0, 1, 2, 3, 1, 0, 0, 4, 5, 6, 0, 1, 0, 7, 8, 9]), 6);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0));
    g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array([0, 65535, 65535, 0, 32768, 32768]), 2, true));
    const n = normalisedGeometry(g);
    expect(Array.from(n.attributes.position.array.slice(3, 6))).toEqual([1, 0, 0]);
    expect(n.attributes.uv.array[1]).toBeCloseTo(1, 4);
    expect(n.attributes.color.array.every((v) => v === 1)).toBe(true);    // white when missing
    expect(n.index.count).toBe(3);
  });
});
