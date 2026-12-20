// Everything here is drawn in code on <canvas>: wallpapers, notebook pages, posters, papers.
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const HAND = '"Segoe Print", "Ink Free", "Bradley Hand", "Comic Sans MS", cursive';

// ---------------------------------------------------------------------------
// Default-style Windows 10 wallpaper for the monitor: glowing window, light rays
// ---------------------------------------------------------------------------
export function win10Wallpaper() {
  const [c, g] = mk(1680, 720);
  const bg = g.createRadialGradient(1060, 360, 30, 1060, 360, 1200);
  bg.addColorStop(0, '#1479e0'); bg.addColorStop(0.4, '#07428f'); bg.addColorStop(1, '#010a22');
  g.fillStyle = bg; g.fillRect(0, 0, 1680, 720);
  g.translate(240, 0);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {                           // light rays fanning out to the left
    const y0 = -260 + i * 150, gr = g.createLinearGradient(800, 360, 0, 360);
    gr.addColorStop(0, 'rgba(90,180,255,.22)'); gr.addColorStop(1, 'rgba(20,80,200,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(790, 300 + i * 14); g.lineTo(-240, y0); g.lineTo(-240, y0 + 90); g.lineTo(790, 312 + i * 14); g.fill();
  }
  const P = (u, v) => [690 + u * 300, 360 + (v - 0.5) * (250 + u * 170)];    // window in perspective
  g.shadowColor = '#49b0ff'; g.shadowBlur = 70;
  for (const [u0, u1] of [[0, 0.475], [0.525, 1]]) for (const [v0, v1] of [[0, 0.475], [0.525, 1]]) {
    const gr = g.createLinearGradient(690, 0, 990, 0); gr.addColorStop(0, '#2f9cff'); gr.addColorStop(1, '#c9ecff');
    g.fillStyle = gr; g.beginPath();
    [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].forEach(([u, v], i) => { const [x, y] = P(u, v); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.fill();
  }
  return c;
}

// ---------------------------------------------------------------------------
// Frutiger-Aero "classic Windows" home screen: blue sky, green hills, mountains,
// glossy bubbles, and an XP-style taskbar. (Original drawing, not the real photo.)
// ---------------------------------------------------------------------------
export function aeroHome() {
  const [c, g] = mk(1280, 720), r = rng(7);
  const sky = g.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, '#0f6fe0'); sky.addColorStop(0.55, '#63b8ff'); sky.addColorStop(1, '#e4f6ff');
  g.fillStyle = sky; g.fillRect(0, 0, 1280, 720);
  const glow = g.createRadialGradient(1040, 90, 0, 1040, 90, 420);
  glow.addColorStop(0, 'rgba(255,255,255,.95)'); glow.addColorStop(0.12, 'rgba(255,255,230,.55)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow; g.fillRect(0, 0, 1280, 720);
  const cloud = (x, y, s) => { for (let i = 0; i < 9; i++) {
    const cx = x + (r() - 0.5) * 220 * s, cy = y + (r() - 0.5) * 40 * s, rad = (40 + r() * 50) * s;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.fill(); } };
  cloud(250, 130, 1.2); cloud(620, 210, 0.9); cloud(900, 300, 0.7); cloud(130, 310, 0.6); cloud(1150, 240, 0.8);
  // distant mountains
  for (const [base, amp, col] of [[400, 90, '#7fb0d8'], [430, 60, '#5d9bbf']]) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 520);
    for (let x = 0; x <= 1280; x += 40) g.lineTo(x, base - amp * Math.abs(Math.sin(x * 0.006 + base)) * (0.5 + r() * 0.5));
    g.lineTo(1280, 520); g.fill();
  }
  // rolling hills
  const hill = (pts, c0, c1) => {
    const gr = g.createLinearGradient(0, 380, 0, 720); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 720); g.lineTo(0, pts[0]);
    g.bezierCurveTo(300, pts[1], 620, pts[2], 900, pts[3]); g.bezierCurveTo(1050, pts[4], 1180, pts[5], 1280, pts[6]); g.lineTo(1280, 720); g.fill();
  };
  hill([470, 380, 400, 470, 500, 470, 440], '#8fe043', '#3fa326');
  hill([560, 520, 420, 520, 580, 600, 560], '#74d62c', '#1f7f1a');
  const sheen = g.createRadialGradient(520, 470, 0, 520, 470, 380);
  sheen.addColorStop(0, 'rgba(230,255,150,.45)'); sheen.addColorStop(1, 'rgba(230,255,150,0)');
  g.fillStyle = sheen; g.fillRect(0, 380, 1280, 340);
  g.strokeStyle = 'rgba(20,90,20,.35)'; g.lineWidth = 1.2;
  for (let i = 0; i < 700; i++) { const x = r() * 1280, y = 610 + r() * 80; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 8, y - 6 - r() * 14); g.stroke(); }
  // aero gloss: ribbon + bubbles
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 26; g.beginPath(); g.moveTo(-20, 330); g.bezierCurveTo(300, 200, 700, 520, 1300, 250); g.stroke();
  g.strokeStyle = 'rgba(160,255,240,.3)'; g.lineWidth = 8; g.beginPath(); g.moveTo(-20, 370); g.bezierCurveTo(320, 250, 720, 560, 1300, 300); g.stroke();
  for (let i = 0; i < 14; i++) {
    const x = r() * 1280, y = 60 + r() * 520, rad = 12 + r() * 46;
    const gr = g.createRadialGradient(x - rad * 0.3, y - rad * 0.35, rad * 0.05, x, y, rad);
    gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(0.25, 'rgba(255,255,255,.12)'); gr.addColorStop(0.85, 'rgba(180,235,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,.6)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  // desktop icons
  g.font = '13px Tahoma, "Segoe UI", sans-serif'; g.textAlign = 'center';
  [['My Computer', '#cfd8e6'], ['My Documents', '#ffd45c'], ['Recycle Bin', '#e9f1f7'], ['Internet', '#39a0ff']].forEach(([name, col], i) => {
    const x = 52, y = 34 + i * 86;
    g.fillStyle = col; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(x - 18, y, 36, 30, 5); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - 14, y + 4, 28, 9);
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(name, x + 1, y + 50); g.fillStyle = '#fff'; g.fillText(name, x, y + 49);
  });
  // XP-style taskbar
  const tb = g.createLinearGradient(0, 684, 0, 720); tb.addColorStop(0, '#3f8cf3'); tb.addColorStop(0.12, '#245edb'); tb.addColorStop(1, '#1941a5');
  g.fillStyle = tb; g.fillRect(0, 684, 1280, 36);
  const st = g.createLinearGradient(0, 684, 0, 720); st.addColorStop(0, '#5fbf5f'); st.addColorStop(0.2, '#2f9a2f'); st.addColorStop(1, '#236f23');
  g.fillStyle = st; g.beginPath(); g.roundRect(-14, 684, 126, 36, 14); g.fill();
  [['#f25022', 14, 693], ['#7fba00', 25, 693], ['#00a4ef', 14, 704], ['#ffb900', 25, 704]].forEach(([col, x, y]) => { g.fillStyle = col; g.fillRect(x, y, 9, 9); });
  g.fillStyle = '#fff'; g.font = 'italic bold 20px "Trebuchet MS", Tahoma, sans-serif'; g.textAlign = 'left'; g.fillText('start', 44, 709);
  g.fillStyle = '#1290e8'; g.fillRect(1170, 684, 110, 36);
  g.fillStyle = '#fff'; g.font = '13px Tahoma, sans-serif'; g.fillText('4:20 PM', 1206, 707);
  return c;
}

