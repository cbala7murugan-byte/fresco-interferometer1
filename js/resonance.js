/* =========================================================
   Fresco Interferometer — Resonance & Damage Management
   ========================================================= */
(function (F) {
  'use strict';

  class ResonanceSystem {
    constructor(config) {
      this.reset(config || {});
    }

    reset(config) {
      this.value = config.initialValue || 12;
      this.max = 100;
      this.integrity = 100;
      this.warningThreshold = config.warningThreshold || 58;
      this.dangerThreshold = config.dangerThreshold || 78;
      this.gainRate = config.gainRate || 9.5;
      this.decayRate = config.decayRate || 11.5;
      this.damageRate = config.damageRate || 16;
      this.repairRate = config.repairRate || 2.5;
      this.peakResonance = this.value;
      this.overloadCount = 0;
      this.wasOverloaded = false;
      this.tookDamage = false;
      this.damageCooldown = 0;
      this.channelResonance = Object.create(null);
    }

    /**
     * Update resonance from live junction cancellation results.
     * junctionStates: [{ id, cancellation, targetCancellation, weight }]
     * Returns { warning, overloaded, newlyOverloaded, failed, damageEvent }
     */
    update(dt, junctionStates, hazardBoost) {
      if (this.damageCooldown > 0) {
        this.damageCooldown = Math.max(0, this.damageCooldown - dt);
      }

      let weightedDeficit = 0;
      let totalWeight = 0;

      for (let i = 0; i < junctionStates.length; i += 1) {
        const j = junctionStates[i];
        const w = j.weight || 1;
        const target = j.targetCancellation || 82;
        const prev = this.channelResonance[j.id] || 0;
        let next = prev;

        if (j.cancellation >= target) {
          next = Math.max(0, prev - this.decayRate * 1.35 * dt);
        } else if (j.cancellation >= target - 18) {
          next = Math.max(0, prev - this.decayRate * 0.25 * dt);
        } else {
          const severity = (target - j.cancellation) / Math.max(20, target);
          next = Math.min(100, prev + this.gainRate * (0.45 + severity * 1.3) * dt);
        }
        this.channelResonance[j.id] = next;

        const normDeficit = j.cancellation >= target
          ? -1.0 * ((j.cancellation - target) / Math.max(10, 100 - target) + 0.45)
          : ((target - j.cancellation) / Math.max(20, target));
        weightedDeficit += normDeficit * w;
        totalWeight += w;
      }

      const avg = totalWeight > 0 ? weightedDeficit / totalWeight : -0.5;
      const delta = (avg >= 0 ? avg * this.gainRate : avg * this.decayRate) + (hazardBoost || 0);
      this.value = F.Physics.clamp(this.value + delta * dt, 0, this.max);
      if (this.value > this.peakResonance) {
        this.peakResonance = this.value;
      }

      const warning = this.value >= this.warningThreshold;
      const overloaded = this.value >= this.dangerThreshold;
      let newlyOverloaded = false;
      let damageEvent = false;

      if (overloaded) {
        if (!this.wasOverloaded) {
          newlyOverloaded = true;
          this.overloadCount += 1;
        }
        const overloadIntensity = 0.55 + ((this.value - this.dangerThreshold) / Math.max(1, this.max - this.dangerThreshold));
        this.integrity = Math.max(0, this.integrity - this.damageRate * overloadIntensity * dt);
        this.tookDamage = true;
        if (this.damageCooldown <= 0) {
          damageEvent = true;
          this.damageCooldown = 1.4;
        }
      } else if (avg < -0.3 && this.integrity < 100) {
        this.integrity = Math.min(100, this.integrity + this.repairRate * dt);
      }

      this.wasOverloaded = overloaded;

      return {
        warning,
        overloaded,
        newlyOverloaded,
        damageEvent,
        failed: this.integrity <= 0
      };
    }

    getStateLabel() {
      if (this.value >= this.dangerThreshold) return 'CRITICAL';
      if (this.value >= this.warningThreshold) return 'ELEVATED';
      if (this.value <= 25) return 'CALM';
      return 'STABLE';
    }

    /** Render subtle crimson resonance warning vignette when elevated/critical. */
    renderWarningOverlay(ctx, worldWidth, worldHeight, t) {
      if (this.value < this.warningThreshold) return;
      const severity = F.Physics.clamp(
        (this.value - this.warningThreshold) / (this.max - this.warningThreshold),
        0,
        1
      );
      const pulse = 0.65 + 0.35 * Math.sin(t * (this.value >= this.dangerThreshold ? 9 : 4.5));
      ctx.save();
      const grad = ctx.createRadialGradient(
        worldWidth * 0.5, worldHeight * 0.5, worldHeight * 0.28,
        worldWidth * 0.5, worldHeight * 0.5, worldWidth * 0.68
      );
      grad.addColorStop(0, 'rgba(207, 70, 56, 0)');
      grad.addColorStop(1, 'rgba(207, 70, 56, ' + (severity * pulse * 0.36).toFixed(3) + ')');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, worldWidth, worldHeight);
      ctx.restore();
    }
  }

  F.ResonanceSystem = ResonanceSystem;
})(window.Fresco = window.Fresco || {});
