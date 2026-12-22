// Procedural ambience (Web Audio, no sound files): the soundscape follows the mood.
//   night rain  -> rain on the glass and roof, distant thunder
//   golden hour -> birdsong: a few different "species" calling at random from different directions, over a soft breeze
// The Sound button only switches sound on and off; changing the mood while sound is on crossfades the two beds.
export function createAmbientAudio() {
  let ctx = null, master = null, rainBus = null, dayBus = null, birdIn = null, on = false, mood = 'day', birdTimer = 0;
  const FADE = 2.2;

  function noiseBuffer(seconds, brown) {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }
  const loopNoise = (brown, type, freq, q, gain, bus, seconds = 4) => {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(seconds, brown); src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(f).connect(g).connect(bus); src.start();
    return { f, g };
  };

  function start() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    rainBus = ctx.createGain(); rainBus.gain.value = mood === 'night' ? 1 : 0; rainBus.connect(master);
    dayBus = ctx.createGain(); dayBus.gain.value = mood === 'night' ? 0 : 1; dayBus.connect(master);
    // rain
    loopNoise(false, 'highpass', 2200, 0.3, 0.05, rainBus);   // hiss of rain on glass
    loopNoise(false, 'bandpass', 900, 0.5, 0.07, rainBus);    // body
    loopNoise(true, 'lowpass', 300, 0.2, 0.5, rainBus);       // distant rumble / roof
    // golden hour: a soft breeze in the trees, slowly swelling (an LFO on its level)
    const breeze = loopNoise(true, 'bandpass', 520, 0.4, 0.09, dayBus, 6);
    const lfo = ctx.createOscillator(), lfoAmt = ctx.createGain(); lfo.frequency.value = 0.07; lfoAmt.gain.value = 0.05;
    lfo.connect(lfoAmt).connect(breeze.g.gain); lfo.start();
    loopNoise(false, 'highpass', 5200, 0.2, 0.006, dayBus);   // faint leaf rustle
    // the birds go through a short slap-back + feedback delay, so they sound like they're out in a garden, not in your ear
    birdIn = ctx.createGain(); birdIn.gain.value = 1;
    const dry = ctx.createGain(); dry.gain.value = 0.8; birdIn.connect(dry).connect(dayBus);
    const delay = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(), damp = ctx.createBiquadFilter();
    delay.delayTime.value = 0.17; fb.gain.value = 0.28; wet.gain.value = 0.3; damp.type = 'lowpass'; damp.frequency.value = 3800;
    birdIn.connect(delay); delay.connect(damp).connect(fb).connect(delay); damp.connect(wet).connect(dayBus);
  }

  // ---- birdsong --------------------------------------------------------------------------------------------------
  // one note: a sine whose pitch sweeps fast along a path of [time, Hz] points, with a quick attack and a soft release,
  // optionally warbled by a second oscillator (frequency modulation)
  function note(t0, path, { gain = 0.12, pan = 0, dist = 1, fm = 0, fmRate = 0, type = 'sine' } = {}) {
    const dur = path[path.length - 1][0];
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(path[0][1], t0);
    for (let i = 1; i < path.length; i++) o.frequency.exponentialRampToValueAtTime(path[i][1], t0 + path[i][0]);
    if (fm) { const m = ctx.createOscillator(), mg = ctx.createGain(); m.frequency.value = fmRate; mg.gain.value = fm; m.connect(mg).connect(o.frequency); m.start(t0); m.stop(t0 + dur + 0.05); }
    const env = ctx.createGain(), peak = gain / dist;
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.012, dur * 0.25));
    env.gain.setValueAtTime(peak, t0 + dur * 0.6);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000 / dist;     // further away = duller
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    let node = o.connect(env).connect(lp);
    if (p) { p.pan.value = pan; node = node.connect(p); }
    node.connect(birdIn);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const species = {
    // a robin-like warble: a phrase of varied, swooping notes
    warbler(t, o) {
      let tt = t; const n = 3 + Math.floor(Math.random() * 5);
      for (let i = 0; i < n; i++) {
        const f0 = rnd(2100, 3600), f1 = f0 * rnd(0.7, 1.4), d = rnd(0.07, 0.16);
        note(tt, [[0, f0], [d * 0.5, f1], [d, f0 * rnd(0.85, 1.1)]], { ...o, gain: 0.1, fm: rnd(60, 220), fmRate: rnd(35, 70) });
        tt += d + rnd(0.03, 0.09);
      }
    },
    // a clear two-note whistle, "fee-bee", high then lower
    whistler(t, o) {
      const f = rnd(3600, 4200);
      note(t, [[0, f], [0.26, f * 0.99]], { ...o, gain: 0.08 });
      note(t + 0.36, [[0, f * 0.84], [0.1, f * 0.82], [0.24, f * 0.8]], { ...o, gain: 0.07 });
    },
    // a sparrow-like trill: a fast run of tiny falling chirps
    trill(t, o) {
      const n = 8 + Math.floor(Math.random() * 12), f = rnd(4200, 6000), gap = rnd(0.045, 0.07);
      for (let i = 0; i < n; i++) note(t + i * gap, [[0, f * (1 + i * 0.004)], [0.03, f * 0.62]], { ...o, gain: 0.05 });
    },
    // a single chip, sometimes doubled
    chip(t, o) {
      const f = rnd(5200, 7200);
      note(t, [[0, f], [0.025, f * 0.7], [0.05, f * 0.55]], { ...o, gain: 0.06 });
      if (Math.random() < 0.5) note(t + rnd(0.12, 0.2), [[0, f * 1.05], [0.025, f * 0.72], [0.05, f * 0.56]], { ...o, gain: 0.05 });
    },
    // a soft, far-off dove: low "hoo-hoo-hoooo"
    dove(t, o) {
      const f = rnd(420, 520);
      [[0, 0.32], [0.48, 0.28], [0.9, 0.62]].forEach(([dt, d]) => note(t + dt, [[0, f * 0.92], [d * 0.3, f], [d, f * 0.9]], { ...o, gain: 0.07, dist: o.dist * 1.6, type: 'triangle' }));
    },
  };
  const weights = [['warbler', 4], ['whistler', 2], ['trill', 2], ['chip', 3], ['dove', 1]];
  function sing() {
    birdTimer = 0;
    if (!ctx || !on || mood === 'night') return;
    let w = Math.random() * weights.reduce((a, [, k]) => a + k, 0), pick = weights[0][0];
    for (const [name, k] of weights) { if ((w -= k) < 0) { pick = name; break; } }
    species[pick](ctx.currentTime + 0.05, { pan: rnd(-0.85, 0.85), dist: rnd(1, 3.2) });
    birdTimer = setTimeout(sing, rnd(700, 3400));
  }
  function schedule() { if (!birdTimer && on && mood !== 'night') birdTimer = setTimeout(sing, 300); }

  function crossfade() {
    if (!ctx) return;
    const t = ctx.currentTime, night = mood === 'night';
    for (const [bus, v] of [[rainBus, night ? 1 : 0], [dayBus, night ? 0 : 1]]) {
      bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(v, t + FADE);
    }
  }

  return {
    get on() { return on; },
    get mood() { return mood; },
    toggle() {
      if (!ctx) start();
      on = !on;
      ctx.resume();
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(on ? 1 : 0, t + 0.8);
      if (on) schedule(); else if (birdTimer) { clearTimeout(birdTimer); birdTimer = 0; }
      return on;
    },
    setMood(m) {
      mood = m === 'night' ? 'night' : 'day';
      crossfade();
      if (mood === 'night' && birdTimer) { clearTimeout(birdTimer); birdTimer = 0; } else schedule();
    },
    thunder(delay) {
      if (!ctx || !on || mood !== 'night') return;
      const src = ctx.createBufferSource(); src.buffer = noiseBuffer(5, true);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 140;
      const g = ctx.createGain(); const t0 = ctx.currentTime + delay;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1.6, t0 + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 4.5);
      src.connect(f).connect(g).connect(rainBus); src.start(t0); src.stop(t0 + 5);
    },
  };
}
// kept for anything that still imports the old name
export const createRainAudio = createAmbientAudio;
