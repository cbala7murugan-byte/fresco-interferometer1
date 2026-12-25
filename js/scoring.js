/* =========================================================
   Fresco Interferometer — Scoring & Star Rating Evaluation
   ========================================================= */
(function (F) {
  'use strict';

  const REWARDS = {
    cancellation: 100,
    perfectAlignment: 150,
    tideCycle: 200,
    objective: 250,
    noDamage: 300
  };

  const PENALTIES = {
    incorrectAlignment: -50,
    resonanceOverload: -100,
    failedAdjustment: -25,
    excessiveDamage: -150
  };

  const Scoring = {
    REWARDS,
    PENALTIES,

    apply(currentScore, delta) {
      const next = (Number(currentScore) || 0) + (Number(delta) || 0);
      return Math.max(0, Math.round(next));
    },

    computeTimeBonus(elapsed, parTime) {
      const par = Math.max(10, Number(parTime) || 45);
      const time = Math.max(0, Number(elapsed) || par);
      if (time >= par * 1.6) return 0;
      const ratio = Math.max(0, (par * 1.3 - time) / (par * 1.3));
      return Math.round(ratio * 400);
    },

    computeStars(metrics) {
      const accuracy = Number(metrics.accuracy) || 0;
      const tookDamage = Boolean(metrics.tookDamage);
      const overloadCount = Number(metrics.overloadCount) || 0;
      const elapsed = Number(metrics.elapsed) || 60;
      const parTime = Number(metrics.parTime) || 45;
      const maxAdj = metrics.maxAdjustments;
      const usedAdj = Number(metrics.adjustmentsUsed) || 0;

      let points = 0;
      if (accuracy >= 50) points += 1;
      if (accuracy >= 70) points += 1;
      if (accuracy >= 84) points += 1;
      if (!tookDamage && overloadCount === 0) points += 1;
      if (elapsed <= parTime * 1.25) points += 1;
      if (maxAdj && usedAdj <= maxAdj * 0.75) points += 1;

      if (points >= 4 && overloadCount <= 1) return 3;
      if (points >= 2) return 2;
      return 1;
    },

    evaluateLevel(metrics) {
      const base = Math.max(0, Number(metrics.baseScore) || 0);
      const accuracy = Math.round(F.Physics.clamp(Number(metrics.accuracy) || 0, 0, 100));
      const objectiveBonus = REWARDS.objective;
      const noDamageBonus = metrics.tookDamage ? 0 : REWARDS.noDamage;
      const timeBonus = this.computeTimeBonus(metrics.elapsed, metrics.parTime);
      const overloadPenalty = (Number(metrics.overloadCount) || 0) * Math.abs(PENALTIES.resonanceOverload);
      const damagePenalty = metrics.overloadCount >= 3 ? Math.abs(PENALTIES.excessiveDamage) : 0;

      const resourceBonus = metrics.maxAdjustments
        ? Math.max(0, metrics.maxAdjustments - (metrics.adjustmentsUsed || 0)) * 20
        : 0;

      const rawTotal = base + objectiveBonus + noDamageBonus + timeBonus + resourceBonus - overloadPenalty - damagePenalty;
      const finalScore = Math.max(0, Math.round(rawTotal));
      const stars = this.computeStars(Object.assign({}, metrics, { accuracy }));

      return {
        finalScore,
        accuracy,
        stars,
        breakdown: {
          base,
          objectiveBonus,
          noDamageBonus,
          timeBonus,
          resourceBonus,
          overloadPenalty,
          damagePenalty
        }
      };
    }
  };

  F.Scoring = Scoring;
})(window.Fresco = window.Fresco || {});