// ---------------------------------------------------------------------------
// Lab notebook pages: organic chemistry notes on IR spectroscopy
// ---------------------------------------------------------------------------
export function notebookPage(n) {
  const [c, g] = mk(700, 920), r = rng(31 + n);
  g.fillStyle = '#f6f1e1'; g.fillRect(0, 0, 700, 920);
  g.strokeStyle = 'rgba(70,120,190,.35)'; g.lineWidth = 1;
  for (let y = 96; y < 900; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(700, y); g.stroke(); }
  g.strokeStyle = 'rgba(210,70,70,.5)'; g.beginPath(); g.moveTo(70, 0); g.lineTo(70, 920); g.stroke();
  const ink = '#1c2a6b';
  const write = (txt, x, y, size = 21, col = ink) => { g.fillStyle = col; g.font = `${size}px ${HAND}`; g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.012); g.fillText(txt, 0, 0); g.restore(); };
  if (n === 0) {
    write('CHEM 8L  -  Lab 6', 86, 50, 26); write('pg. 41', 590, 50, 18);
    write('IR Spectroscopy: identifying functional groups', 86, 88, 23);
    write('Purpose: use IR absorptions to ID an unknown', 86, 152); write('organic compound (unknown #14).', 86, 184);
    write('Idea: bonds vibrate (stretch / bend). A bond absorbs', 86, 248); write('IR light when the vibration changes the dipole.', 86, 280);
    write('wavenumber (cm-1) = 1 / wavelength', 86, 312, 21, '#8a1c2b');
    write('stronger bond or lighter atoms -> higher cm-1', 86, 344);
    // hand-drawn spectrum
    const X0 = 110, X1 = 650, Y0 = 400, Y1 = 640;
    g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
    const dips = [[3350, 260, 0.5], [2950, 45, 0.42], [1712, 28, 0.82], [1460, 25, 0.3], [1250, 40, 0.5], [1100, 30, 0.35], [750, 30, 0.3]];
    g.beginPath();
    for (let wn = 4000; wn >= 500; wn -= 10) {
      let T = 0.93 + (r() - 0.5) * 0.012;
      for (const [c0, w, d] of dips) T -= d * Math.exp(-(((wn - c0) / w) ** 2));
      const x = X0 + ((4000 - wn) / 3500) * (X1 - X0), y = Y1 - Math.max(0.04, T) * (Y1 - Y0);
      wn === 4000 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
    [4000, 3000, 2000, 1500, 1000, 500].forEach((wn) => write(String(wn), X0 + ((4000 - wn) / 3500) * (X1 - X0) - 20, Y1 + 24, 15));
    write('% T', 76, 520, 16); write('wavenumber (cm-1)', 310, Y1 + 50, 17);
    write('O-H', 185, 470, 18, '#8a1c2b'); write('C-H', 262, 610, 18, '#8a1c2b'); write('C=O !!', 470, 625, 19, '#8a1c2b'); write('fingerprint', 530, 440, 16, '#8a1c2b');
    write('Fingerprint region (< 1500): messy, unique to each', 86, 728); write('molecule. Read the left side (> 1500) first!', 86, 760);
    write('Sample prep: thin film on NaCl plates - keep dry,', 86, 824); write('water dissolves the plates + shows up as O-H.', 86, 856);
  } else {
    write('Key absorptions to memorize', 86, 50, 25); write('pg. 42', 590, 50, 18);
    const rows = [
      ['O-H  alcohol', '3200-3600', 'strong, BROAD'], ['O-H  carboxylic acid', '2500-3300', 'very broad'],
      ['N-H  amine', '3300-3500', 'med (1 or 2 spikes)'], ['C-H  sp (alkyne)', '~3300', 'sharp'],
      ['C-H  sp2', '3000-3100', 'just above 3000'], ['C-H  sp3', '2850-2960', 'just below 3000'],
      ['C≡N  nitrile', '~2250', 'sharp, medium'], ['C≡C  alkyne', '2100-2260', 'weak'],
      ['C=O  carbonyl', '1650-1780', 'STRONG, sharp'], ['C=C  alkene', '1620-1680', 'weak-med'],
      ['C-O', '1000-1300', 'strong'],
    ];
    write('bond', 90, 120, 19, '#8a1c2b'); write('cm-1', 340, 120, 19, '#8a1c2b'); write('shape', 480, 120, 19, '#8a1c2b');
    g.strokeStyle = ink; g.lineWidth = 1.6; g.beginPath(); g.moveTo(84, 130); g.lineTo(670, 132); g.stroke();
    rows.forEach(([a, b, s], i) => { const y = 164 + i * 32; write(a, 90, y, 19); write(b, 340, y, 19); write(s, 480, y, 18); });
    write('C=O details: ester ~1740, aldehyde ~1725,', 86, 558); write('ketone ~1715, acid ~1710, amide ~1680', 86, 590);
    write('(conjugation lowers it by ~25-30)', 86, 622, 19, '#8a1c2b');
    write('Unknown #14:', 86, 696, 23);
    write('- very broad 2500-3300 + sharp 1712', 86, 728); write('- C-O at 1250, no N-H, no C≡N', 86, 760);
    write('=> carboxylic acid  (O-H + C=O together)', 86, 800, 22, '#8a1c2b');
    g.strokeStyle = '#8a1c2b'; g.lineWidth = 2; g.beginPath(); g.ellipse(300, 793, 235, 24, -0.01, 0, 7); g.stroke();
    write('check mp + NMR next week to confirm', 86, 856);
  }
  return c;
}

