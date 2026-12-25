/* =========================================================
   Fresco Interferometer — Lime Plaster Drying Mechanics
   ========================================================= */
(function (F) {
  'use strict';

  const Plaster = {
    /** Called when player adjusts a component. Starts drying or advances wet timer. */
    onAdjust(comp) {
      if (!comp || !comp.plaster || comp.plaster.locked) return { started: false, locked: false };
      const p = comp.plaster;
      let justStarted = false;
      if (!p.started) {
        p.started = true;
        justStarted = true;
      } else if (p.touchAdvance) {
        p.elapsed = Math.min(p.dryTime, p.elapsed + p.touchAdvance);
      }

      if (p.elapsed >= p.dryTime) {
        this.lockComponent(comp);
        return { started: justStarted, locked: true };
      }
      return { started: justStarted, locked: false };
    },

    lockComponent(comp) {
      const p = comp.plaster;
      if (!p) return;
      p.locked = true;
      p.elapsed = p.dryTime;
      p.relockTimer = p.temporaryLock ? (p.relockDuration || 8) : Infinity;
      comp.locked = true;
    },

    /**
     * Update drying timers for all components.
     * Returns array of events: { type: 'locked' | 'warning' | 'softened', comp }
     */
    updateAll(components, dt) {
      const events = [];
      for (let i = 0; i < components.length; i += 1) {
        const comp = components[i];
        const p = comp.plaster;
        if (!p) continue;

        if (p.locked) {
          if (p.temporaryLock && Number.isFinite(p.relockTimer)) {
            p.relockTimer -= dt;
            if (p.relockTimer <= 0) {
              p.locked = false;
              p.started = false;
              p.elapsed = 0;
              p.warned = false;
              comp.locked = false;
              events.push({ type: 'softened', comp });
            }
          }
          continue;
        }

        if (p.passive || p.started) {
          const speed = p.speedMultiplier || 1;
          p.elapsed += dt * speed;
          const remaining = p.dryTime - p.elapsed;
          if (remaining <= p.dryTime * 0.3 && !p.warned) {
            p.warned = true;
            events.push({ type: 'warning', comp });
          }
          if (p.elapsed >= p.dryTime) {
            this.lockComponent(comp);
            events.push({ type: 'locked', comp });
          }
        }
      }
      return events;
    },

    /** Return normalized remaining wet fraction in [0, 1]. */
    getWetFraction(comp) {
      if (!comp || !comp.plaster) return 1;
      const p = comp.plaster;
      if (p.locked) return 0;
      return F.Physics.clamp(1 - p.elapsed / Math.max(0.01, p.dryTime), 0, 1);
    },

    getSummary(components) {
      let total = 0;
      let wet = 0;
      let locked = 0;
      let drying = 0;
      let minRemaining = Infinity;
      for (let i = 0; i < components.length; i += 1) {
        const p = components[i].plaster;
        if (!p) continue;
        total += 1;
        if (p.locked) {
          locked += 1;
        } else {
          wet += 1;
          if (p.started || p.passive) {
            drying += 1;
            const rem = Math.max(0, p.dryTime - p.elapsed);
            if (rem < minRemaining) minRemaining = rem;
          }
        }
      }
      return {
        total,
        wet,
        locked,
        drying,
        minRemaining: Number.isFinite(minRemaining) ? minRemaining : null
      };
    },

    /** Render tactile wet plaster ring, cracks, and lock seal onto a component. */
    renderOverlay(ctx, comp, t) {
      const p = comp.plaster;
      if (!p) return;
      const r = comp.radius;
      const wetFrac = this.getWetFraction(comp);
      const dryFrac = 1 - wetFrac;

      ctx.save();

      // Plaster coating collar
      if (p.locked) {
        ctx.beginPath();
        ctx.arc(0, 0, r + 1, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(185, 174, 152, 0.85)';
        ctx.lineWidth = 4.5;
        ctx.stroke();

        // Cracked stone lines
        ctx.strokeStyle = 'rgba(42, 37, 30, 0.65)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 4; i += 1) {
          const a = i * (Math.PI * 0.5) + 0.4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45);
          ctx.lineTo(Math.cos(a + 0.15) * r * 0.95, Math.sin(a + 0.15) * r * 0.95);
          ctx.stroke();
        }

        // Lock seal badge on top-right rim
        ctx.fillStyle = '#5c4b39';
        ctx.strokeStyle = '#d8caa9';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(r * 0.72, -r * 0.72, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Minimal padlock glyph or cooldown timer
        ctx.fillStyle = '#f4ebd6';
        ctx.font = '700 9px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (p.temporaryLock && Number.isFinite(p.relockTimer)) {
          ctx.fillText(Math.ceil(p.relockTimer) + '', r * 0.72, -r * 0.72 + 0.5);
        } else {
          ctx.fillRect(r * 0.72 - 3.5, -r * 0.72 - 1, 7, 5.5);
          ctx.strokeStyle = '#f4ebd6';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(r * 0.72, -r * 0.72 - 1.5, 2.5, Math.PI, 0);
          ctx.stroke();
        }
      } else {
        // Fresh wet lime base arc
        const ringR = r + 5;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(239, 233, 220, 0.22)';
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Remaining wet plaster progress arc
        let color = '#efe9dc';
        if (p.started || p.passive) {
          if (wetFrac < 0.3) {
            color = Math.sin(t * 10) > 0 ? '#cf4638' : '#e07a5f';
          } else if (wetFrac < 0.6) {
            color = '#e09a5c';
          }
        } else {
          color = 'rgba(239, 233, 220, 0.75)';
        }

        ctx.beginPath();
        ctx.arc(0, 0, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * wetFrac);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Hairline drying cracks as it sets
        if (dryFrac > 0.45) {
          ctx.strokeStyle = 'rgba(72, 54, 42, ' + ((dryFrac - 0.45) * 0.9).toFixed(2) + ')';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(r * 0.4, -r * 0.4);
          ctx.lineTo(r * 0.85, -r * 0.1);
          if (dryFrac > 0.7) {
            ctx.moveTo(-r * 0.35, r * 0.5);
            ctx.lineTo(-r * 0.82, r * 0.25);
          }
          ctx.stroke();
        }

        // Remaining seconds chip once drying has started
        if (p.started || p.passive) {
          const secs = Math.max(0, Math.ceil(p.dryTime - p.elapsed));
          ctx.fillStyle = wetFrac < 0.3 ? '#8f2920' : '#2a3746';
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(r * 0.72, -r * 0.72, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '700 9px ui-monospace, monospace';
          ctx.fillStyle = '#f4ebd6';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(secs + '', r * 0.72, -r * 0.72 + 0.5);
        }
      }

      ctx.restore();
    }
  };

  F.Plaster = Plaster;
})(window.Fresco = window.Fresco || {});
