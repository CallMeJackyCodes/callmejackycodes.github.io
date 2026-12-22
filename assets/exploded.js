// Breakdown: one long shot from ELE IMPACT plays in a single frame. Scroll and it separates into a perfect
// 3x3 grid, every tile keeps spinning the same way (front -> nine subscenes -> front), the grid closes, the shot
// resumes exactly where it paused, plays a few seconds more and then cuts to the "Coming soon" title card.
// Two <video>s feed every tile: the master reel (front faces) and a 3x3 mosaic of subscenes (back faces), so the
// browser decodes only two streams however many tiles there are. Plain JS, no innerHTML.
(() => {
  'use strict';

  // ---- timing (all section progress 0..1 unless it says seconds) ----
  const SPLIT_START = 0.06;          // master pauses here; seams crack and tiles start to separate
  const SPLIT_END = 0.2;             // tiles sit in a clean grid with even gaps
  const FLIP_IN = [0.2, 0.34];       // each tile turns 0 -> 180 deg (back face: its subscene)
  const FLIP_OUT = [0.48, 0.6];      // and keeps turning 180 -> 360 deg (front again), same direction
  const STAGGER = 0.012;             // per diagonal step (row + column): a wave from top-left to bottom-right
  const SPIN_END = FLIP_OUT[1] + STAGGER * 4;
  const REASSEMBLE_START = 0.66;     // gaps close
  const REASSEMBLE_END = 0.76;       // whole again: the master resumes from the paused time
  const PLAY_AFTER_SECONDS = 3;      // playback after reassembly before the cut to the title
  const FORCE_CUT_AT = 0.95;         // scrolled this far: show the title even if the 3 s haven't run
  const GAP = 0.022;                 // gap between tiles, as a fraction of the frame width
  const CUT_FLASH_MS = 70;           // ~2 frames of flash on the cut
  const constants = { SPLIT_START, SPLIT_END, FLIP_IN, FLIP_OUT, STAGGER, SPIN_END, REASSEMBLE_START, REASSEMBLE_END, PLAY_AFTER_SECONDS, FORCE_CUT_AT, GAP, CUT_FLASH_MS };

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  // how far apart the tiles are (0 = one frame, 1 = full grid gaps)
  const spread = (p) => ss(SPLIT_START, SPLIT_END, p) * (1 - ss(REASSEMBLE_START, REASSEMBLE_END, p));
  // one tile's spin: monotonic in p, 0 -> 180 -> 360, never backwards while scrolling forward
  const spinAt = (p, rank) => {
    const d = rank * STAGGER;
    return 180 * ss(FLIP_IN[0] + d, FLIP_IN[1] + d, p) + 180 * ss(FLIP_OUT[0] + d, FLIP_OUT[1] + d, p);
  };
  // pure layout of tile i (row-major) at progress p, for a frame w px wide: flat, aligned, no tilt or depth
  const tileState = (p, i, w = 1000) => {
    const r = (i / 3) | 0, c = i % 3, e = spread(p), g = w * GAP * e;
    return { x: (c - 1) * g, y: (r - 1) * g, z: 0, rotateX: 0, rotateZ: 0, rotateY: spinAt(p, r + c), e };
  };
  const phaseAt = (p) => (p < SPLIT_START ? 'ASSEMBLED' : p < SPLIT_END ? 'SPLITTING' : p < REASSEMBLE_START ? 'GRID · 9 SUBSCENES' : p < REASSEMBLE_END ? 'REASSEMBLING' : 'PLAYING');

  // master playback: pause when the split starts, resume from the same time once whole, cut after N seconds.
  // video: anything with currentTime / duration / paused / play() / pause()
  const createController = (video, on = {}) => {
    let held = false, holdAt = null, played = 0, lastT = null, cut = false;
    const hold = () => { if (held) return; held = true; holdAt = video.currentTime; video.pause(); on.hold && on.hold(holdAt); };
    const release = () => {
      if (!held) return; held = false;
      if (holdAt != null && Math.abs(video.currentTime - holdAt) > 1e-3) video.currentTime = holdAt;   // never jump in the story
      const pr = video.play(); if (pr && pr.catch) pr.catch(() => {});
      on.resume && on.resume(holdAt, video.currentTime);
    };
    const update = (p, visible = true) => {
      const split = p >= SPLIT_START && p < REASSEMBLE_END;
      if (split) { hold(); played = 0; lastT = null; if (cut) { cut = false; on.uncut && on.uncut(); } }
      else if (p < SPLIT_START) { played = 0; lastT = null; if (cut) { cut = false; on.uncut && on.uncut(); } }
      if (!split && visible) { if (held) release(); else if (video.paused && !cut) { const pr = video.play(); if (pr && pr.catch) pr.catch(() => {}); } }
      if (!split && !visible && !video.paused) video.pause();
      if (p >= REASSEMBLE_END && !cut) {
        const t = video.currentTime;
        if (!video.paused && lastT != null) { let dt = t - lastT; if (dt < 0) dt += video.duration || 0; if (dt < 1) played += dt; }
        lastT = t;
        if (played >= PLAY_AFTER_SECONDS || p >= FORCE_CUT_AT) { cut = true; video.pause(); on.cut && on.cut(); }
      }
      if (cut && !video.paused) video.pause();
      return { held, holdAt, played, cut, phase: cut ? 'COMING SOON' : phaseAt(p) };
    };
    return { update, get held() { return held; }, get cut() { return cut; }, get holdAt() { return holdAt; } };
  };

  window.ExplodedView = { constants, spread, spinAt, tileState, phaseAt, createController };

  const sec = document.querySelector('[data-xv]');
  if (!sec) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { sec.classList.add('xv-static'); return; }   // CSS shows a still

  const $ = (s) => sec.querySelector(s);
  const set = (el, k, v) => el.style.setProperty(k, v);
  const frame = $('[data-xv-frame]'), master = $('[data-xv-master]'), sub = $('[data-xv-sub]');
  const stateEl = $('[data-xv-state]'), meter = $('[data-xv-meter]'), title = $('[data-xv-title]');
  // mosaic cells, left to right, top to bottom (see media/exploded/subscenes.mp4)
  const SCENES = ['Landing', 'Ambush', 'Drone swarm', 'Dash', 'Titan & ships', 'Laser deflect', 'Duel', 'Rough cut A', 'Rough cut B'];

  const still = (src) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; };
  const masterStill = still(master.poster), subStill = still(sub.poster);

  const tiles = [];
  for (let i = 0; i < 9; i++) {
    const r = (i / 3) | 0, c = i % 3;
    const t = document.createElement('div'); t.className = 'xv-tile';
    set(t, '--r', r); set(t, '--c', c);
    const front = document.createElement('canvas'); front.className = 'xv-face xv-front';
    const back = document.createElement('div'); back.className = 'xv-face xv-back';
    const backC = document.createElement('canvas');
    const call = document.createElement('span'); call.className = 'xv-call';
    const num = document.createElement('b'); num.textContent = String(i + 1).padStart(2, '0');
    const name = document.createElement('span'); name.textContent = SCENES[i];
    call.append(num, name); back.append(backC, call);
    t.append(front, back); frame.insertBefore(t, title);
    tiles.push({ el: t, i, front, back: backC, fctx: front.getContext('2d'), bctx: backC.getContext('2d'), fDirty: true, bDirty: true });
  }
  // while the frame is whole, one canvas paints the full shot (no hairlines where tiles meet, one drawImage)
  const whole = document.createElement('canvas'); whole.className = 'xv-whole';
  const wctx = whole.getContext('2d'); frame.insertBefore(whole, title);
  let wDirty = true;
  sec.classList.add('xv-live');

  let fw = 0;
  const size = () => {
    const w = frame.clientWidth, h = frame.clientHeight, dpr = Math.min(devicePixelRatio || 1, 1.75);
    fw = w; wDirty = true;
    whole.width = Math.round(w * dpr); whole.height = Math.round(h * dpr);
    tiles.forEach((t) => { t.fDirty = true; [t.front, t.back].forEach((cv) => { cv.width = Math.round(w / 3 * dpr); cv.height = Math.round(h / 3 * dpr); }); });
  };
  new ResizeObserver(size).observe(frame); size();

  const ready = (v) => v.readyState >= 2 && v.videoWidth > 0;
  const paint = (ctx, cv, src, i) => {
    const W = src.videoWidth || src.naturalWidth, H = src.videoHeight || src.naturalHeight;
    if (!W) return;
    const r = (i / 3) | 0, c = i % 3;
    try { ctx.drawImage(src, c * W / 3, r * H / 3, W / 3, H / 3, 0, 0, cv.width, cv.height); } catch (_) { /* not decodable yet */ }
  };

  let visible = false, raf = 0, lastState = '', cutTimer = 0;
  const showTitle = (on) => {
    clearTimeout(cutTimer);
    if (on) {
      sec.classList.add('xv-cutting');                                    // a 2-frame flash, then the card
      cutTimer = setTimeout(() => { sec.classList.remove('xv-cutting'); sec.classList.add('xv-cut'); title.removeAttribute('aria-hidden'); }, CUT_FLASH_MS);
    } else { sec.classList.remove('xv-cutting', 'xv-cut'); title.setAttribute('aria-hidden', 'true'); }
  };
  const ctl = createController(master, {
    hold: (t) => { sec.dataset.xvHold = t.toFixed(3); },
    resume: (from, now) => { sec.dataset.xvResume = now.toFixed(3); sec.dataset.xvResumeFrom = from.toFixed(3); },
    cut: () => showTitle(true), uncut: () => showTitle(false),
  });

  const tick = () => {
    raf = 0;
    if (!visible) return;
    const rect = sec.getBoundingClientRect();
    const p = clamp(-rect.top / Math.max(1, rect.height - innerHeight));
    const s = ctl.update(p, true);

    const split = p >= SPLIT_START && p < REASSEMBLE_END;
    if (split && sub.paused) { sub.preload = 'auto'; sub.play().catch(() => {}); }
    else if (!split && !sub.paused) sub.pause();

    const e = spread(p);
    set(frame, '--e', e.toFixed(4));
    frame.style.transform = `scale(${(1 - e * GAP * 2).toFixed(4)})`;     // the grid keeps the frame's footprint
    const fresh = !master.paused || master.seeking;
    const persp = Math.round(fw * 1.4);                                   // same lens for every tile
    const isWhole = e < 1e-4 && (p < FLIP_IN[0] || p >= SPIN_END);
    if (isWhole !== sec.classList.contains('xv-whole-on')) { sec.classList.toggle('xv-whole-on', isWhole); wDirty = true; tiles.forEach((t) => { t.fDirty = true; }); }
    if (isWhole) {
      if (!s.cut && (fresh || wDirty || !ready(master))) {
        const src = ready(master) ? master : masterStill, W = src.videoWidth || src.naturalWidth, H = src.videoHeight || src.naturalHeight;
        if (W) { try { wctx.drawImage(src, 0, 0, W, H, 0, 0, whole.width, whole.height); wDirty = !ready(master); } catch (_) { /* not decodable yet */ } }
      }
    } else tiles.forEach((t) => {
      const st = tileState(p, t.i, fw);
      t.el.style.transform = `translate3d(${st.x.toFixed(2)}px, ${st.y.toFixed(2)}px, 0) perspective(${persp}px) rotateY(${st.rotateY.toFixed(2)}deg)`;
      const cos = Math.cos(st.rotateY * Math.PI / 180);
      set(t.el, '--b', clamp(-cos * 2).toFixed(3));                       // how much the back faces us (labels)
      // paint only faces that can be seen this frame; a paused master only needs one repaint
      if (cos > -0.05 && !s.cut && (fresh || t.fDirty || !ready(master))) { paint(t.fctx, t.front, ready(master) ? master : masterStill, t.i); t.fDirty = !ready(master); }
      if (cos < 0.05) { paint(t.bctx, t.back, ready(sub) ? sub : subStill, t.i); }
      if (cos <= -0.05) t.fDirty = true;
    });

    const seam = ss(SPLIT_START - .03, SPLIT_START, p) * (1 - ss(SPLIT_START + .02, SPLIT_START + .06, p));
    set(sec, '--seam', seam.toFixed(3));
    set(sec, '--ca', (1 - ss(SPLIT_START - .02, SPLIT_START + .08, p)).toFixed(3));
    set(sec, '--cb', (ss(REASSEMBLE_END - .04, REASSEMBLE_END, p) * (s.cut ? 0 : 1)).toFixed(3));
    meter.style.transform = `scaleX(${p.toFixed(4)})`;
    if (s.phase !== lastState) { stateEl.textContent = s.phase; lastState = s.phase; }

    raf = requestAnimationFrame(tick);
  };

  // only load, play and paint while the section is near the screen
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible) {
      master.preload = 'auto';
      if (!raf) raf = requestAnimationFrame(tick);
    } else {
      master.pause(); sub.pause();
    }
  }, { rootMargin: '200px 0px' }).observe(sec);
})();
