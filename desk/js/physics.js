// Tiny rigid-body physics for desk clutter: things you click jump, spin and tumble, then settle on the desk.
// Each body rests on its own height (what it's lying on). Pure logic, no three.js, so it can be unit tested.

export const GRAVITY = -9.81;

// world (optional): { surfaces: [{ x0, x1, z0, z1, top }], solids: [{ x0, x1, z0, z1 }] }
//   surfaces: things you can rest on (the binder, a notebook); solids: things you can't pass through (the PC, the headset)
export function createBody({ x = 0, y = 0, z = 0, rest = y, ry = 0, flip = 0, bounds = null, mass = 1, world = null, lift = 0 } = {}) {
  return { x, y, z, vx: 0, vy: 0, vz: 0, rest, ry, wy: 0, flip, wf: 0, bounds, mass, world, lift, sleeping: true };
}

const inside = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
// height of whatever is under (x, z): the highest surface, or the base height
export function restAt(world, base, x, z) {
  let h = base;
  if (world) for (const s of world.surfaces || []) if (inside(s, x, z)) h = Math.max(h, s.top);
  return h;
}
// push a point out of solid footprints, through the nearest side
export function pushOut(world, b) {
  if (!world) return;
  for (const r of world.solids || []) {
    if (!inside(r, b.x, b.z)) continue;
    const d = [b.x - r.x0, r.x1 - b.x, b.z - r.z0, r.z1 - b.z], k = d.indexOf(Math.min(...d));
    if (k === 0) { b.x = r.x0; b.vx = -Math.abs(b.vx) * 0.3; } else if (k === 1) { b.x = r.x1; b.vx = Math.abs(b.vx) * 0.3; }
    else if (k === 2) { b.z = r.z0; b.vz = -Math.abs(b.vz) * 0.3; } else { b.z = r.z1; b.vz = Math.abs(b.vz) * 0.3; }
  }
}

// a flick: up, a little sideways, a spin; flat things (cards, paper) also flip over
export function impulse(b, { up = 1.4, side = 0.35, spin = 6, flips = true } = {}, rand = Math.random) {
  const a = rand() * Math.PI * 2;
  b.vy = up / b.mass; b.vx = Math.cos(a) * side / b.mass; b.vz = Math.sin(a) * side / b.mass;
  b.wy = (rand() - 0.5) * spin; b.wf = flips ? (rand() < 0.5 ? -1 : 1) * Math.PI * (1.5 + rand()) : 0;
  b.sleeping = false;
  return b;
}

export function step(b, dt) {
  if (b.sleeping) return b;
  b.vy += GRAVITY * dt;
  const drag = Math.exp(-0.6 * dt);
  b.vx *= drag; b.vz *= drag;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  b.ry += b.wy * dt; b.flip += b.wf * dt;
  if (b.bounds) {                                          // stay on the desk: bounce softly off its edges
    const [x0, x1, z0, z1] = b.bounds;
    if (b.x < x0) { b.x = x0; b.vx = Math.abs(b.vx) * 0.3; }
    if (b.x > x1) { b.x = x1; b.vx = -Math.abs(b.vx) * 0.3; }
    if (b.z < z0) { b.z = z0; b.vz = Math.abs(b.vz) * 0.3; }
    if (b.z > z1) { b.z = z1; b.vz = -Math.abs(b.vz) * 0.3; }
  }
  pushOut(b.world, b);
  if (b.world) b.rest = restAt(b.world, b.world.base, b.x, b.z) + b.lift;   // what it lands on depends on where it is
  if (b.y <= b.rest) {                                     // contact with the desk
    b.y = b.rest;
    if (b.vy < -0.4) { b.vy = -b.vy * 0.22; b.wf *= 0.4; }   // small bounce
    else b.vy = 0;
    const fr = Math.exp(-9 * dt);                          // sliding friction
    b.vx *= fr; b.vz *= fr; b.wy *= fr;
    // flat objects end face up or face down: ease the flip to the nearest half turn
    const target = Math.round(b.flip / Math.PI) * Math.PI;
    b.wf = (target - b.flip) * 10;
    const still = Math.abs(b.vx) + Math.abs(b.vz) + Math.abs(b.vy) + Math.abs(b.wy) < 0.02 && Math.abs(target - b.flip) < 0.002;
    if (still) { b.flip = target; b.vx = b.vy = b.vz = b.wy = b.wf = 0; b.sleeping = true; }
  }
  return b;
}
