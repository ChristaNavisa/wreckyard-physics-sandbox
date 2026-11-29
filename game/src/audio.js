// audio.js — every sound in WRECKYARD is synthesized live with WebAudio.
// No audio files ship with the game: short oscillator blips and filtered
// noise bursts make thuds, snaps, booms and win chimes.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastThud = 0;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  unlock() { this.ensure(); }

  blip(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  noiseBurst(dur, vol = 0.25, lowpass = 1200) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
  }

  thud(strength = 0.5) {
    const now = performance.now();
    if (now - this.lastThud < 70) return; // impacts arrive in bursts; keep one
    this.lastThud = now;
    this.blip(90 + strength * 40, 0.12, 'triangle', 0.1 + strength * 0.16, 45);
    this.noiseBurst(0.08, 0.05 + strength * 0.08, 500);
  }

  snap() {
    this.noiseBurst(0.09, 0.2, 3200);
    this.blip(620, 0.07, 'square', 0.06, 180);
  }

  pop() {
    this.blip(520, 0.09, 'sine', 0.14, 980);
    this.noiseBurst(0.05, 0.1, 4000);
  }

  boom() {
    this.noiseBurst(0.7, 0.5, 700);
    this.blip(70, 0.6, 'sine', 0.4, 28);
    this.blip(48, 0.8, 'triangle', 0.3, 24);
  }

  click() { this.blip(880, 0.04, 'square', 0.05); }

  place() { this.blip(340, 0.08, 'triangle', 0.1, 520); }

  chime() {
    // A little rising arpeggio when a challenge is completed.
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.22, 'sine', 0.14), i * 95);
    });
  }

  fanfare() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.25, 'triangle', 0.13), i * 110);
    });
  }
}
