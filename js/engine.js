/* =========================================================
   Fresco Interferometer — Responsive 2D Canvas Engine
   ========================================================= */
(function (F) {
  'use strict';

  const WORLD_WIDTH = 1200;
  const WORLD_HEIGHT = 720;

  class CanvasEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.worldWidth = WORLD_WIDTH;
      this.worldHeight = WORLD_HEIGHT;

      this.viewportWidth = window.innerWidth;
      this.viewportHeight = window.innerHeight;
      this.dpr = 1;
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;

      this.rafId = null;
      this.lastTimestamp = 0;
      this.elapsedTime = 0;
      this.running = false;
      this.quality = 'high'; // 'low' | 'medium' | 'high'
      this.shakeEnabled = true;
      this.shakeTime = 0;
      this.shakeStrength = 0;

      this.onUpdate = null;
      this.onRender = null;
      this.bgCanvas = null;
      this.bgQuality = null;

      this._boundResize = this.resize.bind(this);
      this._boundTick = this.tick.bind(this);
      window.addEventListener('resize', this._boundResize);
      window.addEventListener('orientationchange', this._boundResize);

      this.resize();
      this.buildDomeBackdrop();
    }

    setQuality(quality) {
      if (quality !== this.quality) {
        this.quality = quality;
        this.resize();
        this.buildDomeBackdrop();
      }
    }

    setShakeEnabled(enabled) {
      this.shakeEnabled = Boolean(enabled);
      if (!this.shakeEnabled) {
        this.shakeTime = 0;
        this.shakeStrength = 0;
      }
    }

    triggerShake(strength, duration) {
      if (!this.shakeEnabled) return;
      this.shakeStrength = Math.max(this.shakeStrength, strength || 5);
      this.shakeTime = Math.max(this.shakeTime, duration || 0.25);
    }

    resize() {
      const parent = this.canvas.parentElement;
      const vw = parent ? parent.clientWidth : window.innerWidth;
      const vh = parent ? parent.clientHeight : window.innerHeight;
      this.viewportWidth = Math.max(1, vw);
      this.viewportHeight = Math.max(1, vh);

      const maxDpr = this.quality === 'low' ? 1 : (this.quality === 'medium' ? 1.5 : 2);
      this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

      this.canvas.width = Math.round(this.viewportWidth * this.dpr);
      this.canvas.height = Math.round(this.viewportHeight * this.dpr);
      this.canvas.style.width = this.viewportWidth + 'px';
      this.canvas.style.height = this.viewportHeight + 'px';

      const sx = this.viewportWidth / this.worldWidth;
      const sy = this.viewportHeight / this.worldHeight;
      this.scale = Math.min(sx, sy);
      this.offsetX = (this.viewportWidth - this.worldWidth * this.scale) * 0.5;
      this.offsetY = (this.viewportHeight - this.worldHeight * this.scale) * 0.5;
    }

    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        x: (sx - this.offsetX) / this.scale,
        y: (sy - this.offsetY) / this.scale
      };
    }

    worldToScreen(wx, wy) {
      return {
        x: this.offsetX + wx * this.scale,
        y: this.offsetY + wy * this.scale
      };
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.lastTimestamp = performance.now();
      this.rafId = window.requestAnimationFrame(this._boundTick);
    }

    stop() {
      this.running = false;
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    destroy() {
      this.stop();
      window.removeEventListener('resize', this._boundResize);
      window.removeEventListener('orientationchange', this._boundResize);
    }

    tick(timestamp) {
      if (!this.running) return;
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.elapsedTime += dt;

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        if (this.shakeTime === 0) this.shakeStrength = 0;
      }

      if (typeof this.onUpdate === 'function') {
        this.onUpdate(dt, this.elapsedTime);
      }

      this.render();
      this.rafId = window.requestAnimationFrame(this._boundTick);
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // Fill outer letterbox with deep Renaissance dome stone
      const outerGrad = ctx.createRadialGradient(
        this.viewportWidth * 0.5, this.viewportHeight * 0.45, 60,
        this.viewportWidth * 0.5, this.viewportHeight * 0.5, Math.max(this.viewportWidth, this.viewportHeight) * 0.75
      );
      outerGrad.addColorStop(0, '#1f2e42');
      outerGrad.addColorStop(1, '#0b121c');
      ctx.fillStyle = outerGrad;
      ctx.fillRect(0, 0, this.viewportWidth, this.viewportHeight);

      // Apply world coordinate transform + optional subtle shake
      let sx = 0;
      let sy = 0;
      if (this.shakeTime > 0 && this.shakeEnabled) {
        sx = (Math.random() - 0.5) * 2 * this.shakeStrength;
        sy = (Math.random() - 0.5) * 2 * this.shakeStrength;
      }

      ctx.translate(this.offsetX + sx, this.offsetY + sy);
      ctx.scale(this.scale, this.scale);

      // Subtle architectural frame shadow
      ctx.drawImage(this.bgCanvas, 0, 0, this.worldWidth, this.worldHeight);

      if (typeof this.onRender === 'function') {
        this.onRender(ctx, this.elapsedTime, this.quality);
      } else {
        this.renderIdleOculus(ctx, this.elapsedTime);
      }

      ctx.restore();
    }

    /** Pre-render the detailed Renaissance dome scaffold onto an offscreen canvas. */
    buildDomeBackdrop() {
      if (!this.bgCanvas) {
        this.bgCanvas = document.createElement('canvas');
      }
      this.bgCanvas.width = this.worldWidth;
      this.bgCanvas.height = this.worldHeight;
      this.bgQuality = this.quality;

      const ctx = this.bgCanvas.getContext('2d');
      const W = this.worldWidth;
      const H = this.worldHeight;
      const cx = W * 0.5;
      const cy = H * 0.5;

      // Base fresco stone gradient
      const base = ctx.createRadialGradient(cx, cy - 30, 40, cx, cy, 690);
      base.addColorStop(0, '#2a3746');
      base.addColorStop(0.45, '#1d2938');
      base.addColorStop(0.82, '#141d2a');
      base.addColorStop(1, '#0d141e');
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, W, H);

      // Subtle concentric dome coffer rings
      const rings = [520, 430, 340, 255, 175, 100];
      rings.forEach((r, idx) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = idx % 2 === 0 ? 'rgba(201, 161, 77, 0.20)' : 'rgba(244, 235, 214, 0.08)';
        ctx.lineWidth = idx === 1 ? 2.5 : 1.25;
        ctx.stroke();

        if (idx < rings.length - 1) {
          ctx.beginPath();
          ctx.arc(cx, cy, r - 6, 0, Math.PI * 2);
          ctx.fillStyle = idx % 2 === 0 ? 'rgba(244, 235, 214, 0.025)' : 'rgba(10, 16, 24, 0.14)';
          ctx.fill();
        }
      });

      // Radial terracotta/gold architectural ribs (12 segments)
      const ribCount = 12;
      for (let i = 0; i < ribCount; i += 1) {
        const ang = (i / ribCount) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(98, 0);
        ctx.lineTo(540, 0);
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(201, 161, 77, 0.24)' : 'rgba(184, 93, 67, 0.14)';
        ctx.lineWidth = i % 3 === 0 ? 2 : 1;
        ctx.stroke();

        // Decorative brass stud
        ctx.beginPath();
        ctx.arc(340, 0, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(201, 161, 77, 0.4)';
        ctx.fill();
        ctx.restore();
      }

      // Octagonal Renaissance timber/stone scaffold border
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      const octR = 328;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const x = Math.cos(a) * octR * 1.48;
        const y = Math.sin(a) * octR;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = 'rgba(201, 161, 77, 0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Fresco marble texture speckles (deterministic pseudo-random for crispness)
      if (this.quality !== 'low') {
        const count = this.quality === 'high' ? 420 : 180;
        let seed = 1107;
        const rand = () => {
          seed = (seed * 1664525 + 1013904223) % 4294967296;
          return seed / 4294967296;
        };
        for (let i = 0; i < count; i += 1) {
          const x = rand() * W;
          const y = rand() * H;
          const r = 0.6 + rand() * 1.8;
          ctx.fillStyle = rand() > 0.5
            ? 'rgba(244, 235, 214, ' + (0.02 + rand() * 0.035).toFixed(3) + ')'
            : 'rgba(184, 93, 67, ' + (0.015 + rand() * 0.03).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Corner brass architectural brackets
      const pad = 26;
      const bracketLen = 38;
      ctx.strokeStyle = 'rgba(201, 161, 77, 0.42)';
      ctx.lineWidth = 2;
      const corners = [
        [pad, pad, 1, 1],
        [W - pad, pad, -1, 1],
        [pad, H - pad, 1, -1],
        [W - pad, H - pad, -1, -1]
      ];
      corners.forEach(([x, y, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(x + dx * bracketLen, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * bracketLen);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + dx * 6, y + dy * 6, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(233, 201, 114, 0.55)';
        ctx.fill();
      });

      // Outer engraved frame
      ctx.strokeStyle = 'rgba(201, 161, 77, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(14, 14, W - 28, H - 28);
    }

    /** Ambient animated dome compass shown behind menu screens before a level starts. */
    renderIdleOculus(ctx, t) {
      const cx = this.worldWidth * 0.5;
      const cy = this.worldHeight * 0.5;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.06);
      ctx.strokeStyle = 'rgba(233, 201, 114, 0.24)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, 210, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Subtle paired ambient ripples across the dome center
      for (let w = 0; w < 2; w += 1) {
        const phase = w === 0 ? 0 : Math.PI * 0.85;
        ctx.beginPath();
        for (let x = 140; x <= this.worldWidth - 140; x += 8) {
          const envelope = Math.sin(((x - 140) / (this.worldWidth - 280)) * Math.PI);
          const y = cy + Math.sin(x * 0.018 - t * 2.1 + phase) * 34 * envelope;
          if (x === 140) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = w === 0 ? 'rgba(67, 163, 160, 0.38)' : 'rgba(233, 201, 114, 0.34)';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  }

  F.CanvasEngine = CanvasEngine;
  F.WORLD_WIDTH = WORLD_WIDTH;
  F.WORLD_HEIGHT = WORLD_HEIGHT;
})(window.Fresco = window.Fresco || {});
