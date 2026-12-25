/* =========================================================
   Fresco Interferometer — Progression & Save System
   ========================================================= */
(function (F) {
  'use strict';

  const STORAGE_KEY = 'progression';
  const TOTAL_LEVELS = 6;

  function createDefaultState() {
    const levels = {};
    for (let i = 1; i <= TOTAL_LEVELS; i += 1) {
      levels[i] = {
        unlocked: i === 1,
        completed: false,
        bestScore: 0,
        stars: 0,
        completions: 0
      };
    }
    return {
      levels,
      highestUnlocked: 1,
      updatedAt: new Date().toISOString()
    };
  }

  const Progression = {
    state: createDefaultState(),

    load() {
      const saved = F.Storage ? F.Storage.get(STORAGE_KEY, null) : null;
      const base = createDefaultState();
      if (saved && saved.levels) {
        for (let i = 1; i <= TOTAL_LEVELS; i += 1) {
          if (saved.levels[i]) {
            base.levels[i] = Object.assign({}, base.levels[i], saved.levels[i]);
          }
        }
        base.levels[1].unlocked = true;
        base.highestUnlocked = Math.max(1, Math.min(TOTAL_LEVELS, Number(saved.highestUnlocked) || 1));
      }
      this.state = base;
      return this.state;
    },

    save() {
      this.state.updatedAt = new Date().toISOString();
      if (F.Storage) {
        F.Storage.set(STORAGE_KEY, this.state);
      }
    },

    getLevelStatus(levelId) {
      const id = Number(levelId);
      const entry = this.state.levels[id];
      if (!entry) {
        return { unlocked: id === 1, completed: false, bestScore: 0, stars: 0, completions: 0 };
      }
      return Object.assign({}, entry);
    },

    recordCompletion(levelId, score, stars) {
      const id = Number(levelId);
      if (!this.state.levels[id]) return;

      const entry = this.state.levels[id];
      entry.unlocked = true;
      entry.completed = true;
      entry.completions = (entry.completions || 0) + 1;
      entry.bestScore = Math.max(entry.bestScore || 0, Math.max(0, Math.round(score || 0)));
      entry.stars = Math.max(entry.stars || 0, Math.max(1, Math.min(3, Math.round(stars || 1))));

      const nextId = id + 1;
      if (nextId <= TOTAL_LEVELS && this.state.levels[nextId]) {
        this.state.levels[nextId].unlocked = true;
        this.state.highestUnlocked = Math.max(this.state.highestUnlocked, nextId);
      }
      this.save();
    },

    getRecommendedLevel() {
      for (let i = 1; i <= TOTAL_LEVELS; i += 1) {
        const entry = this.state.levels[i];
        if (entry && entry.unlocked && !entry.completed) return i;
      }
      return 1;
    },

    getSummary() {
      let completedCount = 0;
      let totalStars = 0;
      let totalScore = 0;
      for (let i = 1; i <= TOTAL_LEVELS; i += 1) {
        const e = this.state.levels[i];
        if (!e) continue;
        if (e.completed) completedCount += 1;
        totalStars += e.stars || 0;
        totalScore += e.bestScore || 0;
      }
      return {
        completedCount,
        totalLevels: TOTAL_LEVELS,
        totalStars,
        maxStars: TOTAL_LEVELS * 3,
        totalScore
      };
    },

    reset() {
      this.state = createDefaultState();
      this.save();
    }
  };

  Progression.load();
  F.Progression = Progression;
})(window.Fresco = window.Fresco || {});
