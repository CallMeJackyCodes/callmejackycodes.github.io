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
    document.querySelectorAll('.fp-go').forEach((a) => expect(a.querySelector('.arw')).toBeTruthy());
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

describe('flythrough.js', () => {
  it('falls back to CSS 3D when HTML-in-Canvas is missing, and keeps every page link', () => {
    boot('assets/flythrough.js');
    expect(document.querySelector('[data-fly-mode]').textContent).toBe('Renderer: CSS 3D');
    expect(document.querySelectorAll('.fly-page .fp-go').length).toBe(7);
    document.querySelectorAll('.fp-go').forEach((a) => expect(document.querySelector(a.getAttribute('href'))).toBeTruthy());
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
