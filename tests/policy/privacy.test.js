// Repo-wide privacy and security policy. These run on every push (pre-push hook + CI) so personal
// information, trackers, cookies or unsafe markup can't slip into the published site.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { ROOT } from '../helpers/page.js';

const SKIP_DIRS = new Set(['node_modules', '.git', 'test-results', 'playwright-report', 'tests', 'tools', 'incidents', '.reference']);   // incidents/ is git-ignored, never published
function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    if (SKIP_DIRS.has(n)) continue;
    const p = join(dir, n), s = statSync(p);
    if (s.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const files = walk(ROOT).map((p) => ({ p, rel: relative(ROOT, p), ext: extname(p).toLowerCase() }));
const TEXT = new Set(['.html', '.js', '.css', '.md', '.json', '.txt', '.xml', '.webmanifest', '.svg']);
const text = files.filter((f) => TEXT.has(f.ext) && !f.rel.startsWith('package-lock'));
const read = (f) => readFileSync(f.p, 'utf8');
const html = files.filter((f) => f.ext === '.html');
// code we wrote (vendored libraries and the built game bundle are checked separately)
const ownJs = files.filter((f) => f.ext === '.js' && !/(^|\/)vendor\/|below-the-iceberg\/play\/assets\/|^vitest\.config|^playwright\.config/.test(f.rel));

// public on purpose: allowed contact/attribution strings
const ALLOWED_EMAILS = [/humus@comhem\.se/];                                 // required by the texture licence (desk/hdr/park/readme.txt)
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9-]+(\.[A-Z0-9-]+)*\.(com|edu|org|net|io|me|co|us|se|uk|dev|ai)\b/gi;
const PHONE = /(?<![\d.])(\+?1[\s.-]?)?\(?[2-9]\d{2}\)?[\s.-][2-9]\d{2}[\s.-]\d{4}(?!\d)/g;

