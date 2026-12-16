/**
 * Constructores de modelos 3D procedurales (Three.js).
 * Todas las figuras son grupos compuestos con pivote en el suelo (y = 0)
 * y materiales PBR en estética de fantasía medieval en tinta con acentos sutiles.
 */

import * as THREE from 'three';

const SHARED_MATS = {
  inkDark: new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: 0.72, metalness: 0.1 }),
  inkMid: new THREE.MeshStandardMaterial({ color: 0x303036, roughness: 0.78, metalness: 0.08 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x676561, roughness: 0.88, metalness: 0.04 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0x3f3e3d, roughness: 0.9, metalness: 0.05 }),
  stoneLight: new THREE.MeshStandardMaterial({ color: 0x99958d, roughness: 0.82, metalness: 0.03 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.88, metalness: 0.02 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x2e241b, roughness: 0.92, metalness: 0.02 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xc2c5cc, roughness: 0.28, metalness: 0.82 }),
  steelDark: new THREE.MeshStandardMaterial({ color: 0x2b2d34, roughness: 0.36, metalness: 0.78 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd4b16a, roughness: 0.3, metalness: 0.8 }),
  cloth: new THREE.MeshStandardMaterial({ color: 0x1e1e24, roughness: 0.92, metalness: 0.0 }),
  bannerCloth: new THREE.MeshStandardMaterial({ color: 0x272329, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide }),
  bark: new THREE.MeshStandardMaterial({ color: 0x2c2622, roughness: 0.95, metalness: 0.0 }),
  leafDark: new THREE.MeshStandardMaterial({ color: 0x242623, roughness: 0.9, metalness: 0.0 }),
  leafMid: new THREE.MeshStandardMaterial({ color: 0x363933, roughness: 0.9, metalness: 0.0 }),
  eyeWhite: new THREE.MeshStandardMaterial({ color: 0xfafafa, emissive: 0xffffff, emissiveIntensity: 1.6, roughness: 0.2 }),
  eyeRed: new THREE.MeshStandardMaterial({ color: 0xff5a36, emissive: 0xff3b1f, emissiveIntensity: 1.8, roughness: 0.2 }),
  fireCore: new THREE.MeshStandardMaterial({ color: 0xffd275, emissive: 0xff7b1c, emissiveIntensity: 2.0, roughness: 0.3 }),
  fireOuter: new THREE.MeshStandardMaterial({
    color: 0xff5b1c,
    emissive: 0xe63a0c,
    emissiveIntensity: 1.4,
    transparent: true,
    opacity: 0.88,
    roughness: 0.4,
  }),
  blueFlame: new THREE.MeshStandardMaterial({
    color: 0xeaf6ff,
    emissive: 0x8cc8ff,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  }),
  blueHalo: new THREE.MeshBasicMaterial({
    color: 0x9bd2ff,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  }),
  slashGlow: new THREE.MeshBasicMaterial({
    color: 0xf6f3eb,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
  }),
  silk: new THREE.MeshBasicMaterial({
    color: 0xe4e4e7,
    transparent: true,
    opacity: 0.72,
  }),
};

