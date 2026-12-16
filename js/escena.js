/**
 * Escena principal 2D en Canvas con estética tinta sobre papel.
 * Renderiza directamente sin WebGL ni dependencias externas (cero errores de contexto),
 * manteniendo encuadre responsivo en escritorio y móvil y desenfoque óptico limpio en Nivel 2.
 */

import { CONFIG } from './config.js';
import {
  drawCastleGate2D,
  drawCollectible2D,
  drawEnemy2D,
  drawIntroTree2D,
  drawKnight2D,
  drawObstacle2D,
  drawProjectile2D,
  drawThronePedestal2D,
} from './dibujo2d.js';

export class GameScene {
  constructor(container) {
    this.container = container;
    this.isSoftwareGl = false;

    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-label', 'Escenario 2D del juego');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.container.appendChild(this.canvas);

    // Lienzo de baja resolución para el fondo suavizado del Nivel 2 (sin ctx.filter ni espejismos)
    this.bgBuffer = document.createElement('canvas');
    this.bgBuffer.width = 240;
    this.bgBuffer.height = 135;
    this.bgCtx = this.bgBuffer.getContext('2d');

    this.worldW = 1280;
    this.worldH = 720;
    this.groundY = 570;
    this.resize();
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(320, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);

    const aspect = w / h;
    if (aspect >= CONFIG.SIMULATION.DESKTOP_ASPECT_THRESHOLD) {
      this.worldH = CONFIG.SIMULATION.WORLD_HEIGHT_DESKTOP;
      this.worldW = Math.round(this.worldH * aspect);
      this.groundY = 570;
    } else {
      this.worldW = CONFIG.SIMULATION.WORLD_WIDTH_MOBILE;
      this.worldH = Math.round(this.worldW / aspect);
      this.groundY = Math.round(this.worldH * 0.72);
    }
  }

