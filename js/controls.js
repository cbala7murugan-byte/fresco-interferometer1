/* =========================================================
   Fresco Interferometer — Desktop & Mobile Controls
   ========================================================= */
(function (F) {
  'use strict';

  const Controls = {
    canvas: null,
    draggingComp: null,
    dragMoved: false,
    handlers: null,
    _boundKeyDown: null,
    _boundPointerDown: null,
    _boundPointerMove: null,
    _boundPointerUp: null,

    init(canvas, handlers) {
      this.canvas = canvas;
      this.handlers = handlers || {};
      this.bindEvents();
    },

    bindEvents() {
      if (!this.canvas) return;

      this._boundPointerDown = (e) => {
        if (!this.handlers.isPlaying || !this.handlers.isPlaying()) return;
        const pt = F.engine.screenToWorld(e.clientX, e.clientY);
        const comp = this.handlers.pickComponent ? this.handlers.pickComponent(pt.x, pt.y) : null;
        if (comp) {
          const wasAlreadySelected = comp.selected;
          this.handlers.selectComponent(comp);
          if (comp.draggable && !F.Mosaic.isLocked(comp)) {
            this.draggingComp = comp;
            this.dragMoved = false;
            try { this.canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
          } else {
            this.draggingComp = null;
            if (wasAlreadySelected && comp.rotatable && this.handlers.rotateSelected) {
              this.handlers.rotateSelected(1);
            }
          }
          e.preventDefault();
        } else if (this.handlers.clearSelection) {
          this.handlers.clearSelection();
        }
      };

      this._boundPointerMove = (e) => {
        if (!this.handlers.isPlaying || !this.handlers.isPlaying()) return;
        const pt = F.engine.screenToWorld(e.clientX, e.clientY);
        if (this.draggingComp) {
          const moved = this.handlers.dragComponent(this.draggingComp, pt.x, pt.y);
          if (moved) this.dragMoved = true;
          e.preventDefault();
          return;
        }
        const hovered = this.handlers.pickComponent ? this.handlers.pickComponent(pt.x, pt.y) : null;
        if (this.handlers.hoverComponent) this.handlers.hoverComponent(hovered);
        this.canvas.style.cursor = hovered
          ? (F.Mosaic.isLocked(hovered) ? 'not-allowed' : (hovered.draggable ? 'grab' : 'pointer'))
          : 'default';
      };

      this._boundPointerUp = (e) => {
        if (this.draggingComp) {
          if (this.dragMoved && this.handlers.onDragComplete) {
            this.handlers.onDragComplete(this.draggingComp);
          }
          try { this.canvas.releasePointerCapture(e.pointerId); } catch (_) { /* ignore */ }
          this.draggingComp = null;
          this.dragMoved = false;
        }
      };

      this._boundKeyDown = (e) => {
        const key = e.key;
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        if (activeTag === 'INPUT' || activeTag === 'SELECT' || activeTag === 'TEXTAREA') return;

        if (this.handlers.isMenuConfirm && this.handlers.isMenuConfirm() && key === 'Enter') {
          if (this.handlers.onEnterConfirm) this.handlers.onEnterConfirm();
          return;
        }

        if (key === 'Escape') {
          if (this.handlers.onEscape) this.handlers.onEscape();
          e.preventDefault();
          return;
        }

        if (key === ' ' || key === 'Spacebar') {
          if (this.handlers.onPauseToggle) {
            const handled = this.handlers.onPauseToggle();
            if (handled) e.preventDefault();
          }
          return;
        }

        if (!this.handlers.isPlaying || !this.handlers.isPlaying()) return;

        if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
          if (this.handlers.rotateSelected) this.handlers.rotateSelected(-1);
          e.preventDefault();
        } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
          if (this.handlers.rotateSelected) this.handlers.rotateSelected(1);
          e.preventDefault();
        } else if (key === 'r' || key === 'R') {
          if (this.handlers.onRestart) this.handlers.onRestart();
          e.preventDefault();
        } else if (key === 'h' || key === 'H') {
          if (this.handlers.onHint) this.handlers.onHint();
          e.preventDefault();
        } else if (key === 'Tab') {
          if (this.handlers.cycleSelection) this.handlers.cycleSelection(e.shiftKey ? -1 : 1);
          e.preventDefault();
        }
      };

      this.canvas.addEventListener('pointerdown', this._boundPointerDown);
      window.addEventListener('pointermove', this._boundPointerMove);
      window.addEventListener('pointerup', this._boundPointerUp);
      window.addEventListener('keydown', this._boundKeyDown);

      // Mobile on-screen buttons
      const bindBtn = (id, fn) => {
        const btn = document.getElementById(id);
        if (btn) btn.addEventListener('click', fn);
      };
      bindBtn('btn-rot-left', () => this.handlers.rotateSelected && this.handlers.rotateSelected(-1));
      bindBtn('btn-rot-right', () => this.handlers.rotateSelected && this.handlers.rotateSelected(1));
      bindBtn('btn-hud-pause', () => this.handlers.onPauseToggle && this.handlers.onPauseToggle());
      bindBtn('btn-hud-restart', () => this.handlers.onRestart && this.handlers.onRestart());
      bindBtn('btn-hud-hint', () => this.handlers.onHint && this.handlers.onHint());
    },

    destroy() {
      if (this.canvas && this._boundPointerDown) {
        this.canvas.removeEventListener('pointerdown', this._boundPointerDown);
      }
      if (this._boundPointerMove) window.removeEventListener('pointermove', this._boundPointerMove);
      if (this._boundPointerUp) window.removeEventListener('pointerup', this._boundPointerUp);
      if (this._boundKeyDown) window.removeEventListener('keydown', this._boundKeyDown);
    }
  };

  F.Controls = Controls;
})(window.Fresco = window.Fresco || {});
