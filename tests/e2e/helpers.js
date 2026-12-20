// Watches a page for anything a privacy or quality review would flag.
export function watch(page) {
  const w = { errors: [], thirdParty: [], requests: 0 };
  page.on('pageerror', (e) => w.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|WebGL-/.test(m.text())) w.errors.push(m.text()); });
  page.on('request', (r) => { w.requests++; const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname) && !/^(data|blob):/.test(r.url())) w.thirdParty.push(r.url()); });
  return w;
}
export async function storage(page) {
  return page.evaluate(() => ({ cookie: document.cookie, local: Object.keys(localStorage), session: Object.keys(sessionStorage) }));
}
// scroll the whole page slowly so every scroll-driven section and lazy image runs
export async function scrollThrough(page, steps = 24) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let i = 1; i <= steps; i++) { await page.evaluate((y) => window.scrollTo(0, y), Math.round(h * i / steps)); await page.waitForTimeout(60); }
}