function addShadowMesh(parent, geo, mat, cast = true, receive = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

/**
 * Pequeño caballero sin espada (pivote en y = 0).
 */
export function buildKnightModel() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Piernas
  const legGeo = new THREE.BoxGeometry(0.14, 0.36, 0.16);
  const legL = new THREE.Group();
  legL.position.set(0, 0.36, 0.1);
  const legLMesh = addShadowMesh(legL, legGeo, SHARED_MATS.steelDark);
  legLMesh.position.y = -0.18;
  body.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0, 0.36, -0.1);
  const legRMesh = addShadowMesh(legR, legGeo, SHARED_MATS.steelDark);
  legRMesh.position.y = -0.18;
  body.add(legR);

  // Botas
  const bootGeo = new THREE.BoxGeometry(0.22, 0.1, 0.17);
  const bootL = addShadowMesh(legL, bootGeo, SHARED_MATS.inkDark);
  bootL.position.set(0.04, -0.34, 0);
  const bootR = addShadowMesh(legR, bootGeo, SHARED_MATS.inkDark);
  bootR.position.set(0.04, -0.34, 0);

  // Torso y coraza
  const torso = addShadowMesh(body, new THREE.BoxGeometry(0.32, 0.42, 0.38), SHARED_MATS.steel);
  torso.position.y = 0.56;

  // Peto oscuro / cinturón
  const belt = addShadowMesh(body, new THREE.BoxGeometry(0.35, 0.08, 0.4), SHARED_MATS.inkDark);
  belt.position.y = 0.4;

  // Hombreras
  const pauldronGeo = new THREE.SphereGeometry(0.13, 10, 8);
  const pauldronL = addShadowMesh(body, pauldronGeo, SHARED_MATS.steel);
  pauldronL.position.set(0, 0.72, 0.22);
  const pauldronR = addShadowMesh(body, pauldronGeo, SHARED_MATS.steel);
  pauldronR.position.set(0, 0.72, -0.22);

  // Capa
  const capePivot = new THREE.Group();
  capePivot.position.set(-0.15, 0.74, 0);
  const cape = addShadowMesh(capePivot, new THREE.BoxGeometry(0.06, 0.56, 0.36), SHARED_MATS.cloth);
  cape.position.set(-0.08, -0.26, 0);
  cape.rotation.z = -0.3;
  body.add(capePivot);

  // Brazos
  const armGeo = new THREE.BoxGeometry(0.12, 0.32, 0.12);
  const armL = new THREE.Group();
  armL.position.set(0, 0.68, 0.23);
  const armLMesh = addShadowMesh(armL, armGeo, SHARED_MATS.steelDark);
  armLMesh.position.y = -0.14;
  body.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0, 0.68, -0.23);
  const armRMesh = addShadowMesh(armR, armGeo, SHARED_MATS.steelDark);
  armRMesh.position.y = -0.14;
  body.add(armR);

  // Cabeza / yelmo
  const head = new THREE.Group();
  head.position.set(0.02, 0.96, 0);
  body.add(head);

  addShadowMesh(head, new THREE.BoxGeometry(0.32, 0.34, 0.3), SHARED_MATS.steel);
  const helmCrest = addShadowMesh(head, new THREE.BoxGeometry(0.28, 0.08, 0.08), SHARED_MATS.inkDark);
  helmCrest.position.set(0, 0.19, 0);

  // Visor y ojos
  const visor = addShadowMesh(head, new THREE.BoxGeometry(0.1, 0.12, 0.26), SHARED_MATS.inkDark, false, false);
  visor.position.set(0.13, 0.02, 0);

  const eyeGeo = new THREE.BoxGeometry(0.04, 0.04, 0.06);
  const eyeL = new THREE.Mesh(eyeGeo, SHARED_MATS.eyeWhite);
  eyeL.position.set(0.175, 0.03, 0.06);
  head.add(eyeL);
  const eyeR = new THREE.Mesh(eyeGeo, SHARED_MATS.eyeWhite);
  eyeR.position.set(0.175, 0.03, -0.06);
  head.add(eyeR);

  // Penacho
  const plume = addShadowMesh(head, new THREE.ConeGeometry(0.07, 0.24, 6), SHARED_MATS.inkMid);
  plume.position.set(-0.14, 0.24, 0);
  plume.rotation.z = 0.65;

  // Espada Legendaria (oculta hasta la escena final)
  const heldSword = buildLegendarySwordMesh();
  heldSword.position.set(0.22, 0.16, 0.04);
  heldSword.rotation.z = -0.1;
  heldSword.visible = false;
  armR.add(heldSword);

  root.userData = {
    body,
    head,
    legL,
    legR,
    armL,
    armR,
    capePivot,
    heldSword,
  };
  return root;
}

/**
 * Espada Legendaria luminosa (hoja + guarda + empuñadura).
 */
export function buildLegendarySwordMesh() {
  const g = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xeef5ff,
    emissiveIntensity: 0.9,
    roughness: 0.12,
    metalness: 0.85,
  });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.92, 0.04), bladeMat);
  blade.position.y = 0.56;
  blade.castShadow = true;
  g.add(blade);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 4), bladeMat);
  tip.position.y = 1.12;
  tip.rotation.y = Math.PI / 4;
  g.add(tip);

  const guard = addShadowMesh(g, new THREE.BoxGeometry(0.32, 0.06, 0.08), SHARED_MATS.gold);
  guard.position.y = 0.1;

  const hilt = addShadowMesh(g, new THREE.CylinderGeometry(0.032, 0.032, 0.24, 8), SHARED_MATS.inkDark);
  hilt.position.y = -0.04;

  const pommel = addShadowMesh(g, new THREE.SphereGeometry(0.055, 8, 8), SHARED_MATS.gold);
  pommel.position.y = -0.17;
  return g;
}

/**
 * Árbol ancestral nudoso para la cinemática inicial.
 */
export function buildIntroTree() {
  const g = new THREE.Group();

  // Tronco principal con inclinación orgánica
  const trunk = addShadowMesh(g, new THREE.CylinderGeometry(0.42, 0.72, 5.2, 9), SHARED_MATS.bark);
  trunk.position.set(-0.62, 2.55, -0.58);
  trunk.rotation.z = -0.12;

  // Raíces extendidas
  const rootAngles = [0.2, 1.3, 2.6, 4.1, 5.2];
  rootAngles.forEach((ang, i) => {
    const r = addShadowMesh(g, new THREE.CylinderGeometry(0.09, 0.22, 1.35, 6), SHARED_MATS.bark);
    r.position.set(-0.62 + Math.cos(ang) * 0.55, 0.28, -0.58 + Math.sin(ang) * 0.45);
    r.rotation.z = Math.cos(ang) * 1.1;
    r.rotation.x = Math.sin(ang) * 0.8 + (i % 2 === 0 ? 0.15 : -0.1);
  });

  // Ramas altas y copa
  const b1 = addShadowMesh(g, new THREE.CylinderGeometry(0.14, 0.26, 2.8, 7), SHARED_MATS.bark);
  b1.position.set(0.35, 4.5, -0.55);
  b1.rotation.z = -0.92;

  const b2 = addShadowMesh(g, new THREE.CylinderGeometry(0.11, 0.22, 2.4, 7), SHARED_MATS.bark);
  b2.position.set(-1.35, 4.35, -0.55);
  b2.rotation.z = 0.82;

  const canopySpecs = [
    [-0.5, 5.5, -0.55, 1.85],
    [0.9, 5.1, -0.75, 1.3],
    [-1.7, 4.95, -0.75, 1.35],
    [0.1, 5.85, -1.0, 1.25],
  ];
  canopySpecs.forEach(([x, y, z, rad], idx) => {
    const c = addShadowMesh(
      g,
      new THREE.DodecahedronGeometry(rad, 1),
      idx % 2 === 0 ? SHARED_MATS.leafDark : SHARED_MATS.leafMid
    );
    c.position.set(x, y, z);
    c.scale.set(1.18, 0.72, 0.9);
  });

  // Parche de musgo y piedrecitas alrededor
  const patch = addShadowMesh(g, new THREE.CylinderGeometry(2.3, 2.55, 0.08, 12), SHARED_MATS.stoneDark, false, true);
  patch.position.set(0, 0.02, -0.2);

  return g;
}

