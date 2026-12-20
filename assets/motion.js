// Motion system for the homepage: the animation principles and UX laws, each applied where it helps.
// Loaded after site.js; adds behaviour around the existing UI without changing its markup.
//
//   Exaggeration ........ CTAs overshoot on hover; the lightbox arrives slightly too big, then settles
//   Origin awareness .... the lightbox grows out of the thumbnail you clicked and returns to it
//   Staggering .......... grid items (clips, kit, stats, paintings, pages, links) enter one after another
//   Squash & stretch .... buttons squash on press; the scroll thumb stretches with scroll speed
//   Rubber banding ...... drag a painting past the edge and it resists, then springs back; same at the top of the page
//   Doherty threshold ... every press answers within a frame; images show a shimmer until they decode (< 400 ms feel)
//   Anticipation ........ arrows pull back before they move; guided-scroll buttons dip before the page sets off
//   Fitts's law ......... larger hit areas for the nav, lightbox arrows and scroll cue
//   Slow in / slow out .. shared easing tokens (motion.css)
//   Hick's law .......... one primary action per view; the lightbox shows only close / previous / next
//   Follow-through ...... captions trail their media; springs settle with a small overshoot
//   Arcs ................ the lightbox image travels on a curve, not a straight line
//   Von Restorff ........ the 3D studio button is the one element with a breathing halo
//   Timing .............. durations scale with distance travelled (bigger moves take longer, capped)
//   (Un)interruptible ... hovers and presses retarget from wherever they are; the lightbox zoom always finishes
//   Secondary action .... a soft light follows the pointer across cards
//   Staggered frames .... hand-drawn underlines "boil" on twos (12 fps, three drawings) like line art
//   Drawing ............. those underlines draw themselves on when the heading arrives
//   Staging ............. the page dims and recedes while a painting is open
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const EASE_OUT = 'cubic-bezier(.16, 1, .3, 1)', SPRING = 'cubic-bezier(.34, 1.56, .64, 1)';
  // Timing: duration grows with distance (px), within limits
  const dur = (dist, min = 260, max = 620) => clamp(min + dist * 0.28, min, max);
  document.documentElement.classList.add('motion');

  // ---- Doherty threshold: shimmer placeholders until images decode --------------------------------------------------
  $$('[data-gallery] img, .yt img, .fly-page img, .tablet-poster').forEach((img) => {
    if (img.complete && img.naturalWidth) return;
    const host = img.closest('button, .yt, .fp-body, .tablet-3d') || img.parentElement;
    host.classList.add('skel');
    const done = () => host.classList.remove('skel');
    img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true });
  });
  // a clip that takes longer than 400 ms to start shows a loading ring instead of a frozen frame
  $$('[data-clips] video').forEach((v) => {
    let t = 0;
    v.addEventListener('play', () => { clearTimeout(t); t = setTimeout(() => { if (v.readyState < 3) v.parentElement.classList.add('buffering'); }, 400); });
    ['playing', 'canplay', 'pause'].forEach((ev) => v.addEventListener(ev, () => { clearTimeout(t); v.parentElement.classList.remove('buffering'); }));
  });

  if (reduced) return;    // everything below is motion

  // ---- Staggering + follow-through: children enter one after another and overshoot slightly -------------------------------
  const groups = ['[data-clips]', '.kit', '.stats', '.grid', '.contact', '.fly:not(.fly-live) .fly-pages'];
  const sio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('stg-in'); sio.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  groups.forEach((sel) => $$(sel).forEach((g) => {
    const kids = [...g.children].filter((k) => !k.matches('h2, h3, .space'));
    if (kids.length < 2) return;
    g.classList.add('stg');
    kids.forEach((k, i) => k.style.setProperty('--i', String(Math.min(i, 12))));
    sio.observe(g);
  }));

  // ---- Anticipation: arrows pull back before they shoot forward ---------------------------------------------------------------
  $$('.fp-go, .yt .btn, .game-more a').forEach((a) => {
    const n = [...a.childNodes].reverse().find((c) => c.nodeType === 3 && /\u2192\s*$/.test(c.textContent));
    if (n) { n.textContent = n.textContent.replace(/\s*\u2192\s*$/, ' '); const s = document.createElement('span'); s.className = 'arw'; s.textContent = '\u2192'; s.setAttribute('aria-hidden', 'true'); a.append(s); }
    else if (!a.querySelector('.arw')) { const s = document.createElement('span'); s.className = 'arw'; s.textContent = '\u2192'; s.setAttribute('aria-hidden', 'true'); a.append(' ', s); }
  });
  // guided-scroll buttons dip (wind-up) on press; site.js starts the glide on click, right after
  $$('[data-glide]').forEach((b) => b.addEventListener('pointerdown', () => { b.classList.remove('windup'); void b.offsetWidth; b.classList.add('windup'); }));

  // ---- Squash & stretch: the scroll thumb stretches with speed and squashes back when it stops ------------------------------------
  const thumb = $('.glass-thumb');
  if (thumb) {
    let lastY = scrollY, lastT = performance.now(), v = 0, raf = 0;
    const tick = () => {
      v *= 0.86;
      const s = clamp(Math.abs(v) / 4, 0, 0.45);
      thumb.style.scale = `${(1 - s * 0.35).toFixed(3)} ${(1 + s).toFixed(3)}`;
      raf = Math.abs(v) > 0.02 ? requestAnimationFrame(tick) : (thumb.style.scale = '', 0);
    };
    addEventListener('scroll', () => {
      const now = performance.now(); v = (scrollY - lastY) / Math.max(1, now - lastT); lastY = scrollY; lastT = now;
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
  }

  // ---- Rubber banding at the top of the page: pulling up past the start stretches the hero, then it springs back -------------------
  const hero = $('[data-hero]');
  if (hero && fine) {
    let pull = 0, relax = 0;
    addEventListener('wheel', (e) => {
      if (scrollY > 0 || e.deltaY >= 0) return;
      pull = Math.min(140, pull - e.deltaY * 0.25);
      const shown = 60 * (1 - Math.exp(-pull / 60));                 // resistance: the further you pull, the less it gives
      hero.style.transition = 'none'; hero.style.transform = `translateY(${shown.toFixed(1)}px)`;
      clearTimeout(relax);
      relax = setTimeout(() => { pull = 0; hero.style.transition = `transform 520ms ${SPRING}`; hero.style.transform = ''; }, 120);
    }, { passive: true });
  }

  // ---- Secondary action: a soft light follows the pointer over cards ----------------------------------------------------------------------
  if (fine) $$('.clip, .kit > div, .fly-page').forEach((c) => {
    c.classList.add('spot');
    c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); });
  });

  // ---- Drawing + staggered frames: hand-drawn underlines that draw on, then boil on twos --------------------------------------------------
  const NS = 'http://www.w3.org/2000/svg';
  const scribble = (seed) => {           // one wobbly brush stroke, 0..300 wide
    let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    let d = `M 4 ${(10 + r() * 3).toFixed(1)}`;
    for (let x = 30; x <= 296; x += 26) d += ` Q ${(x - 13).toFixed(1)} ${(6 + r() * 8).toFixed(1)} ${x.toFixed(1)} ${(9 + r() * 4).toFixed(1)}`;
    return d;
  };
  const lines = $$('.h-xl').map((h, i) => {
    if (h.closest('.cine, .xv')) return null;
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 300 20'); svg.setAttribute('class', 'scrawl'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('preserveAspectRatio', 'none');
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', scribble(i * 97 + 11)); p.setAttribute('pathLength', '1'); svg.append(p); h.append(svg);
    return { h, p, frames: [0, 1, 2].map((k) => scribble(i * 97 + 11 + k * 7)), on: false, drawn: false };
  }).filter(Boolean);
  const lio = new IntersectionObserver((es) => es.forEach((e) => {
    const L = lines.find((l) => l.h === e.target); if (!L) return;
    L.on = e.isIntersecting;
    if (L.on && !L.drawn) { L.drawn = true; L.h.classList.add('scrawl-in'); }
  }), { threshold: 0.6 });
  lines.forEach((l) => lio.observe(l.h));
  let frame = 0;
  setInterval(() => {                    // 12 fps = "on twos" at 24 fps: three drawings cycled, like a boiling line
    frame = (frame + 1) % 3;
    lines.forEach((l) => { if (l.on && l.drawn) l.p.setAttribute('d', l.frames[frame]); });
  }, 1000 / 12);

  // ---- Lightbox: origin awareness, arcs, exaggeration, staging, rubber banding, uninterruptible zoom ----------------------------------------
  const lb = $('[data-lightbox]');
  if (!lb) return;
  const lbImg = $('figure img', lb), lbFig = $('figure', lb);
  const pieces = $$('[data-gallery] button');
  let origin = null, busy = false, current = -1;
  pieces.forEach((b, i) => b.addEventListener('click', () => { origin = $('img', b).getBoundingClientRect(); current = i; }, true));
  // the zoom can't be cut off half-way (it is short); clicks on the arrows wait for it
  lb.addEventListener('click', (e) => { if (busy && e.target.closest('[data-lb-prev], [data-lb-next]')) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

  const flight = (from, to, back) => {
    const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const s = from.width / Math.max(1, to.width), dist = Math.hypot(dx, dy);
    // arc: the midpoint is pushed sideways from the straight line, like a thrown object
    const mx = dx * 0.45 + dy * 0.12, my = dy * 0.55 - Math.min(80, dist * 0.12);
    const frames = [
      { transform: `translate(${dx}px, ${dy}px) scale(${s})`, borderRadius: '14px' },
      { transform: `translate(${mx}px, ${my}px) scale(${(s + 1) / 2 * 1.02})`, offset: 0.5 },
      { transform: 'translate(0, 0) scale(1.025)', offset: back ? 0.92 : 0.82 },        // exaggeration: a touch too big…
      { transform: 'translate(0, 0) scale(1)', borderRadius: '10px' },                    // …then it settles (follow-through)
    ];
    return back ? frames.slice().reverse().filter((f, i) => i !== 1) : frames;
  };
  const opened = async () => {
    document.documentElement.classList.add('staged');
    if (!origin) return;
    busy = true;
    try { await lbImg.decode(); } catch (_) { /* fine, use whatever is there */ }
    const to = lbImg.getBoundingClientRect();
    const a = lbImg.animate(flight(origin, to, false), { duration: dur(Math.hypot(origin.left - to.left, origin.top - to.top), 380, 640), easing: EASE_OUT });
    lbFig.querySelector('figcaption').animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 200, easing: EASE_OUT, fill: 'backwards' });
    a.onfinish = a.oncancel = () => { busy = false; };
  };
  const closed = () => {
    document.documentElement.classList.remove('staged');
    const b = pieces[current]; if (!b) return;
    const to = $('img', b).getBoundingClientRect(), from = lbImg.getBoundingClientRect();
    if (!to.width || to.bottom < 0 || to.top > innerHeight) return;                   // thumbnail off screen: just fade
    lbImg.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${to.left + to.width / 2 - (from.left + from.width / 2)}px, ${to.top + to.height / 2 - (from.top + from.height / 2)}px) scale(${to.width / Math.max(1, from.width)})`, opacity: 0.6 }],
      { duration: 320, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' }).onfinish = (ev) => ev.target.cancel();
  };
  new MutationObserver(() => { const show = lb.classList.contains('show'); if (show && !lb.dataset.m) { lb.dataset.m = '1'; opened(); } else if (!show && lb.dataset.m) { delete lb.dataset.m; closed(); } }).observe(lb, { attributes: true, attributeFilter: ['class'] });
  // keep "current" in step with the arrows so closing flies back to the right thumbnail
  $('[data-lb-prev]', lb).addEventListener('click', () => { current = (current - 1 + pieces.length) % pieces.length; slideIn(-1); });
  $('[data-lb-next]', lb).addEventListener('click', () => { current = (current + 1) % pieces.length; slideIn(1); });
  addEventListener('keydown', (e) => { if (lb.hidden) return; if (e.key === 'ArrowLeft') { current = (current - 1 + pieces.length) % pieces.length; slideIn(-1); } if (e.key === 'ArrowRight') { current = (current + 1) % pieces.length; slideIn(1); } });
  function slideIn(dir) { lbImg.animate([{ transform: `translateX(${dir * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: EASE_OUT }); }

  // rubber band: drag the painting sideways; it resists, and past a threshold it turns the page
  let drag = null;
  lbImg.addEventListener('pointerdown', (e) => { if (busy) return; drag = { x: e.clientX, dx: 0 }; lbImg.setPointerCapture(e.pointerId); lbImg.style.transition = 'none'; });
  lbImg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.dx = e.clientX - drag.x;
    const shown = Math.sign(drag.dx) * 140 * (1 - Math.exp(-Math.abs(drag.dx) / 140));
    lbImg.style.transform = `translateX(${shown.toFixed(1)}px) rotate(${(shown / 60).toFixed(2)}deg)`;
  });
  const release = () => {
    if (!drag) return;
    const dx = drag.dx; drag = null;
    lbImg.style.transition = `transform 480ms ${SPRING}`; lbImg.style.transform = '';
    if (Math.abs(dx) > 90) $(dx < 0 ? '[data-lb-next]' : '[data-lb-prev]', lb).click();
  };
  lbImg.addEventListener('pointerup', release); lbImg.addEventListener('pointercancel', release);
})();
