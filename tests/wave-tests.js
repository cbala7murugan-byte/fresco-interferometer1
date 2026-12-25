/* =========================================================
   Fresco Interferometer — Wave, Interference, Tide & Plaster Tests
   ========================================================= */
(function (root) {
  'use strict';

  function runWaveTests(assert) {
    const F = root.Fresco;
    const suite = 'Wave & Physics';

    // 1. Wave equation sanity: A sin(kx - wt + phi)
    const w = F.Waves.createWave({ amplitude: 20, k: 0.05, omega: 2, phase: 0, direction: 1 });
    assert(suite, 'evaluateWave at x=0,t=0 is 0', Math.abs(F.Waves.evaluateWave(w, 0, 0)) < 1e-9);
    const quarterX = (Math.PI / 2) / 0.05;
    assert(suite, 'evaluateWave hits +A at quarter wavelength', Math.abs(F.Waves.evaluateWave(w, quarterX, 0) - 20) < 1e-6);

    // 2. Exact destructive interference (180 deg phase shift)
    const wOpp = F.Waves.deriveWave(w, { phase: Math.PI });
    const cancelRes = F.Interference.computeCancellation([w, wOpp], 120, 0);
    assert(suite, 'Opposite-phase equal waves yield ~100% cancellation', cancelRes.cancellation > 99.5, 'got ' + cancelRes.cancellation.toFixed(2));
    assert(suite, 'Opposite-phase state is cancelled', cancelRes.state === 'cancelled');

    // 3. Exact constructive interference (in phase)
    const constRes = F.Interference.computeCancellation([w, w], 120, 0);
    assert(suite, 'In-phase equal waves yield ~0% cancellation', constRes.cancellation < 1.0, 'got ' + constRes.cancellation.toFixed(2));
    assert(suite, 'In-phase state is constructive', constRes.state === 'constructive');

    // 4. Frequency mismatch reduces cancellation (beat interference)
    const wBeat = F.Waves.deriveWave(wOpp, { omega: w.omega * 1.25 });
    const beatRes = F.Interference.computeCancellation([w, wBeat], 120, 0);
    assert(suite, 'Mismatched frequencies prevent full cancellation', beatRes.cancellation < 60, 'got ' + beatRes.cancellation.toFixed(2));

    // 5. Tide reversal flips direction and applies flood phase shift
    const tide = new F.TideSystem({ enabled: true, cycleDuration: 5, requiredCycles: 2, floodPhaseShift: Math.PI * 0.5 });
    assert(suite, 'Initial tide is ebb (+1)', tide.state === 'ebb' && tide.direction === 1);
    const reversed = tide.update(5.1);
    assert(suite, 'Tide reverses after cycleDuration', reversed === true && tide.state === 'flood' && tide.direction === -1);
    assert(suite, 'Tide cyclesCompleted increments', tide.cyclesCompleted === 1);
    const flooded = tide.applyToWave(w);
    assert(suite, 'Flood reverses wave direction and shifts phase', flooded.direction === -1 && Math.abs(flooded.phase - Math.PI * 0.5) < 1e-6);

    // 6. Lime plaster drying and temporary lock/soften lifecycle
    const comp = F.Mosaic.createComponent({
      id: 'testP', type: 'phase', x: 0, y: 0,
      plaster: { wet: true, dryTime: 4, temporaryLock: true, relockDuration: 3 }
    });
    assert(suite, 'Plaster starts unlocked', !F.Mosaic.isLocked(comp));
    F.Plaster.onAdjust(comp);
    assert(suite, 'Plaster starts drying on first adjust', comp.plaster.started === true);
    F.Plaster.updateAll([comp], 4.2);
    assert(suite, 'Plaster locks after dryTime', F.Mosaic.isLocked(comp));
    F.Plaster.updateAll([comp], 3.2);
    assert(suite, 'Temporary plaster softens after relockDuration', !F.Mosaic.isLocked(comp));

    // 7. Resonance rises on low cancellation and triggers failure at 0 integrity
    const resSys = new F.ResonanceSystem({ initialValue: 85, dangerThreshold: 78, gainRate: 20, damageRate: 60 });
    const status = resSys.update(2.0, [{ id: 'j', cancellation: 0, targetCancellation: 85, weight: 1 }], 0);
    assert(suite, 'Resonance triggers overload when uncancelled', status.overloaded === true);
    assert(suite, 'Sustained overload fails integrity check', status.failed === true);
  }

  root.runWaveTests = runWaveTests;
})(window);
