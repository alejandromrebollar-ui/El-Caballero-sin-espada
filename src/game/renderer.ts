import {
  CastleDoor,
  Collectible,
  Enemy,
  LevelId,
  Obstacle,
  Particle,
  Player,
  Projectile,
} from './types';

export interface RenderState {
  worldW: number;
  worldH: number;
  groundY: number;
  scrollX: number;
  time: number;
  level: LevelId;
  levelTime: number;
  totalTime: number;
  levelEnemiesDodged: number;
  enemiesPerLevel: number;
  darknessStrength: number;
  blueFlameTimer: number;
  shakeX: number;
  shakeY: number;
  hitFlash: number;
  divineBeamAlpha: number;
  player: Player;
  enemies: Enemy[];
  obstacles: Obstacle[];
  projectiles: Projectile[];
  collectibles: Collectible[];
  doors: CastleDoor[];
  particles: Particle[];
  cutsceneStage: 'none' | 'approach' | 'extract' | 'purge' | 'raise';
  cutsceneTimer: number;
  swordLightRadius: number;
  pedestalX: number;
  introActive: boolean;
  introTimer: number;
  introBeat: number;
  goddessAlpha: number;
  pursuers: Enemy[];
  throneActive: boolean;
  transitionStage: 'none' | 'cover' | 'hold' | 'reveal';
  transitionProgress: number;
  transitionTitle: string | null;
  transitionSubtitle: string | null;
}

export class GameRenderer {
  private darknessCanvas: HTMLCanvasElement;
  private darknessCtx: CanvasRenderingContext2D;
  private hazeCanvas: HTMLCanvasElement;
  private hazeCtx: CanvasRenderingContext2D;

  constructor() {
    this.darknessCanvas = document.createElement('canvas');
    this.darknessCanvas.width = 640;
    this.darknessCanvas.height = 360;
    this.darknessCtx = this.darknessCanvas.getContext('2d')!;

    this.hazeCanvas = document.createElement('canvas');
    this.hazeCanvas.width = 640;
    this.hazeCanvas.height = 300;
    this.hazeCtx = this.hazeCanvas.getContext('2d')!;
  }

  public render(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { worldW, worldH, groundY, shakeX, shakeY } = state;

    const halfW = Math.max(1, Math.ceil(worldW * 0.5));
    const halfH = Math.max(1, Math.ceil(worldH * 0.5));
    if (this.darknessCanvas.width !== halfW || this.darknessCanvas.height !== halfH) {
      this.darknessCanvas.width = halfW;
      this.darknessCanvas.height = halfH;
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    if (state.introActive) {
      this.drawIntroScene(ctx, state);
      ctx.restore();
      return;
    }

    // 1. White-paper sky & black-ink parallax layers
    this.drawBackground(ctx, state);

    // 2. Ground & ink-hatched path
    this.drawGround(ctx, state);

    // 3. Doors / Gates & Sanctuary Pedestal
    for (const door of state.doors) {
      this.drawCastleDoor(ctx, door, groundY, state.time);
    }

    if (
      state.cutsceneStage !== 'none' ||
      (state.level === 4 && state.pedestalX < state.worldW + 180)
    ) {
      this.drawSanctuaryPedestal(ctx, state);
    }

    // 4. Obstacles (including Barricades)
    for (const obs of state.obstacles) {
      this.drawObstacle(ctx, obs, state.time);
    }

    // 5. Collectibles
    for (const col of state.collectibles) {
      if (!col.collected) {
        this.drawCollectible(ctx, col, state.time);
      }
    }

    // 6. Pursuing Horde & Forward Enemies
    for (const pursuer of state.pursuers) {
      this.drawEnemy(ctx, pursuer, state.time);
    }
    for (const enemy of state.enemies) {
      this.drawEnemy(ctx, enemy, state.time);
    }

    // 7. Projectiles
    for (const proj of state.projectiles) {
      this.drawProjectile(ctx, proj, state.time);
    }

    // 8. Player Knight
    this.drawPlayer(ctx, state.player, state.time);

    // 9. Particles
    this.drawParticles(ctx, state.particles);

    // 10. Divine awakening beam
    if (state.divineBeamAlpha > 0.01) {
      this.drawDivineBeam(ctx, state.player, groundY, state.divineBeamAlpha);
    }

    // 11. Level 1 Ink Darkness Veil + Glowing White Eyes
    if (state.darknessStrength > 0.01) {
      this.drawDarknessMask(ctx, state);
      this.drawEnemyEyesInDarkness(ctx, state);
    }

    // 12. Cutscene Sword Light Purge Blast
    if (state.swordLightRadius > 1) {
      this.drawSwordLightPurge(ctx, state);
    }

    // 13. Stark ink impact flash on death
    if (state.hitFlash > 0.01) {
      ctx.fillStyle = `rgba(12, 12, 12, ${state.hitFlash * 0.45})`;
      ctx.fillRect(-20, -20, worldW + 40, worldH + 40);
    }

    ctx.restore();

    // 14. Full-screen left-to-right black wipe level transition (unaffected by shake)
    if (state.transitionStage !== 'none') {
      this.drawLevelTransition(ctx, state);
    }
  }

  private drawBackground(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { worldW, worldH, groundY, scrollX, level, levelEnemiesDodged, enemiesPerLevel, time } =
      state;

    const toCapital =
      level === 1 && levelEnemiesDodged >= enemiesPerLevel - 2
        ? Math.min(1, (levelEnemiesDodged - (enemiesPerLevel - 2)) / 2)
        : level >= 2
          ? 1
          : 0;
    const toCastle =
      level === 2 && levelEnemiesDodged >= enemiesPerLevel - 2
        ? Math.min(1, (levelEnemiesDodged - (enemiesPerLevel - 2)) / 2)
        : level === 3
          ? 1
          : 0;

    // White / warm paper sky with subtle monochrome ink wash
    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    if (level === 1 && toCapital < 1) {
      skyGrad.addColorStop(0, this.lerpHex('#FAF8F2', '#F0EDE5', toCapital));
      skyGrad.addColorStop(0.65, this.lerpHex('#F2EFE6', '#DFDBD0', toCapital));
      skyGrad.addColorStop(1, this.lerpHex('#E6E2D6', '#CECAC0', toCapital));
    } else if (level === 2 && toCastle < 1) {
      skyGrad.addColorStop(0, this.lerpHex('#F0EDE5', '#E8E5DC', toCastle));
      skyGrad.addColorStop(0.65, this.lerpHex('#DFDBD0', '#D4D0C6', toCastle));
      skyGrad.addColorStop(1, this.lerpHex('#CECAC0', '#C2BEB3', toCastle));
    } else {
      skyGrad.addColorStop(0, '#E8E5DC');
      skyGrad.addColorStop(0.6, '#D9D5CA');
      skyGrad.addColorStop(1, '#C7C3B8');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, worldW, groundY);

    // Subtle paper grain crosshatch strokes in sky (batched into one path)
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.045)';
    ctx.lineWidth = 1;
    const grainStep = 140;
    const gStart = Math.floor((scrollX * 0.08) / grainStep);
    const gCount = Math.ceil(worldW / grainStep) + 2;
    ctx.beginPath();
    for (let i = 0; i < gCount; i++) {
      const gx = (gStart + i) * grainStep - scrollX * 0.08;
      const gy = 42 + ((i * 37) % 90);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 34, gy);
    }
    ctx.stroke();

