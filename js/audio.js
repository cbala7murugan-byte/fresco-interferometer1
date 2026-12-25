/* =========================================================
   Fresco Interferometer — Web Audio Renaissance Synthesizer
   ========================================================= */
(function (F) {
  'use strict';

  // D Dorian scale frequencies for atmospheric Renaissance lute harmony
  const DORIAN_NOTES = [293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 587.33];
  const PROGRESSION = [
    [0, 2, 4], // Dm
    [3, 5, 0], // G (inverted)
    [2, 4, 6], // Fmaj
    [0, 4, 7]  // Dm high
  ];

  const AudioSystem = {
    ctx: null,
    sfxGain: null,
    musicGain: null,
    musicTimer: null,
    stepIdx: 0,
    unlocked: false,
    settings: {
      soundEnabled: true,
      musicEnabled: true,
      sfxVolume: 0.75,
      musicVolume: 0.45
    },

    init() {
      const unlock = () => {
        this.ensureContext();
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    },

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain.connect(this.ctx.destination);
        this.musicGain.connect(this.ctx.destination);
        this.applySettings(this.settings);
        this.unlocked = true;
        this.startMusicLoop();
      } catch (_) {
        this.ctx = null;
      }
      return this.ctx;
    },

    applySettings(settings) {
      this.settings = Object.assign({}, this.settings, settings || {});
      if (this.sfxGain && this.ctx) {
        const sfxVol = this.settings.soundEnabled ? Math.max(0, Math.min(1, this.settings.sfxVolume)) : 0;
        this.sfxGain.gain.setTargetAtTime(sfxVol, this.ctx.currentTime, 0.05);
      }
      if (this.musicGain && this.ctx) {
        const musVol = this.settings.musicEnabled ? Math.max(0, Math.min(1, this.settings.musicVolume)) * 0.22 : 0;
        this.musicGain.gain.setTargetAtTime(musVol, this.ctx.currentTime, 0.08);
      }
      if (this.settings.musicEnabled && this.ctx && !this.musicTimer) {
        this.startMusicLoop();
      } else if (!this.settings.musicEnabled && this.musicTimer) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    },

    startMusicLoop() {
      if (this.musicTimer || !this.settings.musicEnabled) return;
      this.musicTimer = window.setInterval(() => {
        if (!this.ctx || !this.settings.musicEnabled || this.ctx.state !== 'running') return;
        const chordIdx = Math.floor(this.stepIdx / 4) % PROGRESSION.length;
        const noteInChord = this.stepIdx % 4;
        const chord = PROGRESSION[chordIdx];
        const noteDegree = noteInChord === 3 ? chord[1] : chord[noteInChord];
        const freq = DORIAN_NOTES[noteDegree] * (noteInChord === 0 ? 0.5 : 1);
        this.playPluck(freq, 0.55, 1.35, this.musicGain);
        this.stepIdx += 1;
      }, 920);
    },

    playPluck(freq, gainAmt, duration, destination) {
      if (!this.ctx || !destination) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq * 4, now);
      filter.frequency.exponentialRampToValueAtTime(freq * 1.4, now + duration);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(gainAmt, now + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(env);
      env.connect(destination);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + duration + 0.04);
      osc2.stop(now + duration + 0.04);
    },

    playTone(freq, type, gainAmt, duration, slideTo) {
      if (!this.settings.soundEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(gainAmt, now + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    },

    onLevelStart() {
      if (!this.settings.soundEnabled || !this.ensureContext()) return;
      this.playPluck(293.66, 0.25, 0.8, this.sfxGain);
      window.setTimeout(() => this.playPluck(440.00, 0.22, 0.9, this.sfxGain), 110);
    },

    playRotate(compType) {
      const pitch = compType === 'phase' ? 520 : (compType === 'tuner' ? 620 : (compType === 'splitter' ? 460 : 380));
      this.playTone(pitch, 'triangle', 0.16, 0.11, pitch * 1.18);
    },

    playAlign() {
      if (!this.settings.soundEnabled || !this.ensureContext()) return;
      this.playPluck(440, 0.22, 0.9, this.sfxGain);
      window.setTimeout(() => this.playPluck(587.33, 0.24, 1.1, this.sfxGain), 90);
    },

    playTideReverse() {
      this.playTone(196, 'sine', 0.26, 0.65, 130);
      window.setTimeout(() => this.playTone(293.66, 'triangle', 0.14, 0.55, 220), 140);
    },

    playPlasterDry() {
      this.playTone(170, 'square', 0.09, 0.16, 95);
    },

    playLocked() {
      this.playTone(135, 'sawtooth', 0.08, 0.14, 92);
    },

    playWarning() {
      this.playTone(246.94, 'sawtooth', 0.08, 0.28, 220);
    },

    playVictory() {
      if (!this.settings.soundEnabled || !this.ensureContext()) return;
      const notes = [293.66, 369.99, 440.00, 587.33];
      notes.forEach((n, idx) => {
        window.setTimeout(() => this.playPluck(n, 0.26, 1.35, this.sfxGain), idx * 120);
      });
    },

    playGameOver() {
      if (!this.settings.soundEnabled || !this.ensureContext()) return;
      const notes = [329.63, 293.66, 246.94, 196.00];
      notes.forEach((n, idx) => {
        window.setTimeout(() => this.playPluck(n, 0.22, 0.9, this.sfxGain), idx * 140);
      });
    },

    setIntensity() {
      // Reserved for future adaptive mix scaling
    }
  };

  AudioSystem.init();
  F.Audio = AudioSystem;
})(window.Fresco = window.Fresco || {});
