// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import * as THREE from '../../desk/vendor/three.module.js';
import { buildRoom, SCREEN, WIN } from '../../desk/js/room.js';
import { loadPage } from '../helpers/page.js';

globalThis.fetch = () => new Promise(() => {});          // model files aren't fetched in unit tests
globalThis.Request = class { constructor(url, init) { this.url = url; Object.assign(this, init); } };
const fakeRenderer = { capabilities: { getMaxAnisotropy: () => 8 } };
describe('studio page markup', () => {
  it('has the shared switcher back to the portfolio, and a privacy link', () => {
    loadPage('desk/index.html');
    expect(document.querySelector('.jy-switch a[href="../"]')).toBeTruthy();
    expect(document.querySelector('.jy-switch a[aria-current="page"]').getAttribute('href')).toBe('./');
    expect(document.querySelector('a[href="../privacy/"]')).toBeTruthy();
    expect(document.title).toContain('Dynamic Portfolio');
  });
});
describe('studio scene (room.js)', () => {
  const scene = new THREE.Scene();
  const room = buildRoom(scene, fakeRenderer, new THREE.LoadingManager());
  const meshes = []; scene.traverse((o) => o.isMesh && meshes.push(o));
  it('builds a full room', () => { expect(meshes.length).toBeGreaterThan(150); });
  it('keeps the monitor where the live desktop is glued on', () => {
    expect(room.screen.position.toArray()).toEqual([SCREEN.x, SCREEN.y, SCREEN.z]);
    expect(SCREEN.w / SCREEN.h).toBeCloseTo(1680 / 720, 5);
  });
  it('the PC side panel and the acrylic blocks are real glass: transmission with thickness', () => {
    const glass = meshes.filter((m) => m.userData.isGlass);
    expect(glass.length).toBeGreaterThanOrEqual(4);
    glass.forEach((m) => { expect(m.material.transmission).toBe(1); expect(m.material.thickness).toBeGreaterThan(0.002); expect(m.material.ior).toBeGreaterThan(1.4); });
  });
  it('the window panes are see-through and do not block the sun', () => {
    const panes = meshes.filter((m) => m.userData.isWindowGlass);
    expect(panes.length).toBe(2);
    panes.forEach((m) => { expect(m.castShadow).toBe(false); expect(m.material.opacity).toBeLessThan(0.2); });
  });
  it('the sun comes in through the window opening', () => {
    const d = room.sunBase.clone().normalize();
    expect(d.z).toBeLessThan(0);                      // from outside (the window wall is at -z)
    const elev = Math.asin(d.y) * 180 / Math.PI;
    expect(elev).toBeGreaterThan(15); expect(elev).toBeLessThan(45);
    expect(WIN.y1).toBeGreaterThan(WIN.y0);
  });
  it('day and night set up different lighting', () => {
    const bg = new THREE.Texture();
    room.setMood('day', bg); const day = room.lights.sun.intensity;
    room.setMood('night', bg); expect(room.lights.sun.intensity).toBe(0); expect(day).toBeGreaterThan(0);
    expect(room.rainMat.uniforms.uAmount.value).toBe(1);
  });
});
