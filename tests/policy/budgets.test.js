// Performance budgets checked statically (before anything runs): file sizes that stop the site getting slow.
import { describe, it, expect } from 'vitest';
import { statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../helpers/page.js';

const kb = (p) => statSync(join(ROOT, p)).size / 1024;
describe('size budgets', () => {
  it('homepage HTML + CSS + JS stays small (first paint)', () => {
    const total = ['index.html', 'assets/site.css', 'assets/motion3d.css', 'assets/motion.css', 'assets/switch.css', 'assets/site.js', 'assets/exploded.js', 'assets/flythrough.js', 'assets/motion.js', 'assets/switch.js', 'assets/holo.js', 'assets/holo.css', 'assets/gradient.js', 'assets/gradient.css', 'assets/retro.js', 'assets/retro.css', 'assets/flowtext.js', 'assets/flowtext.css', 'assets/cloud.js', 'assets/cloud.css'].reduce((a, p) => a + kb(p), 0);
    expect(total).toBeLessThan(260);
  });
  it('hero image is light enough for a fast LCP', () => { expect(kb('media/art/wish-upon-a-star-2024.jpg')).toBeLessThan(300); });
  it('preview clips stay under 2 MB each', () => {
    for (const f of ['ambush', 'dash', 'drone-swarm', 'duel', 'landing', 'laser-deflect', 'titan-and-ships']) expect(kb(`media/previews/${f}.mp4`)).toBeLessThan(2048);
    expect(kb('media/exploded/subscenes.mp4')).toBeLessThan(4096);
    expect(kb('media/exploded/master-reel.mp4')).toBeLessThan(6 * 1024);
    expect(kb('media/exploded/master-reel.jpg')).toBeLessThan(150);
  });
  it('studio models and textures stay within budget', () => {
    for (const f of ['DiffuseTransmissionPlant', 'GlassVaseFlowers', 'BoomBox', 'SheenChair', 'WaterBottle']) expect(kb(`desk/models/${f}.glb`)).toBeLessThan(6 * 1024);
  });
  it('the homepage defers its scripts (no render blocking)', () => {
    const s = readFileSync(join(ROOT, 'index.html'), 'utf8');
    for (const m of s.matchAll(/<script\b[^>]*>/g)) expect(m[0]).toMatch(/\bdefer\b|type="module"/);
  });
});
describe('heavy libraries are lazy', () => {
  it('vendor bundles and three.js are never in the initial HTML; they are dynamic imports', () => {
    const s = readFileSync(join(ROOT, 'index.html'), 'utf8');
    expect(s).not.toMatch(/vendor\/(pretext|retro-dither)\.js|three\.module\.js/);
    for (const [f, mod] of [['assets/flowtext.js', 'vendor/pretext.js'], ['assets/retro.js', 'vendor/retro-dither.js'], ['assets/cloud.js', 'three.module.js']])
      expect(readFileSync(join(ROOT, f), 'utf8')).toMatch(new RegExp(`import\\(['"][^'"]*${mod.replace('.', '\\.')}`));
  });
  it('vendor bundle sizes stay in budget', () => {
    expect(kb('assets/vendor/pretext.js')).toBeLessThan(110);
    expect(kb('assets/vendor/retro-dither.js')).toBeLessThan(30);
  });
});
