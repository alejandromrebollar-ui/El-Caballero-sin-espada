/**
 * Motor principal de El Caballero sin Espada.
 * Mantiene el paso fijo de física, estados de pantalla, cinemática inicial,
 * transiciones entre niveles, escena final y estadísticas locales.
 */

import { CONFIG } from './config.js';
import { soundEngine } from './audio.js';
import { EntityManager } from './entidades.js';
import { createPlayerState, updatePlayerPhysics } from './jugador.js';

export class RunnerGame {
  constructor(gameScene, ui) {
    this.gameScene = gameScene;
    this.ui = ui;
    this.entities = new EntityManager();

    this.rafId = null;
    this.softTimerId = null;
    this.lastTimestamp = 0;
    this.accumulator = 0;
    this.hudEmitAccumulator = 0;
    this.staticDrawDone = false;

    this.screen = 'TITLE';
    this.startLevel = 1;
    this.time = 0;
    this.scrollX = 0;
    this.level = 1;
    this.levelTime = 0;
    this.totalTime = 0;
    this.worldSpeed = CONFIG.LEVELS.SPEED_BASE[1];

    this.darknessStrength = 1;
    this.blueFlameTimer = 0;
    this.blueFlamesCollected = 0;
    this.keysCollected = 0;
    this.availableKeys = 0;
    this.hasLegendaryKey = false;
    this.enemiesDodged = 0;
    this.levelEnemiesDodged = 0;

    this.bannerText = null;
    this.bannerSubtext = null;
    this.bannerTimer = 0;
    this.divineBeamAlpha = 0;

    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.hitFlash = 0;
    this.hitstopTimer = 0;

    this.cutsceneStage = 'none';
    this.cutsceneTimer = 0;
    this.cutsceneHeadline = null;
    this.swordLightRadius = 0;
    this.pedestalX = 900;
    this.throneDistance = 0;
    this.thronePedestalSpawned = false;

    this.transitionStage = 'none';
    this.transitionTimer = 0;
    this.transitionTargetLevel = null;
    this.transitionStartPlayerX = 180;
    this.transitionTitle = null;
    this.transitionSubtitle = null;

    this.introTimer = 0;
    this.introBeat = 0;
    this.introLine = null;

    this.bestTime = 0;
    this.victories = 0;
    this.gameOverAt = 0;

    this.loadStats();
    this.resetWorld(1);
    this.startLoop();
    this.emitHud();
  }

  get worldW() {
    return this.gameScene.worldW;
  }

  loadStats() {
    try {
      this.bestTime = Number(localStorage.getItem(CONFIG.STORAGE.BEST_TIME_KEY) || '0') || 0;
      this.victories = Number(localStorage.getItem(CONFIG.STORAGE.VICTORIES_KEY) || '0') || 0;
    } catch {
      this.bestTime = 0;
      this.victories = 0;
    }
  }

  saveStats() {
    if (this.totalTime > this.bestTime) {
      this.bestTime = this.totalTime;
    }
    try {
      localStorage.setItem(CONFIG.STORAGE.BEST_TIME_KEY, String(Math.floor(this.bestTime)));
      localStorage.setItem(CONFIG.STORAGE.VICTORIES_KEY, String(this.victories));
      localStorage.setItem(CONFIG.STORAGE.INTRO_SEEN_KEY, '1');
    } catch {
      // ignorar errores de almacenamiento
    }
  }

  getPlayerBaseX(level) {
    if (level === 4) {
      return Math.min(
        CONFIG.SIMULATION.THRONE_PLAYER_MAX_X,
        Math.round(this.worldW * CONFIG.SIMULATION.THRONE_PLAYER_FRACTION)
      );
    }
    return Math.min(
      CONFIG.SIMULATION.PLAYER_X_DESKTOP,
      Math.round(this.worldW * CONFIG.SIMULATION.PLAYER_SCREEN_FRACTION)
    );
  }