// ---------------------------------------------------------------------------
// UC Santa Cruz posters - original designs in the school's blue and gold
// ---------------------------------------------------------------------------
export function ucscPoster(kind) {
  const BLUE = '#003c6c', GOLD = '#fdc700';
  if (kind === 'pennant') {
    const [c, g] = mk(768, 300);
    g.fillStyle = BLUE; g.beginPath(); g.moveTo(0, 0); g.lineTo(768, 150); g.lineTo(0, 300); g.fill();
    g.fillStyle = GOLD; g.fillRect(0, 0, 46, 300);
    g.fillStyle = GOLD; g.font = 'italic 900 112px Georgia, serif'; g.fillText('SLUGS', 78, 188);
    g.font = 'bold 26px Georgia, serif'; g.fillText('SANTA CRUZ', 84, 84);
    return c;
  }
  const [c, g] = mk(512, 768);
  g.textAlign = 'center';
  if (kind === 'slug') {
    g.fillStyle = BLUE; g.fillRect(0, 0, 512, 768);
    g.strokeStyle = GOLD; g.lineWidth = 6; g.strokeRect(18, 18, 476, 732);
    g.fillStyle = GOLD; g.font = '900 54px Georgia, serif'; g.fillText('UC SANTA CRUZ', 256, 108);
    g.fillStyle = '#fff'; g.font = 'bold 20px Georgia, serif'; g.fillText('U N I V E R S I T Y   O F   C A L I F O R N I A', 256, 146);
    // banana slug
    g.fillStyle = '#0a2f52'; g.beginPath(); g.ellipse(256, 520, 190, 22, 0, 0, 7); g.fill();
    g.fillStyle = GOLD; g.strokeStyle = '#a97f00'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(80, 510); g.bezierCurveTo(120, 430, 250, 470, 300, 400); g.bezierCurveTo(320, 320, 400, 290, 420, 350);
    g.bezierCurveTo(445, 420, 400, 510, 330, 512); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ffe36b'; g.beginPath(); g.ellipse(230, 492, 120, 12, -0.05, 0, 7); g.fill();
    g.strokeStyle = GOLD; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(372, 318); g.lineTo(352, 250); g.moveTo(402, 322); g.lineTo(420, 256); g.stroke();
    for (const [x, y] of [[352, 246], [420, 252]]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x + 3, y + 2, 7, 0, 7); g.fill(); }
    g.strokeStyle = '#7a5a00'; g.lineWidth = 4; g.beginPath(); g.arc(385, 372, 20, 0.3, 2.4); g.stroke();
    g.fillStyle = '#a97f00'; for (const [x, y] of [[180, 470], [230, 458], [270, 440], [150, 488]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.font = '900 64px Georgia, serif'; g.fillText('BANANA', 256, 612); g.fillText('SLUGS', 256, 676);
    g.fillStyle = GOLD; g.font = 'bold 24px Georgia, serif'; g.fillText('EST. 1965', 256, 722);
  } else {                                                  // retro redwoods + bay travel poster
    const sky = g.createLinearGradient(0, 0, 0, 480); sky.addColorStop(0, '#f6a03c'); sky.addColorStop(1, '#fde9b8');
    g.fillStyle = sky; g.fillRect(0, 0, 512, 768);
    g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(300, 300, 80, 0, 7); g.fill();
    g.fillStyle = '#2f7fa8'; g.fillRect(0, 400, 512, 120);
    g.fillStyle = '#5aa6c4'; for (let i = 0; i < 6; i++) g.fillRect(40 + i * 70, 420 + (i % 3) * 26, 90, 5);
    g.fillStyle = '#1f5a45'; g.beginPath(); g.moveTo(0, 470); g.bezierCurveTo(150, 400, 300, 470, 512, 430); g.lineTo(512, 600); g.lineTo(0, 600); g.fill();
    g.fillStyle = BLUE; g.beginPath(); g.moveTo(0, 520); g.bezierCurveTo(200, 470, 350, 540, 512, 500); g.lineTo(512, 768); g.lineTo(0, 768); g.fill();
    for (const [x, w] of [[40, 46], [118, 30], [430, 52], [360, 28]]) {         // redwoods
      g.fillStyle = '#5a2a18'; g.fillRect(x, 60, w, 560);
      g.fillStyle = '#7a3b22'; g.fillRect(x + w * 0.2, 60, w * 0.18, 560);
      g.fillStyle = '#17503a'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x + w / 2, 10 + k * 46); g.lineTo(x - 50 + k * 4, 110 + k * 46); g.lineTo(x + w + 50 - k * 4, 110 + k * 46); g.fill(); }
    }
    g.fillStyle = '#fde9b8'; g.font = '900 68px Georgia, serif'; g.fillText('SANTA CRUZ', 256, 668);
    g.fillStyle = GOLD; g.font = 'bold 22px Georgia, serif'; g.fillText('UNIVERSITY OF CALIFORNIA', 256, 706);
    g.font = 'italic bold 26px Georgia, serif'; g.fillText('Fiat Slug', 256, 744);
  }
  return c;
}

