'use strict';

// ── BACKGROUND MUSIC ────────────────────────────────────────
class BGMusicPlayer {
  constructor(src) {
    this._src     = src;
    this._audio   = null;
    this._enabled = true;
    this._playing = false;
  }

  _ensure() {
    if (!this._audio) {
      this._audio = new Audio(this._src);
      this._audio.loop   = true;
      this._audio.volume = 0.35;
    }
  }

  start() {
    this._ensure();
    this._playing = true;
    if (this._enabled) this._audio.play().catch(() => {});
  }

  setEnabled(on) {
    this._enabled = on;
    this._ensure();
    if (on && this._playing) this._audio.play().catch(() => {});
    else if (!on)            this._audio.pause();
  }

  stop() {
    if (this._audio) { this._audio.pause(); this._audio.currentTime = 0; }
    this._playing = false;
  }
}

const BGMusic = new BGMusicPlayer('assets/audio/hanh-trinh-10-nam-cung-nhau-v1.mp3');

// ── SOUND EFFECTS ENGINE ─────────────────────────────────────
class AudioEngine {
  constructor() { this._ctx = null; this._enabled = true; }

  init() {
    if (!this._ctx)
      this._ctx = new (window.AudioContext || window.webkitAudioContext)();
  }

  setEnabled(on) { this._enabled = on; }

  play(type) {
    if (!this._ctx || !this._enabled) return;
    const S = {
      jump:    { f: [320, 500],            d: .12, t: 'square',   v: .08 },
      land:    { f: [200, 140],            d: .08, t: 'square',   v: .05 },
      deploy:  { f: [700, 900, 1100],      d: .22, t: 'sine',     v: .12 },
      collect: { f: [550, 750],            d: .15, t: 'sine',     v: .10 },
      bug:     { f: [260, 160, 110],       d: .28, t: 'sawtooth', v: .12 },
      shield:  { f: [450, 650, 450],       d: .20, t: 'triangle', v: .10 },
      slow:    { f: [300, 200, 150],       d: .35, t: 'sawtooth', v: .10 },
      ms:      { f: [500, 700, 900, 1100], d: .60, t: 'sine',     v: .15 },
      over:    { f: [440, 300, 200, 110],  d: .70, t: 'square',   v: .15 },
    };
    const s = S[type] || S.collect;
    const o = this._ctx.createOscillator();
    const g = this._ctx.createGain();
    o.connect(g); g.connect(this._ctx.destination);
    o.type = s.t;
    g.gain.setValueAtTime(s.v, this._ctx.currentTime);
    s.f.forEach((freq, i) =>
      o.frequency.setValueAtTime(freq, this._ctx.currentTime + i * (s.d / s.f.length))
    );
    g.gain.exponentialRampToValueAtTime(.001, this._ctx.currentTime + s.d + .05);
    o.start(this._ctx.currentTime);
    o.stop(this._ctx.currentTime + s.d + .1);
  }
}

const SoundEngine = new AudioEngine();
