/* =========================================================
   Fresco Interferometer — All 6 Levels Solvability Tests
   ========================================================= */
(function (root) {
  'use strict';

  function runLevelTests(assert) {
    const F = root.Fresco;
    const suite = 'Levels (1-6)';

    assert(suite, 'Exactly 6 levels registered', F.Levels.getCount() === 6, 'count=' + F.Levels.getCount());

    const expectedChannels = { 1: 2, 2: 3, 3: 4, 4: 4, 5: 5, 6: 6 };

    F.Levels.LIST.forEach((lvl) => {
      assert(suite, 'Level ' + lvl.id + ' has unique title & objective', Boolean(lvl.title && lvl.objective));
      assert(suite, 'Level ' + lvl.id + ' has channels, sources, components, junctions',
        lvl.channels.length > 0 && lvl.sources.length > 0 && lvl.components.length > 0 && lvl.junctions.length > 0);
      assert(suite, 'Level ' + lvl.id + ' has expected ' + expectedChannels[lvl.id] + ' channels',
        lvl.channels.length === expectedChannels[lvl.id], 'got ' + lvl.channels.length);

      // Build runtime maps and solve each component to its target Ebb & Flood state
      const compMap = {};
      lvl.components.forEach((def) => {
        compMap[def.id] = F.Mosaic.createComponent(def);
      });
      const sourceMap = {};
      lvl.sources.forEach((s) => {
        sourceMap[s.id] = Object.assign(F.Waves.createWave(s), {
          x: s.x, y: s.y, tideSensitive: s.tideSensitive, floodPhaseOffset: s.floodPhaseOffset
        });
      });

      const statesToTest = lvl.tide.enabled ? ['ebb', 'flood'] : ['ebb'];
      statesToTest.forEach((tideState) => {
        const tide = new F.TideSystem(Object.assign({}, lvl.tide, { initialState: tideState }));

        // Configure each component to its optimal target for this tide
        Object.values(compMap).forEach((c) => {
          const target = F.Mosaic.getTargetAngle(c, tide.direction);
          if (c.type === 'slider') {
            c.slideT = 0.5;
          } else if (c.type === 'tuner') {
            // Find matching target harmonic angle
            if (target !== null) {
              c.harmonicIndex = Math.round(F.Physics.normalizeAngleDeg(target) / 90) % c.harmonics.length;
              c.angle = target;
            }
          } else if (target !== null) {
            c.angle = target;
          }
        });

        lvl.junctions.forEach((j) => {
          const waves = lvl.evaluateJunction(j, { tide, compMap, sourceMap, elapsed: 0, t: 0 });
          const res = F.Interference.computeCancellation(waves, j.sampleX || 0, 0);
          assert(
            suite,
            'Level ' + lvl.id + ' [' + tideState + '] ' + j.id + ' solvable (≥' + j.targetCancellation + '%)',
            res.cancellation >= j.targetCancellation,
            'got ' + res.cancellation.toFixed(1) + '%'
          );
        });
      });
    });
  }

  root.runLevelTests = runLevelTests;
})(window);
