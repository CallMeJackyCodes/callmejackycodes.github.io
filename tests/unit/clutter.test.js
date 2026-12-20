// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import * as THREE from '../../desk/vendor/three.module.js';
import { lockScreenText, inGaze, buildClutter } from '../../desk/js/clutter.js';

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
