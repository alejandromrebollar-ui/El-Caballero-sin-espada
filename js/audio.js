/**
 * Motor de audio procedimental (Web Audio API).
 * Incluye música dinámica por nivel, tema de victoria místico y efectos de sonido.
 */

import { CONFIG } from './config.js';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambientGain = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.currentLevel = 1;
    this.musicMode = 'level';
    this.musicActive = false;
    this.schedulerId = null;
    this.stepIndex = 0;
    this.nextNoteTime = 0;

    this.ambientSource = null;
    this.ambientFilter = null;

    try {
      this.muted = localStorage.getItem(CONFIG.AUDIO.STORAGE_MUTE_KEY) === 'true';
    } catch {
      this.muted = false;
    }
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(CONFIG.AUDIO.STORAGE_MUTE_KEY, String(this.muted));
    } catch {
      // ignorar errores de almacenamiento
    }
    this.applyMasterGain();
    return this.muted;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.ambientGain = this.ctx.createGain();

    this.musicGain.gain.value = CONFIG.AUDIO.MUSIC_VOLUME;
    this.sfxGain.gain.value = CONFIG.AUDIO.SFX_VOLUME;
    this.ambientGain.gain.value = CONFIG.AUDIO.AMBIENT_VOLUME;

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.ambientGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.createNoiseBuffer();
    this.applyMasterGain();
  }

  applyMasterGain() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(
      this.muted ? 0 : CONFIG.AUDIO.MASTER_VOLUME,
      now,
      0.03
    );
  }

  createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  startMusic(level) {
    this.init();
    if (!this.ctx) return;
    const wasVictory = this.musicMode === 'victory';
    this.musicMode = 'level';
    this.currentLevel = level;
    if (this.musicActive) {
      if (wasVictory) {
        this.stepIndex = 0;
        this.startAmbientLoop(level);
      } else {
        this.updateAmbientFilter(level);
      }
      return;
    }
    this.musicActive = true;
    this.stepIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.startAmbientLoop(level);

    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
    }
    this.schedulerId = window.setInterval(
      () => this.scheduleMusic(),
      CONFIG.AUDIO.SCHEDULER_MS
    );
  }

  startVictoryMusic() {
    this.init();
    if (!this.ctx) return;
    this.musicMode = 'victory';
    this.musicActive = true;
    this.stepIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.05;

    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
      } catch {
        // ya detenido
      }
      this.ambientSource.disconnect();
      this.ambientSource = null;
    }

    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
    }
    this.schedulerId = window.setInterval(
      () => this.scheduleMusic(),
      CONFIG.AUDIO.SCHEDULER_MS
    );
  }

  setLevel(level) {
    if (this.currentLevel === level && this.musicMode === 'level') return;
    this.musicMode = 'level';
    this.currentLevel = level;
    this.stepIndex = 0;
    this.updateAmbientFilter(level);
  }

  stopMusic() {
    this.musicActive = false;
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
      } catch {
        // ya detenido
      }
      this.ambientSource.disconnect();
      this.ambientSource = null;
    }
  }

  startAmbientLoop(level) {
    if (!this.ctx || !this.noiseBuffer || !this.ambientGain) return;
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
      } catch {
        // ignorar
      }
      this.ambientSource.disconnect();
    }
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    this.ambientFilter = filter;
    this.updateAmbientFilter(level);

    src.connect(filter);
    filter.connect(this.ambientGain);
    src.start();
    this.ambientSource = src;
  }

  updateAmbientFilter(level) {
    if (!this.ctx || !this.ambientFilter || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    if (level === 1) {
      this.ambientFilter.type = 'bandpass';
      this.ambientFilter.frequency.setTargetAtTime(360, now, 0.4);
      this.ambientFilter.Q.setTargetAtTime(2.6, now, 0.4);
      this.ambientGain.gain.setTargetAtTime(0.11, now, 0.4);
    } else if (level === 2) {
      // Rumor grave muy sutil (sin estática ni siseo agudo)
      this.ambientFilter.type = 'lowpass';
      this.ambientFilter.frequency.setTargetAtTime(145, now, 0.4);
      this.ambientFilter.Q.setTargetAtTime(0.7, now, 0.4);
      this.ambientGain.gain.setTargetAtTime(0.014, now, 0.4);
    } else if (level === 3) {
      this.ambientFilter.type = 'lowpass';
      this.ambientFilter.frequency.setTargetAtTime(240, now, 0.4);
      this.ambientFilter.Q.setTargetAtTime(1.5, now, 0.4);
      this.ambientGain.gain.setTargetAtTime(0.13, now, 0.4);
    } else {
      this.ambientFilter.type = 'bandpass';
      this.ambientFilter.frequency.setTargetAtTime(480, now, 0.4);
      this.ambientFilter.Q.setTargetAtTime(1.4, now, 0.4);
      this.ambientGain.gain.setTargetAtTime(0.12, now, 0.4);
    }
  }

  scheduleMusic() {
    if (!this.ctx || !this.musicActive) return;
    const lookahead = CONFIG.AUDIO.LOOKAHEAD;
    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      const stepDuration = this.playMusicStep(this.nextNoteTime, this.stepIndex);
      this.nextNoteTime += stepDuration;
      this.stepIndex++;
    }
  }

  playMusicStep(time, step) {
    if (this.musicMode === 'victory') {
      return this.playVictoryStep(time, step);
    }

    if (this.currentLevel === 1) {
      const beat = 0.46;
      const bassPattern = [73.42, 0, 73.42, 0, 82.41, 0, 69.3, 0, 73.42, 0, 87.31, 0, 65.41, 0, 69.3, 0];
      const leadPattern = [0, 293.66, 0, 349.23, 0, 0, 329.63, 0, 0, 261.63, 0, 293.66, 0, 220.0, 0, 0];
      const s = step % 16;
      if (bassPattern[s] > 0) {
        this.playTone(bassPattern[s], time, 0.78, 'triangle', 0.28, this.musicGain, 260);
      }
      if (leadPattern[s] > 0) {
        this.playTone(leadPattern[s], time, 0.65, 'sine', 0.14, this.musicGain, 1200);
      }
      if (s % 8 === 0) {
        this.playNoiseBurst(time, 0.12, 190, 0.07, this.musicGain);
      }
      return beat;
    }

    if (this.currentLevel === 2) {
      return this.playCapitalPerilStep(time, step);
    }

    if (this.currentLevel === 3) {
      const beat = 0.58;
      const s = step % 16;
      const roots = [110.0, 110.0, 130.81, 130.81, 146.83, 146.83, 123.47, 110.0];
      if (s % 2 === 0) {
        this.playChoirChord(roots[(s / 2) % roots.length], time, 1.15);
      }
      if (s % 4 === 0) {
        this.playDrumKick(time, 0.26);
      }
      if (s === 3 || s === 11) {
        this.playTone(440, time, 0.9, 'sine', 0.09, this.musicGain, 1800);
        this.playTone(440, time + 0.28, 0.7, 'sine', 0.04, this.musicGain, 1100);
      }
      return beat;
    }

    // Nivel 4: La Sala del Trono — persecución intensa
    const beat = 0.19;
    const s = step % 16;
    const bassNotes = [110.0, 110.0, 130.81, 110.0, 146.83, 130.81, 123.47, 110.0];
    if (s % 2 === 0) {
      this.playDrumKick(time, s % 4 === 0 ? 0.44 : 0.28);
    }
    if (s % 4 === 2 || s === 15) {
      this.playDrumSnare(time, 0.22);
    }
    if (s % 2 === 0) {
      this.playTone(bassNotes[(s / 2) % bassNotes.length], time, 0.18, 'sawtooth', 0.18, this.musicGain, 680);
    }
    if (s === 0 || s === 6 || s === 12) {
      const lead = s === 0 ? 220.0 : s === 6 ? 261.63 : 293.66;
      this.playChoirChord(lead, time, 0.55);
    }
    return beat;
  }

  playCapitalPerilStep(time, step) {
    // Tema orquestal limpio y cálido en Sol menor armónica (sin ruido áspero)
    const beat = 0.23;
    const s = step % 64;
    const bar = Math.floor(s / 8);

    const ostinatos = [
      [196.0, 293.66, 311.13, 293.66, 196.0, 293.66, 233.08, 293.66],
      [196.0, 293.66, 311.13, 293.66, 220.0, 293.66, 261.63, 293.66],
      [130.81, 261.63, 311.13, 261.63, 196.0, 261.63, 311.13, 261.63],
      [146.83, 220.0, 293.66, 220.0, 185.0, 220.0, 293.66, 220.0],
      [155.56, 233.08, 311.13, 233.08, 196.0, 233.08, 311.13, 233.08],
      [130.81, 196.0, 261.63, 196.0, 155.56, 233.08, 311.13, 233.08],
      [146.83, 220.0, 293.66, 261.63, 233.08, 220.0, 196.0, 185.0],
      [146.83, 220.0, 293.66, 369.99, 293.66, 261.63, 233.08, 220.0],
    ];
    const barRoots = [98.0, 98.0, 130.81, 146.83, 155.56, 130.81, 146.83, 146.83];

    this.playTone(ostinatos[bar][s % 8], time, 0.21, 'triangle', 0.088, this.musicGain, 920);
    if (s % 4 === 0) {
      this.playTone(barRoots[bar], time, beat * 3.8, 'sine', 0.13, this.musicGain, 420);
      this.playTone(barRoots[bar] * 2, time, beat * 3.4, 'triangle', 0.05, this.musicGain, 560);
    }

    if (s % 4 === 0 || s === 6 || s === 14 || s === 30 || s === 62) {
      this.playTimpani(barRoots[bar], time, s % 8 === 0 ? 0.24 : 0.15);
      this.playDrumKick(time, s % 8 === 0 ? 0.22 : 0.14);
    }
    if (s % 4 === 2) {
      this.playTone(155, time, 0.09, 'triangle', 0.08, this.musicGain, 360);
    }

    const melodyEvents = {
      0: [587.33, 3.0], 3: [622.25, 1.0], 4: [587.33, 2.0], 6: [466.16, 2.0],
      8: [392.0, 2.0], 10: [440.0, 2.0], 12: [466.16, 2.0], 14: [587.33, 2.0],
      16: [622.25, 3.0], 19: [587.33, 1.0], 20: [523.25, 2.0], 22: [466.16, 2.0],
      24: [440.0, 3.0], 27: [369.99, 1.0], 28: [440.0, 2.0], 30: [587.33, 2.0],
      32: [783.99, 3.0], 35: [698.46, 1.0], 36: [622.25, 2.0], 38: [587.33, 2.0],
      40: [523.25, 2.0], 42: [587.33, 2.0], 44: [622.25, 2.0], 46: [783.99, 2.0],
      48: [739.99, 3.0], 51: [659.25, 1.0], 52: [587.33, 2.0], 54: [523.25, 2.0],
      56: [587.33, 3.0], 59: [523.25, 1.0], 60: [466.16, 2.0], 62: [440.0, 2.0],
    };

    const ev = melodyEvents[s];
    if (ev) {
      const [freq, beatsLen] = ev;
      const dur = beatsLen * beat * 0.98;
      this.playTone(freq, time, dur, 'sine', 0.145, this.musicGain, 1950);
      this.playTone(freq * 0.5, time, dur * 1.02, 'triangle', 0.085, this.musicGain, 1050);
    }

    return beat;
  }

  playTone(freq, time, duration, type, volume, dest, cutoff = 2000) {
    if (!this.ctx || !dest) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  playChoirChord(root, time, duration) {
    if (!this.ctx || !this.musicGain) return;
    const freqs = [root, root * 1.498, root * 2.378];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = idx === 1 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(f, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, time);
      filter.Q.setValueAtTime(1.8, time);

      const vol = idx === 0 ? 0.13 : 0.08;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(time);
      osc.stop(time + duration + 0.05);
    });
  }

  playVictoryStep(time, step) {
    // Tema místico y solemne (Dorian -> Lydian -> Dmaj9 luminoso)
    const beat = 0.34;
    const s = step % 64;
    const bar = Math.floor(s / 8);

    const chords = [
      [146.83, 220.0, 329.63, 349.23],
      [116.54, 174.61, 220.0, 293.66],
      [98.0, 146.83, 220.0, 233.08],
      [110.0, 164.81, 246.94, 277.18],
      [87.31, 130.81, 164.81, 246.94],
      [98.0, 146.83, 246.94, 329.63],
      [146.83, 220.0, 329.63, 369.99],
      [130.81, 196.0, 293.66, 329.63],
    ];

    const chord = chords[bar];
    const harpPattern = [0, 1, 2, 3, 1, 2, 3, 2];
    this.playMysticHarp(chord[harpPattern[s % 8]] * 2, time, 1.35, 0.085);

    if (s % 8 === 0) {
      this.playMysticPad(chord, time, beat * 8.2);
      this.playTimpani(chord[0] * 0.5, time, 0.24);
    } else if (s % 8 === 4 && bar % 2 === 1) {
      this.playTimpani(chord[0] * 0.5, time, 0.14);
    }

    const melodyEvents = {
      0: [440.0, 4.0], 4: [349.23, 2.0], 6: [392.0, 2.0], 8: [440.0, 4.0],
      12: [587.33, 2.0], 14: [523.25, 2.0], 16: [466.16, 4.0], 20: [440.0, 2.0],
      22: [392.0, 2.0], 24: [329.63, 4.0], 28: [440.0, 4.0], 32: [523.25, 4.0],
      36: [493.88, 2.0], 38: [440.0, 2.0], 40: [587.33, 4.0], 44: [659.25, 4.0],
      48: [739.99, 6.0], 54: [659.25, 2.0], 56: [587.33, 4.0], 60: [659.25, 2.0],
      62: [440.0, 2.0],
    };

    const event = melodyEvents[s];
    if (event) {
      this.playMysticLead(event[0], time, event[1] * beat * 1.05);
    }

    if (s === 0 || s === 32 || s === 48) {
      const chimeFreq = s === 48 ? 1479.98 : s === 32 ? 1046.5 : 880.0;
      this.playMysticHarp(chimeFreq, time + 0.03, 1.8, 0.055);
    }

    return beat;
  }

  playMysticHarp(freq, time, duration, vol = 0.08) {
    if (!this.ctx || !this.musicGain) return;
    [0, 0.23].forEach((delay, echoIdx) => {
      const t = time + delay;
      const osc = this.ctx.createOscillator();
      const harmonic = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      const hGain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 2, t);
      hGain.gain.value = 0.25;

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(echoIdx === 0 ? 3400 : 1600, t);
      filter.frequency.exponentialRampToValueAtTime(900, t + duration);

      const peak = echoIdx === 0 ? vol : vol * 0.36;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(filter);
      harmonic.connect(hGain);
      hGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(t);
      harmonic.start(t);
      osc.stop(t + duration + 0.04);
      harmonic.stop(t + duration + 0.04);
    });
  }

  playMysticPad(chord, time, duration) {
    if (!this.ctx || !this.musicGain) return;
    chord.forEach((f, idx) => {
      [-6, 6].forEach((detune) => {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = idx === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(f, time);
        osc.detune.setValueAtTime(detune, time);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(520, time);
        filter.frequency.linearRampToValueAtTime(980, time + duration * 0.45);
        filter.frequency.linearRampToValueAtTime(480, time + duration);

        const peak = idx === 0 ? 0.068 : 0.036;
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.linearRampToValueAtTime(peak, time + 0.35);
        gain.gain.setValueAtTime(peak * 0.9, time + duration * 0.72);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);

        osc.start(time);
        osc.stop(time + duration + 0.05);
      });
    });
  }

  playMysticLead(freq, time, duration) {
    if (!this.ctx || !this.musicGain) return;
    [0, 0.28].forEach((delay, echoIdx) => {
      const t = time + delay;
      const osc = this.ctx.createOscillator();
      const subOsc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      const subGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(freq * 0.5, t);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(4.8, t);
      lfoGain.gain.setValueAtTime(freq * 0.0045, t);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(echoIdx === 0 ? 2200 : 1200, t);

      const peak = echoIdx === 0 ? 0.16 : 0.055;
      subGain.gain.value = echoIdx === 0 ? 0.42 : 0.25;

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.09);
      gain.gain.setValueAtTime(peak * 0.85, t + duration * 0.7);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration + 0.22);

      osc.connect(filter);
      subOsc.connect(subGain);
      subGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(t);
      subOsc.start(t);
      lfo.start(t);
      osc.stop(t + duration + 0.28);
      subOsc.stop(t + duration + 0.28);
      lfo.stop(t + duration + 0.28);
    });
  }

  playTimpani(freq, time, vol = 0.22) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(Math.max(48, freq * 1.15), time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(42, freq), time + 0.22);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.72);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.75);
  }

  playDrumKick(time, vol = 0.35) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.14);

    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  playDrumSnare(time, vol = 0.2) {
    if (!this.ctx || !this.musicGain) return;
    this.playNoiseBurst(time, 0.11, 1400, vol, this.musicGain);
  }

  playNoiseBurst(time, duration, freq, vol, dest) {
    if (!this.ctx || !this.noiseBuffer || !dest) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    src.start(time);
    src.stop(time + duration + 0.02);
  }

  // ---- Efectos de sonido ----

  playJump() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(490, now + 0.13);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playLand() {
    if (!this.ctx || !this.sfxGain) return;
    this.playNoiseBurst(this.ctx.currentTime, 0.05, 320, 0.14, this.sfxGain);
  }

  playBlueFlame() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.playTone(freq, now + i * 0.045, 0.25, 'sine', 0.22, this.sfxGain, 3200);
    });
  }

  playKeyPickup(legendary = false) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = legendary
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [659.25, 880, 1174.66];
    notes.forEach((f, i) => {
      this.playTone(f, now + i * 0.06, 0.35, 'triangle', 0.24, this.sfxGain, 4000);
    });
  }

  playDoorOpen() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(112, now);
    osc.frequency.linearRampToValueAtTime(84, now + 0.16);
    osc.frequency.linearRampToValueAtTime(98, now + 0.34);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);
    this.playNoiseBurst(now, 0.24, 190, 0.2, this.sfxGain);
  }

  playOrcGrunt() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.22);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, now);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playImpLaugh() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [680, 820, 640, 790].forEach((f, i) => {
      this.playTone(f, now + i * 0.065, 0.06, 'square', 0.1, this.sfxGain, 1800);
    });
  }

  playSpiderClick() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [0, 0.05, 0.1].forEach((offset) => {
      this.playNoiseBurst(now + offset, 0.025, 2600, 0.22, this.sfxGain);
    });
  }

  playDarkKnightStep() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playNoiseBurst(now, 0.06, 950, 0.18, this.sfxGain);
    this.playTone(165, now, 0.08, 'square', 0.1, this.sfxGain, 600);
  }

  playAirSlash() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playNoiseBurst(now, 0.18, 2100, 0.26, this.sfxGain);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playDragonRoar() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.42);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.46);
    this.playNoiseBurst(now + 0.05, 0.3, 900, 0.2, this.sfxGain);
  }

  playFireball() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playNoiseBurst(now, 0.16, 1200, 0.22, this.sfxGain);
    this.playTone(240, now, 0.14, 'triangle', 0.12, this.sfxGain, 700);
  }

  playGhostLaugh() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [540, 490, 440, 380].forEach((f, i) => {
      this.playTone(f, now + i * 0.11, 0.14, 'sine', 0.12, this.sfxGain, 1600);
    });
  }

  playDeath() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playNoiseBurst(now, 0.22, 650, 0.35, this.sfxGain);
    this.playTone(185, now, 0.25, 'sawtooth', 0.28, this.sfxGain, 700);
    this.playTone(138.59, now + 0.15, 0.45, 'sawtooth', 0.24, this.sfxGain, 500);
    this.playTone(98.0, now + 0.32, 0.65, 'triangle', 0.3, this.sfxGain, 400);
  }

  playSwordExtract() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(73.42, now, 2.2, 'triangle', 0.24, this.sfxGain, 320);
    this.playTone(146.83, now, 2.2, 'sine', 0.18, this.sfxGain, 640);
    const sacredNotes = [293.66, 440.0, 554.37, 659.25, 739.99, 880.0, 1174.66, 1318.51];
    sacredNotes.forEach((f, i) => {
      const t = now + i * 0.085;
      this.playTone(f, t, 1.5, 'sine', 0.16, this.sfxGain, 3200);
      this.playTone(f, t + 0.19, 1.1, 'sine', 0.06, this.sfxGain, 1800);
    });
  }

  playGoddessVoice(beat = 0) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const chords = [
      [392.0, 493.88, 587.33, 783.99],
      [440.0, 523.25, 659.25, 880.0],
      [523.25, 659.25, 783.99, 1046.5],
    ];
    const chord = chords[beat % chords.length];
    chord.forEach((f, i) => {
      this.playTone(f, now + i * 0.085, 0.9, 'sine', 0.14, this.sfxGain, 3200);
    });
  }
}

export const soundEngine = new SoundEngine();