// ---------------------------------------------------------------------------
// Loose paper: storyboard panels / pencil scribbles
// ---------------------------------------------------------------------------
export function paperSketch(seed) {
  const [c, g] = mk(420, 560), r = rng(seed);
  g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 420, 560);
  g.strokeStyle = 'rgba(40,40,45,.75)'; g.lineCap = 'round';
  const scribble = (x, y, w, h, n) => { for (let i = 0; i < n; i++) {
    g.lineWidth = 0.8 + r() * 1.6; g.beginPath(); g.moveTo(x + r() * w, y + r() * h);
    g.bezierCurveTo(x + r() * w, y + r() * h, x + r() * w, y + r() * h, x + r() * w, y + r() * h); g.stroke(); } };
  if (seed % 2) {                                           // storyboard sheet
    for (let i = 0; i < 6; i++) {
      const x = 24 + (i % 2) * 196, y = 24 + Math.floor(i / 2) * 176;
      g.lineWidth = 2; g.strokeRect(x, y, 176, 99); scribble(x + 8, y + 8, 160, 83, 7);
      g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, y + 116 + k * 16); g.lineTo(x + 120 + r() * 50, y + 116 + k * 16); g.stroke(); }
    }
  } else {                                                  // loose mech doodles
    scribble(40, 40, 340, 300, 26);
    g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(90 + r() * 240, 90 + r() * 220, 20 + r() * 50, 0, 7); g.stroke(); }
    g.font = `20px ${HAND}`; g.fillStyle = 'rgba(40,40,45,.8)'; g.fillText('shot 14 - hold 8 frames', 50, 420); g.fillText('fix arm perspective!!', 50, 460);
  }
  return c;
}

export function steamSprite() {
  const [c, g] = mk(64, 64);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return c;
}

export function speckle(base, dots, seed = 3) {
  const [c, g] = mk(128, 128), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 500; i++) { g.fillStyle = dots[Math.floor(r() * dots.length)]; g.beginPath(); g.arc(r() * 128, r() * 128, 1 + r() * 4, 0, 7); g.fill(); }
  return c;
}

