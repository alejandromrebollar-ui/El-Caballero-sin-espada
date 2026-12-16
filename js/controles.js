/**
 * Gestión de controles de teclado, ratón y pantalla táctil.
 * Evita repeticiones automáticas de tecla y limpia entradas al perder el foco.
 */

export class InputController {
  constructor(stageEl, game, ui) {
    this.stageEl = stageEl;
    this.game = game;
    this.ui = ui;

    this.onKeyDown = this.handleKeyDown.bind(this);
    this.onKeyUp = this.handleKeyUp.bind(this);
    this.onPointerDown = this.handlePointerDown.bind(this);
    this.onPointerUp = this.handlePointerUp.bind(this);
    this.onBlur = () => this.game.clearHeldInputs();
    this.onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        this.game.clearHeldInputs();
      }
    };
    this.onContextMenu = (e) => e.preventDefault();

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.stageEl.addEventListener('pointerdown', this.onPointerDown);
    this.stageEl.addEventListener('pointerup', this.onPointerUp);
    this.stageEl.addEventListener('pointercancel', this.onPointerUp);
    this.stageEl.addEventListener('pointerleave', this.onPointerUp);
    this.stageEl.addEventListener('contextmenu', this.onContextMenu);
  }

  handleKeyDown(e) {
    const scr = this.game.getScreen();
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      if (e.repeat) return;
      if (scr === 'PLAYING') {
        this.game.handleJumpPress();
      } else if (scr === 'INTRO') {
        this.game.advanceIntro();
      } else if (scr === 'TITLE' && !this.ui.isInstructionsOpen()) {
        this.game.startGame(1, true);
      } else if (scr === 'GAME_OVER' && this.game.canRetryFromGameOver()) {
        this.game.retryCurrentLevel();
      }
    } else if (e.code === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      if (scr === 'INTRO') {
        this.game.advanceIntro();
      } else if (scr === 'TITLE' && !this.ui.isInstructionsOpen()) {
        this.game.startGame(1, true);
      } else if (scr === 'GAME_OVER' && this.game.canRetryFromGameOver()) {
        this.game.retryCurrentLevel();
      }
    } else if (e.code === 'Escape') {
      if (this.ui.isInstructionsOpen()) {
        this.ui.closeInstructions();
        return;
      }
      if (scr === 'INTRO') {
        this.game.skipIntro();
      } else if (scr === 'PLAYING' || scr === 'PAUSED') {
        this.game.togglePause();
      }
    }
  }

  handleKeyUp(e) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      this.game.handleJumpRelease();
    }
  }

  handlePointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const scr = this.game.getScreen();
    if (scr === 'PLAYING') {
      e.preventDefault();
      this.game.handleJumpPress();
    } else if (scr === 'INTRO') {
      e.preventDefault();
      this.game.advanceIntro();
    }
  }

  handlePointerUp() {
    if (this.game.getScreen() === 'PLAYING') {
      this.game.handleJumpRelease();
    }
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.stageEl.removeEventListener('pointerdown', this.onPointerDown);
    this.stageEl.removeEventListener('pointerup', this.onPointerUp);
    this.stageEl.removeEventListener('pointercancel', this.onPointerUp);
    this.stageEl.removeEventListener('pointerleave', this.onPointerUp);
    this.stageEl.removeEventListener('contextmenu', this.onContextMenu);
  }
}
