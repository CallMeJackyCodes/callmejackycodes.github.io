// 3D page flythrough. The page is a stack of physical planes in depth; scrolling flies a camera forward through them.
// The panel you're leaving pitches back (top edge receding, like a floor tilting into the distance), drops and fades
// behind you; the next one rises out of the depth ahead, sharpens and levels out flat so it reads perfectly at rest.
//
// Pure CSS 3D (no WebGL, no HTML-in-Canvas), so text stays real, selectable and accessible.
// No libraries: the site's CSP allows only its own scripts, so the scroll mapping is a plain listener + rAF loop
// (the same role GSAP ScrollTrigger would play). Only transform and opacity (and a small filter for depth cueing) change.
(() => {
  'use strict';

  // ---- tuning ----------------------------------------------------------------------------------------------------------
  const PANEL_GAP = 900;          // px between panels along Z at a 1440 px wide viewport (scales with width, see layout())
  const GAP_MIN_SCALE = 0.62;     // smallest width scale for the gap on phones
  const DAMPING = 0.075;          // fraction of the remaining distance the camera covers per 60 Hz frame (lerp)
  const TILT_MAX = 14;            // deg: world pitch while travelling between panels (0 at rest on a panel)
  const TILT_FROM_SPEED = 3.2;    // deg of extra pitch per panel/s of flight speed (the max of distance and speed wins)
  const LAND_TILT = 9;            // deg: panels ahead lean back a little so the stack reads as a receding landscape
  const AHEAD_FADE = 2.4;         // panels: a panel this far ahead is fully faded out
  const AHEAD_BLUR = 5;           // px of blur per panel of distance ahead (depth cueing), capped at BLUR_MAX
  const BLUR_MAX = 7;
  const AHEAD_DESAT = 0.55;       // saturation lost one panel ahead
  const PASSED_PITCH = 42;        // deg: a panel you've flown past keeps pitching back up to this
  const PASSED_DROP = 160;        // px: ...and drops this far
  const PASSED_FADE = 0.55;       // panels behind the camera at which it's fully gone (well before it could clip the next)
  const FOCUS_RANGE = 0.14;       // panels: within this distance a panel is "in focus" and receives clicks
  const FOV_KICK = 0.04;          // max lens scale-up while flying fast (feels like a wider FOV), relaxes at rest
  const FOV_SPEED = 2.5;          // panels/s at which the full kick is reached
  const SNAP_DELAY = 220;         // ms of scroll stillness before a gentle snap to the nearest panel
  const SNAP_RANGE = 0.32;        // only snap when already this close to a panel (never yanks across the page)

  // ---- pure helpers (exposed for unit tests) ---------------------------------------------------------------------------
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  // frame-rate independent lerp factor: DAMPING is defined per 60 Hz frame
  const lerpK = (damping, dt) => 1 - Math.pow(1 - damping, dt * 60);
  // world pitch: 0 when the camera sits on a panel, peaking half-way between two (sin of the fractional position),
  // raised by flight speed, never beyond TILT_MAX so text is never unreadably skewed
  const tiltFor = (pos, speed) => {
    const between = Math.sin(Math.PI * (pos - Math.floor(pos)));      // 0 on a panel, 1 half-way
    return clamp(Math.max(TILT_MAX * between, Math.abs(speed) * TILT_FROM_SPEED), 0, TILT_MAX);
  };
  // state of one panel from u = its index minus the camera position (in panels): u > 0 ahead, u < 0 already passed
  const panelState = (u) => {
    if (u >= 0) {
      const near = clamp(u);
      return {
        opacity: 1 - smooth(0.05, AHEAD_FADE, u) * 0.92 - (u > AHEAD_FADE ? 0.08 : 0),
        blur: Math.min(BLUR_MAX, u * AHEAD_BLUR) * smooth(0, 0.35, u),   // nothing at rest; quickly sharp as it arrives
        sat: 1 - AHEAD_DESAT * near,
        rotateX: LAND_TILT * near,
        y: 0,
        focus: u < FOCUS_RANGE,
      };
    }
    const p = -u;                                                         // how far behind the camera, in panels
    return {
      opacity: 1 - smooth(0, PASSED_FADE, p),
      blur: Math.min(BLUR_MAX, p * 10),
      sat: 1,
      rotateX: PASSED_PITCH * smooth(0, 0.6, p),
      y: PASSED_DROP * smooth(0, 0.6, p),
      focus: p < FOCUS_RANGE,
    };
  };
  window.PageFlythrough = { tiltFor, panelState, lerpK, constants: { PANEL_GAP, TILT_MAX, DAMPING, FOV_KICK, PASSED_FADE } };

  // ---- set up ----------------------------------------------------------------------------------------------------------
  const sec = document.querySelector('[data-pf]');
  if (!sec) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;   // flat, stacked, fully readable (CSS default)
  const scene = sec.querySelector('[data-pf-scene]'), lens = sec.querySelector('[data-pf-lens]'), rail = sec.querySelector('[data-pf-rail]');
  const panels = [...sec.querySelectorAll('[data-pf-panel]')], N = panels.length, links = [...sec.querySelectorAll('.pf-index a')];
  if (N < 2) return;
  sec.classList.add('pf-live');

  let gap = PANEL_GAP, top = 0, span = 1;
  const layout = () => {                                                   // recompute on resize: spacing, camera range
    gap = PANEL_GAP * clamp(innerWidth / 1440, GAP_MIN_SCALE, 1);
    top = sec.getBoundingClientRect().top + scrollY;
    span = Math.max(1, sec.offsetHeight - innerHeight);
    sec.style.setProperty('--pf-gap', `${gap}px`);
  };
  layout();
  const ro = new ResizeObserver(layout); ro.observe(sec);
  addEventListener('resize', layout);

  // target camera position (in panels) comes from scroll; the rendered one eases toward it every frame
  const targetPos = () => clamp((scrollY - top) / span) * (N - 1);
  let pos = targetPos(), speed = 0, last = performance.now(), raf = 0, running = false, snapT = 0, snapping = false;

  const render = (now) => {
    raf = 0;
    const dt = Math.min(0.1, (now - last) / 1000) || 1 / 60; last = now;
    const target = targetPos(), prev = pos;
    pos += (target - pos) * lerpK(DAMPING, dt);
    if (Math.abs(target - pos) < 1e-4) pos = target;
    speed += ((pos - prev) / dt - speed) * lerpK(0.2, dt);                // smoothed flight speed, panels/s

    const tilt = tiltFor(pos, speed), kick = 1 + FOV_KICK * clamp(Math.abs(speed) / FOV_SPEED);
    // rotateX first pivots the world about the plane the camera is looking at (z = 0 after the translate), so the
    // panel in view tips back in place while the ones further away swing up like a landscape seen from a plane
    scene.style.transform = `rotateX(${tilt.toFixed(3)}deg) translateZ(${(pos * gap).toFixed(2)}px)`;
    lens.style.transform = `scale(${kick.toFixed(4)})`;
    panels.forEach((el, i) => {
      const s = panelState(i - pos);
      el.style.transform = `translate(-50%, -50%) translateZ(${(-i * gap).toFixed(1)}px) translateY(${s.y.toFixed(1)}px) rotateX(${s.rotateX.toFixed(3)}deg)`;
      el.style.opacity = s.opacity.toFixed(3);
      el.style.filter = s.blur > 0.15 || s.sat < 0.99 ? `blur(${s.blur.toFixed(2)}px) saturate(${s.sat.toFixed(3)})` : 'none';
      el.style.visibility = s.opacity < 0.01 ? 'hidden' : 'visible';
      el.classList.toggle('pf-focus', s.focus);
      el.toggleAttribute('inert', !s.focus);                              // links in a panel work only when it's at rest in front of you
    });
    const near = Math.round(pos);
    links.forEach((a, i) => a.classList.toggle('on', i === near));
    if (rail) rail.style.transform = `scaleY(${(pos / (N - 1)).toFixed(4)})`;
    if (running && (Math.abs(target - pos) > 1e-4 || Math.abs(speed) > 1e-3)) raf = requestAnimationFrame(render);
  };
  const kickLoop = () => { if (!raf && running) { last = performance.now(); raf = requestAnimationFrame(render); } };

  // gentle snap: when the scroll rests close to a panel, ease the page to exactly that panel
  const scrollToPos = (p) => scrollTo({ top: top + (p / (N - 1)) * span, behavior: 'smooth' });
  const onScroll = () => {
    kickLoop();
    clearTimeout(snapT);
    if (snapping) { snapping = false; return; }
    snapT = setTimeout(() => {
      const p = targetPos(), r = Math.round(p), inside = scrollY > top && scrollY < top + span;
      if (inside && Math.abs(p - r) > 0.01 && Math.abs(p - r) < SNAP_RANGE) { snapping = true; scrollToPos(r); }
    }, SNAP_DELAY);
  };
  addEventListener('scroll', onScroll, { passive: true });
  links.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); scrollToPos(i); }));
  // keyboard: focusing into a panel (Tab) flies to it, so focus never lands on an invisible link
  panels.forEach((el, i) => el.addEventListener('focusin', () => { if (Math.abs(targetPos() - i) > 0.05) scrollToPos(i); }));

  const io = new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) kickLoop(); }, { rootMargin: '200px 0px' });
  io.observe(sec);
  render(performance.now());

  // clean-up hook (the page never unmounts this section, but keep it tidy for reuse)
  window.PageFlythrough.destroy = () => {
    removeEventListener('scroll', onScroll); removeEventListener('resize', layout); ro.disconnect(); io.disconnect();
    cancelAnimationFrame(raf); clearTimeout(snapT); sec.classList.remove('pf-live');
    [scene, lens, ...panels].forEach((el) => { el.removeAttribute('style'); el.removeAttribute('inert'); el.classList.remove('pf-focus'); });
  };
})();
