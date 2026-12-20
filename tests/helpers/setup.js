// Browser APIs jsdom doesn't have, as small fakes. Only installed when a DOM is present.
if (typeof window !== 'undefined') {
  const g = globalThis;
  g.matchMedia = window.matchMedia = (q) => ({ matches: g.__media?.[q] ?? false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  class IO { constructor(cb, opt) { this.cb = cb; this.opt = opt; (g.__io ||= []).push(this); this.els = []; } observe(el) { this.els.push(el); } unobserve() {} disconnect() {}
    fire(isIntersecting = true) { this.cb(this.els.map((target) => ({ target, isIntersecting, intersectionRatio: isIntersecting ? 1 : 0 }))); } }
  g.IntersectionObserver = window.IntersectionObserver = IO;
  g.ResizeObserver = window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  g.requestAnimationFrame = window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 16);
  g.cancelAnimationFrame = window.cancelAnimationFrame = (id) => clearTimeout(id);
  // a 2D canvas context that accepts every call (enough for the code that paints textures)
  const ctx2d = () => new Proxy({ canvas: null, measureText: () => ({ width: 10 }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), createPattern: () => ({}) },
  { get: (t, k) => (k in t ? t[k] : typeof k === 'string' && /^[a-z]/.test(k) ? () => {} : undefined), set: () => true });
  window.HTMLCanvasElement.prototype.getContext = function (type) { return type === '2d' ? ctx2d() : null; };
  window.HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
  window.HTMLMediaElement.prototype.pause = function () {};
  window.HTMLImageElement.prototype.decode = function () { return Promise.resolve(); };
  if (!window.Element.prototype.animate) window.Element.prototype.animate = function () { const a = { onfinish: null, oncancel: null, cancel() {}, finished: Promise.resolve() }; setTimeout(() => a.onfinish && a.onfinish({ target: a })); return a; };
  g.scrollTo = window.scrollTo = () => {};
}
