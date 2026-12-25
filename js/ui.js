/* =========================================================
   Fresco Interferometer — UI & Screen Navigation Controller
   ========================================================= */
(function (F) {
  'use strict';

  const DEFAULT_SETTINGS = {
    soundEnabled: true,
    musicEnabled: true,
    sfxVolume: 0.75,
    musicVolume: 0.45,
    quality: 'high',
    screenShake: true,
    compactHud: false
  };

  // Initial level catalog metadata (replaced dynamically once js/levels.js loads)
  const FALLBACK_LEVELS = [
    { id: 1, title: 'The First Resonance', theme: 'Introduction to the Renaissance Dome', difficulty: 'Easy' },
    { id: 2, title: 'The Turning Tide', theme: 'Twin Channel Courtyard', difficulty: 'Easy-Medium' },
    { id: 3, title: 'The Wet Plaster', theme: 'Restoration Workshop', difficulty: 'Medium' },
    { id: 4, title: 'The Resonance Maze', theme: 'Complex Dome Network', difficulty: 'Medium-Hard' },
    { id: 5, title: 'The Double Current', theme: 'Grand Flood Chamber', difficulty: 'Hard' },
    { id: 6, title: 'The Grand Interferometer', theme: 'The Master Renaissance Dome', difficulty: 'Very Hard' }
  ];

  const UI = {
    activeScreen: 'main-menu',
    previousScreen: 'main-menu',
    settings: Object.assign({}, DEFAULT_SETTINGS),
    onPlayLevel: null,

    init() {
      this.loadSettings();
      this.bindEvents();
      this.applySettings();
      this.renderLevelSelect();
      this.showScreen('main-menu');
    },

    loadSettings() {
      const saved = F.Storage ? F.Storage.get('settings', null) : null;
      this.settings = Object.assign({}, DEFAULT_SETTINGS, saved || {});
    },

    saveSettings() {
      if (F.Storage) {
        F.Storage.set('settings', this.settings);
      }
      this.applySettings();
    },

    applySettings() {
      if (F.engine) {
        F.engine.setQuality(this.settings.quality);
        F.engine.setShakeEnabled(this.settings.screenShake);
      }
      if (F.Audio && typeof F.Audio.applySettings === 'function') {
        F.Audio.applySettings(this.settings);
      }
      document.body.classList.toggle('hud-compact', Boolean(this.settings.compactHud));
      this.syncSettingsControls();
    },

    syncSettingsControls() {
      const setCheck = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.checked = Boolean(val);
      };
      const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = String(val);
      };
      setCheck('opt-sound', this.settings.soundEnabled);
      setCheck('opt-music', this.settings.musicEnabled);
      setCheck('opt-shake', this.settings.screenShake);
      setCheck('opt-compact', this.settings.compactHud);
      setVal('opt-sfx-vol', Math.round(this.settings.sfxVolume * 100));
      setVal('opt-music-vol', Math.round(this.settings.musicVolume * 100));
      setVal('opt-quality', this.settings.quality);
    },

    showScreen(name) {
      if (this.activeScreen !== name) {
        this.previousScreen = this.activeScreen;
      }
      this.activeScreen = name;

      const screens = document.querySelectorAll('[data-screen]');
      screens.forEach((el) => {
        const isTarget = el.getAttribute('data-screen') === name;
        el.classList.toggle('is-active', isTarget);
      });

      if (name === 'levels') {
        this.renderLevelSelect();
      }
    },

    getLevelsCatalog() {
      if (F.Levels && Array.isArray(F.Levels.LIST)) {
        return F.Levels.LIST;
      }
      return FALLBACK_LEVELS;
    },

    getLevelStatus(levelId) {
      if (F.Progression && typeof F.Progression.getLevelStatus === 'function') {
        return F.Progression.getLevelStatus(levelId);
      }
      return {
        unlocked: levelId === 1,
        completed: false,
        bestScore: 0,
        stars: 0
      };
    },

    renderLevelSelect() {
      const grid = document.getElementById('levels-grid');
      if (!grid) return;

      const levels = this.getLevelsCatalog();
      grid.innerHTML = '';

      levels.forEach((lvl) => {
        const st = this.getLevelStatus(lvl.id);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'level-card';
        if (!st.unlocked) card.classList.add('is-locked');
        if (st.completed) card.classList.add('is-completed');
        card.disabled = !st.unlocked;

        const starsHtml = [1, 2, 3]
          .map((n) => (n <= st.stars ? '★' : '<span class="star-empty">★</span>'))
          .join('');

        const stateLabel = !st.unlocked
          ? 'Locked'
          : (st.completed ? 'Best ' + st.bestScore : 'Ready');

        card.innerHTML =
          '<div class="level-card__top">' +
            '<span class="level-card__num">Level 0' + lvl.id + '</span>' +
            '<span class="level-card__diff">' + lvl.difficulty + '</span>' +
          '</div>' +
          '<h3 class="level-card__title">' + lvl.title + '</h3>' +
          '<p class="level-card__theme">' + lvl.theme + '</p>' +
          '<div class="level-card__meta">' +
            '<span class="level-stars" aria-label="' + st.stars + ' of 3 stars">' + starsHtml + '</span>' +
            '<span>' + stateLabel + '</span>' +
          '</div>';

        if (st.unlocked) {
          card.addEventListener('click', () => {
            if (typeof this.onPlayLevel === 'function') {
              this.onPlayLevel(lvl.id);
            }
          });
        }
        grid.appendChild(card);
      });

      const summaryEl = document.getElementById('levels-summary');
      if (summaryEl && F.Progression && typeof F.Progression.getSummary === 'function') {
        const sum = F.Progression.getSummary();
        summaryEl.textContent = sum.completedCount + '/' + sum.totalLevels + ' Chambers • ★ ' + sum.totalStars + '/' + sum.maxStars;
      }
    },

    bindEvents() {
      document.querySelectorAll('[data-nav]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-nav');
          if (target === 'back') {
            this.showScreen(this.previousScreen || 'main-menu');
          } else if (target === 'play') {
            const nextId = F.Progression && typeof F.Progression.getRecommendedLevel === 'function'
              ? F.Progression.getRecommendedLevel()
              : 1;
            if (typeof this.onPlayLevel === 'function') {
              this.onPlayLevel(nextId);
            } else {
              this.showScreen('levels');
            }
          } else {
            this.showScreen(target);
          }
        });
      });

      const bindCheck = (id, key) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('change', () => {
          this.settings[key] = el.checked;
          this.saveSettings();
        });
      };

      const bindRange = (id, key) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', () => {
          this.settings[key] = Number(el.value) / 100;
          this.saveSettings();
        });
      };

      bindCheck('opt-sound', 'soundEnabled');
      bindCheck('opt-music', 'musicEnabled');
      bindCheck('opt-shake', 'screenShake');
      bindCheck('opt-compact', 'compactHud');
      bindRange('opt-sfx-vol', 'sfxVolume');
      bindRange('opt-music-vol', 'musicVolume');

      const qualityEl = document.getElementById('opt-quality');
      if (qualityEl) {
        qualityEl.addEventListener('change', () => {
          this.settings.quality = qualityEl.value;
          this.saveSettings();
        });
      }

      const resetBtn = document.getElementById('btn-reset-progress');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (window.confirm('Reset all saved level progress, best scores, and stars?')) {
            if (F.Progression && typeof F.Progression.reset === 'function') {
              F.Progression.reset();
            } else if (F.Storage) {
              F.Storage.remove('progression');
            }
            this.renderLevelSelect();
          }
        });
      }
    }
  };

  F.UI = UI;
})(window.Fresco = window.Fresco || {});
