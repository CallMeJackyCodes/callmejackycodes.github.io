// Procedural rain + thunder (Web Audio, no sound files needed).
export function createRainAudio() {
  let ctx = null, master = null, on = false;

  function noiseBuffer(seconds, brown) {
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }
  function start() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const layer = (brown, type, freq, q, gain) => {
      const src = ctx.createBufferSource(); src.buffer = noiseBuffer(4, brown); src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = gain;
      src.connect(f).connect(g).connect(master); src.start();
    };
    layer(false, 'highpass', 2200, 0.3, 0.05);   // hiss of rain on glass
    layer(false, 'bandpass', 900, 0.5, 0.07);    // body
    layer(true, 'lowpass', 300, 0.2, 0.5);       // distant rumble / roof
  }
  return {
    toggle() {
      if (!ctx) start();
      on = !on;
      ctx.resume();
      master.gain.linearRampToValueAtTime(on ? 1 : 0, ctx.currentTime + 0.8);
      return on;
    },
    thunder(delay) {
      if (!ctx || !on) return;
      const src = ctx.createBufferSource(); src.buffer = noiseBuffer(5, true);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 140;
      const g = ctx.createGain(); const t0 = ctx.currentTime + delay;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1.6, t0 + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 4.5);
      src.connect(f).connect(g).connect(master); src.start(t0); src.stop(t0 + 5);
    },
  };
}
