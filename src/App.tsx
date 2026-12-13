/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Flame, KeyRound, Pause, Play, RotateCcw, Shield, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './game/audio';
import { RunnerEngine } from './game/engine';
import { HudSnapshot, LevelId } from './game/types';

const BACKDROP_IMG = '/src/assets/images/title_screen_backdrop_1797009385472.jpg';
const KNIGHT_IMG = '/src/assets/images/knight_hero_portrait_1797009384459.jpg';

const INITIAL_HUD: HudSnapshot = {
  screen: 'TITLE',
  level: 1,
  levelName: 'NIVEL 1: EL BOSQUE TENEBROSO',
  survivalTime: 0,
  totalProgress: 0,
  levelProgress: 0,
  blueFlameTimer: 0,
  blueFlamesCollected: 0,
  keysCollected: 0,
  keysRequired: 4,
  hasLegendaryKey: false,
  enemiesDodged: 0,
  levelEnemiesDodged: 0,
  enemiesPerLevel: 13,
  bannerText: null,
  bannerSubtext: null,
  awakeningLine: null,
  introSpeaker: null,
  introLine: null,
  introBeat: 0,
  cutsceneHeadline: null,
  bestTime: 0,
  victories: 0,
};

function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RunnerEngine | null>(null);
  const startLevelRef = useRef<LevelId>(1);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [showInstructions, setShowInstructions] = useState<boolean>(false);
  const [backdropFailed, setBackdropFailed] = useState<boolean>(false);
  const [knightFailed, setKnightFailed] = useState<boolean>(false);
  const gameOverAtRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new RunnerEngine(canvas, (snapshot) => {
      setHud((prev) => {
        if (prev.screen !== 'GAME_OVER' && snapshot.screen === 'GAME_OVER') {
          gameOverAtRef.current = performance.now();
        }
        return snapshot;
      });
    });
    engineRef.current = engine;

    const onResize = () => engine.resize();
    const onBlur = () => engine.clearHeldInputs();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        engine.clearHeldInputs();
      }
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback((level: LevelId = 1) => {
    startLevelRef.current = level;
    setShowInstructions(false);
    soundEngine.init();
    engineRef.current?.startGame(level, level === 1);
  }, []);

  const handleRetry = useCallback(() => {
    setShowInstructions(false);
    soundEngine.init();
    engineRef.current?.startGame(startLevelRef.current, false);
  }, []);

  const handleReturnToTitle = useCallback(() => {
    setShowInstructions(false);
    engineRef.current?.returnToTitle();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleToggleMute = useCallback(() => {
    soundEngine.init();
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        const scr = engineRef.current?.getScreen();
        if (scr === 'PLAYING') {
          engineRef.current?.handleJumpPress();
        } else if (scr === 'INTRO') {
          engineRef.current?.advanceIntro();
        } else if (scr === 'TITLE' && !showInstructions) {
          handleStart(1);
        } else if (scr === 'GAME_OVER' && performance.now() - gameOverAtRef.current > 380) {
          handleRetry();
        }
      } else if (e.code === 'Enter') {
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        const scr = engineRef.current?.getScreen();
        if (scr === 'INTRO') {
          engineRef.current?.advanceIntro();
        } else if (scr === 'TITLE' && !showInstructions) {
          handleStart(1);
        } else if (scr === 'GAME_OVER' && performance.now() - gameOverAtRef.current > 380) {
          handleRetry();
        }
      } else if (e.code === 'Escape') {
        if (showInstructions) {
          setShowInstructions(false);
          return;
        }
        const scr = engineRef.current?.getScreen();
        if (scr === 'INTRO') {
          engineRef.current?.skipIntro();
        } else if (scr === 'PLAYING' || scr === 'PAUSED') {
          handleTogglePause();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        engineRef.current?.handleJumpRelease();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleStart, handleRetry, handleTogglePause, showInstructions]);

  const onCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (hud.screen === 'PLAYING') {
      e.preventDefault();
      engineRef.current?.handleJumpPress();
    } else if (hud.screen === 'INTRO') {
      e.preventDefault();
      engineRef.current?.advanceIntro();
    }
  };

  const onCanvasPointerUp = () => {
    if (hud.screen === 'PLAYING') {
      engineRef.current?.handleJumpRelease();
    }
  };

  const progressPct = Math.min(100, Math.round(hud.totalProgress * 100));

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#F6F3EB] text-[#111111]">
      {/* Isolated Full-Viewport Game Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={onCanvasPointerDown}
        onPointerUp={onCanvasPointerUp}
        onPointerCancel={onCanvasPointerUp}
        onPointerLeave={onCanvasPointerUp}
        onContextMenu={(e) => e.preventDefault()}
        className="block w-full h-full touch-none cursor-pointer"
      />

      {/* FIRST-TIME INTRO CINEMATIC DIALOGUE OVERLAY */}
      {hud.screen === 'INTRO' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleToggleMute}
              className="pointer-events-auto flex items-center justify-center w-10 h-10 rounded-sm bg-[#F6F3EB]/95 border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-[#F6F3EB] transition-colors shadow-[2px_2px_0_#111111] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => engineRef.current?.skipIntro()}
              className="pointer-events-auto px-4 py-2 min-h-[40px] rounded-sm bg-[#F6F3EB]/95 border border-[#111111] text-xs font-semibold text-[#111111] hover:bg-[#111111] hover:text-[#F6F3EB] transition-colors shadow-[2px_2px_0_#111111] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
            >
              Saltar
            </button>
          </div>

          {hud.introLine && (
            <div className="w-full max-w-2xl mx-auto mb-3 sm:mb-6">
              <div
                className="pointer-events-auto bg-[#F6F3EB]/94 border-2 border-[#111111] p-3.5 sm:p-5 rounded-sm shadow-[5px_5px_0_#111111] text-[#111111]"
                onPointerDown={(e) => e.stopPropagation()}
              >
                <p className="text-sm sm:text-base font-medium italic text-[#111111] leading-relaxed text-center">
                  {hud.introLine}
                </p>

                <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#111111]/15">
                  <span className="text-[11px] sm:text-xs text-neutral-600">
                    Toca la pantalla o pulsa Espacio
                  </span>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.advanceIntro()}
                    className="px-5 py-2 min-h-[40px] rounded-sm bg-[#111111] hover:bg-neutral-800 text-[#F6F3EB] font-display font-bold text-xs tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
                  >
                    {hud.introBeat < 3 ? 'CONTINUAR' : 'DESPERTAR'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Gameplay & Cutscene Low-Occlusion HUD */}
      {(hud.screen === 'PLAYING' || hud.screen === 'PAUSED' || hud.screen === 'CUTSCENE') && (
        <div
          className={`pointer-events-none fixed inset-0 flex flex-col justify-between p-4 sm:p-6 transition-opacity duration-200 ${
            hud.transitioning ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {/* Top Perimeter Status Cluster */}
          <div className="flex items-start justify-between gap-3">
            {/* Left: Current Level + Contextual Mechanic */}
            <div className="flex flex-col gap-1 max-w-[46%] bg-[#F6F3EB]/92 border border-[#111111] px-3 py-2 rounded-sm shadow-[2px_2px_0_#111111]">
              <div className="font-display text-xs sm:text-sm font-bold tracking-wider text-[#111111]">
                {hud.levelName}
              </div>
              {hud.level === 1 && hud.blueFlameTimer > 0 && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800">
                  <Flame className="w-3.5 h-3.5 text-[#111111] shrink-0" />
                  <span className="font-mono-tabular">
                    Llama de luz: {hud.blueFlameTimer.toFixed(1)}s
                  </span>
                </div>
              )}
              {hud.level === 3 && (
                <div className="flex items-center gap-2 text-xs font-semibold text-neutral-800">
                  <KeyRound className="w-3.5 h-3.5 text-[#111111] shrink-0" />
                  <span className="font-mono-tabular">
                    Llaves: {hud.keysCollected}/{hud.keysRequired}
                    {hud.hasLegendaryKey ? ' · Llave Legendaria' : ''}
                  </span>
                </div>
              )}
            </div>

            {/* Center: Overall Journey Progress */}
            <div className="hidden sm:flex flex-col items-center gap-1.5 w-60 md:w-76 bg-[#F6F3EB]/92 border border-[#111111] px-3.5 py-2 rounded-sm shadow-[2px_2px_0_#111111]">
              <div className="flex items-center justify-between w-full text-[11px] font-semibold text-[#111111]">
                <span>Progreso del recorrido</span>
                <span className="font-mono-tabular">{progressPct}%</span>
              </div>
              <div className="w-full h-2 bg-white border border-[#111111] overflow-hidden flex">
                <div
                  className="h-full bg-[#111111] transition-[width] duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Right: Survival Time & Controls */}
            <div className="flex items-center gap-2">
              <div className="text-right bg-[#F6F3EB]/92 border border-[#111111] px-3 py-1.5 rounded-sm shadow-[2px_2px_0_#111111]">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-600 leading-none mb-0.5">
                  Supervivencia
                </div>
                <div className="font-mono-tabular text-base sm:text-lg font-bold text-[#111111] leading-none">
                  {formatTime(hud.survivalTime)}
                </div>
              </div>

              <button
                type="button"
                aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={handleToggleMute}
                className="pointer-events-auto flex items-center justify-center w-10 h-10 rounded-sm bg-[#F6F3EB]/95 border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-[#F6F3EB] transition-colors shadow-[2px_2px_0_#111111] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {hud.screen !== 'CUTSCENE' && (
                <button
                  type="button"
                  aria-label="Pausar juego"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={handleTogglePause}
                  className="pointer-events-auto flex items-center justify-center w-10 h-10 rounded-sm bg-[#F6F3EB]/95 border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-[#F6F3EB] transition-colors shadow-[2px_2px_0_#111111] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
                >
                  <Pause className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Mobile compact progress line */}
          <div className="sm:hidden w-full max-w-xs mx-auto mt-1 bg-[#F6F3EB]/92 border border-[#111111] px-2.5 py-1 rounded-sm">
            <div className="flex justify-between text-[10px] font-semibold text-[#111111] mb-0.5">
              <span>Progreso</span>
              <span className="font-mono-tabular">{progressPct}%</span>
            </div>
            <div className="w-full h-1.5 bg-white border border-[#111111] overflow-hidden">
              <div className="h-full bg-[#111111]" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          {/* Center Atmospheric Banners */}
          <div className="flex flex-col items-center justify-center text-center my-auto px-4">
            {hud.awakeningLine && (
              <p className="max-w-xl bg-[#F6F3EB]/95 border border-[#111111] px-5 py-2.5 text-sm sm:text-base font-medium italic text-[#111111] shadow-[3px_3px_0_#111111] mb-4">
                {hud.awakeningLine}
              </p>
            )}

            {hud.bannerText && !hud.cutsceneHeadline && (
              <div className="bg-[#F6F3EB]/95 border-2 border-[#111111] py-3 px-6 shadow-[4px_4px_0_#111111]">
                <h2 className="font-display text-xl sm:text-3xl font-bold tracking-wider text-[#111111]">
                  {hud.bannerText}
                </h2>
                {hud.bannerSubtext && (
                  <p className="mt-1 text-xs sm:text-sm text-neutral-700">
                    {hud.bannerSubtext}
                  </p>
                )}
              </div>
            )}

            {hud.cutsceneHeadline && (
              <div className="bg-[#F6F3EB]/95 border-2 border-[#111111] py-4 px-7 shadow-[5px_5px_0_#111111]">
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-widest text-[#111111] text-balance">
                  {hud.cutsceneHeadline}
                </h2>
              </div>
            )}
          </div>

          {/* Subtle bottom hint */}
          <div className="text-center">
            <span className="inline-block bg-[#F6F3EB]/85 border border-[#111111]/40 px-3 py-0.5 text-[11px] font-medium text-[#111111]">
              {hud.screen === 'CUTSCENE'
                ? 'La luz sagrada purifica el castillo...'
                : 'Espacio / Clic / Tocar para saltar · Mantener para salto más alto'}
            </span>
          </div>
        </div>
      )}

      {/* TITLE SCREEN (Ink on White Paper) */}
      {hud.screen === 'TITLE' && (
        <div className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto bg-[#F6F3EB] text-[#111111]">
          {/* Monochrome Ink-Engraving Backdrop */}
          {!backdropFailed && (
            <img
              src={BACKDROP_IMG}
              alt="Bosque tenebroso, capital en llamas y castillo medieval en tinta"
              referrerPolicy="no-referrer"
              onError={() => setBackdropFailed(true)}
              className="fixed inset-0 w-full h-full object-cover object-center grayscale contrast-150 brightness-125 opacity-22 mix-blend-multiply pointer-events-none"
            />
          )}
          <div className="fixed inset-0 bg-gradient-to-r from-[#F6F3EB]/95 via-[#F6F3EB]/75 to-[#F6F3EB]/45 pointer-events-none" />

          {/* Top subtle stats & audio button */}
          <div className="relative z-10 flex items-center justify-between px-6 pt-5 sm:px-10">
            <div className="text-xs tracking-wider text-neutral-700 font-medium">
              {hud.bestTime > 0 ? (
                <span>
                  Mejor tiempo:{' '}
                  <strong className="font-mono-tabular text-[#111111]">
                    {formatTime(hud.bestTime)}
                  </strong>
                  {hud.victories > 0 && (
                    <>
                      <span className="mx-2 text-neutral-400">·</span>
                      <span>
                        Victorias:{' '}
                        <strong className="font-mono-tabular text-[#111111]">
                          {hud.victories}
                        </strong>
                      </span>
                    </>
                  )}
                </span>
              ) : (
                <span>Runner 2D Medieval</span>
              )}
            </div>
            <button
              type="button"
              aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
              onClick={handleToggleMute}
              className="flex items-center justify-center w-11 h-11 rounded-sm bg-[#F6F3EB] border-2 border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-[#F6F3EB] transition-colors shadow-[2px_2px_0_#111111] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>

          {/* Main Hero Split: Title Lockup + Knight Ink Portrait */}
          <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-6 sm:px-10">
            <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              {/* Left Column */}
              <div className="md:col-span-7 flex flex-col items-start text-left">
                {/* Bespoke Inline SVG Ink Crest */}
                <svg
                  viewBox="0 0 64 40"
                  className="w-12 h-8 mb-4 text-[#111111]"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M32 4L48 10V21C48 29.5 41 35.5 32 38C23 35.5 16 29.5 16 21V10L32 4Z"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    fill="rgba(17, 17, 17, 0.05)"
                  />
                  <path
                    d="M25 18L32 13L39 18M27 25H37"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-wide text-[#111111] leading-[1.08] text-balance">
                  EL CABALLERO SIN ESPADA
                </h1>

                <p className="mt-4 max-w-xl text-sm sm:text-base text-neutral-700 leading-relaxed">
                  Despertado por una entidad divina entre las tinieblas, corre sin tregua por el bosque maldito, la capital en llamas y el castillo en ruinas para reclamar la espada legendaria.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleStart(1)}
                    className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 min-h-[48px] rounded-sm bg-[#111111] hover:bg-neutral-800 active:translate-y-0.5 text-[#F6F3EB] font-display font-bold text-base tracking-wider transition-all shadow-[4px_4px_0_#52525B] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    JUGAR
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowInstructions(true)}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-sm bg-[#F6F3EB] hover:bg-neutral-200 border-2 border-[#111111] text-[#111111] font-semibold text-sm tracking-wide transition-colors shadow-[3px_3px_0_#111111] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
                  >
                    INSTRUCCIONES
                  </button>
                </div>

                {/* Direct Level Testing Bar */}
                <div className="mt-6 pt-5 border-t border-[#111111]/20 w-full max-w-xl">
                  <div className="text-xs font-semibold text-neutral-700 mb-2.5">
                    Probar directamente cualquier fase:
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleStart(1)}
                      className="px-4 py-2 min-h-[40px] rounded-sm border border-[#111111] bg-white hover:bg-[#111111] hover:text-[#F6F3EB] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      1. El Bosque
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStart(2)}
                      className="px-4 py-2 min-h-[40px] rounded-sm border border-[#111111] bg-white hover:bg-[#111111] hover:text-[#F6F3EB] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      2. La Capital
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStart(3)}
                      className="px-4 py-2 min-h-[40px] rounded-sm border border-[#111111] bg-white hover:bg-[#111111] hover:text-[#F6F3EB] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      3. El Castillo
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStart(4)}
                      className="px-4 py-2 min-h-[40px] rounded-sm border border-[#111111] bg-white hover:bg-[#111111] hover:text-[#F6F3EB] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      4. Sala del Trono
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Knight Protagonist Illustration in Monochrome Ink */}
              <div className="md:col-span-5 flex justify-center md:justify-end">
                <div className="relative w-56 h-56 sm:w-72 sm:h-72 lg:w-80 lg:h-80 rounded-sm overflow-hidden border-2 border-[#111111] bg-white shadow-[8px_8px_0_#111111]">
                  {!knightFailed ? (
                    <img
                      src={KNIGHT_IMG}
                      alt="Ilustración en tinta del pequeño caballero medieval sin espada"
                      referrerPolicy="no-referrer"
                      onError={() => setKnightFailed(true)}
                      className="w-full h-full object-cover grayscale contrast-125 brightness-105"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#F6F3EB]">
                      <Shield className="w-16 h-16 text-[#111111]" />
                      <span className="font-display text-sm text-[#111111]">
                        El Caballero sin Espada
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </main>

          {/* Single Flat Control-Hint Footer Line */}
          <footer className="relative z-10 px-6 pb-5 sm:px-10 text-center text-xs text-neutral-700">
            Espacio o Clic para saltar <span className="mx-2 text-neutral-400">·</span> Tocar pantalla en móvil y tablet{' '}
            <span className="mx-2 text-neutral-400">·</span> Mantener pulsado para saltar más alto{' '}
            <span className="mx-2 text-neutral-400">·</span> 4 Fases consecutivas
          </footer>
        </div>
      )}

      {/* INSTRUCTIONS MODAL */}
      {showInstructions && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby="instructions-title"
        >
          <div className="w-full max-w-lg rounded-sm bg-[#F6F3EB] border-2 border-[#111111] p-6 sm:p-8 shadow-[8px_8px_0_#111111] text-[#111111]">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#111111]/25">
              <h2 id="instructions-title" className="font-display text-xl sm:text-2xl font-bold">
                INSTRUCCIONES
              </h2>
              <button
                type="button"
                aria-label="Cerrar instrucciones"
                onClick={() => setShowInstructions(false)}
                className="flex items-center justify-center w-10 h-10 rounded-sm border border-[#111111] hover:bg-[#111111] hover:text-[#F6F3EB] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm text-neutral-800 leading-relaxed">
              <p>
                El caballero <strong className="text-[#111111]">corre automáticamente hacia la derecha</strong> y no puede detenerse ni retroceder. Tu única misión es calcular cada salto para esquivar enemigos, barricadas y obstáculos.
              </p>

              <div className="pt-2 border-t border-[#111111]/15 space-y-2">
                <h3 className="font-semibold text-[#111111]">Controles</h3>
                <p>
                  <strong>PC:</strong> Pulsa la <strong>Barra Espaciadora</strong> o haz <strong>Clic Izquierdo</strong> para saltar.
                </p>
                <p>
                  <strong>Móvil y Tablet:</strong> <strong>Toca la pantalla</strong> para saltar.
                </p>
                <p>
                  Cuanto más tiempo mantengas pulsado el botón, mayor será la altura y duración del salto.
                </p>
              </div>

              <div className="pt-2 border-t border-[#111111]/15 space-y-2">
                <h3 className="font-semibold text-[#111111]">Consejos de supervivencia</h3>
                <ul className="space-y-1.5 list-disc pl-5">
                  <li>
                    <strong>Bosque Tenebroso:</strong> Recoge las llamas luminosas para disipar las tinieblas y distinguir mejor a orcos, diablillos y arañas.
                  </li>
                  <li>
                    <strong>La Capital:</strong> Esquiva barricadas, carromatos en llamas, dragones y los cortes de aire de los caballeros oscuros.
                  </li>
                  <li>
                    <strong>El Castillo y Fantasmas:</strong> Los fantasmas tenues no hacen daño; cuando se vuelven sólidos son letales. Recoge las llaves para abrir las puertas hasta la espada legendaria.
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                className="px-5 py-2.5 min-h-[44px] rounded-sm border border-[#111111] hover:bg-neutral-200 text-sm font-medium transition-colors cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => handleStart(1)}
                className="px-6 py-2.5 min-h-[44px] rounded-sm bg-[#111111] hover:bg-neutral-800 text-[#F6F3EB] font-display font-bold text-sm tracking-wider transition-colors cursor-pointer"
              >
                JUGAR AHORA
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {hud.screen === 'PAUSED' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/55">
          <div className="w-full max-w-sm rounded-sm bg-[#F6F3EB] border-2 border-[#111111] p-6 sm:p-7 text-center shadow-[6px_6px_0_#111111] text-[#111111]">
            <h2 className="font-display text-2xl font-bold">JUEGO EN PAUSA</h2>
            <p className="mt-2 text-xs text-neutral-700">
              {hud.levelName} <span className="mx-1.5">·</span>{' '}
              <span className="font-mono-tabular">{formatTime(hud.survivalTime)}</span>
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full py-3 min-h-[44px] rounded-sm bg-[#111111] hover:bg-neutral-800 text-[#F6F3EB] font-display font-bold text-sm tracking-wider cursor-pointer transition-colors"
              >
                CONTINUAR
              </button>
              <button
                type="button"
                onClick={handleRetry}
                className="w-full py-3 min-h-[44px] rounded-sm border border-[#111111] bg-white hover:bg-neutral-200 font-semibold text-sm cursor-pointer transition-colors"
              >
                REINICIAR FASE
              </button>
              <button
                type="button"
                onClick={handleReturnToTitle}
                className="w-full py-3 min-h-[44px] rounded-sm border border-[#111111]/40 hover:bg-neutral-200 text-neutral-700 text-sm cursor-pointer transition-colors"
              >
                MENÚ PRINCIPAL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER MODAL */}
      {hud.screen === 'GAME_OVER' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-md rounded-sm bg-[#F6F3EB] border-2 border-[#111111] p-7 sm:p-8 text-center shadow-[8px_8px_0_#111111] text-[#111111]">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wider text-[#111111]">
              HAS MUERTO
            </h2>
            <p className="mt-2 text-sm text-neutral-700">
              El caballero ha caído antes de alcanzar su destino.
            </p>

            <div className="mt-6 py-4 border-y border-[#111111]/25 grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="text-[11px] text-neutral-600">Nivel</div>
                <div className="mt-0.5 font-mono-tabular text-base font-bold">
                  {hud.level} / 4
                </div>
              </div>
              <div>
                <div className="text-[11px] text-neutral-600">Tiempo</div>
                <div className="mt-0.5 font-mono-tabular text-base font-bold">
                  {formatTime(hud.survivalTime)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-neutral-600">Récord</div>
                <div className="mt-0.5 font-mono-tabular text-base font-bold">
                  {formatTime(hud.bestTime)}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center justify-center gap-2 w-full py-3.5 min-h-[48px] rounded-sm bg-[#111111] hover:bg-neutral-800 text-[#F6F3EB] font-display font-bold text-sm tracking-wider cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                VOLVER A INTENTAR
              </button>
              <button
                type="button"
                onClick={handleReturnToTitle}
                className="w-full py-2.5 min-h-[44px] rounded-sm border border-[#111111] bg-white hover:bg-neutral-200 text-sm font-medium cursor-pointer transition-colors"
              >
                MENÚ PRINCIPAL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY & CREDITS SCREEN */}
      {hud.screen === 'VICTORY' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#F6F3EB]/95 overflow-y-auto">
          <div className="w-full max-w-xl rounded-sm bg-[#F6F3EB] border-2 border-[#111111] p-7 sm:p-9 text-center shadow-[8px_8px_0_#111111] text-[#111111]">
            <div className="mx-auto mb-4 flex items-center justify-center w-14 h-14 rounded-full bg-[#111111] text-[#F6F3EB]">
              <Trophy className="w-7 h-7" />
            </div>

            <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-wider text-balance">
              EL HÉROE HA ENCONTRADO SU DESTINO
            </h2>
            <p className="mt-3 text-sm sm:text-base text-neutral-700 leading-relaxed">
              La Espada Legendaria resplandece con luz sagrada, disipando las sombras del castillo y devolviendo la esperanza al reino.
            </p>

            <div className="mt-6 py-4 border-y border-[#111111]/25 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <div className="text-[11px] text-neutral-600">Tiempo total</div>
                <div className="mt-0.5 font-mono-tabular text-base font-bold">
                  {formatTime(hud.survivalTime)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-neutral-600">Llamas</div>
                <div className="mt-0.5 font-mono-tabular text-base font-bold">
                  {hud.blueFlamesCollected}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-neutral-600">Llaves</div>
                <div className="mt-0.5 font-mono-tabular text-base font-bold">
                  {hud.keysCollected + (hud.hasLegendaryKey ? 1 : 0)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-neutral-600">Esquivados</div>
                <div className="mt-0.5 font-mono-tabular text-base font-bold">
                  {hud.enemiesDodged}
                </div>
              </div>
            </div>

            {/* Credits */}
            <div className="mt-6 text-xs text-neutral-700 space-y-1.5">
              <div className="font-display text-sm text-[#111111] font-bold tracking-wider">
                CRÉDITOS
              </div>
              <p>EL CABALLERO SIN ESPADA — Aventura Runner 2D Medieval</p>
              <p>Diseño, simulación 2D y banda sonora procedimental · Gracias por jugar</p>
            </div>

            <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={() => handleStart(1)}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[48px] rounded-sm bg-[#111111] hover:bg-neutral-800 text-[#F6F3EB] font-display font-bold text-sm tracking-wider cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                VOLVER A JUGAR
              </button>
              <button
                type="button"
                onClick={handleReturnToTitle}
                className="px-6 py-3.5 min-h-[48px] rounded-sm border border-[#111111] bg-white hover:bg-neutral-200 text-sm font-semibold cursor-pointer transition-colors"
              >
                MENÚ PRINCIPAL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