  render(state) {
    const ctx = this.ctx;
    if (!ctx) return;

    const {
      screen,
      level,
      scrollX,
      time,
      darknessStrength,
      blueFlameTimer,
      divineBeamAlpha,
      player,
      entities,
      shakeX,
      shakeY,
      pedestalX,
      thronePedestalSpawned,
      swordLightRadius,
      cutsceneStage,
    } = state;

    const scale = this.canvas.width / this.worldW;
    ctx.save();
    ctx.scale(scale, scale);

    if (screen === 'INTRO') {
      this.renderIntro(ctx, player, time, divineBeamAlpha, entities.particles);
      ctx.restore();
      return;
    }

    ctx.translate(shakeX, shakeY);
    this.renderBackground(ctx, level, scrollX, time);
    this.renderGround(ctx, level, scrollX);

    if (level === 4 && (thronePedestalSpawned || screen === 'CUTSCENE' || screen === 'VICTORY')) {
      drawThronePedestal2D(
        ctx,
        pedestalX,
        this.groundY,
        time,
        cutsceneStage !== 'raise' && screen !== 'VICTORY'
      );
    }

    for (const o of entities.obstacles) {
      drawObstacle2D(ctx, o, this.groundY, time);
    }
    for (const d of entities.doors) {
      drawCastleGate2D(ctx, d, this.groundY);
    }
    for (const c of entities.collectibles) {
      drawCollectible2D(ctx, c, this.groundY, time);
    }
    for (const p of entities.pursuers) {
      drawEnemy2D(ctx, p, this.groundY, time);
    }
    for (const e of entities.enemies) {
      drawEnemy2D(ctx, e, this.groundY, time);
    }

    drawKnight2D(
      ctx,
      player.x + player.w * 0.5,
      this.groundY - player.y,
      player.pose,
      time,
      player.squashX,
      player.squashY,
      player.runCycle
    );

    for (const pr of entities.projectiles) {
      drawProjectile2D(ctx, pr, this.groundY, time);
    }
    this.renderParticles(ctx, entities.particles);

    if (divineBeamAlpha > 0.02) {
      this.renderDivineBeam(ctx, player.x + player.w * 0.5, divineBeamAlpha, 0.28);
    }

    // Nivel 1: velo de oscuridad en tinta disipado por llamas azules
    if (level === 1 && darknessStrength > 0.02) {
      this.renderDarknessVeil(ctx, player, entities.collectibles, darknessStrength, blueFlameTimer);
    }

    // Onda blanca purificadora de la Espada Legendaria
    if (swordLightRadius > 0) {
      const g = ctx.createRadialGradient(
        pedestalX,
        this.groundY - 70,
        12,
        pedestalX,
        this.groundY - 70,
        swordLightRadius
      );
      g.addColorStop(0, 'rgba(255,255,255,0.92)');
      g.addColorStop(0.6, 'rgba(255,250,235,0.4)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-40, -40, this.worldW + 80, this.worldH + 80);
    }

    ctx.restore();
  }

  renderIntro(ctx, player, time, beamAlpha, particles) {
    // Escenario íntimo oscuro del bosque con plano cercano del caballero dormido
    const sky = ctx.createLinearGradient(0, 0, 0, this.worldH);
    sky.addColorStop(0, '#121216');
    sky.addColorStop(0.7, '#222126');
    sky.addColorStop(1, '#141316');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.worldW, this.worldH);

    // Siluetas lejanas de árboles
    ctx.fillStyle = 'rgba(10, 10, 14, 0.55)';
    for (let i = 0; i < 9; i++) {
      const tx = (i / 8) * this.worldW;
      ctx.fillRect(tx - 16, 0, 32, this.groundY + 40);
    }

    const cx = this.worldW * 0.5;
    const isPortrait = this.worldW / this.worldH < 1;
    const zoom = isPortrait ? 1.55 : 1.75;

    ctx.save();
    ctx.translate(cx, this.groundY + (isPortrait ? 20 : 12));
    ctx.scale(zoom, zoom);

    // Suelo de bosque y claro de musgo
    ctx.fillStyle = '#252320';
    ctx.fillRect(-520, 0, 1040, 200);
    ctx.fillStyle = '#383630';
    ctx.beginPath();
    ctx.ellipse(0, 4, 160, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Árbol ancestral nudoso detrás del caballero
    drawIntroTree2D(ctx);

    // Haz de luz celestial descendente (sin figura de diosa ni etiqueta de hablante)
    if (beamAlpha > 0.02) {
      const grad = ctx.createLinearGradient(0, -360, 0, 16);
      grad.addColorStop(0, `rgba(255,248,225,${(beamAlpha * 0.48).toFixed(3)})`);
      grad.addColorStop(1, `rgba(255,248,225,${(beamAlpha * 0.14).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-26, -360);
      ctx.lineTo(26, -360);
      ctx.lineTo(118, 16);
      ctx.lineTo(-118, 16);
      ctx.closePath();
      ctx.fill();

      const floorGlow = ctx.createRadialGradient(8, 2, 6, 8, 2, 105);
      floorGlow.addColorStop(0, `rgba(255,248,220,${(beamAlpha * 0.34).toFixed(3)})`);
      floorGlow.addColorStop(1, 'rgba(255,248,220,0)');
      ctx.fillStyle = floorGlow;
      ctx.beginPath();
      ctx.ellipse(8, 2, 105, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Caballero dormido / arrodillado
    drawKnight2D(ctx, 8, 2, player.pose, time, 1, 1, 0);

    // Motas flotantes de luz
    ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
    for (const pt of particles) {
      const px = pt.x - (player.x + player.w * 0.5);
      const py = -pt.y;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.beginPath();
      ctx.arc(px, py, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  renderBackground(ctx, level, scrollX, time) {
    const w = this.worldW;
    const gy = this.groundY;

    if (level === 1) {
      // Nivel 1: El Bosque Tenebroso en tinta
      ctx.fillStyle = '#E6E2D8';
      ctx.fillRect(-40, -40, w + 80, this.worldH + 80);

      // Luna llena pálida
      ctx.fillStyle = '#F6F3EB';
      ctx.beginPath();
      ctx.arc(w * 0.8, 125, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(17,17,17,0.16)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Capa lejana de bosque
      const farStep = 140;
      const farOff = (scrollX * 0.2) % farStep;
      ctx.fillStyle = '#B8B3A8';
      for (let x = -farOff - farStep; x < w + farStep; x += farStep) {
        const idx = Math.round((x + scrollX * 0.2) / farStep);
        const h = 210 + (((idx * 47) % 85) + 85) % 85;
        ctx.fillRect(x, gy - h, 18, h);
        ctx.beginPath();
        ctx.ellipse(x + 9, gy - h, 56, 46, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Capa intermedia de árboles oscuros
      const midStep = 210;
      const midOff = (scrollX * 0.45) % midStep;
      ctx.fillStyle = '#4B4742';
      for (let x = -midOff - midStep; x < w + midStep; x += midStep) {
        const idx = Math.round((x + scrollX * 0.45) / midStep);
        const h = 260 + (((idx * 61) % 90) + 90) % 90;
        ctx.fillRect(x, gy - h, 26, h);
        ctx.beginPath();
        ctx.ellipse(x + 13, gy - h, 78, 56, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (level === 2) {
      // Nivel 2: La Capital — fondo suave óptico sin espejismos (búfer de baja resolución)
      this.renderCapitalSoftBackground(ctx, scrollX, time);
      return;
    }

    // Niveles 3 y 4: El Castillo y La Sala del Trono
    const isThrone = level === 4;
    ctx.fillStyle = isThrone ? '#DED9CC' : '#D0CFCC';
    ctx.fillRect(-40, -40, w + 80, this.worldH + 80);

    // Muro de fondo con sillería sutil
    ctx.strokeStyle = 'rgba(17,17,17,0.06)';
    ctx.lineWidth = 1;
    const brickOff = (scrollX * 0.25) % 80;
    for (let y = 40; y < gy; y += 44) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      for (let x = -brickOff + ((y / 44) % 2) * 40; x < w + 80; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 44);
        ctx.stroke();
      }
    }

    const span = 260;
    const off = (scrollX * 0.5) % span;
    for (let x = -off - span; x < w + span; x += span) {
      // Ventanal gótico
      ctx.fillStyle = isThrone ? 'rgba(255,244,208,0.72)' : 'rgba(244,245,248,0.62)';
      ctx.beginPath();
      ctx.rect(x + 100, gy - 330, 74, 185);
      ctx.arc(x + 137, gy - 330, 37, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(17,17,17,0.35)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Haz de luz oblicuo desde el ventanal
      const beam = ctx.createLinearGradient(x + 137, gy - 310, x + 220, gy);
      beam.addColorStop(0, isThrone ? 'rgba(255,246,214,0.22)' : 'rgba(255,255,255,0.14)');
      beam.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x + 104, gy - 310);
      ctx.lineTo(x + 170, gy - 310);
      ctx.lineTo(x + 265, gy);
      ctx.lineTo(x + 150, gy);
      ctx.closePath();
      ctx.fill();

      if (isThrone) {
        // Vitral con emblema de espada sagrada
        ctx.strokeStyle = '#C8A656';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x + 137, gy - 348);
        ctx.lineTo(x + 137, gy - 196);
        ctx.moveTo(x + 114, gy - 242);
        ctx.lineTo(x + 160, gy - 242);
        ctx.stroke();
      }

      // Columna gótica
      ctx.fillStyle = isThrone ? '#5A5650' : '#4C4C52';
      ctx.fillRect(x, 0, 48, gy);
      ctx.fillStyle = 'rgba(17,17,17,0.22)';
      ctx.fillRect(x, 0, 12, gy);
      ctx.fillStyle = '#36343A';
      ctx.fillRect(x - 6, gy - 24, 60, 24);

      if (isThrone) {
        // Estandarte real colgado
        ctx.fillStyle = '#252128';
        ctx.fillRect(x + 9, 86, 30, 134);
        ctx.fillStyle = '#C8A656';
        ctx.fillRect(x + 22, 96, 4, 110);
      }
    }
  }

  renderCapitalSoftBackground(ctx, scrollX, time) {
    const bw = this.bgBuffer.width;
    const bh = this.bgBuffer.height;
    const b = this.bgCtx;
    const w = this.worldW;
    const gy = this.groundY;
    const sy = bh / this.worldH;
    const bgy = gy * sy;

    // 1. Cielo ceniciento
    const sky = b.createLinearGradient(0, 0, 0, bgy);
    sky.addColorStop(0, '#CBC2B4');
    sky.addColorStop(1, '#DFD7CA');
    b.fillStyle = sky;
    b.fillRect(0, 0, bw, bh);

    const sx = bw / w;

    // 2. Montañas con cima redondeada (NO en punta)
    const mSpan = 420;
    const mOff = (scrollX * 0.1) % mSpan;
    b.fillStyle = '#ABA195';
    for (let x = -mOff - mSpan; x < w + mSpan; x += mSpan) {
      b.beginPath();
      b.ellipse((x + 210) * sx, bgy - 10, 250 * sx, 200 * sy, 0, Math.PI, 0);
      b.fill();
    }

    // 3. Muralla fortificada con torreones almenados entre montañas y edificios
    const wSpan = 380;
    const wOff = (scrollX * 0.24) % wSpan;
    b.fillStyle = '#756C63';
    b.fillRect(0, bgy - 165 * sy, bw, 165 * sy);
    for (let x = -wOff - wSpan; x < w + wSpan; x += wSpan) {
      for (let bx = 0; bx < wSpan; bx += 44) {
        b.fillRect((x + bx) * sx, bgy - 186 * sy, 24 * sx, 22 * sy);
      }
      // Torreón
      b.fillRect((x + 125) * sx, bgy - 255 * sy, 74 * sx, 255 * sy);
      for (let tx = 0; tx < 74; tx += 22) {
        b.fillRect((x + 125 + tx) * sx, bgy - 275 * sy, 14 * sx, 22 * sy);
      }
    }

    // 4. Edificios medievales lejanos en llamas (desenfoque óptico natural)
    const hSpan = 195;
    const hOff = (scrollX * 0.42) % hSpan;
    for (let x = -hOff - hSpan; x < w + hSpan; x += hSpan) {
      b.fillStyle = '#534B43';
      b.fillRect((x + 22) * sx, bgy - 135 * sy, 96 * sx, 135 * sy);
      b.beginPath();
      b.moveTo((x + 14) * sx, bgy - 135 * sy);
      b.lineTo((x + 70) * sx, bgy - 190 * sy);
      b.lineTo((x + 126) * sx, bgy - 135 * sy);
      b.closePath();
      b.fill();

      // Resplandor cálido de fuego en ventanas y tejado
      const pulse = 0.45 + Math.sin(time * 5 + x * 0.02) * 0.14;
      b.fillStyle = `rgba(255, 132, 42, ${pulse.toFixed(2)})`;
      b.fillRect((x + 56) * sx, bgy - 102 * sy, 24 * sx, 28 * sy);
      b.beginPath();
      b.arc((x + 70) * sx, bgy - 184 * sy, 18 * sx, 0, Math.PI * 2);
      b.fill();
    }

    // Dibujar búfer suavizado a pantalla completa (desenfoque óptico limpio y rápido)
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.bgBuffer, -40, -40, w + 80, this.worldH + 80);
    ctx.fillStyle = 'rgba(222, 212, 198, 0.24)';
    ctx.fillRect(-40, -40, w + 80, gy + 40);
    ctx.restore();
  }

  renderGround(ctx, level, scrollX) {
    const gy = this.groundY;
    ctx.fillStyle = level === 4 ? '#343236' : level === 2 ? '#45403B' : '#353433';
    ctx.fillRect(-40, gy, this.worldW + 80, this.worldH - gy + 40);

    // Borde superior / alfombra real en Nivel 4
    ctx.fillStyle = level === 4 ? '#611C20' : level === 2 ? '#615850' : '#57534C';
    ctx.fillRect(-40, gy, this.worldW + 80, 14);
    ctx.fillStyle = '#111111';
    ctx.fillRect(-40, gy, this.worldW + 80, 2.5);

    // Adoquines / marcas de movimiento
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    const step = 68;
    const off = scrollX % step;
    for (let x = -off; x < this.worldW + step; x += step) {
      ctx.fillRect(x, gy + 24, 34, 6);
      ctx.fillRect(x + 28, gy + 48, 28, 5);
    }
  }

  renderDarknessVeil(ctx, player, collectibles, darknessStrength, blueFlameTimer) {
    const lit = blueFlameTimer > 0 ? Math.min(1, blueFlameTimer / 1.5) : 0;
    const alpha = darknessStrength * (1 - lit * 0.72) * 0.78;
    const px = player.x + player.w * 0.5;
    const py = this.groundY - player.y - player.h * 0.5;
    const radius = 175 + lit * 260;

    const grad = ctx.createRadialGradient(px, py, 34, px, py, radius);
    grad.addColorStop(0, 'rgba(10,10,14,0)');
    grad.addColorStop(1, `rgba(10,10,14,${alpha.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(-40, -40, this.worldW + 80, this.worldH + 80);

    // Halo adicional en cada llama azul visible
    for (const c of collectibles) {
      if (c.kind !== 'blue_flame') continue;
      const cy = this.groundY - c.y;
      const g = ctx.createRadialGradient(c.x, cy, 4, c.x, cy, 68);
      g.addColorStop(0, 'rgba(155, 210, 255, 0.32)');
      g.addColorStop(1, 'rgba(155, 210, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.x, cy, 68, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  renderDivineBeam(ctx, x, alpha, maxOpacity) {
    const g = ctx.createLinearGradient(x, 0, x, this.groundY);
    g.addColorStop(0, `rgba(255,248,225,${(alpha * maxOpacity).toFixed(3)})`);
    g.addColorStop(1, `rgba(255,248,225,${(alpha * 0.08).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 36, 0);
    ctx.lineTo(x + 36, 0);
    ctx.lineTo(x + 115, this.groundY);
    ctx.lineTo(x - 115, this.groundY);
    ctx.closePath();
    ctx.fill();
  }

  renderParticles(ctx, pts) {
    for (const pt of pts) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = `#${pt.color.toString(16).padStart(6, '0')}`;
      ctx.beginPath();
      ctx.arc(pt.x, this.groundY - pt.y, Math.max(1.8, pt.size * 30), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
