// Performance budgets checked statically (before anything runs): file sizes that stop the site getting slow.
import { describe, it, expect } from 'vitest';
import { statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../helpers/page.js';

const kb = (p) => statSync(join(ROOT, p)).size / 1024;
describe('size budgets', () => {
  it('homepage HTML + CSS + JS stays small (first paint)', () => {
    const total = ['index.html', 'assets/site.css', 'assets/motion3d.css', 'assets/motion.css', 'assets/switch.css', 'assets/site.js', 'assets/exploded.js', 'assets/flythrough.js', 'assets/motion.js', 'assets/switch.js'].reduce((a, p) => a + kb(p), 0);
    expect(total).toBeLessThan(260);
  });
  it('hero image is light enough for a fast LCP', () => { expect(kb('media/art/wish-upon-a-star-2024.jpg')).toBeLessThan(300); });
  it('preview clips stay under 2 MB each', () => {
    for (const f of ['ambush', 'dash', 'drone-swarm', 'duel', 'landing', 'laser-deflect', 'titan-and-ships']) expect(kb(`media/previews/${f}.mp4`)).toBeLessThan(2048);
    expect(kb('media/exploded/subscenes.mp4')).toBeLessThan(4096);
  });
  it('studio models and textures stay within budget', () => {
    for (const f of ['DiffuseTransmissionPlant', 'GlassVaseFlowers', 'BoomBox', 'SheenChair', 'WaterBottle']) expect(kb(`desk/models/${f}.glb`)).toBeLessThan(6 * 1024);
  });
  it('the homepage defers its scripts (no render blocking)', () => {
    const s = readFileSync(join(ROOT, 'index.html'), 'utf8');
    for (const m of s.matchAll(/<script\b[^>]*>/g)) expect(m[0]).toMatch(/\bdefer\b|type="module"/);
  });
});
