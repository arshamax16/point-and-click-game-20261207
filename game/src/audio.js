// audio.js — every sound is synthesized with WebAudio, so the game ships no
// audio files and makes no network request: a soft click, a chime for a puzzle
// solved, a gull's cry, a clock's tick, and a little dawn arpeggio for the win.
// Ambience is synthesized too: a low wind loop everywhere, rain on the storm
// balcony, and a sparse music-box loop. Everything runs through one master
// gain, so M (or the sound button) mutes all of it at once.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this._ambienceOn = false;
    this._rain = null;
  }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.startAmbience();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 1;
    return this.muted;
  }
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
    osc.connect(g);
    g.connect(this.master || this.ctx.destination);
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
    osc.connect(g);
    g.connect(this.master || this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.45);
  }
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.12, i * 0.13));
    this.tone(262, 1.2, 'triangle', 0.07, 0.1);
  }
  denied() { this.tone(220, 0.12, 'square', 0.05); }

  // ---- ambience: looped filtered noise, no files -----------------------
  noiseBuffer() {
    if (this._noise) return this._noise;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this._noise = buf;
    return buf;
  }
  loopNoise(type, freq, gainVal) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer();
    src.loop = true;
    const filt = this.ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = gainVal;
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start();
    return { src, g };
  }
  startAmbience() {
    if (this._ambienceOn) return;
    this._ambienceOn = true;
    // Low wind everywhere, very quiet; rain joins on the storm balcony.
    this.loopNoise('lowpass', 400, 0.035);
    this._rain = this.loopNoise('bandpass', 1600, 0);
    this.startMusicBox();
  }
  // A sparse music-box loop: a slow waltz fragment, one note at a time,
  // quiet enough to sit under the wind. Scheduled from the audio clock so
  // it keeps time even when the tab is busy.
  startMusicBox() {
    const notes = [523, 659, 784, 659, 880, 784, 659, 587, 523, 0, 659, 0];
    let i = 0;
    const step = () => {
      if (this.ctx && !this.muted) {
        const f = notes[i % notes.length];
        if (f) this.tone(f, 0.9, 'sine', 0.045);
      }
      i++;
      this._musicTimer = setTimeout(step, 620);
    };
    this._musicTimer = setTimeout(step, 1500);
  }
  // Rain only on the balcony while the night is still stormy; it clears
  // once the ship is safe. Called when the scene (or the win) changes.
  setScene(name, won) {
    if (!this.ctx || !this._rain) return;
    const target = (name === 'balcony' && !won) ? 0.05 : 0;
    this._rain.g.gain.setTargetAtTime(target, this.ctx.currentTime, 0.8);
  }
}
