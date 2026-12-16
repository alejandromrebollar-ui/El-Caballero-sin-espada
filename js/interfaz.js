/**
 * Controlador de interfaz DOM: pantalla de título, cinemática de introducción,
 * HUD minimalista, cortina de transición entre niveles y modales.
 */

import { CONFIG } from './config.js';
import { soundEngine } from './audio.js';

function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const ICON_SOUND_ON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
const ICON_SOUND_OFF =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';

export class UIController {
  constructor() {
    this.el = {
      title: document.getElementById('screen-title'),
      titleStats: document.getElementById('title-stats'),
      titleBackdrop: document.getElementById('title-backdrop'),
      titlePortrait: document.getElementById('title-portrait'),
      intro: document.getElementById('screen-intro'),
      introCardWrap: document.getElementById('intro-dialogue-wrap'),
      introText: document.getElementById('intro-dialogue-text'),
      introNextBtn: document.getElementById('btn-intro-next'),
      introSkipBtn: document.getElementById('btn-intro-skip'),
      hud: document.getElementById('hud-overlay'),
      hudLevelName: document.getElementById('hud-level-name'),
      hudFlameRow: document.getElementById('hud-flame-row'),
      hudFlameText: document.getElementById('hud-flame-text'),
      hudKeysRow: document.getElementById('hud-keys-row'),
      hudKeysText: document.getElementById('hud-keys-text'),
      hudProgressPct: document.getElementById('hud-progress-pct'),
      hudProgressFill: document.getElementById('hud-progress-fill'),
      hudMobilePct: document.getElementById('hud-mobile-pct'),
      hudMobileFill: document.getElementById('hud-mobile-fill'),
      hudTimer: document.getElementById('hud-timer'),
      hudBanner: document.getElementById('hud-banner'),
      hudBannerTitle: document.getElementById('hud-banner-title'),
      hudBannerSub: document.getElementById('hud-banner-sub'),
      hudHeadline: document.getElementById('hud-headline'),
      hudHeadlineTitle: document.getElementById('hud-headline-title'),
      hudHintText: document.getElementById('hud-hint-text'),
      hudPauseBtn: document.getElementById('btn-pause'),
      instructionsModal: document.getElementById('modal-instructions'),
      pauseModal: document.getElementById('modal-pause'),
      pauseSubtitle: document.getElementById('pause-subtitle'),
      gameOverModal: document.getElementById('modal-gameover'),
      goLevel: document.getElementById('go-level'),
      goTime: document.getElementById('go-time'),
      goBest: document.getElementById('go-best'),
      victoryModal: document.getElementById('modal-victory'),
      vicTime: document.getElementById('vic-time'),
      vicFlames: document.getElementById('vic-flames'),
      vicKeys: document.getElementById('vic-keys'),
      vicDodged: document.getElementById('vic-dodged'),
      transitionWrap: document.getElementById('level-transition'),
      transitionCurtain: document.getElementById('transition-curtain'),
      transitionContent: document.getElementById('transition-content'),
      transitionTitle: document.getElementById('transition-title'),
      transitionSub: document.getElementById('transition-sub'),
      hitFlash: document.getElementById('hit-flash'),
    };

    this.muteButtons = Array.from(document.querySelectorAll('[data-action="toggle-mute"]'));
    this.instructionsOpen = false;

    if (this.el.titleBackdrop) {
      this.el.titleBackdrop.src = CONFIG.ASSETS.BACKDROP_IMG;
      this.el.titleBackdrop.addEventListener('error', () => {
        this.el.titleBackdrop.classList.add('hidden');
      });
    }
    if (this.el.titlePortrait) {
      this.el.titlePortrait.src = CONFIG.ASSETS.KNIGHT_PORTRAIT_IMG;
      this.el.titlePortrait.addEventListener('error', () => {
        this.el.titlePortrait.classList.add('hidden');
      });
    }
  }

