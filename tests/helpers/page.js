// Load a real HTML page from the repo into jsdom (without its scripts), then run chosen scripts against it.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
export const ROOT = resolve(import.meta.dirname, '../..');
export function loadPage(file) {
  const src = readFileSync(resolve(ROOT, file), 'utf8');
  const doc = new DOMParser().parseFromString(src, 'text/html');
  document.head.replaceWith(document.adoptNode(doc.head));
  document.body.replaceWith(document.adoptNode(doc.body));
  document.documentElement.className = '';
  document.querySelectorAll('script').forEach((s) => s.remove());
  globalThis.__io = [];
}
export function runScript(file) { (0, eval)(readFileSync(resolve(ROOT, file), 'utf8') + `\n//# sourceURL=${file}`); }
export const fireAllObservers = (on = true) => (globalThis.__io || []).forEach((o) => o.fire(on));
