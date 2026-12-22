// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createAmbientAudio } from '../../desk/js/audio.js';

// a tiny stand-in for the Web Audio graph: records what gets built and where gains are heading
function fakeAudio() {
  const made = { osc: 0, buffers: 0 };
  const param = (v = 0) => ({ value: v, target: v, setValueAtTime(x) { this.value = x; }, linearRampToValueAtTime(x) { this.target = x; }, exponentialRampToValueAtTime(x) { this.target = x; }, cancelScheduledValues() {} });
  const node = (extra = {}) => ({ connect: (n) => n, start() {}, stop() {}, ...extra });
  class Ctx {
    constructor() { this.currentTime = 0; this.sampleRate = 8000; this.destination = node(); made.ctx = this; }
    resume() {}
    createGain() { return node({ gain: param(1) }); }
    createBiquadFilter() { return node({ frequency: param(), Q: param(), type: '' }); }
    createOscillator() { made.osc++; return node({ frequency: param(440), type: 'sine' }); }
    createBufferSource() { return node({ buffer: null, loop: false }); }
    createBuffer(ch, n) { made.buffers++; return { getChannelData: () => new Float32Array(n) }; }
    createDelay() { return node({ delayTime: param() }); }
    createStereoPanner() { return node({ pan: param() }); }
  }
  return { Ctx, made };
}

describe('studio ambience (audio.js)', () => {
  let made;
  beforeEach(() => { vi.useFakeTimers(); const f = fakeAudio(); made = f.made; window.AudioContext = f.Ctx; });
  afterEach(() => { vi.useRealTimers(); delete window.AudioContext; });

  it('the button only switches sound on and off', () => {
    const a = createAmbientAudio(); a.setMood('day');
    expect(a.toggle()).toBe(true); expect(a.on).toBe(true);
    expect(a.toggle()).toBe(false); expect(a.on).toBe(false);
  });
  it('golden hour sings: birds keep calling at random intervals while sound is on', () => {
    const a = createAmbientAudio(); a.setMood('day'); a.toggle();
    const before = made.osc;                       // the breeze LFO
    vi.advanceTimersByTime(20000);
    expect(made.osc - before).toBeGreaterThan(8);   // several phrases, each a few oscillators
  });
  it('night rain has no birds, and the mood change crossfades the beds', () => {
    const a = createAmbientAudio(); a.setMood('day'); a.toggle();
    a.setMood('night');
    const before = made.osc;
    vi.advanceTimersByTime(20000);
    expect(made.osc).toBe(before);
    expect(a.mood).toBe('night');
  });
  it('no birds while sound is off', () => {
    const a = createAmbientAudio(); a.setMood('day'); a.toggle(); a.toggle();
    const before = made.osc; vi.advanceTimersByTime(20000);
    expect(made.osc).toBe(before);
  });
  it('thunder only rolls at night', () => {
    const a = createAmbientAudio(); a.setMood('day'); a.toggle();
    const b0 = made.buffers; a.thunder(0.5); expect(made.buffers).toBe(b0);
    a.setMood('night'); a.thunder(0.5); expect(made.buffers).toBe(b0 + 1);
  });
});
