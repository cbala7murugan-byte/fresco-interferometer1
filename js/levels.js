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
      parTime: 25,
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
          y: 155,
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
          y: 575,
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
        }
        return [primary, counter];
      }
    },

    // =====================================================
    // LEVEL 2 — THE TURNING TIDE
    // =====================================================
    {
      id: 2,
      title: 'The Turning Tide',
      theme: 'Twin Channel Courtyard',
      difficulty: 'Easy-Medium',
      parTime: 52,
      objective: 'Hold all three basins ≥ 82% cancelled across 2 ebb/flood tide reversals.',
      hint: 'When the tide flips to Flood, Mirrors I & II rotate opposite and Phase Plate shifts +90°.',
      holdRequired: 2.5,
      tide: { enabled: true, cycleDuration: 18, requiredCycles: 2, floodPhaseShift: Math.PI * 0.5 },
      resonance: { initialValue: 14, warningThreshold: 58, dangerThreshold: 78, gainRate: 8, decayRate: 13, damageRate: 14 },
      maxAdjustments: null,
      channels: [
        { id: 'c1', x1: 110, y1: 215, x2: 1090, y2: 215, width: 42, label: 'East Courtyard' },
        { id: 'c2', x1: 110, y1: 365, x2: 1090, y2: 365, width: 44, label: 'Central Nave' },
        { id: 'c3', x1: 110, y1: 515, x2: 1090, y2: 515, width: 42, label: 'West Courtyard' }
      ],
      sources: [
        { id: 's1', x: 110, y: 215, amplitude: 19, k: W, omega: OM, phase: 0, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's2', x: 110, y: 365, amplitude: 21, k: W, omega: OM, phase: Math.PI * 0.25, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's3', x: 110, y: 515, amplitude: 19, k: W, omega: OM, phase: 0, direction: 1, color: '#5ec4be', label: '1.0×', floodPhaseOffset: Math.PI * 0.5 }
      ],
      components: [
        {
          id: 'r2a',
          type: 'reflector',
          label: 'Mirror I',
          x: 410,
          y: 138,
          radius: 28,
          angle: 180,
          stepDeg: 45,
          targetEbbAngle: 90,
          targetFloodAngle: 270,
          outputJunctionIds: ['j1']
        },
        {
          id: 'r2b',
          type: 'reflector',
          label: 'Mirror II',
          x: 790,
          y: 290,
          radius: 28,
          angle: 135,
          stepDeg: 45,
          targetEbbAngle: 45,
          targetFloodAngle: 225,
          outputJunctionIds: ['j2']
        },
        {
          id: 'p2',
          type: 'phase',
          label: 'Phase Plate',
          x: 600,
          y: 590,
          radius: 28,
          angle: 0,
          stepDeg: 90,
          phasePerStep: Math.PI * 0.5,
          phaseBase: 0,
          targetEbbAngle: 180,
          targetFloodAngle: 270,
          outputJunctionIds: ['j3']
        }
      ],
      junctions: [
        { id: 'j1', label: 'North Arch', channelId: 'c1', sourceId: 's1', x: 410, y: 215, radius: 36, sampleX: 300, targetCancellation: 82, controlIds: ['r2a'] },
        { id: 'j2', label: 'Center Court', channelId: 'c2', sourceId: 's2', x: 790, y: 365, radius: 38, sampleX: 680, targetCancellation: 82, controlIds: ['r2b'] },
        { id: 'j3', label: 'South Arch', channelId: 'c3', sourceId: 's3', x: 600, y: 515, radius: 36, sampleX: 490, targetCancellation: 82, controlIds: ['p2'] }
      ],
      evaluateJunction(junction, ctx) {
        const src = ctx.sourceMap[junction.sourceId];
        const primary = ctx.tide.applyToWave(src);
        const comp = ctx.compMap[junction.controlIds[0]];
        let counter;
        if (junction.id === 'j3') {
          counter = F.Mosaic.transformWave(comp, F.Waves.deriveWave(primary, {
            phase: 0,
            color: '#e9c972'
          }), ctx.tide.direction);
        } else {
          counter = F.Mosaic.transformWave(comp, F.Waves.deriveWave(primary, {
            phase: primary.phase + Math.PI,
            color: '#e9c972'
          }), ctx.tide.direction);
        }
        return [primary, counter];
      }
    },

    // =====================================================
    // LEVEL 3 — THE WET PLASTER
    // =====================================================
    {
      id: 3,
      title: 'The Wet Plaster',
      theme: 'Restoration Workshop',
      difficulty: 'Medium',
      parTime: 42,
      objective: 'Stabilize all 4 workshop channels before their wet lime plaster hardens and locks.',
      hint: 'Touch a plate only when ready to align it — drying starts on first turn and locks briefly when dry!',
      holdRequired: 3.0,
      tide: { enabled: false, cycleDuration: 28, requiredCycles: 0 },
      resonance: { initialValue: 16, warningThreshold: 58, dangerThreshold: 78, gainRate: 7.5, decayRate: 13, damageRate: 14 },
      maxAdjustments: null,
      channels: [
        { id: 'c1', x1: 110, y1: 245, x2: 560, y2: 245, width: 42, label: 'Apse I' },
        { id: 'c2', x1: 640, y1: 245, x2: 1090, y2: 245, width: 42, label: 'Apse II' },
        { id: 'c3', x1: 110, y1: 475, x2: 560, y2: 475, width: 42, label: 'Cloister I' },
        { id: 'c4', x1: 640, y1: 475, x2: 1090, y2: 475, width: 42, label: 'Cloister II' }
      ],
      sources: [
        { id: 's1', x: 110, y: 245, amplitude: 19, k: W, omega: OM, phase: 0, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's2', x: 640, y: 245, amplitude: 19, k: W, omega: OM, phase: Math.PI * 0.5, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's3', x: 110, y: 475, amplitude: 20, k: W, omega: OM, phase: Math.PI, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's4', x: 640, y: 475, amplitude: 20, k: W, omega: OM, phase: 0, direction: 1, color: '#5ec4be', label: '1.0×' }
      ],
      components: [
        {
          id: 'r3a', type: 'reflector', label: 'Wet Mirror I', x: 335, y: 155, radius: 27,
          angle: 225, stepDeg: 45, targetEbbAngle: 90, outputJunctionIds: ['j1'],
          plaster: { wet: true, dryTime: 13, temporaryLock: true, relockDuration: 8 }
        },
        {
          id: 'p3a', type: 'phase', label: 'Wet Phase I', x: 865, y: 155, radius: 27,
          angle: 0, stepDeg: 90, phasePerStep: Math.PI * 0.5, phaseBase: Math.PI * 0.5, targetEbbAngle: 180, outputJunctionIds: ['j2'],
          plaster: { wet: true, dryTime: 15, temporaryLock: true, relockDuration: 8 }
        },
        {
          id: 'p3b', type: 'phase', label: 'Wet Phase II', x: 335, y: 565, radius: 27,
          angle: 90, stepDeg: 90, phasePerStep: Math.PI * 0.5, phaseBase: Math.PI, targetEbbAngle: 180, outputJunctionIds: ['j3'],
          plaster: { wet: true, dryTime: 14, temporaryLock: true, relockDuration: 8 }
        },
        {
          id: 'r3b', type: 'reflector', label: 'Wet Mirror II', x: 865, y: 565, radius: 27,
          angle: 315, stepDeg: 45, targetEbbAngle: 135, outputJunctionIds: ['j4'],
          plaster: { wet: true, dryTime: 16, temporaryLock: true, relockDuration: 8 }
        }
      ],
      junctions: [
        { id: 'j1', label: 'Apse I', channelId: 'c1', sourceId: 's1', x: 335, y: 245, radius: 34, sampleX: 225, targetCancellation: 84, controlIds: ['r3a'] },
        { id: 'j2', label: 'Apse II', channelId: 'c2', sourceId: 's2', x: 865, y: 245, radius: 34, sampleX: 225, targetCancellation: 84, controlIds: ['p3a'] },
        { id: 'j3', label: 'Cloister I', channelId: 'c3', sourceId: 's3', x: 335, y: 475, radius: 34, sampleX: 225, targetCancellation: 84, controlIds: ['p3b'] },
        { id: 'j4', label: 'Cloister II', channelId: 'c4', sourceId: 's4', x: 865, y: 475, radius: 34, sampleX: 225, targetCancellation: 84, controlIds: ['r3b'] }
      ],
      evaluateJunction(junction, ctx) {
        const src = ctx.sourceMap[junction.sourceId];
        const primary = ctx.tide.applyToWave(src);
        const comp = ctx.compMap[junction.controlIds[0]];
        let counter;
        if (comp.type === 'reflector') {
          counter = F.Mosaic.transformWave(comp, F.Waves.deriveWave(primary, {
            phase: primary.phase + Math.PI,
            color: '#e9c972'
          }), ctx.tide.direction);
        } else {
          counter = F.Mosaic.transformWave(comp, F.Waves.deriveWave(primary, {
            phase: 0,
            color: '#e9c972'
          }), ctx.tide.direction);
        }
        return [primary, counter];
      }
    },

    // =====================================================
    // LEVEL 4 — THE RESONANCE MAZE
    // =====================================================
    {
      id: 4,
      title: 'The Resonance Maze',
      theme: 'Complex Dome Network',
      difficulty: 'Medium-Hard',
      parTime: 58,
      objective: 'Balance the wave splitter and match the 1.25× harmonic across 4 linked basins.',
      hint: 'Center the Splitter (0°) to feed both upper arches evenly, then tune the terracotta Crystal to 1.25×.',
      holdRequired: 3.0,
      tide: { enabled: true, cycleDuration: 22, requiredCycles: 1, floodPhaseShift: Math.PI * 0.5 },
      resonance: { initialValue: 18, warningThreshold: 56, dangerThreshold: 76, gainRate: 8.5, decayRate: 12, damageRate: 15 },
      maxAdjustments: null,
      channels: [
        { id: 'c1', x1: 110, y1: 205, x2: 640, y2: 205, width: 40, label: 'Upper Branch A' },
        { id: 'c2', x1: 110, y1: 350, x2: 640, y2: 350, width: 40, label: 'Upper Branch B' },
        { id: 'c3', x1: 640, y1: 275, x2: 1090, y2: 275, width: 42, label: 'Harmonic Vault' },
        { id: 'c4', x1: 110, y1: 505, x2: 1090, y2: 505, width: 42, label: 'Lower Crossing' }
      ],
      sources: [
        { id: 's1', x: 110, y: 205, amplitude: 18, k: W, omega: OM, phase: 0, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's2', x: 110, y: 350, amplitude: 18, k: W, omega: OM, phase: Math.PI * 0.25, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's3', x: 640, y: 275, amplitude: 20, k: W, omega: OM * 1.25, phase: 0, direction: 1, color: '#e08b69', label: '1.25×' },
        { id: 's4', x: 110, y: 505, amplitude: 19, k: W, omega: OM, phase: Math.PI * 0.5, direction: 1, color: '#5ec4be', label: '1.0×', floodPhaseOffset: Math.PI * 0.5 }
      ],
      components: [
        {
          id: 'sp4', type: 'splitter', label: 'Splitter', x: 255, y: 278, radius: 29,
          angle: 90, stepDeg: 45, splitRatioBase: 1.0,
          targetEbbAngle: 0, targetFloodAngle: 0, outputJunctionIds: ['j1', 'j2']
        },
        {
          id: 't4', type: 'tuner', label: 'Harmonic', x: 865, y: 175, radius: 28,
          harmonicIndex: 1, targetEbbAngle: 180, targetFloodAngle: 180,
          outputJunctionIds: ['j3']
        },
        {
          id: 'p4', type: 'phase', label: 'Wet Phase', x: 600, y: 590, radius: 27,
          angle: 90, stepDeg: 90, phasePerStep: Math.PI * 0.5, phaseBase: Math.PI * 0.5,
          targetEbbAngle: 180, targetFloodAngle: 270, outputJunctionIds: ['j4'],
          plaster: { wet: true, dryTime: 18, temporaryLock: true, relockDuration: 7 }
        }
      ],
      junctions: [
        { id: 'j1', label: 'Branch A', channelId: 'c1', sourceId: 's1', x: 435, y: 205, radius: 34, sampleX: 325, targetCancellation: 80, controlIds: ['sp4'], weight: 1.1 },
        { id: 'j2', label: 'Branch B', channelId: 'c2', sourceId: 's2', x: 435, y: 350, radius: 34, sampleX: 325, targetCancellation: 80, controlIds: ['sp4'], weight: 1.1 },
        { id: 'j3', label: 'Harmonic', channelId: 'c3', sourceId: 's3', x: 865, y: 275, radius: 35, sampleX: 225, targetCancellation: 82, controlIds: ['t4'], weight: 1.2 },
        { id: 'j4', label: 'Crossing', channelId: 'c4', sourceId: 's4', x: 600, y: 505, radius: 35, sampleX: 490, targetCancellation: 80, controlIds: ['p4'], weight: 1.0 }
      ],
      evaluateJunction(junction, ctx) {
        const src = ctx.sourceMap[junction.sourceId];
        const primary = ctx.tide.applyToWave(src);
        if (junction.id === 'j1') {
          const out = F.Mosaic.transformWave(ctx.compMap.sp4, F.Waves.deriveWave(primary, {
            phase: primary.phase + Math.PI,
            color: '#e9c972'
          }), ctx.tide.direction, 0);
          return [primary, out];
        }
        if (junction.id === 'j2') {
          const out = F.Mosaic.transformWave(ctx.compMap.sp4, F.Waves.deriveWave(primary, {
            phase: primary.phase + Math.PI - Math.PI * 0.25,
            color: '#e9c972'
          }), ctx.tide.direction, 1);
          return [primary, out];
        }
        if (junction.id === 'j3') {
          const out = F.Mosaic.transformWave(ctx.compMap.t4, F.Waves.deriveWave(primary, {
            phase: primary.phase + Math.PI,
            color: '#e9c972'
          }), ctx.tide.direction);
          return [primary, out];
        }
        const out = F.Mosaic.transformWave(ctx.compMap.p4, F.Waves.deriveWave(primary, {
          phase: 0,
          color: '#e9c972'
        }), ctx.tide.direction);
        return [primary, out];
      }
    },

    // =====================================================
    // LEVEL 5 — THE DOUBLE CURRENT
    // =====================================================
    {
      id: 5,
      title: 'The Double Current',
      theme: 'Grand Flood Chamber',
      difficulty: 'Hard',
      parTime: 68,
      objective: 'Survive 2 rapid tide reversals across 5 channels with limited moves (26).',
      hint: 'Drag the center Brass Slider to the middle mark, match the 0.75× Crystal, and time Mirrors around surges.',
      holdRequired: 2.5,
      tide: { enabled: true, cycleDuration: 15, requiredCycles: 2, floodPhaseShift: Math.PI * 0.5 },
      resonance: { initialValue: 18, warningThreshold: 55, dangerThreshold: 76, gainRate: 8.5, decayRate: 13, damageRate: 15 },
      maxAdjustments: 26,
      hazardInterval: 17,
      hazardPulse: 5,
      channels: [
        { id: 'c1', x1: 100, y1: 185, x2: 560, y2: 185, width: 36, label: 'North Intake' },
        { id: 'c2', x1: 640, y1: 185, x2: 1100, y2: 185, width: 36, label: 'East Weir' },
        { id: 'c3', x1: 100, y1: 365, x2: 1100, y2: 365, width: 42, label: 'Grand Floodway' },
        { id: 'c4', x1: 100, y1: 535, x2: 560, y2: 535, width: 36, label: 'South Drain' },
        { id: 'c5', x1: 640, y1: 535, x2: 1100, y2: 535, width: 36, label: 'Vault Channel' }
      ],
      sources: [
        { id: 's1', x: 100, y: 185, amplitude: 17, k: W, omega: OM, phase: 0, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's2', x: 640, y: 185, amplitude: 17, k: W, omega: OM * 0.75, phase: 0, direction: -1, color: '#78b5d9', label: '0.75×' },
        { id: 's3', x: 100, y: 365, amplitude: 20, k: W, omega: OM, phase: 0, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's4', x: 100, y: 535, amplitude: 17, k: W, omega: OM, phase: Math.PI, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's5', x: 640, y: 535, amplitude: 18, k: W, omega: OM * 1.25, phase: Math.PI * 0.5, direction: -1, color: '#e08b69', label: '1.25×' }
      ],
      components: [
        {
          id: 'r5a', type: 'reflector', label: 'Fast Mirror', x: 330, y: 128, radius: 24,
          angle: 135, stepDeg: 45, targetEbbAngle: 90, targetFloodAngle: 270, outputJunctionIds: ['j1'],
          plaster: { wet: true, dryTime: 12, temporaryLock: true, relockDuration: 7 }
        },
        {
          id: 't5a', type: 'tuner', label: 'Harmonic A', x: 870, y: 128, radius: 24,
          harmonicIndex: 1, targetEbbAngle: 0, targetFloodAngle: 0, outputJunctionIds: ['j2']
        },
        {
          id: 'sl5', type: 'slider', label: 'Tide Rail', x: 600, y: 278, radius: 25,
          rail: { x1: 420, y1: 278, x2: 780, y2: 278 }, slideT: 0.22, slidePhaseSpan: Math.PI * 2,
          outputJunctionIds: ['j3']
        },
        {
          id: 'r5b', type: 'reflector', label: 'Slow Mirror', x: 330, y: 598, radius: 24,
          angle: 225, stepDeg: 45, targetEbbAngle: 180, targetFloodAngle: 0, outputJunctionIds: ['j4'],
          plaster: { wet: true, dryTime: 20, temporaryLock: true, relockDuration: 7 }
        },
        {
          id: 't5b', type: 'tuner', label: 'Harmonic B', x: 870, y: 598, radius: 24,
          harmonicIndex: 1, targetEbbAngle: 180, targetFloodAngle: 180, outputJunctionIds: ['j5']
        }
      ],
      junctions: [
        { id: 'j1', label: 'Intake', channelId: 'c1', sourceId: 's1', x: 330, y: 185, radius: 30, sampleX: 230, targetCancellation: 78, controlIds: ['r5a'] },
        { id: 'j2', label: 'Weir', channelId: 'c2', sourceId: 's2', x: 870, y: 185, radius: 30, sampleX: 230, targetCancellation: 78, controlIds: ['t5a'] },
        { id: 'j3', label: 'Floodway', channelId: 'c3', sourceId: 's3', x: 600, y: 365, radius: 36, sampleX: 500, targetCancellation: 78, controlIds: ['sl5'], moveAxis: 'x', moveAmp: 58, moveSpeed: 0.65, weight: 1.3 },
        { id: 'j4', label: 'Drain', channelId: 'c4', sourceId: 's4', x: 330, y: 535, radius: 30, sampleX: 230, targetCancellation: 78, controlIds: ['r5b'] },
        { id: 'j5', label: 'Vault', channelId: 'c5', sourceId: 's5', x: 870, y: 535, radius: 30, sampleX: 230, targetCancellation: 78, controlIds: ['t5b'] }
      ],
      evaluateJunction(junction, ctx) {
        const src = ctx.sourceMap[junction.sourceId];
        const primary = ctx.tide.applyToWave(src);
        const comp = ctx.compMap[junction.controlIds[0]];
        const out = F.Mosaic.transformWave(comp, F.Waves.deriveWave(primary, {
          phase: primary.phase + Math.PI,
          color: '#e9c972'
        }), ctx.tide.direction);
        return [primary, out];
      }
    },

    // =====================================================
    // LEVEL 6 — THE GRAND INTERFEROMETER (FINALE)
    // =====================================================
    {
      id: 6,
      title: 'The Grand Interferometer',
      theme: 'The Master Renaissance Dome',
      difficulty: 'Very Hard',
      parTime: 85,
      objective: 'Stabilize all 6 dome conduits simultaneously and hold the central oculus through the tide sequence.',
      hint: 'Balance Splitter (0°) for NW/SW arches, set Harmonic to 1.5×, center the Slider, and align the outer Wet Mirrors.',
      holdRequired: 3.5,
      tide: {
        enabled: true,
        cycleDuration: 16,
        requiredCycles: 2,
        floodPhaseShift: Math.PI * 0.5,
        sequence: ['ebb', 'flood', 'flood', 'ebb']
      },
      resonance: { initialValue: 20, warningThreshold: 54, dangerThreshold: 76, gainRate: 8.8, decayRate: 13.5, damageRate: 15 },
      maxAdjustments: 34,
      hazardInterval: 18,
      hazardPulse: 5,
      stages: [
        { label: 'Stage 1/3: Stabilize outer dome channels', junctionIds: ['j1', 'j2', 'j4', 'j5'], target: 76 },
        { label: 'Stage 2/3: Align central interferometer', junctionIds: ['j3', 'j6'], target: 78 },
        { label: 'Stage 3/3: Hold all 6 basins steady through tide', junctionIds: ['j1', 'j2', 'j3', 'j4', 'j5', 'j6'], target: 78 }
      ],
      channels: [
        { id: 'c1', x1: 100, y1: 190, x2: 495, y2: 190, width: 34, label: 'NW Rib' },
        { id: 'c2', x1: 100, y1: 540, x2: 495, y2: 540, width: 34, label: 'SW Rib' },
        { id: 'c3', x1: 350, y1: 365, x2: 850, y2: 365, width: 46, label: 'Grand Oculus' },
        { id: 'c4', x1: 705, y1: 190, x2: 1100, y2: 190, width: 34, label: 'NE Rib' },
        { id: 'c5', x1: 705, y1: 540, x2: 1100, y2: 540, width: 34, label: 'SE Rib' },
        { id: 'c6', x1: 600, y1: 120, x2: 600, y2: 610, width: 32, label: 'Meridian' }
      ],
      sources: [
        { id: 's1', x: 100, y: 190, amplitude: 17, k: W, omega: OM, phase: 0, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's2', x: 100, y: 540, amplitude: 17, k: W, omega: OM, phase: Math.PI * 0.25, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's3', x: 350, y: 365, amplitude: 22, k: W, omega: OM, phase: 0, direction: 1, color: '#5ec4be', label: '1.0×' },
        { id: 's4', x: 1100, y: 190, amplitude: 17, k: W, omega: OM * 1.5, phase: 0, direction: -1, color: '#d97864', label: '1.5×' },
        { id: 's5', x: 1100, y: 540, amplitude: 17, k: W, omega: OM, phase: Math.PI * 0.5, direction: -1, color: '#5ec4be', label: '1.0×', floodPhaseOffset: Math.PI * 0.5 },
        { id: 's6', x: 600, y: 120, amplitude: 16, k: W, omega: OM, phase: 0, direction: 1, color: '#78b5d9', label: '1.0×' }
      ],
      components: [
        {
          id: 'sp6', type: 'splitter', label: 'West Splitter', x: 175, y: 365, radius: 26,
          angle: 90, stepDeg: 45, splitRatioBase: 1.0, targetEbbAngle: 0, targetFloodAngle: 0,
          outputJunctionIds: ['j1', 'j2']
        },
        {
          id: 'sl6', type: 'slider', label: 'Oculus Rail', x: 600, y: 270, radius: 24,
          rail: { x1: 455, y1: 270, x2: 745, y2: 270 }, slideT: 0.18, slidePhaseSpan: Math.PI * 2,
          outputJunctionIds: ['j3']
        },
        {
          id: 't6', type: 'tuner', label: 'NE Crystal', x: 905, y: 128, radius: 23,
          harmonicIndex: 1, targetEbbAngle: 270, targetFloodAngle: 270,
          outputJunctionIds: ['j4']
        },
        {
          id: 'p6', type: 'phase', label: 'SE Phase', x: 905, y: 598, radius: 23,
          angle: 90, stepDeg: 90, phasePerStep: Math.PI * 0.5, phaseBase: Math.PI * 0.5,
          targetEbbAngle: 180, targetFloodAngle: 270, outputJunctionIds: ['j5'],
          plaster: { wet: true, dryTime: 18, temporaryLock: true, relockDuration: 7 }
        },
        {
          id: 'r6', type: 'reflector', label: 'Meridian Mirror', x: 710, y: 472, radius: 24,
          angle: 135, stepDeg: 45, targetEbbAngle: 90, targetFloodAngle: 270,
          outputJunctionIds: ['j6'],
          plaster: { wet: true, dryTime: 14, temporaryLock: true, relockDuration: 7 }
        }
      ],
      junctions: [
        { id: 'j1', label: 'NW Rib', channelId: 'c1', sourceId: 's1', x: 320, y: 190, radius: 28, sampleX: 220, targetCancellation: 76, controlIds: ['sp6'] },
        { id: 'j2', label: 'SW Rib', channelId: 'c2', sourceId: 's2', x: 320, y: 540, radius: 28, sampleX: 220, targetCancellation: 76, controlIds: ['sp6'] },
        { id: 'j3', label: 'Grand Oculus', channelId: 'c3', sourceId: 's3', x: 600, y: 365, radius: 42, sampleX: 250, targetCancellation: 78, controlIds: ['sl6'], weight: 1.5 },
        { id: 'j4', label: 'NE Rib', channelId: 'c4', sourceId: 's4', x: 905, y: 190, radius: 28, sampleX: 200, targetCancellation: 76, controlIds: ['t6'] },
        { id: 'j5', label: 'SE Rib', channelId: 'c5', sourceId: 's5', x: 905, y: 540, radius: 28, sampleX: 200, targetCancellation: 76, controlIds: ['p6'] },
        { id: 'j6', label: 'Meridian', channelId: 'c6', sourceId: 's6', x: 600, y: 495, radius: 28, sampleX: 375, targetCancellation: 76, controlIds: ['r6'], weight: 1.2 }
      ],
      evaluateJunction(junction, ctx) {
        const src = ctx.sourceMap[junction.sourceId];
        const primary = ctx.tide.applyToWave(src);
        if (junction.id === 'j1') {
          return [primary, F.Mosaic.transformWave(ctx.compMap.sp6, F.Waves.deriveWave(primary, {
            phase: primary.phase + Math.PI, color: '#e9c972'
          }), ctx.tide.direction, 0)];
        }
        if (junction.id === 'j2') {
          return [primary, F.Mosaic.transformWave(ctx.compMap.sp6, F.Waves.deriveWave(primary, {
            phase: primary.phase + Math.PI - Math.PI * 0.25, color: '#e9c972'
          }), ctx.tide.direction, 1)];
        }
        if (junction.id === 'j5') {
          return [primary, F.Mosaic.transformWave(ctx.compMap.p6, F.Waves.deriveWave(primary, {
            phase: 0, color: '#e9c972'
          }), ctx.tide.direction)];
        }
        const comp = ctx.compMap[junction.controlIds[0]];
        return [primary, F.Mosaic.transformWave(comp, F.Waves.deriveWave(primary, {
          phase: primary.phase + Math.PI, color: '#e9c972'
        }), ctx.tide.direction)];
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
