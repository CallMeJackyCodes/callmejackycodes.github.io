// Exploded view: one shot from ELE IMPACT splits into a 3x3 grid of tiles. As you scroll the tiles
// separate in 3D like a technical exploded-view drawing, flip over to show nine subscenes, then fly back
// and lock into the original frame.
// Two <video>s feed every tile: the master shot (front faces) and a 3x3 mosaic of subscenes (back faces),
// so the browser decodes only two streams however many tiles there are. Plain JS, no innerHTML.
(() => {
  'use strict';
  const sec = document.querySelector('[data-xv]');
  if (!sec) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) { sec.classList.add('xv-static'); return; }      // CSS shows the subscene mosaic as a still

  const $ = (s) => sec.querySelector(s);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const set = (el, k, v) => el.style.setProperty(k, v);

  const frame = $('[data-xv-frame]'), master = $('[data-xv-master]'), sub = $('[data-xv-sub]');
  const stateEl = $('[data-xv-state]'), meter = $('[data-xv-meter]');
  // mosaic cells, left to right, top to bottom (see media/exploded/subscenes.mp4)
  const SCENES = ['Scene 02 · Landing', 'Scene 06 · Ambush', 'Scene 07 · Drone swarm', 'Scene 14 · Dash', 'Scene 01 · Titan & ships',
    'Scene 17 · Laser deflect', 'Scene 20 · Duel', 'Rough cut · A', 'Rough cut · B'];
  // the order tiles flip in: centre first, then edges, then corners, so it ripples outward
  const RANK = [5, 1, 6, 3, 0, 4, 7, 2, 8];

  // stills shown until the videos can paint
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
    const call = document.createElement('span'); call.className = 'xv-call xv-call-' + (c === 0 ? 'l' : c === 2 ? 'r' : r === 0 ? 't' : 'b');
    const num = document.createElement('b'); num.textContent = String(i + 1).padStart(2, '0');
    const name = document.createElement('span'); name.textContent = SCENES[i];
    call.append(num, name); back.append(backC, call);
    t.append(front, back); frame.append(t);
    tiles.push({ el: t, r, c, front, back: backC, fctx: front.getContext('2d'), bctx: backC.getContext('2d'), rank: RANK[i] });
  }
  sec.classList.add('xv-live');

  // canvas sizes follow the tile size on screen
  let tw = 0, th = 0;
  const size = () => {
    const w = frame.clientWidth, h = frame.clientHeight, dpr = Math.min(devicePixelRatio || 1, 1.75);
    tw = w / 3; th = h / 3;
    tiles.forEach((t) => [t.front, t.back].forEach((cv) => { cv.width = Math.round(tw * dpr); cv.height = Math.round(th * dpr); }));
  };
  new ResizeObserver(size).observe(frame); size();

  // pointer leans the whole assembly a little
  let px = 0, py = 0, tpx = 0, tpy = 0;
  if (matchMedia('(hover: hover)').matches) {
    sec.addEventListener('pointermove', (e) => { tpx = e.clientX / innerWidth - .5; tpy = e.clientY / innerHeight - .5; });
    sec.addEventListener('pointerleave', () => { tpx = tpy = 0; });
  }

  // paint one tile face: a slice of the master (front) or one mosaic cell (back)
  const ready = (v) => v.readyState >= 2 && v.videoWidth > 0;
  const paint = (ctx, cv, src, sx, sy, sw, sh) => {
    try { ctx.drawImage(src, sx, sy, sw, sh, 0, 0, cv.width, cv.height); } catch (_) { /* source not decodable yet */ }
  };
  const paintFront = (t) => {
    const src = ready(master) ? master : masterStill;
    const W = src.videoWidth || src.naturalWidth, H = src.videoHeight || src.naturalHeight;
    if (!W) return;
    paint(t.fctx, t.front, src, t.c * W / 3, t.r * H / 3, W / 3, H / 3);
  };
  const paintBack = (t) => {
    const src = ready(sub) ? sub : subStill;
    const W = src.videoWidth || src.naturalWidth, H = src.videoHeight || src.naturalHeight;
    if (!W) return;
    paint(t.bctx, t.back, src, t.c * W / 3, t.r * H / 3, W / 3, H / 3);
  };

  const STATES = [[0, 'ASSEMBLED'], [.07, 'SEPARATING'], [.3, 'EXPLODED · 9 SUBSCENES'], [.62, 'REASSEMBLING'], [.9, 'LOCKED']];
  let lastState = '';

  let running = false, raf = 0;
  const tick = (now) => {
    raf = 0;
    if (!running) return;
    const vh = innerHeight, rect = sec.getBoundingClientRect();
    const p = clamp(-rect.top / Math.max(1, rect.height - vh));
    const time = now / 1000;
    px += (tpx - px) * .08; py += (tpy - py) * .08;

    // e: how far apart the tiles are. Out between 6% and 30% of the section, back between 68% and 90%.
    const e = ss(.06, .3, p) * (1 - ss(.68, .9, p));
    const lift = Math.sin(Math.PI * e);                      // tilt is strongest mid-flight
    set(frame, '--e', e.toFixed(4));
    frame.style.transform = `rotateX(${(e * 14 - py * 10).toFixed(2)}deg) rotateY(${(-e * 18 + px * 14).toFixed(2)}deg) scale(${(1 - e * .2).toFixed(4)})`;

    tiles.forEach((t) => {
      const dx = t.c - 1, dy = t.r - 1, dist = Math.abs(dx) + Math.abs(dy);
      const fin = ss(.2 + t.rank * .022, .34 + t.rank * .022, p);
      const fout = ss(.6 + (8 - t.rank) * .01, .72 + (8 - t.rank) * .01, p);
      const f = fin * (1 - fout);                                       // 0 = master slice, 1 = subscene
      const float = Math.sin(time * .9 + t.rank * 1.7) * 10 * e;
      const x = dx * tw * .3 * e + dx * 40 * lift;
      const y = dy * th * .34 * e + dy * 30 * lift + float;
      const z = (dist === 0 ? 220 : 60 - dist * 110) * e;
      const rx = (-dy * 12 * e) + dy * 20 * lift * (1 - e);
      const ry = (dx * 14 * e) + 180 * f;
      const rz = (dx * dy) * 4 * lift;
      t.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
      set(t.el, '--f', f.toFixed(3));
      // paint only the faces that can be seen this frame
      if (f < .6) paintFront(t);
      if (f > .4) paintBack(t);
    });

    // seams crack open just before it splits, and flash as it locks back together
    const seam = ss(.015, .06, p) * (1 - ss(.08, .13, p)) + ss(.87, .9, p) * (1 - ss(.91, .97, p));
    set(sec, '--seam', seam.toFixed(3));
    set(sec, '--ca', (1 - ss(.04, .14, p)).toFixed(3));      // first headline
    set(sec, '--cb', (ss(.9, .96, p)).toFixed(3));           // closing headline
    meter.style.transform = `scaleX(${p.toFixed(4)})`;
    let st = STATES[0][1]; STATES.forEach(([at, s]) => { if (p >= at) st = s; });
    if (st !== lastState) { stateEl.textContent = st; lastState = st; }

    raf = requestAnimationFrame(tick);
  };

  // only play and paint while the section is on screen
  new IntersectionObserver(([en]) => {
    running = en.isIntersecting;
    if (running) {
      [master, sub].forEach((v) => { v.preload = 'auto'; v.play().catch(() => {}); });
      if (!raf) raf = requestAnimationFrame(tick);
    } else {
      [master, sub].forEach((v) => v.pause());
    }
  }, { rootMargin: '200px 0px' }).observe(sec);
})();
