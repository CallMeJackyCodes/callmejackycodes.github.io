// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { loadPage, runScript, fireAllObservers } from '../helpers/page.js';

const boot = (...files) => { loadPage('index.html'); files.forEach(runScript); };

describe('homepage markup', () => {
  beforeEach(() => loadPage('index.html'));
  it('keeps the title the site was shared with, plus the new name', () => {
    expect(document.title).toBe('Jerry Yu | Dynamic Portfolio & Research');
    expect(document.querySelector('.hero-kicker').textContent).toContain('Dynamic Portfolio');
  });
  it('links to the studio and to the privacy page', () => {
    expect(document.querySelector('.jy-switch a[href="desk/"]')).toBeTruthy();
    expect(document.querySelector('.jy-switch a[aria-current="page"]').getAttribute('href')).toBe('./');
    expect(document.querySelector('a[href="privacy/"]')).toBeTruthy();
  });
  it('has no forms or inputs (nothing a visitor could type personal details into)', () => {
    expect(document.querySelectorAll('form, input, textarea, select').length).toBe(0);
  });
  it('external links open safely', () => {
    document.querySelectorAll('a[target="_blank"]').forEach((a) => expect(a.rel).toMatch(/noopener/));
  });
});

describe('site.js', () => {
  it('runs, marks the page as scripted and wires the lightbox', () => {
    boot('assets/site.js');
    expect(document.documentElement.classList.contains('js')).toBe(true);
    const btn = document.querySelector('[data-gallery] button');
    btn.click();
    const lb = document.querySelector('[data-lightbox]');
    expect(lb.hidden).toBe(false);
    expect(lb.querySelector('img').getAttribute('src')).toBe(btn.dataset.full);
    document.querySelector('[data-lb-close]').click();
    expect(lb.classList.contains('show')).toBe(false);
  });
  it('the roadmap stops expand on click', () => {
    boot('assets/site.js');
    const stop = document.querySelectorAll('.rm-stop')[0], head = stop.querySelector('.rm-head');
    head.click();
    expect(stop.classList.contains('open')).toBe(true); expect(head.getAttribute('aria-expanded')).toBe('true');
  });
});

describe('motion.js (animation principles)', () => {
  it('adds hand-drawn underlines that draw on (drawing) to section headings', () => {
    boot('assets/site.js', 'assets/motion.js');
    const n = [...document.querySelectorAll('.h-xl')].filter((h) => !h.closest('.cine, .xv')).length;
    expect(document.querySelectorAll('.scrawl path').length).toBe(n);
    fireAllObservers(true);
    expect(document.querySelector('.h-xl.scrawl-in')).toBeTruthy();
  });
  it('staggers groups: each child gets an index (staggering)', () => {
    boot('assets/site.js', 'assets/motion.js');
    const g = document.querySelector('[data-clips].stg');
    expect(g).toBeTruthy();
    expect([...g.children].map((c) => c.style.getPropertyValue('--i'))).toEqual(['0', '1', '2', '3', '4', '5', '6']);
  });
  it('wraps link arrows so they can anticipate', () => {
    boot('assets/site.js', 'assets/motion.js');
    document.querySelectorAll('.pf-go').forEach((a) => expect(a.querySelector('.arw')).toBeTruthy());
  });
  it('stages the page while the lightbox is open', async () => {
    boot('assets/site.js', 'assets/motion.js');
    document.querySelector('[data-gallery] button').click();
    await new Promise((r) => setTimeout(r, 30));
    expect(document.documentElement.classList.contains('staged')).toBe(true);
    document.querySelector('[data-lb-close]').click();
    await new Promise((r) => setTimeout(r, 30));
    expect(document.documentElement.classList.contains('staged')).toBe(false);
  });
  it('reduced motion: no motion is added', () => {
    globalThis.__media = { '(prefers-reduced-motion: reduce)': true };
    boot('assets/site.js', 'assets/motion.js');
    expect(document.querySelectorAll('.scrawl').length).toBe(0);
    globalThis.__media = {};
  });
});

describe('exploded.js', () => {
  it('builds the 3x3 grid of tiles with a callout for each subscene', () => {
    boot('assets/exploded.js');
    expect(document.querySelectorAll('.xv-tile').length).toBe(9);
    expect(document.querySelectorAll('.xv-call').length).toBe(9);
    expect(document.querySelector('[data-xv]').classList.contains('xv-live')).toBe(true);
  });
});