  bindActions(game) {
    document.querySelectorAll('[data-action="play"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.closeInstructions();
        soundEngine.init();
        game.startGame(1, true);
      });
    });

    document.querySelectorAll('[data-start-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lvl = Number(btn.getAttribute('data-start-level')) || 1;
        this.closeInstructions();
        soundEngine.init();
        game.startGame(lvl, lvl === 1);
      });
    });

    document.querySelectorAll('[data-action="open-instructions"]').forEach((btn) => {
      btn.addEventListener('click', () => this.openInstructions());
    });

    document.querySelectorAll('[data-action="close-instructions"]').forEach((btn) => {
      btn.addEventListener('click', () => this.closeInstructions());
    });

    document.querySelectorAll('[data-action="toggle-pause"]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('click', () => game.togglePause());
    });

    document.querySelectorAll('[data-action="retry"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundEngine.init();
        game.retryCurrentLevel();
      });
    });

    document.querySelectorAll('[data-action="return-title"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.closeInstructions();
        game.returnToTitle();
      });
    });

    if (this.el.introSkipBtn) {
      this.el.introSkipBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
      this.el.introSkipBtn.addEventListener('click', () => game.skipIntro());
    }

    if (this.el.introNextBtn) {
      this.el.introNextBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
      this.el.introNextBtn.addEventListener('click', () => game.advanceIntro());
    }

    this.muteButtons.forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('click', () => {
        soundEngine.init();
        soundEngine.toggleMute();
        this.syncMuteButtons();
      });
    });

    this.syncMuteButtons();
  }

  syncMuteButtons() {
    const muted = soundEngine.isMuted();
    this.muteButtons.forEach((btn) => {
      btn.innerHTML = muted ? ICON_SOUND_OFF : ICON_SOUND_ON;
      btn.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar sonido');
    });
  }

  isInstructionsOpen() {
    return this.instructionsOpen;
  }

  openInstructions() {
    this.instructionsOpen = true;
    this.el.instructionsModal.classList.remove('hidden');
  }

  closeInstructions() {
    this.instructionsOpen = false;
    this.el.instructionsModal.classList.add('hidden');
  }

  updateHitFlash(alpha) {
    if (this.el.hitFlash) {
      this.el.hitFlash.style.opacity = alpha > 0.01 ? String(alpha * 0.65) : '0';
    }
  }

  updateTransition(stage, progress, title, subtitle) {
    if (stage === 'none') {
      this.el.transitionWrap.classList.add('hidden');
      this.el.transitionCurtain.style.transform = 'translateX(-100%)';
      this.el.transitionContent.style.opacity = '0';
      return;
    }

    this.el.transitionWrap.classList.remove('hidden');
    this.el.transitionTitle.textContent = title || '';
    this.el.transitionSub.textContent = subtitle || '';

    if (stage === 'cover') {
      const tx = -100 + progress * 100;
      this.el.transitionCurtain.style.transform = `translateX(${tx}%)`;
      this.el.transitionContent.style.opacity = progress > 0.72 ? String((progress - 0.72) / 0.28) : '0';
    } else if (stage === 'hold') {
      this.el.transitionCurtain.style.transform = 'translateX(0%)';
      this.el.transitionContent.style.opacity = '1';
    } else if (stage === 'reveal') {
      const tx = progress * 100;
      this.el.transitionCurtain.style.transform = `translateX(${tx}%)`;
      this.el.transitionContent.style.opacity = progress < 0.28 ? String(1 - progress / 0.28) : '0';
    }
  }

  update(snapshot) {
    const { screen } = snapshot;

    this.el.title.classList.toggle('hidden', screen !== 'TITLE');
    this.el.intro.classList.toggle('hidden', screen !== 'INTRO');
    const inGameHud = screen === 'PLAYING' || screen === 'PAUSED' || screen === 'CUTSCENE';
    this.el.hud.classList.toggle('hidden', !inGameHud);
    this.el.hud.classList.toggle('is-dimmed', Boolean(snapshot.transitioning));
    this.el.pauseModal.classList.toggle('hidden', screen !== 'PAUSED');
    this.el.gameOverModal.classList.toggle('hidden', screen !== 'GAME_OVER');
    this.el.victoryModal.classList.toggle('hidden', screen !== 'VICTORY');

    if (screen === 'TITLE') {
      if (snapshot.bestTime > 0) {
        const victoryPart =
          snapshot.victories > 0 ? ` · Victorias: ${snapshot.victories}` : '';
        this.el.titleStats.innerHTML = `Mejor tiempo: <strong class="font-mono-tabular">${formatTime(
          snapshot.bestTime
        )}</strong>${victoryPart}`;
      } else {
        this.el.titleStats.textContent = 'Aventura Runner 3D Medieval';
      }
      return;
    }

    if (screen === 'INTRO') {
      if (snapshot.introLine) {
        this.el.introCardWrap.classList.remove('hidden');
        this.el.introText.textContent = snapshot.introLine;
        this.el.introNextBtn.textContent =
          snapshot.introBeat < CONFIG.INTRO.LINES.length ? 'CONTINUAR' : 'DESPERTAR';
      } else {
        this.el.introCardWrap.classList.add('hidden');
      }
      return;
    }

    if (inGameHud) {
      this.el.hudLevelName.textContent = snapshot.levelName;
      this.el.hudTimer.textContent = formatTime(snapshot.survivalTime);

      const pct = Math.min(100, Math.round(snapshot.totalProgress * 100));
      this.el.hudProgressPct.textContent = `${pct}%`;
      this.el.hudProgressFill.style.width = `${pct}%`;
      this.el.hudMobilePct.textContent = `${pct}%`;
      this.el.hudMobileFill.style.width = `${pct}%`;

      const showFlame = snapshot.level === 1 && snapshot.blueFlameTimer > 0;
      this.el.hudFlameRow.classList.toggle('hidden', !showFlame);
      if (showFlame) {
        this.el.hudFlameText.textContent = `Llama de luz: ${snapshot.blueFlameTimer.toFixed(1)}s`;
      }

      const showKeys = snapshot.level === 3;
      this.el.hudKeysRow.classList.toggle('hidden', !showKeys);
      if (showKeys) {
        this.el.hudKeysText.textContent = `Llaves: ${snapshot.keysCollected}/${snapshot.keysRequired}${
          snapshot.hasLegendaryKey ? ' · Llave Legendaria' : ''
        }`;
      }

      this.el.hudPauseBtn.classList.toggle('hidden', screen === 'CUTSCENE');

      const showBanner = Boolean(snapshot.bannerText) && !snapshot.cutsceneHeadline;
      this.el.hudBanner.classList.toggle('hidden', !showBanner);
      if (showBanner) {
        this.el.hudBannerTitle.textContent = snapshot.bannerText;
        this.el.hudBannerSub.textContent = snapshot.bannerSubtext || '';
      }

      const showHeadline = Boolean(snapshot.cutsceneHeadline);
      this.el.hudHeadline.classList.toggle('hidden', !showHeadline);
      if (showHeadline) {
        this.el.hudHeadlineTitle.textContent = snapshot.cutsceneHeadline;
      }

      this.el.hudHintText.textContent =
        screen === 'CUTSCENE'
          ? 'La luz sagrada purifica el castillo...'
          : 'Espacio / Clic / Tocar para saltar · Mantener para salto más alto';
    }

    if (screen === 'PAUSED') {
      this.el.pauseSubtitle.textContent = `${snapshot.levelName} · ${formatTime(
        snapshot.survivalTime
      )}`;
    } else if (screen === 'GAME_OVER') {
      this.el.goLevel.textContent = `${snapshot.level} / 4`;
      this.el.goTime.textContent = formatTime(snapshot.survivalTime);
      this.el.goBest.textContent = formatTime(snapshot.bestTime);
    } else if (screen === 'VICTORY') {
      this.el.vicTime.textContent = formatTime(snapshot.survivalTime);
      this.el.vicFlames.textContent = String(snapshot.blueFlamesCollected);
      this.el.vicKeys.textContent = String(
        snapshot.keysCollected + (snapshot.hasLegendaryKey ? 1 : 0)
      );
      this.el.vicDodged.textContent = String(snapshot.enemiesDodged);
    }
  }
}
