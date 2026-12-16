/**
 * Gestión de entidades del mundo: generación por nivel, enemigos, perseguidores,
 * obstáculos, proyectiles, llaves, puertas verticales, colisiones y partículas 3D.
 */

import { CONFIG } from './config.js';
import { soundEngine } from './audio.js';

function aabb(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export class EntityManager {
  constructor() {
    this.nextId = 1;
    this.enemies = [];
    this.pursuers = [];
    this.obstacles = [];
    this.projectiles = [];
    this.collectibles = [];
    this.doors = [];
    this.particles = [];
    this.spawnCooldown = 1.1;
    this.flameCooldown = CONFIG.COLLECTIBLES.BLUE_FLAME_COOLDOWN_INITIAL;
    this.nextKeyIndex = 0;
    this.legendaryKeySpawned = false;
    this.transitionGateSpawned = false;
    this.levelEnemiesSpawned = 0;
  }

  clearAll() {
    this.enemies = [];
    this.pursuers = [];
    this.obstacles = [];
    this.projectiles = [];
    this.collectibles = [];
    this.doors = [];
    this.particles = [];
    this.spawnCooldown = 1.1;
    this.flameCooldown = CONFIG.COLLECTIBLES.BLUE_FLAME_COOLDOWN_INITIAL;
    this.nextKeyIndex = 0;
    this.legendaryKeySpawned = false;
    this.transitionGateSpawned = false;
    this.levelEnemiesSpawned = 0;
  }

  clearArenaHazards() {
    this.obstacles = [];
    this.projectiles = [];
    this.collectibles = [];
    this.enemies = [];
    this.doors = [];
    this.spawnCooldown = 0.9;
  }

  getRightmostHazardX() {
    let maxX = -999;
    for (const o of this.obstacles) {
      if (o.x + o.w > maxX) maxX = o.x + o.w;
    }
    for (const e of this.enemies) {
      if (e.x + e.w > maxX) maxX = e.x + e.w;
    }
    return maxX;
  }

  spawnObstacle(kind, x) {
    const spec = CONFIG.OBSTACLES[kind];
    this.obstacles.push({
      id: this.nextId++,
      kind,
      x,
      y: 0,
      w: spec.w,
      h: spec.h,
      phase: Math.random() * Math.PI * 2,
    });
  }

  createEnemy(kind, x) {
    const id = this.nextId++;
    const phase = Math.random() * Math.PI * 2;
    const cfg = CONFIG.ENEMIES[kind];

    if (kind === 'orc') {
      return {
        id, kind, x, y: 0, baseY: 0, w: cfg.w, h: cfg.h,
        vx: cfg.vx, vy: 0, phase, stateTimer: 0,
        attackCooldown: 1.1, attackAnim: 0, soundPlayed: false,
      };
    }

    if (kind === 'imp') {
      const baseY = cfg.minY + Math.random() * cfg.randY;
      return {
        id, kind, x, y: baseY, baseY, w: cfg.w, h: cfg.h,
        vx: cfg.vx, vy: 0, phase, stateTimer: 0,
        attackCooldown: 0, attackAnim: 0, soundPlayed: false,
      };
    }

    if (kind === 'spider') {
      return {
        id, kind, x, y: cfg.hangY, baseY: cfg.hangY, w: cfg.w, h: cfg.h,
        vx: cfg.vx, vy: 0, phase, stateTimer: 0,
        attackCooldown: 0, attackAnim: 0, soundPlayed: false,
        spiderState: 'hanging',
      };
    }

    if (kind === 'dark_knight') {
      return {
        id, kind, x, y: 0, baseY: 0, w: cfg.w, h: cfg.h,
        vx: cfg.vx, vy: 0, phase, stateTimer: 0,
        attackCooldown: cfg.initialAttackCooldown, attackAnim: 0, soundPlayed: false,
      };
    }

    if (kind === 'dragon') {
      const baseY = cfg.minY + Math.random() * cfg.randY;
      return {
        id, kind, x, y: baseY, baseY, w: cfg.w, h: cfg.h,
        vx: cfg.vx, vy: 0, phase, stateTimer: 0,
        attackCooldown: cfg.initialAttackCooldown, attackAnim: 0, soundPlayed: false,
      };
    }

    // ghost (solo aparece en Niveles 3 y 4)
    const baseY = cfg.minY + Math.random() * cfg.randY;
    return {
      id, kind: 'ghost', x, y: baseY, baseY, w: cfg.w, h: cfg.h,
      vx: cfg.vx, vy: 0, phase, stateTimer: 0,
      attackCooldown: 0, attackAnim: 0, soundPlayed: false,
      alpha: 0.5, corporeal: false,
    };
  }

  spawnEnemyTracked(kind, x) {
    this.levelEnemiesSpawned += 1;
    this.enemies.push(this.createEnemy(kind, x));
  }

  spawnThronePursuers(playerX) {
    this.pursuers = CONFIG.PURSUERS.SPECS.map((spec, idx) => {
      const e = this.createEnemy(spec.kind, playerX + spec.offset - 120);
      e.facingRight = true;
      e.pursuerOffset = spec.offset;
      e.phase = idx * 1.1;
      if (spec.kind === 'dragon') {
        e.baseY = 255;
        e.y = e.baseY;
      } else if (spec.kind === 'imp') {
        e.baseY = 108 + (idx % 2) * 42;
        e.y = e.baseY;
      }
      return e;
    });
  }

  updatePursuers(dt, time, player, surgeProgress = 0) {
    const pCfg = CONFIG.PURSUERS;
    for (const p of this.pursuers) {
      p.stateTimer += dt;
      if (p.vaporizing) {
        p.vaporizeTimer = (p.vaporizeTimer || 0) + dt;
        continue;
      }
      const sway = Math.sin(time * 2.5 + p.phase) * pCfg.SWAY_AMPLITUDE;
      const rawTargetX = player.x + (p.pursuerOffset ?? -210) + surgeProgress * 22 + sway;
      // Garantiza que los perseguidores NUNCA alcancen al caballero
      const maxSafeX = player.x - p.w - pCfg.SAFE_GAP_BEHIND_PLAYER;
      const targetX = Math.min(maxSafeX, rawTargetX);
      p.x += (targetX - p.x) * Math.min(1, dt * pCfg.SMOOTHING);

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
        p.y = p.baseY + Math.sin(p.stateTimer * 6.5 + p.phase) * 22 + Math.cos(p.stateTimer * 12) * 8;
      } else if (p.kind === 'dragon') {
        p.y = Math.max(180, Math.min(340, p.baseY + Math.sin(p.stateTimer * 4.2 + p.phase) * 16));
      }
    }
  }

  updateSpawning(dt, ctx) {
    const { level, worldW, worldSpeed, levelEnemiesDodged, throneDistance, thronePedestalSpawned } = ctx;
    const perLevel = CONFIG.LEVELS.ENEMIES_PER_LEVEL;

    // Nivel 1: llamas luminosas para disipar la oscuridad
    if (level === 1 && levelEnemiesDodged < perLevel - 1) {
      this.flameCooldown -= dt;
      if (this.flameCooldown <= 0) {
        this.flameCooldown =
          CONFIG.COLLECTIBLES.BLUE_FLAME_COOLDOWN_MIN +
          Math.random() * CONFIG.COLLECTIBLES.BLUE_FLAME_COOLDOWN_RAND;
        const heightOffset =
          CONFIG.COLLECTIBLES.BLUE_FLAME_MIN_Y +
          Math.random() * CONFIG.COLLECTIBLES.BLUE_FLAME_RAND_Y;
        this.collectibles.push({
          id: this.nextId++,
          kind: 'blue_flame',
          x: worldW + 60,
          y: heightOffset,
          baseY: heightOffset,
          r: CONFIG.COLLECTIBLES.BLUE_FLAME_RADIUS,
          phase: Math.random() * Math.PI * 2,
          collected: false,
        });
      }
    }

    // Nivel 3: llaves del castillo y puertas verticales + llave legendaria
    if (level === 3) {
      const thresholds = CONFIG.LEVELS.KEY_DODGE_THRESHOLDS;
      if (this.nextKeyIndex < thresholds.length && levelEnemiesDodged >= thresholds[this.nextKeyIndex]) {
        this.nextKeyIndex++;
        const keyX = Math.max(worldW + 70, this.getRightmostHazardX() + 170);
        const keyY = CONFIG.COLLECTIBLES.CASTLE_KEY_Y;
        this.spawnCooldown = Math.max(this.spawnCooldown, 0.85);
        this.collectibles.push({
          id: this.nextId++,
          kind: 'castle_key',
          x: keyX,
          y: keyY,
          baseY: keyY,
          r: CONFIG.COLLECTIBLES.CASTLE_KEY_RADIUS,
          phase: Math.random() * Math.PI * 2,
          collected: false,
        });
        this.doors.push({
          id: this.nextId++,
          x: keyX + CONFIG.COLLECTIBLES.CASTLE_KEY_DOOR_OFFSET,
          isLegendary: false,
          isEntranceGate: false,
          openProgress: 0,
          opened: false,
        });
      }

      if (!this.legendaryKeySpawned && levelEnemiesDodged >= perLevel - 2) {
        this.legendaryKeySpawned = true;
        const keyX = Math.max(worldW + 70, this.getRightmostHazardX() + 170);
        const keyY = CONFIG.COLLECTIBLES.LEGENDARY_KEY_Y;
        this.spawnCooldown = Math.max(this.spawnCooldown, 0.85);
        this.collectibles.push({
          id: this.nextId++,
          kind: 'legendary_key',
          x: keyX,
          y: keyY,
          baseY: keyY,
          r: CONFIG.COLLECTIBLES.LEGENDARY_KEY_RADIUS,
          phase: 0,
          collected: false,
        });
        this.doors.push({
          id: this.nextId++,
          x: keyX + CONFIG.COLLECTIBLES.LEGENDARY_KEY_DOOR_OFFSET,
          isLegendary: true,
          isEntranceGate: false,
          openProgress: 0,
          opened: false,
        });
      }
    }

    // Puerta de entrada automática del Nivel 2 hacia el Castillo
    if (level === 2 && levelEnemiesDodged >= perLevel - 1 && !this.transitionGateSpawned) {
      this.transitionGateSpawned = true;
      this.doors.push({
        id: this.nextId++,
        x: worldW + 60,
        isLegendary: false,
        isEntranceGate: true,
        openProgress: 0,
        opened: false,
      });
    }

    const canSpawnMoreEnemies =
      level === 4
        ? !thronePedestalSpawned && throneDistance < CONFIG.LEVELS.THRONE_RUN_DISTANCE - worldW * 0.9
        : this.levelEnemiesSpawned < perLevel;

    this.spawnCooldown -= dt;
    if (this.spawnCooldown <= 0) {
      const difficulty = Math.min(
        1,
        ((level - 1) * perLevel + levelEnemiesDodged) / CONFIG.LEVELS.TOTAL_ENEMIES_GOAL
      );
      const lvlProgress =
        level === 4
          ? Math.min(1, throneDistance / CONFIG.LEVELS.THRONE_RUN_DISTANCE)
          : Math.min(1, levelEnemiesDodged / perLevel);

      const rightmostX = this.getRightmostHazardX();
      const minGap = Math.max(CONFIG.LEVELS.MIN_HAZARD_GAP, worldSpeed * (0.95 - difficulty * 0.14));
      if (
        worldW + 70 - rightmostX < minGap ||
        this.doors.some((d) => Math.abs(d.x - (worldW + 75)) < CONFIG.LEVELS.DOOR_SAFE_MARGIN)
      ) {
        this.spawnCooldown = 0.2;
        return;
      }

      if (!canSpawnMoreEnemies) return;

      this.spawnHazardPattern(level, worldW + 75);

      const baseWait =
        CONFIG.LEVELS.SPAWN_BASE_WAIT[level] - lvlProgress * CONFIG.LEVELS.SPAWN_WAIT_REDUCTION[level];
      this.spawnCooldown = Math.max(
        CONFIG.LEVELS.MIN_SPAWN_WAIT,
        baseWait + Math.random() * CONFIG.LEVELS.SPAWN_RANDOM_EXTRA
      );
    }
  }

  spawnHazardPattern(level, spawnX) {
    const roll = Math.random();

    if (level === 1) {
      // Bosque Tenebroso: rocas, barricadas, orcos, diablillos y arañas (SIN fantasmas)
      if (roll < 0.25) {
        this.spawnObstacle(Math.random() < 0.42 ? 'forest_rock' : 'barricade', spawnX);
      } else if (roll < 0.54) {
        this.spawnEnemyTracked('orc', spawnX);
      } else if (roll < 0.78) {
        this.spawnEnemyTracked('imp', spawnX);
      } else {
        this.spawnEnemyTracked('spider', spawnX);
      }
      return;
    }

    if (level === 2) {
      // La Capital: carros, fuegos, barricadas, orcos, dragones, caballeros oscuros y diablillos (SIN fantasmas NI arañas)
      if (roll < 0.34) {
        const kinds = ['medieval_cart', 'burning_cart', 'fire_pit', 'fire_pit', 'barricade'];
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

    if (level === 4) {
      // Sala del Trono (continuación del castillo): fantasmas, arañas y caballeros oscuros
      if (roll < 0.66) {
        const kinds = ['broken_furniture', 'castle_brazier', 'rubble_pile', 'barricade'];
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

    // Nivel 3: El Castillo (con fantasmas y arañas)
    if (roll < 0.2) {
      const kinds = ['barricade', 'broken_furniture', 'castle_brazier', 'rubble_pile'];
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

  updateObstacles(dt, worldSpeed) {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.x -= worldSpeed * dt;
      if (o.x + o.w < -140) {
        this.obstacles.splice(i, 1);
      }
    }
  }

  updateCollectibles(dt, worldSpeed, player, onCollect) {
    const px = player.x + player.w * 0.5;
    const py = player.y + player.h * 0.5;
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      c.x -= worldSpeed * dt;

      const dist = Math.hypot(c.x - px, c.y - py);
      if (!c.collected && dist < c.r + CONFIG.COLLECTIBLES.PICKUP_EXTRA_RADIUS) {
        c.collected = true;
        onCollect(c);
      }

      if (c.collected || c.x < -80) {
        this.collectibles.splice(i, 1);
      }
    }
  }

  updateDoors(dt, worldSpeed, player, level, state, onConsumeKey) {
    for (let i = this.doors.length - 1; i >= 0; i--) {
      const door = this.doors[i];
      door.x -= worldSpeed * dt;

      const distToPlayer = door.x - (player.x + player.w);
      if (!door.opened && distToPlayer < CONFIG.DOORS.OPEN_DISTANCE) {
        if (door.isEntranceGate || level === 2) {
          door.opened = true;
          soundEngine.playDoorOpen();
        } else if (level === 3) {
          if (door.isLegendary && state.hasLegendaryKey) {
            door.opened = true;
            soundEngine.playDoorOpen();
          } else if (!door.isLegendary && state.availableKeys > 0) {
            onConsumeKey();
            door.opened = true;
            soundEngine.playDoorOpen();
          }
        }
      }

      if (door.opened && door.openProgress < 1) {
        door.openProgress = Math.min(1, door.openProgress + dt * CONFIG.DOORS.OPEN_SPEED);
      }

      if (door.x < -180) {
        this.doors.splice(i, 1);
      }
    }
  }

  updateEnemies(dt, worldSpeed, worldW, player, onEnemyDodged) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.stateTimer += dt;
      e.x -= (worldSpeed - e.vx) * dt;

      if (!e.soundPlayed && e.x < worldW - 40) {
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
        if (e.attackCooldown <= 0 && e.x < player.x + 260) {
          e.attackCooldown = CONFIG.ENEMIES.orc.attackCooldown;
          e.attackAnim = 1;
        }
      } else if (e.kind === 'imp') {
        e.y = e.baseY + Math.sin(e.stateTimer * 6.5 + e.phase) * 28 + Math.cos(e.stateTimer * 13) * 10;
      } else if (e.kind === 'spider') {
        const spCfg = CONFIG.ENEMIES.spider;
        const dx = e.x - (player.x + player.w);
        if (e.spiderState === 'hanging' && dx < spCfg.triggerDistance) {
          e.spiderState = 'telegraph';
          e.stateTimer = 0;
          soundEngine.playSpiderClick();
        } else if (e.spiderState === 'telegraph' && e.stateTimer >= spCfg.telegraphTime) {
          e.spiderState = 'falling';
          e.vy = -spCfg.fallSpeed;
        } else if (e.spiderState === 'falling') {
          e.y += e.vy * dt;
          if (e.y <= 0) {
            e.y = 0;
            e.vy = 0;
            e.spiderState = 'landed';
            this.spawnDustBurst(e.x + e.w * 0.5, 0, 5);
          }
        }
      } else if (e.kind === 'dark_knight') {
        const dkCfg = CONFIG.ENEMIES.dark_knight;
        e.attackCooldown -= dt;
        if (e.attackCooldown <= 0 && e.x < worldW - 20 && e.x > player.x + dkCfg.minFireDistance) {
          e.attackCooldown = dkCfg.repeatAttackCooldown;
          e.attackAnim = 1;
          soundEngine.playAirSlash();
          this.projectiles.push({
            id: this.nextId++,
            kind: 'air_slash',
            x: e.x - 24,
            y: dkCfg.slashY,
            w: dkCfg.slashW,
            h: dkCfg.slashH,
            vx: dkCfg.slashSpeed,
            vy: 0,
            life: 3.0,
            phase: 0,
          });
        }
      } else if (e.kind === 'dragon') {
        const drCfg = CONFIG.ENEMIES.dragon;
        e.y = e.baseY + Math.sin(e.stateTimer * 4 + e.phase) * 16;
        e.attackCooldown -= dt;
        if (e.attackCooldown <= 0 && e.x < worldW - 50 && e.x > player.x + drCfg.minFireDistance) {
          e.attackCooldown = drCfg.repeatAttackCooldown;
          e.attackAnim = 1;
          soundEngine.playFireball();
          this.projectiles.push({
            id: this.nextId++,
            kind: 'fireball',
            x: e.x - 18,
            y: e.y - 10,
            w: drCfg.fireballSize,
            h: drCfg.fireballSize,
            vx: drCfg.fireballVx,
            vy: drCfg.fireballVy,
            life: 3.0,
            phase: Math.random() * 4,
          });
        }
      } else if (e.kind === 'ghost') {
        const ghCfg = CONFIG.ENEMIES.ghost;
        e.y = e.baseY + Math.sin(e.stateTimer * 4.2 + e.phase) * 26 + Math.sin(e.stateTimer * 8.5) * 8;
        const cycle = Math.sin(e.stateTimer * ghCfg.cycleSpeed + e.phase);
        e.alpha = ghCfg.alphaCenter + cycle * ghCfg.alphaAmplitude;
        e.corporeal = e.alpha >= ghCfg.corporealThreshold;
      }

      if (!e.countedDodged && e.x + e.w < player.x - 4) {
        e.countedDodged = true;
        onEnemyDodged();
      }

      if (e.x + e.w < -140) {
        this.enemies.splice(i, 1);
      }
    }
  }

  updateProjectiles(dt, worldSpeed, player) {
    const drCfg = CONFIG.ENEMIES.dragon;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.kind === 'air_slash') {
        // El rayo avanza más rápido que el mundo para poder saltarlo y luego al caballero
        pr.x += (pr.vx - worldSpeed) * dt;
      } else {
        pr.x += (pr.vx - worldSpeed * 0.48) * dt;
      }
      pr.y += pr.vy * dt;

      // El fuego del dragón deja una hoguera en el suelo al impactar
      if (pr.kind === 'fireball' && pr.y <= 0) {
        this.spawnBurst(pr.x, 8, 0xff7b1c, 12, 110);
        const fireX = pr.x - 26;
        const tooCloseToFire = this.obstacles.some(
          (o) => o.kind === 'fire_pit' && Math.abs(o.x - fireX) < drCfg.fireMinGapFromFire
        );
        if (!tooCloseToFire && fireX > player.x + drCfg.fireSafeDistanceFromPlayer) {
          this.spawnObstacle('fire_pit', fireX);
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.life <= 0 || pr.x + pr.w < -100) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  checkCollisions(player, level) {
    const cfg = CONFIG.PLAYER;
    const px = player.x + cfg.HITBOX_PAD_X;
    const py = player.y + cfg.HITBOX_PAD_Y_BOTTOM;
    const pw = player.w - cfg.HITBOX_PAD_X * 2;
    const ph = player.h - (cfg.HITBOX_PAD_Y_TOP + cfg.HITBOX_PAD_Y_BOTTOM);

    for (const o of this.obstacles) {
      if (aabb(px, py, pw, ph, o.x + 5, o.y + 2, o.w - 10, o.h - 6)) {
        return true;
      }
    }

    for (const e of this.enemies) {
      // Regla de fantasmas: transparentes son seguros; sólidos son letales
      if (e.kind === 'ghost' && !e.corporeal) continue;
      if (aabb(px, py, pw, ph, e.x + 6, e.y + 4, e.w - 12, e.h - 10)) {
        return true;
      }
    }

    if (level === 3) {
      for (const door of this.doors) {
        if (!door.opened || door.openProgress < CONFIG.DOORS.PASSABLE_PROGRESS) {
          if (aabb(px, py, pw, ph, door.x - 8, 0, CONFIG.DOORS.WIDTH, CONFIG.DOORS.HEIGHT)) {
            return true;
          }
        }
      }
    }

    for (const pr of this.projectiles) {
      if (aabb(px, py, pw, ph, pr.x + 2, pr.y + 2, pr.w - 4, pr.h - 4)) {
        return true;
      }
    }
    return false;
  }

  spawnDustBurst(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + 4,
        z: (Math.random() - 0.5) * 18,
        vx: -80 - Math.random() * 90,
        vy: 30 + Math.random() * 55,
        vz: (Math.random() - 0.5) * 28,
        size: 0.08 + Math.random() * 0.08,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        color: 0x625d56,
        gravity: 220,
      });
    }
  }

  spawnBurst(x, y, colorHex, count = 16, speed = 130) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        z: (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + 30,
        vz: (Math.random() - 0.5) * 45,
        size: 0.08 + Math.random() * 0.09,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
        color: colorHex,
        gravity: 160,
      });
    }
  }

  spawnAmbientMote(x, y, colorHex = 0xffffff, vy = -22, life = 1.4) {
    this.particles.push({
      x,
      y,
      z: (Math.random() - 0.5) * 35,
      vx: (Math.random() - 0.5) * 14,
      vy,
      vz: (Math.random() - 0.5) * 10,
      size: 0.055 + Math.random() * 0.05,
      life,
      maxLife: life,
      color: colorHex,
      gravity: 0,
    });
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      if (pt.gravity) {
        pt.vy -= pt.gravity * dt;
      }
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }
}
