import { test, expect } from '@playwright/test';
import { watch, storage, scrollThrough } from './helpers.js';

test.describe('homepage', () => {
  test.describe.configure({ timeout: 120_000 });
  test('loads clean: no errors, no third-party requests, nothing stored @mobile', async ({ page, context }) => {
    const w = watch(page);
    await page.goto('/');
    await scrollThrough(page);
    const piece = page.locator('.grid button').first();          // the "More work" grid (the pinned strip moves sideways)
    await piece.scrollIntoViewIfNeeded();
    await piece.click();
    await page.keyboard.press('Escape');
    expect(w.errors).toEqual([]);
    expect(w.thirdParty).toEqual([]);
    expect(await context.cookies()).toEqual([]);
    expect(await storage(page)).toEqual({ cookie: '', local: [], session: [] });
  });

  test('performance: fast first paint, stable layout', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    const m = await page.evaluate(() => new Promise((res) => {
      let lcp = 0, cls = 0;
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
      setTimeout(() => {
        const nav = performance.getEntriesByType('navigation')[0], fcp = performance.getEntriesByName('first-contentful-paint')[0];
        const bytes = performance.getEntriesByType('resource').reduce((a, r) => a + (r.transferSize || r.encodedBodySize || 0), 0);
        res({ fcp: fcp ? fcp.startTime : 0, lcp, cls, dcl: nav.domContentLoadedEventEnd, bytes });
      }, 2500);
    }));
    console.log('home perf', JSON.stringify(m));
    expect(m.fcp).toBeGreaterThan(0);
    expect(m.fcp).toBeLessThan(2000);
    expect(m.lcp).toBeLessThan(3500);
    expect(m.cls).toBeLessThan(0.1);
    expect(m.dcl).toBeLessThan(2500);
    expect(m.bytes).toBeLessThan(6 * 1024 * 1024);        // first load, before scrolling
  });

  test('no visual anomalies: no sideways overflow, no broken images, nav in view; same after refresh @mobile', async ({ page }) => {
    for (const pass of ['first load', 'after refresh']) {
      if (pass === 'first load') await page.goto('/'); else await page.reload();
      await scrollThrough(page, 30);
      const r = await page.evaluate(async () => {
        await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((ok) => { i.onload = i.onerror = ok; setTimeout(ok, 3000); }))));
        const broken = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).map((i) => i.getAttribute('src'));
        const nav = document.querySelector('#nav').getBoundingClientRect();
        const wide = [...document.querySelectorAll('body *')].filter((el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 2 && getComputedStyle(el).position !== 'fixed' && !el.closest('.hscroll, .space, .xv-pin, .pf-stage, .cine-pin, .glitch, .lightbox'); }).length;
        return { overflowX: document.documentElement.scrollWidth - innerWidth, broken, navTop: nav.top, navBottom: nav.bottom, wide };
      });
      expect(r.overflowX, pass).toBeLessThanOrEqual(1);
      expect(r.broken, pass).toEqual([]);
      expect(r.navTop, pass).toBeGreaterThanOrEqual(0);
      expect(r.navBottom, pass).toBeLessThan(120);
    }
  });

  test('frosted glass: the nav and switcher really blur what is behind them', async ({ page }) => {
    await page.goto('/');
    const bf = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('#nav')); return s.backdropFilter || s.webkitBackdropFilter; });
    expect(bf).toMatch(/blur\(\d+px\)/);
  });

  test('portfolio and studio link both ways through the switcher', async ({ page }) => {
    await page.goto('/');
    const sw = page.locator('#nav .jy-switch');
    await expect(sw.locator('a[aria-current="page"]')).toHaveText(/Portfolio/);
    await sw.getByRole('link', { name: /Studio/ }).click();
    await expect(page).toHaveURL(/\/desk\/$/);
    const back = page.locator('#hud .jy-switch');
    await expect(back.locator('a[aria-current="page"]')).toHaveText(/Studio/);
    await back.getByRole('link', { name: /Portfolio/ }).click();
    await expect(page).toHaveURL(/localhost:\d+\/$/);
  });

  test('privacy page: no cookies, disclaimers, reachable from the footer', async ({ page }) => {
    await page.goto('/');
    await page.locator('footer a[href="privacy/"]').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Privacy/);
    await expect(page.locator('main')).toContainText('No cookies');
    await expect(page.locator('main')).toContainText('Not affiliated or endorsed');
  });

  test('the no-tracking notice appears, can be closed, and remembers nothing', async ({ page }) => {
    await page.goto('/');
    const n = page.locator('[data-notice]');
    await expect(n).toBeVisible({ timeout: 3000 });
    await n.getByRole('button', { name: 'OK' }).click();
    await expect(n).toBeHidden();
    await page.reload();
    await expect(n).toBeVisible({ timeout: 3000 });           // nothing stored, so it shows again
  });
});
