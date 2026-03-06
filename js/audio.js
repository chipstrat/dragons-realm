/**
 * Dragon's Realm - Audio Engine
 * Web Audio API synthesized sound effects
 * Uses triangle and sine waves for a soft, modern sound palette
 */

export class Audio {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.masterVolume = 0.4;
  }

  /**
   * Initialize the AudioContext. Must be called from a user gesture.
   */
  init() {
    if (this.initialized) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.initialized = true;
  }

  /**
   * Base tone player.
   * @param {number} freq - Frequency in Hz
   * @param {number} duration - Duration in seconds
   * @param {string} type - Oscillator type (sine, triangle, square, sawtooth)
   * @param {number} volume - Gain 0-1
   */
  _playTone(freq, duration, type = 'triangle', volume = 0.3) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(volume * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  /**
   * Play a sequence of tones with timing offsets.
   * @param {Array} notes - [{freq, duration, type, volume, delay}]
   */
  _playSequence(notes) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    for (const note of notes) {
      const t = now + (note.delay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = note.type || 'triangle';
      osc.frequency.setValueAtTime(note.freq, t);

      const vol = (note.volume || 0.3) * this.masterVolume;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (note.duration || 0.15));

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + (note.duration || 0.15));
    }
  }

  // ---- Player actions ----

  jump() {
    this._playTone(320, 0.15, 'triangle', 0.3);
    this._playTone(480, 0.12, 'sine', 0.2);
  }

  doubleJump() {
    this._playSequence([
      { freq: 400, duration: 0.1, type: 'triangle', volume: 0.3, delay: 0 },
      { freq: 600, duration: 0.15, type: 'sine', volume: 0.25, delay: 0.06 },
    ]);
  }

  flap() {
    // Wing flap - soft whoosh-like sound
    this._playSequence([
      { freq: 180, duration: 0.08, type: 'triangle', volume: 0.2, delay: 0 },
      { freq: 260, duration: 0.12, type: 'sine', volume: 0.15, delay: 0.04 },
      { freq: 200, duration: 0.1, type: 'triangle', volume: 0.1, delay: 0.08 },
    ]);
  }

  fireball() {
    this._playSequence([
      { freq: 120, duration: 0.15, type: 'sawtooth', volume: 0.2, delay: 0 },
      { freq: 200, duration: 0.2, type: 'triangle', volume: 0.25, delay: 0.05 },
      { freq: 80, duration: 0.25, type: 'sine', volume: 0.15, delay: 0.1 },
    ]);
  }

  fireBreath() {
    // Continuous burst feel
    this._playSequence([
      { freq: 100, duration: 0.3, type: 'sawtooth', volume: 0.15, delay: 0 },
      { freq: 150, duration: 0.25, type: 'triangle', volume: 0.2, delay: 0.05 },
      { freq: 90, duration: 0.35, type: 'sine', volume: 0.15, delay: 0.1 },
      { freq: 130, duration: 0.2, type: 'triangle', volume: 0.1, delay: 0.2 },
    ]);
  }

  // ---- Collectibles ----

  collectGem() {
    this._playSequence([
      { freq: 587, duration: 0.1, type: 'sine', volume: 0.25, delay: 0 },
      { freq: 784, duration: 0.15, type: 'sine', volume: 0.3, delay: 0.08 },
    ]);
  }

  collectHeart() {
    this._playSequence([
      { freq: 523, duration: 0.12, type: 'triangle', volume: 0.3, delay: 0 },
      { freq: 659, duration: 0.12, type: 'triangle', volume: 0.3, delay: 0.1 },
      { freq: 784, duration: 0.2, type: 'sine', volume: 0.25, delay: 0.2 },
    ]);
  }

  collectDragonGem() {
    // Ascending magical arpeggio
    this._playSequence([
      { freq: 523, duration: 0.15, type: 'sine', volume: 0.3, delay: 0 },
      { freq: 659, duration: 0.15, type: 'sine', volume: 0.3, delay: 0.1 },
      { freq: 784, duration: 0.15, type: 'sine', volume: 0.3, delay: 0.2 },
      { freq: 1047, duration: 0.3, type: 'triangle', volume: 0.35, delay: 0.3 },
      { freq: 1319, duration: 0.4, type: 'sine', volume: 0.2, delay: 0.4 },
    ]);
  }

  // ---- Combat ----

  stomp() {
    this._playTone(160, 0.12, 'triangle', 0.35);
    this._playTone(100, 0.15, 'sine', 0.2);
  }

  hit() {
    this._playSequence([
      { freq: 200, duration: 0.08, type: 'square', volume: 0.25, delay: 0 },
      { freq: 120, duration: 0.15, type: 'triangle', volume: 0.3, delay: 0.04 },
    ]);
  }

  die() {
    this._playSequence([
      { freq: 400, duration: 0.15, type: 'triangle', volume: 0.3, delay: 0 },
      { freq: 300, duration: 0.15, type: 'triangle', volume: 0.25, delay: 0.12 },
      { freq: 200, duration: 0.2, type: 'sine', volume: 0.2, delay: 0.24 },
      { freq: 100, duration: 0.4, type: 'sine', volume: 0.15, delay: 0.36 },
    ]);
  }

  // ---- Boss ----

  bossHit() {
    this._playSequence([
      { freq: 250, duration: 0.1, type: 'square', volume: 0.3, delay: 0 },
      { freq: 180, duration: 0.15, type: 'triangle', volume: 0.3, delay: 0.06 },
      { freq: 300, duration: 0.1, type: 'sine', volume: 0.2, delay: 0.12 },
    ]);
  }

  bossDefeat() {
    this._playSequence([
      { freq: 200, duration: 0.2, type: 'triangle', volume: 0.3, delay: 0 },
      { freq: 250, duration: 0.2, type: 'triangle', volume: 0.3, delay: 0.15 },
      { freq: 300, duration: 0.2, type: 'sine', volume: 0.3, delay: 0.3 },
      { freq: 400, duration: 0.2, type: 'sine', volume: 0.3, delay: 0.45 },
      { freq: 500, duration: 0.2, type: 'sine', volume: 0.25, delay: 0.6 },
      { freq: 600, duration: 0.4, type: 'triangle', volume: 0.35, delay: 0.75 },
    ]);
  }

  // ---- Level events ----

  levelComplete() {
    this._playSequence([
      { freq: 523, duration: 0.15, type: 'triangle', volume: 0.3, delay: 0 },
      { freq: 659, duration: 0.15, type: 'triangle', volume: 0.3, delay: 0.12 },
      { freq: 784, duration: 0.15, type: 'sine', volume: 0.3, delay: 0.24 },
      { freq: 1047, duration: 0.35, type: 'sine', volume: 0.35, delay: 0.36 },
    ]);
  }

  checkpoint() {
    this._playSequence([
      { freq: 440, duration: 0.1, type: 'sine', volume: 0.25, delay: 0 },
      { freq: 660, duration: 0.2, type: 'triangle', volume: 0.3, delay: 0.08 },
    ]);
  }

  growthEvolution() {
    // Dramatic ascending scale with harmonics
    this._playSequence([
      { freq: 262, duration: 0.2, type: 'triangle', volume: 0.3, delay: 0 },
      { freq: 330, duration: 0.2, type: 'triangle', volume: 0.3, delay: 0.15 },
      { freq: 392, duration: 0.2, type: 'sine', volume: 0.3, delay: 0.3 },
      { freq: 523, duration: 0.2, type: 'sine', volume: 0.3, delay: 0.45 },
      { freq: 659, duration: 0.25, type: 'triangle', volume: 0.35, delay: 0.6 },
      { freq: 784, duration: 0.25, type: 'sine', volume: 0.35, delay: 0.75 },
      // Harmonic layer
      { freq: 1047, duration: 0.5, type: 'sine', volume: 0.2, delay: 0.85 },
      { freq: 524, duration: 0.5, type: 'triangle', volume: 0.15, delay: 0.85 },
    ]);
  }

  // ---- UI ----

  menuSelect() {
    this._playTone(520, 0.08, 'sine', 0.2);
  }

  pause() {
    this._playSequence([
      { freq: 440, duration: 0.08, type: 'triangle', volume: 0.2, delay: 0 },
      { freq: 330, duration: 0.12, type: 'triangle', volume: 0.15, delay: 0.06 },
    ]);
  }

  // ---- Environment ----

  lavaHiss() {
    // Sizzling hiss
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(3000, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.15 * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(now);
    noise.stop(now + 0.3);
  }

  poisonBubble() {
    this._playSequence([
      { freq: 100, duration: 0.08, type: 'sine', volume: 0.15, delay: 0 },
      { freq: 150, duration: 0.1, type: 'sine', volume: 0.2, delay: 0.06 },
      { freq: 80, duration: 0.12, type: 'sine', volume: 0.1, delay: 0.12 },
    ]);
  }

  iceSlide() {
    // Shimmering slide
    this._playSequence([
      { freq: 800, duration: 0.1, type: 'sine', volume: 0.1, delay: 0 },
      { freq: 1200, duration: 0.08, type: 'sine', volume: 0.08, delay: 0.05 },
      { freq: 600, duration: 0.12, type: 'triangle', volume: 0.1, delay: 0.1 },
    ]);
  }

  cloudPop() {
    this._playSequence([
      { freq: 400, duration: 0.06, type: 'sine', volume: 0.2, delay: 0 },
      { freq: 300, duration: 0.1, type: 'triangle', volume: 0.15, delay: 0.04 },
    ]);
  }

  // ---- Victory ----

  gameWin() {
    // Triumphant melody
    this._playSequence([
      // Main melody
      { freq: 523, duration: 0.2, type: 'triangle', volume: 0.3, delay: 0 },
      { freq: 659, duration: 0.2, type: 'triangle', volume: 0.3, delay: 0.18 },
      { freq: 784, duration: 0.2, type: 'triangle', volume: 0.3, delay: 0.36 },
      { freq: 1047, duration: 0.5, type: 'sine', volume: 0.35, delay: 0.54 },
      // Harmony
      { freq: 523, duration: 0.5, type: 'sine', volume: 0.15, delay: 0.54 },
      { freq: 784, duration: 0.5, type: 'sine', volume: 0.15, delay: 0.54 },
      // Resolve
      { freq: 1175, duration: 0.3, type: 'triangle', volume: 0.3, delay: 0.9 },
      { freq: 1319, duration: 0.3, type: 'sine', volume: 0.3, delay: 1.05 },
      { freq: 1568, duration: 0.6, type: 'sine', volume: 0.35, delay: 1.2 },
      // Final chord harmony
      { freq: 784, duration: 0.6, type: 'sine', volume: 0.15, delay: 1.2 },
      { freq: 1047, duration: 0.6, type: 'triangle', volume: 0.15, delay: 1.2 },
    ]);
  }

  // ---- Generic play dispatcher (used by game.js) ----

  play(name) {
    if (!this.ctx) this.init();
    const map = {
      menuSelect: 'menuSelect',
      gem: 'collectGem',
      health: 'collectHeart',
      growUp: 'collectDragonGem',
      collect: 'collectGem',
      checkpoint: 'checkpoint',
      hit: 'hit',
      stomp: 'stomp',
      bossHit: 'bossHit',
      bossDefeat: 'bossDefeat',
      death: 'die',
      gameOver: 'die',
      levelComplete: 'levelComplete',
      lava: 'lavaHiss',
      poison: 'poisonBubble',
      victory: 'gameWin',
    };
    const method = map[name] || name;
    if (typeof this[method] === 'function' && method[0] !== '_') {
      this[method]();
    }
  }

  // ---- Music stubs (no continuous music in synthesized audio) ----

  playMusic(level, bossVariant) {
    // Music would require a more complex system; stub for now
  }

  pauseMusic() {}
  resumeMusic() {}
  stopMusic() {}
}