describe('no personal information in published files', () => {
  it('no email addresses (except licence-required attribution)', () => {
    const hits = [];
    // third-party library licence headers (vendor/) carry their authors' public addresses: not ours to judge
    for (const f of text.filter((f) => !/(^|\/)vendor\//.test(f.rel))) for (const m of read(f).matchAll(EMAIL)) if (!ALLOWED_EMAILS.some((a) => a.test(m[0])) && !/@(example|users\.noreply\.github)\./i.test(m[0]) && !/\.(js|css|png|jpg|svg)$/i.test(m[0])) hits.push(`${f.rel}: ${m[0].replace(/^(.).*@/, '$1***@')}`);
    expect(hits).toEqual([]);
  });
  it('no phone numbers', () => {
    const hits = [];
    for (const f of text.filter((f) => !/vendor\/|play\/assets\//.test(f.rel))) for (const m of read(f).matchAll(PHONE)) hits.push(`${f.rel}: ${m[0]}`);
    expect(hits).toEqual([]);
  });
  it('no local file paths that reveal a username', () => {
    const hits = text.filter((f) => /([A-Z]:\\Users\\|\/Users\/[a-z]|\/home\/[a-z]+\/)/.test(read(f)) && !/vendor\//.test(f.rel)).map((f) => f.rel);
    expect(hits).toEqual([]);
  });
  it('no secrets or API keys', () => {
    const KEY = /(AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|ghp_[0-9A-Za-z]{36}|sk-[A-Za-z0-9]{32,}|sk_live_[0-9A-Za-z]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|xox[baprs]-[0-9A-Za-z-]{10,})/;
    expect(text.filter((f) => KEY.test(read(f))).map((f) => f.rel)).toEqual([]);
  });
  it('no private documents (CVs, transcripts, IDs) are committed', () => {
    expect(files.filter((f) => ['.pdf', '.docx', '.doc', '.xlsx', '.heic'].includes(f.ext)).map((f) => f.rel)).toEqual([]);
  });
});

// ---- image and video metadata -----------------------------------------------------------------------------------
function jpegHasGps(buf) {
  for (let i = 2; i < buf.length - 4;) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1], len = buf.readUInt16BE(i + 2);
    if (marker === 0xe1 && buf.toString('latin1', i + 4, i + 8) === 'Exif') {
      const t = i + 10, le = buf.toString('latin1', t, t + 2) === 'II', u16 = (o) => (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o)), u32 = (o) => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
      const ifd = t + u32(t + 4), n = u16(ifd);
      for (let k = 0; k < n; k++) if (u16(ifd + 2 + k * 12) === 0x8825) return true;     // GPS IFD pointer
    }
    if (marker === 0xda) break;
    i += 2 + len;
  }
  return false;
}
describe('media carries no location or personal metadata', () => {
  const imgs = files.filter((f) => ['.jpg', '.jpeg'].includes(f.ext));
  it('no GPS in any JPEG', () => { expect(imgs.filter((f) => jpegHasGps(readFileSync(f.p))).map((f) => f.rel)).toEqual([]); });
  it('no editor paths, device or owner tags embedded in images', () => {
    const BAD = /(\/Users\/|C:\\Users|iPhone|Galaxy S|Pixel \d|Canon EOS|NIKON|<x:xmpmeta)/;
    expect(files.filter((f) => ['.jpg', '.jpeg', '.png', '.webp'].includes(f.ext) && BAD.test(readFileSync(f.p).subarray(0, 65536).toString('latin1'))).map((f) => f.rel)).toEqual([]);
  });
  it('no GPS atoms in videos', () => {
    const vids = files.filter((f) => ['.mp4', '.mov'].includes(f.ext));
    expect(vids.filter((f) => { const b = readFileSync(f.p); const head = b.subarray(0, 2e5).toString('latin1') + b.subarray(-2e5).toString('latin1'); return /\xa9xyz|com\.apple\.quicktime\.location/.test(head); }).map((f) => f.rel)).toEqual([]);
  });
});

// ---- no collection, no trackers, no cookies ---------------------------------------------------------------------------
describe('the site collects nothing', () => {
  it('no cookies or storage in site code', () => {
    const bad = ownJs.filter((f) => /document\.cookie\s*=|localStorage|sessionStorage|indexedDB/.test(read(f))).map((f) => f.rel);
    expect(bad).toEqual([]);
  });
  it('no forms, geolocation, camera, microphone or beacons', () => {
    const API = /navigator\.(geolocation|mediaDevices|sendBeacon)|getUserMedia|new\s+XMLHttpRequest/;
    expect(ownJs.filter((f) => API.test(read(f))).map((f) => f.rel)).toEqual([]);
    expect(html.filter((f) => !f.rel.startsWith('below-the-iceberg/') && /<form\b|<input\b|<textarea\b/i.test(read(f))).map((f) => f.rel)).toEqual([]);
  });
  it('no third-party scripts, styles, fonts, frames or images', () => {
    const LOAD = /<(script|link|img|iframe|video|audio|source)\b[^>]*\b(src|href)\s*=\s*["']\s*(https?:)?\/\//gi;
    const hits = [];
    for (const f of html) for (const m of read(f).matchAll(LOAD)) if (!/rel=["'](canonical|alternate)/.test(m[0])) hits.push(`${f.rel}: ${m[0].slice(0, 80)}`);
    expect(hits).toEqual([]);
    expect(files.filter((f) => f.ext === '.css' && /@import\s+url\(\s*["']?https?:|url\(\s*["']?https?:/.test(read(f))).map((f) => f.rel)).toEqual([]);
  });
  it('the shipped game bundle has analytics, ads and payments switched off', () => {
    for (const f of files.filter((f) => /below-the-iceberg\/play\/assets\/.*\.js$/.test(f.rel))) {
      const s = read(f);
      expect(s).not.toMatch(/ca-pub-\d{6,}/);                                    // AdSense client id
      expect(s).not.toMatch(/https:\/\/[a-z0-9-]+\.goatcounter\.com\/count/);     // analytics with a real id
      expect(s).not.toMatch(/https:\/\/(buy|checkout)\.stripe\.com\/[a-z0-9]/i);  // live payment link
      // the build-time switches that would turn on analytics, ads, the answer judge, payments or a portal SDK stay empty
      const envs = [...s.matchAll(/=\{BASE_URL:`[^`]*`[^}]*\}/g)].map((m) => m[0]);
      expect(envs.length).toBeGreaterThan(0);
      for (const e of envs) {
        for (const k of ['VITE_GOATCOUNTER', 'VITE_JUDGE_URL', 'VITE_PAY_URL', 'VITE_PORTAL', 'VITE_ADSENSE_CLIENT']) expect(e).not.toMatch(new RegExp(`${k}:\`[^\`]+\``));
        expect(e).toMatch(/VITE_ADS:`(house|off)`/);
      }
    }
  });
  it('external links open with noopener', () => {
    const hits = [];
    for (const f of html) for (const m of read(f).matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gi)) if (!/rel=["'][^"']*noopener/.test(m[0])) hits.push(`${f.rel}: ${m[0].slice(0, 80)}`);
    expect(hits).toEqual([]);
  });
});

describe('every page has a strict Content-Security-Policy and no inline script', () => {
  for (const f of html) {
    it(f.rel, () => {
      const s = read(f), csp = ((s.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i) || [])[1] || '').replace(/&#39;|&apos;/g, "'");
      expect(csp, 'CSP meta').toBeTruthy();
      expect(csp).toMatch(/script-src 'self'/);
      expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
      expect(csp).toMatch(/object-src 'none'/);
      expect(s).not.toMatch(/<script\b(?![^>]*\bsrc=)[^>]*>\s*\S/i);           // no inline script bodies
      expect(s).not.toMatch(/\son[a-z]+\s*=\s*["']/i);                          // no inline event handlers
    });
  }
});

describe('disclosure', () => {
  const p = readFileSync(join(ROOT, 'privacy/index.html'), 'utf8');
  it('the privacy page states no cookies, no tracking and discloses the game storage', () => {
    expect(p).toMatch(/No cookies/); expect(p).toMatch(/No analytics, ads or trackers/); expect(p).toMatch(/local storage/);
  });
  it('the trademark and non-affiliation disclaimer is there', () => { expect(p).toMatch(/Not affiliated or endorsed/); expect(p).toMatch(/trademarks belong to their owners/); });
  it('both main pages link to it', () => {
    expect(readFileSync(join(ROOT, 'index.html'), 'utf8')).toMatch(/href="privacy\/"/);
    expect(readFileSync(join(ROOT, 'desk/index.html'), 'utf8')).toMatch(/href="\.\.\/privacy\/"/);
  });
});
