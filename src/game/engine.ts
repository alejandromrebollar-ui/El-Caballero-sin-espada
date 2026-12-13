import { soundEngine } from './audio';
import { GameRenderer, RenderState } from './renderer';
import {
  CastleDoor,
  Collectible,
  Enemy,
  EnemyKind,
  GameScreenState,
  HudSnapshot,
  LevelId,
  Obstacle,
  ObstacleKind,
  Particle,
  Player,
  Projectile,
} from './types';

const ENEMIES_PER_LEVEL = 13;
const TOTAL_ENEMIES_GOAL = ENEMIES_PER_LEVEL * 3;
const THRONE_RUN_DISTANCE = 4800;
const FIXED_DT = 1 / 60;
const MAX_FRAME_DT = 0.05;
const MAX_STEPS_PER_FRAME = 4;
const STORAGE_BEST_KEY = 'caballero_best_time';
const STORAGE_VICTORIES_KEY = 'caballero_victories';
const STORAGE_INTRO_SEEN_KEY = 'caballero_intro_seen';

const INTRO_LINES = [
  '«Despierta, pequeño caballero... El Mal devora el reino y la oscuridad cubre el mundo.»',
  '«No empuñas espada alguna, mas tu valor abrirá paso hasta el castillo en ruinas.»',
  '«¡Corre sin mirar atrás! Reclama la Espada Legendaria y devuélvenos la luz.»',
];

const LEVEL_TITLES: Record<LevelId, string> = {
  1: 'NIVEL 1: EL BOSQUE TENEBROSO',
  2: 'NIVEL 2: LA CAPITAL',
  3: 'NIVEL 3: EL CASTILLO',
  4: 'NIVEL 4: LA SALA DEL TRONO',
};