  resetWorld(startLevel = 1) {
    this.level = startLevel;
    this.levelTime = 0;
    this.totalTime = 0;
    this.worldSpeed = CONFIG.LEVELS.SPEED_BASE[startLevel];
    this.scrollX = 0;
    this.throneDistance = 0;
    this.thronePedestalSpawned = false;

    this.darknessStrength = startLevel === 1 ? 1 : 0;
    this.blueFlameTimer = 0;
    this.blueFlamesCollected = 0;
    this.keysCollected = 0;
    this.availableKeys = 0;
    this.hasLegendaryKey = false;
    this.enemiesDodged = 0;
    this.levelEnemiesDodged = 0;

    this.bannerText = CONFIG.LEVELS.TITLES[startLevel];
    this.bannerSubtext = CONFIG.LEVELS.SUBTITLES[startLevel];
    this.bannerTimer = 1.5;
    this.divineBeamAlpha = startLevel === 1 ? 0.65 : 0;

    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.hitFlash = 0;
    this.hitstopTimer = 0;

    this.cutsceneStage = 'none';
    this.cutsceneTimer = 0;
    this.cutsceneHeadline = null;
    this.swordLightRadius = 0;
    this.pedestalX = this.worldW + 400;

    this.transitionStage = 'none';
    this.transitionTimer = 0;
    this.transitionTargetLevel = null;
    this.transitionTitle = null;
    this.transitionSubtitle = null;
    this.ui.updateTransition('none', 0, '', '');

    this.introTimer = 0;
    this.introBeat = 0;
    this.introLine = null;

    this.entities.clearAll();
    this.player = createPlayerState(this.getPlayerBaseX(startLevel));
    this.player.pose = startLevel === 1 ? 'kneel' : 'run';

    if (startLevel === 4) {
      this.entities.spawnThronePursuers(this.player.x);
    }
  }

  startGame(startLevel = 1, playIntro = true) {
    this.startLevel = startLevel;
    const shouldShowIntro = startLevel === 1 && playIntro;
    if (shouldShowIntro) {
      this.resetWorld(1);
      this.screen = 'INTRO';
      this.player.x = Math.round(this.worldW * 0.5 - this.player.w * 0.5);
      this.player.y = 0;
      this.player.pose = 'sleep';
      this.divineBeamAlpha = 0.22;
      this.bannerText = null;
      this.bannerSubtext = null;
      this.bannerTimer = 0;
      this.resetLoopClock();
      soundEngine.stopMusic();
      this.renderFrame();
      this.emitHud();
      return;
    }

    this.resetWorld(startLevel);
    if (startLevel === 1) {
      this.player.awakeningTimer = 0;
      this.player.pose = 'run';
      this.divineBeamAlpha = 0.45;
    }
    this.screen = 'PLAYING';
    this.resetLoopClock();
    soundEngine.startMusic(startLevel);
    this.emitHud();
  }

  retryCurrentLevel() {
    this.startGame(this.startLevel, false);
  }

  canRetryFromGameOver() {
    return performance.now() - this.gameOverAt > CONFIG.SIMULATION.GAME_OVER_RETRY_LOCK_MS;
  }

  advanceIntro() {
    if (this.screen !== 'INTRO') return;
    if (this.introTimer < CONFIG.INTRO.ADVANCE_DEBOUNCE) return;
    soundEngine.init();
    if (this.introBeat < CONFIG.INTRO.LINES.length) {
      this.introBeat += 1;
      this.introTimer = 0;
      this.introLine = CONFIG.INTRO.LINES[this.introBeat - 1];
      this.player.pose = this.introBeat === 1 ? 'sleep' : 'kneel';
      this.divineBeamAlpha = 0.96;
      soundEngine.playGoddessVoice(this.introBeat - 1);
      this.emitHud();
    } else {
      this.finishIntro();
    }
  }

  skipIntro() {
    if (this.screen !== 'INTRO') return;
    soundEngine.init();
    this.finishIntro();
  }

