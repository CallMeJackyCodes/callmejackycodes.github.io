// Holographic foil card: a reusable effect for any element with [data-holo].
// Own implementation of a common technique (layered gradients + blend modes driven by pointer-position CSS variables).
// The pointer sets targets; a spring eases the rendered values toward them every frame, so it tilts smoothly and
// springs back flat when the pointer leaves. Works with touch-drag. Reduced motion: a static card, no tilt.
(() => {
  'use strict';
  // ---- tuning -----------------------------------------------------------------------------------------------------------
  const MAX_TILT = 7;           // deg of tilt at the card's edge (large cards look best with a small tilt)
  const HOVER_SCALE = 1.012;    // subtle lift while hovered
  const STIFFNESS = 0.085;      // spring pull toward the target per 60 Hz frame
  const DAMPING = 0.74;         // velocity kept per frame (lower = less bounce)
  const FOIL_SWEEP = 2.4;       // the foil moves this many times faster than the pointer, so a small tilt sweeps it
  const REST_EPS = 0.002;       // stop animating once this close to rest

  const cards = document.querySelectorAll('[data-holo]');
  if (!cards.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  cards.forEach((card) => {
    const shine = document.createElement('span'), glare = document.createElement('span');
    shine.className = 'holo-shine'; glare.className = 'holo-glare';
    shine.setAttribute('aria-hidden', 'true'); glare.setAttribute('aria-hidden', 'true');
    card.append(shine, glare); card.classList.add('holo-live');

    // spring state for pointer (0..1 across the card) and hover amount
    const s = { x: 0.5, y: 0.5, h: 0, vx: 0, vy: 0, vh: 0 }, t = { x: 0.5, y: 0.5, h: 0 };
    let raf = 0, last = 0;
    const set = (k, v) => card.style.setProperty(k, v);
    const frame = (now) => {
      raf = 0;
      const f = Math.min(3, (now - (last || now)) / (1000 / 60) || 1); last = now;
      for (const k of ['x', 'y', 'h']) {                        // damped spring per channel
        const v = 'v' + k;
        s[v] = (s[v] + (t[k] - s[k]) * STIFFNESS * f) * Math.pow(DAMPING, f);
        s[k] += s[v] * f;
      }
      const dx = s.x - 0.5, dy = s.y - 0.5, fromCenter = Math.min(1, Math.hypot(dx, dy) * 2);
      set('--pointer-x', `${(s.x * 100).toFixed(2)}%`); set('--pointer-y', `${(s.y * 100).toFixed(2)}%`);
      set('--pointer-from-center', fromCenter.toFixed(3));
      const bg = (d) => Math.min(100, Math.max(0, 50 + d * 100 * FOIL_SWEEP)).toFixed(2);   // amplified, but kept inside the foil image (no edges)
      set('--background-x', `${bg(dx)}%`); set('--background-y', `${bg(dy)}%`);
      set('--rotate-x', `${(-dy * 2 * MAX_TILT * s.h).toFixed(3)}deg`); set('--rotate-y', `${(dx * 2 * MAX_TILT * s.h).toFixed(3)}deg`);
      set('--holo-scale', (1 + (HOVER_SCALE - 1) * s.h).toFixed(4)); set('--holo-on', s.h.toFixed(3));
      const moving = Math.abs(t.x - s.x) + Math.abs(t.y - s.y) + Math.abs(t.h - s.h) + Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.vh) > REST_EPS;
      if (moving) raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
    const aim = (e) => { const r = card.getBoundingClientRect(); t.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); t.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)); t.h = 1; wake(); };
    const rest = () => { t.x = 0.5; t.y = 0.5; t.h = 0; wake(); };
    card.addEventListener('pointerenter', aim);
    card.addEventListener('pointermove', aim);
    card.addEventListener('pointerleave', rest);
    card.addEventListener('pointercancel', rest);
    card.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') rest(); });   // touch: springs back after the drag
    card.addEventListener('focus', () => { t.x = 0.62; t.y = 0.38; t.h = 0.6; wake(); });   // keyboard focus shows a still glint
    card.addEventListener('blur', rest);
  });
})();