/**
 * Modelos de enemigos (pivote en el suelo o centro según tipo).
 */
export function buildEnemyModel(kind) {
  const root = new THREE.Group();

  if (kind === 'orc') {
    const legGeo = new THREE.BoxGeometry(0.2, 0.42, 0.22);
    const legL = addShadowMesh(root, legGeo, SHARED_MATS.inkDark);
    legL.position.set(0, 0.21, 0.16);
    const legR = addShadowMesh(root, legGeo, SHARED_MATS.inkDark);
    legR.position.set(0, 0.21, -0.16);

    const torso = addShadowMesh(root, new THREE.BoxGeometry(0.56, 0.56, 0.62), SHARED_MATS.inkMid);
    torso.position.y = 0.66;

    const shoulderGeo = new THREE.SphereGeometry(0.18, 8, 8);
    const sL = addShadowMesh(root, shoulderGeo, SHARED_MATS.stoneDark);
    sL.position.set(0, 0.88, 0.34);
    const sR = addShadowMesh(root, shoulderGeo, SHARED_MATS.stoneDark);
    sR.position.set(0, 0.88, -0.34);

    const head = addShadowMesh(root, new THREE.BoxGeometry(0.38, 0.34, 0.38), SHARED_MATS.inkDark);
    head.position.set(-0.08, 1.1, 0);

    // Colmillos
    const tuskGeo = new THREE.ConeGeometry(0.04, 0.14, 5);
    const tL = addShadowMesh(root, tuskGeo, SHARED_MATS.stoneLight);
    tL.position.set(-0.27, 1.0, 0.09);
    tL.rotation.z = 0.35;
    const tR = addShadowMesh(root, tuskGeo, SHARED_MATS.stoneLight);
    tR.position.set(-0.27, 1.0, -0.09);
    tR.rotation.z = 0.35;

    // Ojos brillantes
    const eyeGeo = new THREE.BoxGeometry(0.04, 0.05, 0.07);
    const eL = new THREE.Mesh(eyeGeo, SHARED_MATS.eyeRed);
    eL.position.set(-0.27, 1.14, 0.09);
    root.add(eL);
    const eR = new THREE.Mesh(eyeGeo, SHARED_MATS.eyeRed);
    eR.position.set(-0.27, 1.14, -0.09);
    root.add(eR);

    // Garrote
    const arm = new THREE.Group();
    arm.position.set(-0.1, 0.8, 0.36);
    const club = addShadowMesh(arm, new THREE.CylinderGeometry(0.11, 0.05, 0.88, 6), SHARED_MATS.woodDark);
    club.position.set(-0.28, 0.08, 0);
    club.rotation.z = 1.05;
    root.add(arm);
    root.userData = { arm, legL, legR, head };
    return root;
  }

  if (kind === 'imp') {
    const body = addShadowMesh(root, new THREE.SphereGeometry(0.26, 10, 8), SHARED_MATS.inkDark);
    body.scale.set(0.95, 1.15, 0.85);
    body.position.y = 0.45;

    const head = addShadowMesh(root, new THREE.SphereGeometry(0.2, 8, 8), SHARED_MATS.inkMid);
    head.position.set(-0.08, 0.78, 0);

    const hornGeo = new THREE.ConeGeometry(0.05, 0.22, 5);
    const hL = addShadowMesh(root, hornGeo, SHARED_MATS.stoneLight);
    hL.position.set(-0.06, 0.98, 0.12);
    hL.rotation.x = 0.35;
    const hR = addShadowMesh(root, hornGeo, SHARED_MATS.stoneLight);
    hR.position.set(-0.06, 0.98, -0.12);
    hR.rotation.x = -0.35;

    const eyeGeo = new THREE.BoxGeometry(0.04, 0.05, 0.06);
    const eL = new THREE.Mesh(eyeGeo, SHARED_MATS.eyeWhite);
    eL.position.set(-0.26, 0.8, 0.08);
    root.add(eL);
    const eR = new THREE.Mesh(eyeGeo, SHARED_MATS.eyeWhite);
    eR.position.set(-0.26, 0.8, -0.08);
    root.add(eR);

    const wingGeo = new THREE.BoxGeometry(0.46, 0.04, 0.32);
    const wingL = new THREE.Group();
    wingL.position.set(0.05, 0.62, 0.16);
    const wlm = addShadowMesh(wingL, wingGeo, SHARED_MATS.cloth);
    wlm.position.set(0.18, 0.1, 0.14);
    wlm.rotation.y = -0.3;
    root.add(wingL);

    const wingR = new THREE.Group();
    wingR.position.set(0.05, 0.62, -0.16);
    const wrm = addShadowMesh(wingR, wingGeo, SHARED_MATS.cloth);
    wrm.position.set(0.18, 0.1, -0.14);
    wrm.rotation.y = 0.3;
    root.add(wingR);

    root.userData = { wingL, wingR };
    return root;
  }

  if (kind === 'spider') {
    const abdomen = addShadowMesh(root, new THREE.SphereGeometry(0.28, 10, 8), SHARED_MATS.inkDark);
    abdomen.scale.set(1.25, 0.82, 0.95);
    abdomen.position.set(0.18, 0.32, 0);

    const cephalo = addShadowMesh(root, new THREE.SphereGeometry(0.2, 8, 8), SHARED_MATS.inkMid);
    cephalo.position.set(-0.18, 0.28, 0);

    // 4 pares de patas articuladas
    const legs = [];
    for (let i = 0; i < 4; i++) {
      const zSign = i < 2 ? 1 : -1;
      const xOff = (i % 2 === 0 ? -0.16 : 0.08);
      for (const extra of [-0.08, 0.12]) {
        const legPivot = new THREE.Group();
        legPivot.position.set(xOff + extra, 0.28, zSign * 0.14);
        const seg = addShadowMesh(legPivot, new THREE.BoxGeometry(0.06, 0.42, 0.06), SHARED_MATS.inkDark);
        seg.position.set(0, -0.16, zSign * 0.18);
        seg.rotation.x = zSign * -0.75;
        root.add(legPivot);
        legs.push(legPivot);
      }
    }

    // Ojos
    const eyeGeo = new THREE.SphereGeometry(0.035, 6, 6);
    [-0.07, 0, 0.07].forEach((zOff) => {
      const eye = new THREE.Mesh(eyeGeo, SHARED_MATS.eyeRed);
      eye.position.set(-0.36, 0.32, zOff);
      root.add(eye);
    });

    // Hilo de telaraña hacia el techo
    const webLine = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 4), SHARED_MATS.silk);
    webLine.position.set(0, 0.9, 0);
    root.add(webLine);

    root.userData = { legs, webLine };
    return root;
  }

  if (kind === 'dark_knight') {
    const legGeo = new THREE.BoxGeometry(0.18, 0.5, 0.2);
    const legL = addShadowMesh(root, legGeo, SHARED_MATS.inkDark);
    legL.position.set(0, 0.25, 0.14);
    const legR = addShadowMesh(root, legGeo, SHARED_MATS.inkDark);
    legR.position.set(0, 0.25, -0.14);

    const torso = addShadowMesh(root, new THREE.BoxGeometry(0.42, 0.58, 0.48), SHARED_MATS.steelDark);
    torso.position.y = 0.78;

    const cape = addShadowMesh(root, new THREE.BoxGeometry(0.08, 1.05, 0.46), SHARED_MATS.cloth);
    cape.position.set(0.24, 0.62, 0);
    cape.rotation.z = 0.16;

    const head = addShadowMesh(root, new THREE.BoxGeometry(0.36, 0.38, 0.34), SHARED_MATS.inkDark);
    head.position.set(-0.02, 1.24, 0);

    const hornGeo = new THREE.ConeGeometry(0.055, 0.3, 5);
    const hL = addShadowMesh(root, hornGeo, SHARED_MATS.steel);
    hL.position.set(-0.02, 1.48, 0.16);
    hL.rotation.x = 0.3;
    const hR = addShadowMesh(root, hornGeo, SHARED_MATS.steel);
    hR.position.set(-0.02, 1.48, -0.16);
    hR.rotation.x = -0.3;

    // Rendija del visor brillante
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.22), SHARED_MATS.eyeRed);
    slit.position.set(-0.19, 1.26, 0);
    root.add(slit);

    // Espadón oscuro
    const swordArm = new THREE.Group();
    swordArm.position.set(-0.14, 0.92, 0.28);
    const blade = addShadowMesh(swordArm, new THREE.BoxGeometry(0.08, 1.05, 0.06), SHARED_MATS.steelDark);
    blade.position.set(-0.34, 0.18, 0);
    blade.rotation.z = 0.9;
    root.add(swordArm);

    root.userData = { swordArm, legL, legR, cape };
    return root;
  }

  if (kind === 'dragon') {
    const body = addShadowMesh(root, new THREE.SphereGeometry(0.38, 10, 8), SHARED_MATS.inkDark);
    body.scale.set(1.45, 0.72, 0.85);
    body.position.y = 0.42;

    const neck = addShadowMesh(root, new THREE.CylinderGeometry(0.12, 0.18, 0.56, 7), SHARED_MATS.inkMid);
    neck.position.set(-0.52, 0.58, 0);
    neck.rotation.z = 0.8;

    const head = addShadowMesh(root, new THREE.BoxGeometry(0.42, 0.24, 0.24), SHARED_MATS.inkDark);
    head.position.set(-0.8, 0.72, 0);

    const hornGeo = new THREE.ConeGeometry(0.045, 0.22, 5);
    const hL = addShadowMesh(root, hornGeo, SHARED_MATS.stoneLight);
    hL.position.set(-0.7, 0.9, 0.1);
    hL.rotation.z = -0.6;
    const hR = addShadowMesh(root, hornGeo, SHARED_MATS.stoneLight);
    hR.position.set(-0.7, 0.9, -0.1);
    hR.rotation.z = -0.6;

    const snoutGlow = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), SHARED_MATS.fireCore);
    snoutGlow.position.set(-1.02, 0.68, 0);
    root.add(snoutGlow);

    const tail = addShadowMesh(root, new THREE.ConeGeometry(0.14, 0.9, 6), SHARED_MATS.inkDark);
    tail.position.set(0.84, 0.4, 0);
    tail.rotation.z = -Math.PI / 2 - 0.12;

    const wingGeo = new THREE.BoxGeometry(0.65, 0.05, 0.95);
    const wingL = new THREE.Group();
    wingL.position.set(0.05, 0.58, 0.22);
    const wlm = addShadowMesh(wingL, wingGeo, SHARED_MATS.cloth);
    wlm.position.set(0.1, 0.16, 0.42);
    root.add(wingL);

    const wingR = new THREE.Group();
    wingR.position.set(0.05, 0.58, -0.22);
    const wrm = addShadowMesh(wingR, wingGeo, SHARED_MATS.cloth);
    wrm.position.set(0.1, 0.16, -0.42);
    root.add(wingR);

    root.userData = { wingL, wingR, snoutGlow };
    return root;
  }

  // Ghost (material propio para modular transparencia ↔ solidez)
  const ghostMat = new THREE.MeshStandardMaterial({
    color: 0xe4e4e7,
    emissive: 0x2a2a32,
    emissiveIntensity: 0.3,
    roughness: 0.75,
    metalness: 0.0,
    transparent: true,
    opacity: 0.55,
  });
  const ghostEyeMat = new THREE.MeshBasicMaterial({
    color: 0x111111,
    transparent: true,
    opacity: 0.85,
  });

  const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.95, 10), ghostMat);
  cloak.position.y = 0.48;
  root.add(cloak);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), ghostMat);
  head.position.set(0, 0.84, 0);
  root.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.05, 6, 6);
  const eL = new THREE.Mesh(eyeGeo, ghostEyeMat);
  eL.position.set(-0.2, 0.85, 0.08);
  root.add(eL);
  const eR = new THREE.Mesh(eyeGeo, ghostEyeMat);
  eR.position.set(-0.2, 0.85, -0.08);
  root.add(eR);

  root.userData = { ghostMat, ghostEyeMat };
  return root;
}

