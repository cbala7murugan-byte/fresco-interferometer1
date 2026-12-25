/* =========================================================
   Fresco Interferometer — Scoring & Progression Tests
   ========================================================= */
(function (root) {
  'use strict';

  function runScoringTests(assert) {
    const F = root.Fresco;
    const suite = 'Scoring & Progression';

    // 1. Score never becomes negative
    assert(suite, 'Score clamps at 0 under heavy penalties', F.Scoring.apply(40, -150) === 0);
    assert(suite, 'Score adds positive points correctly', F.Scoring.apply(100, 150) === 250);

    // 2. Time bonus works and vanishes past slow threshold
    assert(suite, 'Fast finish earns positive time bonus', F.Scoring.computeTimeBonus(15, 40) > 200);
    assert(suite, 'Very slow finish yields 0 time bonus', F.Scoring.computeTimeBonus(120, 40) === 0);

    // 3. Star rating evaluation
    const perfect = F.Scoring.evaluateLevel({
      baseScore: 600, accuracy: 92, elapsed: 20, parTime: 40,
      tookDamage: false, overloadCount: 0, adjustmentsUsed: 5, maxAdjustments: 20
    });
    assert(suite, 'High accuracy & undamaged earns 3 stars', perfect.stars === 3, 'got ' + perfect.stars);
    assert(suite, 'Final score includes bonuses', perfect.finalScore > 1200, 'got ' + perfect.finalScore);

    const rough = F.Scoring.evaluateLevel({
      baseScore: 100, accuracy: 45, elapsed: 110, parTime: 40,
      tookDamage: true, overloadCount: 3, adjustmentsUsed: 20, maxAdjustments: 20
    });
    assert(suite, 'Low accuracy with overloads earns 1 star', rough.stars === 1, 'got ' + rough.stars);
    assert(suite, 'Rough evaluation score never negative', rough.finalScore >= 0);

    // 4. Progression sequential unlocking & preservation
    const backup = F.Storage.get('progression', null);
    F.Progression.reset();
    assert(suite, 'Level 1 unlocked initially', F.Progression.getLevelStatus(1).unlocked === true);
    assert(suite, 'Level 2 locked initially', F.Progression.getLevelStatus(2).unlocked === false);

    F.Progression.recordCompletion(1, 950, 3);
    assert(suite, 'Completing Level 1 unlocks Level 2', F.Progression.getLevelStatus(2).unlocked === true);
    assert(suite, 'Best score saved', F.Progression.getLevelStatus(1).bestScore === 950);
    assert(suite, 'Stars saved', F.Progression.getLevelStatus(1).stars === 3);

    // Replaying with lower score keeps best score & stars
    F.Progression.recordCompletion(1, 400, 1);
    assert(suite, 'Replay preserves best score', F.Progression.getLevelStatus(1).bestScore === 950);
    assert(suite, 'Replay preserves best stars', F.Progression.getLevelStatus(1).stars === 3);

    // Restore original storage state
    if (backup) {
      F.Storage.set('progression', backup);
      F.Progression.load();
    } else {
      F.Progression.reset();
    }
  }

  root.runScoringTests = runScoringTests;
})(window);
