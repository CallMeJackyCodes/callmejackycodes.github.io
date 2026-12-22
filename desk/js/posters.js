// Three original typographic fan posters for games I love (Subnautica, Genshin Impact, Elden Ring).
// Drawn from scratch on a canvas: mood, palette and an original title treatment only. No official key art,
// logos or characters; the game names are trademarks of their owners (see desk/CREDITS.md).

const W = 600, H = 900;
function mk() { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; }
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// letter-spaced text (canvas letterSpacing isn't everywhere yet)
function spaced(g, text, x, y, spacing, align = 'center') {
  const widths = [...text].map((ch) => g.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (text.length - 1);
  let cx = align === 'center' ? x - total / 2 : x;
  const prev = g.textAlign; g.textAlign = 'left';
  [...text].forEach((ch, i) => { g.fillText(ch, cx, y); cx += widths[i] + spacing; });
  g.textAlign = prev;
  return total;
}
function strokeSpaced(g, text, x, y, spacing) {
  const widths = [...text].map((ch) => g.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (text.length - 1);
  let cx = x - total / 2; const prev = g.textAlign; g.textAlign = 'left';
  [...text].forEach((ch, i) => { g.strokeText(ch, cx, y); cx += widths[i] + spacing; });
  g.textAlign = prev;
}
// fine paper grain so the print doesn't look like a flat screen
function grain(g, amount = 10, seed = 7) {
  const r = rng(seed), img = g.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amount; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}
const SANS = '"Segoe UI", "Inter", "Helvetica Neue", Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", "DejaVu Serif", serif';

// ---- Subnautica: an alien ocean seen from below the surface -----------------------------------------------
export function subnauticaPoster() {
  const [c, g] = mk(), r = rng(11);
  const sea = g.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, '#7fe3ec'); sea.addColorStop(0.12, '#2ab3c9'); sea.addColorStop(0.42, '#0b5f86'); sea.addColorStop(0.75, '#062a4c'); sea.addColorStop(1, '#020c1c');
  g.fillStyle = sea; g.fillRect(0, 0, W, H);
  // the surface overhead: bright caustic ripples
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++) {
    const y = r() * 80, x = r() * W, w = 30 + r() * 90;
    g.strokeStyle = `rgba(220,255,255,${0.08 + r() * 0.18})`; g.lineWidth = 1 + r() * 2.5;
    g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y + (r() - 0.5) * 16, x + w / 2, y + (r() - 0.5) * 6); g.stroke();
  }
  // god rays fanning down from the surface
  for (let i = 0; i < 9; i++) {
    const x0 = 60 + r() * 480, spread = 40 + r() * 70, lean = (x0 - W / 2) * 0.35 + (r() - 0.5) * 60, len = 520 + r() * 320;
    const ray = g.createLinearGradient(0, 0, 0, len); ray.addColorStop(0, `rgba(200,255,250,${0.16 + r() * 0.12})`); ray.addColorStop(1, 'rgba(120,220,255,0)');
    g.fillStyle = ray; g.beginPath(); g.moveTo(x0 - 6, 0); g.lineTo(x0 + 6 + r() * 14, 0); g.lineTo(x0 + lean + spread, len); g.lineTo(x0 + lean - spread * 0.4, len); g.closePath(); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  // far reef silhouettes, layered by depth
  const ridge = (y0, amp, col, seed) => {
    const rr = rng(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) g.lineTo(x, y0 - Math.sin(x * 0.012 + seed) * amp - rr() * amp * 0.5);
    g.lineTo(W, H); g.fill();
  };
  ridge(690, 40, '#06395a', 3); ridge(760, 34, '#042840', 5); ridge(820, 26, '#021a2c', 9);
  // tall kelp-like stalks swaying
  for (let i = 0; i < 7; i++) {
    const x = 30 + r() * 540, h = 200 + r() * 260, sw = (r() - 0.5) * 80;
    g.strokeStyle = 'rgba(4,40,52,0.9)'; g.lineWidth = 5 + r() * 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, H); g.bezierCurveTo(x + sw, H - h * 0.4, x - sw, H - h * 0.7, x + sw * 0.5, H - h); g.stroke();
  }
  // bioluminescent flora: glowing bulbs and fans on the seabed
  const glow = (x, y, rad, col) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, col); gr.addColorStop(0.35, col.replace(/[\d.]+\)$/, '0.35)')); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  };
  g.globalCompositeOperation = 'lighter';
  const cols = ['rgba(80,255,220,1)', 'rgba(255,90,210,1)', 'rgba(140,255,120,1)', 'rgba(120,170,255,1)'];
  for (let i = 0; i < 26; i++) {
    const x = r() * W, base = 830 + r() * 70, h = 30 + r() * 110, col = cols[Math.floor(r() * cols.length)];
    g.strokeStyle = col.replace(/[\d.]+\)$/, '0.55)'); g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + (r() - 0.5) * 30, base - h * 0.6, x + (r() - 0.5) * 20, base - h); g.stroke();
    glow(x, base - h, 10 + r() * 16, col.replace(/[\d.]+\)$/, '0.9)'));
  }
  // drifting spores
  for (let i = 0; i < 90; i++) glow(r() * W, 380 + r() * 500, 1.5 + r() * 3.5, `rgba(150,255,230,${0.3 + r() * 0.5})`);
  g.globalCompositeOperation = 'source-over';
  // bubbles rising
  for (let i = 0; i < 60; i++) {
    const x = 380 + (r() - 0.5) * 220 + Math.sin(i) * 20, y = 360 + r() * 420, rad = 1.5 + r() * 6;
    g.strokeStyle = `rgba(220,255,255,${0.35 + r() * 0.4})`; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, rad, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(x - rad * 0.35, y - rad * 0.35, rad * 0.25, 0, 7); g.fill();
  }
  // title: wide, airy capitals with a soft glow
  g.textAlign = 'center'; g.fillStyle = '#eafcff'; g.shadowColor = 'rgba(160,255,250,.8)'; g.shadowBlur = 18;
  g.font = `200 50px ${SANS}`; spaced(g, 'SUBNAUTICA', W / 2, 250, 15);
  g.shadowBlur = 0;
  g.fillStyle = 'rgba(220,250,255,.75)'; g.fillRect(W / 2 - 150, 278, 300, 1.5);
  g.font = `300 15px ${SANS}`; spaced(g, 'DESCEND  ·  SURVIVE  ·  DISCOVER', W / 2, 310, 4);
  g.font = `300 12px ${SANS}`; g.fillStyle = 'rgba(200,240,255,.55)'; spaced(g, 'DEPTH 0412 M', W / 2, 862, 6);
  grain(g, 9, 3);
  return c;
}