// ---------------------------------------------------------------------------
// View out of the studio window: rainy courtyard at night, trees, lamp posts,
// and the residence hall across the way. (Refracted by the rain shader.)
// ---------------------------------------------------------------------------
export function courtyard() {
  const [c, g] = mk(1024, 768), r = rng(11);
  const sky = g.createLinearGradient(0, 0, 0, 380);
  sky.addColorStop(0, '#0a0f24'); sky.addColorStop(0.6, '#1a2242'); sky.addColorStop(1, '#2c3158');
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 768);
  for (let i = 0; i < 12; i++) {                              // low rain clouds
    const x = r() * 1024, y = r() * 170, rad = 90 + r() * 140;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(90,100,150,.25)'); gr.addColorStop(1, 'rgba(90,100,150,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // residence hall across the courtyard
  g.fillStyle = '#141a30'; g.fillRect(90, 150, 860, 260);
  g.fillStyle = '#0f1426'; g.fillRect(70, 138, 900, 16); g.fillRect(0, 210, 120, 220);
  const lit = [];
  for (let row = 0; row < 4; row++) for (let col = 0; col < 14; col++) {
    const x = 118 + col * 58, y = 172 + row * 56, on = r() < 0.42;
    g.shadowBlur = on ? 18 : 0;
    const colr = on ? ['#ffd07a', '#ffb650', '#ffe2a6', '#9fd2ff'][Math.floor(r() * 4)] : '#0b1020';
    g.shadowColor = colr; g.fillStyle = colr; g.fillRect(x, y, 34, 36);
    g.shadowBlur = 0; g.fillStyle = 'rgba(10,14,28,.8)'; g.fillRect(x + 16, y, 2, 36); g.fillRect(x, y + 20, 34, 2);
    if (on) lit.push([x + 17, colr]);
  }
  g.fillStyle = '#1b2238'; g.fillRect(480, 330, 70, 80); g.fillStyle = '#ffcf85'; g.shadowColor = '#ffcf85'; g.shadowBlur = 25; g.fillRect(496, 346, 38, 64); g.shadowBlur = 0;
  // courtyard ground: wet pavers, lawn panels, a path to the door
  const gr0 = g.createLinearGradient(0, 410, 0, 768); gr0.addColorStop(0, '#1c2336'); gr0.addColorStop(1, '#0c1019');
  g.fillStyle = gr0; g.fillRect(0, 410, 1024, 358);
  g.fillStyle = '#14301f';
  for (const [x0, x1, y0, y1] of [[40, 400, 450, 600], [640, 1000, 450, 600], [-80, 330, 640, 800], [720, 1100, 640, 800]]) {
    g.beginPath(); g.moveTo(x0 + 40, y0); g.lineTo(x1 - 40, y0); g.lineTo(x1, y1); g.lineTo(x0, y1); g.fill();
  }
  g.strokeStyle = 'rgba(120,140,190,.14)'; g.lineWidth = 1;
  for (let i = 0; i < 16; i++) { const y = 412 + i * i * 1.45; g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(515 + i * 26, 410); g.lineTo(515 + i * 150, 768); g.stroke(); }
  lit.forEach(([x, col]) => { const gr = g.createLinearGradient(0, 410, 0, 640); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.1; g.fillStyle = gr; g.fillRect(x - 12, 410, 24, 230); g.globalAlpha = 1; });
  // lamp posts with pools of light
  for (const [x, y] of [[250, 520], [770, 520], [515, 640]]) {
    const pool = g.createRadialGradient(x, y + 8, 0, x, y + 8, 150); pool.addColorStop(0, 'rgba(255,190,110,.5)'); pool.addColorStop(1, 'rgba(255,190,110,0)');
    g.save(); g.translate(0, y + 8); g.scale(1, 0.32); g.translate(0, -(y + 8)); g.fillStyle = pool; g.fillRect(x - 150, y - 142, 300, 300); g.restore();
    g.fillStyle = '#0a0c12'; g.fillRect(x - 3, y - 150, 6, 158);
    const halo = g.createRadialGradient(x, y - 152, 0, x, y - 152, 70); halo.addColorStop(0, 'rgba(255,225,170,1)'); halo.addColorStop(0.15, 'rgba(255,190,110,.6)'); halo.addColorStop(1, 'rgba(255,190,110,0)');
    g.fillStyle = halo; g.fillRect(x - 70, y - 222, 140, 140);
  }
  g.fillStyle = '#0a0c12'; g.fillRect(330, 560, 90, 8); g.fillRect(336, 568, 6, 16); g.fillRect(408, 568, 6, 16); g.fillRect(330, 540, 90, 5);
  // trees
  const tree = (x, base, h, s) => {
    g.fillStyle = '#0d0b0c'; g.beginPath(); g.moveTo(x - 9 * s, base); g.lineTo(x - 4 * s, base - h); g.lineTo(x + 4 * s, base - h); g.lineTo(x + 9 * s, base); g.fill();
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.28, d = r() * 70 * s, cx = x + Math.cos(a) * d * 1.15, cy = base - h - 30 * s + Math.sin(a) * d * 0.8, rad = (22 + r() * 30) * s;
      g.fillStyle = ['#0f2a1b', '#143825', '#1b4a2f', '#235c3a'][Math.floor(r() * 4)]; g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.fill();
    }
    for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = r() * 60 * s; g.fillStyle = 'rgba(120,190,110,.22)'; g.beginPath(); g.arc(x + Math.cos(a) * d, base - h - 40 * s + Math.sin(a) * d * 0.7, 9 * s, 0, 7); g.fill(); }
  };
  tree(170, 500, 150, 1.0); tree(660, 490, 130, 0.85); tree(880, 560, 210, 1.35); tree(400, 470, 100, 0.7); tree(40, 640, 300, 1.7);
  g.fillStyle = 'rgba(40,55,110,.16)'; g.fillRect(0, 0, 1024, 768);
  return c;
}

