/* =========================================================
   Fresco Interferometer — Level Catalog & Definitions
   ========================================================= */
(function (F) {
  'use strict';

  const W = 0.045;
  const OM = 3.2;

  const LIST = [
    {
      id: 1,
      title: 'The First Resonance',
      theme: 'Introduction to the Renaissance Dome',
      difficulty: 'Easy',
      objective: 'Rotate both mosaics to cancel waves in the twin channels (≥ 85%) and hold steady.',
      hint: 'Select each glowing mosaic plate and press ← / → (or tap Rotate) until both basins turn calm green.',
      holdRequired: 3.0,
      tide: { enabled: false, cycleDuration: 24, requiredCycles: 0 },
      resonance: { initialValue: 10, warningThreshold: 60, dangerThreshold: 80, gainRate: 7, decayRate: 14, damageRate: 12 },
      maxAdjustments: null,
      channels: [
        { id: 'c1', x1: 120, y1: 265, x2: 1080, y2: 265, width: 48, label: 'Upper Conduit' },
        { id: 'c2', x1: 120, y1: 465, x2: 1080, y2: 465, width: 48, label: 'Lower Conduit' }
      ],
      sources: [
        { id: 's1', x: 120, y: 265, amplitude: 20, k: W, omega: OM, phase: 0, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's2', x: 120, y: 465, amplitude: 20, k: W, omega: OM, phase: Math.PI * 0.5, direction: 1, color: '#5ec4be', label: '1.0×' }
      ],
      components: [
        {
          id: 'r1',
          type: 'reflector',
          label: 'Mirror I',
          x: 600,
          y: 145,
          angle: 180,
          stepDeg: 45,
          targetEbbAngle: 90,
          outputJunctionIds: ['j1']
        },
        {
          id: 'p1',
          type: 'phase',
          label: 'Phase Plate I',
          x: 600,
          y: 585,
          angle: 0,
          stepDeg: 90,
          phasePerStep: Math.PI * 0.5,
          phaseBase: Math.PI * 0.5,
          targetEbbAngle: 180,
          outputJunctionIds: ['j2']
        }
      ],
      junctions: [
        { id: 'j1', label: 'North Basin', channelId: 'c1', sourceId: 's1', x: 600, y: 265, radius: 42, sampleX: 480, targetCancellation: 85, controlIds: ['r1'] },
        { id: 'j2', label: 'South Basin', channelId: 'c2', sourceId: 's2', x: 600, y: 465, radius: 42, sampleX: 480, targetCancellation: 85, controlIds: ['p1'] }
      ],
      evaluateJunction(junction, ctx) {
        const src = ctx.sourceMap[junction.sourceId];
        const primary = ctx.tide.applyToWave(src);
        const comp = ctx.compMap[junction.controlIds[0]];
        let counter;
        if (junction.id === 'j1') {
          counter = F.Mosaic.transformWave(comp, F.Waves.deriveWave(primary, {
            phase: primary.phase + Math.PI,
            color: '#e9c972'
          }), ctx.tide.direction);
        } else {
          counter = F.Mosaic.transformWave(comp, F.Waves.deriveWave(primary, {
            phase: 0,
            color: '#e9c972'
          }), ctx.tide.direction);
          counter = F.Waves.deriveWave(counter, {
            phase: counter.phase + (ctx.tide.state === 'flood' ? ctx.tide.floodPhaseShift : 0)
          });
        }
        return [primary, counter];
      }
    }
  ];

  const Levels = {
    LIST,
    getById(id) {
      return LIST.find((l) => l.id === Number(id)) || null;
    },
    getCount() {
      return LIST.length;
    },
    register(levelDef) {
      const idx = LIST.findIndex((l) => l.id === levelDef.id);
      if (idx >= 0) LIST[idx] = levelDef;
      else {
        LIST.push(levelDef);
        LIST.sort((a, b) => a.id - b.id);
      }
    }
  };

  F.Levels = Levels;
})(window.Fresco = window.Fresco || {});
