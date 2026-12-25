/* =========================================================
   Fresco Interferometer — Destructive Wave Interference
   y_total(x, t) = y1(x, t) + y2(x, t) + ...
   ========================================================= */
(function (F) {
  'use strict';

  /**
   * Compute combined wave displacement at position x and time t.
   */
  function superpose(waves, x, t) {
    let total = 0;
    for (let i = 0; i < waves.length; i += 1) {
      total += F.Waves.evaluateWave(waves[i], x, t);
    }
    return total;
  }

  /**
   * Mathematically evaluate how well a set of waves destructively cancel
   * across a full wave cycle (independent of momentary zero-crossings).
   *
   * Returns {
   *   cancellation: 0..100,
   *   rmsTotal: number,
   *   rmsReference: number,
   *   amplitudeRatio: number,
   *   state: 'cancelled' | 'stabilizing' | 'unstable' | 'constructive'
   * }
   */
  function computeCancellation(waves, sampleX, t) {
    if (!waves || waves.length === 0) {
      return { cancellation: 100, rmsTotal: 0, rmsReference: 0, amplitudeRatio: 0, state: 'cancelled' };
    }

    // Reference uncancelled RMS energy: sum of individual wave RMS amplitudes
    let rmsSumIndividual = 0;
    let maxIndividualAmp = 0;
    let minOmega = Infinity;
    for (let i = 0; i < waves.length; i += 1) {
      const a = Math.max(0, waves[i].amplitude || 0);
      rmsSumIndividual += a / Math.SQRT2;
      if (a > maxIndividualAmp) maxIndividualAmp = a;
      const w = Math.abs(waves[i].omega || F.Waves.DEFAULT_OMEGA);
      if (w > 0.01 && w < minOmega) minOmega = w;
    }

    if (rmsSumIndividual <= 0.001) {
      return { cancellation: 100, rmsTotal: 0, rmsReference: 0, amplitudeRatio: 0, state: 'cancelled' };
    }

    // If only a single wave arrives, no opposing wave exists to cancel it
    if (waves.length === 1) {
      const singleRms = (waves[0].amplitude || 0) / Math.SQRT2;
      return {
        cancellation: 0,
        rmsTotal: singleRms,
        rmsReference: singleRms,
        amplitudeRatio: 1,
        state: 'constructive'
      };
    }

    // Sample over 2 full periods of the lowest frequency so beat patterns are captured
    const windowDuration = Number.isFinite(minOmega) ? (Math.PI * 4) / minOmega : 3.2;
    const samples = 40;
    const startT = t || 0;
    let sumSq = 0;

    for (let s = 0; s < samples; s += 1) {
      const ts = startT + (s / samples) * windowDuration;
      const y = superpose(waves, sampleX || 0, ts);
      sumSq += y * y;
    }

    const rmsTotal = Math.sqrt(sumSq / samples);
    // Normalize against sum of individual RMS values:
    // Exact destructive interference -> rmsTotal = 0 -> cancellation = 100%
    // Exact constructive interference -> rmsTotal = rmsSumIndividual -> cancellation = 0%
    const ratio = rmsTotal / rmsSumIndividual;
    const cancellation = F.Physics.clamp((1 - ratio) * 100, 0, 100);

    let state = 'unstable';
    if (cancellation >= 88) state = 'cancelled';
    else if (cancellation >= 65) state = 'stabilizing';
    else if (cancellation < 25) state = 'constructive';

    return {
      cancellation,
      rmsTotal,
      rmsReference: rmsSumIndividual,
      amplitudeRatio: ratio,
      state
    };
  }

  /**
   * Render the resultant superposed waveform along a channel segment.
   */
  function renderResultantWave(ctx, ch, waves, t, cancellation) {
    if (!waves || waves.length < 2) return;
    const m = F.Waves.getChannelMetrics(ch);
    const maxOffset = (ch.width || 44) * 0.44;
    const step = 5;

    let strokeColor = '#cf4638';
    if (cancellation >= 88) strokeColor = '#f4ebd6';
    else if (cancellation >= 65) strokeColor = '#66c98e';
    else if (cancellation >= 35) strokeColor = '#e9c972';

    ctx.save();
    ctx.beginPath();
    for (let s = 8; s <= m.length - 8; s += step) {
      const y = superpose(waves, s, t);
      const clamped = F.Physics.clamp(y, -maxOffset, maxOffset);
      const px = ch.x1 + m.ux * s + m.nx * clamped;
      const py = ch.y1 + m.uy * s + m.ny * clamped;
      if (s === 8) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = cancellation >= 88 ? 2.4 : 3;
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = cancellation >= 88 ? 8 : 6;
    ctx.globalAlpha = cancellation >= 88 ? 0.9 : 0.95;
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Render a circular bronze interference junction basin showing live waves and cancellation %.
   */
  function renderJunction(ctx, junction, waves, result, t) {
    const r = junction.radius || 38;
    const pct = Math.round(result.cancellation);
    const targetPct = junction.targetCancellation || 85;
    const isMet = result.cancellation >= targetPct;

    let accent = '#cf4638';
    if (isMet) accent = '#58b07b';
    else if (result.cancellation >= 60) accent = '#e9c972';

    ctx.save();
    ctx.translate(junction.x, junction.y);

    // Outer ambient glow
    const glowGrad = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r + 22);
    glowGrad.addColorStop(0, isMet ? 'rgba(88, 176, 123, 0.34)' : 'rgba(207, 70, 56, 0.24)');
    glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r + 22, 0, Math.PI * 2);
    ctx.fill();

    // Stone bezel
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = '#313d4a';
    ctx.fill();
    ctx.strokeStyle = isMet ? '#e9c972' : 'rgba(201, 161, 77, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Water basin interior
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#0e2230';
    ctx.fill();

    // Clip mini oscilloscope inside basin
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
    ctx.clip();

    // Baseline
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.strokeStyle = 'rgba(244, 235, 214, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw individual component waves faintly
    const span = r * 0.88;
    const sampleXBase = junction.sampleX || 0;
    for (let wi = 0; wi < Math.min(waves.length, 3); wi += 1) {
      const w = waves[wi];
      ctx.beginPath();
      for (let px = -span; px <= span; px += 3) {
        const y = F.Waves.evaluateWave(w, sampleXBase + px * 1.1, t) * 0.62;
        if (px === -span) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      ctx.strokeStyle = w.color || (wi === 0 ? '#5ec4be' : '#e9c972');
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Draw resultant superposed wave sharply
    ctx.beginPath();
    for (let px = -span; px <= span; px += 3) {
      const y = superpose(waves, sampleXBase + px * 1.1, t) * 0.65;
      const cy = F.Physics.clamp(y, -r + 5, r - 5);
      if (px === -span) ctx.moveTo(px, cy);
      else ctx.lineTo(px, cy);
    }
    ctx.strokeStyle = isMet ? '#eaf7ee' : (result.cancellation >= 60 ? '#f3dc93' : '#ff7b6b');
    ctx.lineWidth = isMet ? 2.6 : 2.8;
    ctx.stroke();
    ctx.restore();

    // Progress arc showing cancellation percentage
    const progressAngle = (F.Physics.clamp(result.cancellation, 0, 100) / 100) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 3, -Math.PI / 2, -Math.PI / 2 + progressAngle);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Label plaque underneath basin
    const plaqueY = r + 20;
    ctx.fillStyle = 'rgba(13, 21, 32, 0.88)';
    ctx.strokeStyle = isMet ? 'rgba(88, 176, 123, 0.8)' : 'rgba(201, 161, 77, 0.45)';
    ctx.lineWidth = 1.2;
    const pw = 66;
    const ph = 20;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-pw * 0.5, plaqueY - ph * 0.5, pw, ph, 10) : ctx.rect(-pw * 0.5, plaqueY - ph * 0.5, pw, ph);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillStyle = isMet ? '#8ee2ad' : '#f4ebd6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pct + '%', 0, plaqueY + 0.5);

    if (junction.label) {
      ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(233, 201, 114, 0.85)';
      ctx.fillText(junction.label, 0, -r - 15);
    }

    ctx.restore();
  }

  F.Interference = {
    superpose,
    computeCancellation,
    renderResultantWave,
    renderJunction
  };
})(window.Fresco = window.Fresco || {});