// ---- Genshin Impact: a bright fantasy sky with floating islands and wind -----------------------------------
export function genshinPoster() {
  const [c, g] = mk(), r = rng(23);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#4f9fe0'); sky.addColorStop(0.45, '#9fd4f2'); sky.addColorStop(0.78, '#fbe9c8'); sky.addColorStop(1, '#f6cf8e');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // sun glow behind the islands
  const sun = g.createRadialGradient(410, 520, 0, 410, 520, 360); sun.addColorStop(0, 'rgba(255,246,214,.95)'); sun.addColorStop(0.3, 'rgba(255,226,160,.45)'); sun.addColorStop(1, 'rgba(255,220,150,0)');
  g.fillStyle = sun; g.fillRect(0, 0, W, H);
  // soft clouds
  const cloud = (x, y, s, a) => { for (let k = 0; k < 7; k++) { const cx = x + (k - 3) * 28 * s, cy = y + Math.sin(k * 1.7) * 8 * s, rad = (34 + Math.cos(k * 2.1) * 12) * s; const cg = g.createRadialGradient(cx, cy, 0, cx, cy, rad); cg.addColorStop(0, `rgba(255,255,255,${a})`); cg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.fill(); } };
  cloud(140, 620, 1.6, 0.8); cloud(470, 700, 1.9, 0.75); cloud(300, 780, 2.4, 0.9); cloud(520, 330, 0.9, 0.5); cloud(90, 380, 0.8, 0.45);
  // floating islands: rocky inverted cones with grassy tops, a waterfall off the big one
  const island = (x, y, w, h, seed) => {
    const rr = rng(seed);
    const rock = g.createLinearGradient(0, y, 0, y + h); rock.addColorStop(0, '#8b7a66'); rock.addColorStop(1, '#4a4a5e');
    g.fillStyle = rock; g.beginPath(); g.moveTo(x - w / 2, y);
    for (let k = 0; k <= 8; k++) { const t = k / 8; g.lineTo(x - w / 2 + w * t + (rr() - 0.5) * w * 0.05, y + Math.sin(t * Math.PI) * h * (0.8 + rr() * 0.3)); }
    g.lineTo(x + w / 2, y); g.closePath(); g.fill();
    g.fillStyle = '#5faa52'; g.beginPath(); g.ellipse(x, y, w / 2 + 4, h * 0.09 + 5, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#7cc864'; g.beginPath(); g.ellipse(x - w * 0.08, y - 2, w * 0.36, h * 0.06 + 3, 0, Math.PI, 0); g.fill();
    for (let k = 0; k < Math.round(w / 40); k++) {                       // little round trees
      const tx = x - w * 0.4 + rr() * w * 0.8, ts = 6 + rr() * 9;
      g.fillStyle = '#3d7a3e'; g.beginPath(); g.arc(tx, y - ts * 0.9, ts, 0, 7); g.fill();
      g.fillStyle = '#5c9d4c'; g.beginPath(); g.arc(tx - ts * 0.3, y - ts * 1.15, ts * 0.55, 0, 7); g.fill();
    }
  };
  island(420, 520, 220, 170, 4);
  { const wf = g.createLinearGradient(0, 520, 0, 760); wf.addColorStop(0, 'rgba(235,250,255,.9)'); wf.addColorStop(1, 'rgba(235,250,255,0)'); g.fillStyle = wf; g.fillRect(482, 518, 7, 240); }
  island(150, 470, 120, 90, 9); island(270, 640, 80, 60, 13); island(530, 360, 60, 44, 17);
  // wind swirls: tapered golden-white spirals
  const swirl = (cx, cy, R, turns, rot, col, wdt) => {
    const steps = 90;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps, t1 = (i + 1) / steps, a0 = rot + t0 * turns * Math.PI * 2, a1 = rot + t1 * turns * Math.PI * 2, r0 = R * (1 - t0 * 0.8), r1 = R * (1 - t1 * 0.8);
      g.strokeStyle = col; g.lineWidth = wdt * Math.sin(t0 * Math.PI) + 0.3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx + Math.cos(a0) * r0 * 1.6, cy + Math.sin(a0) * r0); g.lineTo(cx + Math.cos(a1) * r1 * 1.6, cy + Math.sin(a1) * r1); g.stroke();
    }
  };
  swirl(180, 560, 70, 1.3, 0.4, 'rgba(255,255,255,.75)', 4); swirl(470, 430, 50, 1.2, 2.6, 'rgba(255,236,180,.8)', 3.2); swirl(330, 720, 90, 1.1, 1.2, 'rgba(255,255,255,.6)', 3.5);
  for (let i = 0; i < 4; i++) { const y = 600 + i * 22; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(30 + i * 30, y); g.bezierCurveTo(200, y - 40, 300, y + 30, 560 - i * 20, y - 30); g.stroke(); }
  // soft gold sparkles
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = 330 + r() * 520, s = 1 + r() * 4;
    g.fillStyle = `rgba(255,220,140,${0.3 + r() * 0.6})`; g.beginPath(); g.moveTo(x, y - s * 2); g.lineTo(x + s * 0.5, y); g.lineTo(x, y + s * 2); g.lineTo(x - s * 0.5, y); g.closePath(); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  // title: elegant serif, gold on a pale band, an ornamental rule with a four-point star
  const band = g.createLinearGradient(0, 120, 0, 330); band.addColorStop(0, 'rgba(255,255,255,0)'); band.addColorStop(0.5, 'rgba(255,255,255,.35)'); band.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = band; g.fillRect(0, 120, W, 210);
  const gold = g.createLinearGradient(0, 160, 0, 300); gold.addColorStop(0, '#fff3c4'); gold.addColorStop(0.5, '#e0b24f'); gold.addColorStop(1, '#a8761f');
  g.textAlign = 'center'; g.shadowColor = 'rgba(60,40,10,.35)'; g.shadowBlur = 6; g.shadowOffsetY = 2;
  g.fillStyle = gold; g.font = `italic 400 80px ${SERIF}`; spaced(g, 'Genshin', W / 2, 228, 4);
  g.font = `400 30px ${SERIF}`; spaced(g, 'IMPACT', W / 2, 284, 22);
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.strokeStyle = '#c99a3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(140, 306); g.lineTo(282, 306); g.moveTo(318, 306); g.lineTo(460, 306); g.stroke();
  g.fillStyle = '#e8bf5c'; g.beginPath(); g.moveTo(300, 292); g.lineTo(305, 306); g.lineTo(300, 320); g.lineTo(295, 306); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(286, 306); g.lineTo(300, 302); g.lineTo(314, 306); g.lineTo(300, 310); g.closePath(); g.fill();
  g.fillStyle = 'rgba(90,70,40,.7)'; g.font = `italic 15px ${SERIF}`; spaced(g, 'where the wind carries you', W / 2, 866, 2);
  grain(g, 8, 5);
  return c;
}

