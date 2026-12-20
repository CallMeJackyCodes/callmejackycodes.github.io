// Fly-through: a camera flies down a corridor of pages, one per section of the site.
// Every page is real HTML (text, images, a link). Where the browser supports HTML-in-Canvas
// (<canvas content="drawable"> + ctx.drawElementImage, Chrome behind a flag), the pages are painted into a
// canvas each frame with depth blur, and drawElementImage keeps them clickable and in the accessibility tree.
// Everywhere else the same camera drives CSS transforms on the pages. Plain JS, no innerHTML.
(() => {
  'use strict';
  const sec = document.querySelector('[data-fly]');
  if (!sec) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { sec.classList.add('fly-static'); return; }

  const $ = (s) => sec.querySelector(s);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const stage = $('[data-fly-stage]'), holder = $('[data-fly-pages]');
  const pages = [...sec.querySelectorAll('[data-fly-page]')];
  const N = pages.length, readout = $('[data-fly-read]'), modeEl = $('[data-fly-mode]');
  const starsCv = $('.fly-stars'), sctx = starsCv.getContext('2d');
  pages.forEach((p) => p.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; }));
  sec.classList.add('fly-live');

  // ---- renderer: HTML-in-Canvas when available, CSS transforms otherwise --------------------
  const hasHIC = typeof CanvasRenderingContext2D !== 'undefined' &&
    'drawElementImage' in CanvasRenderingContext2D.prototype && 'requestPaint' in HTMLCanvasElement.prototype;
  let mode = 'css', cv = null, ctx = null, fails = 0;
  const toCss = () => {                              // put the pages back in the DOM if canvas drawing fails
    if (mode === 'css') return;
    mode = 'css';
    pages.forEach((p) => { p.removeAttribute('drawable'); holder.append(p); });
    if (cv) { cv.onpaint = null; cv.remove(); }
    stage.append(holder); modeEl.textContent = 'Renderer: CSS 3D';
  };
  if (hasHIC) {
    try {
      cv = document.createElement('canvas'); cv.className = 'fly-canvas';
      cv.setAttribute('content', 'drawable'); cv.setAttribute('layoutsubtree', '');   // current and earlier spellings
      pages.forEach((p) => { p.setAttribute('drawable', ''); cv.append(p); });
      holder.remove(); stage.append(cv);
      ctx = cv.getContext('2d');
      mode = 'hic'; modeEl.textContent = 'Renderer: HTML-in-Canvas';
      cv.onpaint = () => drawCanvas();
    } catch (_) { toCss(); }
  }

  // ---- world -------------------------------------------------------------------------------
  let W = 0, H = 0, F = 800, R = 300, dpr = 1;
  const D = 1700;                                    // distance between pages along the corridor
  const pos = pages.map((_, i) => ({ a: i * 2.25 }));
  const layout = () => {
    W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    F = Math.max(560, Math.min(W, H * 1.6) * .75);
    R = Math.min(W * .26, 360);
    pos.forEach((p, i) => { p.x = i === 0 ? 0 : Math.cos(p.a) * R; p.y = i === 0 ? 0 : Math.sin(p.a) * R * .5; });
    starsCv.width = W; starsCv.height = H;
    if (cv) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  };
  new ResizeObserver(layout).observe(stage); layout();

  // scroll -> camera position, with a dwell at each page so it can be read and clicked
  const U0 = -.85, U1 = N - 1 + .3;                  // ends soon after the last page so no empty starfield is left
  const dwell = (u) => { const k = Math.floor(u), fr = u - k; return k + ss(.28, .72, fr); };
  const progress = () => { const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  const scrollToPage = (i) => {                      // keyboard focus on a page flies the camera to it
    const r = sec.getBoundingClientRect(), span = r.height - innerHeight;
    const p = (i - U0) / (U1 - U0);
    scrollTo({ top: scrollY + r.top + p * span, behavior: 'instant' });
  };
  pages.forEach((p, i) => p.addEventListener('focusin', () => { if (Math.abs(cam.u - i) > .05) scrollToPage(i); }));

  const cam = { u: U0, z: 0, x: 0, y: 0, v: 0, roll: 0 };
  const view = [];                                   // per-page screen transform for this frame
  const step = () => {
    const p = progress(), u = dwell(U0 + p * (U1 - U0));
    const z = u * D;
    cam.v += ((z - cam.z) - cam.v) * .25;            // smoothed speed (world units per frame)
    cam.z = z; cam.u = u;
    const k = clamp(Math.floor(u), 0, N - 1), k2 = clamp(k + 1, 0, N - 1), fr = clamp(u - Math.floor(u));
    const tx = pos[k].x + (pos[k2].x - pos[k].x) * fr, ty = pos[k].y + (pos[k2].y - pos[k].y) * fr;
    cam.roll += (((tx - cam.x) * -.004) - cam.roll) * .1;
    cam.x = tx; cam.y = ty;
    view.length = 0;
    pages.forEach((el, i) => {
      const dz = i * D - cam.z;
      const vis = dz > -.2 * D && dz < 5 * D;
      let a = 0, s = 1, sx = 0, sy = 0, blur = 0;
      if (vis) {
        s = F / (F + dz);
        a = (1 - ss(3 * D, 5 * D, dz)) * (1 - ss(0, .17 * D, -dz));
        sx = W / 2 + (pos[i].x - cam.x) * s; sy = H / 2 + (pos[i].y - cam.y) * s;
        blur = dz > 0 ? Math.min(7, dz / D * 2.4) : Math.min(10, -dz / D * 30);
      }
      view.push({ el, i, dz, vis: vis && a > .01, a, s, sx, sy, blur, roll: cam.roll + (pos[i].x - cam.x) * .00025 });
    });
    view.sort((m, n) => n.dz - m.dz);              // far to near
    const near = clamp(Math.round(u), 0, N - 1);
    readout.textContent = `Z ${String(Math.max(0, Math.round(cam.z))).padStart(5, '0')}  ·  PAGE ${String(near + 1).padStart(2, '0')}/${String(N).padStart(2, '0')}  ·  V ${Math.abs(cam.v).toFixed(0).padStart(3, '0')}`;
    sec.style.setProperty('--intro', (1 - ss(.0, .06, p)).toFixed(3));
  };

  // ---- CSS renderer ------------------------------------------------------------------------------
  const drawCss = () => {
    view.forEach((v, order) => {
      const st = v.el.style;
      if (!v.vis) { st.visibility = 'hidden'; return; }
      st.visibility = 'visible';
      st.zIndex = String(order + 1);
      st.opacity = v.a.toFixed(3);
      st.filter = v.blur > .4 ? `blur(${v.blur.toFixed(1)}px)` : 'none';
      st.transform = `translate(-50%, -50%) translate3d(${(v.sx - W / 2).toFixed(1)}px, ${(v.sy - H / 2).toFixed(1)}px, 0) rotate(${v.roll.toFixed(4)}rad) scale(${v.s.toFixed(4)})`;
      v.el.classList.toggle('fly-active', Math.abs(v.dz) < .12 * D);
    });
  };

  // ---- HTML-in-Canvas renderer -------------------------------------------------------------------
  function drawCanvas() {
    if (mode !== 'hic') return;
    try {
      ctx.reset ? ctx.reset() : ctx.clearRect(0, 0, cv.width, cv.height);
      view.forEach((v) => {
        if (!v.vis) { if (cv.clearElementGeometry) cv.clearElementGeometry(v.el); return; }
        const w = v.el.offsetWidth, h = v.el.offsetHeight;
        ctx.save();
        ctx.globalAlpha = v.a;
        ctx.filter = v.blur > .4 ? `blur(${(v.blur * dpr).toFixed(1)}px)` : 'none';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.translate(v.sx, v.sy); ctx.rotate(v.roll); ctx.scale(v.s, v.s);
        // glow behind the page, then the page itself
        ctx.shadowColor = 'rgba(111, 217, 189, .28)'; ctx.shadowBlur = 60 * v.s * dpr;
        ctx.drawElementImage(v.el, -w / 2, -h / 2);
        ctx.restore();
      });
      fails = 0;
    } catch (_) {
      if (++fails > 20) toCss();                     // no snapshot yet is normal for a frame or two; give up after that
    }
  }

  // ---- warp stars ------------------------------------------------------------------------------------
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const stars = Array.from({ length: 420 }, () => ({ x: (rnd() - .5) * 5000, y: (rnd() - .5) * 3200, z: rnd() * 8000, b: rnd() }));
  const drawStars = () => {
    sctx.clearRect(0, 0, W, H);
    const speed = Math.min(1, Math.abs(cam.v) / 260);
    stars.forEach((s) => {
      let dz = ((s.z - cam.z) % 8000 + 8000) % 8000 + 40;
      const k = F / dz, x = W / 2 + (s.x - cam.x * .4) * k, y = H / 2 + (s.y - cam.y * .4) * k;
      if (x < -50 || x > W + 50 || y < -50 || y > H + 50) return;
      const k2 = F / (dz + 40 + speed * 900), x2 = W / 2 + (s.x - cam.x * .4) * k2, y2 = H / 2 + (s.y - cam.y * .4) * k2;
      const a = Math.min(1, (1 - dz / 8000) * 1.4) * (.35 + s.b * .65);
      sctx.strokeStyle = s.b > .85 ? `rgba(243,166,74,${a})` : s.b > .6 ? `rgba(168,228,255,${a})` : `rgba(238,246,255,${a})`;
      sctx.lineWidth = Math.max(.6, k * 1.6);
      sctx.beginPath(); sctx.moveTo(x2, y2); sctx.lineTo(x + .01, y); sctx.stroke();
    });
  };

  // ---- loop: runs only while the section is on screen ------------------------------------------------
  let running = false, raf = 0;
  const loop = () => {
    raf = 0;
    if (!running) return;
    step(); drawStars();
    if (mode === 'hic') cv.requestPaint(); else drawCss();
    raf = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => {
    running = e.isIntersecting;
    if (running && !raf) raf = requestAnimationFrame(loop);
  }, { rootMargin: '100px 0px' }).observe(sec);
})();
