import { test, expect } from '@playwright/test';
import { watch, storage } from './helpers.js';

test.describe('3D studio', () => {
  test('HUD, switcher and privacy link are there; nothing third-party; nothing stored', async ({ page, context }) => {
    const w = watch(page);
    await page.goto('/desk/?q=balanced');
    await expect(page.locator('#hud .jy-switch a[href="../"]')).toBeVisible();
    await expect(page.locator('.hud-privacy')).toBeVisible();
    await expect(page.locator('.hud-views [data-view]')).toHaveCount(4);
    await page.waitForTimeout(3000);
    expect(w.thirdParty).toEqual([]);
    expect(await context.cookies()).toEqual([]);
    expect(await storage(page)).toEqual({ cookie: '', local: [], session: [] });
  });

  test('renders the room: loads, draws a non-blank frame, survives a refresh @slow', async ({ page }) => {
    test.setTimeout(600_000);
    const w = watch(page);
    for (const pass of ['first load', 'after refresh']) {
      if (pass === 'first load') await page.goto('/desk/?q=balanced', { waitUntil: 'commit' }); else await page.reload({ waitUntil: 'commit' });
      const t0 = Date.now();
      await expect(page.locator('#loader')).toHaveCount(0, { timeout: 280_000 });
      console.log(`studio ${pass}: ready in ${Date.now() - t0} ms (software GPU)`);
      await page.waitForTimeout(2500);
      const shot = await page.screenshot();
      // variance of a downsampled frame: a black or single-colour canvas would be ~0
      const blank = await page.context().newPage();             // analyse the frame on a blank page (the studio's CSP blocks data: images)
      const stats = await blank.evaluate(async (b64) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
        const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 64, 36);
        const d = g.getImageData(0, 0, 64, 36).data; let s = 0, s2 = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) { const l = (d[i] + d[i + 1] + d[i + 2]) / 3; s += l; s2 += l * l; n++; }
        const mean = s / n; return { mean, sd: Math.sqrt(s2 / n - mean * mean) };
      }, shot.toString('base64'));
      await blank.close();
      expect(stats.mean, pass).toBeGreaterThan(25);         // not black
      expect(stats.mean, pass).toBeLessThan(235);           // not blown out
      expect(stats.sd, pass).toBeGreaterThan(18);           // has detail
    }
    expect(w.errors.filter((e) => !/CSP|Content Security/.test(e))).toEqual([]);
    expect(w.errors.filter((e) => /Content Security/.test(e))).toEqual([]);
  });

  test('path trace: converges to a finished, denoised frame, then any exit hands the live view back @slow', async ({ page }) => {
    test.setTimeout(600_000);
    const w = watch(page);
    await page.goto('/desk/?q=balanced&view=desk&spp=3&ptpx=40000', { waitUntil: 'commit' });
    await expect(page.locator('#loader')).toHaveCount(0, { timeout: 280_000 });
    const btn = page.locator('#btn-photo'), chip = page.locator('#photo-chip');
    await btn.evaluate((b) => b.click());
    await expect(btn).toHaveText('Exit path trace', { timeout: 120_000 });
    await expect(chip).toContainText('Esc or click to exit');
    await expect(chip).toContainText('Path traced · 3 samples', { timeout: 240_000 });   // stops at the target and holds the frame
    await page.keyboard.press('Escape');
    await expect(btn).toHaveText('Path trace');
    await expect(chip).toBeHidden();
    await expect(page.locator('body')).not.toHaveClass(/photo/);
    expect(await page.locator('#css3d').evaluate((e) => getComputedStyle(e).visibility)).toBe('visible');
    // the sound button only switches sound on and off, whatever the mood
    const snd = page.locator('#btn-sound');
    await snd.evaluate((b) => b.click()); await expect(snd).toHaveText('Sound: on');
    await page.locator('#btn-mood').evaluate((b) => b.click()); await expect(page.locator('#btn-mood')).toHaveText('Night rain');
    await expect(snd).toHaveText('Sound: on');
    await snd.evaluate((b) => b.click()); await expect(snd).toHaveText('Sound: off');
    expect(w.errors).toEqual([]);
  });
});