  finishIntro() {
    this.screen = 'PLAYING';
    this.introLine = null;
    this.player.x = this.getPlayerBaseX(1);
    this.player.y = 0;
    this.player.pose = 'run';
    this.player.awakeningTimer = 0;
    this.divineBeamAlpha = 0.72;
    this.bannerText = CONFIG.LEVELS.TITLES[1];
    this.bannerSubtext = CONFIG.LEVELS.SUBTITLES[1];
    this.bannerTimer = 1.5;
    this.resetLoopClock();
    soundEngine.startMusic(1);
    this.emitHud();
  }

  returnToTitle() {
    this.screen = 'TITLE';
    this.resetLoopClock();
    soundEngine.stopMusic();
    this.resetWorld(1);
    this.emitHud();
  }

  togglePause() {
    if (this.screen === 'PLAYING') {
      this.screen = 'PAUSED';
      this.player.jumpHeld = false;
      soundEngine.stopMusic();
      this.emitHud();
    } else if (this.screen === 'PAUSED') {
      this.screen = 'PLAYING';
      this.resetLoopClock();
      soundEngine.startMusic(this.level);
      this.emitHud();
    }
  }

  handleJumpPress() {
    if (this.screen !== 'PLAYING' || this.player.dead) return;
    soundEngine.init();
    if (this.player.awakeningTimer > 0) {
      this.player.awakeningTimer = 0;
      this.player.pose = 'run';
    }
    this.player.jumpHeld = true;
    this.player.jumpBufferTimer = CONFIG.PLAYER.JUMP_BUFFER_TIME;
  }

  handleJumpRelease() {
    if (!this.player) return;
    this.player.jumpHeld = false;
    if (this.player.vy > CONFIG.PLAYER.JUMP_CUT_THRESHOLD) {
      this.player.vy *= CONFIG.PLAYER.JUMP_CUT_MULTIPLIER;
    }
  }

  clearHeldInputs() {
    if (this.player) {
      this.player.jumpHeld = false;
    }
    this.resetLoopClock();
  }

  getScreen() {
    return this.screen;
  }

  resize() {
    this.gameScene.resize();
    if (this.player && this.screen === 'INTRO') {
      this.player.x = Math.round(this.worldW * 0.5 - this.player.w * 0.5);
    }
    this.staticDrawDone = false;
  }

  resetLoopClock() {
    this.lastTimestamp = 0;
    this.accumulator = 0;
  }

