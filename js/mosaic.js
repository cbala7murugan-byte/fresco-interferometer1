/* =========================================================
   Fresco Interferometer — Interactive Mosaic Components
   ========================================================= */
(function (F) {
  'use strict';

  const DEFAULT_RADIUS = 30;
  const HARMONICS = [0.75, 1.0, 1.25, 1.5];

  function createComponent(def) {
    const type = def.type || 'reflector';
    const initialAngle = def.angle !== undefined ? def.angle : 0;
    const comp = {
      id: def.id,
      label: def.label || '',
      type,
      x: def.x || 0,
      y: def.y || 0,
      radius: def.radius || DEFAULT_RADIUS,
      angle: F.Physics.normalizeAngleDeg(initialAngle),
      displayAngle: F.Physics.normalizeAngleDeg(initialAngle),
      stepDeg: def.stepDeg || (type === 'reflector' ? 45 : 90),
      phasePerStep: def.phasePerStep !== undefined ? def.phasePerStep : (Math.PI * 0.5),
      phaseBase: def.phaseBase || 0,
      signalStrength: def.signalStrength !== undefined ? def.signalStrength : 1,
      connected: def.connected !== false,
      targetEbbAngle: def.targetEbbAngle,
      targetFloodAngle: def.targetFloodAngle,
      splitRatioBase: def.splitRatioBase !== undefined ? def.splitRatioBase : 0.5,
      // Frequency tuner state (index into HARMONICS or custom array)
      harmonics: def.harmonics || HARMONICS.slice(),
      harmonicIndex: def.harmonicIndex !== undefined ? def.harmonicIndex : 1,
      // Optional sliding rail
      rail: def.rail ? Object.assign({}, def.rail) : null,
      slideT: def.slideT !== undefined ? def.slideT : 0.5,
      slidePhaseSpan: def.slidePhaseSpan !== undefined ? def.slidePhaseSpan : Math.PI * 2,
      // Optional plaster coating (activated by js/plaster.js)
      plaster: def.plaster ? Object.assign({
        wet: true,
        dryTime: 20,
        elapsed: 0,
        started: false,
        passive: false,
        locked: false,
        warned: false
      }, def.plaster) : null,
      // Interaction state
      draggable: Boolean(def.rail),
      rotatable: def.rotatable !== undefined ? def.rotatable : type !== 'slider',
      selected: false,
      hovered: false,
      hintActive: false,
      locked: false,
      pulse: 0,
      lastTouchedAt: -10,
      inputWaveId: def.inputWaveId || null,
      outputJunctionIds: def.outputJunctionIds || [],
      outputChannelIds: def.outputChannelIds || []
    };

    if (comp.rail) {
      comp.x = F.Physics.lerp(comp.rail.x1, comp.rail.x2, comp.slideT);
      comp.y = F.Physics.lerp(comp.rail.y1, comp.rail.y2, comp.slideT);
    }

    return comp;
  }

  function isLocked(comp) {
    return Boolean(comp.locked || (comp.plaster && comp.plaster.locked));
  }

  function rotate(comp, direction) {
    if (!comp || !comp.rotatable || isLocked(comp)) return false;
    if (comp.type === 'tuner') {
      const len = comp.harmonics.length;
      comp.harmonicIndex = (comp.harmonicIndex + (direction >= 0 ? 1 : -1) + len) % len;
      comp.angle = F.Physics.normalizeAngleDeg(comp.harmonicIndex * (360 / len));
    } else {
      const step = comp.stepDeg || 90;
      comp.angle = F.Physics.normalizeAngleDeg(comp.angle + (direction >= 0 ? step : -step));
    }
    comp.pulse = 1;
    return true;
  }

  function setSlidePosition(comp, worldX, worldY) {
    if (!comp || !comp.rail || isLocked(comp)) return false;
    const proj = F.Physics.projectOnSegment(worldX, worldY, comp.rail.x1, comp.rail.y1, comp.rail.x2, comp.rail.y2);
    const changed = Math.abs(proj.t - comp.slideT) > 0.008;
    comp.slideT = proj.t;
    comp.x = proj.x;
    comp.y = proj.y;
    if (changed) comp.pulse = 0.8;
    return changed;
  }

  function updateVisuals(comp, dt) {
    const diff = F.Physics.angleDiffDeg(comp.displayAngle, comp.angle);
    comp.displayAngle = F.Physics.normalizeAngleDeg(comp.displayAngle + diff * Math.min(1, dt * 14));
    if (comp.pulse > 0) {
      comp.pulse = Math.max(0, comp.pulse - dt * 2.8);
    }
  }

  function hitTest(components, wx, wy) {
    for (let i = components.length - 1; i >= 0; i -= 1) {
      const c = components[i];
      if (F.Physics.dist(wx, wy, c.x, c.y) <= c.radius + 10) {
        return c;
      }
    }
    return null;
  }

  /**
   * Transform an incoming wave through a mosaic component.
   * outputIndex = 0 or 1 for splitters.
   */
  function transformWave(comp, wave, tideDir, outputIndex) {
    if (!comp || !wave || !comp.connected) return wave;
    const dir = tideDir === -1 ? -1 : 1;
    let amp = wave.amplitude * comp.signalStrength;
    let omega = wave.omega;
    let phase = wave.phase + comp.phaseBase;
    const steps = comp.angle / (comp.stepDeg || 90);

    if (comp.type === 'reflector') {
      // Phase shifts cleanly across detents; when target angle is defined, amplitude peaks smoothly at alignment
      const target = dir === 1 ? comp.targetEbbAngle : (comp.targetFloodAngle !== undefined ? comp.targetFloodAngle : comp.targetEbbAngle);
      if (target !== undefined) {
        const errRad = F.Physics.angleDiffDeg(comp.angle, target) * F.Physics.DEG_TO_RAD;
        const alignFactor = 0.42 + 0.58 * Math.pow(Math.cos(errRad * 0.5), 2);
        amp *= alignFactor;
        phase += errRad;
      } else {
        phase += steps * comp.phasePerStep;
      }
    } else if (comp.type === 'phase') {
      phase += steps * comp.phasePerStep;
    } else if (comp.type === 'tuner') {
      omega = F.Waves.DEFAULT_OMEGA * (comp.harmonics[comp.harmonicIndex] || 1);
      phase += comp.phaseBase;
    } else if (comp.type === 'splitter') {
      // Angle tilts energy split between branch 0 and branch 1
      const balance = 0.5 + 0.42 * Math.sin(comp.angle * F.Physics.DEG_TO_RAD);
      const branchRatio = outputIndex === 1 ? (1 - balance) : balance;
      amp *= branchRatio * 2 * comp.splitRatioBase;
      phase += (outputIndex === 1 ? Math.PI * 0.25 : 0);
      if (comp.targetEbbAngle !== undefined) {
        const target = dir === 1 ? comp.targetEbbAngle : (comp.targetFloodAngle !== undefined ? comp.targetFloodAngle : comp.targetEbbAngle);
        const errRad = F.Physics.angleDiffDeg(comp.angle, target) * F.Physics.DEG_TO_RAD;
        phase += errRad * 0.75;
      }
    } else if (comp.type === 'slider') {
      phase += (comp.slideT - 0.5) * comp.slidePhaseSpan;
    }

    return F.Waves.deriveWave(wave, {
      amplitude: Math.max(0, amp),
      omega,
      phase
    });
  }

  /**
   * Compute hint target angle (or null for sliders).
   */
  function getTargetAngle(comp, tideDir) {
    if (!comp) return null;
    if (tideDir === -1 && comp.targetFloodAngle !== undefined) {
      return comp.targetFloodAngle;
    }
    return comp.targetEbbAngle !== undefined ? comp.targetEbbAngle : null;
  }

  function renderRail(ctx, comp) {
    if (!comp.rail) return;
    const { x1, y1, x2, y2 } = comp.rail;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = 'rgba(10, 16, 24, 0.72)';
    ctx.lineWidth = 14;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = '#9a7a38';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Rail end stops
    [[x1, y1], [x2, y2]].forEach(([ex, ey]) => {
      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#c9a14d';
      ctx.fill();
      ctx.strokeStyle = '#182230';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
    ctx.restore();
  }

  function renderComponent(ctx, comp, t, tideDir) {
    if (comp.rail) renderRail(ctx, comp);

    const r = comp.radius;
    const locked = isLocked(comp);
    const targetAng = getTargetAngle(comp, tideDir);
    const isAligned = targetAng !== null && F.Physics.angleDiffDeg(comp.angle, targetAng) < 2;

    ctx.save();
    ctx.translate(comp.x, comp.y);

    // Selection / hover halo
    if (comp.selected || comp.hovered) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 9 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = locked
        ? 'rgba(185, 174, 152, 0.75)'
        : (comp.selected ? '#f0d384' : 'rgba(233, 201, 114, 0.55)');
      ctx.lineWidth = comp.selected ? 2.8 : 1.8;
      ctx.stroke();
    }

    // Pulse ripple after interaction
    if (comp.pulse > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + (1 - comp.pulse) * 20, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(233, 201, 114, ' + (comp.pulse * 0.65).toFixed(2) + ')';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Hint ghost indicator
    if (comp.hintActive && targetAng !== null && !locked) {
      ctx.save();
      ctx.rotate(targetAng * F.Physics.DEG_TO_RAD);
      ctx.strokeStyle = 'rgba(88, 176, 123, 0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, 0);
      ctx.lineTo(r * 0.85, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(r * 0.72, 0, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#6ad493';
      ctx.fill();
      ctx.restore();
    }

    // Base shadow
    ctx.beginPath();
    ctx.arc(0, 3, r + 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(5, 10, 18, 0.55)';
    ctx.fill();

    // Stone octagon / medallion body
    ctx.beginPath();
    const sides = comp.type === 'phase' ? 6 : (comp.type === 'splitter' ? 8 : 16);
    for (let i = 0; i < sides; i += 1) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 4, 0, 0, r);
    if (locked) {
      bodyGrad.addColorStop(0, '#c6bba7');
      bodyGrad.addColorStop(1, '#7a7263');
    } else if (comp.type === 'phase') {
      bodyGrad.addColorStop(0, '#5f9ea0');
      bodyGrad.addColorStop(1, '#1f4951');
    } else if (comp.type === 'tuner') {
      bodyGrad.addColorStop(0, '#b56e57');
      bodyGrad.addColorStop(1, '#5e2f21');
    } else if (comp.type === 'splitter') {
      bodyGrad.addColorStop(0, '#786289');
      bodyGrad.addColorStop(1, '#362a42');
    } else {
      bodyGrad.addColorStop(0, '#f0e2c3');
      bodyGrad.addColorStop(1, '#8c7246');
    }
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.strokeStyle = isAligned && !locked ? '#74d69c' : (locked ? '#9d9586' : '#e9c972');
    ctx.lineWidth = isAligned && !locked ? 2.6 : 2;
    ctx.stroke();

    // Inner rotating mechanism
    ctx.save();
    ctx.rotate(comp.displayAngle * F.Physics.DEG_TO_RAD);

    if (comp.type === 'reflector') {
      // Polished bronze mirror bar with orientation jewel
      ctx.fillStyle = '#182433';
      ctx.fillRect(-r * 0.72, -6, r * 1.44, 12);
      const mirrorGrad = ctx.createLinearGradient(-r * 0.7, -5, r * 0.7, 5);
      mirrorGrad.addColorStop(0, '#b78d39');
      mirrorGrad.addColorStop(0.5, '#f7e5a8');
      mirrorGrad.addColorStop(1, '#9c7328');
      ctx.fillStyle = mirrorGrad;
      ctx.fillRect(-r * 0.68, -4, r * 1.36, 8);
      ctx.beginPath();
      ctx.arc(r * 0.56, 0, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#43a3a0';
      ctx.fill();
    } else if (comp.type === 'phase') {
      // Rotating crystal dial
      ctx.strokeStyle = '#f4ebd6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(r * 0.55, 0);
      ctx.lineTo(0, r * 0.55);
      ctx.lineTo(-r * 0.55, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.42, 0, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#f2d37a';
      ctx.fill();
    } else if (comp.type === 'splitter') {
      // Forked wave guide arrows
      ctx.strokeStyle = '#f4ebd6';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, 0);
      ctx.lineTo(0, 0);
      ctx.lineTo(r * 0.52, -r * 0.4);
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 0.52, r * 0.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#e9c972';
      ctx.fill();
    } else if (comp.type === 'tuner') {
      // Harmonic indicator needle
      ctx.strokeStyle = '#f4ebd6';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 0.65, 0);
      ctx.stroke();
    } else if (comp.type === 'slider') {
      // Brass carriage grip lines
      ctx.strokeStyle = '#1d2733';
      ctx.lineWidth = 2.2;
      for (let gx = -8; gx <= 8; gx += 8) {
        ctx.beginPath();
        ctx.moveTo(gx, -10);
        ctx.lineTo(gx, 10);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Frequency label overlay for tuners
    if (comp.type === 'tuner') {
      const fVal = comp.harmonics[comp.harmonicIndex] || 1;
      ctx.fillStyle = 'rgba(13, 21, 32, 0.85)';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillStyle = '#f4ebd6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fVal + '×', 0, 0.5);
    }

    // Wet lime plaster visual ring (rendered cleanly if F.Plaster exists, else simple fallback)
    if (comp.plaster && F.Plaster && typeof F.Plaster.renderOverlay === 'function') {
      F.Plaster.renderOverlay(ctx, comp, t);
    } else if (locked) {
      ctx.beginPath();
      ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(220, 210, 190, 0.65)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Component caption
    if (comp.label) {
      ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(244, 235, 214, 0.82)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(comp.label, 0, r + 8);
    }

    ctx.restore();
  }

  F.Mosaic = {
    HARMONICS,
    createComponent,
    isLocked,
    rotate,
    setSlidePosition,
    updateVisuals,
    hitTest,
    transformWave,
    getTargetAngle,
    renderComponent
  };
})(window.Fresco = window.Fresco || {});