/**
 * Modelos de obstáculos (pivote en y = 0).
 */
export function buildObstacleModel(kind) {
  const g = new THREE.Group();

  if (kind === 'forest_rock') {
    const r1 = addShadowMesh(g, new THREE.DodecahedronGeometry(0.45, 0), SHARED_MATS.stoneDark);
    r1.position.set(0, 0.34, 0);
    r1.scale.set(1.05, 0.86, 0.92);
    const r2 = addShadowMesh(g, new THREE.DodecahedronGeometry(0.26, 0), SHARED_MATS.stone);
    r2.position.set(0.28, 0.2, 0.14);
    return g;
  }

  if (kind === 'barricade') {
    for (const zOff of [-0.3, 0, 0.3]) {
      const stake = addShadowMesh(g, new THREE.ConeGeometry(0.07, 1.05, 5), SHARED_MATS.woodDark);
      stake.position.set(-0.08, 0.48, zOff);
      stake.rotation.z = -0.35;
    }
    const cross = addShadowMesh(g, new THREE.BoxGeometry(0.14, 0.16, 0.92), SHARED_MATS.wood);
    cross.position.set(0.02, 0.36, 0);
    const postL = addShadowMesh(g, new THREE.BoxGeometry(0.12, 0.68, 0.12), SHARED_MATS.woodDark);
    postL.position.set(0.18, 0.34, 0.36);
    const postR = addShadowMesh(g, new THREE.BoxGeometry(0.12, 0.68, 0.12), SHARED_MATS.woodDark);
    postR.position.set(0.18, 0.34, -0.36);
    return g;
  }

  if (kind === 'medieval_cart' || kind === 'burning_cart') {
    const bed = addShadowMesh(g, new THREE.BoxGeometry(1.38, 0.38, 0.84), SHARED_MATS.wood);
    bed.position.y = 0.56;
    const rim = addShadowMesh(g, new THREE.BoxGeometry(1.44, 0.08, 0.9), SHARED_MATS.woodDark);
    rim.position.y = 0.78;
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.09, 10);
    wheelGeo.rotateX(Math.PI / 2);
    for (const xOff of [-0.45, 0.45]) {
      for (const zOff of [-0.45, 0.45]) {
        const w = addShadowMesh(g, wheelGeo, SHARED_MATS.inkDark);
        w.position.set(xOff, 0.32, zOff);
      }
    }
    if (kind === 'burning_cart') {
      const flames = buildFlameCluster(0.75);
      flames.position.set(0, 0.78, 0);
      g.add(flames);
      g.userData.flames = flames;
    }
    return g;
  }

  if (kind === 'fire_pit') {
    const stones = 6;
    for (let i = 0; i < stones; i++) {
      const ang = (i / stones) * Math.PI * 2;
      const st = addShadowMesh(g, new THREE.DodecahedronGeometry(0.16, 0), SHARED_MATS.stoneDark);
      st.position.set(Math.cos(ang) * 0.46, 0.1, Math.sin(ang) * 0.28);
    }
    const coals = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.12, 8), SHARED_MATS.inkDark);
    coals.position.y = 0.06;
    g.add(coals);

    const flames = buildFlameCluster(0.95);
    flames.position.y = 0.1;
    g.add(flames);
    g.userData.flames = flames;
    return g;
  }

  if (kind === 'broken_furniture') {
    const slab = addShadowMesh(g, new THREE.BoxGeometry(1.15, 0.14, 0.72), SHARED_MATS.wood);
    slab.position.set(0, 0.42, 0);
    slab.rotation.z = -0.18;
    const leg1 = addShadowMesh(g, new THREE.BoxGeometry(0.12, 0.58, 0.12), SHARED_MATS.woodDark);
    leg1.position.set(-0.42, 0.25, 0.22);
    const leg2 = addShadowMesh(g, new THREE.BoxGeometry(0.12, 0.48, 0.12), SHARED_MATS.woodDark);
    leg2.position.set(0.38, 0.22, -0.18);
    leg2.rotation.z = 0.28;
    return g;
  }

  if (kind === 'castle_brazier') {
    const base = addShadowMesh(g, new THREE.CylinderGeometry(0.24, 0.34, 0.22, 8), SHARED_MATS.steelDark);
    base.position.y = 0.11;
    const stem = addShadowMesh(g, new THREE.CylinderGeometry(0.1, 0.14, 0.48, 8), SHARED_MATS.steelDark);
    stem.position.y = 0.42;
    const bowl = addShadowMesh(g, new THREE.CylinderGeometry(0.38, 0.2, 0.26, 8), SHARED_MATS.inkDark);
    bowl.position.y = 0.74;
    const flames = buildFlameCluster(0.68);
    flames.position.y = 0.84;
    g.add(flames);
    g.userData.flames = flames;
    return g;
  }

  // rubble_pile / ruin_pillar
  const b1 = addShadowMesh(g, new THREE.BoxGeometry(0.68, 0.46, 0.58), SHARED_MATS.stone);
  b1.position.set(-0.14, 0.23, 0);
  b1.rotation.z = 0.12;
  const b2 = addShadowMesh(g, new THREE.DodecahedronGeometry(0.34, 0), SHARED_MATS.stoneDark);
  b2.position.set(0.28, 0.26, 0.1);
  const b3 = addShadowMesh(g, new THREE.BoxGeometry(0.42, 0.34, 0.42), SHARED_MATS.stoneLight);
  b3.position.set(0.06, 0.56, -0.05);
  b3.rotation.y = 0.4;
  return g;
}

