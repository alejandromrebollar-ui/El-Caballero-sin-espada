/**
 * Física y animación 3D del caballero sin espada.
 */

import { CONFIG } from './config.js';
import { soundEngine } from './audio.js';

export function createPlayerState(startX) {
  return {
    x: startX,
    y: 0, // Altura sobre el suelo en unidades lógicas (y = 0 es el suelo)
    w: CONFIG.PLAYER.WIDTH,
    h: CONFIG.PLAYER.HEIGHT,
    vy: 0,
    grounded: true,
    jumpHeld: false,
    jumpHoldTimer: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    runCycle: 0,
    squashX: 1,
    squashY: 1,
    awakeningTimer: 0,
    dead: false,
    deathTimer: 0,
    pose: 'run',
  };
}

export function updatePlayerPhysics(player, dt, worldSpeed, spawnDustBurst) {
  const cfg = CONFIG.PLAYER;

  if (player.grounded) {
    player.coyoteTimer = cfg.COYOTE_TIME;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (player.jumpBufferTimer > 0) {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  // Salto con coyote time y jump buffer
  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    player.vy = cfg.JUMP_VELOCITY;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.jumpHoldTimer = 0;
    player.squashX = 0.84;
    player.squashY = 1.18;
    soundEngine.playJump();
    spawnDustBurst(player.x + player.w * 0.5, 0, 6);
  }

  // Gravedad variable según cuánto mantenga pulsado el jugador
  let gravity = cfg.GRAVITY_BASE;
  if (!player.grounded && player.jumpHeld && player.vy > 0 && player.jumpHoldTimer < cfg.JUMP_HOLD_MAX_TIME) {
    player.jumpHoldTimer += dt;
    gravity = cfg.GRAVITY_BASE * cfg.GRAVITY_HOLD_MULTIPLIER;
  } else if (!player.grounded && player.vy < 0) {
    gravity = cfg.GRAVITY_BASE * cfg.GRAVITY_FALL_MULTIPLIER;
  }

  player.vy -= gravity * dt;
  player.y += player.vy * dt;

  // Aterrizaje
  if (player.y <= 0) {
    if (!player.grounded && player.vy < -180) {
      player.squashX = 1.2;
      player.squashY = 0.82;
      soundEngine.playLand();
      spawnDustBurst(player.x + player.w * 0.5, 0, 5);
    }
    player.y = 0;
    player.vy = 0;
    player.grounded = true;
    player.pose = 'run';
  } else {
    player.pose = player.vy > 0 ? 'jump' : 'fall';
  }

  const recover = Math.min(1, dt * cfg.SQUASH_RECOVERY_RATE);
  player.squashX += (1 - player.squashX) * recover;
  player.squashY += (1 - player.squashY) * recover;

  if (player.grounded) {
    player.runCycle += dt * (worldSpeed / cfg.RUN_CYCLE_DIVISOR);
  }
}

/**
 * Sincroniza el grupo 3D del caballero con su estado lógico y pose actual.
 */
export function syncPlayerMesh(mesh, player, time) {
  const s = CONFIG.SIMULATION.UNIT_SCALE;
  const centerX = (player.x + player.w * 0.5) * s;
  const posY = Math.max(0, player.y) * s;

  mesh.position.set(centerX, posY, 0);
  mesh.scale.set(player.squashX, player.squashY, 1);

  const { body, head, legL, legR, armL, armR, capePivot, heldSword } = mesh.userData;
  if (!body) return;

  // Valores base
  body.position.set(0, 0, 0);
  body.rotation.set(0, 0, 0);
  head.rotation.set(0, 0, 0);
  legL.rotation.set(0, 0, 0);
  legR.rotation.set(0, 0, 0);
  armL.rotation.set(0, 0, 0);
  armR.rotation.set(0, 0, 0);
  capePivot.rotation.set(0, 0, 0);
  heldSword.visible = false;

  if (player.pose === 'sleep') {
    // Apoyado descansando junto al tronco del árbol ancestral
    body.position.set(0, -0.06, 0);
    body.rotation.z = 0.24;
    head.rotation.z = -0.34;
    legL.rotation.z = 1.1;
    legR.rotation.z = 1.0;
    armL.rotation.z = 0.35;
    armR.rotation.z = 0.2;
    const breath = Math.sin(time * 1.9) * 0.02;
    body.position.y += breath;
    capePivot.rotation.z = -0.15;
    return;
  }

  if (player.pose === 'kneel') {
    body.position.y = -0.14;
    body.rotation.z = -0.14;
    head.rotation.z = -0.12 + Math.sin(time * 1.8) * 0.03;
    legL.rotation.z = 0.95;
    legR.rotation.z = -0.4;
    armL.rotation.z = 0.45;
    armR.rotation.z = 0.55;
    capePivot.rotation.z = -0.12 + Math.sin(time * 3) * 0.05;
    return;
  }

  if (player.pose === 'pull_sword') {
    body.position.y = -0.05;
    body.rotation.z = -0.18;
    armL.rotation.z = 1.15;
    armR.rotation.z = 1.25;
    capePivot.rotation.z = -0.35;
    return;
  }

  if (player.pose === 'raise_sword') {
    body.rotation.z = 0.05;
    head.rotation.z = 0.14;
    armR.rotation.z = 2.65;
    armL.rotation.z = -0.35;
    heldSword.visible = true;
    capePivot.rotation.z = -0.42 + Math.sin(time * 6) * 0.12;
    return;
  }

  if (player.pose === 'jump') {
    body.rotation.z = -0.14;
    legL.rotation.z = 0.55;
    legR.rotation.z = -0.45;
    armL.rotation.z = -0.65;
    armR.rotation.z = 0.85;
    capePivot.rotation.z = -0.48;
    return;
  }

  if (player.pose === 'fall') {
    body.rotation.z = 0.12;
    legL.rotation.z = -0.35;
    legR.rotation.z = 0.48;
    armL.rotation.z = 0.95;
    armR.rotation.z = 0.7;
    capePivot.rotation.z = -0.82;
    return;
  }

  // run / walk_cutscene
  const phase = player.runCycle;
  const stride = Math.sin(phase);
  const bob = Math.abs(Math.cos(phase)) * 0.06;
  body.position.y = bob;
  body.rotation.z = -0.16;
  legL.rotation.z = stride * 0.82;
  legR.rotation.z = -stride * 0.82;
  armL.rotation.z = -stride * 0.72;
  armR.rotation.z = stride * 0.72;
  capePivot.rotation.z = -0.45 - Math.sin(phase * 1.5) * 0.18;
}