describe('flythrough.js (3D page flythrough)', () => {
  it('turns on the 3D stage and keeps every panel link pointing at a real target', () => {
    boot('assets/flythrough.js');
    expect(document.querySelector('[data-pf]').classList.contains('pf-live')).toBe(true);
    expect(document.querySelectorAll('[data-pf-panel]').length).toBe(4);
    document.querySelectorAll('.pf-go').forEach((a) => { const h = a.getAttribute('href'); if (h.startsWith('#')) expect(document.querySelector(h)).toBeTruthy(); else expect(h).toBe('desk/'); });
    expect(document.querySelectorAll('.pf-index a').length).toBe(4);
  });
  it('at rest on a panel it is flat, sharp, fully opaque and clickable', () => {
    boot('assets/flythrough.js');
    const { panelState, tiltFor } = window.PageFlythrough;
    const s = panelState(0);
    expect([s.opacity, s.blur, s.rotateX, s.y, s.focus]).toEqual([1, 0, 0, 0, true]);
    expect(tiltFor(2, 0)).toBeCloseTo(0, 6);                         // world level when parked on panel 3
  });
  it('the world pitches back between panels, never past the clamp', () => {
    boot('assets/flythrough.js');
    const { tiltFor, constants } = window.PageFlythrough;
    expect(tiltFor(1.5, 0)).toBeCloseTo(constants.TILT_MAX, 6);
    expect(tiltFor(0.25, 0)).toBeGreaterThan(0);
    expect(tiltFor(0.5, 50)).toBe(constants.TILT_MAX);               // a fast flick can't over-tilt
  });
  it('panels ahead are dimmer, blurrier and lean back; passed panels pitch, drop and are gone before the next arrives', () => {
    boot('assets/flythrough.js');
    const { panelState, constants } = window.PageFlythrough;
    const a1 = panelState(1), a2 = panelState(2);
    expect(a1.opacity).toBeLessThan(1); expect(a2.opacity).toBeLessThan(a1.opacity);
    expect(a2.blur).toBeGreaterThan(a1.blur); expect(a1.rotateX).toBeGreaterThan(0); expect(a1.focus).toBe(false);
    const p = panelState(-0.3);
    expect(p.rotateX).toBeGreaterThan(0); expect(p.y).toBeGreaterThan(0); expect(p.opacity).toBeLessThan(0.6);
    expect(panelState(-constants.PASSED_FADE).opacity).toBeCloseTo(0, 6);
  });
  it('easing is frame-rate independent (same distance per second at 60 and 120 Hz)', () => {
    boot('assets/flythrough.js');
    const { lerpK, constants } = window.PageFlythrough;
    let a = 0, b = 0;
    for (let i = 0; i < 60; i++) a += (1 - a) * lerpK(constants.DAMPING, 1 / 60);
    for (let i = 0; i < 120; i++) b += (1 - b) * lerpK(constants.DAMPING, 1 / 120);
    expect(a).toBeCloseTo(b, 6);
  });
  it('reduced motion: nothing is pinned, panels stay a plain readable stack', () => {
    globalThis.__media = { '(prefers-reduced-motion: reduce)': true };
    boot('assets/flythrough.js');
    expect(document.querySelector('[data-pf]').classList.contains('pf-live')).toBe(false);
    document.querySelectorAll('[data-pf-panel]').forEach((p) => { expect(p.getAttribute('style')).toBeNull(); expect(p.hasAttribute('inert')).toBe(false); });
    globalThis.__media = {};
  });
});

describe('switch.js (portfolio <-> studio, privacy notice)', () => {
  it('shows the notice for a few seconds and stores nothing', () => {
    vi.useFakeTimers();
    boot('assets/switch.js');
    const n = document.querySelector('[data-notice]');
    expect(n.hidden).toBe(true);
    vi.advanceTimersByTime(1000); expect(n.hidden).toBe(false);
    vi.advanceTimersByTime(9000); expect(n.hidden).toBe(true);
    expect(document.cookie).toBe(''); expect(localStorage.length).toBe(0);
    vi.useRealTimers();
  });
});

describe('library integrations (lazy, with fallbacks)', () => {
  it('holo foil: adds the shine + glare layers to the featured card and keeps it a link', () => {
    boot('assets/holo.js');
    const card = document.querySelector('[data-holo]');
    expect(card.tagName).toBe('A');
    expect(card.querySelector('.holo-shine')).toBeTruthy();
    expect(card.querySelector('.holo-glare')).toBeTruthy();
    expect(card.querySelector('.holo-shine').getAttribute('aria-hidden')).toBe('true');
  });
  it('holo foil: reduced motion leaves the card untouched', () => {
    globalThis.__media = { '(prefers-reduced-motion: reduce)': true };
    boot('assets/holo.js');
    expect(document.querySelector('[data-holo] .holo-shine')).toBeNull();
    globalThis.__media = {};
  });
  it('gradient: inserts a click-through background layer; no WebGL until the section is near', () => {
    boot('assets/gradient.js');
    const bg = document.querySelector('#contact > .grad-bg');
    expect(bg).toBeTruthy(); expect(bg.getAttribute('aria-hidden')).toBe('true');
    expect(bg.querySelector('canvas')).toBeNull();
  });
  it('flow text, retro dither and point cloud wait for their sections (nothing heavy on first load)', () => {
    boot('assets/flowtext.js', 'assets/retro.js', 'assets/cloud.js');
    expect(document.querySelector('.flow-live, .cui-dither, .cloud-live')).toBeNull();
    expect(document.querySelector('[data-flow-text]').textContent).toMatch(/bioinformatics/);   // real text in the DOM
  });
  it('the research note is not word-split by the reveal (Pretext owns its layout)', () => {
    boot('assets/site.js');
    expect(document.querySelector('[data-flow-text] .wd')).toBeNull();
  });
});
