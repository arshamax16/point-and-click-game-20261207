// audio.js — every sound is synthesized with WebAudio, so the game ships no
// audio files and makes no network request: a soft click, a chime for a puzzle
// solved, a gull's cry, a clock's tick, and a little dawn arpeggio for the win.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
  tone(freq, dur, type, gain, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain || 0.12, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }
  click() { this.tone(660, 0.07, 'triangle', 0.08); }
  pickup() { this.tone(523, 0.12, 'sine', 0.12); this.tone(784, 0.16, 'sine', 0.10, 0.08); }
  chime() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.35, 'sine', 0.11, i * 0.09)); }
  tick() { this.tone(1200, 0.04, 'square', 0.04); this.tone(900, 0.05, 'square', 0.04, 0.25); }
  gull() {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400, t0);
    osc.frequency.linearRampToValueAtTime(900, t0 + 0.18);
    osc.frequency.linearRampToValueAtTime(1500, t0 + 0.32);
    g.gain.setValueAtTime(0.05, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.45);
  }
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.12, i * 0.13));
    this.tone(262, 1.2, 'triangle', 0.07, 0.1);
  }
  denied() { this.tone(220, 0.12, 'square', 0.05); }
}
