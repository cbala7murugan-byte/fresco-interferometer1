/* =========================================================
   Fresco Interferometer — Core Game Loop & State Manager
   ========================================================= */
(function (F) {
  'use strict';

  const STATE = {
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    VICTORY: 'victory',
    GAMEOVER: 'gameover'
  };

  const Game = {
    state: STATE.MENU,
    level: null,
    tide: null,
    resonance: null,
    components: [],
    sources: [],
    channels: [],
    junctions: [],
    compMap: Object.create(null),
    sourceMap: Object.create(null),
    junctionMap: Object.create(null),
    junctionByChannel: Object.create(null),
    hudTimer: 0,
    selectedComp: null,
    particles: [],

    // Timing & progress tracking
    elapsed: 0,
    holdProgress: 0,
    adjustmentsUsed: 0,
    hintTimer: 0,
    toastTimer: 0,
    score: 0,
    avgCancellation: 0,
    cancellationSamples: 0,
    cancellationSampleSum: 0,
    junctionResults: Object.create(null),
    junctionWaves: Object.create(null),
    lastStableBonusCycle: -1,
    lastPerfectCount: 0,
    stageIndex: 0,
    hazardFlash: 0,
    initialized: false,

    init() {
      if (this.initialized) return;
      this.initialized = true;

      this.tide = new F.TideSystem({});
      this.resonance = new F.ResonanceSystem({});

      if (F.UI) {
        F.UI.onPlayLevel = (id) => this.startLevel(id);
      }

      if (F.engine) {
        F.engine.onUpdate = (dt, t) => this.update(dt, t);
        F.engine.onRender = (ctx, t, quality) => this.render(ctx, t, quality);
        F.Controls.init(F.engine.canvas, {
          isPlaying: () => this.state === STATE.PLAYING,
          isMenuConfirm: () => this.state === STATE.MENU || this.state === STATE.VICTORY || this.state === STATE.GAMEOVER,
          pickComponent: (x, y) => F.Mosaic.hitTest(this.components, x, y),
          selectComponent: (comp) => this.selectComponent(comp),
          clearSelection: () => this.selectComponent(null),
          hoverComponent: (comp) => {
            this.components.forEach((c) => { c.hovered = c === comp; });
          },
          rotateSelected: (dir) => this.rotateSelected(dir),
          dragComponent: (comp, x, y) => this.dragComponent(comp, x, y),
          onDragComplete: (comp) => this.afterAdjust(comp, true),
          cycleSelection: (dir) => this.cycleSelection(dir),
          onPauseToggle: () => this.togglePause(),
          onEscape: () => this.handleEscape(),
          onRestart: () => this.restartLevel(),
          onHint: () => this.triggerHint(),
          onEnterConfirm: () => this.handleEnterConfirm()
        });
      }

      this.bindOverlayButtons();
      this.setHudVisible(false);
    },

    bindOverlayButtons() {
      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', fn);
      };
      bind('btn-pause-resume', () => this.resume());
      bind('btn-pause-restart', () => this.restartLevel());
      bind('btn-pause-howto', () => {
        if (F.UI) F.UI.showScreen('how-to-play');
      });
      bind('btn-pause-menu', () => this.returnToMenu());

      bind('btn-victory-next', () => {
        const nextId = this.level ? this.level.id + 1 : 1;
        if (F.Levels && F.Levels.getById(nextId)) {
          this.startLevel(nextId);
        } else {
          this.returnToMenu('levels');
        }
      });
      bind('btn-victory-replay', () => this.restartLevel());
      bind('btn-victory-levels', () => this.returnToMenu('levels'));

      bind('btn-gameover-restart', () => this.restartLevel());
      bind('btn-gameover-menu', () => this.returnToMenu());
    },

    startLevel(levelId) {
      const def = F.Levels ? F.Levels.getById(levelId) : null;
      if (!def) {
        this.showToast('Chamber ' + levelId + ' is not available yet.');
        return;
      }

      this.level = def;
      this.channels = def.channels.map((c) => Object.assign({}, c));
      this.sources = def.sources.map((s) => Object.assign(F.Waves.createWave(s), { x: s.x, y: s.y, label: s.label, radius: s.radius, tideSensitive: s.tideSensitive, floodPhaseOffset: s.floodPhaseOffset }));
      this.components = def.components.map((c) => F.Mosaic.createComponent(c));
      this.junctions = def.junctions.map((j) => Object.assign({}, j, { baseX: j.x, baseY: j.y }));

      this.compMap = Object.create(null);
      this.components.forEach((c) => { this.compMap[c.id] = c; });
      this.sourceMap = Object.create(null);
      this.sources.forEach((s) => { this.sourceMap[s.id] = s; });
      this.junctionMap = Object.create(null);
      this.junctionByChannel = Object.create(null);
      this.junctions.forEach((j) => {
        this.junctionMap[j.id] = j;
        if (j.channelId) this.junctionByChannel[j.channelId] = j;
      });
      this.hudTimer = 0;

      this.tide.reset(def.tide || {});
      this.resonance.reset(def.resonance || {});

      this.elapsed = 0;
      this.holdProgress = 0;
      this.adjustmentsUsed = 0;
      this.hintTimer = 0;
      this.score = 0;
      this.avgCancellation = 0;
      this.cancellationSamples = 0;
      this.cancellationSampleSum = 0;
      this.lastStableBonusCycle = -1;
      this.lastPerfectCount = 0;
      this.stageIndex = 0;
      this.hazardFlash = 0;
      this.particles = [];
      this.junctionResults = Object.create(null);
      this.junctionWaves = Object.create(null);

      // Select first interactive component for instant keyboard usability
      this.selectComponent(this.components[0] || null);

      this.state = STATE.PLAYING;
      if (F.UI) F.UI.showScreen('gameplay');
      this.setHudVisible(true);
      this.evaluateNetwork(0);
      this.updateHud();
      this.showToast('Level ' + def.id + ': ' + def.title);
      if (F.Audio && F.Audio.onLevelStart) F.Audio.onLevelStart();
    },

    restartLevel() {
      if (this.level) this.startLevel(this.level.id);
    },

    returnToMenu(screenName) {
      this.state = STATE.MENU;
      this.setHudVisible(false);
      if (F.UI) F.UI.showScreen(screenName || 'main-menu');
      if (F.Audio && F.Audio.setIntensity) F.Audio.setIntensity(0.2);
    },

    setHudVisible(visible) {
      const hud = document.getElementById('gameplay-hud');
      if (hud) hud.classList.toggle('is-hidden', !visible);
    },

    togglePause() {
      if (this.state === STATE.PLAYING) {
        this.state = STATE.PAUSED;
        if (F.UI) F.UI.showScreen('pause');
        return true;
      }
      if (this.state === STATE.PAUSED) {
        this.resume();
        return true;
      }
      return false;
    },

    resume() {
      if (this.state !== STATE.PAUSED) return;
      this.state = STATE.PLAYING;
      if (F.UI) F.UI.showScreen('gameplay');
    },

    handleEscape() {
      if (this.state === STATE.PLAYING) {
        this.togglePause();
      } else if (this.state === STATE.PAUSED) {
        if (F.UI && F.UI.activeScreen === 'how-to-play') {
          F.UI.showScreen('pause');
        } else {
          this.resume();
        }
      } else if (F.UI && F.UI.activeScreen !== 'main-menu') {
        F.UI.showScreen('main-menu');
      }
    },

    handleEnterConfirm() {
      if (this.state === STATE.VICTORY) {
        const nextBtn = document.getElementById('btn-victory-next');
        if (nextBtn) nextBtn.click();
      } else if (this.state === STATE.GAMEOVER) {
        this.restartLevel();
      }
    },

    selectComponent(comp) {
      this.selectedComp = comp;
      this.components.forEach((c) => {
        c.selected = c === comp;
      });
      this.updateSelectionButtons();
    },

    cycleSelection(dir) {
      if (!this.components.length) return;
      const idx = this.selectedComp ? this.components.indexOf(this.selectedComp) : -1;
      const next = (idx + dir + this.components.length) % this.components.length;
      this.selectComponent(this.components[next]);
    },

    updateSelectionButtons() {
      const locked = !this.selectedComp || F.Mosaic.isLocked(this.selectedComp) || !this.selectedComp.rotatable;
      const leftBtn = document.getElementById('btn-rot-left');
      const rightBtn = document.getElementById('btn-rot-right');
      if (leftBtn) leftBtn.disabled = locked;
      if (rightBtn) rightBtn.disabled = locked;
    },

    canSpendAdjustment() {
      if (!this.level || this.level.maxAdjustments === null || this.level.maxAdjustments === undefined) return true;
      return this.adjustmentsUsed < this.level.maxAdjustments;
    },

    rotateSelected(dir) {
      if (this.state !== STATE.PLAYING || !this.selectedComp) return;
      const comp = this.selectedComp;
      if (F.Mosaic.isLocked(comp)) {
        this.showToast('Plaster has hardened — ' + (comp.label || 'component') + ' is locked.');
        this.addScoreDelta(-25);
        if (F.Audio && F.Audio.playLocked) F.Audio.playLocked();
        return;
      }
      if (!comp.rotatable) {
        this.showToast('Drag this mosaic carriage along its brass rail.');
        return;
      }
      if (!this.canSpendAdjustment()) {
        this.showToast('No adjustments remaining in this chamber!');
        this.addScoreDelta(-25);
        if (F.Audio && F.Audio.playLocked) F.Audio.playLocked();
        return;
      }
      if (F.Mosaic.rotate(comp, dir)) {
        this.afterAdjust(comp, true);
      }
    },

    dragComponent(comp, x, y) {
      if (!comp || !comp.draggable) return false;
      if (F.Mosaic.isLocked(comp)) return false;
      return F.Mosaic.setSlidePosition(comp, x, y);
    },

    afterAdjust(comp, countAdjustment) {
      if (countAdjustment) this.adjustmentsUsed += 1;
      const plasterInfo = F.Plaster.onAdjust(comp);
      if (plasterInfo.started) {
        this.showToast((comp.label || 'Mosaic') + ' plaster is drying — align before it sets!');
      }
      if (plasterInfo.locked) {
        this.showToast((comp.label || 'Mosaic') + ' plaster has hardened!');
        if (F.Audio && F.Audio.playLocked) F.Audio.playLocked();
      } else if (F.Audio && F.Audio.playRotate) {
        F.Audio.playRotate(comp.type);
      }
      this.spawnBurst(comp.x, comp.y, '#e9c972', 6);
      this.updateSelectionButtons();
    },

    triggerHint() {
      if (this.state !== STATE.PLAYING || !this.level) return;
      this.hintTimer = 5.5;
      this.components.forEach((c) => {
        c.hintActive = true;
      });
      this.showToast(this.level.hint || 'Align each mosaic until the basin wave flattens.');
    },

    showToast(message) {
      const el = document.getElementById('hud-toast');
      if (!el) return;
      el.textContent = message;
      el.classList.add('is-visible');
      this.toastTimer = 3.2;
    },

    addScoreDelta(delta) {
      if (F.Scoring && typeof F.Scoring.apply === 'function') {
        this.score = F.Scoring.apply(this.score, delta);
      } else {
        this.score = Math.max(0, this.score + delta);
      }
    },

    spawnBurst(x, y, color, count) {
      if (F.engine && F.engine.quality === 'low') return;
      const maxParticles = F.engine && F.engine.quality === 'medium' ? 50 : 120;
      if (this.particles.length > maxParticles) return;
      for (let i = 0; i < count; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const speed = 28 + Math.random() * 68;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          life: 0.45 + Math.random() * 0.45,
          maxLife: 0.9,
          size: 2 + Math.random() * 2.5,
          color
        });
      }
    },

    evaluateNetwork(t) {
      const evalCtx = {
        tide: this.tide,
        compMap: this.compMap,
        sourceMap: this.sourceMap,
        elapsed: this.elapsed,
        t
      };

      const states = [];
      let allMet = true;
      let sumPct = 0;
      let perfectCount = 0;

      for (let i = 0; i < this.junctions.length; i += 1) {
        const j = this.junctions[i];
        // Optional moving interference zone (Level 5+)
        if (j.moveAxis) {
          const offset = Math.sin(t * (j.moveSpeed || 0.7) + (j.movePhase || 0)) * (j.moveAmp || 45);
          j.x = j.baseX + (j.moveAxis === 'x' ? offset : 0);
          j.y = j.baseY + (j.moveAxis === 'y' ? offset : 0);
        }

        const waves = this.level.evaluateJunction(j, evalCtx);
        const res = F.Interference.computeCancellation(waves, j.sampleX || 0, t);
        this.junctionWaves[j.id] = waves;
        this.junctionResults[j.id] = res;

        const target = j.targetCancellation || 85;
        if (res.cancellation < target) allMet = false;
        if (res.cancellation >= 95) perfectCount += 1;
        sumPct += res.cancellation;

        states.push({
          id: j.id,
          cancellation: res.cancellation,
          targetCancellation: target,
          weight: j.weight || 1
        });
      }

      if (perfectCount > this.lastPerfectCount) {
        this.addScoreDelta(150 * (perfectCount - this.lastPerfectCount));
        if (F.Audio && F.Audio.playAlign) F.Audio.playAlign();
        this.junctions.forEach((j) => {
          const res = this.junctionResults[j.id];
          if (res && res.cancellation >= 95) {
            this.spawnBurst(j.x, j.y, '#7be0a2', 10);
          }
        });
      }
      this.lastPerfectCount = perfectCount;

      this.avgCancellation = this.junctions.length ? sumPct / this.junctions.length : 100;
      return { states, allMet };
    },

    update(dt, t) {
      // Update particles even on result screens for smooth flourish
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
      }

      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          const el = document.getElementById('hud-toast');
          if (el) el.classList.remove('is-visible');
        }
      }

      if (this.state !== STATE.PLAYING || !this.level) return;

      this.elapsed += dt;
      if (this.hintTimer > 0) {
        this.hintTimer -= dt;
        if (this.hintTimer <= 0) {
          this.components.forEach((c) => { c.hintActive = false; });
        }
      }

      // Update component animations
      this.components.forEach((c) => F.Mosaic.updateVisuals(c, dt));

      // Update lime plaster drying
      const plasterEvents = F.Plaster.updateAll(this.components, dt);
      plasterEvents.forEach((ev) => {
        if (ev.type === 'locked') {
          this.showToast((ev.comp.label || 'Mosaic') + ' plaster locked!');
          if (F.Audio && F.Audio.playPlasterDry) F.Audio.playPlasterDry();
          this.updateSelectionButtons();
        } else if (ev.type === 'softened') {
          this.showToast((ev.comp.label || 'Mosaic') + ' dampened — adjustable again.');
          this.updateSelectionButtons();
        }
      });

      // Update tide reversal
      const reversed = this.tide.update(dt);
      if (reversed) {
        this.showToast(this.tide.state === 'flood' ? 'Flood tide! Currents reversed.' : 'Ebb tide! Currents returning.');
        if (F.Audio && F.Audio.playTideReverse) F.Audio.playTideReverse();
        if (this.avgCancellation >= 72) {
          this.addScoreDelta(200);
        }
      }

      // Evaluate mathematical wave network
      const { states, allMet } = this.evaluateNetwork(t);

      // Accumulate accuracy average
      this.cancellationSamples += 1;
      this.cancellationSampleSum += this.avgCancellation;

      // Dynamic environmental hazard surge (Levels 5-6)
      let hazardBoost = 0;
      if (this.level.hazardInterval && Math.floor(this.elapsed / this.level.hazardInterval) > Math.floor((this.elapsed - dt) / this.level.hazardInterval)) {
        this.hazardFlash = 1;
        hazardBoost = this.level.hazardPulse || 6;
        this.showToast('Dome current surge — watch resonance!');
      }
      if (this.hazardFlash > 0) this.hazardFlash = Math.max(0, this.hazardFlash - dt * 1.6);

      // Update resonance & structural damage
      const resStatus = this.resonance.update(dt, states, hazardBoost);
      if (resStatus.newlyOverloaded) {
        this.addScoreDelta(-100);
        if (F.Audio && F.Audio.playWarning) F.Audio.playWarning();
      }
      if (resStatus.damageEvent) {
        if (F.engine) F.engine.triggerShake(6, 0.25);
        this.addScoreDelta(-50);
      }

      if (resStatus.failed) {
        this.triggerGameOver('Resonance overload damaged the dome plaster network.');
        return;
      }

      // Check hold / tide-cycle completion conditions
      const holdReq = this.level.holdRequired || 3.0;
      if (allMet) {
        this.holdProgress += dt;
        // Award steady cancellation score pulse
        if (Math.floor(this.holdProgress) > Math.floor(this.holdProgress - dt)) {
          this.addScoreDelta(100);
        }
      } else {
        this.holdProgress = Math.max(0, this.holdProgress - dt * 0.6);
      }

      // Check multi-stage Level 6 progress toast
      if (this.level.stages && this.stageIndex < this.level.stages.length - 1) {
        const currentStage = this.level.stages[this.stageIndex];
        const stageMet = currentStage.junctionIds.every((id) => {
          const r = this.junctionResults[id];
          return r && r.cancellation >= (currentStage.target || 80);
        });
        if (stageMet) {
          this.stageIndex += 1;
          this.addScoreDelta(250);
          this.showToast('Stage ' + (this.stageIndex + 1) + ': ' + this.level.stages[this.stageIndex].label);
          if (F.Audio && F.Audio.playAlign) F.Audio.playAlign();
        }
      }

      const cyclesRequired = this.tide.enabled ? (this.tide.requiredCycles || 0) : 0;
      const cyclesMet = this.tide.cyclesCompleted >= cyclesRequired;
      if (allMet && this.holdProgress >= holdReq && cyclesMet) {
        this.triggerVictory();
        return;
      }

      this.hudTimer += dt;
      if (this.hudTimer >= 0.08) {
        this.hudTimer = 0;
        this.updateHud();
      }
    },

    triggerVictory() {
      this.state = STATE.VICTORY;
      this.setHudVisible(false);

      const accuracy = this.cancellationSamples > 0
        ? this.cancellationSampleSum / this.cancellationSamples
        : this.avgCancellation;

      let evaluation = {
        finalScore: Math.max(0, Math.round(this.score + 250 + (this.resonance.tookDamage ? 0 : 300))),
        stars: accuracy >= 82 && !this.resonance.tookDamage ? 3 : (accuracy >= 65 ? 2 : 1),
        accuracy: Math.round(accuracy)
      };

      if (F.Scoring && typeof F.Scoring.evaluateLevel === 'function') {
        evaluation = F.Scoring.evaluateLevel({
          baseScore: this.score,
          accuracy,
          elapsed: this.elapsed,
          parTime: this.level.parTime || 45,
          tookDamage: this.resonance.tookDamage,
          overloadCount: this.resonance.overloadCount,
          adjustmentsUsed: this.adjustmentsUsed,
          maxAdjustments: this.level.maxAdjustments
        });
      }

      if (F.Progression && typeof F.Progression.recordCompletion === 'function') {
        F.Progression.recordCompletion(this.level.id, evaluation.finalScore, evaluation.stars);
      }

      const setTxt = (id, v) => {
        const el = document.getElementById(id);
        if (el) el.textContent = v;
      };
      setTxt('victory-level-label', 'Level 0' + this.level.id + ' — ' + this.level.title);
      setTxt('victory-score', String(evaluation.finalScore));
      setTxt('victory-accuracy', evaluation.accuracy + '%');
      setTxt('victory-time', this.elapsed.toFixed(1) + 's');
      setTxt('victory-adjustments', String(this.adjustmentsUsed));

      const starsEl = document.getElementById('victory-stars');
      if (starsEl) {
        starsEl.innerHTML = [1, 2, 3]
          .map((n) => (n <= evaluation.stars ? '★' : '<span class="star-empty">★</span>'))
          .join('');
      }

      const titleEl = document.getElementById('victory-title');
      if (titleEl) {
        titleEl.textContent = this.level.id === 6 ? 'Grand Fresco Master!' : 'Chamber Stabilized';
      }

      const nextBtn = document.getElementById('btn-victory-next');
      if (nextBtn) {
        const hasNext = Boolean(F.Levels && F.Levels.getById(this.level.id + 1));
        nextBtn.textContent = hasNext ? 'Next Chamber' : 'All Chambers';
      }

      if (F.UI) F.UI.showScreen('victory');
      if (F.Audio && F.Audio.playVictory) F.Audio.playVictory();

      // Celebratory Renaissance gold particle shower across dome oculus
      const colors = ['#e9c972', '#73cec8', '#f4ebd6', '#66c98e'];
      for (let i = 0; i < 4; i += 1) {
        this.spawnBurst(300 + i * 200, 240 + (i % 2) * 180, colors[i], 14);
      }
    },

    triggerGameOver(reason) {
      this.state = STATE.GAMEOVER;
      this.setHudVisible(false);
      const setTxt = (id, v) => {
        const el = document.getElementById(id);
        if (el) el.textContent = v;
      };
      setTxt('gameover-reason', reason || 'Dome resonance exceeded safe limits.');
      setTxt('gameover-score', String(Math.max(0, Math.round(this.score))));
      if (F.UI) F.UI.showScreen('gameover');
      if (F.Audio && F.Audio.playGameOver) F.Audio.playGameOver();
    },

    updateHud() {
      if (!this.level) return;
      const setTxt = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };

      setTxt('hud-level', 'LVL ' + this.level.id + ' • ' + this.level.title);
      setTxt('hud-objective', this.level.stages
        ? this.level.stages[this.stageIndex].label
        : this.level.objective);

      // Tide
      const tideCard = document.getElementById('hud-tide-card');
      if (tideCard) {
        tideCard.classList.toggle('is-ebb', this.tide.state === 'ebb');
        tideCard.classList.toggle('is-flood', this.tide.state === 'flood');
        tideCard.classList.toggle('is-warning', this.tide.warning);
      }
      setTxt('hud-tide-state', this.tide.getLabel());
      if (this.tide.enabled) {
        const cycReq = this.tide.requiredCycles || 0;
        const cycTxt = cycReq > 0 ? ' • Cycle ' + Math.min(this.tide.cyclesCompleted, cycReq) + '/' + cycReq : '';
        setTxt('hud-tide-timer', Math.ceil(this.tide.timer) + 's' + cycTxt);
      } else {
        setTxt('hud-tide-timer', 'Constant Current');
      }

      // Resonance
      const resPct = Math.round(this.resonance.value);
      setTxt('hud-res-value', resPct + '% • ' + this.resonance.getStateLabel());
      const resFill = document.getElementById('hud-res-fill');
      if (resFill) {
        resFill.style.width = resPct + '%';
        resFill.classList.toggle('hud-meter__fill--danger', resPct >= this.resonance.dangerThreshold);
        resFill.classList.toggle('hud-meter__fill--warn', resPct >= this.resonance.warningThreshold && resPct < this.resonance.dangerThreshold);
      }

      // Bottom status chips
      setTxt('hud-cancel', Math.round(this.avgCancellation) + '%');
      setTxt('hud-score', String(Math.round(this.score)));
      setTxt('hud-hold', this.holdProgress.toFixed(1) + ' / ' + (this.level.holdRequired || 3).toFixed(1) + 's');

      const plasterChip = document.getElementById('hud-plaster-chip');
      const pSum = F.Plaster.getSummary(this.components);
      if (plasterChip) {
        plasterChip.classList.toggle('is-hidden', pSum.total === 0);
        if (pSum.total > 0) {
          const rem = pSum.minRemaining !== null ? ' (' + Math.ceil(pSum.minRemaining) + 's)' : '';
          setTxt('hud-plaster', pSum.wet + ' wet / ' + pSum.locked + ' dry' + rem);
        }
      }

      const adjChip = document.getElementById('hud-adj-chip');
      if (adjChip) {
        const hasLimit = this.level.maxAdjustments !== null && this.level.maxAdjustments !== undefined;
        adjChip.classList.toggle('is-hidden', !hasLimit);
        if (hasLimit) {
          setTxt('hud-adj', Math.max(0, this.level.maxAdjustments - this.adjustmentsUsed) + '/' + this.level.maxAdjustments);
        }
      }
    },

    render(ctx, t) {
      if (this.state === STATE.MENU || !this.level) {
        if (F.engine) F.engine.renderIdleOculus(ctx, t);
        return;
      }

      // 1. Subtle brass conduit lines linking each mosaic component to its junction(s)
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2.5;
      this.components.forEach((comp) => {
        (comp.outputJunctionIds || []).forEach((jid) => {
          const j = this.junctionMap[jid];
          if (!j) return;
          ctx.beginPath();
          ctx.moveTo(comp.x, comp.y);
          ctx.lineTo(j.x, j.y);
          ctx.strokeStyle = comp.selected ? 'rgba(233, 201, 114, 0.72)' : 'rgba(201, 161, 77, 0.36)';
          ctx.stroke();
        });
      });
      ctx.setLineDash([]);
      ctx.restore();

      // 2. Water channel beds
      this.channels.forEach((ch) => {
        F.Waves.renderChannelBed(ctx, ch, t, this.tide.direction);
      });

      // 3. Travelling primary & resultant waves on each channel
      this.channels.forEach((ch) => {
        const j = this.junctionByChannel[ch.id];
        if (j && this.junctionWaves[j.id]) {
          const waves = this.junctionWaves[j.id];
          const res = this.junctionResults[j.id];
          F.Waves.renderWaveOnChannel(ctx, ch, waves[0], t, { alpha: 0.72, glow: false });
          if (waves[1]) {
            F.Waves.renderWaveOnChannel(ctx, ch, waves[1], t, { color: '#e9c972', alpha: 0.65, dash: [6, 4], glow: false });
          }
          if (res) {
            F.Interference.renderResultantWave(ctx, ch, waves, t, res.cancellation);
          }
        } else {
          const src = this.sources.find((s) => Math.hypot(s.x - ch.x1, s.y - ch.y1) < 30);
          if (src) {
            F.Waves.renderWaveOnChannel(ctx, ch, this.tide.applyToWave(src), t);
          }
        }
      });

      // 4. Wave emitter sources
      this.sources.forEach((s) => {
        F.Waves.renderWaveSource(ctx, s, t);
      });

      // 5. Interference junction basins
      this.junctions.forEach((j) => {
        const waves = this.junctionWaves[j.id] || [];
        const res = this.junctionResults[j.id] || { cancellation: 0 };
        F.Interference.renderJunction(ctx, j, waves, res, t);
      });

      // 6. Interactive mosaic components
      this.components.forEach((c) => {
        F.Mosaic.renderComponent(ctx, c, t, this.tide.direction);
      });

      // 7. Ambient particles
      this.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = F.Physics.clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // 8. Environmental overlays (tide flash + resonance danger)
      this.tide.renderAmbientOverlay(ctx, F.WORLD_WIDTH, F.WORLD_HEIGHT);
      this.resonance.renderWarningOverlay(ctx, F.WORLD_WIDTH, F.WORLD_HEIGHT, t);
    }
  };

  F.Game = Game;
  F.GAME_STATES = STATE;
})(window.Fresco = window.Fresco || {});