export class RunnerEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer: GameRenderer;
  private onHudUpdate: (hud: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp: number = 0;
  private accumulator: number = 0;
  private hudEmitAccumulator: number = 0;
  private staticDrawDone: boolean = false;

  private screen: GameScreenState = 'TITLE';
  private worldW: number = 1280;
  private worldH: number = 720;
  private groundY: number = 570;

  private time: number = 0;
  private scrollX: number = 0;
  private level: LevelId = 1;
  private levelTime: number = 0;
  private totalTime: number = 0;
  private worldSpeed: number = 345;

  private nextId: number = 1;
  private spawnCooldown: number = 1.6;
  private flameCooldown: number = 4.0;
  private nextKeyIndex: number = 0;
  private keyDodgeThresholds = [2, 5, 8, 10];
  private legendaryKeySpawned: boolean = false;
  private transitionGateSpawned: boolean = false;

  private darknessStrength: number = 1;
  private blueFlameTimer: number = 0;
  private blueFlamesCollected: number = 0;
  private keysCollected: number = 0;
  private availableKeys: number = 0;
  private hasLegendaryKey: boolean = false;
  private enemiesDodged: number = 0;
  private levelEnemiesDodged: number = 0;
  private levelEnemiesSpawned: number = 0;

  private bannerText: string | null = null;
  private bannerSubtext: string | null = null;
  private bannerTimer: number = 0;
  private awakeningLine: string | null = null;
  private divineBeamAlpha: number = 0;

  private shakeTimer: number = 0;
  private shakeIntensity: number = 0;
  private hitFlash: number = 0;
  private hitstopTimer: number = 0;

  private cutsceneStage: 'none' | 'approach' | 'extract' | 'purge' | 'raise' = 'none';
  private cutsceneTimer: number = 0;
  private cutsceneHeadline: string | null = null;
  private swordLightRadius: number = 0;
  private pedestalX: number = 900;
  private throneDistance: number = 0;
  private thronePedestalSpawned: boolean = false;

  private transitionStage: 'none' | 'cover' | 'hold' | 'reveal' = 'none';
  private transitionTimer: number = 0;
  private transitionTargetLevel: LevelId | null = null;
  private transitionStartPlayerX: number = 180;
  private transitionTitle: string | null = null;
  private transitionSubtitle: string | null = null;

  private player!: Player;
  private enemies: Enemy[] = [];
  private pursuers: Enemy[] = [];
  private obstacles: Obstacle[] = [];
  private projectiles: Projectile[] = [];
  private collectibles: Collectible[] = [];
  private doors: CastleDoor[] = [];
  private particles: Particle[] = [];

  private bestTime: number = 0;
  private victories: number = 0;
  private introSeen: boolean = false;
  private introTimer: number = 0;
  private introBeat: number = 0;
  private introSpeaker: string | null = null;
  private introLine: string | null = null;
  private goddessAlpha: number = 0;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (hud: HudSnapshot) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.renderer = new GameRenderer();
    this.onHudUpdate = onHudUpdate;

    this.loadStats();
    this.resetWorld();
    this.resize();
    this.startLoop();
  }

  private loadStats(): void {
    try {
      this.bestTime = Number(localStorage.getItem(STORAGE_BEST_KEY) || '0') || 0;
      this.victories = Number(localStorage.getItem(STORAGE_VICTORIES_KEY) || '0') || 0;
      this.introSeen = localStorage.getItem(STORAGE_INTRO_SEEN_KEY) === '1';
    } catch {
      this.bestTime = 0;
      this.victories = 0;
      this.introSeen = false;
    }
  }

  private markIntroSeen(): void {
    this.introSeen = true;
    try {
      localStorage.setItem(STORAGE_INTRO_SEEN_KEY, '1');
    } catch {
      // ignore
    }
  }

  private saveStats(): void {
    if (this.totalTime > this.bestTime) {
      this.bestTime = this.totalTime;
    }
    try {
      localStorage.setItem(STORAGE_BEST_KEY, String(Math.floor(this.bestTime)));
      localStorage.setItem(STORAGE_VICTORIES_KEY, String(this.victories));
    } catch {
      // ignore
    }
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(320, Math.floor(rect.height));

    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.staticDrawDone = false;

    const aspect = w / h;
    if (aspect >= 1.15) {
      this.worldH = 720;
      this.worldW = Math.round(720 * aspect);
      this.groundY = 570;
    } else {
      this.worldW = 840;
      this.worldH = Math.round(840 / aspect);
      this.groundY = Math.round(this.worldH * 0.72);
    }

    if (this.player) {
      if (this.screen === 'INTRO') {
        this.player.x = Math.round(this.worldW * 0.5 - this.player.w * 0.5);
        this.player.y = this.groundY - this.player.h;
      } else if (this.player.grounded) {
        this.player.y = this.groundY - this.player.h;
      }
    }
  }

  private resetWorld(startLevel: LevelId = 1): void {
    this.level = startLevel;
    this.levelTime = 0;
    this.totalTime = 0;
    this.worldSpeed =
      startLevel === 1 ? 280 : startLevel === 2 ? 335 : startLevel === 3 ? 385 : 415;
    this.scrollX = 0;
    this.spawnCooldown = 1.1;
    this.flameCooldown = 3.2;
    this.nextKeyIndex = 0;
    this.legendaryKeySpawned = false;
    this.transitionGateSpawned = false;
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
    this.levelEnemiesSpawned = 0;

    if (startLevel === 1) {
      this.bannerText = 'NIVEL 1: EL BOSQUE TENEBROSO';
      this.bannerSubtext = 'Recoge las llamas luminosas para disipar las tinieblas';
      this.awakeningLine =
        '«Despierta, pequeño caballero... El Mal devora el reino. ¡Corre y reclama tu destino!»';
      this.divineBeamAlpha = 1;
    } else if (startLevel === 2) {
      this.bannerText = 'NIVEL 2: LA CAPITAL';
      this.bannerSubtext = 'Esquiva los carros, el fuego y a los enemigos';
      this.awakeningLine = null;
      this.divineBeamAlpha = 0;
    } else if (startLevel === 3) {
      this.bannerText = 'NIVEL 3: EL CASTILLO';
      this.bannerSubtext = 'Recoge las llaves para abrir las puertas del castillo';
      this.awakeningLine = null;
      this.divineBeamAlpha = 0;
    } else {
      this.bannerText = 'NIVEL 4: LA SALA DEL TRONO';
      this.bannerSubtext = '¡Huye de los monstruos y alcanza la Espada Legendaria!';
      this.awakeningLine = null;
      this.divineBeamAlpha = 0;
    }
    this.bannerTimer = 1.5;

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

    this.introTimer = 0;
    this.introBeat = 0;
    this.introSpeaker = null;
    this.introLine = null;
    this.goddessAlpha = 0;

    this.enemies = [];
    this.pursuers = [];
    this.obstacles = [];
    this.projectiles = [];
    this.collectibles = [];
    this.doors = [];
    this.particles = [];

    const playerX =
      startLevel === 4
        ? Math.min(400, Math.round(this.worldW * 0.32))
        : Math.min(180, Math.round(this.worldW * 0.14));
    this.player = {
      x: playerX,
      y: this.groundY - 64,
      w: 36,
      h: 64,
      vy: 0,
      grounded: true,
      jumpHeld: false,
      jumpHoldTimer: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      runCycle: 0,
      squashX: 1,
      squashY: 1,
      awakeningTimer: startLevel === 1 && !this.introSeen ? 0 : startLevel === 1 ? 0.65 : 0,
      dead: false,
      deathTimer: 0,
      pose: startLevel === 1 ? 'kneel' : 'run',
    };

    if (startLevel === 4) {
      this.spawnThronePursuers();
    }
  }

  public startGame(startLevel: LevelId = 1, playIntro?: boolean): void {
    const shouldShowIntro = startLevel === 1 && (playIntro ?? true);
    if (shouldShowIntro) {
      this.resetWorld(1);
      this.markIntroSeen();
      this.screen = 'INTRO';
      this.player.x = Math.round(this.worldW * 0.5 - this.player.w * 0.5);
      this.player.y = this.groundY - this.player.h;
      this.player.pose = 'sleep';
      this.player.awakeningTimer = 0;
      this.awakeningLine = null;
      this.divineBeamAlpha = 0.22;
      this.bannerText = null;
      this.bannerSubtext = null;
      this.bannerTimer = 0;
      this.introTimer = 0;
      this.introBeat = 0;
      this.introSpeaker = null;
      this.introLine = null;
      this.goddessAlpha = 0;
      this.resetLoopClock();
      soundEngine.stopMusic();
      this.draw();
      this.emitHud();
      return;
    }

    this.resetWorld(startLevel);
    if (startLevel === 1) {
      this.awakeningLine = null;
      this.player.awakeningTimer = 0;
      this.player.pose = 'run';
      this.divineBeamAlpha = 0.45;
    }
    this.screen = 'PLAYING';
    this.resetLoopClock();
    soundEngine.startMusic(startLevel);
    this.emitHud();
  }

  public advanceIntro(): void {
    if (this.screen !== 'INTRO') return;
    if (this.introTimer < 0.2) return;
    soundEngine.init();
    if (this.introBeat === 0) {
      // Reveal the first distant voice line right away with the light shining on the knight
      this.introBeat = 1;
      this.introTimer = 0;
      this.introLine = INTRO_LINES[0];
      this.player.pose = 'sleep';
      this.divineBeamAlpha = 0.95;
      this.goddessAlpha = 0;
      soundEngine.playGoddessVoice(0);
      this.emitHud();
    } else if (this.introBeat < INTRO_LINES.length) {
      this.introBeat += 1;
      this.introTimer = 0;
      this.introLine = INTRO_LINES[this.introBeat - 1];
      this.player.pose = 'kneel';
      this.divineBeamAlpha = 0.95;
      this.goddessAlpha = 0;
      soundEngine.playGoddessVoice(this.introBeat - 1);
      this.emitHud();
    } else {
      this.finishIntro();
    }
  }

  public skipIntro(): void {
    if (this.screen !== 'INTRO') return;
    soundEngine.init();
    this.finishIntro();
  }

  private finishIntro(): void {
    this.screen = 'PLAYING';
    this.introSpeaker = null;
    this.introLine = null;
    this.goddessAlpha = 0;
    this.player.x = Math.min(180, Math.round(this.worldW * 0.14));
    this.player.y = this.groundY - this.player.h;
    this.player.pose = 'run';
    this.player.awakeningTimer = 0;
    this.awakeningLine = null;
    this.divineBeamAlpha = 0.75;
    this.bannerText = LEVEL_TITLES[1];
    this.bannerSubtext = 'Recoge las llamas luminosas para disipar las tinieblas';
    this.bannerTimer = 1.5;
    this.resetLoopClock();
    soundEngine.startMusic(1);
    this.emitHud();
  }

  public returnToTitle(): void {
    this.screen = 'TITLE';
    this.resetLoopClock();
    soundEngine.stopMusic();
    this.resetWorld();
    this.emitHud();
  }

  public togglePause(): void {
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

  public handleJumpPress(): void {
    if (this.screen !== 'PLAYING' || this.player.dead) return;
    soundEngine.init();
    // Allow skipping the 2.2s divine kneel immediately by pressing jump
    if (this.player.awakeningTimer > 0) {
      this.player.awakeningTimer = 0;
      this.player.pose = 'run';
      this.awakeningLine = null;
    }
    this.player.jumpHeld = true;
    this.player.jumpBufferTimer = 0.11;
  }

  public handleJumpRelease(): void {
    if (!this.player) return;
    this.player.jumpHeld = false;
    // Variable jump height: cutting upward velocity on early release gives a crisp short hop
    if (this.player.vy < -190) {
      this.player.vy *= 0.54;
    }
  }

  public clearHeldInputs(): void {
    if (this.player) {
      this.player.jumpHeld = false;
    }
    this.resetLoopClock();
  }

  public getScreen(): GameScreenState {
    return this.screen;
  }

  private resetLoopClock(): void {
    this.lastTimestamp = 0;
    this.accumulator = 0;
  }

  private startLoop(): void {
    this.resetLoopClock();
    const tick = (now: number) => {
      if (this.lastTimestamp === 0) {
        this.lastTimestamp = now;
      }
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;

      if (rawDt > 0 && rawDt < 1.5) {
        this.accumulator += Math.min(rawDt, MAX_FRAME_DT);
        let steps = 0;
        while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
          this.update(FIXED_DT);
          this.accumulator -= FIXED_DT;
          steps++;
        }
        if (steps >= MAX_STEPS_PER_FRAME) {
          this.accumulator = 0;
        }
      } else if (rawDt >= 1.5) {
        this.accumulator = 0;
      }

      if (this.screen !== 'PAUSED' && this.screen !== 'VICTORY') {
        this.staticDrawDone = false;
        this.draw();
      } else if (!this.staticDrawDone) {
        this.staticDrawDone = true;
        this.draw();
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    soundEngine.stopMusic();
  }

  private update(dt: number): void {
    this.time += dt;

    if (this.screen === 'TITLE') {
      // Gentle living background pan on Title Screen
      this.scrollX += 90 * dt;
      this.player.pose = 'run';
      this.player.runCycle += dt * 7;
      return;
    }

    if (this.screen === 'PAUSED' || this.screen === 'VICTORY') {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateShakeAndFlash(dt);
      return;
    }

    this.updateShakeAndFlash(dt);
    this.updateParticles(dt);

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

    // ---- PLAYING ----
    if (this.player.awakeningTimer > 0) {
      this.player.awakeningTimer -= dt;
      this.divineBeamAlpha = Math.max(0, this.player.awakeningTimer / 1.6);
      this.player.pose = this.player.awakeningTimer > 0.55 ? 'kneel' : 'run';
      if (this.player.awakeningTimer <= 0) {
        this.awakeningLine = null;
        this.divineBeamAlpha = 0;
        this.player.pose = 'run';
      }
      this.emitHudThrottled(dt);
      return;
    }

    if (this.divineBeamAlpha > 0) {
      this.divineBeamAlpha = Math.max(0, this.divineBeamAlpha - dt * 1.6);
    }

    this.levelTime += dt;
    this.totalTime += dt;

    // Banner timer (vanishes quickly)
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.bannerSubtext = null;
      }
    }

    // Level 1 illumination timer
    if (this.blueFlameTimer > 0) {
      this.blueFlameTimer = Math.max(0, this.blueFlameTimer - dt);
    }

    // Smooth darkness fade out near end of Level 1 (last 2 adversaries)
    if (this.level === 1) {
      if (this.levelEnemiesDodged >= ENEMIES_PER_LEVEL - 2) {
        this.darknessStrength = Math.max(0, this.darknessStrength - dt * 0.45);
      } else {
        this.darknessStrength = 1;
      }
    } else {
      this.darknessStrength = 0;
    }

    // Calmer, readable speed ramp driven by dodged adversaries within each level
    const lvlProgress = Math.min(1, this.levelEnemiesDodged / ENEMIES_PER_LEVEL);
    if (this.level === 1) {
      this.worldSpeed = 280 + lvlProgress * 55;
    } else if (this.level === 2) {
      this.worldSpeed = 335 + lvlProgress * 60;
    } else if (this.level === 3) {
      this.worldSpeed = 385 + lvlProgress * 55;
    } else {
      this.worldSpeed = 415;
      // Smoothly move knight forward so the distant chasing horde is clearly visible behind him
      const thronePlayerX = Math.min(400, Math.round(this.worldW * 0.32));
      if (this.player.x < thronePlayerX) {
        this.player.x = Math.min(thronePlayerX, this.player.x + 120 * dt);
      }
      this.throneDistance += this.worldSpeed * dt;
      if (
        !this.thronePedestalSpawned &&
        this.throneDistance >= THRONE_RUN_DISTANCE - this.worldW * 0.72
      ) {
        this.thronePedestalSpawned = true;
        this.pedestalX = this.worldW + 140;
      }
      if (this.thronePedestalSpawned) {
        this.pedestalX -= this.worldSpeed * dt;
      }
    }

    this.scrollX += this.worldSpeed * dt;

    // Internal level transitions (black left-to-right wipe + knight advancing solo)
    if (this.level === 1 && this.levelEnemiesDodged >= ENEMIES_PER_LEVEL) {
      this.startLevelTransition(2);
      return;
    } else if (this.level === 2 && this.levelEnemiesDodged >= ENEMIES_PER_LEVEL) {
      this.startLevelTransition(3);
      return;
    } else if (
      this.level === 3 &&
      this.levelEnemiesDodged >= ENEMIES_PER_LEVEL &&
      this.legendaryKeySpawned &&
      !this.doors.some((d) => d.x >= this.player.x - 24)
    ) {
      // Seamless continuation into the Throne Room (no black title transition screen)
      this.enterLevel4();
      return;
    } else if (
      this.level === 4 &&
      this.thronePedestalSpawned &&
      this.pedestalX <= this.player.x + 175
    ) {
      this.startFinalCutscene();
      return;
    }

    // Spawn Level 2->3 Castle Gate ahead of transition
    if (
      this.level === 2 &&
      this.levelEnemiesDodged >= ENEMIES_PER_LEVEL - 1 &&
      !this.transitionGateSpawned
    ) {
      this.transitionGateSpawned = true;
      this.doors.push({
        id: this.nextId++,
        x: this.worldW + 60,
        isLegendary: false,
        isEntranceGate: true,
        openProgress: 0,
        opened: false,
      });
    }

    this.updatePlayerPhysics(dt);
    this.updateSpawning(dt);
    this.updateObstacles(dt);
    this.updateCollectibles(dt);
    this.updateDoors(dt);
    this.updateEnemies(dt);
    this.updatePursuers(dt);
    this.updateProjectiles(dt);
    this.checkCollisions();

    // Ambient ink ash in Level 2
    if (this.level === 2 && Math.random() < 0.35) {
      this.particles.push({
        x: Math.random() * this.worldW,
        y: this.groundY - Math.random() * 80,
        vx: -this.worldSpeed * 0.35 - Math.random() * 40,
        vy: -45 - Math.random() * 65,
        size: 1.5 + Math.random() * 2,
        life: 1.2 + Math.random() * 0.8,
        maxLife: 2,
        color: Math.random() > 0.45 ? '#18181B' : '#52525B',
        alpha: 0.72,
      });
    }

    this.emitHudThrottled(dt);
  }

  private startLevelTransition(targetLevel: LevelId): void {
    this.transitionStage = 'cover';
    this.transitionTimer = 0;
    this.transitionTargetLevel = targetLevel;
    this.transitionStartPlayerX = this.player.x;
    this.transitionTitle = LEVEL_TITLES[targetLevel];
    this.transitionSubtitle =
      targetLevel === 2
        ? 'Esquiva los carros, el fuego y a los enemigos'
        : targetLevel === 3
          ? 'Recoge las llaves para abrir las puertas del castillo'
          : '¡Huye de los monstruos y alcanza la Espada Legendaria!';
    this.bannerText = null;
    this.bannerSubtext = null;
    this.bannerTimer = 0;
    this.player.jumpHeld = false;
    this.emitHud();
  }

  private getTransitionDuration(): number {
    if (this.transitionStage === 'cover') return 0.95;
    if (this.transitionStage === 'hold') return 1.6;
    if (this.transitionStage === 'reveal') return 0.95;
    return 1;
  }

  private updateTransition(dt: number): void {
    this.transitionTimer += dt;
    const p = this.player;

    if (this.transitionStage === 'cover') {
      const dur = this.getTransitionDuration();
      const t = Math.min(1, this.transitionTimer / dur);
      const easeOut = 1 - Math.pow(1 - t, 1.55);

      // Keep scrolling softly and advance the knight solo to the right
      this.scrollX += this.worldSpeed * 0.45 * dt;
      p.x = this.transitionStartPlayerX + (this.worldW + 60 - this.transitionStartPlayerX) * easeOut;

      // Gently bring knight back to the ground if mid-jump
      if (p.y < this.groundY - p.h) {
        p.vy += 1800 * dt;
        p.y = Math.min(this.groundY - p.h, p.y + p.vy * dt);
        if (p.y >= this.groundY - p.h) {
          p.vy = 0;
          p.grounded = true;
        }
      }
      p.pose = 'run';
      p.runCycle += dt * 13;

      if (this.transitionTimer >= dur) {
        // Screen is completely black — swap level cleanly behind the curtain
        const nextLevel = this.transitionTargetLevel ?? 2;
        this.applyLevelChange(nextLevel);
        this.transitionStage = 'hold';
        this.transitionTimer = 0;
        p.x = -70;
        p.y = this.groundY - p.h;
        p.vy = 0;
        p.grounded = true;
        p.pose = 'run';
        this.emitHud();
      }
    } else if (this.transitionStage === 'hold') {
      // Hold pure black screen displaying the level name
      if (this.transitionTimer >= this.getTransitionDuration()) {
        this.transitionStage = 'reveal';
        this.transitionTimer = 0;
      }
    } else if (this.transitionStage === 'reveal') {
      const dur = this.getTransitionDuration();
      const t = Math.min(1, this.transitionTimer / dur);
      const easeOut = 1 - Math.pow(1 - t, 2.2);
      const targetX =
        this.level === 4
          ? Math.min(400, Math.round(this.worldW * 0.32))
          : Math.min(180, Math.round(this.worldW * 0.14));

      this.scrollX += this.worldSpeed * 0.45 * dt;
      p.x = -70 + (targetX + 70) * easeOut;
      p.pose = 'run';
      p.runCycle += dt * 12;

      if (this.level === 4) {
        this.updatePursuers(dt);
      }

      if (this.transitionTimer >= dur) {
        p.x = targetX;
        this.transitionStage = 'none';
        this.transitionTimer = 0;
        this.transitionTargetLevel = null;
        this.transitionTitle = null;
        this.transitionSubtitle = null;
        this.spawnCooldown = 0.85;
        this.emitHud();
      }
    }
  }

  private applyLevelChange(targetLevel: LevelId): void {
    this.obstacles = [];
    this.projectiles = [];
    this.collectibles = [];
    this.enemies = [];
    this.doors = [];
    this.bannerText = null;
    this.bannerSubtext = null;
    this.bannerTimer = 0;
    this.spawnCooldown = 0.9;

    if (targetLevel === 2) {
      this.enterLevel2();
    } else if (targetLevel === 3) {
      this.enterLevel3();
    } else if (targetLevel === 4) {
      this.enterLevel4();
    }
  }

  private enterLevel2(): void {
    this.level = 2;
    this.levelTime = 0;
    this.levelEnemiesDodged = 0;
    this.levelEnemiesSpawned = 0;
    this.blueFlameTimer = 0;
    this.darknessStrength = 0;
    this.transitionGateSpawned = false;
    soundEngine.setLevel(2);
    this.emitHud();
  }

  private enterLevel3(): void {
    this.level = 3;
    this.levelTime = 0;
    this.levelEnemiesDodged = 0;
    this.levelEnemiesSpawned = 0;
    this.nextKeyIndex = 0;
    this.availableKeys = 0;
    this.legendaryKeySpawned = false;
    soundEngine.setLevel(3);
    soundEngine.playDoorOpen();
    this.emitHud();
  }

  private enterLevel4(): void {
    this.level = 4;
    this.levelTime = 0;
    this.levelEnemiesDodged = 0;
    this.levelEnemiesSpawned = 0;
    this.throneDistance = 0;
    this.thronePedestalSpawned = false;
    this.pedestalX = this.worldW + 400;
    this.spawnCooldown = 0.9;
    this.bannerText = null;
    this.bannerSubtext = null;
    this.bannerTimer = 0;
    this.spawnThronePursuers();
    soundEngine.setLevel(4);
    this.emitHud();
  }

  private spawnThronePursuers(): void {
    const specs: Array<{ kind: EnemyKind; offset: number }> = [
      { kind: 'orc', offset: -175 },
      { kind: 'imp', offset: -205 },
      { kind: 'dark_knight', offset: -245 },
      { kind: 'orc', offset: -290 },
      { kind: 'imp', offset: -275 },
      { kind: 'dragon', offset: -335 },
    ];
    this.pursuers = specs.map((spec, idx) => {
      const startX = this.player.x + spec.offset - 120;
      const e = this.createEnemy(spec.kind, startX);
      e.facingRight = true;
      e.pursuerOffset = spec.offset;
      e.phase = idx * 1.1;
      if (spec.kind === 'dragon') {
        e.baseY = this.groundY - 255;
        e.y = e.baseY;
      } else if (spec.kind === 'imp') {
        e.baseY = this.groundY - (108 + (idx % 2) * 42);
        e.y = e.baseY;
      }
      return e;
    });
  }

  private updatePursuers(dt: number, surgeProgress = 0): void {
    for (const p of this.pursuers) {
      p.stateTimer += dt;
      if (p.vaporizing) {
        p.vaporizeTimer = (p.vaporizeTimer ?? 0) + dt;
        continue;
      }
      const sway = Math.sin(this.time * 2.5 + p.phase) * 14;
      const rawTargetX = this.player.x + (p.pursuerOffset ?? -210) + surgeProgress * 22 + sway;
      // Guarantee pursuers remain visibly behind and NEVER reach or touch the knight
      const maxSafeX = this.player.x - p.w - 105;
      const targetX = Math.min(maxSafeX, rawTargetX);
      p.x += (targetX - p.x) * Math.min(1, dt * 4.5);

      if (p.attackAnim > 0) {
        p.attackAnim = Math.max(0, p.attackAnim - dt * 2.0);
      }
      if (p.kind === 'orc' || p.kind === 'dark_knight') {
        p.attackCooldown -= dt;
        if (p.attackCooldown <= 0) {
          p.attackCooldown = 1.4 + Math.random() * 0.6;
          p.attackAnim = 1;
        }
      } else if (p.kind === 'imp') {
        p.y =
          p.baseY +
          Math.sin(p.stateTimer * 6.5 + p.phase) * 22 +
          Math.cos(p.stateTimer * 12) * 8;
      } else if (p.kind === 'dragon') {
        p.y = Math.max(
          40,
          Math.min(this.groundY - 180, p.baseY + Math.sin(p.stateTimer * 4.2 + p.phase) * 16)
        );
      }
    }
  }

  private updateIntro(dt: number): void {
    this.introTimer += dt;
    this.goddessAlpha = 0; // Only the knight appears — distant voice only

    if (this.introBeat === 0) {
      // Phase 0: Knight sleeps peacefully beneath the tree as a celestial light descends onto him (no text yet)
      this.player.pose = 'sleep';
      this.introLine = null;
      if (this.introTimer >= 0.15) {
        this.divineBeamAlpha = Math.min(0.98, 0.22 + ((this.introTimer - 0.15) / 1.45) * 0.76);
      } else {
        this.divineBeamAlpha = 0.22;
      }
      // Only auto-reveal the FIRST text line once the light illuminates him;
      // after that, the player controls when to advance every line.
      if (this.introTimer >= 2.1) {
        this.introBeat = 1;
        this.introTimer = 0;
        this.introLine = INTRO_LINES[0];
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

    // Gentle floating light motes drifting down around the illuminated knight
    if (Math.random() < 0.22 && this.divineBeamAlpha > 0.2) {
      this.particles.push({
        x: this.player.x + this.player.w / 2 + (Math.random() - 0.5) * 110,
        y: this.groundY - 220 - Math.random() * 110,
        vx: (Math.random() - 0.5) * 14,
        vy: 18 + Math.random() * 24,
        size: 1.6 + Math.random() * 2.0,
        life: 1.4,
        maxLife: 1.4,
        color: '#FFFFFF',
        alpha: 0.78,
      });
    }
  }

  private startFinalCutscene(): void {
    this.screen = 'CUTSCENE';
    this.cutsceneStage = 'approach';
    this.cutsceneTimer = 0;
    this.cutsceneHeadline = null;
    this.obstacles = [];
    this.projectiles = [];
    this.collectibles = [];
    this.enemies = [];
    this.player.jumpHeld = false;
    this.player.y = this.groundY - this.player.h;
    this.player.vy = 0;
    this.player.grounded = true;
    this.player.pose = 'walk_cutscene';

    if (this.level === 4 && this.thronePedestalSpawned) {
      this.pedestalX = Math.max(this.player.x + 150, this.pedestalX);
    } else {
      this.pedestalX = Math.max(this.player.x + 260, this.worldW * 0.56);
    }

    if (this.pursuers.length === 0) {
      this.spawnThronePursuers();
    }
    this.emitHud();
  }

  private updateCutscene(dt: number): void {
    this.cutsceneTimer += dt;
    for (const e of this.enemies) {
      e.stateTimer += dt;
      if (e.kind === 'imp') {
        e.y = e.baseY + Math.sin(e.stateTimer * 6 + e.phase) * 16;
      }
    }

    if (this.cutsceneStage === 'approach') {
      this.player.runCycle += dt * 7.5;
      this.updatePursuers(dt, 0.45);
      const targetX = this.pedestalX - 46;
      if (this.player.x < targetX) {
        this.player.x = Math.min(targetX, this.player.x + 150 * dt);
      } else {
        this.cutsceneStage = 'extract';
        this.cutsceneTimer = 0;
        this.player.pose = 'pull_sword';
        soundEngine.stopMusic();
        soundEngine.playSwordExtract();
      }
    } else if (this.cutsceneStage === 'extract') {
      this.updatePursuers(dt, 0.85);
      if (this.cutsceneTimer >= 0.85) {
        this.cutsceneStage = 'purge';
        this.cutsceneTimer = 0;
        this.player.pose = 'raise_sword';
        this.shakeTimer = 0.45;
        this.shakeIntensity = 8;
        this.swordLightRadius = 20;
        soundEngine.startVictoryMusic();
        for (const e of this.enemies) {
          e.vaporizing = true;
          e.vaporizeTimer = 0;
        }
        for (const p of this.pursuers) {
          p.vaporizing = true;
          p.vaporizeTimer = 0;
          for (let k = 0; k < 12; k++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 60 + Math.random() * 190;
            this.particles.push({
              x: p.x + p.w * 0.5,
              y: p.y + p.h * 0.5,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 45,
              size: 2 + Math.random() * 3,
              life: 0.9,
              maxLife: 0.9,
              color: k % 2 === 0 ? '#FFFFFF' : '#18181B',
              alpha: 1,
              gravity: 110,
            });
          }
        }
        // White-ink spark fountain
        for (let i = 0; i < 42; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 80 + Math.random() * 260;
          this.particles.push({
            x: this.pedestalX,
            y: this.groundY - 75,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 60,
            size: 2.5 + Math.random() * 3.5,
            life: 1.4,
            maxLife: 1.4,
            color: i % 2 === 0 ? '#FFFFFF' : '#18181B',
            alpha: 1,
            gravity: 120,
          });
        }
      }
    } else if (this.cutsceneStage === 'purge') {
      this.swordLightRadius += 1200 * dt;
      for (const e of this.enemies) {
        if (e.vaporizing && e.vaporizeTimer !== undefined) {
          e.vaporizeTimer += dt;
        }
      }
      this.updatePursuers(dt, 1);
      if (this.cutsceneTimer >= 1.1) {
        this.enemies = [];
        this.pursuers = [];
        this.cutsceneStage = 'raise';
        this.cutsceneTimer = 0;
        this.cutsceneHeadline = 'EL HÉROE HA ENCONTRADO SU DESTINO';
        this.emitHud();
      }
    } else if (this.cutsceneStage === 'raise') {
      this.swordLightRadius = Math.max(0, this.swordLightRadius - 550 * dt);
      if (this.cutsceneTimer >= 3.2) {
        this.victories += 1;
        this.saveStats();
        this.screen = 'VICTORY';
        this.emitHud();
      }
    }
  }

  private updatePlayerPhysics(dt: number): void {
    const p = this.player;

    if (p.grounded) {
      p.coyoteTimer = 0.085;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (p.jumpBufferTimer > 0) {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    // Trigger Jump
    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = -575;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.jumpHoldTimer = 0;
      p.squashX = 0.84;
      p.squashY = 1.18;
      soundEngine.playJump();
      this.spawnDustBurst(p.x + p.w / 2, this.groundY, 6);
    }

    // Variable Jump Gravity
    const baseGravity = 1720;
    let gravity = baseGravity;
    if (!p.grounded && p.jumpHeld && p.vy < 0 && p.jumpHoldTimer < 0.23) {
      p.jumpHoldTimer += dt;
      gravity = baseGravity * 0.44;
    } else if (!p.grounded && p.vy > 0) {
      gravity = baseGravity * 1.15;
    }

    p.vy += gravity * dt;
    p.y += p.vy * dt;

    // Land check
    if (p.y + p.h >= this.groundY) {
      if (!p.grounded && p.vy > 180) {
        p.squashX = 1.2;
        p.squashY = 0.82;
        soundEngine.playLand();
        this.spawnDustBurst(p.x + p.w / 2, this.groundY, 5);
      }
      p.y = this.groundY - p.h;
      p.vy = 0;
      p.grounded = true;
      p.pose = 'run';
    } else {
      p.pose = p.vy < 0 ? 'jump' : 'fall';
    }

    // Squash & stretch recovery
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

    if (p.grounded) {
      p.runCycle += dt * (this.worldSpeed / 28);
    }
  }

  private updateSpawning(dt: number): void {
    // Level 1: Blue Flames
    if (this.level === 1 && this.levelEnemiesDodged < ENEMIES_PER_LEVEL - 1) {
      this.flameCooldown -= dt;
      if (this.flameCooldown <= 0) {
        this.flameCooldown = 7.5 + Math.random() * 2.5;
        const heightOffset = 58 + Math.random() * 68;
        this.collectibles.push({
          id: this.nextId++,
          kind: 'blue_flame',
          x: this.worldW + 60,
          y: this.groundY - heightOffset,
          baseY: this.groundY - heightOffset,
          r: 16,
          phase: Math.random() * Math.PI * 2,
          collected: false,
        });
      }
    }

    // Level 3: Castle Keys & Room Doors + Legendary Key
    if (this.level === 3) {
      if (
        this.nextKeyIndex < this.keyDodgeThresholds.length &&
        this.levelEnemiesDodged >= this.keyDodgeThresholds[this.nextKeyIndex]
      ) {
        this.nextKeyIndex++;
        const keyX = Math.max(this.worldW + 70, this.getRightmostHazardX() + 170);
        const keyY = this.groundY - 106;
        this.spawnCooldown = Math.max(this.spawnCooldown, 0.85);
        this.collectibles.push({
          id: this.nextId++,
          kind: 'castle_key',
          x: keyX,
          y: keyY,
          baseY: keyY,
          r: 18,
          phase: Math.random() * Math.PI * 2,
          collected: false,
        });
        this.doors.push({
          id: this.nextId++,
          x: keyX + 580,
          isLegendary: false,
          openProgress: 0,
          opened: false,
        });
      }

      if (!this.legendaryKeySpawned && this.levelEnemiesDodged >= ENEMIES_PER_LEVEL - 2) {
        this.legendaryKeySpawned = true;
        const keyX = Math.max(this.worldW + 70, this.getRightmostHazardX() + 170);
        const keyY = this.groundY - 108;
        this.spawnCooldown = Math.max(this.spawnCooldown, 0.85);
        this.collectibles.push({
          id: this.nextId++,
          kind: 'legendary_key',
          x: keyX,
          y: keyY,
          baseY: keyY,
          r: 22,
          phase: 0,
          collected: false,
        });
        this.doors.push({
          id: this.nextId++,
          x: keyX + 560,
          isLegendary: true,
          openProgress: 0,
          opened: false,
        });
      }
    }

    const canSpawnMoreEnemies =
      this.level === 4
        ? !this.thronePedestalSpawned && this.throneDistance < THRONE_RUN_DISTANCE - this.worldW * 0.9
        : this.levelEnemiesSpawned < ENEMIES_PER_LEVEL;

    this.spawnCooldown -= dt;
    if (this.spawnCooldown <= 0) {
      const difficulty = Math.min(
        1,
        ((this.level - 1) * ENEMIES_PER_LEVEL + this.levelEnemiesDodged) / TOTAL_ENEMIES_GOAL
      );
      const lvlProgress =
        this.level === 4
          ? Math.min(1, this.throneDistance / THRONE_RUN_DISTANCE)
          : Math.min(1, this.levelEnemiesDodged / ENEMIES_PER_LEVEL);

      const rightmostX = this.getRightmostHazardX();
      const minGap = Math.max(290, this.worldSpeed * (0.95 - difficulty * 0.14));
      if (
        this.worldW + 70 - rightmostX < minGap ||
        this.doors.some((d) => Math.abs(d.x - (this.worldW + 75)) < 170)
      ) {
        this.spawnCooldown = 0.2;
        return;
      }

      if (canSpawnMoreEnemies) {
        this.spawnHazardPattern(lvlProgress, difficulty);
      } else {
        return;
      }

      const baseWait =
        this.level === 1
          ? 1.85 - lvlProgress * 0.35
          : this.level === 2
            ? 1.62 - lvlProgress * 0.3
            : this.level === 3
              ? 1.5 - lvlProgress * 0.25
              : 1.38 - lvlProgress * 0.2;
      this.spawnCooldown = Math.max(1.0, baseWait + Math.random() * 0.45);
    }
  }

  private getRightmostHazardX(): number {
    let maxX = -999;
    for (const o of this.obstacles) {
      if (o.x + o.w > maxX) maxX = o.x + o.w;
    }
    for (const e of this.enemies) {
      if (e.x + e.w > maxX) maxX = e.x + e.w;
    }
    return maxX;
  }

  private spawnEnemyTracked(kind: EnemyKind, x: number): void {
    this.levelEnemiesSpawned += 1;
    this.enemies.push(this.createEnemy(kind, x));
  }

  private spawnHazardPattern(_lvlProgress: number, _difficulty: number): void {
    const spawnX = this.worldW + 75;
    const roll = Math.random();

    if (this.level === 1) {
      // Forest: rocks, barricades, orcs, imps & spiders (NO ghosts outside the castle)
      if (roll < 0.25) {
        const kind: ObstacleKind = Math.random() < 0.42 ? 'forest_rock' : 'barricade';
        this.spawnObstacle(kind, spawnX);
      } else if (roll < 0.54) {
        this.spawnEnemyTracked('orc', spawnX);
      } else if (roll < 0.78) {
        this.spawnEnemyTracked('imp', spawnX);
      } else {
        this.spawnEnemyTracked('spider', spawnX);
      }
      return;
    }

    if (this.level === 2) {
      // City (La Capital): carts, fires, barricades, orcs, dragons, dark knights & imps (NO ghosts, NO spiders)
      if (roll < 0.34) {
        const kinds: ObstacleKind[] = [
          'medieval_cart',
          'burning_cart',
          'fire_pit',
          'fire_pit',
          'barricade',
        ];
        this.spawnObstacle(kinds[Math.floor(Math.random() * kinds.length)], spawnX);
      } else if (roll < 0.52) {
        this.spawnEnemyTracked('orc', spawnX);
      } else if (roll < 0.69) {
        this.spawnEnemyTracked('dragon', spawnX);
      } else if (roll < 0.86) {
        this.spawnEnemyTracked('dark_knight', spawnX);
      } else {
        this.spawnEnemyTracked('imp', spawnX);
      }
      return;
    }

    if (this.level === 4) {
      // Throne Room (continuation of the castle): broken royal furnishings, braziers, dark knights, ghosts & spiders
      if (roll < 0.66) {
        const kinds: ObstacleKind[] = ['broken_furniture', 'castle_brazier', 'rubble_pile', 'barricade'];
        this.spawnObstacle(kinds[Math.floor(Math.random() * kinds.length)], spawnX);
      } else if (roll < 0.8) {
        this.spawnEnemyTracked('ghost', spawnX);
      } else if (roll < 0.91) {
        this.spawnEnemyTracked('spider', spawnX);
      } else {
        this.spawnEnemyTracked('dark_knight', spawnX);
      }
      return;
    }

    // Level 3: Destroyed Castle — orcs, imps, spiders, dragons, dark knights, ghosts + castle hazards
    if (roll < 0.2) {
      const kinds: ObstacleKind[] = ['barricade', 'broken_furniture', 'castle_brazier', 'rubble_pile'];
      this.spawnObstacle(kinds[Math.floor(Math.random() * kinds.length)], spawnX);
    } else if (roll < 0.32) {
      this.spawnEnemyTracked('orc', spawnX);
    } else if (roll < 0.44) {
      this.spawnEnemyTracked('imp', spawnX);
    } else if (roll < 0.58) {
      this.spawnEnemyTracked('spider', spawnX);
    } else if (roll < 0.72) {
      this.spawnEnemyTracked('dragon', spawnX);
    } else if (roll < 0.86) {
      this.spawnEnemyTracked('dark_knight', spawnX);
    } else {
      this.spawnEnemyTracked('ghost', spawnX);
    }
  }

  private spawnObstacle(kind: ObstacleKind, x: number): void {
    const specs: Record<ObstacleKind, { w: number; h: number }> = {
      forest_rock: { w: 46, h: 40 },
      barricade: { w: 62, h: 46 },
      medieval_cart: { w: 72, h: 48 },
      burning_cart: { w: 72, h: 48 },
      fire_pit: { w: 64, h: 32 },
      ruin_pillar: { w: 36, h: 66 },
      broken_furniture: { w: 62, h: 40 },
      castle_brazier: { w: 42, h: 48 },
      rubble_pile: { w: 54, h: 42 },
    };
    const { w, h } = specs[kind];
    this.obstacles.push({
      id: this.nextId++,
      kind,
      x,
      y: this.groundY - h,
      w,
      h,
      phase: Math.random() * Math.PI * 2,
    });
  }

  private createEnemy(kind: EnemyKind, x: number): Enemy {
    const id = this.nextId++;
    const phase = Math.random() * Math.PI * 2;

    if (kind === 'orc') {
      return {
        id,
        kind,
        x,
        y: this.groundY - 64,
        baseY: this.groundY - 64,
        w: 44,
        h: 64,
        vx: -28,
        vy: 0,
        phase,
        stateTimer: 0,
        attackCooldown: 1.1,
        attackAnim: 0,
        soundPlayed: false,
      };
    }

    if (kind === 'imp') {
      const baseY = this.groundY - (102 + Math.random() * 44);
      return {
        id,
        kind,
        x,
        y: baseY,
        baseY,
        w: 32,
        h: 46,
        vx: -20,
        vy: 0,
        phase,
        stateTimer: 0,
        attackCooldown: 0,
        attackAnim: 0,
        soundPlayed: false,
      };
    }

    if (kind === 'spider') {
      const hangY = this.groundY - 255;
      return {
        id,
        kind,
        x,
        y: hangY,
        baseY: hangY,
        w: 44,
        h: 36,
        vx: 0,
        vy: 0,
        phase,
        stateTimer: 0,
        attackCooldown: 0,
        attackAnim: 0,
        soundPlayed: false,
        spiderState: 'hanging',
        webTopY: 0,
      };
    }

    if (kind === 'dark_knight') {
      return {
        id,
        kind,
        x,
        y: this.groundY - 82,
        baseY: this.groundY - 82,
        w: 40,
        h: 82,
        vx: -22,
        vy: 0,
        phase,
        stateTimer: 0,
        attackCooldown: 0.2,
        attackAnim: 0,
        soundPlayed: false,
      };
    }

    if (kind === 'dragon') {
      const flyY = this.groundY - (285 + Math.random() * 55);
      return {
        id,
        kind,
        x,
        y: flyY,
        baseY: flyY,
        w: 58,
        h: 38,
        vx: -38,
        vy: 0,
        phase,
        stateTimer: 0,
        attackCooldown: 0.95,
        attackAnim: 0,
        soundPlayed: false,
      };
    }

    // Ghost
    const ghostY = this.groundY - (80 + Math.random() * 45);
    return {
      id,
      kind: 'ghost',
      x,
      y: ghostY,
      baseY: ghostY,
      w: 36,
      h: 46,
      vx: -16,
      vy: 0,
      phase,
      stateTimer: 0,
      attackCooldown: 0,
      attackAnim: 0,
      soundPlayed: false,
      alpha: 0.5,
      corporeal: false,
    };
  }

  private updateObstacles(dt: number): void {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.x -= this.worldSpeed * dt;
      if (o.x + o.w < -120) {
        this.obstacles.splice(i, 1);
      }
    }
  }

  private updateCollectibles(dt: number): void {
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      c.x -= this.worldSpeed * dt;

      // Check pickup with generous radius
      const px = this.player.x + this.player.w / 2;
      const py = this.player.y + this.player.h / 2;
      const dist = Math.hypot(c.x - px, c.y - py);

      if (!c.collected && dist < c.r + 30) {
        c.collected = true;
        if (c.kind === 'blue_flame') {
          this.blueFlameTimer = 9.0;
          this.blueFlamesCollected += 1;
          soundEngine.playBlueFlame();
          this.spawnCollectBurst(c.x, c.y, '#FFFFFF');
        } else if (c.kind === 'castle_key') {
          this.keysCollected += 1;
          this.availableKeys += 1;
          soundEngine.playKeyPickup(false);
          this.spawnCollectBurst(c.x, c.y, '#27272A');
        } else if (c.kind === 'legendary_key') {
          this.hasLegendaryKey = true;
          soundEngine.playKeyPickup(true);
          this.spawnCollectBurst(c.x, c.y, '#FFFFFF');
        }
      }

      if (c.collected || c.x < -80) {
        this.collectibles.splice(i, 1);
      }
    }
  }

  private updateDoors(dt: number): void {
    for (let i = this.doors.length - 1; i >= 0; i--) {
      const door = this.doors[i];
      door.x -= this.worldSpeed * dt;

      const distToPlayer = door.x - (this.player.x + this.player.w);
      if (!door.opened && distToPlayer < 260) {
        if (door.isEntranceGate || this.level === 2) {
          door.opened = true;
          soundEngine.playDoorOpen();
        } else if (this.level === 3) {
          if (door.isLegendary) {
            if (this.hasLegendaryKey) {
              door.opened = true;
              soundEngine.playDoorOpen();
            }
          } else if (this.availableKeys > 0) {
            this.availableKeys -= 1;
            door.opened = true;
            soundEngine.playDoorOpen();
          }
        }
      }
      if (door.opened && door.openProgress < 1) {
        door.openProgress = Math.min(1, door.openProgress + dt * 3.6);
      }

      if (door.x < -140) {
        this.doors.splice(i, 1);
      }
    }
  }

  private updateEnemies(dt: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.stateTimer += dt;
      e.x -= (this.worldSpeed - e.vx) * dt;

      // Play characteristic audio cue once when entering visible arena
      if (!e.soundPlayed && e.x < this.worldW - 40) {
        e.soundPlayed = true;
        if (e.kind === 'orc') soundEngine.playOrcGrunt();
        else if (e.kind === 'imp') soundEngine.playImpLaugh();
        else if (e.kind === 'dark_knight') soundEngine.playDarkKnightStep();
        else if (e.kind === 'dragon') soundEngine.playDragonRoar();
        else if (e.kind === 'ghost') soundEngine.playGhostLaugh();
      }

      if (e.attackAnim > 0) {
        e.attackAnim = Math.max(0, e.attackAnim - dt * 2.2);
      }

      if (e.kind === 'orc') {
        e.attackCooldown -= dt;
        if (e.attackCooldown <= 0 && e.x < this.player.x + 260) {
          e.attackCooldown = 1.6;
          e.attackAnim = 1;
        }
      } else if (e.kind === 'imp') {
        // Bouncy erratic flight
        e.y =
          e.baseY +
          Math.sin(e.stateTimer * 6.5 + e.phase) * 28 +
          Math.cos(e.stateTimer * 13) * 10;
      } else if (e.kind === 'spider') {
        const dx = e.x - (this.player.x + this.player.w);
        if (e.spiderState === 'hanging' && dx < 310) {
          e.spiderState = 'telegraph';
          e.stateTimer = 0;
          soundEngine.playSpiderClick();
        } else if (e.spiderState === 'telegraph' && e.stateTimer >= 0.26) {
          e.spiderState = 'falling';
          e.vy = 500;
        } else if (e.spiderState === 'falling') {
          e.y += e.vy * dt;
          if (e.y >= this.groundY - e.h) {
            e.y = this.groundY - e.h;
            e.vy = 0;
            e.spiderState = 'landed';
            this.spawnDustBurst(e.x + e.w / 2, this.groundY, 5);
          }
        }
      } else if (e.kind === 'dark_knight') {
        e.attackCooldown -= dt;
        if (
          e.attackCooldown <= 0 &&
          e.x < this.worldW - 20 &&
          e.x > this.player.x + 340
        ) {
          e.attackCooldown = 3.0;
          e.attackAnim = 1;
          soundEngine.playAirSlash();
          this.projectiles.push({
            id: this.nextId++,
            kind: 'air_slash',
            x: e.x - 24,
            y: this.groundY - 46,
            w: 20,
            h: 32,
            vx: -410,
            vy: 0,
            life: 3.0,
            phase: 0,
          });
        }
      } else if (e.kind === 'dragon') {
        e.y = e.baseY + Math.sin(e.stateTimer * 4 + e.phase) * 16;
        e.attackCooldown -= dt;
        if (
          e.attackCooldown <= 0 &&
          e.x < this.worldW - 50 &&
          e.x > this.player.x + 210
        ) {
          e.attackCooldown = 2.1;
          e.attackAnim = 1;
          soundEngine.playFireball();
          this.projectiles.push({
            id: this.nextId++,
            kind: 'fireball',
            x: e.x - 18,
            y: e.y + 18,
            w: 18,
            h: 18,
            vx: -155,
            vy: 220,
            life: 3.0,
            phase: Math.random() * 4,
          });
        }
      } else if (e.kind === 'ghost') {
        // Irregular drift + transparency determines lethality!
        e.y =
          e.baseY +
          Math.sin(e.stateTimer * 4.2 + e.phase) * 26 +
          Math.sin(e.stateTimer * 8.5) * 8;
        const cycle = Math.sin(e.stateTimer * 2.5 + e.phase);
        e.alpha = 0.56 + cycle * 0.4; // 0.16 .. 0.96
        e.corporeal = e.alpha >= 0.6;
      }

      if (!e.countedDodged && e.x + e.w < this.player.x - 4) {
        e.countedDodged = true;
        this.enemiesDodged += 1;
        this.levelEnemiesDodged += 1;
      }

      if (e.x + e.w < -120) {
        this.enemies.splice(i, 1);
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.kind === 'air_slash') {
        // Move faster than worldSpeed + dark_knight so the slash visibly shoots forward toward the player
        pr.x += (pr.vx - this.worldSpeed) * dt;
      } else {
        pr.x += (pr.vx - this.worldSpeed * 0.48) * dt;
      }
      pr.y += pr.vy * dt;

      if (pr.kind === 'fireball' && pr.y + pr.h >= this.groundY) {
        this.spawnCollectBurst(pr.x, this.groundY - 4, '#27272A');
        const fireX = pr.x - 26;
        const tooCloseToFire = this.obstacles.some(
          (o) => o.kind === 'fire_pit' && Math.abs(o.x - fireX) < 58
        );
        if (!tooCloseToFire && fireX > this.player.x + 95) {
          this.spawnObstacle('fire_pit', fireX);
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.life <= 0 || pr.x + pr.w < -80) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private checkCollisions(): void {
    const px = this.player.x + 7;
    const py = this.player.y + 6;
    const pw = this.player.w - 14;
    const ph = this.player.h - 10;

    // Obstacles
    for (const o of this.obstacles) {
      if (this.aabb(px, py, pw, ph, o.x + 5, o.y + 5, o.w - 10, o.h - 6)) {
        this.triggerDeath();
        return;
      }
    }

    // Enemies
    for (const e of this.enemies) {
      // Ghost transparency rule: non-corporeal ghosts cannot harm the player!
      if (e.kind === 'ghost' && !e.corporeal) continue;

      if (this.aabb(px, py, pw, ph, e.x + 6, e.y + 6, e.w - 12, e.h - 10)) {
        this.triggerDeath();
        return;
      }
    }

    // Closed castle doors in Level 3 block the knight if keys weren't collected
    if (this.level === 3) {
      for (const door of this.doors) {
        if (!door.opened || door.openProgress < 0.72) {
          if (this.aabb(px, py, pw, ph, door.x - 8, this.groundY - 210, 40, 210)) {
            this.triggerDeath();
            return;
          }
        }
      }
    }

    // Projectiles
    for (const pr of this.projectiles) {
      if (this.aabb(px, py, pw, ph, pr.x + 2, pr.y + 2, pr.w - 4, pr.h - 4)) {
        this.triggerDeath();
        return;
      }
    }
  }

  private triggerDeath(): void {
    this.player.dead = true;
    this.screen = 'GAME_OVER';
    this.hitFlash = 1;
    this.hitstopTimer = 0.055;
    this.shakeTimer = 0.32;
    this.shakeIntensity = 12;
    this.player.jumpHeld = false;
    soundEngine.stopMusic();
    soundEngine.playDeath();
    this.saveStats();

    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 200;
      this.particles.push({
        x: this.player.x + this.player.w / 2,
        y: this.player.y + this.player.h / 2,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        size: 3 + Math.random() * 3,
        life: 0.7,
        maxLife: 0.7,
        color: i % 2 === 0 ? '#111111' : '#D4D4D8',
        alpha: 1,
        gravity: 420,
      });
    }

    this.emitHud();
  }

  private aabb(
    ax: number,
    ay: number,
    aw: number,
    ah: number,
    bx: number,
    by: number,
    bw: number,
    bh: number
  ): boolean {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  private spawnDustBurst(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y - 2,
        vx: -80 - Math.random() * 90,
        vy: -25 - Math.random() * 55,
        size: 2.5 + Math.random() * 2.5,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        color: '#52525B',
        alpha: 0.55,
        gravity: 160,
      });
    }
  }

  private spawnCollectBurst(x: number, y: number, color: string): void {
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const spd = 60 + Math.random() * 120;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.5 + Math.random() * 2.5,
        life: 0.55,
        maxLife: 0.55,
        color,
        alpha: 0.95,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.gravity) {
        pt.vy += pt.gravity * dt;
      }
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private updateShakeAndFlash(dt: number): void {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 3.5);
    }
  }

  private draw(): void {
    const scale = this.canvas.width / this.worldW;
    this.ctx.save();
    this.ctx.scale(scale, scale);

    const shakeX =
      this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeIntensity : 0;
    const shakeY =
      this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeIntensity : 0;

    const state: RenderState = {
      worldW: this.worldW,
      worldH: this.worldH,
      groundY: this.groundY,
      scrollX: this.scrollX,
      time: this.time,
      level: this.level,
      levelTime: this.levelTime,
      totalTime: this.totalTime,
      levelEnemiesDodged: this.levelEnemiesDodged,
      enemiesPerLevel: ENEMIES_PER_LEVEL,
      darknessStrength: this.darknessStrength,
      blueFlameTimer: this.blueFlameTimer,
      shakeX,
      shakeY,
      hitFlash: this.hitFlash,
      divineBeamAlpha: this.divineBeamAlpha,
      player: this.player,
      enemies: this.enemies,
      pursuers: this.pursuers,
      obstacles: this.obstacles,
      projectiles: this.projectiles,
      collectibles: this.collectibles,
      doors: this.doors,
      particles: this.particles,
      cutsceneStage: this.cutsceneStage,
      cutsceneTimer: this.cutsceneTimer,
      swordLightRadius: this.swordLightRadius,
      pedestalX: this.pedestalX,
      throneActive: this.level === 4,
      introActive: this.screen === 'INTRO',
      introTimer: this.introTimer,
      introBeat: this.introBeat,
      goddessAlpha: this.goddessAlpha,
      transitionStage: this.transitionStage,
      transitionProgress:
        this.transitionStage === 'none'
          ? 0
          : Math.min(1, this.transitionTimer / this.getTransitionDuration()),
      transitionTitle: this.transitionTitle,
      transitionSubtitle: this.transitionSubtitle,
    };

    this.renderer.render(this.ctx, state);
    this.ctx.restore();
  }

  private emitHudThrottled(dt: number): void {
    this.hudEmitAccumulator += dt;
    if (this.hudEmitAccumulator >= 0.1) {
      this.hudEmitAccumulator = 0;
      this.emitHud();
    }
  }

  public emitHud(): void {
    const levelProg =
      this.level === 4
        ? Math.min(1, this.throneDistance / THRONE_RUN_DISTANCE)
        : Math.min(1, this.levelEnemiesDodged / ENEMIES_PER_LEVEL);
    const totalProg = Math.min(1, (this.level - 1 + levelProg) / 4);
    this.onHudUpdate({
      screen: this.screen,
      level: this.level,
      levelName: LEVEL_TITLES[this.level],
      survivalTime: this.totalTime,
      totalProgress: totalProg,
      levelProgress: levelProg,
      blueFlameTimer: this.blueFlameTimer,
      blueFlamesCollected: this.blueFlamesCollected,
      keysCollected: this.keysCollected,
      keysRequired: 4,
      hasLegendaryKey: this.hasLegendaryKey,
      enemiesDodged: this.enemiesDodged,
      levelEnemiesDodged: this.levelEnemiesDodged,
      enemiesPerLevel: ENEMIES_PER_LEVEL,
      bannerText: this.bannerText,
      bannerSubtext: this.bannerSubtext,
      awakeningLine: this.awakeningLine,
      introSpeaker: this.introSpeaker,
      introLine: this.introLine,
      introBeat: this.introBeat,
      cutsceneHeadline: this.cutsceneHeadline,
      bestTime: Math.max(this.bestTime, this.totalTime),
      victories: this.victories,
      transitioning: this.transitionStage !== 'none',
    });
  }
}
