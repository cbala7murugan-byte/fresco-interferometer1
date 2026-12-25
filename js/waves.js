/* =========================================================
   Fresco Interferometer — Mathematical Wave Simulation
   y(x, t) = A * sin(k * x - ω * t + φ)
   ========================================================= */
(function (F) {
  'use strict';

  const DEFAULT_WAVENUMBER = 0.045;
  const DEFAULT_OMEGA = 3.2;

  /**
   * Evaluate a travelling sinusoidal wave at position x and time t.
   * direction = +1 travels in +x; direction = -1 travels in -x.
   */
  function evaluateWave(wave, x, t) {
    if (!wave || wave.amplitude <= 0.0001) return 0;
    const dir = wave.direction === -1 ? -1 : 1;
    const k = wave.k !== undefined ? wave.k : DEFAULT_WAVENUMBER;
    const omega = wave.omega !== undefined ? wave.omega : DEFAULT_OMEGA;
    const phase = wave.phase || 0;
    return wave.amplitude * Math.sin(k * x - dir * omega * t + phase);
  }

  /**
   * Create a clean normalized wave descriptor.
   */
  function createWave(opts) {
    return {
      id: opts.id || 'w',
      amplitude: opts.amplitude !== undefined ? opts.amplitude : 18,
      k: opts.k !== undefined ? opts.k : DEFAULT_WAVENUMBER,
      omega: opts.omega !== undefined ? opts.omega : DEFAULT_OMEGA,
      phase: opts.phase !== undefined ? opts.phase : 0,
      direction: opts.direction === -1 ? -1 : 1,
      frequencyLabel: opts.frequencyLabel || (opts.omega ? (opts.omega / DEFAULT_OMEGA).toFixed(1) + '×' : '1.0×'),
      color: opts.color || '#5ec4be',
      glow: opts.glow || 'rgba(94, 196, 190, 0.35)'
    };
  }

  /**
   * Clone a wave with optional parameter overrides.
   */
  function deriveWave(source, overrides) {
    return Object.assign({}, source, overrides || {});
  }

  /**
   * Build path length metadata for a channel defined by start (x1,y1) -> end (x2,y2).
   */
  function getChannelMetrics(ch) {
    const dx = ch.x2 - ch.x1;
    const dy = ch.y2 - ch.y1;
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length;
    const uy = dy / length;
    const nx = -uy;
    const ny = ux;
    return { dx, dy, length, ux, uy, nx, ny };
  }

  /**
   * Draw the stone-and-water architectural channel trench with animated current arrows.
   */
  function renderChannelBed(ctx, ch, t, tideDir) {
    const m = getChannelMetrics(ch);
    const width = ch.width || 44;
    const half = width * 0.5;
    const dir = tideDir === -1 ? -1 : 1;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer stone shadow lip
    ctx.beginPath();
    ctx.moveTo(ch.x1, ch.y1);
    ctx.lineTo(ch.x2, ch.y2);
    ctx.strokeStyle = 'rgba(7, 11, 18, 0.65)';
    ctx.lineWidth = width + 18;
    ctx.stroke();

    // Carved marble rim
    ctx.beginPath();
    ctx.moveTo(ch.x1, ch.y1);
    ctx.lineTo(ch.x2, ch.y2);
    ctx.strokeStyle = '#4e5963';
    ctx.lineWidth = width + 10;
    ctx.stroke();

    // Antique gold inlay hairline
    ctx.beginPath();
    ctx.moveTo(ch.x1, ch.y1);
    ctx.lineTo(ch.x2, ch.y2);
    ctx.strokeStyle = 'rgba(201, 161, 77, 0.45)';
    ctx.lineWidth = width + 3;
    ctx.stroke();

    // Deep navy water trench
    ctx.beginPath();
    ctx.moveTo(ch.x1, ch.y1);
    ctx.lineTo(ch.x2, ch.y2);
    ctx.strokeStyle = '#112a3b';
    ctx.lineWidth = width - 4;
    ctx.stroke();

    // Center water highlight
    ctx.beginPath();
    ctx.moveTo(ch.x1, ch.y1);
    ctx.lineTo(ch.x2, ch.y2);
    ctx.strokeStyle = 'rgba(54, 116, 138, 0.24)';
    ctx.lineWidth = Math.max(4, width * 0.42);
    ctx.stroke();

    // Animated directional current chevrons
    const spacing = 48;
    const speed = 28 * dir * (ch.currentScale || 1);
    const phaseOffset = ((t * speed) % spacing + spacing) % spacing;
    const count = Math.floor(m.length / spacing);

    ctx.strokeStyle = dir === 1
      ? 'rgba(115, 206, 200, 0.28)'
      : 'rgba(233, 201, 114, 0.30)';
    ctx.lineWidth = 2;

    for (let i = -1; i <= count + 1; i += 1) {
      const s = i * spacing + phaseOffset;
      if (s < 16 || s > m.length - 16) continue;
      const cx = ch.x1 + m.ux * s;
      const cy = ch.y1 + m.uy * s;
      const tipX = cx + m.ux * 7 * dir;
      const tipY = cy + m.uy * 7 * dir;
      const wing = Math.min(7, half * 0.38);
      ctx.beginPath();
      ctx.moveTo(cx - m.ux * 4 * dir + m.nx * wing, cy - m.uy * 4 * dir + m.ny * wing);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(cx - m.ux * 4 * dir - m.nx * wing, cy - m.uy * 4 * dir - m.ny * wing);
      ctx.stroke();
    }

    // Channel label plaque (optional)
    if (ch.label) {
      const lx = ch.labelX !== undefined ? ch.labelX : (ch.x1 + ch.x2) * 0.5 + m.nx * (half + 20);
      const ly = ch.labelY !== undefined ? ch.labelY : (ch.y1 + ch.y2) * 0.5 + m.ny * (half + 20);
      ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(216, 202, 169, 0.72)';
      ctx.fillText(ch.label, lx, ly);
    }

    ctx.restore();
  }

  /**
   * Render a single travelling wave along a channel segment.
   */
  function renderWaveOnChannel(ctx, ch, wave, t, opts) {
    if (!wave || wave.amplitude <= 0.15) return;
    const m = getChannelMetrics(ch);
    const options = opts || {};
    const step = options.step || 5;
    const startDist = options.startDist !== undefined ? options.startDist : 6;
    const endDist = options.endDist !== undefined ? options.endDist : m.length - 6;
    const maxOffset = ((ch.width || 44) * 0.42);
    const ampScale = options.ampScale !== undefined ? options.ampScale : 1;
    const phaseShift = options.phaseShift || 0;
    const lineWidth = options.lineWidth !== undefined
      ? options.lineWidth
      : 1.8 + Math.min(2.6, wave.amplitude / 10);

    ctx.save();
    ctx.beginPath();
    let started = false;
    for (let s = startDist; s <= endDist; s += step) {
      const sampleWave = phaseShift ? deriveWave(wave, { phase: (wave.phase || 0) + phaseShift }) : wave;
      const y = evaluateWave(sampleWave, s, t) * ampScale;
      const clampedY = F.Physics.clamp(y, -maxOffset, maxOffset);
      const px = ch.x1 + m.ux * s + m.nx * clampedY;
      const py = ch.y1 + m.uy * s + m.ny * clampedY;
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }

    if (options.glow !== false) {
      ctx.strokeStyle = options.color || wave.color || '#5ec4be';
      ctx.lineWidth = lineWidth + 3;
      ctx.globalAlpha = 0.22;
      ctx.stroke();
    }

    ctx.globalAlpha = options.alpha !== undefined ? options.alpha : 0.94;
    ctx.strokeStyle = options.color || wave.color || '#5ec4be';
    ctx.lineWidth = lineWidth;
    if (options.dash) ctx.setLineDash(options.dash);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Render a decorative Renaissance bronze wave emitter gate.
   */
  function renderWaveSource(ctx, source, t) {
    const r = source.radius || 22;
    const pulse = 0.5 + 0.5 * Math.sin(t * (source.omega || DEFAULT_OMEGA) * 1.1 + (source.phase || 0));

    ctx.save();
    ctx.translate(source.x, source.y);

    // Subtle ripple ring
    ctx.beginPath();
    ctx.arc(0, 0, r + 4 + pulse * 8, 0, Math.PI * 2);
    ctx.strokeStyle = source.color || '#5ec4be';
    ctx.globalAlpha = 0.35 * (1 - pulse * 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Bronze housing
    const grad = ctx.createRadialGradient(-4, -5, 3, 0, 0, r);
    grad.addColorStop(0, '#f0d797');
    grad.addColorStop(0.55, '#b68c3a');
    grad.addColorStop(1, '#5a4217');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#f4ebd6';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner water eye
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = '#0e2433';
    ctx.fill();
    ctx.strokeStyle = source.color || '#5ec4be';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Frequency pip label
    if (source.label) {
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillStyle = '#f4ebd6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(source.label, 0, 0);
    }

    ctx.restore();
  }

  F.Waves = {
    DEFAULT_WAVENUMBER,
    DEFAULT_OMEGA,
    evaluateWave,
    createWave,
    deriveWave,
    getChannelMetrics,
    renderChannelBed,
    renderWaveOnChannel,
    renderWaveSource
  };
})(window.Fresco = window.Fresco || {});
