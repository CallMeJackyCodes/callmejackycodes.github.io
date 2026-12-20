// One signature interaction: Canvas UI's Retro Dither lens over the "Watch the full films on YouTube" card.
// A CRT-style dither lens follows the cursor across the card, leaving a short phosphor trail; a click degausses it.
// The library (components/canvasui/RetroDither, bundled to assets/vendor/retro-dither.js) is only fetched when the
// card is near the viewport. With Chrome's HTML-in-canvas the real card is drawn into the canvas (still clickable and
// selectable); everywhere else the card stays ordinary HTML with the lens drawn over it. Touch screens and reduced
// motion keep the plain card: it's a cursor effect, so there's nothing to replace it with.
(() => {
  'use strict';
  // ---- tuning (Canvas UI RetroDither options) -------------------------------------------------------------------------
  const OPTIONS = {
    radius: 0.34,                 // lens radius, relative to the card's height
    pixelSize: 3,                 // retro pixel size in CSS px
    levels: 4,                    // brightness levels the dither quantises to
    darkColor: [0.02, 0.03, 0.05],  // the site's night
    lightColor: [0.95, 0.65, 0.29], // the one accent: amber (#f3a64a)
    colorize: 0.75,               // 0 = keep the card's colours, 1 = fully two-tone
    pattern: 'bayer',
    scanlines: 0.22,
    trail: 0.35,                  // phosphor burn-in behind the lens
    degauss: 0.6,                 // ripple on click
    baseStrength: 0,              // no dither outside the lens
  };

  const card = document.querySelector('.animation a.yt');
  if (!card || matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  let started = false;
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting || started) return;
    started = true; io.disconnect();
    try {
      const { createRetroDither, supportsHtmlInCanvas } = await import('./vendor/retro-dither.js');
      // wrapper: [source canvas (holds the card when HTML-in-canvas exists)] [the card] [output canvas on top]
      const cardH = card.getBoundingClientRect().height;          // measure while the card is still in the page
      const wrap = document.createElement('div'); wrap.className = 'cui-dither';
      card.replaceWith(wrap);
      const source = document.createElement('canvas'); source.className = 'cui-src';
      const output = document.createElement('canvas'); output.className = 'cui-out'; output.setAttribute('aria-hidden', 'true');
      const native = supportsHtmlInCanvas();
      if (native) {
        // the canvas lays its drawable child out at the canvas's own size: give it the card's real height
        const fit = () => { source.style.height = `${card.scrollHeight || card.offsetHeight}px`; };
        source.style.height = `${cardH}px`; source.append(card); wrap.append(source, output); wrap.classList.add('cui-native');
        new ResizeObserver(fit).observe(card);
      }
      else wrap.append(source, card, output);
      const inst = createRetroDither({ source, content: card, output }, OPTIONS);
      if (!inst) {                                  // no WebGL2: put the card back exactly as it was
        wrap.replaceWith(card);
        return;
      }
      wrap.classList.add('cui-on');
      addEventListener('pagehide', () => inst.destroy(), { once: true });
    } catch (err) {
      console.warn('Retro Dither unavailable, keeping the plain card', err);
    }
  }, { rootMargin: '400px 0px' });
  io.observe(card);
})();
