// Shared by the homepage and the 3D studio: the Portfolio <-> Studio switcher and the privacy notice.
// Stores nothing at all (no cookies, no web storage): the notice simply shows for a few seconds on each visit.
(() => {
  'use strict';
  // frame-buster: GitHub Pages can't send frame-ancestors, so refuse to be shown inside another site's frame
  try { if (window.top !== window.self && window.top.location.origin !== location.origin) window.top.location = location.href; } catch (_) { window.top.location = location.href; }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- switcher: place the pill under the current page; lean toward the other page on hover; slide, then go -------------
  document.querySelectorAll('.jy-switch').forEach((sw) => {
    const links = [...sw.querySelectorAll('a')], ind = sw.querySelector('.jy-ind');
    const place = (a) => { if (!ind || !a) return; ind.style.setProperty('--x', `${a.offsetLeft - 3}px`); ind.style.setProperty('--w', `${a.offsetWidth}px`); };
    const cur = links.find((a) => a.getAttribute('aria-current') === 'page') || links[0];
    place(cur); addEventListener('resize', () => place(cur));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(cur));
    links.forEach((a, i) => {
      if (a === cur) return;
      const dir = i > links.indexOf(cur) ? 'lean-next' : 'lean-prev';
      a.addEventListener('pointerenter', () => sw.classList.add(dir));
      a.addEventListener('pointerleave', () => sw.classList.remove(dir));
      a.addEventListener('click', (e) => {
        if (reduced || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault(); sw.classList.remove(dir); place(a);                // the pill travels first (follow-through), then the page changes
        setTimeout(() => { location.href = a.href; }, 220);
      });
    });
  });

  // ---- privacy notice ---------------------------------------------------------------------------------------------------
  const n = document.querySelector('[data-notice]');
  if (n) {
    const close = () => { n.hidden = true; };
    n.querySelector('button').addEventListener('click', close);
    const show = () => { setTimeout(() => { n.hidden = false; }, 900); setTimeout(close, 9000); };
    const loader = document.getElementById('loader');          // the studio: wait until it has finished loading
    if (loader && !loader.classList.contains('done')) {
      const mo = new MutationObserver(() => { if (loader.classList.contains('done') || !loader.isConnected) { mo.disconnect(); show(); } });
      mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    } else show();
  }
})();