function buildFlameCluster(scale = 1) {
  const g = new THREE.Group();
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.24 * scale, 0.76 * scale, 6), SHARED_MATS.fireOuter);
  c1.position.y = 0.36 * scale;
  g.add(c1);

  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.15 * scale, 0.56 * scale, 6), SHARED_MATS.fireCore);
  c2.position.set(-0.12 * scale, 0.28 * scale, 0.05 * scale);
  g.add(c2);

  const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.14 * scale, 0.48 * scale, 6), SHARED_MATS.fireCore);
  c3.position.set(0.14 * scale, 0.24 * scale, -0.04 * scale);
  g.add(c3);
  return g;
}

/**
 * Coleccionables: llama luminosa azul, llave de castillo, llave legendaria.
 */
export function buildCollectibleModel(kind) {
  const g = new THREE.Group();

  if (kind === 'blue_flame') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), SHARED_MATS.blueFlame);
    g.add(core);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.44, 6), SHARED_MATS.blueFlame);
    tip.position.y = 0.22;
    g.add(tip);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), SHARED_MATS.blueHalo);
    g.add(halo);
    return g;
  }

  const mat = kind === 'legendary_key' ? SHARED_MATS.gold : SHARED_MATS.steel;
  const s = kind === 'legendary_key' ? 1.28 : 1.0;

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18 * s, 0.045 * s, 8, 14), mat);
  ring.position.y = 0.2 * s;
  g.add(ring);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.06 * s, 0.44 * s, 0.05 * s), mat);
  shaft.position.y = -0.14 * s;
  g.add(shaft);

  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.16 * s, 0.05 * s, 0.05 * s), mat);
  tooth1.position.set(0.09 * s, -0.26 * s, 0);
  g.add(tooth1);

  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.12 * s, 0.05 * s, 0.05 * s), mat);
  tooth2.position.set(0.07 * s, -0.16 * s, 0);
  g.add(tooth2);

  if (kind === 'legendary_key') {
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), SHARED_MATS.blueHalo);
    g.add(halo);
  }
  return g;
}

