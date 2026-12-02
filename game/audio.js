// audio.js — tiny synthesized sound effects for Comet Courier.
// No audio files: every beep is an oscillator through WebAudio, created
// lazily on the first user gesture so the page never needs permission
// before play starts.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Create (or resume) the audio context. Safe to call from any gesture.
  ensure() {
    if (typeof window === 'undefined' || !window.AudioContext) return;
    if (!this.ctx) {
      try {
        this.ctx = new window.AudioContext();
      } catch (err) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  // One short tone: frequency slides from `from` to `to` over `dur` seconds.
  blip(from, to, dur, type, gain) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    amp.gain.setValueAtTime(gain || 0.08, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  pickup() {
    this.blip(660, 990, 0.09, 'sine', 0.1);
  }

  deliver() {
    this.blip(523, 523, 0.1, 'triangle', 0.12);
    setTimeout(() => this.blip(784, 784, 0.14, 'triangle', 0.12), 90);
  }

  dash() {
    this.blip(300, 900, 0.16, 'sawtooth', 0.05);
  }

  nearMiss() {
    this.blip(1200, 1600, 0.07, 'sine', 0.06);
  }

  hit() {
    this.blip(220, 55, 0.3, 'sawtooth', 0.14);
  }

  waveClear() {
    this.blip(392, 392, 0.1, 'triangle', 0.1);
    setTimeout(() => this.blip(523, 523, 0.1, 'triangle', 0.1), 100);
    setTimeout(() => this.blip(659, 659, 0.18, 'triangle', 0.1), 200);
  }

  gameOver() {
    this.blip(392, 392, 0.18, 'triangle', 0.1);
    setTimeout(() => this.blip(311, 311, 0.18, 'triangle', 0.1), 180);
    setTimeout(() => this.blip(233, 180, 0.4, 'triangle', 0.1), 360);
  }
}