  startLoop() {
    this.resetLoopClock();
    const fixedDt = CONFIG.SIMULATION.FIXED_DT;
    const maxFrameDt = CONFIG.SIMULATION.MAX_FRAME_DT;
    const maxSteps = CONFIG.SIMULATION.MAX_STEPS_PER_FRAME;

    const scheduleNext = (tickFn) => {
      if (this.gameScene.isSoftwareGl) {
        this.softTimerId = window.setTimeout(() => {
          this.rafId = requestAnimationFrame(tickFn);
        }, 16);
      } else {
        this.rafId = requestAnimationFrame(tickFn);
      }
    };

    const tick = (now) => {
      if (this.lastTimestamp === 0) {
        this.lastTimestamp = now;
      }
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;

      if (rawDt > 0 && rawDt < 1.5) {
        this.accumulator += Math.min(rawDt, maxFrameDt);
        let steps = 0;
        while (this.accumulator >= fixedDt && steps < maxSteps) {
          this.update(fixedDt);
          this.accumulator -= fixedDt;
          steps++;
        }
        if (steps >= maxSteps) {
          this.accumulator = 0;
        }
      } else if (rawDt >= 1.5) {
        this.accumulator = 0;
      }

      if (this.screen !== 'PAUSED' && this.screen !== 'VICTORY') {
        this.staticDrawDone = false;
        this.renderFrame();
      } else if (!this.staticDrawDone) {
        this.staticDrawDone = true;
        this.renderFrame();
      }

      scheduleNext(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.softTimerId !== null) clearTimeout(this.softTimerId);
    soundEngine.stopMusic();
  }

  update(dt) {
    this.time += dt;

    if (this.screen === 'TITLE') {
      this.scrollX += 90 * dt;
      this.player.pose = 'run';
      this.player.runCycle += dt * 7;
      return;
    }

    if (this.screen === 'PAUSED' || this.screen === 'VICTORY') return;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateShakeAndFlash(dt);
      return;
    }

    this.updateShakeAndFlash(dt);
    this.entities.updateParticles(dt);

    if (this.screen === 'GAME_OVER') {
      this.player.deathTimer += dt;
      return;
    }

    if (this.screen === 'INTRO') {
      this.updateIntro(dt);
      return;
    }

    if (this.screen === 'CUTSCENE') {
      this.updateCutscene(dt);
      return;
    }

    if (this.transitionStage !== 'none') {
      this.updateTransition(dt);
      return;
    }

    if (this.divineBeamAlpha > 0) {
      this.divineBeamAlpha = Math.max(0, this.divineBeamAlpha - dt * 1.6);
    }

    this.levelTime += dt;
    this.totalTime += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.bannerSubtext = null;
      }
    }

    if (this.blueFlameTimer > 0) {
      this.blueFlameTimer = Math.max(0, this.blueFlameTimer - dt);
    }

    // Nivel 1: la oscuridad se disipa suavemente antes de pasar a la capital
    const perLevel = CONFIG.LEVELS.ENEMIES_PER_LEVEL;
    if (this.level === 1) {
      if (this.levelEnemiesDodged >= perLevel - 2) {
        this.darknessStrength = Math.max(0, this.darknessStrength - dt * 0.45);
      } else {
        this.darknessStrength = 1;
      }
    } else {
      this.darknessStrength = 0;
    }

    const lvlProgress = Math.min(1, this.levelEnemiesDodged / perLevel);
    if (this.level < 4) {
      this.worldSpeed =
        CONFIG.LEVELS.SPEED_BASE[this.level] + lvlProgress * CONFIG.LEVELS.SPEED_RAMP[this.level];
    } else {
      this.worldSpeed = CONFIG.LEVELS.SPEED_BASE[4];
      const targetX = this.getPlayerBaseX(4);
      if (this.player.x < targetX) {
        this.player.x = Math.min(targetX, this.player.x + CONFIG.PLAYER.THRONE_APPROACH_SPEED * dt);
      }
      this.throneDistance += this.worldSpeed * dt;
      if (
        !this.thronePedestalSpawned &&
        this.throneDistance >= CONFIG.LEVELS.THRONE_RUN_DISTANCE - this.worldW * 0.72
      ) {
        this.thronePedestalSpawned = true;
        this.pedestalX = this.worldW + 140;
      }
      if (this.thronePedestalSpawned) {
        this.pedestalX -= this.worldSpeed * dt;
      }
    }

    this.scrollX += this.worldSpeed * dt;

    // Transiciones entre niveles:
    // L1→L2 y L2→L3 usan cortina negra de izquierda a derecha.
    // L3→L4 es continua (SIN pantalla negra de título, como parte del Nivel 3).
    if (this.level === 1 && this.levelEnemiesDodged >= perLevel) {
      this.startLevelTransition(2);
      return;
    }
    if (this.level === 2 && this.levelEnemiesDodged >= perLevel) {
      this.startLevelTransition(3);
      return;
    }
    if (
      this.level === 3 &&
      this.levelEnemiesDodged >= perLevel &&
      this.entities.legendaryKeySpawned &&
      !this.entities.doors.some((d) => d.x >= this.player.x - 24)
    ) {
      this.enterLevel4();
      return;
    }
    if (
      this.level === 4 &&
      this.thronePedestalSpawned &&
      this.pedestalX <= this.player.x + CONFIG.CUTSCENE.PEDESTAL_TRIGGER_DISTANCE
    ) {
      this.startFinalCutscene();
      return;
    }

    updatePlayerPhysics(this.player, dt, this.worldSpeed, (x, y, c) =>
      this.entities.spawnDustBurst(x, y, c)
    );

    this.entities.updateSpawning(dt, {
      level: this.level,
      worldW: this.worldW,
      worldSpeed: this.worldSpeed,
      levelEnemiesDodged: this.levelEnemiesDodged,
      throneDistance: this.throneDistance,
      thronePedestalSpawned: this.thronePedestalSpawned,
    });

    this.entities.updateObstacles(dt, this.worldSpeed);

    this.entities.updateCollectibles(dt, this.worldSpeed, this.player, (c) => {
      if (c.kind === 'blue_flame') {
        this.blueFlameTimer = CONFIG.LEVELS.BLUE_FLAME_DURATION;
        this.blueFlamesCollected += 1;
        soundEngine.playBlueFlame();
        this.entities.spawnBurst(c.x, c.y, 0x9bd2ff, 16, 130);
      } else if (c.kind === 'castle_key') {
        this.keysCollected += 1;
        this.availableKeys += 1;
        soundEngine.playKeyPickup(false);
        this.entities.spawnBurst(c.x, c.y, 0xc2c5cc, 14, 120);
      } else if (c.kind === 'legendary_key') {
        this.hasLegendaryKey = true;
        soundEngine.playKeyPickup(true);
        this.entities.spawnBurst(c.x, c.y, 0xe8c474, 20, 150);
      }
    });

    this.entities.updateDoors(
      dt,
      this.worldSpeed,
      this.player,
      this.level,
      { availableKeys: this.availableKeys, hasLegendaryKey: this.hasLegendaryKey },
      () => {
        this.availableKeys -= 1;
      }
    );

    this.entities.updateEnemies(dt, this.worldSpeed, this.worldW, this.player, () => {
      this.enemiesDodged += 1;
      this.levelEnemiesDodged += 1;
    });

    this.entities.updatePursuers(dt, this.time, this.player, 0);
    this.entities.updateProjectiles(dt, this.worldSpeed, this.player);

    if (this.entities.checkCollisions(this.player, this.level)) {
      this.triggerDeath();
      return;
    }

    // Cenizas flotantes en el Nivel 2
    if (this.level === 2 && Math.random() < 0.3) {
      this.entities.spawnAmbientMote(
        Math.random() * this.worldW,
        Math.random() * 180 + 30,
        Math.random() > 0.45 ? 0x222020 : 0x625a52,
        24 + Math.random() * 35,
        1.5
      );
    }

    this.emitHudThrottled(dt);
  }

  updateIntro(dt) {
    this.introTimer += dt;
    if (this.introBeat === 0) {
      this.player.pose = 'sleep';
      this.introLine = null;
      if (this.introTimer >= CONFIG.INTRO.BEAM_START_DELAY) {
        const t = (this.introTimer - CONFIG.INTRO.BEAM_START_DELAY) / CONFIG.INTRO.BEAM_RISE_DURATION;
        this.divineBeamAlpha = Math.min(0.98, 0.22 + t * 0.76);
      } else {
        this.divineBeamAlpha = 0.22;
      }
      // Muestra solo el primer mensaje cuando la luz ya ilumina al caballero;
      // a partir de ahí el jugador decide cuándo pasar cada diálogo.
      if (this.introTimer >= CONFIG.INTRO.FIRST_LINE_DELAY) {
        this.introBeat = 1;
        this.introTimer = 0;
        this.introLine = CONFIG.INTRO.LINES[0];
        this.divineBeamAlpha = 0.98;
        soundEngine.playGoddessVoice(0);
        this.emitHud();
      }
    } else if (this.introBeat === 1) {
      this.player.pose = 'sleep';
      this.divineBeamAlpha = 0.94 + Math.sin(this.time * 2.1) * 0.04;
    } else {
      this.player.pose = 'kneel';
      this.divineBeamAlpha = 0.94 + Math.sin(this.time * 2.1) * 0.04;
    }

    if (Math.random() < 0.22 && this.divineBeamAlpha > 0.2) {
      this.entities.spawnAmbientMote(
        this.player.x + this.player.w * 0.5 + (Math.random() - 0.5) * 110,
        210 + Math.random() * 110,
        0xfff9e8,
        -26 - Math.random() * 20,
        1.4
      );
    }
  }

  startLevelTransition(targetLevel) {
    this.transitionStage = 'cover';
    this.transitionTimer = 0;
    this.transitionTargetLevel = targetLevel;
    this.transitionStartPlayerX = this.player.x;
    this.transitionTitle = CONFIG.LEVELS.TITLES[targetLevel];
    this.transitionSubtitle = CONFIG.LEVELS.SUBTITLES[targetLevel];
    this.bannerText = null;
    this.bannerSubtext = null;
    this.bannerTimer = 0;
    this.player.jumpHeld = false;
    this.emitHud();
  }

  getTransitionDuration() {
    if (this.transitionStage === 'cover') return CONFIG.TRANSITION.COVER_DURATION;
    if (this.transitionStage === 'hold') return CONFIG.TRANSITION.HOLD_DURATION;
    if (this.transitionStage === 'reveal') return CONFIG.TRANSITION.REVEAL_DURATION;
    return 1;
  }

  updateTransition(dt) {
    this.transitionTimer += dt;
    const dur = this.getTransitionDuration();
    const progress = Math.min(1, this.transitionTimer / dur);
    const p = this.player;

    if (this.transitionStage === 'cover') {
      const easeOut = 1 - Math.pow(1 - progress, 1.55);
      this.scrollX += this.worldSpeed * CONFIG.TRANSITION.SCROLL_MULTIPLIER * dt;
      p.x = this.transitionStartPlayerX + (this.worldW + 60 - this.transitionStartPlayerX) * easeOut;
      if (p.y > 0) {
        p.vy -= CONFIG.PLAYER.GRAVITY_BASE * dt;
        p.y = Math.max(0, p.y + p.vy * dt);
        if (p.y <= 0) {
          p.vy = 0;
          p.grounded = true;
        }
      }
      p.pose = 'run';
      p.runCycle += dt * 13;

      this.ui.updateTransition('cover', progress, this.transitionTitle, this.transitionSubtitle);

      if (this.transitionTimer >= dur) {
        this.applyLevelChange(this.transitionTargetLevel ?? 2);
        this.transitionStage = 'hold';
        this.transitionTimer = 0;
        p.x = -70;
        p.y = 0;
        p.vy = 0;
        p.grounded = true;
        p.pose = 'run';
        this.ui.updateTransition('hold', 0, this.transitionTitle, this.transitionSubtitle);
        this.emitHud();
      }
    } else if (this.transitionStage === 'hold') {
      this.ui.updateTransition('hold', progress, this.transitionTitle, this.transitionSubtitle);
      if (this.transitionTimer >= dur) {
        this.transitionStage = 'reveal';
        this.transitionTimer = 0;
      }
    } else if (this.transitionStage === 'reveal') {
      const easeOut = 1 - Math.pow(1 - progress, 2.2);
      const targetX = this.getPlayerBaseX(this.level);
      this.scrollX += this.worldSpeed * CONFIG.TRANSITION.SCROLL_MULTIPLIER * dt;
      p.x = -70 + (targetX + 70) * easeOut;
      p.pose = 'run';
      p.runCycle += dt * 12;

      this.ui.updateTransition('reveal', progress, this.transitionTitle, this.transitionSubtitle);

      if (this.transitionTimer >= dur) {
        p.x = targetX;
        this.transitionStage = 'none';
        this.transitionTimer = 0;
        this.transitionTargetLevel = null;
        this.transitionTitle = null;
        this.transitionSubtitle = null;
        this.entities.spawnCooldown = 0.85;
        this.ui.updateTransition('none', 0, '', '');
        this.emitHud();
      }
    }
  }

  applyLevelChange(targetLevel) {
    this.entities.clearArenaHazards();
    this.bannerText = null;
    this.bannerSubtext = null;
    this.bannerTimer = 0;

    if (targetLevel === 2) {
      this.level = 2;
      this.levelTime = 0;
      this.levelEnemiesDodged = 0;
      this.entities.levelEnemiesSpawned = 0;
      this.blueFlameTimer = 0;
      this.darknessStrength = 0;
      this.entities.transitionGateSpawned = false;
      soundEngine.setLevel(2);
    } else if (targetLevel === 3) {
      this.level = 3;
      this.levelTime = 0;
      this.levelEnemiesDodged = 0;
      this.entities.levelEnemiesSpawned = 0;
      this.entities.nextKeyIndex = 0;
      this.availableKeys = 0;
      this.entities.legendaryKeySpawned = false;
      soundEngine.setLevel(3);
      soundEngine.playDoorOpen();
    } else if (targetLevel === 4) {
      this.enterLevel4();
    }
  }

  enterLevel4() {
    this.level = 4;
    this.levelTime = 0;
    this.levelEnemiesDodged = 0;
    this.entities.levelEnemiesSpawned = 0;
    this.throneDistance = 0;
    this.thronePedestalSpawned = false;
    this.pedestalX = this.worldW + 400;
    this.entities.spawnCooldown = 0.9;
    this.bannerText = null;
    this.bannerSubtext = null;
    this.bannerTimer = 0;
    this.entities.spawnThronePursuers(this.player.x);
    soundEngine.setLevel(4);
    this.emitHud();
  }

  startFinalCutscene() {
    this.screen = 'CUTSCENE';
    this.cutsceneStage = 'approach';
    this.cutsceneTimer = 0;
    this.cutsceneHeadline = null;
    this.entities.clearArenaHazards();
    this.player.jumpHeld = false;
    this.player.y = 0;
    this.player.vy = 0;
    this.player.grounded = true;
    this.player.pose = 'walk_cutscene';

    if (this.level === 4 && this.thronePedestalSpawned) {
      this.pedestalX = Math.max(this.player.x + 150, this.pedestalX);
    } else {
      this.pedestalX = Math.max(this.player.x + 260, this.worldW * 0.56);
    }

    if (this.entities.pursuers.length === 0) {
      this.entities.spawnThronePursuers(this.player.x);
    }
    this.emitHud();
  }

  updateCutscene(dt) {
    this.cutsceneTimer += dt;
    if (this.cutsceneStage === 'approach') {
      this.player.runCycle += dt * 7.5;
      this.entities.updatePursuers(dt, this.time, this.player, 0.45);
      const targetX = this.pedestalX - 46;
      if (this.player.x < targetX) {
        this.player.x = Math.min(targetX, this.player.x + CONFIG.CUTSCENE.APPROACH_SPEED * dt);
      } else {
        this.cutsceneStage = 'extract';
        this.cutsceneTimer = 0;
        this.player.pose = 'pull_sword';
        soundEngine.stopMusic();
        soundEngine.playSwordExtract();
      }
    } else if (this.cutsceneStage === 'extract') {
      this.entities.updatePursuers(dt, this.time, this.player, 0.85);
      if (this.cutsceneTimer >= CONFIG.CUTSCENE.EXTRACT_DURATION) {
        this.cutsceneStage = 'purge';
        this.cutsceneTimer = 0;
        this.player.pose = 'raise_sword';
        this.shakeTimer = 0.45;
        this.shakeIntensity = 8;
        this.swordLightRadius = 20;
        soundEngine.startVictoryMusic();
        for (const p of this.entities.pursuers) {
          p.vaporizing = true;
          p.vaporizeTimer = 0;
          this.entities.spawnBurst(p.x + p.w * 0.5, p.y + p.h * 0.5, 0xffffff, 12, 160);
        }
        this.entities.spawnBurst(this.pedestalX, 75, 0xfff8dc, 34, 210);
      }
    } else if (this.cutsceneStage === 'purge') {
      this.swordLightRadius += 1200 * dt;
      this.entities.updatePursuers(dt, this.time, this.player, 1);
      if (this.cutsceneTimer >= CONFIG.CUTSCENE.PURGE_DURATION) {
        this.entities.enemies = [];
        this.entities.pursuers = [];
        this.cutsceneStage = 'raise';
        this.cutsceneTimer = 0;
        this.cutsceneHeadline = CONFIG.CUTSCENE.HEADLINE;
        this.emitHud();
      }
    } else if (this.cutsceneStage === 'raise') {
      this.swordLightRadius = Math.max(0, this.swordLightRadius - 550 * dt);
      if (this.cutsceneTimer >= CONFIG.CUTSCENE.RAISE_DURATION) {
        this.victories += 1;
        this.saveStats();
        this.screen = 'VICTORY';
        this.emitHud();
      }
    }
  }

  triggerDeath() {
    this.player.dead = true;
    this.screen = 'GAME_OVER';
    this.gameOverAt = performance.now();
    this.hitFlash = 1;
    this.hitstopTimer = 0.055;
    this.shakeTimer = 0.32;
    this.shakeIntensity = 12;
    this.player.jumpHeld = false;
    soundEngine.stopMusic();
    soundEngine.playDeath();
    this.saveStats();
    this.entities.spawnBurst(this.player.x + this.player.w * 0.5, this.player.y + 32, 0x16161a, 24, 180);
    this.emitHud();
  }

  updateShakeAndFlash(dt) {
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 3.5);
    this.ui.updateHitFlash(this.hitFlash);
  }

  renderFrame() {
    const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeIntensity : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeIntensity : 0;

    this.gameScene.render({
      screen: this.screen,
      level: this.level,
      scrollX: this.scrollX,
      time: this.time,
      darknessStrength: this.darknessStrength,
      blueFlameTimer: this.blueFlameTimer,
      divineBeamAlpha: this.divineBeamAlpha,
      player: this.player,
      entities: this.entities,
      shakeX,
      shakeY,
      pedestalX: this.pedestalX,
      thronePedestalSpawned: this.thronePedestalSpawned,
      swordLightRadius: this.swordLightRadius,
      cutsceneStage: this.cutsceneStage,
    });
  }

  emitHudThrottled(dt) {
    this.hudEmitAccumulator += dt;
    if (this.hudEmitAccumulator >= CONFIG.SIMULATION.HUD_EMIT_INTERVAL) {
      this.hudEmitAccumulator = 0;
      this.emitHud();
    }
  }

  emitHud() {
    const perLevel = CONFIG.LEVELS.ENEMIES_PER_LEVEL;
    const levelProg =
      this.level === 4
        ? Math.min(1, this.throneDistance / CONFIG.LEVELS.THRONE_RUN_DISTANCE)
        : Math.min(1, this.levelEnemiesDodged / perLevel);
    const totalProg = Math.min(1, (this.level - 1 + levelProg) / 4);

    this.ui.update({
      screen: this.screen,
      level: this.level,
      levelName: CONFIG.LEVELS.TITLES[this.level],
      survivalTime: this.totalTime,
      totalProgress: totalProg,
      levelProgress: levelProg,
      blueFlameTimer: this.blueFlameTimer,
      blueFlamesCollected: this.blueFlamesCollected,
      keysCollected: this.keysCollected,
      keysRequired: CONFIG.LEVELS.KEYS_REQUIRED,
      hasLegendaryKey: this.hasLegendaryKey,
      enemiesDodged: this.enemiesDodged,
      bannerText: this.bannerText,
      bannerSubtext: this.bannerSubtext,
      introLine: this.introLine,
      introBeat: this.introBeat,
      cutsceneHeadline: this.cutsceneHeadline,
      bestTime: Math.max(this.bestTime, this.totalTime),
      victories: this.victories,
      transitioning: this.transitionStage !== 'none',
    });
  }
}