/**
 * Proyectiles: rayo / corte de aire del caballero oscuro y bola de fuego de dragón.
 */
export function buildProjectileModel(kind) {
  const g = new THREE.Group();
  if (kind === 'air_slash') {
    const crescent = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.085, 8, 16, Math.PI * 0.9),
      SHARED_MATS.slashGlow
    );
    crescent.rotation.z = Math.PI * 0.55;
    crescent.scale.set(0.65, 1.15, 1);
    g.add(crescent);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.14), SHARED_MATS.eyeWhite);
    g.add(core);
    return g;
  }

  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), SHARED_MATS.fireCore);
  g.add(orb);
  const trail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.58, 8), SHARED_MATS.fireOuter);
  trail.position.set(0.24, 0.2, 0);
  trail.rotation.z = -0.95;
  g.add(trail);
  return g;
}

/**
 * Puerta del castillo que se eleva verticalmente hacia arriba (rastrillo de hierro y arco de piedra).
 */
export function buildCastleGateModel(isLegendary = false) {
  const g = new THREE.Group();
  const frameMat = isLegendary ? SHARED_MATS.stoneLight : SHARED_MATS.stoneDark;

  // Pilares del marco
  const pLeft = addShadowMesh(g, new THREE.BoxGeometry(0.75, 4.9, 1.8), frameMat);
  pLeft.position.set(0, 2.45, -1.65);
  const pRight = addShadowMesh(g, new THREE.BoxGeometry(0.75, 4.9, 1.8), frameMat);
  pRight.position.set(0, 2.45, 1.65);

  // Dintel superior
  const lintel = addShadowMesh(g, new THREE.BoxGeometry(0.95, 1.1, 4.9), frameMat);
  lintel.position.set(0, 4.95, 0);

  if (isLegendary) {
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), SHARED_MATS.gold);
    emblem.position.set(-0.52, 4.95, 0);
    g.add(emblem);
  }

  // Hoja del rastrillo que sube RECTO hacia arriba
  const gateLeaf = new THREE.Group();
  gateLeaf.position.set(0, 0, 0);

  const backing = addShadowMesh(
    gateLeaf,
    new THREE.BoxGeometry(0.2, 4.2, 2.95),
    isLegendary ? SHARED_MATS.steel : SHARED_MATS.inkDark
  );
  backing.position.y = 2.1;

  for (let i = -3; i <= 3; i++) {
    const bar = addShadowMesh(gateLeaf, new THREE.BoxGeometry(0.28, 4.3, 0.1), SHARED_MATS.steelDark);
    bar.position.set(0, 2.15, i * 0.42);
  }
  for (const h of [0.8, 2.1, 3.4]) {
    const cross = addShadowMesh(gateLeaf, new THREE.BoxGeometry(0.28, 0.14, 3.05), SHARED_MATS.steelDark);
    cross.position.set(0, h, 0);
  }

  g.add(gateLeaf);
  g.userData = { gateLeaf };
  return g;
}

