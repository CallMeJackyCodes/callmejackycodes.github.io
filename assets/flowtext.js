// Editorial text that flows around a slowly drifting painted circle, laid out with Pretext (@chenglou/pretext):
// prepareWithSegments() measures the paragraph once, then layoutNextLine() lays out one line at a time, each with its
// own width (the space left beside the circle at that height). No DOM measurement in the loop.
// The text stays real DOM text (one block span per line). Fallback: the circle floats with CSS shape-outside,
// so the browser wraps the text around it without any script.
(() => {
  'use strict';
  // ---- tuning -----------------------------------------------------------------------------------------------------------
  const GAP = 22;            // px of air between the text and the circle
  const DRIFT_Y = 0.9;       // how far the circle drifts up and down, in lines
  const DRIFT_X = 10;        // ...and sideways, in px
  const PERIOD = 16;         // seconds for one full drift cycle
  const FPS = 30;            // reflow rate while drifting (text reflow doesn't need 60)
  const MIN_WIDTH = 120;     // never squeeze a line narrower than this beside the circle

  const host = document.querySelector('[data-flow]');
  if (!host) return;
  const para = host.querySelector('[data-flow-text]'), shape = host.querySelector('.flow-shape');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let started = false;
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting || started) return;
    started = true; io.disconnect();
    try {
      const { prepareWithSegments, layoutNextLine } = await import('./vendor/pretext.js');
      if (document.fonts && document.fonts.ready) await document.fonts.ready;     // measure with the real font
      run(prepareWithSegments, layoutNextLine);
    } catch (err) {
      console.warn('Pretext unavailable, keeping the CSS float layout', err);       // the shape-outside fallback stays
    }
  }, { rootMargin: '300px 0px' });
  io.observe(host);

  function run(prepareWithSegments, layoutNextLine) {
    const text = para.textContent.replace(/\s+/g, ' ').trim();
    const cs = getComputedStyle(para);
    const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const lineH = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.6;
    const prepared = prepareWithSegments(text, font);                              // the one-time measuring pass
    host.classList.add('flow-live');
    para.textContent = '';
    const whole = document.createElement('span'); whole.className = 'sr-only'; whole.textContent = text;   // read as one paragraph
    para.append(whole);
    const spans = [];
    let W = host.clientWidth, R = shape.offsetWidth / 2;
    new ResizeObserver(() => { W = host.clientWidth; R = shape.offsetWidth / 2; draw(performance.now()); }).observe(host);

    // width available to a line occupying [top, top + lineH), with the circle centred at (cx, cy)
    const widthAt = (top, cx, cy) => {
      const nearest = Math.max(top, Math.min(cy, top + lineH));                    // band point closest to the centre
      const dy = Math.abs(nearest - cy);
      if (dy >= R + GAP) return W;
      const half = Math.sqrt(Math.max(0, (R + GAP) ** 2 - dy * dy));              // half-chord of the padded circle
      return Math.max(MIN_WIDTH, Math.min(W, cx - half));
    };
    let last = 0, raf = 0, visible = true;
    function draw(now) {
      const phase = reduced ? 0 : (now / 1000 / PERIOD) * Math.PI * 2;
      const cx = W - R + Math.sin(phase * 0.5) * DRIFT_X - (reduced ? 0 : DRIFT_X);
      const cy = R + lineH * 0.4 + (1 + Math.sin(phase)) * 0.5 * DRIFT_Y * lineH;
      let cursor, y = 0, i = 0;
      for (;;) {
        const line = layoutNextLine(prepared, widthAt(y, cx, cy), cursor);
        if (!line) break;
        let s = spans[i];
        if (!s) { s = document.createElement('span'); s.className = 'flow-line'; s.setAttribute('aria-hidden', 'true'); para.append(s); spans[i] = s; }
        if (s.textContent !== line.text) s.textContent = line.text;
        cursor = line.end; y += lineH; i++;
      }
      for (let k = i; k < spans.length; k++) spans[k].textContent = '';
      para.style.minHeight = `${Math.max(y, cy + R)}px`;
      shape.style.transform = `translate(${(cx - (W - R)).toFixed(1)}px, ${(cy - R).toFixed(1)}px)`;
    }
    const loop = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      if (now - last >= 1000 / FPS) { last = now; draw(now); }
      raf = requestAnimationFrame(loop);
    };
    draw(performance.now());
    if (reduced) return;                                                           // static: laid out once
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(host);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && visible && !raf) raf = requestAnimationFrame(loop); });
  }
})();
