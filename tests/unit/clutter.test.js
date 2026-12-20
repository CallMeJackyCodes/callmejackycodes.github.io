// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import * as THREE from '../../desk/vendor/three.module.js';
import { lockScreenText, inGaze, buildClutter, WORLD, stickyOnBezel } from '../../desk/js/clutter.js';
import { SCREEN } from '../../desk/js/room.js';

describe('phone lock screen', () => {
  it('shows the time without AM/PM and a long date, like a phone', () => {
    const { time, date } = lockScreenText(new Date(2026, 11, 20, 21, 41));
    expect(time).toBe('9:41');
    expect(date).toBe('Sunday, December 20');
  });
  it('pads minutes', () => { expect(lockScreenText(new Date(2026, 0, 1, 7, 5)).time).toBe('7:05'); });
});

describe('gaze test (phone wakes when you look at it)', () => {
  const cam = { x: 0, y: 1, z: 1 };
  it('true when the phone is straight ahead and close', () => {
    expect(inGaze(cam, new THREE.Vector3(0, -1, -1).normalize(), { x: 0, y: 0.75, z: 0.75 })).toBe(true);
  });
  it('false when looking away', () => {
    expect(inGaze(cam, new THREE.Vector3(1, 0, 0), { x: 0, y: 0.75, z: 0.75 })).toBe(false);
  });
  it('false when too far away', () => {
    expect(inGaze(cam, new THREE.Vector3(0, 0, -1), { x: 0, y: 1, z: -5 })).toBe(false);
  });
});

describe('desk clutter scene', () => {
  const scene = new THREE.Scene();
  const c = buildClutter(scene);
  it('adds physics bodies for the loose things (cards, sheets, paper balls, pens, a sticky note)', () => {
    expect(c.bodies.length).toBeGreaterThanOrEqual(12);
    c.bodies.forEach((b) => expect(b.mesh).toBeTruthy());
  });
  it('everything sits on or above the desk top', () => {
    c.bodies.forEach((b) => expect(b.y).toBeGreaterThanOrEqual(0.75));
  });
  it('poking a body wakes it and it settles again', () => {
    const b = c.bodies[0];
    expect(c.poke(b.mesh)).toBe(true);
    expect(b.sleeping).toBe(false);
    for (let i = 0; i < 900; i++) c.update(i / 120, 1 / 120, null);
    expect(b.sleeping).toBe(true);
  });
  it('poking something that is not loose does nothing', () => { expect(c.poke(new THREE.Mesh())).toBe(false); });
});

describe('headset on the desk', () => {
  const scene = new THREE.Scene();
  buildClutter(scene);
  const avp = scene.getObjectByName('headset');
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(avp);
  it('rests on the desk top without sinking into it', () => {
    expect(box.min.y).toBeGreaterThanOrEqual(0.75 - 1e-4);
    expect(box.min.y).toBeLessThan(0.75 + 0.004);
  });
  it('stays inside its solid footprint', () => {
    const f = WORLD.solids[1];
    expect(box.min.x).toBeGreaterThanOrEqual(f.x0 - 0.005); expect(box.max.x).toBeLessThanOrEqual(f.x1 + 0.005);
    expect(box.min.z).toBeGreaterThanOrEqual(f.z0 - 0.005); expect(box.max.z).toBeLessThanOrEqual(f.z1 + 0.005);
  });
  it('shows its inside (light seal, lenses) to the chair: local +z points towards the viewer', () => {
    const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(avp.quaternion);
    expect(dir.z).toBeGreaterThan(0.7);
  });
});

describe('sticky notes on the monitor bezel', () => {
  it('hang off the side edges near the lower corners, clear of the picture', () => {
    [0, 1].forEach((i) => {
      const p = stickyOnBezel(i);
      expect(Math.abs(p.x - SCREEN.x)).toBeGreaterThan(SCREEN.w / 2);
      expect(p.y).toBeLessThan(SCREEN.y);
      expect(p.y).toBeGreaterThan(SCREEN.y - SCREEN.h / 2);
      expect(p.z).toBeGreaterThan(SCREEN.z);
    });
  });
  it('follow the monitor when it moves', () => {
    const lower = { ...SCREEN, y: SCREEN.y - 0.1 };
    expect(stickyOnBezel(0, lower).y).toBeCloseTo(stickyOnBezel(0).y - 0.1, 6);
  });
});
