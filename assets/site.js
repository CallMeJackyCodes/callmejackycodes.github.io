// Jerry's Portfolio - homepage motion. Plain JavaScript, no libraries, no innerHTML.
// Everything is driven from one requestAnimationFrame loop that reads the scroll position.
(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.add('js');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const set = (el, k, v) => el.style.setProperty(k, v);   // CSSOM: allowed by the CSP

  // ---- reveal on scroll -----------------------------------------------------------
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  // ---- counters --------------------------------------------------------------------
  const fmt = new Intl.NumberFormat('en-US');
  const cio = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, suf = el.dataset.suffix || '';
    if (reduced) return;
    const t0 = performance.now(), dur = 1600;
    const step = (t) => { const p = clamp((t - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - p, 3))); el.textContent = fmt.format(v) + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: .6 });
  $$('[data-count]').forEach((el) => cio.observe(el));

  // ---- animation previews: short muted loops that play only while on screen ----------
  const vio = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting && !reduced) { v.play().catch(() => {}); } else { v.pause(); }
  }), { threshold: .35 });
  $$('[data-clips] video').forEach((v) => {
    vio.observe(v);
    if (reduced) { v.controls = true; }   // no autoplay: let visitors start them
  });

  // ---- roadmap: click to expand ----------------------------------------------------
  const stops = $$('.rm-stop'), nowIdx = stops.findIndex((s) => s.dataset.state === 'now');
  stops.forEach((s) => $('.rm-head', s).addEventListener('click', () => {
    const open = !s.classList.contains('open');
    s.classList.toggle('open', open);
    $('.rm-head', s).setAttribute('aria-expanded', String(open));
  }));
  const now = $('.rm-stop[data-state="now"]');
  if (now) { now.classList.add('open'); $('.rm-head', now).setAttribute('aria-expanded', 'true'); }

  // ---- lightbox --------------------------------------------------------------------
  const lb = $('[data-lightbox]'), lbImg = $('img', lb), lbCap = $('figcaption', lb);
  const pieces = $$('[data-gallery] button');
  let cur = -1, lastFocus = null;
  function show(i) {
    cur = (i + pieces.length) % pieces.length;
    const b = pieces[cur], img = $('img', b);
    lbImg.src = b.dataset.full; lbImg.alt = img.alt; lbCap.textContent = img.alt;
  }
  function openLb(i) {
    lastFocus = document.activeElement; show(i); lb.hidden = false;
    void lb.offsetWidth;                 // commit the hidden state so the fade-in runs
    lb.classList.add('show'); $('[data-lb-close]', lb).focus();
    document.body.style.overflow = 'hidden';
  }
  function closeLb() {
    lb.classList.remove('show'); document.body.style.overflow = '';
    setTimeout(() => { lb.hidden = true; }, reduced ? 0 : 350); if (lastFocus) lastFocus.focus();
  }
  pieces.forEach((b, i) => b.addEventListener('click', () => openLb(i)));
  $('[data-lb-close]', lb).addEventListener('click', closeLb);
  $('[data-lb-prev]', lb).addEventListener('click', () => show(cur - 1));
  $('[data-lb-next]', lb).addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });

  // ---- 3D studio tablet: load the mini model (and three.js) only when the card is close --------
  const s3 = $('[data-studio3d]');
  if (s3 && 'IntersectionObserver' in window) {
    const lio = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      lio.disconnect();
      import('./studio3d.js').then((m) => m.mount(s3, { reduced })).catch(() => {});   // poster stays if it fails
    }, { rootMargin: '700px 0px' });
    lio.observe(s3);
  }

  // ---- 3D room card tilts toward the pointer ---------------------------------------
  const card = $('[data-tilt]');
  if (card && !reduced && matchMedia('(hover: hover)').matches) {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      set(card, '--rx', (((e.clientX - r.left) / r.width - .5) * 10).toFixed(2));
      set(card, '--ry', ((.5 - (e.clientY - r.top) / r.height) * 8).toFixed(2));
    });
    card.addEventListener('pointerleave', () => { set(card, '--rx', 0); set(card, '--ry', 0); });
  }

  // ---- Animation section: starfield behind the frosted glass ----------------------
  const animSec = $('#animation');
  if (animSec) {
    const space = document.createElement('div'); space.className = 'space'; space.setAttribute('aria-hidden', 'true');
    const field = document.createElement('canvas'), glow = document.createElement('canvas');
    field.className = 'space-field'; glow.className = 'space-glow';
    space.append(field, glow); animSec.prepend(space);
    let seed = 7;                                           // fixed seed: the same sky every visit
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const paint = () => {
      const w = space.clientWidth, h = space.clientHeight, dpr = 1;   // stars stay crisp enough at 1x and memory stays low
      if (!w || !h) return;
      seed = 7;
      [field, glow].forEach((c) => { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); });
      const f = field.getContext('2d'), g = glow.getContext('2d');
      f.scale(dpr, dpr); g.scale(dpr, dpr);
      // nebula clouds in navy, ice and a touch of violet
      [[.18, .3, .5, 'rgba(56,132,220,.06)'], [.82, .55, .45, 'rgba(168,228,255,.04)'], [.4, .88, .55, 'rgba(29,79,143,.08)'], [.7, .2, .3, 'rgba(120,110,220,.035)']]
        .forEach(([x, y, r, col]) => {
          const R = r * Math.max(w, h * .6), gr = f.createRadialGradient(x * w, y * h, 0, x * w, y * h, R);
          gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
          f.fillStyle = gr; f.fillRect(0, 0, w, h);
        });
      // a faint band of dust across the section
      f.save(); f.translate(w / 2, h / 2); f.rotate(-.35);
      const band = f.createLinearGradient(0, -h * .18, 0, h * .18);
      band.addColorStop(0, 'rgba(0,0,0,0)'); band.addColorStop(.5, 'rgba(190,220,255,.03)'); band.addColorStop(1, 'rgba(0,0,0,0)');
      f.fillStyle = band; f.fillRect(-w, -h * .18, w * 2, h * .36); f.restore();
      // dim stars
      const n = Math.round(w * h / 1100);
      for (let i = 0; i < n; i++) {
        const x = rnd() * w, y = rnd() * h, r = rnd() * 1.1 + .35, a = rnd() * .6 + .3;
        f.fillStyle = rnd() < .2 ? `rgba(168,228,255,${a})` : `rgba(235,242,255,${a})`;
        f.beginPath(); f.arc(x, y, r, 0, 7); f.fill();
      }
      // bright stars with soft halos (these twinkle via CSS)
      const m = Math.round(w * h / 13000);
      for (let i = 0; i < m; i++) {
        const x = rnd() * w, y = rnd() * h, r = rnd() * 1.2 + .9, cool = rnd() < .45;
        const halo = g.createRadialGradient(x, y, 0, x, y, r * 7);
        halo.addColorStop(0, cool ? 'rgba(168,228,255,.55)' : 'rgba(255,240,220,.5)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = halo; g.beginPath(); g.arc(x, y, r * 7, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        if (rnd() < .3) {                                  // a few with a thin cross flare
          g.strokeStyle = 'rgba(220,240,255,.35)'; g.lineWidth = .6; g.beginPath();
          g.moveTo(x - r * 9, y); g.lineTo(x + r * 9, y); g.moveTo(x, y - r * 9); g.lineTo(x, y + r * 9); g.stroke();
        }
      }
    };
    let lastW = 0, lastH = 0;
    new ResizeObserver(() => {
      if (Math.abs(space.clientWidth - lastW) < 40 && Math.abs(space.clientHeight - lastH) < 120) return;   // skip tiny changes
      lastW = space.clientWidth; lastH = space.clientHeight; paint();
    }).observe(space);
  }

  // ---- frosted glass scroll slider (replaces the browser's page scrollbar on mouse devices) ----
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const bar = document.createElement('div'), thumb = document.createElement('div');
    bar.className = 'glass-scroll'; thumb.className = 'glass-thumb';
    bar.setAttribute('aria-hidden', 'true');        // keyboard and wheel scrolling stay native
    bar.append(thumb); document.body.append(bar);
    let hideT = 0, dragging = null;
    const metrics = () => {
      const docH = document.documentElement.scrollHeight, vh = innerHeight, track = bar.clientHeight;
      const h = Math.max(44, track * vh / docH);
      return { docH, vh, track, h, max: Math.max(1, docH - vh) };
    };
    const draw = () => {
      const m = metrics();
      bar.hidden = m.docH <= m.vh + 2;
      set(thumb, '--gh', m.h.toFixed(1) + 'px');
      set(thumb, '--gy', ((scrollY / m.max) * (m.track - m.h)).toFixed(1) + 'px');
    };
    const flash = () => { bar.classList.add('show'); clearTimeout(hideT); hideT = setTimeout(() => bar.classList.remove('show'), 1300); };
    addEventListener('scroll', () => { requestAnimationFrame(draw); flash(); }, { passive: true });
    addEventListener('resize', draw);
    new ResizeObserver(draw).observe(document.body);
    addEventListener('mousemove', (e) => { if (e.clientX > innerWidth - 36) flash(); }, { passive: true });
    thumb.addEventListener('pointerdown', (e) => {
      e.preventDefault(); thumb.setPointerCapture(e.pointerId);
      dragging = { y: e.clientY, s: scrollY }; bar.classList.add('drag');
      document.documentElement.style.scrollBehavior = 'auto';
    });
    thumb.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const m = metrics();
      scrollTo(0, dragging.s + (e.clientY - dragging.y) * m.max / Math.max(1, m.track - m.h));
    });
    const endDrag = () => { if (!dragging) return; dragging = null; bar.classList.remove('drag'); document.documentElement.style.scrollBehavior = ''; flash(); };
    thumb.addEventListener('pointerup', endDrag); thumb.addEventListener('pointercancel', endDrag);
    draw(); flash();
  }

  // ---- hero buttons: guided scrolling ------------------------------------------------
  // "About me" eases down to the About section. "Portfolio" eases to the Animation & Art
  // transition, then keeps scrolling slowly through it so the painting zooms out and the
  // title lands on its own. Any wheel, touch or key press hands control straight back.
  const pageY = (el) => el.getBoundingClientRect().top + scrollY;
  const easeIO = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let glideRun = 0;
  const glide = (legs, hash) => {
    const run = ++glideRun, root = document.documentElement;
    const stop = () => { if (glideRun === run) glideRun++; };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((ev) => addEventListener(ev, stop, { once: true, passive: true }));
    root.style.scrollBehavior = 'auto';                    // CSS smooth scrolling would fight the animation
    const finish = () => { root.style.scrollBehavior = ''; if (hash) history.replaceState(null, '', hash); };
    const leg = (i) => {
      if (i >= legs.length || glideRun !== run) return finish();
      const [to, ms] = legs[i](), from = scrollY, t0 = performance.now();
      const step = (now) => {
        if (glideRun !== run) return finish();
        const t = Math.min(1, (now - t0) / ms);
        scrollTo(0, from + (to - from) * easeIO(t));
        if (t < 1) requestAnimationFrame(step); else leg(i + 1);
      };
      requestAnimationFrame(step);
    };
    leg(0);
  };
  $$('[data-glide]').forEach((a) => a.addEventListener('click', (e) => {
    const target = $('#' + a.dataset.glide);
    if (!target) return;
    e.preventDefault();
    const isShow = target.hasAttribute('data-cine');
    const endY = () => pageY(target) + (target.offsetHeight - innerHeight) * .995;    // transition finished, title showing
    if (reduced) { scrollTo(0, isShow ? endY() : pageY(target)); history.replaceState(null, '', '#' + target.id); return; }
    const toTop = () => [pageY(target), Math.min(1600, 700 + Math.abs(pageY(target) - scrollY) * .15)];
    glide(isShow ? [toTop, () => [endY(), 6000]] : [toTop], '#' + target.id);
  }));

  if (reduced) {         // no scroll-linked motion: show the roadmap's finished state
    stops.forEach((s) => s.classList.toggle('passed', s.dataset.state !== 'next'));
    return;
  }

  // ---- scroll-linked effects -------------------------------------------------------
  const nav = $('#nav'), hero = $('[data-hero]'), heroArt = $('.hero-art'), drift = $$('[data-drift]');
  const scrub = $('[data-scrub]'), words = scrub ? $$('.statement-text span', scrub) : [];
  const roadmap = $('[data-roadmap] .rm-track');
  const topics = $$('[data-topics] li');
  const hs = $('[data-hscroll]'), track = hs && $('.hscroll-track', hs);
  const navLinks = $$('.nav-links a').map((a) => [a, $(a.getAttribute('href'))]);
  const cine = $('[data-cine]'), cineSteps = cine ? $$('.cine-steps li', cine) : [];
  if (cine) $$('img', cine).forEach((img) => { img.loading = 'eager'; });   // ready before the scroll reaches it

  // glitch layer: black veil, scanlines and colour-shifted slices that jump around while active
  const research = $('#research');
  let glitch = null, glitchBars = [], gState = { veil: 0, gi: 0 }, gLoop = 0;
  if (cine) {
    glitch = document.createElement('div'); glitch.className = 'glitch'; glitch.setAttribute('aria-hidden', 'true');
    const veilEl = document.createElement('div'); veilEl.className = 'gl-veil';
    const scan = document.createElement('div'); scan.className = 'gl-scan';
    for (let i = 0; i < 7; i++) { const b = document.createElement('div'); b.className = 'gl-bar'; glitchBars.push(b); }
    glitch.append(veilEl, ...glitchBars, scan); document.body.append(glitch);
  }
  const tintCols = ['rgba(0,230,255,.10)', 'rgba(255,30,110,.10)', 'rgba(0,0,0,.35)', 'rgba(168,228,255,.08)', 'rgba(0,0,0,.6)'];
  const shuffleGlitch = () => {                       // new random tear pattern; runs ~every 70ms while glitching
    const gi = gState.gi;
    glitchBars.forEach((b) => {
      const show = Math.random() < gi * .9;
      set(b, '--bo', show ? (.5 + Math.random() * .5).toFixed(2) : '0');
      if (!show) return;
      set(b, '--by', (Math.random() * 96).toFixed(1) + 'vh');
      set(b, '--bh', (.6 + Math.random() * Math.random() * 14).toFixed(1) + 'vh');
      set(b, '--bx', ((Math.random() - .5) * 120 * gi).toFixed(0) + 'px');
      set(b, '--bhue', (Math.random() * 300 - 150).toFixed(0) + 'deg');
      set(b, '--bc', tintCols[(Math.random() * tintCols.length) | 0]);
    });
    if (research) {
      const jolt = Math.random() < .35;
      set(research, '--gx', (jolt ? (Math.random() - .5) * 26 * gi : 0).toFixed(1) + 'px');
      set(research, '--gs', (jolt ? (Math.random() - .5) * 4 * gi : 0).toFixed(2) + 'deg');
    }
  };
  // the switch: ~0.7 s. Glitch builds and a black flash peaks at 40%; the swap happens under the black, then it clears.
  let artWanted = null, artShown = false, switchRun = 0;
  const playSwitch = () => {
    const run = ++switchRun, t0 = performance.now(), D = 700;
    const easeS = (x) => x * x * (3 - 2 * x);
    const tick = (now) => {
      if (run !== switchRun) return;
      const k = Math.min(1, (now - t0) / D);
      const veil = k < .4 ? easeS(k / .4) : 1 - easeS((k - .4) / .6);
      if (k >= .4 && artShown !== artWanted) { artShown = artWanted; onScroll(); }   // swap under full black
      glitchSet(veil * .96, Math.sin(Math.PI * k) * .85);
      if (k < 1) requestAnimationFrame(tick); else glitchSet(0, 0);
    };
    requestAnimationFrame(tick);
  };
  const glitchSet = (veil, gi) => {
    gState = { veil, gi };
    set(glitch, '--veil', veil.toFixed(3)); set(glitch, '--gi', gi.toFixed(3));
    if (research) set(research, '--gi', gi.toFixed(3));
    const active = veil > .001 || gi > .01;
    glitch.classList.toggle('on', active);
    if (research) research.classList.toggle('glitching', gi > .02);
    if (gi > .01 && !gLoop) {
      let last = 0;
      const loop = (now) => {
        if (gState.gi <= .01) { gLoop = 0; glitchBars.forEach((b) => set(b, '--bo', '0')); return; }
        if (now - last > 70) { last = now; shuffleGlitch(); }
        gLoop = requestAnimationFrame(loop);
      };
      gLoop = requestAnimationFrame(loop);
    }
  };
  let hsMax = 0, wide = true;

  // ---- paragraphs: words slide up and light in as the paragraph scrolls into view ----
  // Splits each text node into word <span>s with DOM calls (no innerHTML); inline tags like <em> are kept.
  const PARAS = '.about-copy p, .kit p, .roadmap-lede, .rm-body p, .anim-lede, .research-note:not([data-flow-text]), .art-head p, .contact > p';
  const wordParas = $$(PARAS).map((p) => {
    p.classList.remove('reveal');
    const words = [];
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 1) { walk(n); return; }
        if (n.nodeType !== 3 || !n.textContent.trim()) return;
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const w = document.createElement('span'); w.className = 'wd'; w.textContent = part;
          frag.append(w); words.push(w);
        });
        n.replaceWith(frag);
      });
    };
    walk(p);
    p.classList.add('words');
    return { p, words, n: -1 };
  });

  function layout() {
    wide = innerWidth > 900;
    if (hs && track) {
      hsMax = Math.max(0, track.scrollWidth - innerWidth);
      hs.style.height = wide ? (hsMax + innerHeight) + 'px' : '';
    }
  }
  addEventListener('resize', layout);
  addEventListener('load', layout);
  $$('img', track || document).forEach((img) => img.addEventListener('load', layout, { once: true }));
  layout();

  let ticking = false;
  function frame() {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    nav.classList.toggle('solid', y > 40);

    // hero: painting sinks and zooms, title layers drift apart, copy fades
    const hp = clamp(y / (hero.offsetHeight || vh));
    set(hero, '--hp', hp.toFixed(4));
    set(heroArt, '--y', (y * .35).toFixed(1));
    drift.forEach((el) => set(el, '--d', (y * +el.dataset.drift).toFixed(1)));

    // statement: words light up one by one while it is pinned
    if (scrub) {
      const r = scrub.getBoundingClientRect();
      const p = clamp((-r.top + vh * .15) / (r.height - vh * .9));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    }

    // paragraphs: reveal words from the first to the last as the paragraph rises up the screen
    wordParas.forEach((wp) => {
      const r = wp.p.getBoundingClientRect();
      if (r.top > vh * 1.5) return;        // far below: leave as is (paragraphs above resolve to fully lit)
      const p = clamp((vh * .95 - r.top) / (vh * .45 + r.height * .5));
      const n = Math.ceil(p * wp.words.length);
      if (n === wp.n) return;
      wp.n = n;
      wp.words.forEach((w, i) => w.classList.toggle('on', i < n));
    });

    // glitch to black between Research and the art transition
    // A quick timed glitch (not a long scroll) swaps the whole screen between Research and the painting.
    // Once the art section's top passes the middle of the screen the switch fires; the painting's frame
    // pins early (fixed in the exact spot where it would pin anyway), so the screen shows one or the other.
    if (cine && glitch) {
      const r = cine.getBoundingClientRect();
      const want = r.top < vh * .5;
      if (artWanted === null) { artWanted = artShown = want; }          // first frame: no animation
      else if (want !== artWanted) { artWanted = want; playSwitch(); }
      cine.classList.toggle('early', artShown && r.top > 0);
      cine.classList.toggle('hold', !artShown && r.top > 0);           // not switched yet: keep the painting out of view
    }

    // cinematic transition: sketch -> colour wipe -> final wipe -> grow to full screen -> title
    if (cine) {
      const r = cine.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        const p = clamp(-r.top / Math.max(1, r.height - vh));
        const seg = (a, b) => clamp((p - a) / (b - a));
        const ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
        const z1 = ease(seg(.04, .8)), Z0 = innerWidth < 760 ? 2.0 : 3.4;   // zoom: detail -> whole painting
        const c = ease(seg(.1, .34)), f = ease(seg(.4, .64)), t = ease(seg(.9, .99));   // the title lands late, after the painting has fully opened up
        const w = c < 1 ? c : f, wo = (c > 0 && c < 1) || (f > 0 && f < 1) ? 1 : 0;
        set(cine, '--z', (Z0 - (Z0 - 1) * z1).toFixed(4)); set(cine, '--z1', z1.toFixed(4));
        set(cine, '--c', c.toFixed(4)); set(cine, '--f', f.toFixed(4)); set(cine, '--t', t.toFixed(4));
        set(cine, '--w', w.toFixed(4)); set(cine, '--wo', wo);
        const stage = f >= .5 ? 2 : c >= .5 ? 1 : 0;
        cineSteps.forEach((li, i) => li.classList.toggle('on', i === stage));
      }
    }

    // roadmap: progress line fills as you scroll past each stop
    if (roadmap) {
      const r = roadmap.getBoundingClientRect();
      const p = clamp((vh * .6 - r.top) / r.height);
      set(roadmap, '--rm', p.toFixed(4));
      if (nowIdx >= 0) {     // where the "now" circle's centre sits along the track (0..1): solid line before it, outline after
        const nr = $('.rm-step', stops[nowIdx]).getBoundingClientRect();
        set(roadmap, '--rn', clamp((nr.top + nr.height / 2 - r.top - 10) / (r.height - 20)).toFixed(4));
      }
      let cur = -1;
      stops.forEach((s, i) => { const on = s.getBoundingClientRect().top < vh * .6; s.classList.toggle('passed', on); if (on) cur = i; });
      // the stop the line has reached stays bright; each one before it gets fainter (2 back is dimmer than 1 back).
      // Fading stops at "now": once the B.S. is reached it stays the brightest, and future stops never dim it.
      if (nowIdx >= 0) cur = Math.min(cur, nowIdx);
      stops.forEach((s, i) => set(s, '--fade-p', i < cur ? Math.max(.18, 1 - (cur - i) * .32).toFixed(2) : '1'));
    }

    // research: the topic closest to the middle of the screen lights up
    let best = -1, bestD = vh * .3;
    topics.forEach((t, i) => { const r = t.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - vh / 2); if (d < bestD) { bestD = d; best = i; } });
    topics.forEach((t, i) => t.classList.toggle('lit', i === best));

    // art: vertical scroll drives the horizontal strip
    if (hs && wide) {
      const r = hs.getBoundingClientRect();
      set(track, '--hx', (clamp(-r.top / Math.max(1, hsMax)) * hsMax).toFixed(1));
    }

    // nav: highlight the section on screen
    navLinks.forEach(([a, sec]) => { if (!sec) return; const r = sec.getBoundingClientRect(); a.classList.toggle('on', r.top < vh * .4 && r.bottom > vh * .4); });
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  frame();
})();
