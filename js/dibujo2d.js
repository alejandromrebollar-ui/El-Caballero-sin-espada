/**
 * Biblioteca de dibujo procedural 2D en estilo tinta sobre papel.
 * Dibuja al pequeño caballero cabezón (con yelmo y capa), el árbol de la cinemática,
 * los seis enemigos con siluetas detalladas, obstáculos, coleccionables, proyectiles,
 * puertas verticales y el pedestal real.
 */

export const INK = {
  paper: '#F6F3EB',
  paperWarm: '#EFEAE0',
  black: '#111111',
  dark: '#1C1C21',
  mid: '#3F3F46',
  slate: '#52525B',
  muted: '#71717A',
  stone: '#A1A1AA',
  light: '#E4E4E7',
  white: '#FFFFFF',
  wood: '#4B3A2C',
  woodDark: '#2E231A',
  gold: '#C8A656',
  fireOuter: '#E8531A',
  fireInner: '#FFD074',
  blueGlow: '#8CC8FF',
  blueCore: '#EAF6FF',
};

function drawInkOutline(ctx, width = 2.2) {
  ctx.strokeStyle = INK.black;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * Pequeño caballero cabezón sin espada (proporciones compactas estilo clásico,
 * yelmo grande redondeado con penacho y capa fluida). Pivote en los pies (y = 0).
 */
export function drawKnight2D(ctx, x, y, pose, time, sx = 1, sy = 1, runCycle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);

  // Sombra suave bajo el caballero
  if (pose !== 'sleep') {
    ctx.fillStyle = 'rgba(17, 17, 17, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 14.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- Pose durmiendo junto al árbol ancestral ----
  if (pose === 'sleep') {
    const breath = Math.sin(time * 1.9) * 1.0;

    // Capa oscura extendida como manta acogedora
    ctx.fillStyle = '#1B1B22';
    ctx.beginPath();
    ctx.moveTo(-26, 2);
    ctx.quadraticCurveTo(-22, -20, -2, -22 + breath);
    ctx.quadraticCurveTo(14, -20, 18, 2);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 2.2);

    // Pliegue interior de la capa
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-18, -2);
    ctx.quadraticCurveTo(-12, -14, 2, -14 + breath);
    ctx.stroke();

    // Botitas pequeñas asomando
    ctx.fillStyle = '#1E1E24';
    ctx.beginPath();
    ctx.roundRect(10, -8, 12, 8.5, 4);
    ctx.fill();
    drawInkOutline(ctx, 2.0);
    ctx.beginPath();
    ctx.roundRect(16, -6, 11, 7.5, 3.5);
    ctx.fill();
    drawInkOutline(ctx, 2.0);

    // Torso compacto recostado
    ctx.save();
    ctx.translate(-4, -15 + breath);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#E2E2E6';
    ctx.beginPath();
    ctx.roundRect(-9.5, -8, 19, 16, 6);
    ctx.fill();
    drawInkOutline(ctx, 2.1);
    ctx.fillStyle = INK.dark;
    ctx.fillRect(-9, 1, 18, 4.5);
    ctx.fillStyle = INK.gold;
    ctx.beginPath();
    ctx.arc(0, -5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    drawInkOutline(ctx, 1.3);

    // Gran yelmo redondeado apoyado y dormido
    ctx.translate(1, -18);
    ctx.rotate(0.28);
    drawKnightHelmet2D(ctx, 0, 0, -2, true);
    ctx.restore();

    ctx.restore();
    return;
  }

  const isRunning = pose === 'run' || pose === 'walk_cutscene';
  const stride = isRunning ? Math.sin(runCycle * 1.15) : 0;
  const bob = isRunning ? Math.abs(Math.cos(runCycle * 1.15)) * 3.8 : 0;
  const kneelDrop = pose === 'kneel' ? 9 : pose === 'pull_sword' ? 4 : 0;
  const bodyTilt =
    pose === 'kneel'
      ? 0.2
      : pose === 'pull_sword'
        ? 0.26
        : pose === 'raise_sword'
          ? -0.06
          : pose === 'jump'
            ? -0.1
            : pose === 'fall'
              ? 0.1
              : 0.11;

  ctx.translate(0, kneelDrop - bob);

  const capeWave = Math.sin(time * 10 + runCycle * 0.6) * (isRunning ? 7.5 : 3);
  const capeLift = pose === 'jump' ? -6 : pose === 'fall' ? -18 : 0;

  // ---- Capa fluida de gran presencia detrás del cuerpo ----
  ctx.save();
  // Forro oscuro exterior
  ctx.fillStyle = '#18181F';
  ctx.beginPath();
  ctx.moveTo(-4, -27);
  ctx.quadraticCurveTo(
    -20,
    -24 + capeLift * 0.4 + capeWave * 0.35,
    -35 - (isRunning ? 8 : 2),
    -9 + capeLift + capeWave
  );
  ctx.quadraticCurveTo(-28, -5 + capeLift * 0.8 + capeWave * 0.5, -20, -6 + capeLift * 0.5);
  ctx.quadraticCurveTo(-13, -10, -3, -12);
  ctx.closePath();
  ctx.fill();
  drawInkOutline(ctx, 2.0);
  // Luz y pliegue en la tela de la capa
  ctx.strokeStyle = 'rgba(246, 243, 235, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-8, -23);
  ctx.quadraticCurveTo(-20, -18 + capeLift * 0.3, -28 - (isRunning ? 5 : 0), -10 + capeLift * 0.8 + capeWave * 0.8);
  ctx.stroke();
  ctx.restore();

  // ---- Piernas cortitas y botitas gruesas (estilo pequeño Mario) ----
  // Pierna trasera
  ctx.save();
  ctx.translate(-3.5, -12);
  ctx.rotate(pose === 'jump' ? 0.65 : pose === 'fall' ? -0.45 : -stride * 0.85);
  ctx.fillStyle = '#2A2A32';
  ctx.beginPath();
  ctx.roundRect(-4, 0, 8, 9, 3);
  ctx.fill();
  drawInkOutline(ctx, 1.8);
  ctx.fillStyle = '#16161B';
  ctx.beginPath();
  ctx.roundRect(-4.5, 5.5, 11.5, 7, 3.5);
  ctx.fill();
  drawInkOutline(ctx, 1.8);
  ctx.restore();

  // Pierna delantera
  ctx.save();
  ctx.translate(4, -12);
  ctx.rotate(pose === 'jump' ? -0.6 : pose === 'fall' ? 0.55 : stride * 0.85);
  ctx.fillStyle = '#3A3A44';
  ctx.beginPath();
  ctx.roundRect(-4, 0, 8, 9, 3);
  ctx.fill();
  drawInkOutline(ctx, 1.8);
  ctx.fillStyle = '#1B1B22';
  ctx.beginPath();
  ctx.roundRect(-4, 5.5, 12, 7, 3.5);
  ctx.fill();
  drawInkOutline(ctx, 1.8);
  ctx.restore();

  // ---- Torso rechoncho + gran cabeza/yelmo ----
  ctx.save();
  ctx.translate(0, -11);
  ctx.rotate(bodyTilt);

  // Brazo trasero breve
  ctx.save();
  ctx.translate(-5, -11);
  ctx.rotate(pose === 'jump' ? -0.5 : stride * 0.7);
  ctx.fillStyle = '#2D2D36';
  ctx.beginPath();
  ctx.roundRect(-3.5, 0, 7, 10, 3.5);
  ctx.fill();
  drawInkOutline(ctx, 1.6);
  ctx.restore();

  // Coraza pequeña y redondeada
  ctx.fillStyle = '#E4E4E8';
  ctx.beginPath();
  ctx.roundRect(-10.5, -17, 21, 18, 7);
  ctx.fill();
  // Sombra de grabado en el costado izquierdo
  ctx.fillStyle = 'rgba(17,17,17,0.14)';
  ctx.beginPath();
  ctx.roundRect(-10.5, -17, 8, 18, [7, 0, 0, 7]);
  ctx.fill();
  drawInkOutline(ctx, 2.2);

  // Cinturón oscuro con hebilla dorada
  ctx.fillStyle = INK.dark;
  ctx.fillRect(-10, -6.5, 20, 4.5);
  ctx.fillStyle = INK.gold;
  ctx.fillRect(-2.5, -6.8, 5, 5);

  // Broche dorado de la capa en el cuello
  ctx.fillStyle = INK.gold;
  ctx.beginPath();
  ctx.arc(0, -15.5, 3.2, 0, Math.PI * 2);
  ctx.fill();
  drawInkOutline(ctx, 1.4);

  // Brazo delantero (puño arriba en el salto, espada en escena final)
  ctx.save();
  ctx.translate(4, -12);
  if (pose === 'raise_sword') {
    ctx.rotate(-2.55);
  } else if (pose === 'pull_sword') {
    ctx.rotate(-1.0);
  } else if (pose === 'jump') {
    // Puño clásico hacia arriba al saltar
    ctx.rotate(-2.45);
  } else if (pose === 'fall') {
    ctx.rotate(-1.45);
  } else if (pose === 'kneel') {
    ctx.rotate(-0.2);
  } else {
    ctx.rotate(-stride * 0.78);
  }
  ctx.fillStyle = '#4A4A55';
  ctx.beginPath();
  ctx.roundRect(-3.8, -1, 7.6, 11, 3.5);
  ctx.fill();
  drawInkOutline(ctx, 1.7);
  // Guantelete redondito
  ctx.fillStyle = '#ECECF0';
  ctx.beginPath();
  ctx.arc(0, 10, 4.2, 0, Math.PI * 2);
  ctx.fill();
  drawInkOutline(ctx, 1.6);

  if (pose === 'raise_sword') {
    ctx.save();
    ctx.translate(0, 10);
    ctx.rotate(2.55);
    drawLegendarySword2D(ctx, 0, 0, 0.88);
    ctx.restore();
  }
  ctx.restore();

  // ---- GRAN YELMO CABEZÓN (ocupa más de la mitad del personaje) ----
  const plumeWave = capeWave * 0.75 + (pose === 'jump' ? 3 : 0);
  drawKnightHelmet2D(ctx, 0.5, -29, plumeWave, false);

  ctx.restore();
  ctx.restore();
}

