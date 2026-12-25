/* =========================================================
   Fresco Interferometer — Ebb & Flood Tide Reversal System
   ========================================================= */
(function (F) {
  'use strict';

  class TideSystem {
    constructor(config) {
      this.reset(config || {});
    }

    reset(config) {
      this.enabled = Boolean(config.enabled);
      this.cycleDuration = config.cycleDuration || 18;
      this.requiredCycles = config.requiredCycles || 1;
      this.state = config.initialState === 'flood' ? 'flood' : 'ebb';
      this.direction = this.state === 'ebb' ? 1 : -1;
      this.timer = this.cycleDuration;
      this.cyclesCompleted = 0;
      this.totalElapsed = 0;
      this.reverseFlash = 0;
      this.warning = false;
      this.floodPhaseShift = config.floodPhaseShift !== undefined ? config.floodPhaseShift : Math.PI * 0.5;
      this.sequence = Array.isArray(config.sequence) && config.sequence.length > 0 ? config.sequence : null;
      this.sequenceIndex = 0;
    }

    /**
     * Advance tide clock. Returns true on the exact frame a reversal occurs.
     */
    update(dt) {
      this.totalElapsed += dt;
      if (this.reverseFlash > 0) {
        this.reverseFlash = Math.max(0, this.reverseFlash - dt * 1.4);
      }

      if (!this.enabled) {
        this.warning = false;
        return false;
      }

      this.timer -= dt;
      this.warning = this.timer <= 3.5;

      if (this.timer <= 0) {
        this.reverse();
        return true;
      }
      return false;
    }

    reverse() {
      this.cyclesCompleted += 1;
      if (this.sequence) {
        this.sequenceIndex = (this.sequenceIndex + 1) % this.sequence.length;
        this.state = this.sequence[this.sequenceIndex];
      } else {
        this.state = this.state === 'ebb' ? 'flood' : 'ebb';
      }
      this.direction = this.state === 'ebb' ? 1 : -1;
      this.timer = this.cycleDuration;
      this.reverseFlash = 1;
      this.warning = false;
    }

    /**
     * Returns adjusted wave direction and phase offset induced by the current tide.
     */
    applyToWave(wave) {
      if (!this.enabled) return wave;
      const baseDir = wave.direction === -1 ? -1 : 1;
      const dir = this.state === 'ebb' ? baseDir : -baseDir;
      const phaseOffset = this.state === 'flood' && wave.tideSensitive !== false
        ? (wave.floodPhaseOffset !== undefined ? wave.floodPhaseOffset : this.floodPhaseShift)
        : 0;
      return F.Waves.deriveWave(wave, {
        direction: dir,
        phase: (wave.phase || 0) + phaseOffset
      });
    }

    getLabel() {
      if (!this.enabled) return 'STEADY EBB';
      return this.state === 'ebb' ? 'EBB TIDE →' : '← FLOOD TIDE';
    }

    getProgress() {
      if (!this.enabled || this.cycleDuration <= 0) return 0;
      return F.Physics.clamp(1 - this.timer / this.cycleDuration, 0, 1);
    }

    /** Render subtle screen-edge tide reversal pulse on the canvas. */
    renderAmbientOverlay(ctx, worldWidth, worldHeight) {
      if (this.reverseFlash <= 0) return;
      ctx.save();
      const grad = ctx.createRadialGradient(
        worldWidth * 0.5, worldHeight * 0.5, worldHeight * 0.25,
        worldWidth * 0.5, worldHeight * 0.5, worldWidth * 0.65
      );
      const color = this.state === 'flood' ? '233, 201, 114' : '67, 163, 160';
      grad.addColorStop(0, 'rgba(' + color + ', 0)');
      grad.addColorStop(1, 'rgba(' + color + ', ' + (this.reverseFlash * 0.28).toFixed(3) + ')');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, worldWidth, worldHeight);
      ctx.restore();
    }
  }

  F.TideSystem = TideSystem;
})(window.Fresco = window.Fresco || {});
