/**
 * Procedural Web Audio API sound engine for the Spider-Verse portfolio.
 * Synthesizes:
 * - Continuous rooftop wind & 35mm cinematic film atmosphere (auto-starts on user unlock, fades on mute/tab hide)
 * - Dynamic scroll-velocity wind gusts & low-frequency ambient sub-pulses
 * - Sweeping cinematic wind whoosh & trailer boom impacts on ink-splash scene cuts
 * - Sharp "web-swing" CTA interaction SFX & subtle 35mm film-gate chapter ticks
 * Zero external audio assets or network dependencies.
 */
export interface AudioSettingsSnapshot {
  enabled: boolean;
  running: boolean;
  masterVolume: number;
  windVolume: number;
  webStrandVolume: number;
}

export const DEFAULT_MASTER_VOLUME = 0.8;
export const DEFAULT_WIND_VOLUME = 0.75;
export const DEFAULT_WEB_STRAND_VOLUME = 0.8;

class CinemaAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private projectorBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;

  // Continuous ambient wind + 35mm cinema film-reel projector nodes
  private ambientRunning = false;
  private ambientGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private filmGain: GainNode | null = null;
  private projectorSrc: AudioBufferSourceNode | null = null;
  private projectorGain: GainNode | null = null;
  private visibilityListenerAttached = false;

  private enabled = true;
  private masterVolume = DEFAULT_MASTER_VOLUME;
  private windVolume = DEFAULT_WIND_VOLUME;
  private webStrandVolume = DEFAULT_WEB_STRAND_VOLUME;
  private lastSpeedNorm = 0;

  private listeners = new Set<() => void>();
  private snapshot: AudioSettingsSnapshot = {
    enabled: true,
    running: false,
    masterVolume: DEFAULT_MASTER_VOLUME,
    windVolume: DEFAULT_WIND_VOLUME,
    webStrandVolume: DEFAULT_WEB_STRAND_VOLUME,
  };

  private lastScrollPulseAt = 0;
  private lastWebSwingAt = 0;
  private lastWindWhooshAt = 0;
  private lastCinemaImpactAt = 0;
  private lastFilmTickAt = 0;
  private lastWebStrandAt = 0;
  private lastGlitchAt = 0;

  private computeMasterGain(): number {
    if (!this.enabled || this.masterVolume <= 0.001) return 0.0001;
    return this.masterVolume * 0.72;
  }

  private computeWindGain(speedNorm: number): number {
    if (this.windVolume <= 0.001) return 0.0001;
    return (0.14 + speedNorm * 0.32) * this.windVolume;
  }

  private notify(): void {
    const running = this.isRunning();
    if (
      this.snapshot.enabled === this.enabled &&
      this.snapshot.running === running &&
      this.snapshot.masterVolume === this.masterVolume &&
      this.snapshot.windVolume === this.windVolume &&
      this.snapshot.webStrandVolume === this.webStrandVolume
    ) {
      return;
    }

    this.snapshot = {
      enabled: this.enabled,
      running,
      masterVolume: this.masterVolume,
      windVolume: this.windVolume,
      webStrandVolume: this.webStrandVolume,
    };

    for (const listener of this.listeners) {
      listener();
    }
  }

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): AudioSettingsSnapshot => {
    return this.snapshot;
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.computeMasterGain();
      this.masterGain.connect(this.ctx.destination);

      // Short reusable white noise buffer for crisp web-swing & film tick transients
      const shortLen = Math.floor(this.ctx.sampleRate * 0.4);
      const shortBuf = this.ctx.createBuffer(1, shortLen, this.ctx.sampleRate);
      const shortData = shortBuf.getChannelData(0);
      for (let i = 0; i < shortLen; i++) {
        shortData[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = shortBuf;

      // Seamless 4-second pink-noise buffer (Paul Kellet's filter) for realistic rooftop wind & 35mm film grain
      const pinkLen = Math.floor(this.ctx.sampleRate * 4.0);
      const pinkBuf = this.ctx.createBuffer(1, pinkLen, this.ctx.sampleRate);
      const pinkData = pinkBuf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < pinkLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        pinkData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
      // Crossfade last 2048 samples into start so loop seam is completely inaudible
      const fadeSamples = Math.min(2048, Math.floor(pinkLen * 0.05));
      for (let i = 0; i < fadeSamples; i++) {
        const mix = i / fadeSamples;
        const tailIdx = pinkLen - fadeSamples + i;
        pinkData[tailIdx] = pinkData[tailIdx] * (1 - mix) + pinkData[i] * mix;
      }
      this.pinkNoiseBuffer = pinkBuf;

      // Procedural 1-second 24fps mechanical 35mm film-reel projector buffer
      const sr = this.ctx.sampleRate;
      const projBuf = this.ctx.createBuffer(1, sr, sr);
      const projData = projBuf.getChannelData(0);
      const frameSamples = sr / 24;
      for (let i = 0; i < sr; i++) {
        const phaseInFrame = (i % frameSamples) / frameSamples;
        // Crisp damped shutter gate tick at the start of each 24fps frame
        const gateEnv =
          phaseInFrame < 0.09 ? Math.exp(-phaseInFrame * 58) * (Math.random() * 0.7 + 0.3) : 0;
        // Subtle sprocket engagement click mid-frame
        const sprocketEnv =
          phaseInFrame > 0.48 && phaseInFrame < 0.54
            ? Math.exp(-(phaseInFrame - 0.48) * 75) * 0.35
            : 0;
        // Warm analog projector motor whir harmonics (48 Hz + 96 Hz + 144 Hz)
        const tSec = i / sr;
        const motorWhir =
          Math.sin(tSec * Math.PI * 2 * 48) * 0.14 +
          Math.sin(tSec * Math.PI * 2 * 96) * 0.08 +
          Math.sin(tSec * Math.PI * 2 * 144) * 0.04;
        projData[i] = (gateEnv * 0.65 + sprocketEnv * 0.4) * (Math.random() * 2 - 1) + motorWhir;
      }
      this.projectorBuffer = projBuf;

      if (!this.visibilityListenerAttached) {
        this.visibilityListenerAttached = true;
        document.addEventListener('visibilitychange', () => {
          this.syncAmbientGain();
        });
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          this.startAmbientBed();
          this.notify();
        })
        .catch(() => {
          // Browser may still require explicit user gesture
        });
    } else if (this.ctx.state === 'running') {
      this.startAmbientBed();
      this.notify();
    }

    return this.ctx;
  }

  /**
   * Starts the subtle continuous rooftop wind + 35mm cinema film bed once AudioContext is running.
   */
  private startAmbientBed(): void {
    if (this.ambientRunning || !this.ctx || !this.masterGain || !this.pinkNoiseBuffer) return;
    if (this.ctx.state !== 'running') return;

    this.ambientRunning = true;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const ambientGain = ctx.createGain();
    ambientGain.gain.setValueAtTime(0.0001, t);
    ambientGain.connect(this.masterGain);
    this.ambientGain = ambientGain;

    // 1. Rooftop City Wind Layer (looping pink noise -> slow LFO-swept resonant bandpass)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.pinkNoiseBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(310, t);
    windFilter.Q.value = 2.4;
    this.windFilter = windFilter;

    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.14;
    const windLfoDepth = ctx.createGain();
    windLfoDepth.gain.value = 135;
    windLfo.connect(windLfoDepth);
    windLfoDepth.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(this.computeWindGain(this.lastSpeedNorm), t);
    this.windGain = windGain;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ambientGain);

    // 2. 35mm Cinematic Film Grain & 24fps Reel Flutter Layer
    const filmSrc = ctx.createBufferSource();
    filmSrc.buffer = this.pinkNoiseBuffer;
    filmSrc.loop = true;

    const filmBand = ctx.createBiquadFilter();
    filmBand.type = 'bandpass';
    filmBand.frequency.setValueAtTime(1950, t);
    filmBand.Q.value = 1.1;

    const filmGain = ctx.createGain();
    filmGain.gain.setValueAtTime(0.014, t);
    this.filmGain = filmGain;

    // Subtle 24fps cinema reel flutter modulation
    const flutterLfo = ctx.createOscillator();
    flutterLfo.type = 'sine';
    flutterLfo.frequency.value = 24;
    const flutterDepth = ctx.createGain();
    flutterDepth.gain.value = 0.0035;
    flutterLfo.connect(flutterDepth);
    flutterDepth.connect(filmGain.gain);

    filmSrc.connect(filmBand);
    filmBand.connect(filmGain);
    filmGain.connect(ambientGain);

    // 2B. Mechanical 35mm Film-Reel Projector Click-Whir Loop (dynamically speeds up & swells on scroll)
    if (this.projectorBuffer) {
      const projectorSrc = ctx.createBufferSource();
      projectorSrc.buffer = this.projectorBuffer;
      projectorSrc.loop = true;
      projectorSrc.playbackRate.setValueAtTime(1.0, t);
      this.projectorSrc = projectorSrc;

      const projectorFilter = ctx.createBiquadFilter();
      projectorFilter.type = 'bandpass';
      projectorFilter.frequency.setValueAtTime(1320, t);
      projectorFilter.Q.value = 1.15;

      const projectorGain = ctx.createGain();
      projectorGain.gain.setValueAtTime(0.045, t);
      this.projectorGain = projectorGain;

      projectorSrc.connect(projectorFilter);
      projectorFilter.connect(projectorGain);
      projectorGain.connect(ambientGain);
      projectorSrc.start(t);
    }

    // 3. Deep Noir Theater Score Room-Tone (46 Hz fundamental + warm fifth 69 Hz)
    const droneLow = ctx.createOscillator();
    droneLow.type = 'sine';
    droneLow.frequency.setValueAtTime(46, t);

    const droneFifth = ctx.createOscillator();
    droneFifth.type = 'triangle';
    droneFifth.frequency.setValueAtTime(69.2, t);

    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(110, t);

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.03, t);

    droneLow.connect(droneFilter);
    droneFifth.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(ambientGain);

    windSrc.start(t);
    windLfo.start(t);
    filmSrc.start(t + 1.3);
    flutterLfo.start(t);
    droneLow.start(t);
    droneFifth.start(t);

    this.syncAmbientGain();
  }

  private syncAmbientGain(): void {
    if (!this.ambientGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    const active = this.enabled && !document.hidden;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setTargetAtTime(active ? 1.0 : 0.0001, now, 0.22);
  }

  private syncMasterGain(): void {
    if (!this.masterGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.computeMasterGain(), now, 0.045);
  }

  public unlock(): boolean {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'running') {
      this.startAmbientBed();
      this.notify();
      return true;
    }
    return false;
  }

  public isRunning(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    this.syncMasterGain();
    if (next) {
      this.ensureContext();
    }
    this.syncAmbientGain();
    this.notify();
  }

  public setMasterVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.masterVolume = clamped;
    if (clamped > 0 && this.enabled) {
      this.ensureContext();
    }
    this.syncMasterGain();
    this.notify();
  }

  public setWindVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.windVolume = clamped;
    if (clamped > 0 && this.enabled) {
      this.ensureContext();
    }
    if (this.windGain && this.ctx && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      this.windGain.gain.cancelScheduledValues(now);
      this.windGain.gain.setTargetAtTime(this.computeWindGain(this.lastSpeedNorm), now, 0.05);
    }
    this.notify();
  }

  public setWebStrandVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.webStrandVolume = clamped;
    if (clamped > 0 && this.enabled) {
      this.ensureContext();
    }
    this.notify();
  }

  public resetVolumes(): void {
    this.masterVolume = DEFAULT_MASTER_VOLUME;
    this.windVolume = DEFAULT_WIND_VOLUME;
    this.webStrandVolume = DEFAULT_WEB_STRAND_VOLUME;
    this.syncMasterGain();
    if (this.windGain && this.ctx && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      this.windGain.gain.cancelScheduledValues(now);
      this.windGain.gain.setTargetAtTime(this.computeWindGain(this.lastSpeedNorm), now, 0.05);
    }
    this.notify();
  }

  /**
   * Dynamically adjusts continuous ambient wind and 35mm film-reel projector volume,
   * filter openness, and reel cadence in real time based on normalized scroll speed (0..1).
   */
  public updateAmbientByScrollSpeed(speedNorm: number): void {
    const s = Math.max(0, Math.min(1, speedNorm));
    this.lastSpeedNorm = s;

    if (!this.enabled || document.hidden) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const timeConstant = s > 0.05 ? 0.08 : 0.34;

    if (this.windFilter && this.windGain) {
      this.windFilter.frequency.setTargetAtTime(290 + s * 650, now, timeConstant);
      this.windGain.gain.setTargetAtTime(this.computeWindGain(s), now, timeConstant);
    }

    if (this.filmGain) {
      this.filmGain.gain.setTargetAtTime(0.014 + s * 0.024, now, timeConstant);
    }

    if (this.projectorGain && this.projectorSrc) {
      this.projectorGain.gain.setTargetAtTime(0.045 + s * 0.105, now, timeConstant);
      this.projectorSrc.playbackRate.setTargetAtTime(1.0 + s * 0.55, now, timeConstant);
    }
  }

  /**
   * Modulates the ambient rooftop wind filter & volume in response to scroll momentum.
   */
  public modulateWind(intensity = 0.5): void {
    this.updateAmbientByScrollSpeed(intensity);
  }

  /**
   * Deep, low-frequency cinematic ambient sub-pulse triggered by scroll momentum.
   */
  public triggerScrollPulse(intensity = 0.6): void {
    if (!this.enabled || document.hidden) return;
    const nowMs = performance.now();
    if (nowMs - this.lastScrollPulseAt < 280) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;

    this.lastScrollPulseAt = nowMs;
    const t = ctx.currentTime;
    const clamped = Math.max(0.25, Math.min(1, intensity));

    // Also swell rooftop wind organically with scroll momentum
    this.modulateWind(clamped);

    // Sub-bass body oscillator (54 Hz -> 34 Hz cinematic drop)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(54 + clamped * 14, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.38);

    const harmonic = ctx.createOscillator();
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(108, t);
    harmonic.frequency.exponentialRampToValueAtTime(62, t + 0.32);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(135 + clamped * 55, t);
    filter.Q.value = 1.6;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.19 * clamped, t + 0.055);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.44);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.22;

    osc.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc.start(t);
    harmonic.start(t);
    osc.stop(t + 0.46);
    harmonic.stop(t + 0.46);

    osc.onended = () => {
      osc.disconnect();
      harmonic.disconnect();
      harmGain.disconnect();
      filter.disconnect();
      env.disconnect();
    };
  }

  /**
   * Sweeping high-altitude wind whoosh + cinematic film transition boom for ink-splash cuts.
   */
  public triggerCinemaTransition(intensity = 0.72): void {
    if (!this.enabled || document.hidden) return;
    const nowMs = performance.now();
    if (nowMs - this.lastWindWhooshAt < 380 && nowMs - this.lastCinemaImpactAt < 380) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.pinkNoiseBuffer || ctx.state !== 'running') return;

    this.lastWindWhooshAt = nowMs;
    this.lastCinemaImpactAt = nowMs;
    const t = ctx.currentTime;
    const clamped = Math.max(0.35, Math.min(1, intensity));

    // Layer 1: Sweeping wind-rush whoosh across stereo air band
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = this.pinkNoiseBuffer;
    const whooshBand = ctx.createBiquadFilter();
    whooshBand.type = 'bandpass';
    whooshBand.Q.value = 1.8;
    whooshBand.frequency.setValueAtTime(190, t);
    whooshBand.frequency.exponentialRampToValueAtTime(980 + clamped * 420, t + 0.16);
    whooshBand.frequency.exponentialRampToValueAtTime(210, t + 0.56);

    const whooshEnv = ctx.createGain();
    whooshEnv.gain.setValueAtTime(0.0001, t);
    whooshEnv.gain.exponentialRampToValueAtTime(0.34 * clamped, t + 0.11);
    whooshEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.58);

    whoosh.connect(whooshBand);
    whooshBand.connect(whooshEnv);
    whooshEnv.connect(this.masterGain);

    // Layer 2: Cinematic film low-end trailer impact boom
    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(84, t);
    boom.frequency.exponentialRampToValueAtTime(30, t + 0.48);

    const brass = ctx.createOscillator();
    brass.type = 'sawtooth';
    brass.frequency.setValueAtTime(62, t);
    brass.frequency.exponentialRampToValueAtTime(42, t + 0.44);

    const brassFilter = ctx.createBiquadFilter();
    brassFilter.type = 'lowpass';
    brassFilter.frequency.setValueAtTime(340, t);
    brassFilter.frequency.exponentialRampToValueAtTime(80, t + 0.45);

    const boomEnv = ctx.createGain();
    boomEnv.gain.setValueAtTime(0.0001, t);
    boomEnv.gain.exponentialRampToValueAtTime(0.24 * clamped, t + 0.032);
    boomEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.54);

    const brassGain = ctx.createGain();
    brassGain.gain.value = 0.16;

    boom.connect(boomEnv);
    brass.connect(brassFilter);
    brassFilter.connect(brassGain);
    brassGain.connect(boomEnv);
    boomEnv.connect(this.masterGain);

    whoosh.start(t, Math.random() * 2.4, 0.62);
    boom.start(t);
    brass.start(t);
    boom.stop(t + 0.56);
    brass.stop(t + 0.52);

    boom.onended = () => {
      whoosh.disconnect();
      whooshBand.disconnect();
      whooshEnv.disconnect();
      boom.disconnect();
      brass.disconnect();
      brassFilter.disconnect();
      brassGain.disconnect();
      boomEnv.disconnect();
    };
  }

  /**
   * Subtle 35mm film-gate / movie timeline click when hovering chapter marker dots.
   */
  public triggerFilmTick(): void {
    if (!this.enabled || document.hidden) return;
    const nowMs = performance.now();
    if (nowMs - this.lastFilmTickAt < 90) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer || ctx.state !== 'running') return;

    this.lastFilmTickAt = nowMs;
    const t = ctx.currentTime;

    const clickSrc = ctx.createBufferSource();
    clickSrc.buffer = this.noiseBuffer;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(2400, t);
    band.Q.value = 5.5;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.085, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);

    clickSrc.connect(band);
    band.connect(env);
    env.connect(this.masterGain);

    clickSrc.start(t, 0, 0.045);

    clickSrc.onended = () => {
      clickSrc.disconnect();
      band.disconnect();
      env.disconnect();
    };
  }

  /**
   * Sharp Spider-Verse "thwip + web-swing" sound effect for primary CTA & web-zip interactions.
   */
  public triggerWebSwing(): void {
    if (!this.enabled || document.hidden) return;
    const nowMs = performance.now();
    if (nowMs - this.lastWebSwingAt < 170) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer || ctx.state !== 'running') return;

    this.lastWebSwingAt = nowMs;
    const t = ctx.currentTime;

    // Layer 1: Crisp silk "thwip" transient via tight bandpass noise sweep
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 4.2;
    band.frequency.setValueAtTime(1250, t);
    band.frequency.exponentialRampToValueAtTime(4200, t + 0.055);
    band.frequency.exponentialRampToValueAtTime(680, t + 0.19);

    const noiseEnv = ctx.createGain();
    noiseEnv.gain.setValueAtTime(0.0001, t);
    noiseEnv.gain.exponentialRampToValueAtTime(0.32, t + 0.014);
    noiseEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);

    noise.connect(band);
    band.connect(noiseEnv);
    noiseEnv.connect(this.masterGain);

    // Layer 2: Taut elastic web zip harmonic
    const zip = ctx.createOscillator();
    zip.type = 'sawtooth';
    zip.frequency.setValueAtTime(520, t);
    zip.frequency.exponentialRampToValueAtTime(1480, t + 0.045);
    zip.frequency.exponentialRampToValueAtTime(220, t + 0.16);

    const zipFilter = ctx.createBiquadFilter();
    zipFilter.type = 'lowpass';
    zipFilter.frequency.setValueAtTime(2400, t);

    const zipEnv = ctx.createGain();
    zipEnv.gain.setValueAtTime(0.0001, t);
    zipEnv.gain.exponentialRampToValueAtTime(0.09, t + 0.012);
    zipEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.165);

    zip.connect(zipFilter);
    zipFilter.connect(zipEnv);
    zipEnv.connect(this.masterGain);

    noise.start(t);
    noise.stop(t + 0.21);
    zip.start(t);
    zip.stop(t + 0.18);

    noise.onended = () => {
      noise.disconnect();
      band.disconnect();
      noiseEnv.disconnect();
      zip.disconnect();
      zipFilter.disconnect();
      zipEnv.disconnect();
    };
  }

  /**
   * Localized elastic "web-strand" tension pluck & silk creak triggered when hovering
   * over skill cards in SkillsWebSection. Pans spatially across the stereo field.
   */
  public triggerWebStrandTension(pan = 0, strandIndex = 0): void {
    if (!this.enabled || document.hidden || this.webStrandVolume <= 0.001) return;
    const nowMs = performance.now();
    if (nowMs - this.lastWebStrandAt < 85) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer || ctx.state !== 'running') return;

    this.lastWebStrandAt = nowMs;
    const t = ctx.currentTime;
    const level = this.webStrandVolume;

    // Distinct dark harmonic tension pitches across the 5 skill web strands
    const baseFrequencies = [184, 220, 262, 198, 246];
    const baseFreq = baseFrequencies[Math.abs(strandIndex) % baseFrequencies.length];

    // Spatial stereo panner localized to the card's horizontal viewport position
    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(Math.max(-0.7, Math.min(0.7, pan)), t);
      panner.connect(this.masterGain);
    }
    const destination: AudioNode = panner ?? this.masterGain;

    // Layer 1: Taut elastic silk string pluck with subtle pitch tension bend
    const stringOsc = ctx.createOscillator();
    stringOsc.type = 'triangle';
    stringOsc.frequency.setValueAtTime(baseFreq * 1.16, t);
    stringOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.96, t + 0.085);
    stringOsc.frequency.exponentialRampToValueAtTime(baseFreq * 1.03, t + 0.24);

    // Subtle upper harmonic shimmer for silk wire resonance
    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(baseFreq * 2.5, t);
    overtone.frequency.exponentialRampToValueAtTime(baseFreq * 2.02, t + 0.18);

    const stringFilter = ctx.createBiquadFilter();
    stringFilter.type = 'bandpass';
    stringFilter.frequency.setValueAtTime(baseFreq * 3.1, t);
    stringFilter.frequency.exponentialRampToValueAtTime(baseFreq * 1.6, t + 0.25);
    stringFilter.Q.value = 3.2;

    const stringEnv = ctx.createGain();
    stringEnv.gain.setValueAtTime(0.0001, t);
    stringEnv.gain.exponentialRampToValueAtTime(Math.max(0.0005, 0.2 * level), t + 0.012);
    stringEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.28;

    stringOsc.connect(stringFilter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(stringFilter);
    stringFilter.connect(stringEnv);
    stringEnv.connect(destination);

    // Layer 2: Crisp silk micro-friction pull transient
    const friction = ctx.createBufferSource();
    friction.buffer = this.noiseBuffer;

    const frictionBand = ctx.createBiquadFilter();
    frictionBand.type = 'bandpass';
    frictionBand.Q.value = 8.0;
    frictionBand.frequency.setValueAtTime(1650 + (strandIndex % 3) * 260, t);
    frictionBand.frequency.exponentialRampToValueAtTime(2850, t + 0.085);

    const frictionEnv = ctx.createGain();
    frictionEnv.gain.setValueAtTime(0.0001, t);
    frictionEnv.gain.exponentialRampToValueAtTime(Math.max(0.0005, 0.095 * level), t + 0.014);
    frictionEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

    friction.connect(frictionBand);
    frictionBand.connect(frictionEnv);
    frictionEnv.connect(destination);

    stringOsc.start(t);
    overtone.start(t);
    friction.start(t, 0, 0.11);

    stringOsc.stop(t + 0.29);
    overtone.stop(t + 0.24);

    stringOsc.onended = () => {
      stringOsc.disconnect();
      overtone.disconnect();
      overtoneGain.disconnect();
      stringFilter.disconnect();
      stringEnv.disconnect();
      friction.disconnect();
      frictionBand.disconnect();
      frictionEnv.disconnect();
      panner?.disconnect();
    };
  }

  /**
   * Spider-Verse dimensional tear & digital stutter glitch SFX for the Multiverse Easter Egg.
   */
  public triggerMultiverseGlitch(): void {
    if (!this.enabled || document.hidden) return;
    const nowMs = performance.now();
    if (nowMs - this.lastGlitchAt < 1800) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer || ctx.state !== 'running') return;

    this.lastGlitchAt = nowMs;
    const t = ctx.currentTime;

    // Layer 1: Stuttered frequency-hopping digital glitch sawtooth (Earth-1610 -> Earth-42 tear)
    const glitchOsc = ctx.createOscillator();
    glitchOsc.type = 'sawtooth';
    const hops = [
      [0.0, 920],
      [0.07, 145],
      [0.14, 1680],
      [0.21, 88],
      [0.31, 1340],
      [0.42, 220],
      [0.54, 1980],
      [0.66, 112],
      [0.82, 640],
      [0.98, 52],
    ];
    for (const [offset, freq] of hops) {
      glitchOsc.frequency.setValueAtTime(freq, t + offset);
    }

    const glitchFilter = ctx.createBiquadFilter();
    glitchFilter.type = 'bandpass';
    glitchFilter.Q.value = 3.8;
    glitchFilter.frequency.setValueAtTime(1400, t);
    glitchFilter.frequency.setValueAtTime(420, t + 0.25);
    glitchFilter.frequency.setValueAtTime(2400, t + 0.52);
    glitchFilter.frequency.exponentialRampToValueAtTime(240, t + 1.15);

    const glitchEnv = ctx.createGain();
    glitchEnv.gain.setValueAtTime(0.0001, t);
    glitchEnv.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
    glitchEnv.gain.setValueAtTime(0.04, t + 0.19);
    glitchEnv.gain.setValueAtTime(0.2, t + 0.28);
    glitchEnv.gain.setValueAtTime(0.03, t + 0.48);
    glitchEnv.gain.setValueAtTime(0.17, t + 0.55);
    glitchEnv.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);

    glitchOsc.connect(glitchFilter);
    glitchFilter.connect(glitchEnv);
    glitchEnv.connect(this.masterGain);

    // Layer 2: Broadband chromatic static tear bursts
    const burst = ctx.createBufferSource();
    burst.buffer = this.noiseBuffer;
    burst.loop = true;

    const burstFilter = ctx.createBiquadFilter();
    burstFilter.type = 'highpass';
    burstFilter.frequency.setValueAtTime(1100, t);

    const burstEnv = ctx.createGain();
    burstEnv.gain.setValueAtTime(0.0001, t);
    burstEnv.gain.exponentialRampToValueAtTime(0.24, t + 0.025);
    burstEnv.gain.setValueAtTime(0.02, t + 0.16);
    burstEnv.gain.setValueAtTime(0.22, t + 0.3);
    burstEnv.gain.setValueAtTime(0.015, t + 0.52);
    burstEnv.gain.setValueAtTime(0.18, t + 0.62);
    burstEnv.gain.exponentialRampToValueAtTime(0.0001, t + 1.18);

    burst.connect(burstFilter);
    burstFilter.connect(burstEnv);
    burstEnv.connect(this.masterGain);

    // Layer 3: Deep dimensional bass drop anchoring the glitch
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, t);
    sub.frequency.exponentialRampToValueAtTime(28, t + 1.1);

    const subEnv = ctx.createGain();
    subEnv.gain.setValueAtTime(0.0001, t);
    subEnv.gain.exponentialRampToValueAtTime(0.28, t + 0.04);
    subEnv.gain.exponentialRampToValueAtTime(0.0001, t + 1.28);

    sub.connect(subEnv);
    subEnv.connect(this.masterGain);

    glitchOsc.start(t);
    burst.start(t);
    sub.start(t);

    glitchOsc.stop(t + 1.28);
    burst.stop(t + 1.22);
    sub.stop(t + 1.32);

    sub.onended = () => {
      glitchOsc.disconnect();
      glitchFilter.disconnect();
      glitchEnv.disconnect();
      burst.disconnect();
      burstFilter.disconnect();
      burstEnv.disconnect();
      sub.disconnect();
      subEnv.disconnect();
    };
  }
}

export const cinemaAudio = new CinemaAudioEngine();
