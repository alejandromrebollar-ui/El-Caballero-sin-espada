/**
 * Punto de entrada principal de El Caballero sin Espada.
 * Inicializa la escena 3D, la interfaz, el motor de juego y los controles.
 */

import { GameScene } from './escena.js';
import { UIController } from './interfaz.js';
import { RunnerGame } from './juego.js';
import { InputController } from './controles.js';

function boot() {
  const stageEl = document.getElementById('game-stage');
  if (!stageEl) return;

  const gameScene = new GameScene(stageEl);
  const ui = new UIController();
  const game = new RunnerGame(gameScene, ui);
  ui.bindActions(game);
  const controls = new InputController(stageEl, game, ui);

  const onResize = () => game.resize();
  window.addEventListener('resize', onResize);

  window.addEventListener('beforeunload', () => {
    window.removeEventListener('resize', onResize);
    controls.destroy();
    game.destroy();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
