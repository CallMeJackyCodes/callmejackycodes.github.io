// Simulated Windows 10 desktop: icons, taskbar, start menu, window manager, apps.
import { academicPapers, artPortfolio, resume, portfolioUrl, linkedinUrl } from './content.js';
import { buildReel } from './reel.js';
import { win10Wallpaper } from './art.js';
import { html, raw } from './dom.js';

export const SCREEN_PX = { w: 1680, h: 720 };
const TASKBAR = 40;

const svg = (inner, vb = '0 0 48 48') => raw(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${inner}</svg>`);
const page = (extra) => svg('<path d="M10 4h20l8 8v32H10z" fill="#fff" stroke="#9aa3ad"/><path d="M30 4v8h8" fill="#dfe5ec" stroke="#9aa3ad"/>' + extra);
export const ICONS = {
  win: svg('<path d="M4 9l17-2.4V23H4zM23 6.3L44 3v20H23zM4 25h17v16.4L4 39zM23 25h21v20l-21-3z" fill="currentColor"/>'),
  folder: svg('<path d="M3 9h15l4 5h23v27H3z" fill="#e0992f"/><path d="M3 16h42v25H3z" fill="#ffd05c"/><path d="M3 16h42v3H3z" fill="#ffe08a"/>'),
  pc: svg('<rect x="5" y="8" width="38" height="25" rx="1.5" fill="#dfe6ee"/><rect x="7.5" y="10.5" width="33" height="20" fill="#2b88d8"/><path d="M20 33h8v5h6v3H14v-3h6z" fill="#b8c2cc"/>'),
  bin: svg('<path d="M12 14h24l-2.5 28h-19z" fill="#e9eef3" stroke="#8d99a6" stroke-width="1.5"/><path d="M9 11h30v3H9zM19 7h10v4H19z" fill="#aab4bf"/><path d="M19 19v18M24 19v18M29 19v18" stroke="#8d99a6" stroke-width="1.5"/>'),
  reel: svg('<rect x="4" y="6" width="40" height="36" rx="4" fill="#15151c"/><rect x="4" y="14" width="26" height="3" fill="#00e5ff"/><rect x="18" y="31" width="26" height="3" fill="#ff2bd1"/><path d="M19 15l14 9-14 9z" fill="#fff"/>'),
  resume: page('<rect x="6" y="18" width="22" height="18" rx="1.5" fill="#2b579a"/><path d="M10 22l2.4 10 2.6-8 2.6 8 2.4-10" fill="none" stroke="#fff" stroke-width="2"/><path d="M30 22h5M30 27h5M30 32h5M14 40h20" stroke="#9aa3ad" stroke-width="1.6"/>'),
  text: page('<path d="M15 19h18M15 24h18M15 29h18M15 34h12" stroke="#7d8894" stroke-width="1.8"/>'),
  image: page('<rect x="14" y="18" width="20" height="18" fill="#bfe3ff"/><path d="M14 36l7-9 5 6 3-3 5 6z" fill="#3c9a5f"/><circle cx="29" cy="23" r="2.2" fill="#ffc83d"/>'),
  video: page('<rect x="13" y="18" width="22" height="18" rx="2" fill="#2d2d38"/><path d="M21 22l8 5-8 5z" fill="#fff"/>'),
  link: svg('<circle cx="24" cy="24" r="18" fill="#2b88d8"/><path d="M6 24h36M24 6c-9 8-9 28 0 36M24 6c9 8 9 28 0 36" fill="none" stroke="#fff" stroke-width="2"/>'),
  pdf: page('<rect x="6" y="20" width="26" height="13" rx="1.5" fill="#d93025"/><text x="19" y="30" font-family="Segoe UI,Arial" font-weight="700" font-size="9" fill="#fff" text-anchor="middle">PDF</text><path d="M15 38h18" stroke="#9aa3ad" stroke-width="1.6"/>'),
  paint: svg('<defs><linearGradient id="cspg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3f52"/><stop offset="1" stop-color="#14161f"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="9" fill="url(#cspg)"/><path d="M10 36c6-2 9-9 15-9s6 6 12 3" fill="none" stroke="#ff9a3c" stroke-width="3.2" stroke-linecap="round"/><path d="M29 9l9 9-13 13-6 1 1-6z" fill="#fff"/><path d="M29 9l9 9-3 3-9-9z" fill="#c9d3ff"/><circle cx="22.5" cy="25.5" r="1.4" fill="#3a3f52"/>'),
  browser: svg('<circle cx="24" cy="24" r="19" fill="#0c7bdc"/><path d="M8 28c3-12 20-17 29-8 4 4 2 11-4 11-5 0-6-4-12-4-5 0-8 5-13 1z" fill="#3fd3a8"/><path d="M12 33c5 6 15 8 22 3" fill="none" stroke="#a6f0ff" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="24" r="19" fill="none" stroke="#0a5fae" stroke-width="1.5"/>'),
  game: svg('<rect x="4" y="4" width="40" height="40" rx="9" fill="#041a2e"/><path d="M4 22h40v13a9 9 0 0 1-9 9H13a9 9 0 0 1-9-9z" fill="#0b4f7a"/><path d="M15 22l6-12 5 7 3-4 6 9z" fill="#eaf6ff"/><path d="M17 22h16l-4 13h-8z" fill="#9fd6f2"/><circle cx="25" cy="38" r="1.6" fill="#ffd166"/>'),
  search: svg('<circle cx="20" cy="20" r="11" fill="none" stroke="currentColor" stroke-width="3"/><path d="M29 29l12 12" stroke="currentColor" stroke-width="3"/>'),
  power: svg('<path d="M24 6v16" stroke="currentColor" stroke-width="3" fill="none"/><path d="M14 12a15 15 0 1 0 20 0" stroke="currentColor" stroke-width="3" fill="none"/>'),
  user: svg('<circle cx="24" cy="17" r="8" fill="currentColor"/><path d="M8 42c0-10 7-15 16-15s16 5 16 15z" fill="currentColor"/>'),
};
const APP_ICONS = { reel: 'reel', resume: 'resume', paint: 'paint', browser: 'browser', game: 'game' };
const iconFor = (item) => item.type === 'app' ? ICONS[APP_ICONS[item.app] || 'reel'] : ICONS[item.type] || ICONS.text;
const coarse = matchMedia('(pointer: coarse)').matches;
const onOpen = (el, fn) => el.addEventListener(coarse ? 'click' : 'dblclick', fn);

export function createDesktop() {
  const root = document.createElement('div');
  root.id = 'screen';
  root.append(html`
    <div class="wallpaper"></div>
    <div class="desktop-icons"></div>
    <div class="windows"></div>
    <div class="start-menu">
      <div class="sm-rail">
        <button title="Jerry Yu">${ICONS.user}</button><span></span>
        <button data-power title="Power (restart)">${ICONS.power}</button>
      </div>
      <div class="sm-list"><div class="sm-head">Most used</div></div>
      <div class="sm-tiles"><div class="sm-head">Jerry's stuff</div><div class="sm-grid"></div></div>
    </div>
    <div class="taskbar">
      <button class="tb-start" title="Start">${ICONS.win}</button>
      <div class="tb-search">${ICONS.search}<span>Type here to search</span></div>
      <div class="tb-apps"></div>
      <div class="tb-tray"><span>&#8963;</span><span>ENG</span>
        <div class="tb-clock"><div class="tb-time"></div><div class="tb-date"></div></div>
        <div class="tb-peek" title="Show desktop"></div></div>
    </div>
    <div class="boot"><div class="boot-logo">${ICONS.win}</div><div class="boot-dots"><i></i><i></i><i></i><i></i><i></i></div></div>`);
  const $ = (s) => root.querySelector(s);
  const layer = $('.windows'), tbApps = $('.tb-apps'), startMenu = $('.start-menu');
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  $('.wallpaper').appendChild(win10Wallpaper());

  // ---------------------------------------------------------------- windows
  const wins = new Map();
  let z = 10, cascade = 0;
  const local = (e) => (window.screenPoint ? window.screenPoint(e.clientX, e.clientY) : { x: e.clientX, y: e.clientY });

  function focus(w) {
    w.el.style.zIndex = ++z; w.el.classList.remove('minimized');
    wins.forEach((o) => { o.el.classList.toggle('active', o === w); o.tb.classList.toggle('active', o === w); });
  }
  function close(w) {
    w.cleanup && w.cleanup();
    w.el.classList.add('closing');
    setTimeout(() => w.el.remove(), 140);
    w.tb.remove(); wins.delete(w.id); refreshPins();
  }
  function openWindow({ id, title, icon, w = 720, h = 460, build }) {
    if (wins.has(id)) { focus(wins.get(id)); return wins.get(id); }
    const el = document.createElement('div');
    el.className = 'win opening';
    const x = Math.round((SCREEN_PX.w - w) / 2 + (cascade % 5) * 26 - 50), y = Math.round(Math.max(8, (SCREEN_PX.h - TASKBAR - h) / 2 + (cascade++ % 5) * 22 - 40));
    Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    el.append(html`<div class="titlebar"><span class="ticon">${icon}</span><span class="ttitle">${title}</span>
      <div class="tbtns"><button data-a="min">&#8212;</button><button data-a="max">&#9744;</button><button data-a="close" class="x">&#10005;</button></div></div>
      <div class="wbody"></div>`);
    layer.appendChild(el);
    requestAnimationFrame(() => el.classList.remove('opening'));
    const tb = document.createElement('button');
    tb.className = 'tb-app running'; tb.append(html`${icon}`); tb.title = title;
    tbApps.appendChild(tb);
    const win = { id, el, tb, setTitle: (t) => { el.querySelector('.ttitle').textContent = t; tb.title = t; } };
    wins.set(id, win);
    tb.addEventListener('click', () => {
      if (el.classList.contains('minimized') || !el.classList.contains('active')) focus(win);
      else el.classList.add('minimized');
    });
    el.addEventListener('pointerdown', () => focus(win), true);
    const bar = el.querySelector('.titlebar');
    bar.addEventListener('click', (e) => {
      const a = e.target.dataset.a;
      if (a === 'close') close(win);
      if (a === 'min') { el.classList.add('minimized'); el.classList.remove('active'); tb.classList.remove('active'); }
      if (a === 'max') el.classList.toggle('maximized');
    });
    bar.addEventListener('dblclick', (e) => { if (!e.target.dataset.a) el.classList.toggle('maximized'); });
    bar.addEventListener('pointerdown', (e) => {                    // drag
      if (e.target.dataset.a || el.classList.contains('maximized')) return;
      const s = local(e), ox = el.offsetLeft, oy = el.offsetTop;
      const move = (ev) => {
        const p = local(ev);
        el.style.left = Math.max(-el.offsetWidth + 80, Math.min(SCREEN_PX.w - 80, ox + p.x - s.x)) + 'px';
        el.style.top = Math.max(0, Math.min(SCREEN_PX.h - TASKBAR - 30, oy + p.y - s.y)) + 'px';
      };
      const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
    });
    win.cleanup = build(el.querySelector('.wbody'), win);
    focus(win); refreshPins();
    return win;
  }

  // ------------------------------------------------------------------- apps
  const apps = {
    reel: () => openWindow({ id: 'reel', title: 'Short Concept Film Reel', icon: ICONS.reel, w: 760, h: 500, build: buildReel }),
    papers: () => openExplorer(academicPapers, 'papers'),
    resume: () => openWindow({ id: 'resume', title: 'CV - Jerry Yu', icon: ICONS.resume, w: 640, h: 600, build: buildResume }),
    pc: () => openExplorer({ name: 'This PC', children: [
      { type: 'folder', name: 'Academic Papers', children: academicPapers.children },
      { type: 'folder', name: 'Art Portfolio', children: artPortfolio.children },
      { type: 'app', name: 'Short Concept Film Reel', app: 'reel' }] }, 'pc'),
    bin: () => openExplorer({ name: 'Recycle Bin', children: [] }, 'bin'),
    art: () => openExplorer(artPortfolio, 'art'),
    paint: () => openWindow({ id: 'paint', title: 'Clip Studio Paint EX - Untitled', icon: ICONS.paint, w: 900, h: 560, build: buildPaint }),
    browser: () => openWindow({ id: 'browser', title: 'Jerry Yu | LinkedIn - Browser', icon: ICONS.browser, w: 860, h: 560, build: buildBrowser }),
    game: () => openWindow({ id: 'game', title: 'Below the Iceberg', icon: ICONS.game, w: 900, h: 580, build: buildGame }),
    portfolio: () => openExplorer({ name: 'My Portfolio', children: [
      { type: 'folder', name: 'Art Portfolio', children: artPortfolio.children },
      { type: 'app', name: 'Short Concept Film Reel', app: 'reel' },
      { type: 'folder', name: 'Academic Papers', children: academicPapers.children },
      { type: 'app', name: 'CV - Jerry Yu', app: 'resume' },
      { type: 'app', name: 'LinkedIn Profile', app: 'browser' },
      { type: 'app', name: 'Below the Iceberg', app: 'game' },
      ...(portfolioUrl ? [{ type: 'link', name: 'Online Portfolio', url: portfolioUrl }] : []),
    ] }, 'portfolio'),
  };

  function openItem(item) {
    if (item.type === 'app') return apps[item.app]();
    if (item.type === 'link') return window.open(item.url, '_blank', 'noopener,noreferrer');
    const id = 'file:' + item.name;
    if (item.type === 'text') return openWindow({ id, title: item.name + ' - Notepad', icon: ICONS.text, w: 560, h: 380, build: (b) => {
      b.classList.add('notepad');
      b.append(html`<div class="menubar"><span>File</span><span>Edit</span><span>Format</span><span>View</span><span>Help</span></div><pre>${item.text}</pre>`);
    } });
    if (item.type === 'image') return openWindow({ id, title: item.name + ' - Photos', icon: ICONS.image, w: 680, h: 440, build: (b) => {
      b.classList.add('viewer'); b.append(html`<img src="${item.src}" alt="${item.name}">`);
    } });
    if (item.type === 'pdf') return openWindow({ id, title: item.name + ' - PDF', icon: ICONS.pdf, w: 760, h: 560, build: (b) => {
      b.classList.add('pdfview');
      b.append(html`<div class="rs-bar"><span>${item.name}</span><span class="rs-sp"></span><a href="${item.src}" target="_blank" rel="noopener noreferrer">Open full size</a><a href="${item.src}" download>Download</a></div><iframe src="${item.src + '#view=FitH'}" title="${item.name}"></iframe>`);
    } });
    if (item.type === 'video') return openWindow({ id, title: item.name + ' - Movies & TV', icon: ICONS.video, w: 720, h: 460, build: (b) => {
      b.classList.add('viewer'); b.append(html`<video src="${item.src}" controls autoplay playsinline></video>`);
      return () => b.querySelector('video').pause();
    } });
  }

  function openExplorer(rootNode, id) {
    return openWindow({ id: 'explorer:' + id, title: rootNode.name, icon: ICONS.folder, w: 780, h: 470, build: (b, win) => {
      b.classList.add('explorer');
      let path = [rootNode], fwd = [];
      b.append(html`
        <div class="ex-tabs"><b>File</b><span>Home</span><span>Share</span><span>View</span></div>
        <div class="ex-bar"><button data-n="back">&#8592;</button><button data-n="fwd">&#8594;</button><button data-n="up">&#8593;</button>
          <div class="ex-addr"></div><div class="ex-search">${ICONS.search}<span></span></div></div>
        <div class="ex-main"><div class="ex-nav"></div><div class="ex-files"></div></div>
        <div class="ex-status"></div>`);
      const files = b.querySelector('.ex-files'), addr = b.querySelector('.ex-addr');
      b.querySelector('.ex-nav').append(...['Quick access', 'Desktop', 'Documents', rootNode.name, 'This PC', 'Network']
        .map((n, i) => html`<div class="${i === 3 ? 'sel' : ''}">${i === 0 ? '★' : ''}<i>${i === 4 ? ICONS.pc : i ? ICONS.folder : ''}</i>${n}</div>`));
      const render = () => {
        const node = path[path.length - 1];
        win.setTitle(node.name);
        addr.replaceChildren(html`<i>${ICONS.folder}</i>`, ...['This PC', 'Documents', ...path.map((p) => p.name)].flatMap((n, i) => i ? [html` <em>&rsaquo;</em> `, n] : [n]));
        b.querySelector('.ex-search span').textContent = 'Search ' + node.name;
        b.querySelector('[data-n=back]').disabled = path.length < 2;
        b.querySelector('[data-n=up]').disabled = path.length < 2;
        b.querySelector('[data-n=fwd]').disabled = !fwd.length;
        files.replaceChildren(node.children.length ? '' : html`<div class="ex-empty">This folder is empty.</div>`);
        node.children.forEach((item) => {
          const f = document.createElement('div');
          f.className = 'ex-file';
          const thumb = item.type === 'image' && !item.src.startsWith('data:') ? html`<img class="ex-thumb" loading="lazy" src="${item.src}" alt="">` : iconFor(item);
          f.append(html`<i>${thumb}</i><span>${item.name}</span>`);
          f.addEventListener('click', () => { files.querySelectorAll('.sel').forEach((s) => s.classList.remove('sel')); f.classList.add('sel'); });
          onOpen(f, () => { if (item.type === 'folder') { path.push(item); fwd = []; render(); } else openItem(item); });
          files.appendChild(f);
        });
        b.querySelector('.ex-status').textContent = `${node.children.length} item${node.children.length === 1 ? '' : 's'}`;
      };
      b.querySelector('.ex-bar').addEventListener('click', (e) => {
        const n = e.target.dataset.n;
        if ((n === 'back' || n === 'up') && path.length > 1) { fwd.push(path.pop()); render(); }
        if (n === 'fwd' && fwd.length) { path.push(fwd.pop()); render(); }
      });
      render();
    } });
  }

  function buildResume(b) {
    b.classList.add('resume');
    const r = resume;
    const li = (x) => html`<li>${x}</li>`;
    b.append(html`
      <div class="rs-bar"><span>Jerry_Yu_CV.pdf</span><span class="rs-sp"></span><span>1 / 1</span><span class="rs-sp"></span>
        <button data-a="print">Print</button>${r.pdf ? html`<a href="${r.pdf}" download>Download</a>` : ''}</div>
      <div class="rs-scroll"><article class="rs-page">
        <h1>${r.name}</h1>
        ${r.title ? html`<div class="rs-title">${r.title}</div>` : ''}
        <div class="rs-contact">${r.contact.join('  |  ')}</div>
        ${r.summary ? html`<p class="rs-sum">${r.summary}</p>` : ''}
        ${r.sections.map((s) => html`<h2>${s.heading}</h2>
          ${s.para ? html`<p>${s.para}</p>` : ''}
          ${(s.items || []).map((it) => html`<div class="rs-item">
            <div class="rs-row"><b>${it.title}</b><b>${it.place}</b></div>
            <div class="rs-row"><i>${it.sub}</i><span>${it.meta}</span></div>
            <ul>${it.bullets.map(li)}</ul></div>`)}
          ${(s.notes || []).map(([k, v]) => html`<p><b>${k}:</b> ${v}</p>`)}
          ${s.lines ? html`<ul>${s.lines.map(([k, v]) => html`<li><b>${k}:</b> ${v}</li>`)}</ul>` : ''}
          ${s.bullets ? html`<ul>${s.bullets.map(li)}</ul>` : ''}`)}
      </article></div>`);
    b.querySelector('[data-a=print]').addEventListener('click', () => {
      const w = window.open('', '_blank');           // same-origin blank page, styled by a self-hosted sheet
      if (!w) return;
      w.document.title = r.name + ' - CV';
      const css = w.document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('css/print.css', location.href).href;
      css.onload = () => w.print();
      w.document.head.append(css);
      w.document.body.append(w.document.importNode(b.querySelector('.rs-page'), true));
    });
  }

  // ------------------------------------------- Clip Studio Paint-style app
  // Pointer positions come from screenPoint (desktop pixels), so drawing works in 3D perspective.
  const offsetIn = (el) => { let x = 0, y = 0; for (let n = el; n && n !== root; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x, y }; };
  function buildPaint(b) {
    b.classList.add('csp');
    const colors = ['#111111', '#ffffff', '#e8384f', '#ff9a3c', '#ffd23c', '#4cd47a', '#2fb8ff', '#3c5bff', '#a259ff', '#ff5fc8', '#8a5a3c', '#7a8494'];
    b.append(html`
      <div class="csp-menu"><span>File</span><span>Edit</span><span>Animation</span><span>Layer</span><span>Select</span><span>View</span><span>Filter</span><span>Window</span><span>Help</span></div>
      <div class="csp-main">
        <div class="csp-tools">
          <button data-t="pen" class="on" title="G-pen">&#9998;</button>
          <button data-t="brush" title="Soft brush">&#10047;</button>
          <button data-t="eraser" title="Eraser">&#9003;</button>
          <button data-t="clear" title="Clear canvas">&#10227;</button>
        </div>
        <div class="csp-col">
          <div class="csp-head">Color</div><div class="csp-swatches">${colors.map((c, i) => html`<i data-c="${c}" class="${i ? '' : 'on'}"></i>`)}</div>
          <div class="csp-head">Brush size <b class="csp-sz">6</b></div><input class="csp-range" type="range" min="1" max="60" value="6">
        </div>
        <div class="csp-work"><canvas width="560" height="400"></canvas></div>
        <div class="csp-col csp-layers"><div class="csp-head">Layer</div><div class="csp-layer on">&#128065; Layer 1</div><div class="csp-layer">&#128065; Paper</div></div>
      </div>
      <div class="csp-status">Untitled.clip &nbsp;·&nbsp; 560 × 400 px &nbsp;·&nbsp; 100%</div>`);
    b.querySelectorAll('.csp-swatches i').forEach((x) => { x.style.background = x.dataset.c; });   // CSSOM, allowed by the CSP
    const cv = b.querySelector('canvas'), ctx = cv.getContext('2d');
    let tool = 'pen', color = colors[0], size = 6, last = null;
    ctx.lineCap = ctx.lineJoin = 'round';
    b.querySelector('.csp-tools').addEventListener('click', (e) => {
      const t = e.target.closest('button')?.dataset.t; if (!t) return;
      if (t === 'clear') { ctx.clearRect(0, 0, cv.width, cv.height); return; }
      tool = t; b.querySelectorAll('.csp-tools button').forEach((x) => x.classList.toggle('on', x.dataset.t === t));
    });
    b.querySelector('.csp-swatches').addEventListener('click', (e) => {
      const c = e.target.dataset.c; if (!c) return;
      color = c; if (tool === 'eraser') b.querySelector('[data-t=pen]').click();
      b.querySelectorAll('.csp-swatches i').forEach((x) => x.classList.toggle('on', x === e.target));
    });
    b.querySelector('.csp-range').addEventListener('input', (e) => { size = +e.target.value; b.querySelector('.csp-sz').textContent = size; });
    const pos = (e) => { const p = local(e), o = offsetIn(cv); return { x: (p.x - o.x) * cv.width / cv.offsetWidth, y: (p.y - o.y) * cv.height / cv.offsetHeight }; };
    const stroke = (a, c) => {
      ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
      ctx.globalAlpha = tool === 'brush' ? 0.25 : 1;
      ctx.strokeStyle = color; ctx.lineWidth = tool === 'brush' ? size * 2.2 : tool === 'eraser' ? size * 2 : size;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x + 0.01, c.y); ctx.stroke();
    };
    const move = (e) => { if (!last) return; const p = pos(e); stroke(last, p); last = p; };
    const up = () => { last = null; };
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); last = pos(e); stroke(last, last); });
    addEventListener('pointermove', move); addEventListener('pointerup', up);
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  }

  // ------------------------------------------------- web browser (LinkedIn)
  // LinkedIn refuses to be shown inside other websites (X-Frame-Options), so the browser
  // shows a profile preview built from the CV, with a button that opens the real page.
  function buildBrowser(b) {
    b.classList.add('browser');
    const shortUrl = linkedinUrl.replace(/^https?:\/\//, '');
    b.append(html`
      <div class="br-tabs"><div class="br-tab"><i>${ICONS.browser}</i>Jerry Yu | LinkedIn<span>&#10005;</span></div><div class="br-new">+</div></div>
      <div class="br-bar"><button>&#8592;</button><button>&#8594;</button><button data-a="reload">&#10227;</button>
        <div class="br-addr"><span class="br-lock">&#128274;</span>${shortUrl}</div><button data-a="open" title="Open in a new tab">&#8599;</button></div>
      <div class="br-page"><div class="li-wrap">
        <div class="li-card">
          <div class="li-banner"></div>
          <div class="li-avatar">JY</div>
          <div class="li-body">
            <h1>Jerry Yu</h1>
            <div class="li-head">B.S. Biology student, Minor in Bioinformatics · UC Santa Cruz · Independent 2D animator</div>
            <div class="li-loc">Santa Cruz, California</div>
            <button class="li-btn" data-a="open">View full profile on LinkedIn &#8599;</button>
          </div>
        </div>
        <div class="li-card li-sec"><h2>About</h2><p>${resume.sections.find((s) => s.heading === 'Research Interests')?.para || ''}</p></div>
        <div class="li-card li-sec"><h2>Experience</h2>
          <div class="li-row"><b>Independent 2D Animator</b><span>2024 – Present · Santa Cruz, CA</span></div>
          <div class="li-row"><b>Digital Artist</b><span>2020 – Present · Independent</span></div>
          <div class="li-row"><b>Youth Swim Instructor</b><span>Almaden Valley Athletic Club · 2023 – 2024</span></div></div>
        <div class="li-card li-sec"><h2>Education</h2>
          <div class="li-row"><b>University of California, Santa Cruz</b><span>B.S. Biology, Minor in Bioinformatics · 2025 – 2029</span></div></div>
        <p class="li-note">Preview inside the desktop. LinkedIn only shows profiles on its own site, so the button opens it in a new tab.</p>
      </div></div>`);
    b.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'open') window.open(linkedinUrl, '_blank', 'noopener,noreferrer');
      if (a === 'reload') { const p = b.querySelector('.br-page'); p.style.opacity = 0.3; setTimeout(() => { p.style.opacity = ''; }, 250); }
    });
  }

  // ------------------------------------------------- Below the Iceberg (game)
  // The game is part of this same website, so it runs live inside the window.
  const GAME_URL = '../below-the-iceberg/play/';
  function buildGame(b) {
    b.classList.add('gamewin');
    b.append(html`<div class="rs-bar"><span>Below the Iceberg: dive for rare answers</span><span class="rs-sp"></span>
      <button data-a="restart">Restart</button><a href="${GAME_URL}" target="_blank" rel="noopener noreferrer">Open full screen</a></div>
      <iframe src="${GAME_URL}" title="Below the Iceberg game" allow="fullscreen"></iframe>`);
    const fr = b.querySelector('iframe');
    b.querySelector('[data-a=restart]').addEventListener('click', () => { fr.src = GAME_URL; });
  }

  // -------------------------------------------------- desktop icons + start
  const shortcuts = [
    { name: 'This PC', icon: ICONS.pc, run: apps.pc },
    { name: 'Recycle Bin', icon: ICONS.bin, run: apps.bin },
    { name: 'Short Concept Film Reel', icon: ICONS.reel, run: apps.reel, pin: 'reel' },
    { name: 'Academic Papers', icon: ICONS.folder, run: apps.papers, pin: 'explorer:papers' },
    { name: 'CV', icon: ICONS.resume, run: apps.resume, pin: 'resume' },
    { name: 'Art Portfolio', icon: ICONS.image, run: apps.art },
    { name: 'Clip Studio Paint', icon: ICONS.paint, run: apps.paint, pin: 'paint' },
    { name: 'LinkedIn', icon: ICONS.browser, run: apps.browser, pin: 'browser' },
    { name: 'Below the Iceberg', icon: ICONS.game, run: apps.game, pin: 'game' },
    { name: 'My Portfolio', icon: ICONS.folder, run: apps.portfolio },
  ];
  const iconsEl = $('.desktop-icons');
  shortcuts.forEach((s) => {
    const d = document.createElement('div');
    d.className = 'd-icon'; d.append(html`<i>${s.icon}</i><span>${s.name}</span>`);
    d.addEventListener('click', (e) => { e.stopPropagation(); iconsEl.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); d.classList.add('sel'); });
    onOpen(d, s.run);
    iconsEl.appendChild(d);
  });
  root.addEventListener('click', (e) => {
    if (!e.target.closest('.d-icon')) iconsEl.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel'));
    if (!e.target.closest('.start-menu') && !e.target.closest('.tb-start')) startMenu.classList.remove('open');
  });

  // pinned taskbar buttons (shown while the app is closed)
  const pins = shortcuts.filter((s) => s.pin).map((s) => {
    const p = document.createElement('button');
    p.className = 'tb-app pinned'; p.append(html`${s.icon}`); p.title = s.name;
    p.addEventListener('click', s.run);
    $('.taskbar').insertBefore(p, tbApps);
    return { el: p, id: s.pin };
  });
  function refreshPins() { pins.forEach((p) => { p.el.style.display = wins.has(p.id) ? 'none' : ''; }); }

  // start menu
  $('.tb-start').addEventListener('click', () => startMenu.classList.toggle('open'));
  shortcuts.forEach((s, i) => {
    const li = document.createElement('div'); li.className = 'sm-item'; li.append(html`<i>${s.icon}</i>${s.name}`);
    li.addEventListener('click', () => { startMenu.classList.remove('open'); s.run(); });
    $('.sm-list').appendChild(li);
    if (s.pin) {
      const t = document.createElement('div'); t.className = 'sm-tile' + (s.pin === 'reel' ? ' wide' : ''); t.append(html`<i>${s.icon}</i><span>${s.name}</span>`);
      t.addEventListener('click', () => { startMenu.classList.remove('open'); s.run(); });
      $('.sm-grid').appendChild(t);
    }
  });
  $('[data-power]').addEventListener('click', () => { startMenu.classList.remove('open'); [...wins.values()].forEach(close); boot(); });
  $('.tb-peek').addEventListener('click', () => wins.forEach((w) => w.el.classList.add('minimized')));

  // clock
  const tick = () => {
    const d = new Date();
    $('.tb-time').textContent = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    $('.tb-date').textContent = d.toLocaleDateString('en-US');
  };
  tick(); setInterval(tick, 10000);

  // boot sequence, then auto-launch the reel
  let bootTimer = 0;
  function boot(ms = 3200) {
    const b = $('.boot');
    clearTimeout(bootTimer);
    b.style.transition = 'none'; b.classList.remove('done'); void b.offsetWidth; b.style.transition = '';
    bootTimer = setTimeout(() => b.classList.add('done'), ms);
  }
  root.boot = boot;
  boot();

  return root;
}