    // Ink-outlined Moon in Level 1
    if (level === 1) {
      const moonX = worldW * 0.78;
      const moonY = groundY * 0.22;
      ctx.save();
      ctx.globalAlpha = 1 - toCapital;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Craters ink sketch
      ctx.strokeStyle = 'rgba(24, 24, 27, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(moonX - 8, moonY - 5, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(moonX + 9, moonY + 7, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (level === 1) {
      this.drawForestLayer(
        ctx,
        worldW,
        groundY,
        scrollX * 0.12,
        'rgba(39, 39, 42, 0.26)',
        130,
        215,
        1 - toCapital * 0.7
      );
      this.drawForestLayer(
        ctx,
        worldW,
        groundY,
        scrollX * 0.28,
        '#18181B',
        95,
        265,
        1 - toCapital * 0.85
      );
      // Ink wash mist wisps
      ctx.fillStyle = `rgba(24, 24, 27, ${0.06 * (1 - toCapital)})`;
      for (let i = 0; i < 5; i++) {
        const mx = ((i * 340 - scrollX * 0.18) % (worldW + 400)) - 200;
        const my = groundY - 45 - (i % 2) * 35 + Math.sin(time * 0.7 + i) * 8;
        ctx.beginPath();
        ctx.ellipse(mx, my, 210, 28, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (toCapital > 0.05) {
        this.drawMountainsLayer(ctx, worldW, groundY, scrollX * 0.06, toCapital);
        this.drawCityWallLayer(ctx, worldW, groundY, scrollX * 0.14, toCapital);
        this.drawRuinedCityLayer(ctx, worldW, groundY, scrollX * 0.25, toCapital, time);
      }
    } else if (level === 2) {
      this.drawDistantDistortedCapital(
        ctx,
        worldW,
        groundY,
        scrollX,
        time,
        1 - toCastle * 0.65
      );
      if (toCastle > 0.05) {
        this.drawCastleInteriorLayer(ctx, worldW, groundY, scrollX * 0.35, toCastle, time);
      }
    } else if (level === 3) {
      this.drawCastleInteriorLayer(ctx, worldW, groundY, scrollX * 0.28, 1, time);
    } else {
      this.drawThroneRoomLayer(ctx, worldW, groundY, scrollX * 0.28, time);
    }

    // Below-ground paper fill
    ctx.fillStyle = '#F5F2EA';
    ctx.fillRect(0, groundY, worldW, worldH - groundY);
  }

  private drawForestLayer(
    ctx: CanvasRenderingContext2D,
    worldW: number,
    groundY: number,
    offset: number,
    color: string,
    spacing: number,
    height: number,
    alpha: number
  ): void {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.5;
    const count = Math.ceil(worldW / spacing) + 3;
    const startIdx = Math.floor(offset / spacing);
    for (let i = -1; i < count; i++) {
      const idx = startIdx + i;
      const x = idx * spacing - offset;
      const hVar = height + ((Math.abs(idx * 73) % 55) - 20);
      const trunkW = 16 + (Math.abs(idx * 17) % 12);

      ctx.fillRect(x - trunkW / 2, groundY - hVar, trunkW, hVar);

      // Inked canopy & gnarled limbs
      ctx.beginPath();
      ctx.moveTo(x - trunkW * 2.8, groundY - hVar * 0.55);
      ctx.lineTo(x, groundY - hVar * 1.15);
      ctx.lineTo(x + trunkW * 2.8, groundY - hVar * 0.55);
      ctx.lineTo(x + trunkW * 1.9, groundY - hVar * 0.3);
      ctx.lineTo(x - trunkW * 1.9, groundY - hVar * 0.3);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x, groundY - hVar * 0.72);
      ctx.lineTo(x + (idx % 2 === 0 ? 48 : -48), groundY - hVar * 0.96);
      ctx.lineTo(x + (idx % 2 === 0 ? 42 : -42), groundY - hVar * 0.88);
      ctx.lineTo(x, groundY - hVar * 0.65);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawDistantDistortedCapital(
    ctx: CanvasRenderingContext2D,
    worldW: number,
    groundY: number,
    scrollX: number,
    time: number,
    alpha: number
  ): void {
    if (alpha <= 0.01) return;

    // Fast hardware-friendly optical blur via low-res offscreen canvas (no heavy per-frame ctx.filter!)
    const blurScale = 0.22;
    const lowW = Math.max(1, Math.ceil(worldW * blurScale));
    const lowH = Math.max(1, Math.ceil(groundY * blurScale));
    if (this.hazeCanvas.width !== lowW || this.hazeCanvas.height !== lowH) {
      this.hazeCanvas.width = lowW;
      this.hazeCanvas.height = lowH;
    }

    const hCtx = this.hazeCtx;
    hCtx.save();
    hCtx.clearRect(0, 0, lowW, lowH);
    hCtx.imageSmoothingEnabled = true;
    hCtx.scale(blurScale, blurScale);

    // 1. Far-off rounded mountains (very slow parallax)
    this.drawMountainsLayer(hCtx, worldW, groundY, scrollX * 0.032, 0.52);

    // Soft atmospheric mist separating mountains from the fortified city wall
    const mist1 = hCtx.createLinearGradient(0, groundY - 290, 0, groundY);
    mist1.addColorStop(0, 'rgba(232, 229, 220, 0)');
    mist1.addColorStop(0.55, 'rgba(230, 226, 217, 0.34)');
    mist1.addColorStop(1, 'rgba(220, 216, 206, 0.52)');
    hCtx.fillStyle = mist1;
    hCtx.fillRect(0, groundY - 290, worldW, 290);

    // 2. Fortified city wall with tall towers sitting cleanly between mountains & buildings
    hCtx.save();
    hCtx.translate(0, groundY);
    hCtx.scale(1, 0.96);
    hCtx.translate(0, -groundY);
    this.drawCityWallLayer(hCtx, worldW, groundY, scrollX * 0.075, 0.72);
    hCtx.restore();

    // Soft veil between the wall/towers and the burning medieval houses
    const mist2 = hCtx.createLinearGradient(0, groundY - 190, 0, groundY);
    mist2.addColorStop(0, 'rgba(226, 222, 212, 0)');
    mist2.addColorStop(0.65, 'rgba(220, 216, 206, 0.24)');
    mist2.addColorStop(1, 'rgba(212, 208, 198, 0.44)');
    hCtx.fillStyle = mist2;
    hCtx.fillRect(0, groundY - 190, worldW, 190);

    // 3. Out-of-focus distant burning buildings in front of the wall
    hCtx.save();
    hCtx.translate(0, groundY);
    hCtx.scale(1, 0.84);
    hCtx.translate(0, -groundY);
    this.drawRuinedCityLayer(hCtx, worldW, groundY, scrollX * 0.14, 0.76, time);
    hCtx.restore();

    // Gentle low haze blending the blurred city into the playable road
    const mist3 = hCtx.createLinearGradient(0, groundY - 90, 0, groundY);
    mist3.addColorStop(0, 'rgba(220, 216, 206, 0)');
    mist3.addColorStop(1, 'rgba(214, 210, 200, 0.48)');
    hCtx.fillStyle = mist3;
    hCtx.fillRect(0, groundY - 90, worldW, 90);

    hCtx.restore();

    // Smoothly upscale the low-res canvas for instant, buttery-smooth natural blur on every device
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.hazeCanvas, 0, 0, lowW, lowH, 0, 0, worldW, groundY);

    // Subtle drifting ash/smoke ribbons across the sky
    ctx.fillStyle = 'rgba(235, 232, 224, 0.18)';
    for (let i = 0; i < 4; i++) {
      const mx = ((i * 390 - scrollX * 0.09) % (worldW + 460)) - 230;
      const my = groundY - 62 - (i % 2) * 48 + Math.sin(time * 0.8 + i * 1.7) * 6;
      ctx.beginPath();
      ctx.ellipse(mx, my, 240, 28, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawMountainsLayer(
    ctx: CanvasRenderingContext2D,
    worldW: number,
    groundY: number,
    offset: number,
    alpha: number
  ): void {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const spacing = 290;
    const count = Math.ceil(worldW / spacing) + 3;
    const startIdx = Math.floor(offset / spacing);

    for (let i = -1; i < count; i++) {
      const idx = startIdx + i;
      const x = idx * spacing - offset;
      const peakH = 220 + (Math.abs(idx * 47) % 85);
      const halfW = 240 + (Math.abs(idx * 29) % 80);

      // Smooth rounded mountain silhouette (broad gentle crest, not pointed)
      ctx.fillStyle = '#D6D2C7';
      ctx.strokeStyle = '#52525B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - halfW, groundY);
      ctx.bezierCurveTo(
        x - halfW * 0.62,
        groundY - peakH * 0.92,
        x - halfW * 0.28,
        groundY - peakH,
        x,
        groundY - peakH
      );
      ctx.bezierCurveTo(
        x + halfW * 0.3,
        groundY - peakH,
        x + halfW * 0.66,
        groundY - peakH * 0.88,
        x + halfW,
        groundY
      );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Soft shaded slope along the right flank following the rounded curve
      ctx.fillStyle = 'rgba(24, 24, 27, 0.12)';
      ctx.beginPath();
      ctx.moveTo(x, groundY - peakH);
      ctx.bezierCurveTo(
        x + halfW * 0.3,
        groundY - peakH,
        x + halfW * 0.66,
        groundY - peakH * 0.88,
        x + halfW,
        groundY
      );
      ctx.lineTo(x + halfW * 0.08, groundY);
      ctx.quadraticCurveTo(x - 12, groundY - peakH * 0.56, x, groundY - peakH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawCityWallLayer(
    ctx: CanvasRenderingContext2D,
    worldW: number,
    groundY: number,
    offset: number,
    alpha: number
  ): void {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const wallH = 112;
    const segW = 240;
    const count = Math.ceil(worldW / segW) + 3;
    const startIdx = Math.floor(offset / segW);

    for (let i = -1; i < count; i++) {
      const idx = startIdx + i;
      const x = idx * segW - offset;

      // Stone city wall curtain
      ctx.fillStyle = '#C6C2B7';
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 1.8;
      ctx.fillRect(x, groundY - wallH, segW + 1, wallH);
      ctx.strokeRect(x, groundY - wallH, segW + 1, wallH);

      // Battlements (almenas) along top of wall
      for (let b = 0; b < 6; b++) {
        const bx = x + b * 40;
        if ((idx + b) % 7 === 0) continue; // Occasional broken battlement from siege
        ctx.fillStyle = '#BEB9AD';
        ctx.fillRect(bx + 4, groundY - wallH - 16, 22, 16);
        ctx.strokeRect(bx + 4, groundY - wallH - 16, 22, 16);
      }

      // Masonry lines
      ctx.strokeStyle = 'rgba(24, 24, 27, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, groundY - wallH * 0.65);
      ctx.lineTo(x + segW, groundY - wallH * 0.65);
      ctx.moveTo(x, groundY - wallH * 0.35);
      ctx.lineTo(x + segW, groundY - wallH * 0.35);
      ctx.stroke();

      // Periodic fortified watchtower standing tall above the wall
      if (Math.abs(idx) % 2 === 0) {
        const tw = 66;
        const th = 198;
        ctx.fillStyle = '#B8B3A7';
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = 2;
        ctx.fillRect(x + 12, groundY - th, tw, th);
        ctx.strokeRect(x + 12, groundY - th, tw, th);
        // Subtle shadow side on tower
        ctx.fillStyle = 'rgba(24, 24, 27, 0.12)';
        ctx.fillRect(x + 56, groundY - th, 22, th);
        // Tower battlements
        ctx.fillStyle = '#B8B3A7';
        ctx.fillRect(x + 8, groundY - th - 14, 16, 14);
        ctx.strokeRect(x + 8, groundY - th - 14, 16, 14);
        ctx.fillRect(x + 37, groundY - th - 14, 16, 14);
        ctx.strokeRect(x + 37, groundY - th - 14, 16, 14);
        ctx.fillRect(x + 66, groundY - th - 14, 16, 14);
        ctx.strokeRect(x + 66, groundY - th - 14, 16, 14);
        // Arrow slits
        ctx.fillStyle = '#18181B';
        ctx.fillRect(x + 42, groundY - th + 32, 6, 22);
        ctx.fillRect(x + 42, groundY - th + 82, 6, 18);
      }
    }
    ctx.restore();
  }

  private drawRuinedCityLayer(
    ctx: CanvasRenderingContext2D,
    worldW: number,
    groundY: number,
    offset: number,
    alpha: number,
    time: number
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    const spacing = 195;
    const count = Math.ceil(worldW / spacing) + 3;
    const startIdx = Math.floor(offset / spacing);
    for (let i = -1; i < count; i++) {
      const idx = startIdx + i;
      const x = idx * spacing - offset;
      const w = 104 + (Math.abs(idx * 37) % 44);
      const wallH = 68 + (Math.abs(idx * 53) % 34);
      const roofH = 44 + (Math.abs(idx * 29) % 24);
      const isBurned = Math.abs(idx) % 3 === 1;

      // Medieval cottage / timber-framed house body
      ctx.fillStyle = '#DFDBD0';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2;
      ctx.fillRect(x, groundY - wallH, w, wallH);
      ctx.strokeRect(x, groundY - wallH, w, wallH);

      // Timber-framing beams (entramado medieval)
      ctx.strokeStyle = '#27272A';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x + 6, groundY - wallH);
      ctx.lineTo(x + 6, groundY);
      ctx.moveTo(x + w - 6, groundY - wallH);
      ctx.lineTo(x + w - 6, groundY);
      ctx.moveTo(x, groundY - wallH * 0.52);
      ctx.lineTo(x + w, groundY - wallH * 0.52);
      // Cross timber X-brace
      ctx.moveTo(x + 6, groundY - wallH);
      ctx.lineTo(x + w * 0.45, groundY - wallH * 0.52);
      ctx.moveTo(x + w * 0.45, groundY - wallH);
      ctx.lineTo(x + 6, groundY - wallH * 0.52);
      ctx.stroke();

      // Stone chimney
      ctx.fillStyle = '#A1A1AA';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 1.8;
      ctx.fillRect(x + w * 0.72, groundY - wallH - roofH * 0.85, 14, roofH * 0.75);
      ctx.strokeRect(x + w * 0.72, groundY - wallH - roofH * 0.85, 14, roofH * 0.75);

      // Pitched medieval gable roof (steep triangle, some partially damaged)
      ctx.fillStyle = '#3F3F46';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 10, groundY - wallH + 4);
      if (isBurned) {
        ctx.lineTo(x + w * 0.38, groundY - wallH - roofH * 0.88);
        ctx.lineTo(x + w * 0.55, groundY - wallH - roofH * 0.45);
        ctx.lineTo(x + w * 0.78, groundY - wallH - roofH * 0.68);
      } else {
        ctx.lineTo(x + w * 0.5, groundY - wallH - roofH);
      }
      ctx.lineTo(x + w + 10, groundY - wallH + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Arched medieval wooden door
      ctx.fillStyle = '#27272A';
      ctx.beginPath();
      ctx.arc(x + w * 0.3, groundY - 22, 10, Math.PI, 0);
      ctx.lineTo(x + w * 0.3 + 10, groundY);
      ctx.lineTo(x + w * 0.3 - 10, groundY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Shuttered cottage window (flickering white flame inside if burning)
      const flicker = 0.7 + Math.sin(time * 8 + idx) * 0.3;
      ctx.fillStyle = isBurned ? `rgba(255, 255, 255, ${0.9 * flicker})` : '#18181B';
      ctx.fillRect(x + w * 0.62, groundY - wallH * 0.76, 14, 16);
      ctx.strokeRect(x + w * 0.62, groundY - wallH * 0.76, 14, 16);

      if (isBurned) {
        this.drawFlameCluster(ctx, x + w * 0.5, groundY - wallH - roofH * 0.35, 32, time + idx);
      }
    }
    ctx.restore();
  }

  private drawRuinedCityForeground(
    ctx: CanvasRenderingContext2D,
    worldW: number,
    groundY: number,
    offset: number,
    alpha: number,
    time: number
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    const spacing = 310;
    const count = Math.ceil(worldW / spacing) + 3;
    const startIdx = Math.floor(offset / spacing);
    for (let i = -1; i < count; i++) {
      const idx = startIdx + i;
      const x = idx * spacing - offset;
      const w = 92;
      const h = 48 + (Math.abs(idx * 43) % 26);

      // Low ruined stone cottage fence / charred cottage corner
      ctx.fillStyle = '#D4D0C5';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, groundY);
      ctx.lineTo(x, groundY - h);
      ctx.lineTo(x + w * 0.35, groundY - h + 10);
      ctx.lineTo(x + w * 0.65, groundY - h * 0.72);
      ctx.lineTo(x + w, groundY - h * 0.55);
      ctx.lineTo(x + w, groundY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ink-outlined flame atop ruin
      this.drawFlameCluster(ctx, x + 36, groundY - h * 0.8, 28, time + idx * 1.3);
    }
    ctx.restore();
  }

  private drawCastleInteriorLayer(
    ctx: CanvasRenderingContext2D,
    worldW: number,
    groundY: number,
    offset: number,
    alpha: number,
    time: number
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#EBE8DF';
    ctx.fillRect(0, 0, worldW, groundY);

    const spacing = 260;
    const count = Math.ceil(worldW / spacing) + 3;
    const startIdx = Math.floor(offset / spacing);
    for (let i = -1; i < count; i++) {
      const idx = startIdx + i;
      const x = idx * spacing - offset;

      // Stone pillar in crisp black ink
      ctx.fillStyle = '#D4D0C5';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2;
      ctx.fillRect(x, 0, 44, groundY);
      ctx.strokeRect(x, 0, 44, groundY);
      ctx.fillStyle = '#A1A1AA';
      ctx.fillRect(x + 30, 0, 14, groundY);

      // Gothic arched window letting in pure white light
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#111111';
      ctx.beginPath();
      ctx.moveTo(x + 68, groundY - 60);
      ctx.lineTo(x + 68, 145);
      ctx.quadraticCurveTo(x + 132, 75, x + 196, 145);
      ctx.lineTo(x + 196, groundY - 60);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Stained-glass diagonal leadwork behind the sword
      const cx = x + 132;
      const winBottom = groundY - 60;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x + 68, winBottom);
      ctx.lineTo(x + 68, 145);
      ctx.quadraticCurveTo(cx, 75, x + 196, 145);
      ctx.lineTo(x + 196, winBottom);
      ctx.closePath();
      ctx.clip();

      ctx.strokeStyle = 'rgba(24, 24, 27, 0.32)';
      ctx.lineWidth = 1.5;
      for (let py = 185; py < winBottom; py += 72) {
        ctx.beginPath();
        ctx.moveTo(x + 68, py);
        ctx.lineTo(cx, py - 42);
        ctx.lineTo(x + 196, py);
        ctx.stroke();
      }

      // Stained-glass Sword Motif (Espada)
      const tipY = 128;
      const shoulderY = 166;
      const guardY = Math.min(winBottom - 95, 336);
      const pommelY = guardY + 56;

      // Left blade facet (light ink)
      ctx.fillStyle = '#E4E4E7';
      ctx.beginPath();
      ctx.moveTo(cx, tipY);
      ctx.lineTo(cx - 11, shoulderY);
      ctx.lineTo(cx - 13, guardY);
      ctx.lineTo(cx, guardY);
      ctx.closePath();
      ctx.fill();

      // Right blade facet (shaded ink)
      ctx.fillStyle = '#A1A1AA';
      ctx.beginPath();
      ctx.moveTo(cx, tipY);
      ctx.lineTo(cx + 11, shoulderY);
      ctx.lineTo(cx + 13, guardY);
      ctx.lineTo(cx, guardY);
      ctx.closePath();
      ctx.fill();

      // Crisp blade outline & central fuller
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, tipY);
      ctx.lineTo(cx + 11, shoulderY);
      ctx.lineTo(cx + 13, guardY);
      ctx.lineTo(cx - 13, guardY);
      ctx.lineTo(cx - 11, shoulderY);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, tipY + 14);
      ctx.lineTo(cx, guardY - 4);
      ctx.stroke();

      // Flared curved medieval crossguard
      ctx.fillStyle = '#18181B';
      ctx.beginPath();
      ctx.moveTo(cx - 34, guardY - 5);
      ctx.quadraticCurveTo(cx, guardY + 4, cx + 34, guardY - 5);
      ctx.lineTo(cx + 30, guardY + 7);
      ctx.quadraticCurveTo(cx, guardY + 12, cx - 30, guardY + 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Grip
      ctx.fillStyle = '#27272A';
      ctx.fillRect(cx - 5, guardY + 8, 10, 40);
      ctx.strokeRect(cx - 5, guardY + 8, 10, 40);

      // Diamond pommel
      ctx.fillStyle = '#18181B';
      ctx.beginPath();
      ctx.moveTo(cx, pommelY - 10);
      ctx.lineTo(cx + 10, pommelY);
      ctx.lineTo(cx, pommelY + 10);
      ctx.lineTo(cx - 10, pommelY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Wall Torch (ink bracket + white flame core)
      const torchX = x + 22;
      const torchY = groundY - 210;
      const glow = 0.78 + Math.sin(time * 13 + idx * 1.9) * 0.22;

      ctx.fillStyle = '#18181B';
      ctx.fillRect(torchX - 3, torchY, 6, 24);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(torchX, torchY - 10, 7, 13 * glow, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawThroneRoomLayer(
    ctx: CanvasRenderingContext2D,
    worldW: number,
    groundY: number,
    offset: number,
    time: number
  ): void {
    ctx.save();
    ctx.fillStyle = '#E6E2D8';
    ctx.fillRect(0, 0, worldW, groundY);

    const spacing = 280;
    const count = Math.ceil(worldW / spacing) + 3;
    const startIdx = Math.floor(offset / spacing);
    for (let i = -1; i < count; i++) {
      const idx = startIdx + i;
      const x = idx * spacing - offset;

      // Grand fluted throne-hall stone pillar
      ctx.fillStyle = '#CFCAC0';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2.2;
      ctx.fillRect(x, 0, 52, groundY);
      ctx.strokeRect(x, 0, 52, groundY);
      ctx.fillStyle = '#A1A1AA';
      ctx.fillRect(x + 36, 0, 16, groundY);
      // Pillar base & capital
      ctx.fillStyle = '#27272A';
      ctx.fillRect(x - 6, groundY - 24, 64, 24);
      ctx.strokeRect(x - 6, groundY - 24, 64, 24);

      // Tall gothic throne-hall sword window
      const cx = x + 166;
      const winBottom = groundY - 72;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 104, winBottom);
      ctx.lineTo(x + 104, 132);
      ctx.quadraticCurveTo(cx, 62, x + 228, 132);
      ctx.lineTo(x + 228, winBottom);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sword emblem inside window
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x + 104, winBottom);
      ctx.lineTo(x + 104, 132);
      ctx.quadraticCurveTo(cx, 62, x + 228, 132);
      ctx.lineTo(x + 228, winBottom);
      ctx.closePath();
      ctx.clip();

      ctx.strokeStyle = 'rgba(24, 24, 27, 0.28)';
      ctx.lineWidth = 1.4;
      for (let py = 175; py < winBottom; py += 70) {
        ctx.beginPath();
        ctx.moveTo(x + 104, py);
        ctx.lineTo(cx, py - 40);
        ctx.lineTo(x + 228, py);
        ctx.stroke();
      }
      const guardY = Math.min(winBottom - 88, 326);
      ctx.fillStyle = '#D4D4D8';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, 118);
      ctx.lineTo(cx + 11, 154);
      ctx.lineTo(cx + 13, guardY);
      ctx.lineTo(cx - 13, guardY);
      ctx.lineTo(cx - 11, 154);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#18181B';
      ctx.fillRect(cx - 32, guardY - 4, 64, 9);
      ctx.fillRect(cx - 5, guardY + 5, 10, 36);
      ctx.restore();

      // Tattered royal heraldic banner hanging next to pillar
      const bx = x + 68;
      const sway = Math.sin(time * 2.8 + idx) * 4;
      ctx.fillStyle = '#18181B';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 1.8;
      ctx.fillRect(bx - 16, 48, 32, 6);
      ctx.beginPath();
      ctx.moveTo(bx - 14, 54);
      ctx.lineTo(bx + 14, 54);
      ctx.lineTo(bx + 14 + sway, 184);
      ctx.lineTo(bx + sway, 166);
      ctx.lineTo(bx - 14 + sway, 188);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // White crown & sword crest on banner
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(bx - 7 + sway * 0.4, 108);
      ctx.lineTo(bx - 5 + sway * 0.4, 95);
      ctx.lineTo(bx + sway * 0.4, 102);
      ctx.lineTo(bx + 5 + sway * 0.4, 95);
      ctx.lineTo(bx + 7 + sway * 0.4, 108);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(bx - 1.5 + sway * 0.4, 114, 3, 28);
      ctx.fillRect(bx - 7 + sway * 0.4, 122, 14, 3);

      // Hanging chandelier / wall sconce flame
      const torchX = x + 26;
      const torchY = groundY - 225;
      const glow = 0.78 + Math.sin(time * 13 + idx * 2.1) * 0.22;
      ctx.fillStyle = '#18181B';
      ctx.fillRect(torchX - 4, torchY, 8, 28);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(torchX, torchY - 11, 8, 15 * glow, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawGround(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { worldW, worldH, groundY, scrollX, level } = state;
    const h = worldH - groundY;

    // Paper ground fill
    ctx.fillStyle = '#F3EFE6';
    ctx.fillRect(0, groundY, worldW, h);

    // Top surface band (royal ink carpet runner in Level 4 Throne Room)
    if (level === 4) {
      ctx.fillStyle = '#27272A';
      ctx.fillRect(0, groundY, worldW, 14);
      ctx.fillStyle = '#F6F3EB';
      ctx.fillRect(0, groundY + 3, worldW, 2);
      ctx.fillRect(0, groundY + 10, worldW, 2);
    } else {
      ctx.fillStyle = level === 1 ? '#DCD7CA' : level === 2 ? '#CFCAC0' : '#D4D0C5';
      ctx.fillRect(0, groundY, worldW, 14);
    }

    // Strong hand-inked horizon line
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(worldW, groundY);
    ctx.stroke();

    // Ink cross-hatching & flagstones for scrolling motion
    const tileW = 64;
    const startIdx = Math.floor(scrollX / tileW);
    const count = Math.ceil(worldW / tileW) + 2;
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 1.5;

    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      const x = idx * tileW - scrollX;
      if (level === 1) {
        // Ink grass tufts & soil hatches
        ctx.beginPath();
        ctx.moveTo(x + 12, groundY);
        ctx.lineTo(x + 8, groundY - 6);
        ctx.moveTo(x + 15, groundY);
        ctx.lineTo(x + 17, groundY - 7);
        ctx.moveTo(x + 28, groundY + 24);
        ctx.lineTo(x + 48, groundY + 24);
        ctx.moveTo(x + 8, groundY + 40);
        ctx.lineTo(x + 22, groundY + 40);
        ctx.stroke();
      } else if (level === 2) {
        ctx.strokeRect(x + 2, groundY + 2, tileW - 4, 12);
        // Ink cracks
        if (idx % 3 === 0) {
          ctx.beginPath();
          ctx.moveTo(x + 20, groundY + 14);
          ctx.lineTo(x + 28, groundY + 28);
          ctx.lineTo(x + 36, groundY + 34);
          ctx.stroke();
        }
      } else {
        ctx.strokeRect(x + 1, groundY + 1, tileW - 2, 14);
        ctx.strokeRect(x + 12, groundY + 22, 40, 12);
      }
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, p: Player, time: number): void {
    ctx.save();
    const cx = p.x + p.w / 2;
    const bottomY = p.y + p.h;
    ctx.translate(cx, bottomY);
    ctx.scale(p.squashX, p.squashY);

    if (p.pose === 'sleep') {
      this.drawSleepingPlayer(ctx, time);
      ctx.restore();
      return;
    }

    if (p.grounded) {
      ctx.fillStyle = 'rgba(17, 17, 17, 0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 22, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const bob =
      p.pose === 'run'
        ? Math.abs(Math.sin(p.runCycle)) * -4
        : p.pose === 'kneel'
          ? 8
          : 0;
    ctx.translate(0, bob);

    // Inked tattered cape
    const capeWave = Math.sin(time * 14) * 5;
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -44);
    ctx.quadraticCurveTo(-28, -32 + capeWave, -34, -12 + capeWave * 1.2);
    ctx.lineTo(-14, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Legs
    const legSwing =
      p.pose === 'run' || p.pose === 'walk_cutscene' ? Math.sin(p.runCycle) * 10 : 0;
    ctx.fillStyle = '#A1A1AA';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;

    if (p.pose === 'kneel') {
      ctx.fillRect(-10, -14, 10, 12);
      ctx.strokeRect(-10, -14, 10, 12);
      ctx.fillRect(2, -10, 12, 8);
      ctx.strokeRect(2, -10, 12, 8);
    } else {
      ctx.save();
      ctx.translate(-4, -18);
      ctx.rotate(-legSwing * 0.05);
      ctx.fillRect(-4, 0, 8, 18);
      ctx.strokeRect(-4, 0, 8, 18);
      ctx.restore();

      ctx.save();
      ctx.translate(5, -18);
      ctx.rotate(legSwing * 0.05);
      ctx.fillRect(-4, 0, 8, 18);
      ctx.strokeRect(-4, 0, 8, 18);
      ctx.restore();
    }

    // White-ink Plate Torso
    ctx.fillStyle = '#F4F4F5';
    ctx.fillRect(-12, -42, 24, 25);
    ctx.strokeRect(-12, -42, 24, 25);
    // Ink crosshatch shading on right edge
    ctx.fillStyle = '#D4D4D8';
    ctx.fillRect(-11, -41, 7, 22);
    // Belt
    ctx.fillStyle = '#18181B';
    ctx.fillRect(-12, -23, 24, 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-3, -23, 6, 5);
    ctx.strokeRect(-3, -23, 6, 5);

    // Empty Arm (NO SWORD!)
    ctx.save();
    ctx.translate(2, -36);
    if (p.pose === 'raise_sword') {
      ctx.rotate(-2.4);
    } else if (p.pose === 'pull_sword') {
      ctx.rotate(-0.7);
    } else {
      ctx.rotate(legSwing * 0.06);
    }
    ctx.fillStyle = '#D4D4D8';
    ctx.fillRect(-3, 0, 7, 15);
    ctx.strokeRect(-3, 0, 7, 15);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0.5, 16, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (p.pose === 'raise_sword') {
      ctx.save();
      ctx.translate(1, 16);
      ctx.rotate(0.4);
      ctx.fillStyle = '#18181B';
      ctx.fillRect(-7, -2, 14, 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-3, 2);
      ctx.lineTo(-4, 44);
      ctx.lineTo(0, 52);
      ctx.lineTo(4, 44);
      ctx.lineTo(3, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Helmet
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-13, -63, 26, 23, 7);
    ctx.fill();
    ctx.stroke();

    // Visor slit & bright eye
    ctx.fillStyle = '#09090B';
    ctx.fillRect(-4, -55, 16, 7);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(4, -53, 5, 3);

    // Inked Plume
    const plumeWave = Math.sin(time * 12) * 3;
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.moveTo(-2, -63);
    ctx.quadraticCurveTo(-18, -74 + plumeWave, -24, -61 + plumeWave);
    ctx.quadraticCurveTo(-12, -57, -2, -61);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawSleepingPlayer(ctx: CanvasRenderingContext2D, time: number): void {
    const breath = Math.sin(time * 2.1) * 1.2;

    // Ground shadow under seated knight
    ctx.fillStyle = 'rgba(17, 17, 17, 0.28)';
    ctx.beginPath();
    ctx.ellipse(3, 2, 25, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cape pooled calmly on the ground behind him
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -18);
    ctx.quadraticCurveTo(-26, -6, -32, 1);
    ctx.lineTo(-4, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Seated armored legs stretched slightly forward
    ctx.fillStyle = '#A1A1AA';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-4, -11, 22, 10, 3);
    ctx.fill();
    ctx.stroke();
    // Greave & boot tip
    ctx.fillStyle = '#52525B';
    ctx.fillRect(14, -12, 8, 11);
    ctx.strokeRect(14, -12, 8, 11);

    // Leaning torso resting against tree trunk
    ctx.save();
    ctx.translate(-4, -10 + breath * 0.4);
    ctx.rotate(-0.24);

    // Plate torso
    ctx.fillStyle = '#F4F4F5';
    ctx.fillRect(-11, -26, 22, 24);
    ctx.strokeRect(-11, -26, 22, 24);
    ctx.fillStyle = '#D4D4D8';
    ctx.fillRect(-10, -25, 7, 21);

    // Belt
    ctx.fillStyle = '#18181B';
    ctx.fillRect(-11, -9, 22, 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-2, -9, 5, 5);
    ctx.strokeRect(-2, -9, 5, 5);

    // Resting empty arm folded across lap (no sword)
    ctx.save();
    ctx.translate(2, -19);
    ctx.rotate(-0.45);
    ctx.fillStyle = '#D4D4D8';
    ctx.fillRect(-3, 0, 7, 14);
    ctx.strokeRect(-3, 0, 7, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0.5, 15, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Drooped sleeping helmet tilted forward
    ctx.save();
    ctx.translate(1, -28 + breath * 0.5);
    ctx.rotate(0.28);

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-12, -21, 24, 22, 7);
    ctx.fill();
    ctx.stroke();

    // Closed visor slit (sleeping—no glowing eye)
    ctx.fillStyle = '#09090B';
    ctx.fillRect(-2, -12, 13, 3.5);

    // Relaxed ink plume
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.moveTo(-4, -21);
    ctx.quadraticCurveTo(-17, -26, -21, -14);
    ctx.quadraticCurveTo(-11, -13, -3, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    ctx.restore();

    // Floating ink "Zzz" drifting gently upward
    ctx.save();
    ctx.fillStyle = '#111111';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const cycle = (time * 0.55 + i * 0.33) % 1;
      const zx = 10 + i * 7 + Math.sin(time * 2.5 + i) * 4;
      const zy = -54 - cycle * 38;
      const alpha = cycle < 0.2 ? cycle / 0.2 : 1 - (cycle - 0.2) / 0.8;
      ctx.globalAlpha = Math.max(0, alpha * 0.85);
      ctx.font = `bold ${11 + i * 2}px "Cinzel", serif`;
      ctx.strokeText(i % 2 === 0 ? 'Z' : 'z', zx, zy);
      ctx.fillText(i % 2 === 0 ? 'Z' : 'z', zx, zy);
    }
    ctx.restore();
  }

  private drawIntroScene(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { worldW, worldH, time, introBeat, introTimer, divineBeamAlpha, player } = state;
    const isPortrait = worldH > worldW * 0.9;

    // 1. Night-tinted ink-paper forest backdrop (readable even before the light peaks)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, worldH);
    skyGrad.addColorStop(0, '#18181B');
    skyGrad.addColorStop(0.55, '#27272A');
    skyGrad.addColorStop(1, '#141416');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, worldW, worldH);

    // Subtle moon high above the trees
    const moonX = worldW * (isPortrait ? 0.76 : 0.78);
    const moonY = worldH * (isPortrait ? 0.14 : 0.19);
    const moonR = isPortrait ? 34 : 30;
    ctx.save();
    ctx.fillStyle = 'rgba(246, 243, 235, 0.9)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(246, 243, 235, 0.12)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Distant forest silhouettes framed cleanly behind the scene
    const focusY = isPortrait ? worldH * 0.56 : worldH * 0.68;
    const zoom = isPortrait ? 2.15 : 1.95;
    const knightCx = worldW * 0.5;

    ctx.save();
    ctx.fillStyle = '#1E1E22';
    this.drawForestLayer(ctx, worldW, focusY, 40, 'rgba(10, 10, 12, 0.7)', 120, 210, 0.9);
    this.drawForestLayer(ctx, worldW, focusY, 130, '#0E0E10', 88, 250, 0.95);
    ctx.restore();

    // Ground plane extending to bottom edge (warm ink-paper illuminated near the knight)
    const groundGrad = ctx.createRadialGradient(
      knightCx,
      focusY + 8,
      20,
      knightCx,
      focusY + 8,
      worldW * 0.58
    );
    groundGrad.addColorStop(0, `rgba(244, 241, 232, ${0.42 + divineBeamAlpha * 0.45})`);
    groundGrad.addColorStop(0.36, `rgba(110, 108, 102, ${0.28 + divineBeamAlpha * 0.25})`);
    groundGrad.addColorStop(1, '#111113');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, focusY, worldW, worldH - focusY);

    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, focusY);
    ctx.lineTo(worldW, focusY);
    ctx.stroke();

    // 2. Soft descending light shaft from the heavens onto the sleeping knight
    const descendProgress =
      introBeat === 0 ? Math.min(1, introTimer / 1.35) : 1;
    const beamBottomY = focusY * descendProgress;
    const beamAlpha = Math.max(0.18, divineBeamAlpha);

    ctx.save();
    const topHalf = isPortrait ? 62 : 76;
    const botHalf = isPortrait ? 195 : 225;
    const beamGrad = ctx.createLinearGradient(knightCx, 0, knightCx, focusY + 40);
    beamGrad.addColorStop(0, `rgba(255, 252, 240, ${beamAlpha * 0.22})`);
    beamGrad.addColorStop(0.55, `rgba(255, 252, 240, ${beamAlpha * 0.42})`);
    beamGrad.addColorStop(1, `rgba(255, 252, 240, ${beamAlpha * 0.72})`);
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(knightCx - topHalf, 0);
    ctx.lineTo(knightCx + topHalf, 0);
    ctx.lineTo(
      knightCx + topHalf + (botHalf - topHalf) * descendProgress,
      beamBottomY
    );
    ctx.lineTo(
      knightCx - topHalf - (botHalf - topHalf) * descendProgress,
      beamBottomY
    );
    ctx.closePath();
    ctx.fill();

    // Illuminated pool on the mossy ground right where the light lands on him
    if (descendProgress > 0.72) {
      const poolFade = (descendProgress - 0.72) / 0.28;
      const poolGrad = ctx.createRadialGradient(
        knightCx,
        focusY + 4,
        12,
        knightCx,
        focusY + 4,
        isPortrait ? 210 : 250
      );
      poolGrad.addColorStop(0, `rgba(255, 252, 240, ${poolFade * beamAlpha * 0.85})`);
      poolGrad.addColorStop(0.5, `rgba(246, 243, 235, ${poolFade * beamAlpha * 0.35})`);
      poolGrad.addColorStop(1, 'rgba(246, 243, 235, 0)');
      ctx.fillStyle = poolGrad;
      ctx.beginPath();
      ctx.ellipse(knightCx, focusY + 4, isPortrait ? 210 : 250, 44, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Zoomed-in Ancient Tree + Sleeping Knight (crystal clear on desktop & mobile)
    ctx.save();
    ctx.translate(knightCx, focusY);
    ctx.scale(zoom, zoom);

    // Draw the tree slightly left/behind the knight so he leans naturally against the trunk
    const localPlayer: Player = {
      ...player,
      x: -player.w / 2,
      y: -player.h,
    };
    const localState: RenderState = {
      ...state,
      player: localPlayer,
      groundY: 0,
    };
    this.drawIntroTree(ctx, localState);

    // Soft bright halo behind the knight so his silhouette pops cleanly off the dark bark
    const haloGrad = ctx.createRadialGradient(0, -34, 8, 0, -34, 92);
    haloGrad.addColorStop(0, `rgba(255, 252, 240, ${0.42 + beamAlpha * 0.4})`);
    haloGrad.addColorStop(0.6, `rgba(255, 252, 240, ${0.14 + beamAlpha * 0.2})`);
    haloGrad.addColorStop(1, 'rgba(255, 252, 240, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(0, -34, 92, 0, Math.PI * 2);
    ctx.fill();

    // Draw the sleeping (or kneeling) knight right in the spotlight
    this.drawPlayer(ctx, localPlayer, time);

    // Subtle floating light motes rising/drifting around him
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 14; i++) {
      const cycle = (time * 0.16 + i * 0.071) % 1;
      const mx = Math.sin(i * 2.17 + time * 0.9) * 62;
      const my = -cycle * 195 + 4;
      const ma = Math.sin(cycle * Math.PI) * beamAlpha * 0.85;
      ctx.globalAlpha = Math.max(0, ma);
      ctx.beginPath();
      ctx.arc(mx, my, 1.1 + (i % 3) * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // 3.5 Soft translucent light wash bathing the knight once the beam reaches him
    if (descendProgress > 0.45) {
      const wash = ((descendProgress - 0.45) / 0.55) * beamAlpha * 0.24;
      ctx.save();
      const washGrad = ctx.createLinearGradient(knightCx, 0, knightCx, focusY + 20);
      washGrad.addColorStop(0, `rgba(255, 252, 240, ${wash * 0.45})`);
      washGrad.addColorStop(1, `rgba(255, 252, 240, ${wash})`);
      ctx.fillStyle = washGrad;
      ctx.beginPath();
      ctx.moveTo(knightCx - topHalf, 0);
      ctx.lineTo(knightCx + topHalf, 0);
      ctx.lineTo(knightCx + botHalf, focusY + 20);
      ctx.lineTo(knightCx - botHalf, focusY + 20);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 4. Gentle radial vignette (frames the moment cinematically without hiding the knight)
    ctx.save();
    const vig = ctx.createRadialGradient(
      knightCx,
      focusY - 40,
      isPortrait ? 130 : 170,
      knightCx,
      focusY - 40,
      Math.max(worldW, worldH) * 0.72
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.65, 'rgba(9, 9, 11, 0.34)');
    vig.addColorStop(1, 'rgba(9, 9, 11, 0.78)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, worldW, worldH);
    ctx.restore();
  }

  private drawIntroTree(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const tx = state.player.x - 14;
    const gy = state.groundY;
    ctx.save();

    // Roots gripping the mossy ground
    ctx.fillStyle = '#27272A';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tx - 62, gy + 2);
    ctx.quadraticCurveTo(tx - 28, gy - 14, tx - 24, gy - 55);
    ctx.lineTo(tx - 24, gy - 260);
    ctx.lineTo(tx + 22, gy - 260);
    ctx.lineTo(tx + 20, gy - 52);
    ctx.quadraticCurveTo(tx + 32, gy - 14, tx + 64, gy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bark ink shading & crevices
    ctx.fillStyle = '#3F3F46';
    ctx.fillRect(tx - 10, gy - 250, 16, 225);
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tx - 12, gy - 210);
    ctx.quadraticCurveTo(tx - 6, gy - 150, tx - 14, gy - 90);
    ctx.moveTo(tx + 6, gy - 230);
    ctx.quadraticCurveTo(tx + 12, gy - 165, tx + 4, gy - 100);
    ctx.moveTo(tx - 2, gy - 80);
    ctx.lineTo(tx - 5, gy - 22);
    ctx.stroke();

    // Sweeping gnarled branches
    ctx.fillStyle = '#27272A';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tx - 20, gy - 215);
    ctx.quadraticCurveTo(tx - 85, gy - 255, tx - 120, gy - 295);
    ctx.lineTo(tx - 104, gy - 306);
    ctx.quadraticCurveTo(tx - 65, gy - 270, tx - 14, gy - 245);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(tx + 14, gy - 220);
    ctx.quadraticCurveTo(tx + 78, gy - 262, tx + 118, gy - 285);
    ctx.lineTo(tx + 106, gy - 300);
    ctx.quadraticCurveTo(tx + 65, gy - 278, tx + 12, gy - 246);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dense ink-drawn foliage clusters overhead
    const puffs = [
      { ox: -95, oy: -310, rx: 68, ry: 44 },
      { ox: -10, oy: -335, rx: 84, ry: 52 },
      { ox: 88, oy: -302, rx: 72, ry: 46 },
      { ox: -42, oy: -280, rx: 62, ry: 38 },
      { ox: 38, oy: -275, rx: 64, ry: 38 },
    ];
    for (const puff of puffs) {
      ctx.fillStyle = '#18181B';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(tx + puff.ox, gy + puff.oy, puff.rx, puff.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Subtle pale ink leaf highlights
      ctx.fillStyle = '#3F3F46';
      ctx.beginPath();
      ctx.ellipse(tx + puff.ox - 10, gy + puff.oy - 10, puff.rx * 0.55, puff.ry * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawGoddess(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const gx = state.player.x + 195;
    const hover = Math.sin(state.time * 2.2) * 7;
    const gy = state.groundY - 118 + hover;
    const alpha = state.goddessAlpha;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Tall celestial shaft descending upon the Goddess & knight
    const shaft = ctx.createLinearGradient(gx, 0, gx, state.groundY);
    shaft.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    shaft.addColorStop(0.55, 'rgba(255, 255, 255, 0.45)');
    shaft.addColorStop(1, 'rgba(255, 255, 255, 0.72)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(gx - 38, 0);
    ctx.lineTo(gx + 38, 0);
    ctx.lineTo(gx + 110, state.groundY);
    ctx.lineTo(gx - 125, state.groundY);
    ctx.closePath();
    ctx.fill();

    ctx.translate(gx, gy);

    // Radiant white halo aura behind the Goddess
    const aura = ctx.createRadialGradient(0, -18, 12, 0, -18, 110);
    aura.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    aura.addColorStop(0.45, 'rgba(255, 255, 255, 0.55)');
    aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -18, 110, 0, Math.PI * 2);
    ctx.fill();

    // Delicate ink celestial halo rings behind head
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -48, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -48, 23, 0, Math.PI * 2);
    ctx.stroke();

    // Flowing gossamer white robes with crisp ink linework
    const hemWave = Math.sin(state.time * 3.1) * 5;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -28);
    ctx.quadraticCurveTo(-22, 18, -32 + hemWave, 76);
    ctx.quadraticCurveTo(0, 86, 30 - hemWave, 76);
    ctx.quadraticCurveTo(22, 18, 10, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ink drapery folds
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.35)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-5, -18);
    ctx.quadraticCurveTo(-12, 26, -15 + hemWave * 0.5, 74);
    ctx.moveTo(4, -18);
    ctx.quadraticCurveTo(10, 26, 13 - hemWave * 0.5, 74);
    ctx.stroke();

    // Flowing hair swept behind shoulders
    ctx.fillStyle = '#27272A';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-6, -58);
    ctx.quadraticCurveTo(22, -55, 28 + hemWave * 0.6, -14);
    ctx.quadraticCurveTo(18, -18, 10, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gentle extended arm reaching toward the knight
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -24);
    ctx.quadraticCurveTo(-30, -14, -44, -18);
    ctx.lineTo(-42, -10);
    ctx.quadraticCurveTo(-26, -6, -10, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing light orb near extended hand
    const orbPulse = 5 + Math.sin(state.time * 5) * 1.5;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-50, -15, orbPulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Head & serene face looking left toward the knight
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -46, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Delicate crown diadem
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.moveTo(-9, -54);
    ctx.lineTo(-3, -63);
    ctx.lineTo(0, -56);
    ctx.lineTo(4, -64);
    ctx.lineTo(9, -54);
    ctx.closePath();
    ctx.fill();

    // Serene closed eye & gentle expression
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-5, -45, 3, 0.15, Math.PI - 0.15);
    ctx.stroke();

    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number): void {
    ctx.save();
    if (e.vaporizing && e.vaporizeTimer !== undefined) {
      ctx.globalAlpha = Math.max(0, 1 - e.vaporizeTimer * 2);
      ctx.translate(e.x + e.w / 2, e.y + e.h / 2);
      ctx.scale(1 + e.vaporizeTimer * 1.5, 1 + e.vaporizeTimer * 1.5);
      ctx.translate(-(e.x + e.w / 2), -(e.y + e.h / 2));
    }
    if (e.facingRight) {
      const cx = e.x + e.w / 2;
      ctx.translate(cx, 0);
      ctx.scale(-1, 1);
      ctx.translate(-cx, 0);
    }

    switch (e.kind) {
      case 'orc':
        this.drawOrc(ctx, e, time);
        break;
      case 'imp':
        this.drawImp(ctx, e, time);
        break;
      case 'spider':
        this.drawSpider(ctx, e, time);
        break;
      case 'dark_knight':
        this.drawDarkKnight(ctx, e, time);
        break;
      case 'dragon':
        this.drawDragon(ctx, e, time);
        break;
      case 'ghost':
        this.drawGhost(ctx, e, time);
        break;
    }
    ctx.restore();
  }

  private drawOrc(ctx: CanvasRenderingContext2D, e: Enemy, time: number): void {
    const cx = e.x + e.w / 2;
    const by = e.y + e.h;
    const stride = Math.sin(time * 7.5 + e.phase);
    const bob = Math.abs(stride) * -2.5;

    ctx.save();
    ctx.translate(cx, by);

    // Ground ink shadow
    ctx.fillStyle = 'rgba(17, 17, 17, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 23, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rear muscular leg + iron greave
    ctx.save();
    ctx.translate(6, -22);
    ctx.rotate(-stride * 0.22);
    ctx.fillStyle = '#71717A';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-6, 0, 12, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#27272A';
    ctx.fillRect(-6, 10, 13, 10);
    ctx.strokeRect(-6, 10, 13, 10);
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.roundRect(-9, 17, 16, 6, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Front muscular leg + knee plate
    ctx.save();
    ctx.translate(-8, -22);
    ctx.rotate(stride * 0.22);
    ctx.fillStyle = '#A1A1AA';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-6, 0, 13, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3F3F46';
    ctx.fillRect(-7, 8, 14, 11);
    ctx.strokeRect(-7, 8, 14, 11);
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.roundRect(-10, 17, 17, 6, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.translate(0, bob);

    // Tattered black-ink war loincloth
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, -27);
    ctx.lineTo(14, -27);
    ctx.lineTo(17, -11);
    ctx.lineTo(6, -15);
    ctx.lineTo(-2, -10);
    ctx.lineTo(-15, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Broad hunched muscular torso (ink-shaded gray/charcoal)
    ctx.fillStyle = '#A1A1AA';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-19, -57);
    ctx.quadraticCurveTo(-22, -40, -15, -26);
    ctx.lineTo(15, -26);
    ctx.quadraticCurveTo(22, -42, 18, -59);
    ctx.quadraticCurveTo(2, -66, -19, -57);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pectoral ink shading + battle scar
    ctx.fillStyle = '#D4D4D8';
    ctx.beginPath();
    ctx.ellipse(-6, -47, 9, 6, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(6, -47, 8, 5.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-11, -50);
    ctx.lineTo(-2, -39);
    ctx.stroke();

    // Harness & studded belt
    ctx.fillStyle = '#27272A';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-16, -31, 32, 7);
    ctx.strokeRect(-16, -31, 32, 7);
    ctx.beginPath();
    ctx.moveTo(-16, -54);
    ctx.lineTo(12, -29);
    ctx.lineTo(17, -33);
    ctx.lineTo(-11, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E4E4E7';
    ctx.fillRect(-5, -32, 10, 9);
    ctx.strokeRect(-5, -32, 10, 9);

    // Spiked shoulder pauldron
    ctx.fillStyle = '#3F3F46';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(13, -55, 11, Math.PI * 0.9, Math.PI * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(11, -65);
    ctx.lineTo(14, -74);
    ctx.lineTo(18, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hunched brutish head thrust forward
    ctx.save();
    ctx.translate(-9, -63);

    // Coarse black topknot hair
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.moveTo(4, -12);
    ctx.quadraticCurveTo(14, -22, 19, -12);
    ctx.quadraticCurveTo(12, -8, 4, -8);
    ctx.closePath();
    ctx.fill();

    // Pointed notched ear
    ctx.fillStyle = '#A1A1AA';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(7, -4);
    ctx.lineTo(16, -8);
    ctx.lineTo(10, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cranium & heavy jaw
    ctx.fillStyle = '#B4B4BC';
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.quadraticCurveTo(-13, -14, -2, -15);
    ctx.quadraticCurveTo(9, -14, 10, -4);
    ctx.quadraticCurveTo(10, 8, 1, 9);
    ctx.lineTo(-10, 8);
    ctx.quadraticCurveTo(-13, 2, -10, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heavy furrowed brow
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.moveTo(-11, -6);
    ctx.lineTo(-1, -8);
    ctx.lineTo(2, -4);
    ctx.lineTo(-11, -3);
    ctx.closePath();
    ctx.fill();

    // Stark glowing white eye in black socket
    ctx.fillStyle = '#09090B';
    ctx.fillRect(-9, -4.5, 6, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-8, -3.8, 4, 2.5);

    // Snarling mouth & white ivory tusks
    ctx.fillStyle = '#111111';
    ctx.fillRect(-11, 2, 9, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.quadraticCurveTo(-13, -1, -10, -3);
    ctx.lineTo(-7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.quadraticCurveTo(-5, 0, -2, -1);
    ctx.lineTo(-1, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Heavy foreground arm + forged spiked war mace (Mazo)
    const swing =
      e.attackAnim > 0
        ? Math.sin(e.attackAnim * Math.PI) * 1.25
        : Math.sin(time * 4 + e.phase) * 0.16;

    ctx.save();
    ctx.translate(-14, -49);
    ctx.rotate(-0.45 - swing);

    ctx.fillStyle = '#A1A1AA';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-5, -2, 10, 17, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#27272A';
    ctx.fillRect(-5, 8, 10, 8);
    ctx.strokeRect(-5, 8, 10, 8);

    // Wood haft
    ctx.fillStyle = '#3F3F46';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-3, -36, 6, 48);
    ctx.strokeRect(-3, -36, 6, 48);

    // Spiked iron mace head
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.arc(0, -40, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D4D4D8';
    ctx.beginPath();
    ctx.arc(-3, -42, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    const spikeAngles = [0, 1.25, 2.5, 3.8, 5.05];
    for (const a of spikeAngles) {
      ctx.save();
      ctx.translate(0, -40);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(-2.5, -9);
      ctx.lineTo(0, -16);
      ctx.lineTo(2.5, -9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }

  private drawImp(ctx: CanvasRenderingContext2D, e: Enemy, time: number): void {
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2;
    const wingFlap = Math.sin(time * 22 + e.phase) * 15;
    const tailSway = Math.sin(time * 10 + e.phase) * 5;

    ctx.save();
    ctx.translate(cx, cy);

    // Far bat-demon wing
    ctx.fillStyle = '#3F3F46';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(2, -10);
    ctx.lineTo(18, -30 + wingFlap * 0.85);
    ctx.lineTo(28, -16 + wingFlap * 0.6);
    ctx.lineTo(18, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Long sinuous barbed demon tail
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(6, 6);
    ctx.quadraticCurveTo(22, 16 + tailSway, 27, 2 + tailSway * 0.7);
    ctx.stroke();
    ctx.fillStyle = '#18181B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(27, 2 + tailSway * 0.7);
    ctx.lineTo(24, -5 + tailSway * 0.7);
    ctx.lineTo(33, -3 + tailSway * 0.7);
    ctx.lineTo(30, 5 + tailSway * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Slender dangling digitigrade demon legs + clawed feet
    ctx.strokeStyle = '#09090B';
    ctx.fillStyle = '#27272A';
    ctx.lineWidth = 1.6;
    for (const legOx of [-3, 4]) {
      ctx.beginPath();
      ctx.moveTo(legOx, 8);
      ctx.lineTo(legOx + 4, 16);
      ctx.lineTo(legOx - 2, 24);
      ctx.lineTo(legOx - 6, 26);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(legOx - 7, 24, 3, 2.5);
    }

    // Elongated lean torso (angled slightly forward toward knight)
    ctx.fillStyle = '#27272A';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-7, -13);
    ctx.quadraticCurveTo(4, -15, 7, -4);
    ctx.quadraticCurveTo(8, 7, 3, 11);
    ctx.lineTo(-4, 10);
    ctx.quadraticCurveTo(-8, 1, -7, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle chest rib-plate ink shading
    ctx.fillStyle = '#52525B';
    ctx.beginPath();
    ctx.ellipse(-1, -4, 4.5, 7.5, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Scrawny clawed forelimbs reaching forward
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, -8);
    ctx.lineTo(-14, -3);
    ctx.lineTo(-17, 2);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-19, 1, 3, 2.5);
    ctx.fillRect(-17, 3, 3, 2.5);

    // Angular demon head + pointed ear + grinning fangs
    ctx.save();
    ctx.translate(-3, -19);

    // Pointed devil ear
    ctx.fillStyle = '#3F3F46';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(13, -8);
    ctx.lineTo(7, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cranium & sharp chin
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.moveTo(-8, -5);
    ctx.quadraticCurveTo(-1, -11, 7, -4);
    ctx.quadraticCurveTo(8, 4, -2, 7);
    ctx.lineTo(-9, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Curved demon horns
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-4, -7);
    ctx.quadraticCurveTo(-9, -18, -13, -19);
    ctx.quadraticCurveTo(-5, -14, -1, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(2, -7);
    ctx.quadraticCurveTo(7, -18, 12, -19);
    ctx.quadraticCurveTo(9, -12, 5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wicked slanted glowing white eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-7, -3);
    ctx.lineTo(-3, -1);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-1, -1);
    ctx.lineTo(3, -3);
    ctx.lineTo(3, 0);
    ctx.closePath();
    ctx.fill();

    // Tiny white fangs
    ctx.fillRect(-7, 3, 2, 2.5);
    ctx.fillRect(-3, 3.5, 2, 2.5);
    ctx.restore();

    // Foreground ribbed bat/demon wing
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(1, -8);
    ctx.lineTo(16, -28 + wingFlap);
    ctx.lineTo(29, -11 + wingFlap * 0.75);
    ctx.quadraticCurveTo(21, -5 + wingFlap * 0.4, 17, 3 + wingFlap * 0.25);
    ctx.quadraticCurveTo(10, -1, 6, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wing bone struts
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(1, -8);
    ctx.lineTo(16, -28 + wingFlap);
    ctx.moveTo(9, -18 + wingFlap * 0.5);
    ctx.lineTo(17, 3 + wingFlap * 0.25);
    ctx.stroke();

    ctx.restore();
  }

  private drawSpider(ctx: CanvasRenderingContext2D, e: Enemy, time: number): void {
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2;

    // Ink web line
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, e.webTopY ?? 0);
    ctx.lineTo(cx, cy - 10);
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    if (e.spiderState === 'telegraph') {
      ctx.translate(Math.sin(time * 50) * 3, 0);
    }

    // 8 black ink legs
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 3.2;
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 4; i++) {
        const legWiggle = Math.sin(time * 12 + i + side) * 3;
        const startY = -6 + i * 4;
        ctx.beginPath();
        ctx.moveTo(side * 10, startY);
        ctx.lineTo(side * 24, startY - 10 + legWiggle);
        ctx.lineTo(side * 28, startY + 10 + legWiggle);
        ctx.stroke();
      }
    }

    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -6, 17, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 9, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pale white spider eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-6, 8, 3, 3);
    ctx.fillRect(3, 8, 3, 3);
    ctx.fillRect(-2, 11, 4, 3);

    ctx.restore();
  }

  private drawDarkKnight(ctx: CanvasRenderingContext2D, e: Enemy, time: number): void {
    const cx = e.x + e.w / 2;
    const by = e.y + e.h;
    const step = Math.sin(time * 6 + e.phase) * 3;

    ctx.save();
    ctx.translate(cx, by);

    // Tattered ink cloak
    ctx.fillStyle = '#27272A';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(6, -64);
    ctx.lineTo(28, -14 + step);
    ctx.lineTo(6, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pitch-black armor torso
    ctx.fillStyle = '#111111';
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1.8;
    ctx.fillRect(-15, -58 + step * 0.3, 30, 38);
    ctx.strokeRect(-15, -58 + step * 0.3, 30, 38);

    ctx.fillRect(-12, -20, 9, 20);
    ctx.fillRect(3, -20, 9, 20);

    // Horned Black Helm
    ctx.fillStyle = '#09090B';
    ctx.beginPath();
    ctx.roundRect(-13, -82 + step * 0.3, 26, 25, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D4D4D8';
    ctx.strokeStyle = '#09090B';
    ctx.beginPath();
    ctx.moveTo(-10, -80 + step * 0.3);
    ctx.lineTo(-18, -94 + step * 0.3);
    ctx.lineTo(-4, -82 + step * 0.3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -80 + step * 0.3);
    ctx.lineTo(18, -94 + step * 0.3);
    ctx.lineTo(4, -82 + step * 0.3);
    ctx.fill();
    ctx.stroke();

    // Stark white visor slit
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-10, -72 + step * 0.3, 12, 4);

    // Rune Greatsword
    const swing = e.attackAnim > 0 ? Math.sin(e.attackAnim * Math.PI) * 1.4 : 0;
    ctx.save();
    ctx.translate(-12, -46 + step * 0.3);
    ctx.rotate(-0.45 - swing);
    ctx.fillStyle = '#18181B';
    ctx.fillRect(-3, -46, 6, 46);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-1, -42, 2, 34);
    ctx.fillStyle = '#A1A1AA';
    ctx.fillRect(-9, -4, 18, 4);
    ctx.restore();

    ctx.restore();
  }

  private drawDragon(ctx: CanvasRenderingContext2D, e: Enemy, time: number): void {
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2;
    const wingBeat = Math.sin(time * 12 + e.phase) * 24;

    ctx.save();
    ctx.translate(cx, cy);

    // Far/rear ribbed wing
    ctx.fillStyle = '#3F3F46';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(14, -36 + wingBeat * 0.8);
    ctx.lineTo(36, -24 + wingBeat * 0.5);
    ctx.lineTo(24, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Long sinuous tail with dorsal spikes & spade tip
    const tailSway = Math.sin(time * 6 + e.phase) * 6;
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(16, 2);
    ctx.quadraticCurveTo(36, 12 + tailSway, 56, 2 + tailSway * 0.7);
    ctx.lineTo(64, -3 + tailSway * 0.7);
    ctx.lineTo(56, 9 + tailSway * 0.7);
    ctx.quadraticCurveTo(34, 19 + tailSway, 14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tucked clawed hind talons
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.moveTo(4, 12);
    ctx.lineTo(12, 22);
    ctx.lineTo(2, 24);
    ctx.lineTo(-2, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Scaled dragon torso + armored belly plates
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.ellipse(2, 4, 22, 13, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D4D4D8';
    ctx.beginPath();
    ctx.ellipse(0, 9, 16, 6, -0.1, 0, Math.PI);
    ctx.fill();
    ctx.stroke();

    // Sinuous armored S-curve neck
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.quadraticCurveTo(-24, -14, -28, -20);
    ctx.lineTo(-18, -22);
    ctx.quadraticCurveTo(-12, -10, -4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dorsal spine crest along back & neck
    ctx.fillStyle = '#FFFFFF';
    const spinePts = [
      [-18, -14],
      [-10, -8],
      [-2, -7],
      [8, -5],
      [18, 0],
    ];
    for (const [sx, sy] of spinePts) {
      ctx.beginPath();
      ctx.moveTo(sx - 3, sy);
      ctx.lineTo(sx + 1, sy - 9);
      ctx.lineTo(sx + 4, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Detailed horned dragon skull & open fanged jaw (facing left)
    ctx.save();
    ctx.translate(-26, -18);

    // Swept-back curved dragon horns
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(2, -7);
    ctx.quadraticCurveTo(15, -20, 22, -16);
    ctx.quadraticCurveTo(12, -11, 5, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Upper skull & snout
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.moveTo(6, -6);
    ctx.lineTo(-16, -4);
    ctx.lineTo(-20, 2);
    ctx.lineTo(6, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Nasal horn
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-15, -4);
    ctx.lineTo(-19, -10);
    ctx.lineTo(-12, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lower roaring jaw + fangs
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.moveTo(-2, 3);
    ctx.lineTo(-17, 9);
    ctx.lineTo(-13, 12);
    ctx.lineTo(5, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-15, 2, 3, 3);
    ctx.fillRect(-9, 2, 3, 3);
    ctx.fillRect(-13, 7, 3, 3);

    // Glowing fierce white eye
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-7, -3, 5, 3);

    // Firebreath flash when shooting fireball
    if (e.attackAnim > 0) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#09090B';
      ctx.beginPath();
      ctx.arc(-20, 5, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Foreground large articulated bat/wyvern wing with bony ribs
    ctx.fillStyle = '#27272A';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.lineTo(14, -42 + wingBeat);
    ctx.lineTo(44, -22 + wingBeat * 0.75);
    ctx.lineTo(32, -8 + wingBeat * 0.35);
    ctx.lineTo(22, 2);
    ctx.lineTo(12, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wing finger struts
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.lineTo(14, -42 + wingBeat);
    ctx.moveTo(8, -22 + wingBeat * 0.5);
    ctx.lineTo(32, -8 + wingBeat * 0.35);
    ctx.moveTo(8, -22 + wingBeat * 0.5);
    ctx.lineTo(22, 2);
    ctx.stroke();

    ctx.restore();
  }

  private drawGhost(ctx: CanvasRenderingContext2D, e: Enemy, time: number): void {
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2;
    const alpha = e.alpha ?? 0.5;
    const isSolid = e.corporeal ?? true;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = Math.max(0.16, Math.min(0.95, alpha));

    if (isSolid) {
      const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, 38);
      aura.addColorStop(0, 'rgba(17, 17, 17, 0.32)');
      aura.addColorStop(1, 'rgba(17, 17, 17, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spectral wraith: white shroud with sharp black ink outline when lethal, faint mist when ethereal
    ctx.fillStyle = isSolid ? '#FFFFFF' : '#D4D4D8';
    ctx.strokeStyle = isSolid ? '#09090B' : 'rgba(24, 24, 27, 0.4)';
    ctx.lineWidth = isSolid ? 2.5 : 1.2;

    const tailWave = Math.sin(time * 9 + e.phase) * 5;
    ctx.beginPath();
    ctx.arc(0, -8, 17, Math.PI, 0);
    ctx.lineTo(17, 20);
    ctx.lineTo(9, 13 + tailWave);
    ctx.lineTo(0, 23 - tailWave);
    ctx.lineTo(-9, 13 + tailWave);
    ctx.lineTo(-17, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isSolid ? '#09090B' : '#71717A';
    ctx.beginPath();
    ctx.arc(-6, -9, 3, 0, Math.PI * 2);
    ctx.arc(5, -9, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawObstacle(ctx: CanvasRenderingContext2D, obs: Obstacle, time: number): void {
    const { x, y, w, h, kind } = obs;
    ctx.save();
    if (kind === 'forest_rock' || kind === 'rubble_pile') {
      ctx.fillStyle = '#71717A';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + w * 0.2, y + h * 0.25);
      ctx.lineTo(x + w * 0.55, y);
      ctx.lineTo(x + w * 0.88, y + h * 0.3);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Ink hatch lines
      ctx.beginPath();
      ctx.moveTo(x + w * 0.55, y + 6);
      ctx.lineTo(x + w * 0.45, y + h - 4);
      ctx.stroke();
    } else if (kind === 'barricade') {
      // Medieval spiked timber barricade drawn in crisp black ink
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;

      // Ground brace beam
      ctx.fillStyle = '#3F3F46';
      ctx.fillRect(x + 2, y + h - 9, w - 4, 9);
      ctx.strokeRect(x + 2, y + h - 9, w - 4, 9);

      // Sharpened diagonal stakes pointing left toward oncoming runner
      const stakes = [0.16, 0.44, 0.72];
      for (const s of stakes) {
        const bx = x + w * s;
        ctx.fillStyle = '#D4D4D8';
        ctx.beginPath();
        ctx.moveTo(bx - 5, y + h - 6);
        ctx.lineTo(bx - 12, y + 4);
        ctx.lineTo(bx - 4, y);
        ctx.lineTo(bx + 4, y + h - 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Vertical back support post
      ctx.fillStyle = '#52525B';
      ctx.fillRect(x + w * 0.62, y + 10, 9, h - 16);
      ctx.strokeRect(x + w * 0.62, y + 10, 9, h - 16);

      // Horizontal lashed crossbeam
      ctx.fillStyle = '#71717A';
      ctx.fillRect(x + 4, y + h * 0.48, w - 8, 9);
      ctx.strokeRect(x + 4, y + h * 0.48, w - 8, 9);

      // Rope X-lashings
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + h * 0.45);
      ctx.lineTo(x + 22, y + h * 0.66);
      ctx.moveTo(x + 22, y + h * 0.45);
      ctx.lineTo(x + 12, y + h * 0.66);
      ctx.moveTo(x + w * 0.58, y + h * 0.45);
      ctx.lineTo(x + w * 0.72, y + h * 0.66);
      ctx.moveTo(x + w * 0.72, y + h * 0.45);
      ctx.lineTo(x + w * 0.58, y + h * 0.66);
      ctx.stroke();
    } else if (kind === 'medieval_cart' || kind === 'burning_cart') {
      // Detailed medieval wooden wagon / cart with spoked wheels & harness shafts
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;

      // Front wooden shaft
      ctx.fillStyle = '#3F3F46';
      ctx.fillRect(x - 10, y + h - 18, 16, 4);
      ctx.strokeRect(x - 10, y + h - 18, 16, 4);

      // Wooden plank wagon bed & side rails
      ctx.fillStyle = '#A1A1AA';
      ctx.fillRect(x + 4, y + 12, w - 8, h - 22);
      ctx.strokeRect(x + 4, y + 12, w - 8, h - 22);
      ctx.fillStyle = '#71717A';
      ctx.fillRect(x + 4, y + 22, w - 8, 4);
      ctx.fillRect(x + 16, y + 12, 4, h - 22);
      ctx.fillRect(x + w - 20, y + 12, 4, h - 22);

      // Cargo sacks/barrels inside intact cart
      if (kind === 'medieval_cart') {
        ctx.fillStyle = '#D4D4D8';
        ctx.beginPath();
        ctx.arc(x + w * 0.35, y + 11, 10, Math.PI, 0);
        ctx.arc(x + w * 0.65, y + 11, 9, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
      } else {
        this.drawFlameCluster(ctx, x + w / 2, y + 14, w * 0.72, time + obs.phase);
      }

      // Two large spoked wooden wheels
      const wheelXs = [x + 16, x + w - 16];
      for (const wx of wheelXs) {
        const wy = y + h - 10;
        ctx.fillStyle = '#D4D4D8';
        ctx.beginPath();
        ctx.arc(wx, wy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#18181B';
        ctx.beginPath();
        ctx.arc(wx, wy, 3, 0, Math.PI * 2);
        ctx.fill();
        // Spokes
        ctx.beginPath();
        ctx.moveTo(wx - 9, wy);
        ctx.lineTo(wx + 9, wy);
        ctx.moveTo(wx, wy - 9);
        ctx.lineTo(wx, wy + 9);
        ctx.stroke();
      }
    } else if (kind === 'fire_pit') {
      // Road bonfire with charred logs & blazing ink-outlined flames
      ctx.fillStyle = '#27272A';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.fillRect(x + 4, y + h - 11, w - 8, 9);
      ctx.strokeRect(x + 4, y + h - 11, w - 8, 9);
      ctx.fillStyle = '#52525B';
      ctx.fillRect(x + 12, y + h - 15, w - 24, 6);
      ctx.strokeRect(x + 12, y + h - 15, w - 24, 6);
      this.drawFlameCluster(ctx, x + w * 0.36, y + h - 10, w * 0.5, time + obs.phase);
      this.drawFlameCluster(ctx, x + w * 0.64, y + h - 10, w * 0.55, time + obs.phase + 1.5);
    } else if (kind === 'ruin_pillar') {
      ctx.fillStyle = '#D4D4D8';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 14);
      ctx.lineTo(x + w - 6, y + 22);
      ctx.stroke();
    } else if (kind === 'broken_furniture') {
      ctx.fillStyle = '#52525B';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.fillRect(x, y + 12, w, 10);
      ctx.strokeRect(x, y + 12, w, 10);
      ctx.fillRect(x + 4, y + 22, 8, h - 22);
      ctx.strokeRect(x + 4, y + 22, 8, h - 22);
      ctx.fillRect(x + w - 12, y + 22, 8, h - 22);
      ctx.strokeRect(x + w - 12, y + 22, 8, h - 22);
      ctx.beginPath();
      ctx.moveTo(x + w * 0.35, y + 12);
      ctx.lineTo(x + w * 0.5, y);
      ctx.lineTo(x + w * 0.65, y + 12);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'castle_brazier') {
      ctx.fillStyle = '#27272A';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 16);
      ctx.lineTo(x + w - 4, y + 16);
      ctx.lineTo(x + w * 0.75, y + h);
      ctx.lineTo(x + w * 0.25, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      this.drawFlameCluster(ctx, x + w / 2, y + 16, w * 0.85, time + obs.phase);
    }
    ctx.restore();
  }

  private drawFlameCluster(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    width: number,
    t: number
  ): void {
    const f1 = 22 + Math.sin(t * 14) * 6;
    const f2 = 16 + Math.cos(t * 17) * 5;
    // Ink-outlined high-contrast black & white flame
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.moveTo(cx - width / 2, baseY);
    ctx.quadraticCurveTo(cx - width * 0.2, baseY - f1, cx, baseY - f1 * 1.15);
    ctx.quadraticCurveTo(cx + width * 0.2, baseY - f2, cx + width / 2, baseY);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(cx - width * 0.28, baseY);
    ctx.quadraticCurveTo(cx, baseY - f1 * 0.85, cx + width * 0.28, baseY);
    ctx.fill();
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile, time: number): void {
    ctx.save();
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    ctx.translate(cx, cy);

    if (p.kind === 'fireball') {
      const pulse = 1 + Math.sin(time * 24 + p.phase) * 0.15;
      ctx.fillStyle = '#18181B';
      ctx.beginPath();
      ctx.arc(0, 0, 12 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Corte de aire (stark black & white crescent wave)
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(4, 0, 18, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(1, 0, 15, Math.PI * 0.72, Math.PI * 1.28);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawCollectible(ctx: CanvasRenderingContext2D, c: Collectible, time: number): void {
    ctx.save();
    const bob = Math.sin(time * 5 + c.phase) * 5;
    const cx = c.x;
    const cy = c.y + bob;

    if (c.kind === 'blue_flame') {
      // Luminous white flame with dark ink outline so it glows vividly in ink darkness
      const grad = ctx.createRadialGradient(cx, cy, 3, cx, cy, 32);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      grad.addColorStop(0.5, 'rgba(228, 228, 231, 0.5)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 16);
      ctx.quadraticCurveTo(cx + 12, cy - 2, cx, cy + 12);
      ctx.quadraticCurveTo(cx - 12, cy - 2, cx, cy - 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#18181B';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const isLeg = c.kind === 'legendary_key';
      const glow = ctx.createRadialGradient(cx, cy, 3, cx, cy, isLeg ? 40 : 28);
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, isLeg ? 40 : 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(cx, cy);
      ctx.scale(isLeg ? 1.35 : 1, isLeg ? 1.35 : 1);
      ctx.strokeStyle = '#09090B';
      ctx.fillStyle = isLeg ? '#FFFFFF' : '#27272A';
      ctx.lineWidth = 2.5;

      ctx.beginPath();
      ctx.arc(-8, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillRect(-1, -2, 18, 4);
      ctx.strokeRect(-1, -2, 18, 4);
      ctx.fillRect(10, 2, 3, 6);
      ctx.fillRect(15, 2, 3, 5);
    }

    ctx.restore();
  }

  private drawCastleDoor(
    ctx: CanvasRenderingContext2D,
    door: CastleDoor,
    groundY: number,
    time: number
  ): void {
    const { x, openProgress, isLegendary, opened } = door;
    ctx.save();
    // Stone doorframe / wall archway
    ctx.fillStyle = isLegendary ? '#FFFFFF' : '#D4D0C5';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 3;
    ctx.fillRect(x - 16, groundY - 210, 56, 210);
    ctx.strokeRect(x - 16, groundY - 210, 56, 210);

    // Movable heavy door / gate rising straight upward
    const lift = openProgress * 165;
    ctx.fillStyle = isLegendary ? '#27272A' : '#18181B';
    ctx.fillRect(x - 8, groundY - 165 - lift, 40, 165);
    ctx.strokeRect(x - 8, groundY - 165 - lift, 40, 165);

    // Vertical portcullis / wood plank lines
    ctx.strokeStyle = isLegendary ? '#71717A' : '#3F3F46';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 5, groundY - 165 - lift);
    ctx.lineTo(x + 5, groundY - lift);
    ctx.moveTo(x + 19, groundY - 165 - lift);
    ctx.lineTo(x + 19, groundY - lift);
    ctx.stroke();

    // Keyhole emblem when locked / still closed
    if (openProgress < 0.85) {
      const cy = groundY - 86 - lift;
      const pulse = !opened ? 0.8 + Math.sin(time * 5) * 0.2 : 0.5;
      ctx.fillStyle = isLegendary ? `rgba(255, 255, 255, ${pulse})` : '#F6F3EB';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x + 12, cy - 4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 9, cy);
      ctx.lineTo(x + 15, cy);
      ctx.lineTo(x + 17, cy + 12);
      ctx.lineTo(x + 7, cy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSanctuaryPedestal(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const px = state.pedestalX;
    const py = state.groundY;
    ctx.save();

    // Grand Ruined Royal Throne behind the pedestal
    const tx = px + 115;
    ctx.fillStyle = '#CFCAC0';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2.5;
    // Throne dais steps
    ctx.fillRect(tx - 65, py - 14, 130, 14);
    ctx.strokeRect(tx - 65, py - 14, 130, 14);
    ctx.fillRect(tx - 52, py - 26, 104, 12);
    ctx.strokeRect(tx - 52, py - 26, 104, 12);
    // High gothic throne backrest with broken crown spire
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.moveTo(tx - 26, py - 26);
    ctx.lineTo(tx - 26, py - 165);
    ctx.lineTo(tx - 10, py - 188);
    ctx.lineTo(tx, py - 168);
    ctx.lineTo(tx + 14, py - 196);
    ctx.lineTo(tx + 28, py - 162);
    ctx.lineTo(tx + 28, py - 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Throne armrests & seat
    ctx.fillStyle = '#52525B';
    ctx.fillRect(tx - 32, py - 74, 64, 12);
    ctx.strokeRect(tx - 32, py - 74, 64, 12);
    ctx.fillRect(tx - 32, py - 74, 10, 48);
    ctx.strokeRect(tx - 32, py - 74, 10, 48);
    ctx.fillRect(tx + 22, py - 74, 10, 48);
    ctx.strokeRect(tx + 22, py - 74, 10, 48);

    // Pure white celestial light shaft over the Sword Pedestal
    const beam = ctx.createLinearGradient(px, 0, px, py);
    beam.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
    beam.addColorStop(1, 'rgba(255, 255, 255, 0.55)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(px - 45, 0);
    ctx.lineTo(px + 45, 0);
    ctx.lineTo(px + 95, py);
    ctx.lineTo(px - 95, py);
    ctx.closePath();
    ctx.fill();

    // Inked Stone Pedestal
    ctx.fillStyle = '#D4D4D8';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2.5;
    ctx.fillRect(px - 34, py - 42, 68, 42);
    ctx.strokeRect(px - 34, py - 42, 68, 42);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px - 40, py - 48, 80, 10);
    ctx.strokeRect(px - 40, py - 48, 80, 10);

    // Legendary Sword embedded in pedestal
    if (state.cutsceneStage !== 'raise') {
      const liftOffset =
        state.cutsceneStage === 'extract' || state.cutsceneStage === 'purge'
          ? Math.min(24, state.cutsceneTimer * 18)
          : 0;
      ctx.save();
      ctx.translate(px, py - 48 - liftOffset);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.fillRect(-4, -52, 8, 52);
      ctx.strokeRect(-4, -52, 8, 52);
      ctx.fillStyle = '#18181B';
      ctx.fillRect(-16, -54, 32, 6);
      ctx.fillRect(-3.5, -70, 7, 16);
      ctx.beginPath();
      ctx.arc(0, -73, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
    for (const pt of particles) {
      const t = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = pt.alpha * t;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawDivineBeam(
    ctx: CanvasRenderingContext2D,
    player: Player,
    groundY: number,
    alpha: number,
    wide = false
  ): void {
    const cx = player.x + player.w / 2;
    const topHalf = wide ? 46 : 28;
    const botHalf = wide ? 128 : 76;
    ctx.save();
    ctx.globalAlpha = alpha;
    const grad = ctx.createLinearGradient(cx, 0, cx, groundY);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.45)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.85)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - topHalf, 0);
    ctx.lineTo(cx + topHalf, 0);
    ctx.lineTo(cx + botHalf, groundY);
    ctx.lineTo(cx - botHalf, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawDarknessMask(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const dCtx = this.darknessCtx;
    const w = this.darknessCanvas.width;
    const h = this.darknessCanvas.height;

    const lit = state.blueFlameTimer > 0;
    const baseDark = lit
      ? 0.28 + Math.max(0, 1 - state.blueFlameTimer / 2.2) * 0.5
      : 0.93;
    const finalDark = baseDark * state.darknessStrength;

    dCtx.save();
    dCtx.globalCompositeOperation = 'source-over';
    dCtx.clearRect(0, 0, w, h);
    dCtx.fillStyle = `rgba(10, 10, 10, ${finalDark})`;
    dCtx.fillRect(0, 0, w, h);

    dCtx.scale(0.5, 0.5);
    dCtx.globalCompositeOperation = 'destination-out';

    const px = state.player.x + state.player.w / 2;
    const py = state.player.y + state.player.h * 0.45;
    const playerRadius = lit
      ? 470 + Math.sin(state.time * 7) * 14
      : 125 + Math.sin(state.time * 4) * 5;

    const pGrad = dCtx.createRadialGradient(px, py, playerRadius * 0.25, px, py, playerRadius);
    pGrad.addColorStop(0, 'rgba(0,0,0,1)');
    pGrad.addColorStop(0.65, 'rgba(0,0,0,0.65)');
    pGrad.addColorStop(1, 'rgba(0,0,0,0)');
    dCtx.fillStyle = pGrad;
    dCtx.beginPath();
    dCtx.arc(px, py, playerRadius, 0, Math.PI * 2);
    dCtx.fill();

    for (const c of state.collectibles) {
      if (c.collected || c.kind !== 'blue_flame') continue;
      const r = 135;
      const cGrad = dCtx.createRadialGradient(c.x, c.y, 12, c.x, c.y, r);
      cGrad.addColorStop(0, 'rgba(0,0,0,1)');
      cGrad.addColorStop(1, 'rgba(0,0,0,0)');
      dCtx.fillStyle = cGrad;
      dCtx.beginPath();
      dCtx.arc(c.x, c.y, r, 0, Math.PI * 2);
      dCtx.fill();
    }

    if (state.divineBeamAlpha > 0.05) {
      const bGrad = dCtx.createRadialGradient(px, py, 40, px, py, 280);
      bGrad.addColorStop(0, `rgba(0,0,0,${state.divineBeamAlpha})`);
      bGrad.addColorStop(1, 'rgba(0,0,0,0)');
      dCtx.fillStyle = bGrad;
      dCtx.beginPath();
      dCtx.arc(px, py, 280, 0, Math.PI * 2);
      dCtx.fill();
    }

    if (state.introActive) {
      const beamStrength = Math.max(0.25, state.divineBeamAlpha);
      const r = 175 + beamStrength * 185;
      const iGrad = dCtx.createRadialGradient(px, py - 24, 55, px, py - 24, r);
      iGrad.addColorStop(0, `rgba(0,0,0,${Math.min(1, 0.72 + beamStrength * 0.28)})`);
      iGrad.addColorStop(0.62, `rgba(0,0,0,${0.48 + beamStrength * 0.3})`);
      iGrad.addColorStop(1, 'rgba(0,0,0,0)');
      dCtx.fillStyle = iGrad;
      dCtx.beginPath();
      dCtx.arc(px, py - 24, r, 0, Math.PI * 2);
      dCtx.fill();
    }

    dCtx.restore();
    ctx.drawImage(this.darknessCanvas, 0, 0, state.worldW, state.worldH);
  }

  private drawEnemyEyesInDarkness(ctx: CanvasRenderingContext2D, state: RenderState): void {
    // Stark white eyes gleaming through the black-ink darkness
    ctx.save();
    for (const e of state.enemies) {
      if (e.kind === 'orc') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(e.x + e.w / 2 - 17, e.y + e.h - 67, 5, 3.5);
      } else if (e.kind === 'imp') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(e.x + e.w / 2 - 10, e.y + e.h / 2 - 22, 4, 3);
        ctx.fillRect(e.x + e.w / 2 - 3, e.y + e.h / 2 - 22, 4, 3);
      } else if (e.kind === 'spider') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(e.x + e.w / 2 - 6, e.y + e.h / 2 + 8, 3, 3);
        ctx.fillRect(e.x + e.w / 2 + 3, e.y + e.h / 2 + 8, 3, 3);
      } else if (e.kind === 'ghost') {
        const a = e.corporeal ? 0.9 : 0.25;
        ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
        ctx.beginPath();
        ctx.arc(e.x + e.w / 2 - 6, e.y + e.h / 2 - 9, 2.5, 0, Math.PI * 2);
        ctx.arc(e.x + e.w / 2 + 5, e.y + e.h / 2 - 9, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawSwordLightPurge(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const cx = state.player.x + state.player.w / 2;
    const cy = state.player.y + 12;
    const r = state.swordLightRadius;
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    g.addColorStop(0.5, 'rgba(255, 255, 255, 0.6)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawLevelTransition(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { worldW, worldH, transitionStage, transitionProgress, transitionTitle, transitionSubtitle } =
      state;
    const t = Math.max(0, Math.min(1, transitionProgress));
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    let rectX = 0;
    let rectW = worldW;
    if (transitionStage === 'cover') {
      // Curtain slides from left edge rightward covering the screen
      rectX = 0;
      rectW = worldW * ease;
    } else if (transitionStage === 'hold') {
      rectX = 0;
      rectW = worldW;
    } else if (transitionStage === 'reveal') {
      // Curtain continues moving rightward off the screen revealing the new level
      rectX = worldW * ease;
      rectW = worldW - rectX;
    }

    ctx.save();
    ctx.fillStyle = '#09090B';
    ctx.fillRect(rectX - 2, 0, rectW + 4, worldH);

    // Subtle crisp edge line on the leading/trailing edge of the sweeping curtain
    if (transitionStage === 'cover' && rectW > 2 && rectW < worldW - 2) {
      ctx.fillStyle = 'rgba(246, 243, 235, 0.25)';
      ctx.fillRect(rectX + rectW - 2, 0, 2, worldH);
    } else if (transitionStage === 'reveal' && rectX > 2 && rectX < worldW - 2) {
      ctx.fillStyle = 'rgba(246, 243, 235, 0.25)';
      ctx.fillRect(rectX, 0, 2, worldH);
    }

    // Show level name cleanly when the screen is black
    if (transitionStage === 'hold' && transitionTitle) {
      const fadeIn = Math.min(1, t / 0.22);
      const fadeOut = Math.min(1, (1 - t) / 0.22);
      const alpha = Math.max(0, Math.min(fadeIn, fadeOut));

      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const cx = worldW / 2;
      const cy = worldH / 2;
      const titleSize = Math.max(26, Math.min(48, Math.round(worldW * 0.038)));

      // Delicate decorative rule above title
      ctx.strokeStyle = 'rgba(246, 243, 235, 0.38)';
      ctx.lineWidth = 1.5;
      const ruleW = Math.min(340, worldW * 0.38);
      ctx.beginPath();
      ctx.moveTo(cx - ruleW / 2, cy - titleSize * 1.05);
      ctx.lineTo(cx + ruleW / 2, cy - titleSize * 1.05);
      ctx.stroke();

      // Main level name
      ctx.font = `800 ${titleSize}px "Cinzel", Georgia, serif`;
      ctx.fillStyle = '#F6F3EB';
      ctx.fillText(transitionTitle, cx, cy - 6);

      // Subtle rule below title
      ctx.beginPath();
      ctx.moveTo(cx - ruleW / 2, cy + titleSize * 0.85);
      ctx.lineTo(cx + ruleW / 2, cy + titleSize * 0.85);
      ctx.stroke();

      if (transitionSubtitle) {
        const subSize = Math.max(13, Math.min(18, Math.round(worldW * 0.014)));
        ctx.font = `500 ${subSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(246, 243, 235, 0.78)';
        ctx.fillText(transitionSubtitle, cx, cy + titleSize * 0.85 + 26);
      }
    }

    ctx.restore();
  }

  private lerpHex(a: string, b: string, t: number): string {
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
    const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
    const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
    return `rgb(${r}, ${g}, ${bl})`;
  }
}
