import { describe, it, expect } from 'vitest';
import { createBody, impulse, step, GRAVITY } from '../../desk/js/physics.js';

const run = (b, seconds, dt = 1 / 120) => { for (let t = 0; t < seconds; t += dt) step(b, dt); return b; };
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

describe('desk physics', () => {
  it('a new body is asleep and does not move', () => {
    const b = createBody({ x: 1, y: 0.75, z: 0 });
    run(b, 1);
    expect([b.x, b.y, b.z]).toEqual([1, 0.75, 0]);
    expect(b.sleeping).toBe(true);
  });
  it('a flick sends it up, then gravity brings it back to rest on the desk', () => {
    const b = createBody({ y: 0.75, bounds: [-1, 1, -1, 1] });
    impulse(b, { up: 1.2, side: 0.3, spin: 4 }, seq(0.1, 0.7, 0.2));
    expect(b.sleeping).toBe(false); expect(b.vy).toBeGreaterThan(0);
    let peak = 0; for (let i = 0; i < 40; i++) { step(b, 1 / 120); peak = Math.max(peak, b.y); }
    expect(peak).toBeGreaterThan(0.75 + 0.05);
    run(b, 5);
    expect(b.y).toBeCloseTo(0.75, 6);
    expect(b.sleeping).toBe(true);
  });
  it('flat objects always land face up or face down (a multiple of a half turn)', () => {
    for (const r of [0.05, 0.3, 0.6, 0.9]) {
      const b = createBody({ y: 0.75 });
      impulse(b, {}, seq(r, r, r));
      run(b, 6);
      expect(Math.abs(b.flip / Math.PI - Math.round(b.flip / Math.PI))).toBeLessThan(1e-6);
    }
  });
  it('stays inside the desk bounds', () => {
    const b = createBody({ x: 0.99, y: 0.75, bounds: [-1, 1, -0.5, 0.5] });
    b.vx = 5; b.vz = -5; b.vy = 0.5; b.sleeping = false;
    run(b, 3);
    expect(b.x).toBeLessThanOrEqual(1); expect(b.z).toBeGreaterThanOrEqual(-0.5);
  });
  it('uses earth gravity', () => { expect(GRAVITY).toBeCloseTo(-9.81); });
  it('heavier things are flicked less far', () => {
    const light = impulse(createBody({ mass: 0.5 }), { up: 1 }, seq(0, 0, 0));
    const heavy = impulse(createBody({ mass: 2 }), { up: 1 }, seq(0, 0, 0));
    expect(light.vy).toBeGreaterThan(heavy.vy);
  });
});

import { restAt, pushOut } from '../../desk/js/physics.js';
describe('surfaces and solids', () => {
  const world = { base: 0.75, surfaces: [{ x0: 0, x1: 0.3, z0: 0, z1: 0.3, top: 0.78 }], solids: [{ x0: 1, x1: 1.2, z0: 0, z1: 0.2 }] };
  it('rests on the binder when over it, on the desk when not', () => {
    expect(restAt(world, 0.75, 0.1, 0.1)).toBe(0.78);
    expect(restAt(world, 0.75, 0.5, 0.1)).toBe(0.75);
  });
  it('a card that slides off the binder drops to the desk instead of floating', () => {
    const b = createBody({ x: 0.28, y: 0.78, z: 0.15, world, bounds: [-2, 2, -2, 2] });
    b.vx = 0.8; b.sleeping = false;
    run(b, 3);
    expect(b.x).toBeGreaterThan(0.3);
    expect(b.y).toBeCloseTo(0.75, 5);
  });
  it('things cannot slide into a solid (the PC tower)', () => {
    const b = { x: 1.02, z: 0.1, vx: 1, vz: 0 };
    pushOut(world, b);
    expect(b.x).toBe(1); expect(b.vx).toBeLessThan(0);
  });
});