/**
 * Pedestal real y Espada Legendaria de la Sala del Trono.
 */
export function buildThronePedestal() {
  const g = new THREE.Group();

  // Trono al fondo detrás del pedestal
  const throne = addShadowMesh(g, new THREE.BoxGeometry(1.0, 1.4, 1.6), SHARED_MATS.stoneDark);
  throne.position.set(1.2, 0.7, -1.6);
  const back = addShadowMesh(g, new THREE.BoxGeometry(0.3, 3.4, 1.5), SHARED_MATS.stoneDark);
  back.position.set(1.55, 1.7, -1.6);

  // Pedestal escalonado
  const step1 = addShadowMesh(g, new THREE.CylinderGeometry(1.4, 1.65, 0.34, 8), SHARED_MATS.stoneLight);
  step1.position.y = 0.17;
  const step2 = addShadowMesh(g, new THREE.CylinderGeometry(0.85, 1.05, 0.56, 8), SHARED_MATS.stone);
  step2.position.y = 0.62;

  const sword = buildLegendarySwordMesh();
  sword.position.set(0, 0.85, 0);
  sword.scale.setScalar(1.2);
  g.add(sword);

  // Haz vertical sagrado sobre la espada
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.35, 12, 16, 1, true), beamMat);
  beam.position.y = 6;
  g.add(beam);

  g.userData = { sword, beam, beamMat };
  return g;
}

/**
 * Árbol del Nivel 1 (Bosque Tenebroso).
 */
