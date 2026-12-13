export type GameScreenState =
  | 'TITLE'
  | 'INTRO'
  | 'PLAYING'
  | 'PAUSED'
  | 'GAME_OVER'
  | 'CUTSCENE'
  | 'VICTORY';

export type LevelId = 1 | 2 | 3 | 4;

export type EnemyKind =
  | 'orc'
  | 'imp'
  | 'spider'
  | 'dark_knight'
  | 'dragon'
  | 'ghost';

export type ObstacleKind =
  | 'forest_rock'
  | 'barricade'
  | 'medieval_cart'
  | 'burning_cart'
  | 'fire_pit'
  | 'ruin_pillar'
  | 'broken_furniture'
  | 'castle_brazier'
  | 'rubble_pile';

export type CollectibleKind = 'blue_flame' | 'castle_key' | 'legendary_key';

export type ProjectileKind = 'fireball' | 'air_slash';

export interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  grounded: boolean;
  jumpHeld: boolean;
  jumpHoldTimer: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  runCycle: number;
  squashX: number;
  squashY: number;
  awakeningTimer: number;
  dead: boolean;
  deathTimer: number;
  pose: 'sleep' | 'kneel' | 'run' | 'jump' | 'fall' | 'walk_cutscene' | 'pull_sword' | 'raise_sword';
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  baseY: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  phase: number;
  stateTimer: number;
  attackCooldown: number;
  attackAnim: number;
  soundPlayed: boolean;
  countedDodged?: boolean;
  // Spider specific
  spiderState?: 'hanging' | 'telegraph' | 'falling' | 'landed';
  webTopY?: number;
  // Ghost specific
  alpha?: number;
  corporeal?: boolean;
  // Pursuer / direction
  facingRight?: boolean;
  pursuerOffset?: number;
  // Removal / vaporize
  vaporizing?: boolean;
  vaporizeTimer?: number;
}

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number;
  w: number;
  h: number;
  phase: number;
}

export interface Projectile {
  id: number;
  kind: ProjectileKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  life: number;
  phase: number;
}

export interface Collectible {
  id: number;
  kind: CollectibleKind;
  x: number;
  y: number;
  baseY: number;
  r: number;
  phase: number;
  collected: boolean;
}

export interface CastleDoor {
  id: number;
  x: number;
  isLegendary: boolean;
  isEntranceGate?: boolean;
  openProgress: number; // 0 = closed, 1 = open
  opened: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  alpha: number;
  gravity?: number;
}

export interface HudSnapshot {
  screen: GameScreenState;
  level: LevelId;
  levelName: string;
  survivalTime: number;
  totalProgress: number; // 0..1 across 360s
  levelProgress: number; // 0..1 within current level
  blueFlameTimer: number; // > 0 in Level 1 when illuminated
  blueFlamesCollected: number;
  keysCollected: number;
  keysRequired: number;
  hasLegendaryKey: boolean;
  enemiesDodged: number;
  levelEnemiesDodged: number;
  enemiesPerLevel: number;
  bannerText: string | null;
  bannerSubtext: string | null;
  awakeningLine: string | null;
  introSpeaker: string | null;
  introLine: string | null;
  introBeat: number;
  cutsceneHeadline: string | null;
  bestTime: number;
  victories: number;
  transitioning?: boolean;
}
