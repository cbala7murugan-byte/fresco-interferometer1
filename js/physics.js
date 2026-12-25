/* =========================================================
   Fresco Interferometer — Physics & Geometry Utilities
   ========================================================= */
(function (F) {
  'use strict';

  const TAU = Math.PI * 2;
  const DEG_TO_RAD = Math.PI / 180;
  const RAD_TO_DEG = 180 / Math.PI;

  const Physics = {
    TAU,
    DEG_TO_RAD,
    RAD_TO_DEG,

    clamp(value, min, max) {
      return Math.max(min, Math.min(max, value));
    },

    lerp(a, b, t) {
      return a + (b - a) * t;
    },

    normalizeAngleRad(angle) {
      let a = angle % TAU;
      if (a < 0) a += TAU;
      return a;
    },

    normalizeAngleDeg(deg) {
      let d = deg % 360;
      if (d < 0) d += 360;
      return d;
    },

    /** Shortest signed angular difference in radians in [-PI, PI]. */
    angleDiffRad(a, b) {
      let d = (b - a + Math.PI) % TAU;
      if (d < 0) d += TAU;
      return d - Math.PI;
    },

    /** Shortest unsigned angular difference in degrees in [0, 180]. */
    angleDiffDeg(a, b) {
      const d = Math.abs(Physics.normalizeAngleDeg(a) - Physics.normalizeAngleDeg(b));
      return d > 180 ? 360 - d : d;
    },

    dist(ax, ay, bx, by) {
      return Math.hypot(bx - ax, by - ay);
    },

    pointToSegmentDist(px, py, ax, ay, bx, by) {
      const dx = bx - ax;
      const dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return Math.hypot(px - ax, py - ay);
      const t = Physics.clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
      return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
    },

    projectOnSegment(px, py, ax, ay, bx, by) {
      const dx = bx - ax;
      const dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return { x: ax, y: ay, t: 0 };
      const t = Physics.clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
      return { x: ax + t * dx, y: ay + t * dy, t };
    },

    mixHex(hexA, hexB, t) {
      const k = Physics.clamp(t, 0, 1);
      const a = parseInt(hexA.slice(1), 16);
      const b = parseInt(hexB.slice(1), 16);
      const ar = (a >> 16) & 255;
      const ag = (a >> 8) & 255;
      const ab = a & 255;
      const br = (b >> 16) & 255;
      const bg = (b >> 8) & 255;
      const bb = b & 255;
      const r = Math.round(ar + (br - ar) * k);
      const g = Math.round(ag + (bg - ag) * k);
      const bl = Math.round(ab + (bb - ab) * k);
      return 'rgb(' + r + ',' + g + ',' + bl + ')';
    }
  };

  F.Physics = Physics;
})(window.Fresco = window.Fresco || {});