// ---------------------------------------------------------------------------
// "Work in progress - short film" card for the pen display
// ---------------------------------------------------------------------------
export function wipScreen() {
  const [c, g] = mk(1280, 720);
  g.fillStyle = '#07070a'; g.fillRect(0, 0, 1280, 720);
  g.textAlign = 'center';
  g.font = '900 118px "Arial Black", Impact, sans-serif';
  g.fillStyle = '#00e5ff'; g.fillText('WORK IN PROGRESS', 634, 330);
  g.fillStyle = '#ff2bd1'; g.fillText('WORK IN PROGRESS', 646, 338);
  g.fillStyle = '#ffffff'; g.fillText('WORK IN PROGRESS', 640, 334);
  g.fillStyle = '#e8ecf5'; g.font = '700 58px Consolas, "Courier New", monospace'; g.fillText('S H O R T   F I L M', 640, 430);
  g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(340, 480, 600, 26);
  g.fillStyle = '#3dff8a'; for (let i = 0; i < 13; i++) g.fillRect(346 + i * 28, 486, 22, 14);
  g.fillStyle = '#9aa'; g.font = '22px Consolas, "Courier New", monospace';
  g.fillText('TIMELINE 1  //  2D ANIMATION  //  JERRY YU', 640, 560);
  g.textAlign = 'left'; g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(70, 130, 12, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillText('REC', 94, 138);
  g.fillText('SCENE --  TAKE --', 960, 138);
  return c;
}

export function gpuLabel() {
  const [c, g] = mk(512, 80);
  g.fillStyle = '#0b0b0e'; g.fillRect(0, 0, 512, 80);
  g.fillStyle = '#ff1e2d'; g.fillRect(0, 0, 512, 5); g.fillRect(0, 75, 512, 5);
  g.fillStyle = '#f2f2f2'; g.font = '900 38px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('GEFORCE RTX 5090', 256, 54);
  return c;
}
export function rugTexture() {
  const [c, g] = mk(512, 320), r = rng(77);
  g.fillStyle = '#7d2f2a'; g.fillRect(0, 0, 512, 320);
  g.strokeStyle = '#e3cfa4'; g.lineWidth = 6; g.strokeRect(20, 20, 472, 280);
  g.strokeStyle = '#27445a'; g.lineWidth = 10; g.strokeRect(38, 38, 436, 244);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
    const x = 86 + i * 57, y = 92 + j * 68;
    g.fillStyle = (i + j) % 2 ? '#e3cfa4' : '#c98a3a'; g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + 20, y); g.lineTo(x, y + 22); g.lineTo(x - 20, y); g.fill();
    g.fillStyle = '#27445a'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
  }
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},.06)`; g.fillRect(r() * 512, r() * 320, 2, 2); }
  return c;
}
// ---------------------------------------------------------------------------
// Surface detail maps (near-white, so each material keeps its own colour).
// Used as both colour overlay and bump map: wood grain, brushed steel, moulded
// plastic, woven fabric, wall plaster, leather, floor planks.
// ---------------------------------------------------------------------------
export function detail(kind) {
  const [c, g] = mk(256, 256), r = rng(kind.length * 131 + kind.charCodeAt(0));
  g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, 256, 256);
  const ink = (a, light) => `rgba(${light ? '255,255,255' : '0,0,0'},${a})`;
  if (kind === 'wood' || kind === 'planks') {
    for (let i = 0; i < 170; i++) {                                    // long wavy grain lines
      const y = r() * 256, amp = 1 + r() * 4, ph = r() * 6;
      g.strokeStyle = ink(0.05 + r() * 0.2, r() < 0.25); g.lineWidth = 0.6 + r() * 2.2; g.beginPath();
      for (let x = 0; x <= 256; x += 8) { const yy = y + Math.sin(x * 0.02 + ph) * amp; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
      g.stroke();
    }
    for (let k = 0; k < 2; k++) { const x = r() * 256, y = r() * 256; for (let j = 1; j < 6; j++) { g.strokeStyle = ink(0.16); g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, j * 5, j * 2.2, 0, 0, 7); g.stroke(); } }
    if (kind === 'planks') for (let i = 0; i < 4; i++) {                // board seams + end joints
      g.fillStyle = ink(0.55); g.fillRect(0, i * 64, 256, 2);
      g.fillRect(40 + ((i * 97) % 180), i * 64, 2, 64);
      g.fillStyle = ink(0.06 + (i % 2) * 0.1); g.fillRect(0, i * 64, 256, 64);
    }
  } else if (kind === 'metal') {                                        // brushed steel
    for (let i = 0; i < 1400; i++) { g.fillStyle = ink(0.04 + r() * 0.12, r() < 0.5); g.fillRect(r() * 256 - 60, r() * 256, 30 + r() * 220, 1); }
  } else if (kind === 'plastic') {                                      // fine moulded grain
    for (let i = 0; i < 9000; i++) { g.fillStyle = ink(0.05 + r() * 0.07, r() < 0.5); g.fillRect(r() * 256, r() * 256, 1, 1); }
  } else if (kind === 'fabric') {                                       // woven threads
    for (let i = 0; i < 256; i += 4) { g.fillStyle = ink(0.2); g.fillRect(i, 0, 1, 256); g.fillRect(0, i, 256, 1); g.fillStyle = ink(0.12, true); g.fillRect(i + 2, 0, 1, 256); }
    for (let i = 0; i < 3000; i++) { g.fillStyle = ink(0.08, r() < 0.5); g.fillRect(r() * 256, r() * 256, 2, 1); }
  } else if (kind === 'leather') {                                      // pebbled hide
    for (let i = 0; i < 900; i++) { g.strokeStyle = ink(0.16); g.lineWidth = 1; g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 5, 0, 7); g.stroke(); }
  } else {                                                              // plaster
    for (let i = 0; i < 90; i++) { const x = r() * 256, y = r() * 256, rad = 15 + r() * 45, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, ink(0.07, r() < 0.5)); gr.addColorStop(1, ink(0)); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    for (let i = 0; i < 5000; i++) { g.fillStyle = ink(0.05, r() < 0.5); g.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
  }
  return c;
}

// Lumpy normal map: makes glass bend light unevenly, like the faces of an ice cube.
export function iceNormal() {
  const N = 256, [c, g] = mk(N, N), r = rng(404), h = new Float32Array(N * N);
  for (let b = 0; b < 70; b++) {
    const cx = r() * N, cy = r() * N, rad = 10 + r() * 46, amp = (r() - 0.4) * 1.4;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let dx = Math.abs(x - cx), dy = Math.abs(y - cy); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy);   // tileable
      const d2 = (dx * dx + dy * dy) / (rad * rad); if (d2 < 4) h[y * N + x] += amp * Math.exp(-d2 * 1.5);
    }
  }
  const img = g.createImageData(N, N), at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * 3.5, ny = (at(x, y - 1) - at(x, y + 1)) * 3.5, l = Math.hypot(nx, ny, 1), i = (y * N + x) * 4;
    img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// Frost creeping in from the edges of the glass, plus fine cracks and trapped bubbles.
export function frost() {
  const [c, g] = mk(512, 512), r = rng(909);
  for (let i = 0; i < 260; i++) {
    const edge = Math.floor(r() * 4), t = r() * 512, x = edge === 0 ? 0 : edge === 1 ? 512 : t, y = edge === 2 ? 0 : edge === 3 ? 512 : t, rad = 30 + r() * 90;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(235,245,255,.34)'); gr.addColorStop(1, 'rgba(235,245,255,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.lineCap = 'round';
  const crack = (x, y, a, len, w) => {
    if (len < 6) return;
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    g.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.35})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    crack(x2, y2, a + (r() - 0.5) * 0.9, len * 0.72, w * 0.8); if (r() < 0.6) crack(x2, y2, a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.6), len * 0.55, w * 0.7);
  };
  for (let i = 0; i < 9; i++) crack(r() * 512, r() * 512, r() * 6.28, 50 + r() * 60, 2.2);
  for (let i = 0; i < 60; i++) { const x = r() * 512, y = r() * 512, rad = 2 + r() * 7; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, rad, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill(); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.12})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  return c;
}
// ---------------------------------------------------------------------------
// Surface textures for the 3D props: wood grain, brushed steel, moulded plastic,
// woven fabric, plaster, leaves, and an "ice cube" normal map for the PC glass.
// ---------------------------------------------------------------------------
export function woodTexture(base, seed = 1, planks = 0) {
  const [c, g] = mk(512, 512), r = rng(seed * 97 + 3);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  if (planks) for (let i = 0; i < planks; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,225,180'},${r() * 0.14})`; g.fillRect(0, (i * 512) / planks, 512, 512 / planks); }
  for (let i = 0; i < 260; i++) {                           // long wavy grain lines
    const y = r() * 512, a = 0.04 + r() * 0.11, amp = 1 + r() * 6, f = 0.004 + r() * 0.012, ph = r() * 6;
    g.strokeStyle = r() < 0.62 ? `rgba(0,0,0,${a})` : `rgba(255,220,170,${a * 0.8})`; g.lineWidth = 0.5 + r() * 2.2;
    g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x * f + ph) * amp); g.stroke();
  }
  for (let i = 0; i < 3; i++) {                             // knots
    const x = r() * 512, y = r() * 512;
    for (let k = 1; k < 7; k++) { g.strokeStyle = `rgba(0,0,0,${0.16 - k * 0.02})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, k * 5, k * 2.4, 0, 0, 7); g.stroke(); }
  }
  if (planks) for (let i = 0; i < planks; i++) {
    const y = (i * 512) / planks; g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, y - 1, 512, 2);
    for (let k = 0; k < 2; k++) g.fillRect(r() * 512, y, 2, 512 / planks);          // butt joints
  }
  return c;
}
export function brushedTexture(seed = 1) {
  const [c, g] = mk(256, 256), r = rng(seed * 31 + 5);
  g.fillStyle = '#c4c7cc'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${0.03 + r() * 0.12})`; const x = r() * 256, w = 30 + r() * 220; g.fillRect(x, r() * 256, w, 1); g.fillRect(x - 256, r() * 256, w, 1); }
  return c;
}
export function noiseTexture(seed = 1, contrast = 90) {
  const [c, g] = mk(256, 256), r = rng(seed * 53 + 11), img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (r() - 0.5) * contrast; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0);
  return c;
}
export function weaveTexture() {
  const [c, g] = mk(128, 128);
  g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 8) {
    const over = ((x + y) / 8) % 2 === 0;
    g.fillStyle = over ? '#e6e6e6' : '#8a8a8a'; g.fillRect(x + 1, y + 1, 6, 6);
    g.fillStyle = 'rgba(0,0,0,.25)'; over ? g.fillRect(x + 1, y + 3.5, 6, 1) : g.fillRect(x + 3.5, y + 1, 1, 6);
  }
  return c;
}
export function plasterTexture() {
  const [c, g] = mk(256, 256), r = rng(404);
  g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { const x = r() * 256, y = r() * 256, rad = 6 + r() * 34; const gr = g.createRadialGradient(x, y, 0, x, y, rad); const v = r() < 0.5 ? 0 : 255; gr.addColorStop(0, `rgba(${v},${v},${v},.07)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.07})`; g.fillRect(r() * 256, r() * 256, 1, 1); }
  return c;
}
export function leafTexture(dark = '#1f5a2f', light = '#4c9a50') {
  const [c, g] = mk(256, 512);
  const path = () => { g.beginPath(); g.moveTo(128, 506); g.bezierCurveTo(-40, 400, -10, 120, 128, 6); g.bezierCurveTo(266, 120, 296, 400, 128, 506); };
  const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, dark); gr.addColorStop(0.5, light); gr.addColorStop(1, dark);
  path(); g.fillStyle = gr; g.fill(); g.save(); path(); g.clip();
  const sh = g.createLinearGradient(0, 0, 0, 512); sh.addColorStop(0, 'rgba(255,255,200,.18)'); sh.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = sh; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = 'rgba(210,240,170,.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 506); g.lineTo(128, 10); g.stroke();
  g.lineWidth = 2;
  for (let i = 0; i < 11; i++) { const y = 470 - i * 40; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * 60, y - 28, 128 + s * 126, y - 78); g.stroke(); } }
  g.restore();
  return c;
}
// Lumpy "inside of an ice cube" normal map: soft blobs + sharp fracture ridges.
export function iceNormalMap() {
  const N = 256, [c, g] = mk(N, N), r = rng(909), h = new Float32Array(N * N);
  for (let b = 0; b < 46; b++) {
    const cx = r() * N, cy = r() * N, rad = 10 + r() * 46, amp = (r() - 0.5) * 2.2;
    for (let y = -rad * 2; y <= rad * 2; y++) for (let x = -rad * 2; x <= rad * 2; x++) {
      const px = ((Math.round(cx + x) % N) + N) % N, py = ((Math.round(cy + y) % N) + N) % N;
      h[py * N + px] += amp * Math.exp(-(x * x + y * y) / (rad * rad));
    }
  }
  for (let k = 0; k < 14; k++) {                            // fracture lines
    let x = r() * N, y = r() * N; const a = r() * 6.28;
    for (let s = 0; s < 150; s++) { x += Math.cos(a + Math.sin(s * 0.1) * 0.4); y += Math.sin(a + Math.sin(s * 0.1) * 0.4); h[((Math.round(y) % N + N) % N) * N + ((Math.round(x) % N + N) % N)] += 1.6; }
  }
  const img = g.createImageData(N, N), at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 2.2, dy = (at(x, y + 1) - at(x, y - 1)) * 2.2, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
// Frost: milky patches, trapped bubbles and white hairline cracks (drawn with alpha).
export function iceFrost() {
  const [c, g] = mk(512, 512), r = rng(1234);
  for (let i = 0; i < 60; i++) { const x = r() * 512, y = r() * 512, rad = 20 + r() * 90; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(235,245,255,${0.05 + r() * 0.12})`); gr.addColorStop(1, 'rgba(235,245,255,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  const edge = g.createRadialGradient(256, 256, 150, 256, 256, 370); edge.addColorStop(0, 'rgba(235,245,255,0)'); edge.addColorStop(1, 'rgba(235,245,255,.5)'); g.fillStyle = edge; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineCap = 'round';
  for (let k = 0; k < 16; k++) { let x = r() * 512, y = r() * 512, a = r() * 6.28; g.lineWidth = 0.6 + r() * 1.4; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 9; s++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * (12 + r() * 26); y += Math.sin(a) * (12 + r() * 26); g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, rad = 1.5 + r() * 5; g.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.4})`; g.lineWidth = 1; g.beginPath(); g.arc(x, y, rad, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill(); }
  return c;
}