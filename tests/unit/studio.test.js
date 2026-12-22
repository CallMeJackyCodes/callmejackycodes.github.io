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
    expect(room.rainMat.uniforms.uAmount.value).toBeGreaterThan(0);
  });
  it('night rain is real geometry the path tracer sees: refracting beads on the glass and falling streaks, only at night', () => {
    const bg = new THREE.Texture();
    const { beads, fall } = room.rain;
    expect(beads.userData.ptSkip).toBeFalsy(); expect(fall.userData.ptSkip).toBeFalsy();
    expect(beads.material.transmission).toBe(1); expect(beads.material.ior).toBeCloseTo(1.33, 2); expect(beads.material.roughness).toBeLessThan(0.05);
    expect(beads.geometry.attributes.position.count).toBeGreaterThan(5000);           // a few hundred drops merged into one mesh
    beads.geometry.computeBoundingBox();
    expect(beads.geometry.boundingBox.max.z).toBeLessThan(WIN.z - 0.04);             // on the outside of the panes (outer face of the nearer pane: WIN.z - 0.041)
    room.setMood('night', bg); expect(beads.visible && fall.visible).toBe(true);
    room.setMood('day', bg); expect(beads.visible || fall.visible).toBe(false);
  });
  it('every RGB light in the PC is red', () => {
    const glows = [], lamps = [];
    room.pc.group.traverse((o) => {
      if (o.isLight) lamps.push(o);
      const m = o.material;
      if (o.isMesh && m && m.emissive && !m.emissiveMap && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0) glows.push(m);
    });
    expect(glows.length).toBeGreaterThan(4);
    for (const c of [...glows.map((m) => m.emissive), ...lamps.map((l) => l.color)]) {
      const hsl = {}; c.getHSL(hsl);
      expect(Math.min(hsl.h, 1 - hsl.h)).toBeLessThan(0.02); expect(hsl.s).toBeGreaterThan(0.8);
    }
    const ram = glows[0].emissive.getHex(); room.update(10, 0.016); room.update(40, 0.016);
    expect(glows[0].emissive.getHex()).toBe(ram);                                       // no colour cycling
  });
  it('warm interior lights are on in both moods', () => {
    const bg = new THREE.Texture();
    for (const mood of ['day', 'night']) {
      room.setMood(mood, bg);
      for (const l of [room.lights.ceiling, room.lights.floorLamp]) { expect(l.intensity).toBeGreaterThan(0.3); expect(l.color.r).toBeGreaterThan(l.color.b * 1.5); }
    }
  });
  it('is a compact room: everything sits inside 3.8 x 3.3 m walls', () => {
    const box = new THREE.Box3(), inner = new THREE.Box3(new THREE.Vector3(-1.9, -0.05, WIN.z - 0.13), new THREE.Vector3(1.9, 2.55, WIN.z + 3.3 + 0.13));
    scene.updateMatrixWorld(true);
    meshes.filter((m) => m.visible && !m.userData.isWater && m !== room.rain.fall && m.geometry.attributes.position.count).forEach((m) => {
      box.setFromObject(m); if (box.isEmpty()) return;
      expect(box.min.x, m.name).toBeGreaterThan(-2.05); expect(box.max.x).toBeLessThan(2.05);
      expect(box.max.y).toBeLessThan(2.65); expect(box.max.z).toBeLessThan(inner.max.z + 0.01);
    });
  });
  it('hangs three original fan posters in a row on the window wall', () => {
    const posters = []; scene.traverse((o) => { if (o.userData.poster) posters.push(o); });
    expect(posters.map((p) => p.userData.poster).sort()).toEqual(['eldenPoster', 'genshinPoster', 'subnauticaPoster']);
    posters.forEach((p) => { expect(p.position.z).toBeCloseTo(WIN.z, 1); expect(p.position.x).toBeLessThan(-WIN.w / 2); expect(p.position.x).toBeGreaterThan(-1.9); });
    const xs = posters.map((p) => p.position.x).sort((a, b) => a - b);
    expect(xs[1] - xs[0]).toBeGreaterThan(0.3); expect(xs[2] - xs[1]).toBeCloseTo(xs[1] - xs[0], 5);
  });
});
