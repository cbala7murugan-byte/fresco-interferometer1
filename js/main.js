/* =========================================================
   Fresco Interferometer — Application Entry Point
   ========================================================= */
(function (F) {
  'use strict';

  const APP_INFO = {
    title: 'Fresco Interferometer',
    gameId: 'G1107',
    version: '0.1.0-alpha',
    totalLevels: 6
  };

  F.INFO = APP_INFO;

  function setLoadingProgress(percent, message) {
    const bar = document.getElementById('loading-bar');
    const status = document.getElementById('loading-status');
    if (bar) {
      bar.style.width = Math.max(0, Math.min(100, percent)) + '%';
    }
    if (status && message) {
      status.textContent = message;
    }
  }

  function finishLoading() {
    const loading = document.getElementById('loading-screen');
    if (loading) {
      loading.classList.remove('is-active');
      window.setTimeout(() => {
        loading.classList.add('is-hidden');
      }, 360);
    }
  }

  function boot() {
    setLoadingProgress(35, 'Loading persistence ledger');
    if (F.Storage) {
      F.Storage.set('lastLaunch', new Date().toISOString());
    }

    setLoadingProgress(65, 'Initializing dome canvas');
    const canvas = document.getElementById('game-canvas');
    if (canvas && F.CanvasEngine) {
      F.engine = new F.CanvasEngine(canvas);
      F.engine.start();
    }

    setLoadingProgress(85, 'Preparing dome scaffold');
    if (F.UI && typeof F.UI.init === 'function') {
      F.UI.init();
    }
    if (F.Game && typeof F.Game.init === 'function') {
      F.Game.init();
    }

    window.setTimeout(() => {
      setLoadingProgress(100, 'Ready');
      window.setTimeout(finishLoading, 180);
    }, 260);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window.Fresco = window.Fresco || {});