export function buildForestTree(variant = 0) {
  const g = new THREE.Group();
  const h = 4.2 + (variant % 3) * 1.4;
  const trunk = addShadowMesh(
    g,
    new THREE.CylinderGeometry(0.22, 0.38, h, 7),
    SHARED_MATS.bark,
    false,
    true
  );
  trunk.position.y = h / 2;

  const crown = addShadowMesh(
    g,
    new THREE.DodecahedronGeometry(1.45 + (variant % 2) * 0.4, 0),
    variant % 2 === 0 ? SHARED_MATS.leafDark : SHARED_MATS.leafMid,
    false,
    true
  );
  crown.position.y = h + 0.3;
  crown.scale.set(1.15, 0.9, 0.9);
  return g;
}

/**
 * Montaña redondeada del fondo del Nivel 2 (sin picos puntiagudos).
 */
export function buildRoundedMountain(width = 16, height = 9, color = 0x91887f) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.98,
    metalness: 0.0,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), mat);
  mesh.scale.set(width * 0.5, height, width * 0.34);
  mesh.position.y = -0.6;
  return mesh;
}

/**
 * Muralla fortificada con torreones almenados (Nivel 2: entre montañas y edificios).
 */
export function buildFortifiedWallSegment() {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x5d5650, roughness: 0.92, metalness: 0.02 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.6, 1.4), wallMat);
  wall.position.y = 2.3;
  g.add(wall);

  // Almenas del muro
  for (let i = -4; i <= 4; i += 1.6) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.75, 1.5), wallMat);
    merlon.position.set(i, 4.95, 0);
    g.add(merlon);
  }

  // Torreón cilíndrico con almenas
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.72, 7.6, 10), wallMat);
  tower.position.set(0, 3.8, 0.3);
  g.add(tower);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 1.62, 0.7, 10), SHARED_MATS.stoneDark);
  cap.position.set(0, 7.6, 0.3);
  g.add(cap);

  for (let a = 0; a < 6; a++) {
    const ang = (a / 6) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.45), wallMat);
    m.position.set(Math.cos(ang) * 1.55, 8.2, 0.3 + Math.sin(ang) * 1.55);
    m.rotation.y = -ang;
    g.add(m);
  }
  return g;
}

/**
 * Casa medieval lejana en llamas (Nivel 2, desenfocada naturalmente por la niebla).
 */
export function buildDistantHouse(tall = false, burning = false) {
  const g = new THREE.Group();
  const h = tall ? 5.1 : 3.4;
  const w = tall ? 2.8 : 3.5;
  const mat = new THREE.MeshStandardMaterial({ color: 0x6f655c, roughness: 0.94, metalness: 0.0 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.2), mat);
  body.position.y = h / 2;
  g.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.76, 1.9, 4), SHARED_MATS.stoneDark);
  roof.position.y = h + 0.92;
  roof.rotation.y = Math.PI / 4;
  g.add(roof);

  if (burning) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.1), SHARED_MATS.fireCore);
    win.position.set(0, h * 0.62, 1.12);
    g.add(win);
    const flames = buildFlameCluster(0.7);
    flames.position.set(0, h + 1.1, 0);
    g.add(flames);
  }
  return g;
}

/**
 * Pilar gótico del castillo y ventanal con vitral (Niveles 3 y 4).
 */
export function buildCastlePillar(isThrone = false) {
  const g = new THREE.Group();
  const mat = isThrone ? SHARED_MATS.stoneLight : SHARED_MATS.stone;
  const base = addShadowMesh(g, new THREE.BoxGeometry(1.15, 0.6, 1.15), SHARED_MATS.stoneDark, false, true);
  base.position.y = 0.3;
  const shaft = addShadowMesh(g, new THREE.CylinderGeometry(0.42, 0.48, 8.6, 8), mat, false, true);
  shaft.position.y = 4.6;
  const cap = addShadowMesh(g, new THREE.BoxGeometry(1.2, 0.6, 1.2), SHARED_MATS.stoneDark, false, true);
  cap.position.y = 9.0;

  if (isThrone) {
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 2.8), SHARED_MATS.bannerCloth);
    banner.position.set(0, 6.2, 0.56);
    g.add(banner);
    const trim = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.3), SHARED_MATS.gold);
    trim.position.set(0, 6.25, 0.57);
    g.add(trim);
  }
  return g;
}

export function buildCastleWindow(isThrone = false) {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshBasicMaterial({
    color: isThrone ? 0xfff3cf : 0xe4e6ed,
    transparent: true,
    opacity: isThrone ? 0.58 : 0.4,
  });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 4.4), glassMat);
  pane.position.y = 4.6;
  g.add(pane);

  const arch = new THREE.Mesh(new THREE.CircleGeometry(1.05, 14, 0, Math.PI), glassMat);
  arch.position.set(0, 6.8, 0);
  g.add(arch);

  if (isThrone) {
    // Emblema de espada sagrada en el vitral
    const swordVert = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.8), SHARED_MATS.gold);
    swordVert.position.set(0, 5.2, 0.02);
    g.add(swordVert);
    const swordHorz = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.14), SHARED_MATS.gold);
    swordHorz.position.set(0, 4.4, 0.02);
    g.add(swordHorz);
  }
  return g;
}
