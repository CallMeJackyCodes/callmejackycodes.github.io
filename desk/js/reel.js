// "Short Concept Film Reel": plays short clips in a random order, glitching between them.
import { clips } from './content.js';
import { html } from './dom.js';

function shuffle(n, avoidFirst) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if (n > 1 && a[0] === avoidFirst) [a[0], a[n - 1]] = [a[n - 1], a[0]];   // never repeat a clip back-to-back
  return a;
}
const pad = (n) => String(n + 1).padStart(2, '0');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function buildReel(body) {
  body.classList.add('reel');
  body.append(html`
    <div class="reel-stage">
      <video playsinline muted preload="auto"></video>
      <canvas width="640" height="360"></canvas>
      <div class="reel-scan"></div>
      <div class="reel-tag"></div>
    </div>
    <div class="reel-bar">
      <button data-a="pause" title="Play / pause">&#10074;&#10074;</button>
      <button data-a="next" title="Glitch to next clip">&#9654;&#9654;</button>
      <button data-a="mute" title="Sound">&#128263;</button>
      <span class="reel-now"></span>
      <span class="reel-queue"></span>
    </div>`);
  const video = body.querySelector('video'), cv = body.querySelector('canvas'), ctx = cv.getContext('2d');
  const tag = body.querySelector('.reel-tag'), now = body.querySelector('.reel-now'), queue = body.querySelector('.reel-queue');
  const stage = body.querySelector('.reel-stage');
  const W = cv.width, H = cv.height;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const base = mk(), red = mk(), cyan = mk();
  const bctx = base.getContext('2d'), rctx = red.getContext('2d'), cctx = cyan.getContext('2d');
  const preloader = document.createElement('video'); preloader.muted = true; preloader.preload = 'auto';

  let order = shuffle(clips.length, -1), idx = 0, alive = true, switching = false;
  let glitchUntil = 0, glitchPower = 0, raf = 0, microTimer = 0;

  function channel(c, color) {
    c.globalCompositeOperation = 'source-over'; c.drawImage(base, 0, 0);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = color; c.fillRect(0, 0, W, H);
  }
  function drawGlitch() {
    if (!alive) return;
    const left = glitchUntil - performance.now();
    if (left <= 0) { cv.style.opacity = 0; stage.classList.remove('glitching'); raf = 0; return; }
    const p = glitchPower * (0.5 + Math.random() * 0.5);
    if (video.readyState >= 2) bctx.drawImage(video, 0, 0, W, H);       // else keep last good frame
    channel(rctx, '#ff0000'); channel(cctx, '#00ffff');
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';                           // RGB split
    const dx = (Math.random() - 0.5) * 60 * p;
    ctx.drawImage(red, dx, (Math.random() - 0.5) * 6 * p);
    ctx.drawImage(cyan, -dx, 0);
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0, n = 4 + Math.floor(p * 12); i < n; i++) {           // torn horizontal slices
      const y = Math.random() * H, h = 2 + Math.random() * H * 0.14;
      ctx.drawImage(cv, 0, y, W, h, (Math.random() - 0.5) * 220 * p, y, W, h);
    }
    for (let i = 0; i < 3; i++) {                                        // colour blocks
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = ['#ff00c8', '#00fff0', '#fff200'][Math.floor(Math.random() * 3)];
      if (Math.random() < p) ctx.fillRect(Math.random() * W, Math.random() * H, Math.random() * W * 0.5, Math.random() * 40);
    }
    if (Math.random() < p * 0.25) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }   // inverted frame
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 40; i++) {                                       // static
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.35})`;
      ctx.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 50, 1);
    }
    raf = requestAnimationFrame(drawGlitch);
  }
  function glitch(ms, power) {
    glitchUntil = performance.now() + ms; glitchPower = power;
    cv.style.opacity = 1; stage.classList.add('glitching');
    if (!raf) raf = requestAnimationFrame(drawGlitch);
  }
  function label() {
    now.textContent = `CLIP ${pad(order[idx])} / ${String(clips.length).padStart(2, '0')}`;
    const up = []; for (let i = 1; i <= 5; i++) up.push(i + idx < order.length ? pad(order[idx + i]) : '??');
    queue.textContent = 'shuffle  ▸ ' + up.join(' ▸ ');
    tag.textContent = `CH ${pad(order[idx])}`; tag.classList.remove('show'); void tag.offsetWidth; tag.classList.add('show');
    const nxt = idx + 1 < order.length ? order[idx + 1] : null;
    if (nxt !== null) preloader.src = clips[nxt];
  }
  async function load() {
    video.src = clips[order[idx]];
    label();
    try { await video.play(); } catch (e) { /* autoplay blocked until first click */ }
  }
  async function next() {
    if (switching || !alive) return;
    switching = true;
    glitch(700, 1);
    await wait(260);
    if (!alive) return;
    idx++;
    if (idx >= order.length) { order = shuffle(clips.length, order[order.length - 1]); idx = 0; }   // new random order each pass
    await load();
    await wait(220);
    switching = false;
  }
  function micro() {                                   // little signal hiccups mid-clip
    if (!alive) return;
    if (!switching && !video.paused) glitch(90 + Math.random() * 120, 0.35);
    microTimer = setTimeout(micro, 1800 + Math.random() * 3200);
  }

  video.addEventListener('ended', next);
  video.addEventListener('error', next);
  body.querySelector('.reel-bar').addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'next') next();
    if (a === 'pause') { video.paused ? video.play() : video.pause(); e.target.closest('button').textContent = video.paused ? '▶' : '❚❚'; }
    if (a === 'mute') { video.muted = !video.muted; e.target.closest('button').textContent = video.muted ? '\u{1F507}' : '\u{1F50A}'; }
  });
  stage.addEventListener('click', next);

  glitch(500, 1);
  load();
  microTimer = setTimeout(micro, 2500);

  return () => {                                       // called when the window is closed
    alive = false; clearTimeout(microTimer); cancelAnimationFrame(raf);
    video.pause(); video.removeAttribute('src'); video.load();
    preloader.removeAttribute('src'); preloader.load();
  };
}
