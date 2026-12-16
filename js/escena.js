/**
 * Escena 3D principal con Three.js (WebGL, PBR, RoomEnvironment, sombras y niebla atmosférica).
 * Gestiona la cámara responsiva (escritorio y móvil), escenarios por nivel,
 * cinemática inicial, luces dinámicas y sincronización de mallas 3D.
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CONFIG } from './config.js';
import { syncPlayerMesh } from './jugador.js';
import {
  buildCastleGateModel,
  buildCastlePillar,
  buildCastleWindow,
  buildCollectibleModel,
  buildDistantHouse,
  buildEnemyModel,
  buildForestTree,
  buildFortifiedWallSegment,
  buildIntroTree,
  buildKnightModel,
  buildObstacleModel,
  buildProjectileModel,
  buildRoundedMountain,
  buildThronePedestal,
} from './modelos.js';

function detectSoftwareGl() {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /swiftshader|llvmpipe|software|angle.*swiftshader/i.test(renderer);
  } catch {
    return false;
  }
}

export class GameScene {
  constructor(container) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = CONFIG.SCENE.EXPOSURE;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    if (this.renderer.shadowMap.enabled) {
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(CONFIG.SCENE.ZONES[1].skyColor);
    this.scene.fog = new THREE.Fog(
      CONFIG.SCENE.ZONES[1].fogColor,
      CONFIG.SCENE.ZONES[1].fogNear,
      CONFIG.SCENE.ZONES[1].fogFar
    );

    // IBL con RoomEnvironment para reflejos metálicos y piedra creíble
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = CONFIG.SCENE.ZONES[1].envIntensity;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      CONFIG.SCENE.CAMERA_FOV,
      16 / 9,
      CONFIG.SCENE.CAMERA_NEAR,
      CONFIG.SCENE.CAMERA_FAR
    );

    // Luces principales
    this.hemiLight = new THREE.HemisphereLight(0xdbe0ea, 0x2c2925, 0.9);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xf4eee0, 2.0);
    this.keyLight.position.set(14, 22, 16);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(CONFIG.SCENE.SHADOW_MAP_SIZE, CONFIG.SCENE.SHADOW_MAP_SIZE);
      this.keyLight.shadow.camera.near = 2;
      this.keyLight.shadow.camera.far = 65;
      this.keyLight.shadow.camera.left = -22;
      this.keyLight.shadow.camera.right = 22;
      this.keyLight.shadow.camera.top = 18;
      this.keyLight.shadow.camera.bottom = -12;
      this.keyLight.shadow.bias = -0.0005;
    }
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x9ab3d4, 0.9);
    this.rimLight.position.set(-12, 10, -14);
    this.scene.add(this.rimLight);

    // Luz cálida / azul del caballero (para iluminar la oscuridad del Bosque Tenebroso)
    this.knightLight = new THREE.PointLight(0xb8dcff, 0, 14, 1.5);
    this.scene.add(this.knightLight);

    // Luz divina para la cinemática de introducción
    this.introBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfff8e6,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.introBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 1.65, 11, 20, 1, true), this.introBeamMat);
    this.introBeam.position.set(0, 5.2, 0);
    this.introBeam.visible = false;
    this.scene.add(this.introBeam);

    // Esfera de purificación sagrada en la escena final
    this.purgeSphereMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.purgeSphere = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), this.purgeSphereMat);
    this.purgeSphere.visible = false;
    this.scene.add(this.purgeSphere);

    // Caballero y árbol de introducción
    this.playerMesh = buildKnightModel();
    this.scene.add(this.playerMesh);

    this.introTree = buildIntroTree();
    this.introTree.visible = false;
    this.scene.add(this.introTree);

    // Pedestal del Trono
    this.pedestalMesh = buildThronePedestal();
    this.pedestalMesh.visible = false;
    this.scene.add(this.pedestalMesh);

    // Suelo y camino
    this.groundMat = new THREE.MeshStandardMaterial({ color: 0x3b3b3d, roughness: 0.94, metalness: 0.02 });
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 48), this.groundMat);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.set(12, 0, -4);
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    this.pathMat = new THREE.MeshStandardMaterial({ color: 0x57544f, roughness: 0.9, metalness: 0.03 });
    this.path = new THREE.Mesh(new THREE.BoxGeometry(140, 0.06, 2.8), this.pathMat);
    this.path.position.set(12, -0.02, 0);
    this.path.receiveShadow = true;
    this.scene.add(this.path);

    // Alfombra real exclusiva de la Sala del Trono (Nivel 4)
    this.carpet = new THREE.Mesh(
      new THREE.BoxGeometry(140, 0.075, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x611c20, roughness: 0.88, metalness: 0.0 })
    );
    this.carpet.position.set(12, -0.015, 0);
    this.carpet.visible = false;
    this.scene.add(this.carpet);

    // Grupos de decorado por nivel
    this.forestGroup = this.createForestScenery();
    this.capitalGroup = this.createCapitalScenery();
    this.castleGroup = this.createCastleScenery(false);
    this.throneGroup = this.createCastleScenery(true);
    this.scene.add(this.forestGroup, this.capitalGroup, this.castleGroup, this.throneGroup);

    // Registro de mallas dinámicas por ID
    this.enemyMeshes = new Map();
    this.pursuerMeshes = new Map();
    this.obstacleMeshes = new Map();
    this.projectileMeshes = new Map();
    this.collectibleMeshes = new Map();
    this.doorMeshes = new Map();

    // Pool ligero de partículas 3D
    this.particleGeo = new THREE.BoxGeometry(1, 1, 1);
    this.particleMeshes = [];

    this.currentZone = -1;
    this.worldW = 1280;
    this.worldH = 720;
    this.resize();
  }

  createForestScenery() {
    const g = new THREE.Group();
    const trees = [];
    for (let i = 0; i < 18; i++) {
      const t = buildForestTree(i);
      const x = -14 + i * 3.4;
      const z = i % 2 === 0 ? -3.4 - (i % 3) * 1.4 : -7.6 - (i % 4) * 1.5;
      t.position.set(x, 0, z);
      g.add(t);
      trees.push(t);
    }
    // Luna pálida
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 20),
      new THREE.MeshBasicMaterial({ color: 0xf6f3eb, fog: false })
    );
    moon.position.set(22, 12.5, -36);
    g.add(moon);
    g.userData = { trees, span: 61.2 };
    return g;
  }

  createCapitalScenery() {
    const g = new THREE.Group();

    // Capa 1 (fondo lejano): montañas con cima redondeada (sin picos puntiagudos)
    const mountains = [];
    for (let i = 0; i < 6; i++) {
      const m = buildRoundedMountain(18 + (i % 2) * 5, 7.5 + (i % 3) * 1.8, i % 2 === 0 ? 0x9b9288 : 0x867d74);
      m.position.set(-18 + i * 13, -0.5, -29 - (i % 2) * 3);
      g.add(m);
      mountains.push(m);
    }

    // Capa 2 (intermedia): muralla fortificada con torreones entre montañas y edificios
    const walls = [];
    for (let i = 0; i < 8; i++) {
      const w = buildFortifiedWallSegment();
      w.position.set(-18 + i * 10, 0, -18.5);
      g.add(w);
      walls.push(w);
    }

    // Capa 3 (cercana al camino): edificios medievales desenfocados naturalmente por la niebla
    const houses = [];
    for (let i = 0; i < 14; i++) {
      const h = buildDistantHouse(i % 3 === 0, i % 2 === 0);
      h.position.set(-16 + i * 4.8, 0, -9.2 - (i % 2) * 2.2);
      g.add(h);
      houses.push(h);
    }

    g.userData = { mountains, walls, houses };
    return g;
  }

  createCastleScenery(isThrone) {
    const g = new THREE.Group();
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 18),
      new THREE.MeshStandardMaterial({
        color: isThrone ? 0x3b3835 : 0x36363a,
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    backWall.position.set(16, 7.5, -7.8);
    g.add(backWall);

    const pillars = [];
    const windows = [];
    for (let i = 0; i < 12; i++) {
      const x = -14 + i * 5.8;
      const p = buildCastlePillar(isThrone);
      p.position.set(x, 0, -5.2);
      g.add(p);
      pillars.push(p);

      const win = buildCastleWindow(isThrone);
      win.position.set(x + 2.9, 0, -7.65);
      g.add(win);
      windows.push(win);
    }

    g.userData = { pillars, windows, span: 69.6 };
    return g;
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(320, Math.floor(rect.height));
    const dprCap = this.isSoftwareGl ? CONFIG.SCENE.PIXEL_RATIO_SOFTWARE : CONFIG.SCENE.PIXEL_RATIO_CAP;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);

    const aspect = w / h;
    this.camera.aspect = aspect;
    if (aspect >= CONFIG.SIMULATION.DESKTOP_ASPECT_THRESHOLD) {
      this.camera.fov = CONFIG.SCENE.CAMERA_FOV;
      this.worldH = CONFIG.SIMULATION.WORLD_HEIGHT_DESKTOP;
      this.worldW = Math.round(this.worldH * aspect);
    } else {
      this.camera.fov = CONFIG.SCENE.CAMERA_FOV_MOBILE;
      this.worldW = CONFIG.SIMULATION.WORLD_WIDTH_MOBILE;
      this.worldH = Math.round(this.worldW / aspect);
    }
    this.camera.updateProjectionMatrix();
  }

  applyZonePalette(level, darknessStrength = 0, blueFlameTimer = 0) {
    const zone = CONFIG.SCENE.ZONES[level];
    if (this.currentZone !== level) {
      this.currentZone = level;
      this.scene.background.setHex(zone.skyColor);
      this.scene.fog.color.setHex(zone.fogColor);
      this.hemiLight.color.setHex(zone.hemiSky);
      this.hemiLight.groundColor.setHex(zone.hemiGround);
      this.hemiLight.intensity = zone.hemiIntensity;
      this.keyLight.color.setHex(zone.keyColor);
      this.keyLight.intensity = zone.keyIntensity;
      this.rimLight.color.setHex(zone.rimColor);
      this.rimLight.intensity = zone.rimIntensity;
      this.scene.environmentIntensity = zone.envIntensity;
      this.groundMat.color.setHex(zone.groundColor);
      this.pathMat.color.setHex(zone.pathColor);

      this.forestGroup.visible = level === 1;
      this.capitalGroup.visible = level === 2;
      this.castleGroup.visible = level === 3;
      this.throneGroup.visible = level === 4;
      this.carpet.visible = level === 4;
    }

    // Nivel 1: oscuridad dinámica que se disipa al recoger llamas azules
    if (level === 1) {
      const litFactor = blueFlameTimer > 0 ? Math.min(1, blueFlameTimer / 1.5) : 0;
      const effectiveDark = darknessStrength * (1 - litFactor * 0.78);
      this.scene.fog.near = zone.fogNear - effectiveDark * 5.2;
      this.scene.fog.far = zone.fogFar - effectiveDark * 24;
      this.keyLight.intensity = zone.keyIntensity * (1 - effectiveDark * 0.52);
      this.hemiLight.intensity = zone.hemiIntensity * (1 - effectiveDark * 0.45);
      this.knightLight.intensity = blueFlameTimer > 0 ? 5.5 : 1.6;
      this.knightLight.color.setHex(blueFlameTimer > 0 ? 0xa6d8ff : 0xf2ead6);
    } else {
      this.scene.fog.near = zone.fogNear;
      this.scene.fog.far = zone.fogFar;
      this.knightLight.intensity = level === 4 ? 1.8 : 0.4;
      this.knightLight.color.setHex(0xfff0d6);
    }
  }

  updateSceneryScroll(level, scrollX) {
    const s = CONFIG.SIMULATION.UNIT_SCALE;
    const dist = scrollX * s;

    if (level === 1) {
      const { trees, span } = this.forestGroup.userData;
      trees.forEach((t, i) => {
        const base = -14 + i * 3.4;
        const speedMul = t.position.z < -6 ? 0.5 : 0.85;
        let x = ((base - dist * speedMul + 14) % span);
        if (x < 0) x += span;
        t.position.x = x - 14;
      });
    } else if (level === 2) {
      const { mountains, walls, houses } = this.capitalGroup.userData;
      mountains.forEach((m, i) => {
        const span = 78;
        let x = ((-18 + i * 13 - dist * 0.14 + 18) % span);
        if (x < 0) x += span;
        m.position.x = x - 18;
      });
      walls.forEach((w, i) => {
        const span = 80;
        let x = ((-18 + i * 10 - dist * 0.34 + 18) % span);
        if (x < 0) x += span;
        w.position.x = x - 18;
      });
      houses.forEach((h, i) => {
        const span = 67.2;
        let x = ((-16 + i * 4.8 - dist * 0.58 + 16) % span);
        if (x < 0) x += span;
        h.position.x = x - 16;
      });
    } else {
      const grp = level === 4 ? this.throneGroup : this.castleGroup;
      const { pillars, windows, span } = grp.userData;
      pillars.forEach((p, i) => {
        let x = ((-14 + i * 5.8 - dist * 0.7 + 14) % span);
        if (x < 0) x += span;
        p.position.x = x - 14;
      });
      windows.forEach((w, i) => {
        let x = ((-11.1 + i * 5.8 - dist * 0.45 + 14) % span);
        if (x < 0) x += span;
        w.position.x = x - 14;
      });
    }
  }

  syncEntityMap(map, items, buildFn, updateFn) {
    const aliveIds = new Set();
    for (const item of items) {
      aliveIds.add(item.id);
      let mesh = map.get(item.id);
      if (!mesh) {
        mesh = buildFn(item);
        this.scene.add(mesh);
        map.set(item.id, mesh);
      }
      updateFn(mesh, item);
    }

    for (const [id, mesh] of map.entries()) {
      if (!aliveIds.has(id)) {
        this.scene.remove(mesh);
        map.delete(id);
      }
    }
  }

  render(state) {
    const s = CONFIG.SIMULATION.UNIT_SCALE;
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
    } = state;

    this.applyZonePalette(level, darknessStrength, blueFlameTimer);
    this.updateSceneryScroll(level, scrollX);

    // Sincronizar caballero
    syncPlayerMesh(this.playerMesh, player, time);
    this.knightLight.position.set(
      this.playerMesh.position.x + 0.2,
      this.playerMesh.position.y + 1.25,
      1.6
    );

    // Escena de introducción: cámara cercana al caballero dormido bajo el árbol ancestral
    if (screen === 'INTRO') {
      const px = this.playerMesh.position.x;
      this.introTree.visible = true;
      this.introTree.position.set(px, 0, 0);
      this.introBeam.visible = divineBeamAlpha > 0.02;
      this.introBeam.position.set(px, 5.2, 0);
      this.introBeamMat.opacity = divineBeamAlpha * 0.34;
      this.knightLight.intensity = 1.8 + divineBeamAlpha * 4.5;
      this.knightLight.color.setHex(0xfff4d6);

      const off = CONFIG.SCENE.INTRO_CAMERA_OFFSET;
      const tgt = CONFIG.SCENE.INTRO_TARGET_OFFSET;
      const aspectBoost = this.camera.aspect < 0.85 ? 1.55 : 0;
      this.camera.position.set(px + off.x, off.y + aspectBoost * 0.25, off.z + aspectBoost);
      this.camera.lookAt(px + tgt.x, tgt.y, tgt.z);
    } else {
      this.introTree.visible = false;
      this.introBeam.visible = divineBeamAlpha > 0.02;
      if (this.introBeam.visible) {
        this.introBeam.position.set(this.playerMesh.position.x, 5.2, 0);
        this.introBeamMat.opacity = divineBeamAlpha * 0.26;
      }

      // Encuadre lateral generoso (desktop y móvil portrait)
      const halfWorldW = (this.worldW * 0.5) * s;
      const aspect = this.camera.aspect;
      const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
      const visibleH = (this.worldH * 0.72) * s;
      const distByH = (visibleH * 0.5) / Math.tan(fovRad * 0.5);
      const distByW = (halfWorldW * 0.96) / (Math.tan(fovRad * 0.5) * aspect);
      const camZ = Math.max(distByH, distByW) + (aspect < 0.9 ? 1.6 : 0);

      const centerX = halfWorldW;
      const targetY = aspect < 0.9 ? 2.6 : 2.95;
      this.camera.position.set(centerX + shakeX * s, targetY + 1.05 + shakeY * s, camZ);
      this.camera.lookAt(centerX + shakeX * s, targetY + shakeY * s, 0);
      this.keyLight.target.position.set(centerX, 0, 0);
    }

    // Pedestal y Espada Legendaria
    if (level === 4 && (thronePedestalSpawned || screen === 'CUTSCENE' || screen === 'VICTORY')) {
      this.pedestalMesh.visible = true;
      this.pedestalMesh.position.set(pedestalX * s, 0, 0);
      const { sword, beamMat } = this.pedestalMesh.userData;
      if (sword) {
        sword.visible = state.cutsceneStage !== 'raise' && screen !== 'VICTORY';
        sword.position.y = 0.85 + Math.sin(time * 2.4) * 0.04;
      }
      if (beamMat) {
        beamMat.opacity = 0.2 + Math.sin(time * 2.2) * 0.06;
      }
    } else {
      this.pedestalMesh.visible = false;
    }

    // Esfera de luz purificadora en la cinemática final
    if (swordLightRadius > 0) {
      this.purgeSphere.visible = true;
      this.purgeSphere.position.set(pedestalX * s, 1.4, 0);
      const r = Math.max(0.2, swordLightRadius * s);
      this.purgeSphere.scale.setScalar(r);
      this.purgeSphereMat.opacity = Math.min(0.65, Math.max(0, 0.72 - r * 0.028));
    } else {
      this.purgeSphere.visible = false;
    }

    // Sincronizar obstáculos
    this.syncEntityMap(
      this.obstacleMeshes,
      entities.obstacles,
      (o) => buildObstacleModel(o.kind),
      (mesh, o) => {
        mesh.position.set((o.x + o.w * 0.5) * s, o.y * s, 0);
        if (mesh.userData.flames) {
          const flick = 0.88 + Math.sin(time * 12 + o.phase) * 0.14;
          mesh.userData.flames.scale.set(1, flick, 1);
        }
      }
    );

    // Sincronizar enemigos
    this.syncEntityMap(
      this.enemyMeshes,
      entities.enemies,
      (e) => buildEnemyModel(e.kind),
      (mesh, e) => this.updateEnemyMesh(mesh, e, time, s)
    );

    // Sincronizar perseguidores (Sala del Trono)
    this.syncEntityMap(
      this.pursuerMeshes,
      entities.pursuers,
      (p) => buildEnemyModel(p.kind),
      (mesh, p) => this.updateEnemyMesh(mesh, p, time, s)
    );

    // Sincronizar coleccionables
    this.syncEntityMap(
      this.collectibleMeshes,
      entities.collectibles,
      (c) => buildCollectibleModel(c.kind),
      (mesh, c) => {
        const bob = Math.sin(time * 4.2 + c.phase) * 0.12;
        mesh.position.set(c.x * s, c.y * s + bob, 0);
        mesh.rotation.y = time * 1.8 + c.phase;
      }
    );

    // Sincronizar proyectiles
    this.syncEntityMap(
      this.projectileMeshes,
      entities.projectiles,
      (pr) => buildProjectileModel(pr.kind),
      (mesh, pr) => {
        mesh.position.set((pr.x + pr.w * 0.5) * s, (pr.y + pr.h * 0.5) * s, 0);
        if (pr.kind === 'fireball') {
          mesh.rotation.z = time * 6;
        }
      }
    );

    // Sincronizar puertas del castillo (SE ABREN HACIA ARRIBA)
    this.syncEntityMap(
      this.doorMeshes,
      entities.doors,
      (d) => buildCastleGateModel(d.isLegendary),
      (mesh, d) => {
        mesh.position.set(d.x * s, 0, 0);
        const { gateLeaf } = mesh.userData;
        if (gateLeaf) {
          gateLeaf.position.y = d.openProgress * 4.15;
        }
      }
    );

    // Sincronizar partículas 3D
    const pts = entities.particles;
    while (this.particleMeshes.length < pts.length) {
      const m = new THREE.Mesh(
        this.particleGeo,
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 })
      );
      this.scene.add(m);
      this.particleMeshes.push(m);
    }
    for (let i = 0; i < this.particleMeshes.length; i++) {
      const m = this.particleMeshes[i];
      if (i < pts.length) {
        const pt = pts[i];
        m.visible = true;
        m.position.set(pt.x * s, pt.y * s, pt.z * s);
        m.scale.setScalar(pt.size);
        m.material.color.setHex(pt.color);
        m.material.opacity = Math.max(0, pt.life / pt.maxLife);
      } else {
        m.visible = false;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  updateEnemyMesh(mesh, e, time, s) {
    mesh.position.set((e.x + e.w * 0.5) * s, e.y * s, 0);
    mesh.rotation.y = e.facingRight ? Math.PI : 0;

    if (e.vaporizing) {
      const t = Math.min(1, (e.vaporizeTimer || 0) / 0.85);
      mesh.scale.setScalar(Math.max(0.01, 1 - t));
      mesh.position.y += t * 0.8;
      return;
    }
    mesh.scale.setScalar(1);

    const ud = mesh.userData;
    if (e.kind === 'orc' && ud.arm) {
      const stride = Math.sin(time * 9 + e.phase) * 0.35;
      ud.legL.rotation.z = stride;
      ud.legR.rotation.z = -stride;
      ud.arm.rotation.z = e.attackAnim > 0 ? Math.sin(e.attackAnim * Math.PI) * 1.15 : stride * 0.3;
    } else if (e.kind === 'imp' && ud.wingL) {
      const flap = Math.sin(time * 18 + e.phase) * 0.65;
      ud.wingL.rotation.x = flap;
      ud.wingR.rotation.x = -flap;
    } else if (e.kind === 'spider' && ud.webLine) {
      const hanging = e.spiderState !== 'landed';
      ud.webLine.visible = hanging;
      if (hanging) {
        const len = Math.max(0.5, 9 - e.y * s);
        ud.webLine.scale.y = len;
        ud.webLine.position.y = len * 0.5 + 0.3;
      }
      if (ud.legs) {
        ud.legs.forEach((leg, i) => {
          leg.rotation.z = Math.sin(time * 14 + i) * 0.14;
        });
      }
    } else if (e.kind === 'dark_knight' && ud.swordArm) {
      const stride = Math.sin(time * 7 + e.phase) * 0.3;
      ud.legL.rotation.z = stride;
      ud.legR.rotation.z = -stride;
      ud.swordArm.rotation.z = e.attackAnim > 0 ? Math.sin(e.attackAnim * Math.PI) * 1.3 : 0;
    } else if (e.kind === 'dragon' && ud.wingL) {
      const flap = Math.sin(time * 11 + e.phase) * 0.55;
      ud.wingL.rotation.x = flap;
      ud.wingR.rotation.x = -flap;
    } else if (e.kind === 'ghost' && ud.ghostMat) {
      const alpha = e.alpha ?? 0.55;
      ud.ghostMat.opacity = alpha;
      ud.ghostEyeMat.opacity = Math.min(1, alpha + 0.25);
    }
  }
}
