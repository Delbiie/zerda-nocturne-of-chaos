// ============================================================================
// Zerda: Nocturne of Chaos — 16-Bit Gothic Chiptune Synthesizer & SFX Engine
// 100% pure Web Audio API (zero external audio files, instant GitHub Pages load).
// ============================================================================

import { SFX, MUSIC_TRACKS } from '../constants.js';
import { getMusicTrack, noteToFreq } from './musicTracks.js';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.echoInput = null;
    this.compressor = null;

    this._initialized = false;
    this._unlocked = false;
    this._muted = false;
    this._volume = 0.8;
    this._bgmVolume = 0.44;
    this._sfxVolume = 0.82;

    this._waves = {};
    this._whiteNoiseBuffer = null;
    this._metallicNoiseBuffer = null;

    // Sequencer state
    this._currentTrackName = null;
    this._currentTrack = null;
    this._pendingTrackName = null;
    this._isPlayingMusic = false;
    this._seqTimer = null;
    this._stepIndex = 0;
    this._nextStepTime = 0;
    this._lookaheadMs = 25;
    this._scheduleAheadSec = 0.11;
    this._activeMusicVoices = new Set();

    // Per-SFX rate limiting to prevent harsh stacking
    this._sfxLastPlayed = new Map();

    // Bound unlock handler for browser autoplay policy
    this._onFirstGesture = this._handleFirstGesture.bind(this);
    this._gestureListenersAttached = false;
  }

  // --------------------------------------------------------------------------
  // Lifecycle & Autoplay Unlock
  // --------------------------------------------------------------------------
  init() {
    if (this._initialized) return;
    this._initialized = true;

    if (typeof window !== 'undefined' && !this._gestureListenersAttached) {
      this._gestureListenersAttached = true;
      const opts = { passive: true, capture: true };
      window.addEventListener('pointerdown', this._onFirstGesture, opts);
      window.addEventListener('keydown', this._onFirstGesture, opts);
      window.addEventListener('touchstart', this._onFirstGesture, opts);
      window.addEventListener('mousedown', this._onFirstGesture, opts);
    }
  }

  _handleFirstGesture() {
    this.unlock();
  }

  _removeGestureListeners() {
    if (typeof window !== 'undefined' && this._gestureListenersAttached) {
      this._gestureListenersAttached = false;
      const opts = { capture: true };
      window.removeEventListener('pointerdown', this._onFirstGesture, opts);
      window.removeEventListener('keydown', this._onFirstGesture, opts);
      window.removeEventListener('touchstart', this._onFirstGesture, opts);
      window.removeEventListener('mousedown', this._onFirstGesture, opts);
    }
  }

  _ensureContext() {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Master dynamics compressor for punchy, clip-free 16-bit mix
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.12;
      comp.connect(ctx.destination);
      this.compressor = comp;

      const master = ctx.createGain();
      master.gain.value = this._muted ? 0 : this._volume;
      master.connect(comp);
      this.masterGain = master;

      const bgm = ctx.createGain();
      bgm.gain.value = this._bgmVolume;
      bgm.connect(master);
      this.bgmGain = bgm;

      const sfx = ctx.createGain();
      sfx.gain.value = this._sfxVolume;
      sfx.connect(master);
      this.sfxGain = sfx;

      // Subtle gothic slapback echo bus for organ, bells & harpsichord
      const echoIn = ctx.createGain();
      echoIn.gain.value = 1.0;
      const delay = ctx.createDelay(0.6);
      delay.delayTime.value = 0.19;
      const echoFilter = ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 2600;
      const echoFeedback = ctx.createGain();
      echoFeedback.gain.value = 0.24;
      const echoWet = ctx.createGain();
      echoWet.gain.value = 0.34;

      echoIn.connect(delay);
      delay.connect(echoFilter);
      echoFilter.connect(echoFeedback);
      echoFeedback.connect(delay);
      echoFilter.connect(echoWet);
      echoWet.connect(bgm);
      this.echoInput = echoIn;

      this._buildCustomWaves(ctx);
      this._buildNoiseBuffers(ctx);

      return ctx;
    } catch {
      this.ctx = null;
      return null;
    }
  }

  unlock() {
    if (!this._initialized) this.init();
    const ctx = this._ensureContext();
    if (!ctx) return false;

    const onRunning = () => {
      this._unlocked = true;
      this._removeGestureListeners();
      if (this._pendingTrackName) {
        const pending = this._pendingTrackName;
        this._pendingTrackName = null;
        this.playMusic(pending, true);
      }
    };

    if (ctx.state === 'running') {
      onRunning();
      return true;
    }

    if (ctx.state === 'suspended') {
      try {
        const p = ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (this.ctx && this.ctx.state === 'running') onRunning();
          }).catch(() => {});
        }
      } catch {
        // Ignore autoplay rejection until next gesture
      }
    }
    return this._unlocked;
  }

  // --------------------------------------------------------------------------
  // Custom 16-Bit Waveforms & Noise Buffers
  // --------------------------------------------------------------------------
  _buildCustomWaves(ctx) {
    // Duty-cycle pulse wave via Fourier series: b_n = (2 / (n*pi)) * sin(n * pi * duty)
    const makePulse = (duty, harmonics = 28) => {
      const real = new Float32Array(harmonics + 1);
      const imag = new Float32Array(harmonics + 1);
      for (let n = 1; n <= harmonics; n++) {
        imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
      }
      return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    };

    // Gothic pipe organ drawbar harmonic profile
    const makeOrgan = () => {
      const real = new Float32Array(17);
      const imag = new Float32Array(17);
      imag[1] = 1.0;
      imag[2] = 0.72;
      imag[3] = 0.45;
      imag[4] = 0.55;
      imag[6] = 0.28;
      imag[8] = 0.34;
      imag[12] = 0.14;
      imag[16] = 0.10;
      return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    };

    // Baroque plucked harpsichord harmonic profile
    const makeHarpsichord = () => {
      const real = new Float32Array(25);
      const imag = new Float32Array(25);
      for (let n = 1; n <= 24; n++) {
        const weight = (1 / Math.pow(n, 0.75)) * (n % 2 === 0 ? 0.85 : 1.0);
        imag[n] = weight * Math.sin(n * 0.42);
      }
      return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    };

    // Gothic shimmering bell profile
    const makeBell = () => {
      const real = new Float32Array(17);
      const imag = new Float32Array(17);
      imag[1] = 1.0;
      imag[2] = 0.42;
      imag[3] = 0.25;
      imag[5] = 0.18;
      imag[7] = 0.12;
      imag[9] = 0.08;
      return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    };

    try {
      this._waves.pulse12 = makePulse(0.125, 32);
      this._waves.pulse25 = makePulse(0.25, 28);
      this._waves.pulse50 = makePulse(0.5, 24);
      this._waves.organ = makeOrgan();
      this._waves.harpsichord = makeHarpsichord();
      this._waves.bell = makeBell();
    } catch {
      this._waves = {};
    }
  }

  _buildNoiseBuffers(ctx) {
    const sampleRate = ctx.sampleRate || 44100;
    const len = sampleRate * 2;

    const white = ctx.createBuffer(1, len, sampleRate);
    const wData = white.getChannelData(0);
    for (let i = 0; i < len; i++) {
      wData[i] = Math.random() * 2 - 1;
    }
    this._whiteNoiseBuffer = white;

    // 16-bit LFSR-like stepped metallic noise for crisp retro hi-hats/cymbals
    const metal = ctx.createBuffer(1, len, sampleRate);
    const mData = metal.getChannelData(0);
    let lfsr = 0x7fff;
    let hold = 0;
    for (let i = 0; i < len; i++) {
      if ((i & 3) === 0) {
        const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
        lfsr = (lfsr >> 1) | (bit << 14);
        hold = (lfsr & 1) ? 0.9 : -0.9;
      }
      mData[i] = hold;
    }
    this._metallicNoiseBuffer = metal;
  }

  _applyOscWave(osc, wave) {
    if (wave && this._waves[wave]) {
      osc.setPeriodicWave(this._waves[wave]);
    } else if (
      wave === 'sine' ||
      wave === 'square' ||
      wave === 'sawtooth' ||
      wave === 'triangle'
    ) {
      osc.type = wave;
    } else {
      osc.type = 'square';
    }
  }

  // --------------------------------------------------------------------------
  // Volume & Mute Controls
  // --------------------------------------------------------------------------
  setMuted(muted) {
    this._muted = Boolean(muted);
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      const target = this._muted ? 0 : this._volume;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(target, now, 0.015);
    }
  }

  isMuted() {
    return this._muted;
  }

  toggleMute() {
    this.setMuted(!this._muted);
    return this._muted;
  }

  setVolume(v) {
    const val = clamp(Number.isFinite(v) ? v : 0.8, 0, 1);
    this._volume = val;
    if (this.ctx && this.masterGain && !this._muted) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(val, now, 0.015);
    }
  }

  getVolume() {
    return this._volume;
  }

  setBgmVolume(v) {
    this._bgmVolume = clamp(Number.isFinite(v) ? v : 0.44, 0, 1);
    if (this.ctx && this.bgmGain) {
      const now = this.ctx.currentTime;
      this.bgmGain.gain.setTargetAtTime(this._bgmVolume, now, 0.02);
    }
  }

  setSfxVolume(v) {
    this._sfxVolume = clamp(Number.isFinite(v) ? v : 0.82, 0, 1);
    if (this.ctx && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.sfxGain.gain.setTargetAtTime(this._sfxVolume, now, 0.02);
    }
  }

  getCurrentTrack() {
    return this._currentTrackName;
  }

  // --------------------------------------------------------------------------
  // Music Sequencer (Lookahead Web Audio Clock)
  // --------------------------------------------------------------------------
  playMusic(trackName, force = false) {
    if (!trackName) {
      this.stopMusic();
      return;
    }

    const track = getMusicTrack(trackName);
    if (!track) return;

    if (!force && this._isPlayingMusic && this._currentTrackName === trackName) {
      return;
    }

    this._currentTrackName = trackName;
    this._currentTrack = track;

    const ctx = this._ensureContext();
    if (!ctx || ctx.state !== 'running') {
      // Queue until first user gesture unlocks AudioContext
      this._pendingTrackName = trackName;
      this._isPlayingMusic = false;
      this._clearSequencerTimer();
      return;
    }

    this._pendingTrackName = null;
    this._stopActiveMusicVoices(0.03);
    this._clearSequencerTimer();

    this._stepIndex = 0;
    this._nextStepTime = ctx.currentTime + 0.04;
    this._isPlayingMusic = true;

    this._schedulerTick();
    this._seqTimer = setInterval(() => this._schedulerTick(), this._lookaheadMs);
  }

  stopMusic() {
    this._pendingTrackName = null;
    this._currentTrackName = null;
    this._currentTrack = null;
    this._isPlayingMusic = false;
    this._clearSequencerTimer();
    this._stopActiveMusicVoices(0.04);
  }

  _clearSequencerTimer() {
    if (this._seqTimer !== null) {
      clearInterval(this._seqTimer);
      this._seqTimer = null;
    }
  }

  _stopActiveMusicVoices(fadeSec = 0.03) {
    if (!this.ctx) {
      this._activeMusicVoices.clear();
      return;
    }
    const now = this.ctx.currentTime;
    for (const voice of this._activeMusicVoices) {
      try {
        if (voice.gainNode) {
          voice.gainNode.gain.cancelScheduledValues(now);
          voice.gainNode.gain.setValueAtTime(
            Math.max(0.0001, voice.gainNode.gain.value),
            now
          );
          voice.gainNode.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
        }
        if (voice.stopFn) voice.stopFn(now + fadeSec + 0.01);
      } catch {
        // Ignore already stopped nodes
      }
    }
    this._activeMusicVoices.clear();
  }

  _schedulerTick() {
    if (!this._isPlayingMusic || !this._currentTrack || !this.ctx) return;
    if (this.ctx.state !== 'running') return;

    const track = this._currentTrack;
    const stepDur = 60 / track.bpm / (track.stepsPerBeat || 4);
    const now = this.ctx.currentTime;

    // Protect against huge jump when returning from background tab
    if (this._nextStepTime < now - 0.2) {
      this._nextStepTime = now + 0.02;
    }

    while (this._nextStepTime < now + this._scheduleAheadSec) {
      if (this._stepIndex >= track.length) {
        if (track.loop) {
          this._stepIndex = track.loopStart || 0;
        } else {
          this._isPlayingMusic = false;
          this._clearSequencerTimer();
          break;
        }
      }

      this._scheduleStep(track, this._stepIndex, this._nextStepTime, stepDur);
      this._nextStepTime += stepDur;
      this._stepIndex += 1;
    }
  }

  _scheduleStep(track, stepIdx, time, stepDur) {
    for (let c = 0; c < track.channels.length; c++) {
      const ch = track.channels[c];
      const token = ch.steps[stepIdx];
      if (!token || token === '-') continue;

      if (ch.type === 'drums') {
        this._scheduleDrumHit(token, time, ch.gain ?? 0.3);
        continue;
      }

      // Count how many consecutive '-' ties follow this note
      let sustainSteps = 1;
      for (let look = stepIdx + 1; look < track.length; look++) {
        if (ch.steps[look] === '-') {
          sustainSteps += 1;
        } else {
          break;
        }
      }
      const noteDur = sustainSteps * stepDur;

      // Support single note ('E5') or polyphonic chord ('D3+F3+A3')
      if (token.indexOf('+') !== -1) {
        const parts = token.split('+');
        const perVoiceGain = (ch.gain ?? 0.2) / Math.sqrt(parts.length);
        for (let p = 0; p < parts.length; p++) {
          const freq = noteToFreq(parts[p]);
          if (freq > 0) {
            this._scheduleTone(ch, freq, time, noteDur, perVoiceGain);
          }
        }
      } else {
        const freq = noteToFreq(token);
        if (freq > 0) {
          this._scheduleTone(ch, freq, time, noteDur, ch.gain ?? 0.22);
        }
      }
    }
  }

  _scheduleTone(ch, freq, startTime, duration, peakGain) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmGain) return;

    const attack = ch.attack ?? 0.006;
    const decay = ch.decay ?? 0.09;
    const sustainLevel = clamp(ch.sustain ?? 0.65, 0.02, 1.0);
    const release = ch.release ?? 0.08;

    const osc = ctx.createOscillator();
    this._applyOscWave(osc, ch.wave);
    osc.frequency.setValueAtTime(freq, startTime);
    if (ch.detune) {
      osc.detune.setValueAtTime(ch.detune, startTime);
    }

    // Optional vibrato LFO for expressive sustained leads
    let lfo = null;
    if (ch.vibrato && duration > 0.22) {
      lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(ch.vibrato.rate || 5.5, startTime);
      lfoGain.gain.setValueAtTime(0, startTime);
      lfoGain.gain.linearRampToValueAtTime(
        ch.vibrato.depth || 5,
        startTime + Math.min(0.16, duration * 0.45)
      );
      lfo.connect(lfoGain);
      lfoGain.connect(osc.detune);
      lfo.start(startTime);
    }

    // Optional channel filter
    let outputNode = osc;
    if (ch.filterFreq) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(ch.filterFreq, startTime);
      if (ch.filterQ) filter.Q.setValueAtTime(ch.filterQ, startTime);
      osc.connect(filter);
      outputNode = filter;
    }

    const env = ctx.createGain();
    const safePeak = Math.max(0.0005, peakGain);
    const susGain = Math.max(0.0005, safePeak * sustainLevel);
    const noteEnd = startTime + Math.max(0.03, duration * 0.94);
    const stopTime = noteEnd + release;

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(safePeak, startTime + attack);
    const decayEnd = Math.min(noteEnd, startTime + attack + decay);
    env.gain.linearRampToValueAtTime(susGain, decayEnd);
    env.gain.setValueAtTime(susGain, noteEnd);
    env.gain.exponentialRampToValueAtTime(0.0001, stopTime);

    outputNode.connect(env);
    env.connect(this.bgmGain);

    // Subtle cathedral echo send
    if (ch.echo && this.echoInput) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(ch.echo, startTime);
      env.connect(send);
      send.connect(this.echoInput);
    }

    const voiceRecord = {
      gainNode: env,
      stopFn: (t) => {
        try {
          osc.stop(t);
        } catch {}
        if (lfo) {
          try {
            lfo.stop(t);
          } catch {}
        }
      },
    };
    this._activeMusicVoices.add(voiceRecord);

    osc.onended = () => {
      this._activeMusicVoices.delete(voiceRecord);
    };

    osc.start(startTime);
    osc.stop(stopTime + 0.02);
    if (lfo) lfo.stop(stopTime + 0.02);
  }

  _scheduleDrumHit(token, time, vol) {
    const parts = token.indexOf('+') !== -1 ? token.split('+') : [token];
    for (let i = 0; i < parts.length; i++) {
      this._triggerSingleDrum(parts[i], time, vol);
    }
  }

  _triggerSingleDrum(code, time, vol) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmGain) return;

    switch (code) {
      case 'K': {
        // Punchy 16-bit kick drum
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(155, time);
        osc.frequency.exponentialRampToValueAtTime(42, time + 0.095);
        env.gain.setValueAtTime(vol * 1.15, time);
        env.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
        osc.connect(env);
        env.connect(this.bgmGain);
        osc.start(time);
        osc.stop(time + 0.14);
        break;
      }
      case 'S': {
        // Crisp retro snare (noise snap + mid-body tone)
        if (this._whiteNoiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = this._whiteNoiseBuffer;
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(1200, time);
          const env = ctx.createGain();
          env.gain.setValueAtTime(vol * 0.72, time);
          env.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
          src.connect(hp);
          hp.connect(env);
          env.connect(this.bgmGain);
          src.start(time, Math.random() * 0.5, 0.14);
        }
        const body = ctx.createOscillator();
        const bEnv = ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(220, time);
        body.frequency.exponentialRampToValueAtTime(115, time + 0.055);
        bEnv.gain.setValueAtTime(vol * 0.55, time);
        bEnv.gain.exponentialRampToValueAtTime(0.001, time + 0.075);
        body.connect(bEnv);
        bEnv.connect(this.bgmGain);
        body.start(time);
        body.stop(time + 0.085);
        break;
      }
      case 'H': {
        // Tight closed hi-hat (metallic LFSR noise)
        const buf = this._metallicNoiseBuffer || this._whiteNoiseBuffer;
        if (!buf) break;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(6200, time);
        const env = ctx.createGain();
        env.gain.setValueAtTime(vol * 0.28, time);
        env.gain.exponentialRampToValueAtTime(0.001, time + 0.038);
        src.connect(hp);
        hp.connect(env);
        env.connect(this.bgmGain);
        src.start(time, Math.random() * 0.4, 0.05);
        break;
      }
      case 'O': {
        // Open hi-hat
        const buf = this._metallicNoiseBuffer || this._whiteNoiseBuffer;
        if (!buf) break;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(5200, time);
        const env = ctx.createGain();
        env.gain.setValueAtTime(vol * 0.34, time);
        env.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
        src.connect(hp);
        hp.connect(env);
        env.connect(this.bgmGain);
        src.start(time, Math.random() * 0.4, 0.2);
        break;
      }
      case 'C': {
        // Crash cymbal
        const buf = this._metallicNoiseBuffer || this._whiteNoiseBuffer;
        if (!buf) break;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(4800, time);
        bp.Q.value = 0.7;
        const env = ctx.createGain();
        env.gain.setValueAtTime(vol * 0.46, time);
        env.gain.exponentialRampToValueAtTime(0.001, time + 0.48);
        src.connect(bp);
        bp.connect(env);
        env.connect(this.bgmGain);
        src.start(time, 0, 0.5);
        break;
      }
      case 'T':
      case 'M':
      case 'L': {
        // High / Mid / Low retro toms
        const startHz = code === 'T' ? 280 : code === 'M' ? 200 : 135;
        const endHz = code === 'T' ? 140 : code === 'M' ? 95 : 62;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(startHz, time);
        osc.frequency.exponentialRampToValueAtTime(endHz, time + 0.11);
        env.gain.setValueAtTime(vol * 0.78, time);
        env.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
        osc.connect(env);
        env.connect(this.bgmGain);
        osc.start(time);
        osc.stop(time + 0.14);
        break;
      }
      default:
        break;
    }
  }

  // --------------------------------------------------------------------------
  // Retro SFX Synthesizer Helpers
  // --------------------------------------------------------------------------
  _sfxTone({
    wave = 'pulse25',
    freqStart = 440,
    freqEnd = null,
    startOffset = 0,
    duration = 0.12,
    gain = 0.3,
    attack = 0.003,
    filterType = null,
    filterFreqStart = null,
    filterFreqEnd = null,
    filterQ = 1,
    detune = 0,
  }) {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain) return;

    const t0 = ctx.currentTime + startOffset;
    const t1 = t0 + Math.max(0.015, duration);

    const osc = ctx.createOscillator();
    this._applyOscWave(osc, wave);
    osc.frequency.setValueAtTime(Math.max(20, freqStart), t0);
    if (freqEnd !== null && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t1);
    }
    if (detune) osc.detune.setValueAtTime(detune, t0);

    let chain = osc;
    if (filterType && filterFreqStart) {
      const f = ctx.createBiquadFilter();
      f.type = filterType;
      f.frequency.setValueAtTime(filterFreqStart, t0);
      if (filterFreqEnd) {
        f.frequency.exponentialRampToValueAtTime(Math.max(40, filterFreqEnd), t1);
      }
      f.Q.value = filterQ;
      chain.connect(f);
      chain = f;
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(Math.max(0.001, gain), t0 + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t1);

    chain.connect(env);
    env.connect(this.sfxGain);

    osc.start(t0);
    osc.stop(t1 + 0.015);
  }

  _sfxNoise({
    metallic = false,
    startOffset = 0,
    duration = 0.12,
    gain = 0.3,
    attack = 0.003,
    filterType = 'bandpass',
    filterFreqStart = 1800,
    filterFreqEnd = null,
    filterQ = 1.2,
  }) {
    const ctx = this.ctx;
    const buf = metallic
      ? (this._metallicNoiseBuffer || this._whiteNoiseBuffer)
      : this._whiteNoiseBuffer;
    if (!ctx || !this.sfxGain || !buf) return;

    const t0 = ctx.currentTime + startOffset;
    const t1 = t0 + Math.max(0.015, duration);

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.setValueAtTime(filterFreqStart, t0);
    if (filterFreqEnd) {
      f.frequency.exponentialRampToValueAtTime(Math.max(60, filterFreqEnd), t1);
    }
    f.Q.value = filterQ;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(Math.max(0.001, gain), t0 + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t1);

    src.connect(f);
    f.connect(env);
    env.connect(this.sfxGain);

    src.start(t0, Math.random() * 0.8, duration + 0.04);
  }

  // --------------------------------------------------------------------------
  // Public SFX Dispatcher (All 34 SFX Keys from src/constants.js)
  // --------------------------------------------------------------------------
  playSfx(name) {
    if (!name || this._muted) return;
    const ctx = this._ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    // Rate limit identical SFX within 28ms to prevent stacking artifacts
    const nowMs = performance.now ? performance.now() : Date.now();
    const last = this._sfxLastPlayed.get(name) || 0;
    if (nowMs - last < 28) return;
    this._sfxLastPlayed.set(name, nowMs);

    try {
      switch (name) {
        // ---- Katana 3-hit combo ----
        case SFX.SLASH_1:
          this._sfxNoise({
            duration: 0.11,
            gain: 0.34,
            filterType: 'bandpass',
            filterFreqStart: 3600,
            filterFreqEnd: 780,
            filterQ: 1.4,
          });
          this._sfxTone({
            wave: 'triangle',
            freqStart: 620,
            freqEnd: 170,
            duration: 0.085,
            gain: 0.18,
          });
          break;

        case SFX.SLASH_2:
          this._sfxNoise({
            duration: 0.09,
            gain: 0.34,
            filterType: 'bandpass',
            filterFreqStart: 4200,
            filterFreqEnd: 950,
            filterQ: 1.6,
          });
          this._sfxNoise({
            startOffset: 0.045,
            duration: 0.09,
            gain: 0.28,
            filterType: 'highpass',
            filterFreqStart: 2800,
            filterFreqEnd: 1100,
          });
          this._sfxTone({
            wave: 'pulse25',
            freqStart: 780,
            freqEnd: 240,
            duration: 0.095,
            gain: 0.16,
          });
          break;

        case SFX.SLASH_3:
          // Heavy katana cleave + crackling blue Chaos flame
          this._sfxNoise({
            duration: 0.20,
            gain: 0.44,
            filterType: 'bandpass',
            filterFreqStart: 4600,
            filterFreqEnd: 420,
            filterQ: 1.1,
          });
          this._sfxTone({
            wave: 'sawtooth',
            freqStart: 480,
            freqEnd: 95,
            duration: 0.18,
            gain: 0.26,
            filterType: 'lowpass',
            filterFreqStart: 2400,
            filterFreqEnd: 380,
          });
          // Chaos electric crackle sparks
          this._sfxTone({
            wave: 'pulse12',
            freqStart: 1320,
            freqEnd: 660,
            startOffset: 0.02,
            duration: 0.07,
            gain: 0.16,
          });
          this._sfxTone({
            wave: 'pulse12',
            freqStart: 1760,
            freqEnd: 880,
            startOffset: 0.07,
            duration: 0.09,
            gain: 0.15,
          });
          break;

        // ---- Combat Impacts ----
        case SFX.HIT:
          this._sfxTone({
            wave: 'triangle',
            freqStart: 210,
            freqEnd: 52,
            duration: 0.11,
            gain: 0.42,
          });
          this._sfxNoise({
            duration: 0.085,
            gain: 0.36,
            filterType: 'bandpass',
            filterFreqStart: 1600,
            filterFreqEnd: 350,
            filterQ: 0.9,
          });
          break;

        case SFX.HIT_HEAVY:
          this._sfxTone({
            wave: 'sawtooth',
            freqStart: 185,
            freqEnd: 38,
            duration: 0.17,
            gain: 0.44,
            filterType: 'lowpass',
            filterFreqStart: 1200,
            filterFreqEnd: 180,
          });
          this._sfxNoise({
            duration: 0.15,
            gain: 0.46,
            filterType: 'lowpass',
            filterFreqStart: 2200,
            filterFreqEnd: 260,
          });
          this._sfxTone({
            wave: 'pulse25',
            freqStart: 320,
            freqEnd: 90,
            duration: 0.11,
            gain: 0.22,
          });
          break;

        case SFX.CRIT:
          this._sfxTone({
            wave: 'triangle',
            freqStart: 240,
            freqEnd: 46,
            duration: 0.16,
            gain: 0.44,
          });
          this._sfxNoise({
            duration: 0.12,
            gain: 0.4,
            filterType: 'bandpass',
            filterFreqStart: 2400,
            filterFreqEnd: 500,
          });
          this._sfxTone({
            wave: 'bell',
            freqStart: 1568,
            freqEnd: 2093,
            startOffset: 0.01,
            duration: 0.22,
            gain: 0.26,
          });
          this._sfxTone({
            wave: 'pulse12',
            freqStart: 2637,
            freqEnd: 2637,
            startOffset: 0.04,
            duration: 0.18,
            gain: 0.18,
          });
          break;

        // ---- Movement & Acrobatics ----
        case SFX.JUMP:
          this._sfxTone({
            wave: 'pulse25',
            freqStart: 210,
            freqEnd: 540,
            duration: 0.11,
            gain: 0.22,
          });
          break;

        case SFX.WING_FLAP:
          // Airy feathered whoosh + radiant angel shimmer
          this._sfxNoise({
            duration: 0.22,
            attack: 0.03,
            gain: 0.38,
            filterType: 'bandpass',
            filterFreqStart: 620,
            filterFreqEnd: 2600,
            filterQ: 1.5,
          });
          this._sfxNoise({
            startOffset: 0.07,
            duration: 0.16,
            attack: 0.02,
            gain: 0.22,
            filterType: 'highpass',
            filterFreqStart: 1800,
            filterFreqEnd: 900,
          });
          this._sfxTone({
            wave: 'bell',
            freqStart: 880,
            freqEnd: 1320,
            startOffset: 0.01,
            duration: 0.22,
            gain: 0.16,
          });
          this._sfxTone({
            wave: 'sine',
            freqStart: 1320,
            freqEnd: 1760,
            startOffset: 0.04,
            duration: 0.18,
            gain: 0.12,
          });
          break;

        case SFX.LAND:
          this._sfxTone({
            wave: 'triangle',
            freqStart: 115,
            freqEnd: 48,
            duration: 0.065,
            gain: 0.24,
          });
          this._sfxNoise({
            duration: 0.055,
            gain: 0.18,
            filterType: 'lowpass',
            filterFreqStart: 650,
            filterFreqEnd: 180,
          });
          break;

        case SFX.SLIDE:
          this._sfxNoise({
            duration: 0.19,
            gain: 0.30,
            filterType: 'bandpass',
            filterFreqStart: 2200,
            filterFreqEnd: 520,
            filterQ: 1.8,
          });
          this._sfxTone({
            wave: 'triangle',
            freqStart: 220,
            freqEnd: 85,
            duration: 0.15,
            gain: 0.16,
          });
          break;

        case SFX.BACKDASH:
          // Ethereal phase zip
          this._sfxTone({
            wave: 'pulse12',
            freqStart: 920,
            freqEnd: 280,
            duration: 0.075,
            gain: 0.18,
          });
          this._sfxTone({
            wave: 'pulse25',
            freqStart: 360,
            freqEnd: 1180,
            startOffset: 0.045,
            duration: 0.095,
            gain: 0.18,
          });
          this._sfxNoise({
            duration: 0.12,
            gain: 0.22,
            filterType: 'highpass',
            filterFreqStart: 2600,
            filterFreqEnd: 4800,
          });
          break;

        // ---- Signature Zerda Powers ----
        case SFX.WATER_FORM: {
          // Bubbling hydro-vortex surge & splash!
          this._sfxNoise({
            duration: 0.32,
            attack: 0.02,
            gain: 0.34,
            filterType: 'bandpass',
            filterFreqStart: 650,
            filterFreqEnd: 3200,
            filterQ: 2.6,
          });
          const bubbles = [340, 510, 440, 680, 590, 920, 1180];
          for (let i = 0; i < bubbles.length; i++) {
            this._sfxTone({
              wave: 'sine',
              freqStart: bubbles[i] * 0.72,
              freqEnd: bubbles[i] * 1.45,
              startOffset: i * 0.036,
              duration: 0.065,
              gain: 0.19,
            });
          }
          break;
        }

        case SFX.CHAOS_BURST: {
          // Dramatic charge + thunderous slash release + Chaos crackle
          this._sfxTone({
            wave: 'sawtooth',
            freqStart: 140,
            freqEnd: 620,
            duration: 0.16,
            gain: 0.28,
            filterType: 'bandpass',
            filterFreqStart: 400,
            filterFreqEnd: 3200,
            filterQ: 2.0,
          });
          this._sfxNoise({
            startOffset: 0.10,
            duration: 0.42,
            gain: 0.52,
            filterType: 'lowpass',
            filterFreqStart: 3600,
            filterFreqEnd: 240,
          });
          this._sfxTone({
            wave: 'sawtooth',
            freqStart: 220,
            freqEnd: 44,
            startOffset: 0.10,
            duration: 0.38,
            gain: 0.38,
            detune: -12,
          });
          this._sfxTone({
            wave: 'sawtooth',
            freqStart: 220,
            freqEnd: 44,
            startOffset: 0.10,
            duration: 0.38,
            gain: 0.32,
            detune: 14,
          });
          const chaosNotes = [587.3, 880, 1174.6, 1568, 2349.3];
          for (let i = 0; i < chaosNotes.length; i++) {
            this._sfxTone({
              wave: 'pulse12',
              freqStart: chaosNotes[i],
              freqEnd: chaosNotes[i] * 0.96,
              startOffset: 0.11 + i * 0.035,
              duration: 0.14,
              gain: 0.18,
            });
          }
          break;
        }

        // ---- Defense & Counter ----
        case SFX.GUARD:
          this._sfxTone({
            wave: 'pulse50',
            freqStart: 420,
            freqEnd: 240,
            duration: 0.08,
            gain: 0.26,
          });
          this._sfxNoise({
            metallic: true,
            duration: 0.07,
            gain: 0.26,
            filterType: 'bandpass',
            filterFreqStart: 2400,
            filterFreqEnd: 1100,
            filterQ: 3.0,
          });
          break;

        case SFX.PARRY:
          // Bright resonant steel katana clang!
          this._sfxTone({
            wave: 'pulse12',
            freqStart: 1480,
            freqEnd: 1420,
            duration: 0.28,
            gain: 0.28,
          });
          this._sfxTone({
            wave: 'bell',
            freqStart: 2217,
            freqEnd: 2190,
            duration: 0.34,
            gain: 0.32,
          });
          this._sfxTone({
            wave: 'triangle',
            freqStart: 3520,
            freqEnd: 3320,
            duration: 0.24,
            gain: 0.22,
          });
          this._sfxNoise({
            metallic: true,
            duration: 0.09,
            gain: 0.32,
            filterType: 'highpass',
            filterFreqStart: 3800,
          });
          break;

        // ---- Subweapons ----
        case SFX.SUBWEAPON:
          this._sfxTone({
            wave: 'pulse25',
            freqStart: 587,
            freqEnd: 1175,
            duration: 0.09,
            gain: 0.24,
          });
          this._sfxTone({
            wave: 'bell',
            freqStart: 1175,
            freqEnd: 1568,
            startOffset: 0.04,
            duration: 0.12,
            gain: 0.20,
          });
          break;

        case SFX.AQUA_SHATTER: {
          // Glass bottle shatter + roaring aqua flame burst
          const shards = [2400, 3150, 2790, 3820, 4400];
          for (let i = 0; i < shards.length; i++) {
            this._sfxTone({
              wave: 'bell',
              freqStart: shards[i],
              freqEnd: shards[i] * 0.85,
              startOffset: i * 0.018,
              duration: 0.08,
              gain: 0.16,
            });
          }
          this._sfxNoise({
            startOffset: 0.03,
            duration: 0.32,
            gain: 0.36,
            filterType: 'bandpass',
            filterFreqStart: 1400,
            filterFreqEnd: 420,
            filterQ: 1.0,
          });
          break;
        }

        // ---- World Breakables ----
        case SFX.CANDLE_BREAK:
          this._sfxNoise({
            duration: 0.09,
            gain: 0.24,
            filterType: 'highpass',
            filterFreqStart: 1800,
            filterFreqEnd: 900,
          });
          this._sfxTone({
            wave: 'pulse25',
            freqStart: 740,
            freqEnd: 320,
            duration: 0.07,
            gain: 0.18,
          });
          break;

        case SFX.WALL_BREAK:
          // Crumbling masonry!
          for (let i = 0; i < 4; i++) {
            this._sfxNoise({
              startOffset: i * 0.055,
              duration: 0.18,
              gain: 0.40 - i * 0.06,
              filterType: 'lowpass',
              filterFreqStart: 1200 - i * 160,
              filterFreqEnd: 160,
            });
            this._sfxTone({
              wave: 'triangle',
              freqStart: 145 - i * 18,
              freqEnd: 40,
              startOffset: i * 0.06,
              duration: 0.12,
              gain: 0.26,
            });
          }
          break;

        // ---- Pickups & Progression ----
        case SFX.HEART_PICKUP:
          this._sfxTone({
            wave: 'pulse25',
            freqStart: 1318.5, // E6
            duration: 0.075,
            gain: 0.24,
          });
          this._sfxTone({
            wave: 'pulse25',
            freqStart: 1975.5, // B6
            startOffset: 0.06,
            duration: 0.14,
            gain: 0.24,
          });
          break;

        case SFX.COIN_PICKUP:
          this._sfxTone({
            wave: 'bell',
            freqStart: 987.8, // B5
            duration: 0.065,
            gain: 0.22,
          });
          this._sfxTone({
            wave: 'bell',
            freqStart: 1318.5, // E6
            startOffset: 0.05,
            duration: 0.08,
            gain: 0.24,
          });
          this._sfxTone({
            wave: 'bell',
            freqStart: 1661.2, // G#6
            startOffset: 0.10,
            duration: 0.14,
            gain: 0.22,
          });
          break;

        case SFX.RAMEN_HEAL: {
          // Playful slurp blip + happy retro major heal fanfare!
          this._sfxTone({
            wave: 'sine',
            freqStart: 320,
            freqEnd: 780,
            duration: 0.09,
            gain: 0.24,
          });
          const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5]; // C5 E5 G5 C6 E6
          for (let i = 0; i < fanfare.length; i++) {
            this._sfxTone({
              wave: i === fanfare.length - 1 ? 'bell' : 'pulse25',
              freqStart: fanfare[i],
              startOffset: 0.07 + i * 0.065,
              duration: i === fanfare.length - 1 ? 0.34 : 0.11,
              gain: 0.25,
            });
          }
          break;
        }

        case SFX.LEVEL_UP: {
          // Classic ascending gothic arpeggio!
          const arp = [587.3, 740.0, 880.0, 1174.7, 1480.0, 1760.0, 2349.3];
          for (let i = 0; i < arp.length; i++) {
            this._sfxTone({
              wave: i >= 4 ? 'bell' : 'pulse25',
              freqStart: arp[i],
              startOffset: i * 0.06,
              duration: i === arp.length - 1 ? 0.45 : 0.14,
              gain: 0.24,
            });
          }
          this._sfxTone({
            wave: 'organ',
            freqStart: 293.7,
            startOffset: 0.12,
            duration: 0.55,
            gain: 0.20,
          });
          break;
        }

        // ---- Player Status & Personality ----
        case SFX.HURT:
          this._sfxTone({
            wave: 'sawtooth',
            freqStart: 310,
            freqEnd: 88,
            duration: 0.18,
            gain: 0.34,
            filterType: 'lowpass',
            filterFreqStart: 1600,
            filterFreqEnd: 280,
          });
          this._sfxNoise({
            duration: 0.13,
            gain: 0.30,
            filterType: 'bandpass',
            filterFreqStart: 950,
            filterFreqEnd: 300,
          });
          break;

        case SFX.DEATH: {
          const notes = [440, 415.3, 392, 349.2, 293.7, 220];
          for (let i = 0; i < notes.length; i++) {
            this._sfxTone({
              wave: 'sawtooth',
              freqStart: notes[i],
              freqEnd: notes[i] * 0.94,
              startOffset: i * 0.11,
              duration: i === notes.length - 1 ? 0.48 : 0.14,
              gain: 0.26,
              filterType: 'lowpass',
              filterFreqStart: 1800 - i * 200,
            });
          }
          break;
        }

        case SFX.TAUNT:
          // Upbeat heroic thumbs-up ding!
          this._sfxTone({
            wave: 'pulse25',
            freqStart: 880, // A5
            duration: 0.08,
            gain: 0.22,
          });
          this._sfxTone({
            wave: 'bell',
            freqStart: 1318.5, // E6
            startOffset: 0.055,
            duration: 0.11,
            gain: 0.24,
          });
          this._sfxTone({
            wave: 'bell',
            freqStart: 1760, // A6
            startOffset: 0.11,
            duration: 0.26,
            gain: 0.28,
          });
          break;

        // ---- Checkpoints, Bosses & Stage Flow ----
        case SFX.CHECKPOINT:
          // Cathedral bell toll + warm shimmer
          this._sfxTone({
            wave: 'bell',
            freqStart: 587.3,
            duration: 0.55,
            gain: 0.30,
          });
          this._sfxTone({
            wave: 'bell',
            freqStart: 880,
            startOffset: 0.07,
            duration: 0.50,
            gain: 0.26,
          });
          this._sfxTone({
            wave: 'organ',
            freqStart: 293.7,
            duration: 0.50,
            gain: 0.20,
          });
          break;

        case SFX.BOSS_ROAR:
          this._sfxTone({
            wave: 'sawtooth',
            freqStart: 130,
            freqEnd: 52,
            duration: 0.62,
            gain: 0.36,
            detune: -25,
            filterType: 'lowpass',
            filterFreqStart: 1100,
            filterFreqEnd: 220,
          });
          this._sfxTone({
            wave: 'sawtooth',
            freqStart: 142,
            freqEnd: 58,
            duration: 0.58,
            gain: 0.32,
            detune: 28,
            filterType: 'bandpass',
            filterFreqStart: 700,
            filterFreqEnd: 240,
            filterQ: 2.2,
          });
          this._sfxNoise({
            duration: 0.55,
            attack: 0.05,
            gain: 0.36,
            filterType: 'bandpass',
            filterFreqStart: 820,
            filterFreqEnd: 210,
            filterQ: 1.5,
          });
          break;

        case SFX.BOSS_HIT:
          this._sfxTone({
            wave: 'sawtooth',
            freqStart: 170,
            freqEnd: 42,
            duration: 0.14,
            gain: 0.42,
          });
          this._sfxTone({
            wave: 'pulse12',
            freqStart: 620,
            freqEnd: 210,
            duration: 0.08,
            gain: 0.22,
          });
          this._sfxNoise({
            duration: 0.11,
            gain: 0.38,
            filterType: 'bandpass',
            filterFreqStart: 1400,
            filterFreqEnd: 320,
          });
          break;

        case SFX.BOSS_EXPLODE:
          // Staggered multi-blast disintegration chain
          for (let i = 0; i < 6; i++) {
            const offset = i * 0.13;
            this._sfxNoise({
              startOffset: offset,
              duration: 0.28 + (i === 5 ? 0.35 : 0),
              gain: i === 5 ? 0.54 : 0.38,
              filterType: 'lowpass',
              filterFreqStart: 2200 - i * 180,
              filterFreqEnd: 120,
            });
            this._sfxTone({
              wave: 'sawtooth',
              freqStart: 190 - i * 16,
              freqEnd: 34,
              startOffset: offset,
              duration: 0.24,
              gain: 0.30,
            });
          }
          break;

        case SFX.STAGE_CLEAR: {
          const chime = [587.3, 740.0, 880.0, 1174.7];
          for (let i = 0; i < chime.length; i++) {
            this._sfxTone({
              wave: 'bell',
              freqStart: chime[i],
              startOffset: i * 0.075,
              duration: 0.35,
              gain: 0.24,
            });
          }
          break;
        }

        // ---- Menu UI ----
        case SFX.MENU_MOVE:
          this._sfxTone({
            wave: 'pulse25',
            freqStart: 660,
            freqEnd: 740,
            duration: 0.042,
            gain: 0.16,
          });
          break;

        case SFX.MENU_SELECT:
          this._sfxTone({
            wave: 'pulse25',
            freqStart: 784,
            duration: 0.06,
            gain: 0.22,
          });
          this._sfxTone({
            wave: 'bell',
            freqStart: 1174.7,
            startOffset: 0.045,
            duration: 0.15,
            gain: 0.24,
          });
          break;

        case SFX.MENU_BACK:
          this._sfxTone({
            wave: 'pulse25',
            freqStart: 523.25,
            freqEnd: 330,
            duration: 0.085,
            gain: 0.18,
          });
          break;

        default:
          // Graceful fallback blip if an unknown SFX key is ever requested
          this._sfxTone({
            wave: 'pulse25',
            freqStart: 440,
            freqEnd: 280,
            duration: 0.06,
            gain: 0.14,
          });
          break;
      }
    } catch {
      // Never throw from audio playback
    }
  }
}

export { SFX, MUSIC_TRACKS };