// ---- Elden Ring: dark umber and gold, a great ring of light over a lone tree ------------------------------
export function eldenPoster() {
  const [c, g] = mk(), r = rng(37);
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#120c07'); bg.addColorStop(0.5, '#2a1b0e'); bg.addColorStop(0.78, '#3b2714'); bg.addColorStop(1, '#140d07');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const CX = W / 2, CY = 430, R = 190;
  // the halo of the ring
  const halo = g.createRadialGradient(CX, CY, R * 0.4, CX, CY, R * 1.9); halo.addColorStop(0, 'rgba(255,200,90,0.0)'); halo.addColorStop(0.45, 'rgba(255,190,80,0.28)'); halo.addColorStop(1, 'rgba(255,170,60,0)');
  g.fillStyle = halo; g.fillRect(0, 0, W, H);
  // dust motes / embers drifting up
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 160; i++) { const x = r() * W, y = 250 + r() * (H - 250), s = 0.6 + r() * 1.8; g.fillStyle = `rgba(255,${180 + r() * 60},${90 + r() * 60},${0.15 + r() * 0.5})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  // the great ring: a thick luminous band plus thin concentric arcs
  g.shadowColor = 'rgba(255,200,90,1)'; g.shadowBlur = 40;
  g.strokeStyle = 'rgba(255,214,120,0.95)'; g.lineWidth = 7; g.beginPath(); g.arc(CX, CY, R, 0, Math.PI * 2); g.stroke();
  g.shadowBlur = 16; g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,226,160,0.8)';
  g.beginPath(); g.arc(CX, CY, R + 18, -2.6, -0.5); g.stroke();
  g.beginPath(); g.arc(CX, CY, R - 20, 0.9, 2.3); g.stroke();
  g.beginPath(); g.arc(CX, CY, R + 34, 0.4, 1.1); g.stroke();
  g.shadowBlur = 0;
  // light pouring down from the ring
  const beam = g.createLinearGradient(0, CY, 0, 760); beam.addColorStop(0, 'rgba(255,205,110,.35)'); beam.addColorStop(1, 'rgba(255,205,110,0)');
  g.fillStyle = beam; g.beginPath(); g.moveTo(CX - 40, CY); g.lineTo(CX + 40, CY); g.lineTo(CX + 140, 760); g.lineTo(CX - 140, 760); g.closePath(); g.fill();
  g.globalCompositeOperation = 'source-over';
  // horizon: rolling dark hills
  const hill = (y0, amp, col, seed) => { const rr = rng(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 15) g.lineTo(x, y0 - Math.sin(x * 0.008 + seed) * amp - rr() * 6); g.lineTo(W, H); g.fill(); };
  hill(700, 30, '#22160b', 2); hill(745, 22, '#150e07', 6);
  // a lone tree on the crest, wind-bent, its crown lit from behind
  const TX = CX + 10, TY = 712;
  g.strokeStyle = '#0c0805'; g.lineCap = 'round';
  const branch = (x, y, ang, len, w, depth) => {
    if (depth === 0 || len < 4) return;
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    branch(x2, y2, ang - 0.35 - r() * 0.25, len * (0.68 + r() * 0.1), w * 0.68, depth - 1);
    branch(x2, y2, ang + 0.3 + r() * 0.25, len * (0.66 + r() * 0.1), w * 0.66, depth - 1);
  };
  branch(TX, TY, -Math.PI / 2 - 0.06, 62, 9, 8);
  g.fillStyle = '#0c0805'; g.beginPath(); g.ellipse(TX, TY + 2, 34, 6, 0, 0, 7); g.fill();
  // title: engraved serif. Dark cut, light bevel, gold face
  g.textAlign = "center"; g.font = `400 56px ${SERIF}`;
  const face = g.createLinearGradient(0, 120, 0, 175); face.addColorStop(0, '#f7e2a6'); face.addColorStop(0.55, '#c89b48'); face.addColorStop(1, '#7d5a22');
  g.fillStyle = 'rgba(0,0,0,.85)'; spaced(g, "ELDEN RING", CX + 2, 170, 10);
  g.fillStyle = 'rgba(255,236,190,.35)'; spaced(g, "ELDEN RING", CX - 1, 167, 10);
  g.fillStyle = face; spaced(g, "ELDEN RING", CX, 168, 10);
  g.strokeStyle = 'rgba(60,40,15,.6)'; g.lineWidth = 0.8; strokeSpaced(g, "ELDEN RING", CX, 168, 10);
  g.strokeStyle = 'rgba(200,160,80,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(120, 196); g.lineTo(480, 196); g.stroke();
  g.fillStyle = 'rgba(214,180,110,.8)'; g.font = `italic 16px ${SERIF}`; spaced(g, 'arise, and seek the light', CX, 226, 3);
  g.fillStyle = 'rgba(200,160,90,.5)'; g.font = `12px ${SERIF}`; spaced(g, 'THE LANDS BETWEEN', CX, 862, 7);
  grain(g, 12, 9);
  return c;
}