/**
 * Gran yelmo medieval redondeado con penacho, visera, remaches y ojos expresivos.
 */
function drawKnightHelmet2D(ctx, x, y, plumeWave, sleeping) {
  ctx.save();
  ctx.translate(x, y);

  // Penacho grande y juguetón detrás del yelmo
  ctx.fillStyle = '#24242C';
  ctx.beginPath();
  ctx.moveTo(-4, -15);
  ctx.quadraticCurveTo(-18, -28 + plumeWave * 0.25, -26, -15 + plumeWave * 0.5);
  ctx.quadraticCurveTo(-19, -9 + plumeWave * 0.3, -15, -2 + plumeWave * 0.2);
  ctx.quadraticCurveTo(-12, -10, -2, -12);
  ctx.closePath();
  ctx.fill();
  drawInkOutline(ctx, 1.9);

  // Cúpula principal del yelmo (bien cabezona)
  ctx.fillStyle = '#EFEFF3';
  ctx.beginPath();
  ctx.roundRect(-16.5, -16.5, 33, 29, [16, 16, 10, 10]);
  ctx.fill();
  // Sombra de volumen izquierda
  ctx.fillStyle = 'rgba(17, 17, 17, 0.13)';
  ctx.beginPath();
  ctx.roundRect(-16.5, -16.5, 11.5, 29, [16, 0, 0, 10]);
  ctx.fill();
  // Brillo metálico superior
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.ellipse(-2, -10, 9.5, 3.6, -0.18, 0, Math.PI * 2);
  ctx.fill();
  drawInkOutline(ctx, 2.4);

  // Cresta central metálica del yelmo
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-2, -16.5);
  ctx.quadraticCurveTo(2, -11, 2, -6);
  ctx.stroke();

  // Visera oscura amplia
  ctx.fillStyle = INK.black;
  ctx.beginPath();
  ctx.roundRect(-2, -4, 17.5, 11, 4);
  ctx.fill();

  // Borde/ceja de acero sobre la visera
  ctx.strokeStyle = '#D4D4DA';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-2, -4.5);
  ctx.quadraticCurveTo(7, -6.5, 15.5, -4);
  ctx.stroke();

  // Remaches del yelmo
  ctx.fillStyle = '#71717A';
  ctx.beginPath();
  ctx.arc(-8, 7.5, 1.6, 0, Math.PI * 2);
  ctx.arc(-13, 2, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Ojos dentro de la visera
  if (sleeping) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(2, 1.5);
    ctx.quadraticCurveTo(4.5, 3.5, 7, 1.5);
    ctx.moveTo(9, 1.5);
    ctx.quadraticCurveTo(11.5, 3.5, 13.5, 1.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = INK.white;
    ctx.beginPath();
    ctx.roundRect(2.5, -1, 4.4, 5.4, 2);
    ctx.roundRect(9.2, -1, 4.4, 5.4, 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawLegendarySword2D(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const glow = ctx.createRadialGradient(0, -34, 4, 0, -34, 34);
  glow.addColorStop(0, 'rgba(255,255,255,0.85)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -34, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(0, -68);
  ctx.lineTo(5.5, -52);
  ctx.lineTo(4.5, -8);
  ctx.lineTo(-4.5, -8);
  ctx.lineTo(-5.5, -52);
  ctx.closePath();
  ctx.fill();
  drawInkOutline(ctx, 1.8);
  ctx.strokeStyle = 'rgba(17,17,17,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(0, -12);
  ctx.stroke();

  ctx.fillStyle = INK.gold;
  ctx.beginPath();
  ctx.roundRect(-14, -9, 28, 6, 2);
  ctx.fill();
  drawInkOutline(ctx, 1.6);

  ctx.fillStyle = INK.dark;
  ctx.fillRect(-3, -3, 6, 13);
  ctx.fillStyle = INK.gold;
  ctx.beginPath();
  ctx.arc(0, 12, 4.2, 0, Math.PI * 2);
  ctx.fill();
  drawInkOutline(ctx, 1.4);

  ctx.restore();
}

/**
 * Árbol ancestral nudoso para la escena de introducción.
 */
export function drawIntroTree2D(ctx) {
  ctx.save();
  ctx.fillStyle = '#26201B';
  ctx.beginPath();
  ctx.moveTo(-88, 6);
  ctx.quadraticCurveTo(-70, -60, -76, -155);
  ctx.quadraticCurveTo(-84, -225, -135, -260);
  ctx.lineTo(-104, -268);
  ctx.quadraticCurveTo(-60, -235, -48, -195);
  ctx.quadraticCurveTo(-30, -240, 26, -274);
  ctx.lineTo(42, -262);
  ctx.quadraticCurveTo(-18, -224, -20, -155);
  ctx.quadraticCurveTo(-16, -65, -4, 6);
  ctx.quadraticCurveTo(-48, 12, -88, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0F0D0B';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(246, 243, 235, 0.14)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-62, -16);
  ctx.quadraticCurveTo(-50, -90, -58, -170);
  ctx.moveTo(-36, -10);
  ctx.quadraticCurveTo(-32, -85, -40, -155);
  ctx.moveTo(-48, -120);
  ctx.quadraticCurveTo(-60, -170, -95, -228);
  ctx.stroke();

  ctx.fillStyle = '#221C17';
  ctx.beginPath();
  ctx.moveTo(-80, -10);
  ctx.quadraticCurveTo(-125, 0, -154, 14);
  ctx.quadraticCurveTo(-110, 12, -62, 6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#181A18';
  const blobs = [
    [-46, -262, 138, 68],
    [-132, -240, 88, 52],
    [52, -242, 92, 50],
    [-18, -296, 100, 48],
  ];
  for (const [bx, by, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Enemigos 2D estilizados en tinta sobre papel con siluetas muy expresivas.
 */
export function drawEnemy2D(ctx, e, groundY, time) {
  const cx = e.x + e.w * 0.5;
  const by = groundY - e.y;
  ctx.save();
  ctx.translate(cx, by);
  if (e.facingRight) ctx.scale(-1, 1);

  if (e.vaporizing) {
    const t = Math.min(1, (e.vaporizeTimer || 0) / 0.85);
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.scale(1 - t * 0.75, 1 - t * 0.75);
    ctx.translate(0, -t * 32);
  }

  if (e.kind === 'orc') {
    const stride = Math.sin(time * 9 + e.phase) * 7.5;
    const swing = e.attackAnim > 0 ? Math.sin(e.attackAnim * Math.PI) * 1.15 : 0;

    // Sombra
    ctx.fillStyle = 'rgba(17,17,17,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 22, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Piernas robustas y botas de cuero
    ctx.fillStyle = '#1E1E24';
    ctx.beginPath();
    ctx.roundRect(-14 + stride * 0.5, -21, 11, 21, 4);
    ctx.roundRect(4 - stride * 0.5, -21, 11, 21, 4);
    ctx.fill();
    drawInkOutline(ctx, 2);

    // Taparrabos desgarrado con hebilla
    ctx.fillStyle = '#3B2F26';
    ctx.beginPath();
    ctx.moveTo(-18, -28);
    ctx.lineTo(18, -28);
    ctx.lineTo(15, -14);
    ctx.lineTo(5, -18);
    ctx.lineTo(-4, -12);
    ctx.lineTo(-16, -16);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 1.8);

    // Torso corpulento y encorvado
    ctx.fillStyle = '#31323A';
    ctx.beginPath();
    ctx.moveTo(-22, -26);
    ctx.quadraticCurveTo(-26, -48, -14, -58);
    ctx.quadraticCurveTo(6, -64, 21, -50);
    ctx.quadraticCurveTo(25, -36, 18, -26);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 2.3);

    // Cinturón de hierro con tachuelas
    ctx.fillStyle = '#19191F';
    ctx.fillRect(-19, -30, 38, 6);
    ctx.fillStyle = '#A1A1AA';
    ctx.fillRect(-4, -31, 8, 8);

    // Hombrera de hierro con pinchos
    ctx.fillStyle = '#52525C';
    ctx.beginPath();
    ctx.arc(8, -50, 11, Math.PI, 0);
    ctx.lineTo(18, -42);
    ctx.lineTo(-2, -42);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 1.8);
    ctx.fillStyle = '#D4D4D8';
    ctx.beginPath();
    ctx.moveTo(6, -60);
    ctx.lineTo(10, -70);
    ctx.lineTo(13, -59);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 1.4);

    // Cabeza feroz con mandíbula adelantada
    ctx.fillStyle = '#25262E';
    ctx.beginPath();
    ctx.roundRect(-19, -69, 27, 23, 7);
    ctx.fill();
    drawInkOutline(ctx, 2.2);

    // Oreja puntiaguda y coleta oscura
    ctx.fillStyle = '#25262E';
    ctx.beginPath();
    ctx.moveTo(5, -62);
    ctx.lineTo(16, -67);
    ctx.lineTo(8, -55);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 1.6);
    ctx.fillStyle = '#141418';
    ctx.beginPath();
    ctx.moveTo(0, -69);
    ctx.quadraticCurveTo(10, -80, 18, -72);
    ctx.quadraticCurveTo(10, -69, 4, -67);
    ctx.closePath();
    ctx.fill();

    // Dos colmillos inferiores sobresaliendo
    ctx.fillStyle = INK.paper;
    ctx.beginPath();
    ctx.moveTo(-14, -50);
    ctx.lineTo(-19, -60);
    ctx.lineTo(-10, -51);
    ctx.moveTo(-6, -49);
    ctx.lineTo(-8, -57);
    ctx.lineTo(-2, -50);
    ctx.fill();
    drawInkOutline(ctx, 1.2);

    // Ceño fruncido y ojo encendido
    ctx.fillStyle = '#FF5A36';
    ctx.beginPath();
    ctx.arc(-11, -60, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK.black;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-16, -64);
    ctx.lineTo(-6, -61.5);
    ctx.stroke();

    // Brazo grueso + garrote con anillos y pinchos
    ctx.save();
    ctx.translate(-8, -42);
    ctx.rotate(-0.52 - swing);
    ctx.fillStyle = '#4A3828';
    ctx.beginPath();
    ctx.moveTo(2, -4);
    ctx.lineTo(-34, -10);
    ctx.lineTo(-38, 2);
    ctx.lineTo(-32, 9);
    ctx.lineTo(2, 4);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 2.0);
    // Anillo metálico y pinchos
    ctx.fillStyle = '#71717A';
    ctx.fillRect(-28, -9, 5, 17);
    ctx.fillStyle = '#E4E4E7';
    ctx.beginPath();
    ctx.moveTo(-30, -9);
    ctx.lineTo(-33, -17);
    ctx.lineTo(-24, -9);
    ctx.moveTo(-26, 8);
    ctx.lineTo(-28, 15);
    ctx.lineTo(-20, 7);
    ctx.fill();
    drawInkOutline(ctx, 1.2);
    ctx.restore();
  } else if (e.kind === 'imp') {
    const flap = Math.sin(time * 18 + e.phase) * 16;
    const tailWave = Math.sin(time * 10 + e.phase) * 8;

    // Cola con punta de flecha
    ctx.strokeStyle = INK.black;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(8, -14);
    ctx.quadraticCurveTo(26, -4 + tailWave, 32, -16 + tailWave);
    ctx.stroke();
    ctx.fillStyle = '#18181D';
    ctx.beginPath();
    ctx.moveTo(32, -16 + tailWave);
    ctx.lineTo(39, -22 + tailWave);
    ctx.lineTo(36, -12 + tailWave);
    ctx.closePath();
    ctx.fill();

    // Ala trasera (profundidad)
    ctx.fillStyle = '#25252C';
    ctx.beginPath();
    ctx.moveTo(-2, -26);
    ctx.quadraticCurveTo(10, -56 + flap * 0.8, 28, -40 + flap * 0.6);
    ctx.lineTo(14, -20);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 1.6);

    // Ala delantera con membrana festoneada
    ctx.fillStyle = '#141418';
    ctx.beginPath();
    ctx.moveTo(2, -25);
    ctx.quadraticCurveTo(20, -58 + flap, 38, -32 + flap * 0.8);
    ctx.quadraticCurveTo(27, -28 + flap * 0.5, 22, -20 + flap * 0.3);
    ctx.quadraticCurveTo(15, -22, 10, -14);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 1.9);
    // Nervaduras del ala
    ctx.strokeStyle = 'rgba(246,243,235,0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(4, -24);
    ctx.lineTo(24, -36 + flap * 0.7);
    ctx.moveTo(4, -24);
    ctx.lineTo(22, -20 + flap * 0.3);
    ctx.stroke();

    // Patitas con garras colgando
    ctx.fillStyle = '#1C1C22';
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(-9, 0);
    ctx.lineTo(-3, -2);
    ctx.moveTo(4, -10);
    ctx.lineTo(6, 0);
    ctx.lineTo(10, -3);
    ctx.stroke();

    // Cuerpo menudo diabólico
    ctx.fillStyle = '#27272E';
    ctx.beginPath();
    ctx.ellipse(0, -24, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    drawInkOutline(ctx, 2.1);

    // Cabeza grande expresiva
    ctx.fillStyle = '#1E1E24';
    ctx.beginPath();
    ctx.ellipse(-2, -36, 13, 11.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    drawInkOutline(ctx, 2.1);

    // Cuernos curvados
    ctx.fillStyle = INK.paper;
    ctx.beginPath();
    ctx.moveTo(-6, -45);
    ctx.quadraticCurveTo(-16, -58, -6, -61);
    ctx.quadraticCurveTo(-8, -53, -1, -46);
    ctx.moveTo(3, -45);
    ctx.quadraticCurveTo(14, -56, 16, -46);
    ctx.quadraticCurveTo(9, -46, 6, -41);
    ctx.fill();
    drawInkOutline(ctx, 1.4);

    // Ojos brillantes y sonrisa dentada
    ctx.fillStyle = INK.white;
    ctx.beginPath();
    ctx.ellipse(-9, -37, 3.2, 4, -0.2, 0, Math.PI * 2);
    ctx.ellipse(-1.5, -37, 3.2, 4, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK.paper;
    ctx.beginPath();
    ctx.moveTo(-11, -30);
    ctx.quadraticCurveTo(-5, -25, 2, -30);
    ctx.lineTo(-1, -28);
    ctx.lineTo(-4, -30.5);
    ctx.lineTo(-7, -28);
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === 'spider') {
    if (e.spiderState !== 'landed') {
      ctx.strokeStyle = 'rgba(17,17,17,0.52)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(0, -by - 20);
      ctx.stroke();
    }
    const wiggle = e.spiderState === 'telegraph' ? Math.sin(time * 52) * 3.5 : 0;
    ctx.translate(wiggle, 0);

    // 8 patas articuladas de dos segmentos
    ctx.strokeStyle = INK.black;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 4; i++) {
      const phase = time * 14 + i * 1.3;
      const lift = e.spiderState === 'landed' ? Math.max(0, Math.sin(phase)) * 5 : Math.sin(phase) * 3.5;
      const sx = -8 + i * 5.8;
      ctx.lineWidth = 2.8;
      // Izquierda
      ctx.beginPath();
      ctx.moveTo(sx, -16);
      ctx.lineTo(sx - 12 - i * 1.8, -32 + lift);
      ctx.lineTo(sx - 21 - i * 2.2, -3 + lift * 0.4);
      ctx.stroke();
      // Derecha
      ctx.beginPath();
      ctx.moveTo(sx, -16);
      ctx.lineTo(sx + 12 + i * 1.8, -32 - lift);
      ctx.lineTo(sx + 21 + i * 2.2, -3 - lift * 0.4);
      ctx.stroke();
    }

    // Abdomen bulboso con marcas de tinta
    ctx.fillStyle = '#18181D';
    ctx.beginPath();
    ctx.ellipse(7, -20, 17, 13.5, 0.12, 0, Math.PI * 2);
    ctx.fill();
    drawInkOutline(ctx, 2.2);
    // Marca pálida en el lomo
    ctx.fillStyle = 'rgba(246, 243, 235, 0.25)';
    ctx.beginPath();
    ctx.moveTo(4, -29);
    ctx.lineTo(10, -21);
    ctx.lineTo(4, -14);
    ctx.lineTo(-1, -21);
    ctx.closePath();
    ctx.fill();

    // Cefalotórax
    ctx.fillStyle = '#24242B';
    ctx.beginPath();
    ctx.arc(-10, -15, 9.5, 0, Math.PI * 2);
    ctx.fill();
    drawInkOutline(ctx, 2.0);

    // Colmillos / quelíceros
    ctx.fillStyle = '#D4D4D8';
    ctx.beginPath();
    ctx.moveTo(-16, -10);
    ctx.lineTo(-22, -3);
    ctx.lineTo(-13, -7);
    ctx.moveTo(-12, -9);
    ctx.lineTo(-15, -2);
    ctx.lineTo(-9, -7);
    ctx.fill();

    // Racimo de 6 ojos rojos
    ctx.fillStyle = '#FF4229';
    [
      [-15.5, -18, 2.3],
      [-11, -18.5, 2.4],
      [-6.5, -17.5, 1.8],
      [-16.5, -14, 1.5],
      [-12.5, -14, 1.6],
      [-8.5, -14.5, 1.4],
    ].forEach(([ex, ey, r]) => {
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (e.kind === 'dark_knight') {
    const stride = Math.sin(time * 7 + e.phase) * 6;
    const slashAnim = e.attackAnim > 0 ? Math.sin(e.attackAnim * Math.PI) : 0;
    const capeWave = Math.sin(time * 7 + e.phase) * 6;

    // Sombra amplia
    ctx.fillStyle = 'rgba(17,17,17,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 22, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Capa larga hecha jirones
    ctx.fillStyle = '#111115';
    ctx.beginPath();
    ctx.moveTo(4, -70);
    ctx.quadraticCurveTo(22, -48, 32 + capeWave, -10);
    ctx.lineTo(20 + capeWave * 0.6, -16);
    ctx.lineTo(14 + capeWave * 0.4, -4);
    ctx.lineTo(2, -16);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 2);

    // Grebas / piernas acorazadas
    ctx.fillStyle = '#1D1D24';
    ctx.beginPath();
    ctx.roundRect(-12 + stride * 0.45, -31, 9.5, 31, 3);
    ctx.roundRect(3 - stride * 0.45, -31, 9.5, 31, 3);
    ctx.fill();
    drawInkOutline(ctx, 2);

    // Coraza gótica estriada
    ctx.fillStyle = '#26262F';
    ctx.beginPath();
    ctx.moveTo(-17, -66);
    ctx.lineTo(17, -66);
    ctx.lineTo(13, -30);
    ctx.lineTo(-13, -30);
    ctx.closePath();
    ctx.fill();
    // Faldón de placas
    ctx.fillStyle = '#1A1A22';
    ctx.fillRect(-15, -38, 30, 9);
    drawInkOutline(ctx, 2.3);
    // Grabado central vertical
    ctx.strokeStyle = 'rgba(246,243,235,0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.lineTo(0, -39);
    ctx.stroke();

    // Hombreras puntiagudas
    ctx.fillStyle = '#32323D';
    ctx.beginPath();
    ctx.moveTo(-18, -68);
    ctx.lineTo(-27, -76);
    ctx.lineTo(-15, -56);
    ctx.lineTo(-8, -62);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 1.8);
    ctx.beginPath();
    ctx.moveTo(18, -68);
    ctx.lineTo(27, -76);
    ctx.lineTo(15, -56);
    ctx.lineTo(8, -62);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 1.8);

    // Yelmo coronado con cuernos imponentes
    ctx.fillStyle = '#18181E';
    ctx.beginPath();
    ctx.moveTo(-12, -66);
    ctx.lineTo(-13, -84);
    ctx.lineTo(0, -90);
    ctx.lineTo(13, -84);
    ctx.lineTo(12, -66);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 2.2);
    // Cuernos curvados
    ctx.fillStyle = '#B4B4BE';
    ctx.beginPath();
    ctx.moveTo(-10, -82);
    ctx.quadraticCurveTo(-22, -94, -18, -104);
    ctx.quadraticCurveTo(-12, -92, -4, -85);
    ctx.moveTo(10, -82);
    ctx.quadraticCurveTo(22, -94, 18, -104);
    ctx.quadraticCurveTo(12, -92, 4, -85);
    ctx.fill();
    drawInkOutline(ctx, 1.6);
    // Rendija del visor carmesí
    ctx.fillStyle = '#FF4229';
    ctx.fillRect(-11, -76, 13, 3.8);
    ctx.fillStyle = 'rgba(255, 66, 41, 0.32)';
    ctx.fillRect(-14, -79, 19, 10);

    // Espadón oscuro con guarda y acanaladura
    ctx.save();
    ctx.translate(-14, -48);
    ctx.rotate(-0.48 - slashAnim * 1.25);
    ctx.fillStyle = '#82828E';
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.lineTo(-46, -5.5);
    ctx.lineTo(-55, 0);
    ctx.lineTo(-46, 5.5);
    ctx.lineTo(0, 3.5);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 1.9);
    // Guarda
    ctx.fillStyle = '#1C1C22';
    ctx.fillRect(-2, -10, 5, 20);
    ctx.strokeStyle = INK.black;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-2, -10, 5, 20);
    ctx.restore();
  } else if (e.kind === 'dragon') {
    const flap = Math.sin(time * 10.5 + e.phase) * 22;

    // Cola larga serpentina con punta de lanza
    ctx.fillStyle = '#1E1E24';
    ctx.beginPath();
    ctx.moveTo(18, -20);
    ctx.quadraticCurveTo(44, -28, 62, -10 + Math.sin(time * 8) * 7);
    ctx.quadraticCurveTo(42, -14, 18, -10);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 1.8);
    const tipY = -10 + Math.sin(time * 8) * 7;
    ctx.beginPath();
    ctx.moveTo(60, tipY);
    ctx.lineTo(72, tipY - 6);
    ctx.lineTo(66, tipY + 6);
    ctx.closePath();
    ctx.fill();

    // Ala trasera
    ctx.fillStyle = '#2A2A32';
    ctx.beginPath();
    ctx.moveTo(-2, -24);
    ctx.quadraticCurveTo(16, -68 + flap * 0.8, 38, -42 + flap * 0.6);
    ctx.lineTo(14, -18);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 1.7);

    // Gran ala delantera con dedos/nervaduras
    ctx.fillStyle = '#141418';
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.quadraticCurveTo(14, -76 + flap, 42, -38 + flap * 0.8);
    ctx.quadraticCurveTo(28, -32 + flap * 0.45, 22, -20 + flap * 0.25);
    ctx.quadraticCurveTo(12, -24, 6, -12);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 2.2);
    ctx.strokeStyle = 'rgba(246,243,235,0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-2, -22);
    ctx.lineTo(28, -42 + flap * 0.72);
    ctx.moveTo(-2, -22);
    ctx.lineTo(20, -24 + flap * 0.3);
    ctx.stroke();

    // Garras traseras recogidas
    ctx.strokeStyle = INK.black;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(8, -8);
    ctx.lineTo(14, 0);
    ctx.lineTo(20, -1);
    ctx.stroke();

    // Cuerpo acorazado con vientre estriado
    ctx.fillStyle = '#23232B';
    ctx.beginPath();
    ctx.ellipse(0, -19, 26, 14.5, -0.06, 0, Math.PI * 2);
    ctx.fill();
    drawInkOutline(ctx, 2.3);
    ctx.fillStyle = '#6E6960';
    ctx.beginPath();
    ctx.ellipse(-2, -11, 18, 5, 0, 0, Math.PI);
    ctx.fill();

    // Crestas dorsales
    ctx.fillStyle = '#3F3F48';
    for (let i = 0; i < 4; i++) {
      const sx = -10 + i * 9;
      ctx.beginPath();
      ctx.moveTo(sx, -31 + i * 1.2);
      ctx.lineTo(sx + 4, -39 + i * 1.2);
      ctx.lineTo(sx + 8, -30 + i * 1.2);
      ctx.closePath();
      ctx.fill();
    }

    // Cuello arqueado y cráneo con fauces abiertas
    ctx.fillStyle = '#23232B';
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.quadraticCurveTo(-28, -36, -40, -32);
    ctx.lineTo(-48, -26);
    ctx.lineTo(-34, -22);
    ctx.lineTo(-44, -17);
    ctx.lineTo(-32, -12);
    ctx.quadraticCurveTo(-22, -16, -12, -13);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 2.0);
    // Cuernos
    ctx.fillStyle = '#D4D4D8';
    ctx.beginPath();
    ctx.moveTo(-34, -33);
    ctx.lineTo(-22, -45);
    ctx.lineTo(-28, -31);
    ctx.fill();
    drawInkOutline(ctx, 1.3);
    // Ojo fiero y ascua en la garganta
    ctx.fillStyle = '#FFD074';
    ctx.fillRect(-35, -29.5, 4.5, 3);
    ctx.fillStyle = INK.fireOuter;
    ctx.beginPath();
    ctx.arc(-44, -21, 5.5 + Math.sin(time * 20) * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK.fireInner;
    ctx.beginPath();
    ctx.arc(-45, -21, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Fantasma espectral: transparente = seguro, sólido = letal
    const alpha = e.alpha ?? 0.55;
    const isSolid = Boolean(e.corporeal);
    const wave = Math.sin(time * 6 + e.phase) * 4;
    ctx.globalAlpha = alpha;

    // Aura oscura sutil cuando es sólido (advierte claramente peligro)
    if (isSolid) {
      const aura = ctx.createRadialGradient(0, -28, 6, 0, -28, 36);
      aura.addColorStop(0, 'rgba(17,17,17,0.34)');
      aura.addColorStop(1, 'rgba(17,17,17,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -28, 36, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mortaja ondeante en puntas espectrales
    ctx.fillStyle = isSolid ? '#ECECF0' : '#F6F6F9';
    ctx.beginPath();
    ctx.moveTo(-16, -28);
    ctx.quadraticCurveTo(-18, -50, 0, -52);
    ctx.quadraticCurveTo(18, -50, 17, -28);
    ctx.lineTo(22 + wave * 0.4, -2);
    ctx.quadraticCurveTo(12, -12, 6, 0);
    ctx.quadraticCurveTo(0, -14, -7, -1);
    ctx.quadraticCurveTo(-14, -12, -20 + wave * 0.3, -2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isSolid ? INK.black : 'rgba(17,17,17,0.42)';
    ctx.lineWidth = isSolid ? 2.6 : 1.4;
    if (!isSolid) ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Manos espectrales flotantes
    ctx.fillStyle = isSolid ? '#E2E2E8' : '#F4F4F8';
    ctx.beginPath();
    ctx.ellipse(-20, -24 + wave * 0.4, 5, 3.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Capucha profunda y ojos huecos
    ctx.fillStyle = isSolid ? '#18181D' : 'rgba(24,24,30,0.48)';
    ctx.beginPath();
    ctx.ellipse(-2, -33, 11.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isSolid ? '#FFFFFF' : 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(-6.5, -34, 2.8, 3.8, -0.15, 0, Math.PI * 2);
    ctx.ellipse(2, -34, 2.8, 3.8, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawObstacle2D(ctx, o, groundY, time) {
  const by = groundY - o.y;
  ctx.save();

  if (o.kind === 'forest_rock') {
    ctx.fillStyle = '#4E4B47';
    ctx.beginPath();
    ctx.moveTo(o.x, by);
    ctx.lineTo(o.x + o.w * 0.2, by - o.h * 0.92);
    ctx.lineTo(o.x + o.w * 0.65, by - o.h);
    ctx.lineTo(o.x + o.w, by - o.h * 0.35);
    ctx.lineTo(o.x + o.w, by);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 2.2);
  } else if (o.kind === 'barricade') {
    ctx.fillStyle = INK.wood;
    for (let i = 0; i < 3; i++) {
      const sx = o.x + 8 + i * 18;
      ctx.beginPath();
      ctx.moveTo(sx, by);
      ctx.lineTo(sx - 6, by - o.h - 4);
      ctx.lineTo(sx + 8, by - o.h + 4);
      ctx.lineTo(sx + 10, by);
      ctx.closePath();
      ctx.fill();
      drawInkOutline(ctx, 1.8);
    }
    ctx.fillStyle = INK.woodDark;
    ctx.fillRect(o.x, by - 22, o.w, 10);
    ctx.strokeStyle = INK.black;
    ctx.lineWidth = 2;
    ctx.strokeRect(o.x, by - 22, o.w, 10);
  } else if (o.kind === 'medieval_cart' || o.kind === 'burning_cart') {
    ctx.fillStyle = INK.wood;
    ctx.fillRect(o.x + 2, by - o.h, o.w - 4, o.h - 16);
    ctx.strokeStyle = INK.black;
    ctx.lineWidth = 2.2;
    ctx.strokeRect(o.x + 2, by - o.h, o.w - 4, o.h - 16);
    for (const wx of [o.x + 16, o.x + o.w - 16]) {
      ctx.fillStyle = INK.woodDark;
      ctx.beginPath();
      ctx.arc(wx, by - 14, 14, 0, Math.PI * 2);
      ctx.fill();
      drawInkOutline(ctx, 2);
      ctx.fillStyle = INK.stone;
      ctx.beginPath();
      ctx.arc(wx, by - 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (o.kind === 'burning_cart') {
      drawFlameCluster2D(ctx, o.x + o.w * 0.5, by - o.h + 4, 1.0, time + o.phase);
    }
  } else if (o.kind === 'fire_pit') {
    ctx.fillStyle = '#3F3E3D';
    ctx.beginPath();
    ctx.ellipse(o.x + o.w * 0.5, by - 4, o.w * 0.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    drawInkOutline(ctx, 1.8);
    drawFlameCluster2D(ctx, o.x + o.w * 0.5, by - 6, 1.15, time + o.phase);
  } else if (o.kind === 'broken_furniture') {
    ctx.save();
    ctx.translate(o.x + o.w * 0.5, by - 16);
    ctx.rotate(-0.14);
    ctx.fillStyle = INK.wood;
    ctx.fillRect(-o.w * 0.5, -10, o.w, 12);
    ctx.strokeStyle = INK.black;
    ctx.lineWidth = 2;
    ctx.strokeRect(-o.w * 0.5, -10, o.w, 12);
    ctx.fillStyle = INK.woodDark;
    ctx.fillRect(-o.w * 0.4, 2, 8, 22);
    ctx.fillRect(o.w * 0.3, 2, 8, 22);
    ctx.restore();
  } else if (o.kind === 'castle_brazier') {
    ctx.fillStyle = '#27272A';
    ctx.fillRect(o.x + o.w * 0.5 - 5, by - 28, 10, 28);
    ctx.beginPath();
    ctx.moveTo(o.x + 2, by - 42);
    ctx.lineTo(o.x + o.w - 2, by - 42);
    ctx.lineTo(o.x + o.w - 10, by - 26);
    ctx.lineTo(o.x + 10, by - 26);
    ctx.closePath();
    ctx.fill();
    drawInkOutline(ctx, 2);
    drawFlameCluster2D(ctx, o.x + o.w * 0.5, by - 40, 0.8, time + o.phase);
  } else {
    ctx.fillStyle = '#6B6762';
    ctx.fillRect(o.x + 2, by - o.h * 0.65, o.w * 0.62, o.h * 0.65);
    ctx.strokeStyle = INK.black;
    ctx.lineWidth = 2;
    ctx.strokeRect(o.x + 2, by - o.h * 0.65, o.w * 0.62, o.h * 0.65);
    ctx.fillStyle = '#8C8780';
    ctx.fillRect(o.x + o.w * 0.4, by - o.h, o.w * 0.56, o.h * 0.58);
    ctx.strokeRect(o.x + o.w * 0.4, by - o.h, o.w * 0.56, o.h * 0.58);
  }

  ctx.restore();
}

function drawFlameCluster2D(ctx, x, y, scale, t) {
  const flick = Math.sin(t * 14) * 5 * scale;
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, -16 * scale, 2, 0, -16 * scale, 36 * scale);
  g.addColorStop(0, 'rgba(255,140,40,0.45)');
  g.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, -16 * scale, 36 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = INK.fireOuter;
  ctx.beginPath();
  ctx.moveTo(-18 * scale, 0);
  ctx.quadraticCurveTo(-20 * scale, -22 * scale, flick * 0.4, -40 * scale - Math.abs(flick));
  ctx.quadraticCurveTo(20 * scale, -22 * scale, 18 * scale, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = INK.fireInner;
  ctx.beginPath();
  ctx.moveTo(-10 * scale, 0);
  ctx.quadraticCurveTo(-8 * scale, -14 * scale, -flick * 0.25, -26 * scale);
  ctx.quadraticCurveTo(8 * scale, -14 * scale, 10 * scale, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawCollectible2D(ctx, c, groundY, time) {
  const cy = groundY - c.y + Math.sin(time * 4.2 + c.phase) * 7;
  ctx.save();
  ctx.translate(c.x, cy);

  if (c.kind === 'blue_flame') {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
    g.addColorStop(0, 'rgba(155, 210, 255, 0.72)');
    g.addColorStop(1, 'rgba(155, 210, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = INK.blueGlow;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.quadraticCurveTo(16, -2, 0, 14);
    ctx.quadraticCurveTo(-16, -2, 0, -22);
    ctx.fill();
    ctx.fillStyle = INK.blueCore;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.quadraticCurveTo(8, 0, 0, 9);
    ctx.quadraticCurveTo(-8, 0, 0, -11);
    ctx.fill();
  } else {
    const isLeg = c.kind === 'legendary_key';
    const s = isLeg ? 1.25 : 1;
    ctx.scale(s, s);
    if (isLeg) {
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 32);
      g.addColorStop(0, 'rgba(255, 235, 160, 0.7)');
      g.addColorStop(1, 'rgba(255, 235, 160, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = INK.black;
    ctx.fillStyle = isLeg ? INK.gold : '#E4E4E7';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -8, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-3, 0, 6, 20);
    ctx.strokeRect(-3, 0, 6, 20);
    ctx.fillRect(3, 12, 8, 4);
    ctx.fillRect(3, 6, 6, 3);
  }
  ctx.restore();
}

export function drawProjectile2D(ctx, pr, groundY, time) {
  const cx = pr.x + pr.w * 0.5;
  const cy = groundY - (pr.y + pr.h * 0.5);
  ctx.save();
  ctx.translate(cx, cy);

  if (pr.kind === 'air_slash') {
    ctx.strokeStyle = INK.black;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(12, 0, 22, Math.PI * 0.62, Math.PI * 1.38);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(12, 0, 22, Math.PI * 0.62, Math.PI * 1.38);
    ctx.stroke();
  } else {
    const r = 10 + Math.sin(time * 22) * 1.5;
    ctx.fillStyle = INK.fireOuter;
    ctx.beginPath();
    ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK.fireInner;
    ctx.beginPath();
    ctx.arc(-2, 2, r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Puerta rastrillo del castillo que sube verticalmente hacia arriba.
 */
export function drawCastleGate2D(ctx, d, groundY) {
  const lift = d.openProgress * 205;
  ctx.save();
  ctx.fillStyle = d.isLegendary ? '#8C8577' : '#3E3D42';
  ctx.fillRect(d.x - 16, groundY - 275, 52, 52);
  ctx.strokeStyle = INK.black;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(d.x - 16, groundY - 275, 52, 52);

  if (d.isLegendary) {
    ctx.fillStyle = INK.gold;
    ctx.beginPath();
    ctx.moveTo(d.x + 10, groundY - 263);
    ctx.lineTo(d.x + 20, groundY - 249);
    ctx.lineTo(d.x + 10, groundY - 235);
    ctx.lineTo(d.x, groundY - 249);
    ctx.closePath();
    ctx.fill();
  }

  const topY = groundY - 223 - lift;
  ctx.save();
  ctx.beginPath();
  ctx.rect(d.x - 8, groundY - 223, 36, 223);
  ctx.clip();
  ctx.fillStyle = d.isLegendary ? '#C4C6CE' : '#1E1E24';
  ctx.fillRect(d.x - 4, topY, 28, 223);
  ctx.strokeStyle = INK.black;
  ctx.lineWidth = 2;
  ctx.strokeRect(d.x - 4, topY, 28, 223);
  for (let y = topY + 26; y < topY + 220; y += 36) {
    ctx.fillStyle = '#3F3F46';
    ctx.fillRect(d.x - 4, y, 28, 5);
  }
  ctx.restore();

  ctx.restore();
}

/**
 * Pedestal real y Espada Legendaria de la Sala del Trono.
 */
export function drawThronePedestal2D(ctx, x, groundY, time, showSword) {
  ctx.save();

  const beam = ctx.createLinearGradient(x, 0, x, groundY);
  beam.addColorStop(0, 'rgba(255, 250, 235, 0.0)');
  beam.addColorStop(1, 'rgba(255, 250, 235, 0.44)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x - 30, 0);
  ctx.lineTo(x + 30, 0);
  ctx.lineTo(x + 74, groundY);
  ctx.lineTo(x - 74, groundY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#36343A';
  ctx.fillRect(x + 56, groundY - 148, 38, 148);
  ctx.strokeStyle = INK.black;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 56, groundY - 148, 38, 148);
  ctx.fillStyle = '#4B484F';
  ctx.fillRect(x + 42, groundY - 62, 52, 62);
  ctx.strokeRect(x + 42, groundY - 62, 52, 62);

  ctx.fillStyle = '#B8B4AC';
  ctx.fillRect(x - 44, groundY - 16, 88, 16);
  ctx.strokeRect(x - 44, groundY - 16, 88, 16);
  ctx.fillStyle = '#8C8880';
  ctx.fillRect(x - 24, groundY - 48, 48, 32);
  ctx.strokeRect(x - 24, groundY - 48, 48, 32);

  if (showSword) {
    const hover = Math.sin(time * 2.4) * 3.5;
    drawLegendarySword2D(ctx, x, groundY - 56 + hover, 1.05);
  }

  ctx.restore();
}
