import {
  clampVolume,
  computeLandingGain,
  getFootstepProfile,
  getReloadCues,
  getShotProfile,
  type FootstepSurface,
  type MovementAudioMode,
  type ReloadStageKind,
} from './audioProfiles';
import type { WeaponId } from './types';

/**
 * Multi-layered zero-dependency procedural Web Audio synthesizer for FPS feedback.
 * Features a compressed master bus, procedural outdoor early-reflection impulse reverb,
 * soft waveshaper saturation, surface-aware footsteps, multi-layer gunshots, and
 * cancellable multi-stage reload foley.
 */
export class FpsAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private shaperCurve: Float32Array<ArrayBuffer> | null = null;
  private muted = false;
  private masterVolume = 0.82;
  private stepCounter = 0;
  private activeReloadNodes: Array<AudioScheduledSourceNode | GainNode> = [];

  isMuted(): boolean {
    return this.muted;
  }

  getVolume(): number {
    return this.masterVolume;
  }

  setVolume(value: number): number {
    this.masterVolume = clampVolume(value);
    this.applyMasterGain();
    return this.masterVolume;
  }

  setMuted(value: boolean): void {
    this.muted = value;
    this.applyMasterGain();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    this.applyMasterGain();
    return this.muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      try {
        const ctx = new AudioCtor();
        this.ctx = ctx;

        // Master dynamics limiter so auto-fire bursts stay crisp without clipping
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-12, ctx.currentTime);
        compressor.knee.setValueAtTime(14, ctx.currentTime);
        compressor.ratio.setValueAtTime(6, ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        compressor.release.setValueAtTime(0.12, ctx.currentTime);

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(this.muted ? 0 : this.masterVolume, ctx.currentTime);

        masterGain.connect(compressor);
        compressor.connect(ctx.destination);

        // Subtle procedural outdoor proving-ground early reflection tail
        const reverbNode = ctx.createConvolver();
        reverbNode.buffer = this.createOutdoorImpulse(ctx, 0.72);
        const reverbGain = ctx.createGain();
        reverbGain.gain.setValueAtTime(0.32, ctx.currentTime);
        reverbNode.connect(reverbGain);
        reverbGain.connect(masterGain);

        this.compressor = compressor;
        this.masterGain = masterGain;
        this.reverbNode = reverbNode;
        this.reverbGain = reverbGain;
        this.noiseBuffer = this.createWhiteNoiseBuffer(ctx, 0.65);
        this.pinkNoiseBuffer = this.createPinkNoiseBuffer(ctx, 0.65);
        this.shaperCurve = this.createSoftClipCurve(256);
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  dispose(): void {
    this.cancelReloadSequence();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.reverbNode = null;
      this.reverbGain = null;
      this.noiseBuffer = null;
      this.pinkNoiseBuffer = null;
      this.shaperCurve = null;
    }
  }

  private applyMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.masterVolume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
  }

  private createWhiteNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.28) * 1.4));
    }
    return buffer;
  }

  private createOutdoorImpulse(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Exponential decay with subtle early reflection taps off concrete walls
        let env = Math.pow(1 - t, 2.8);
        if (i === Math.floor(ctx.sampleRate * 0.065)) env += 0.45;
        if (i === Math.floor(ctx.sampleRate * 0.14)) env += 0.28;
        if (i === Math.floor(ctx.sampleRate * 0.23)) env += 0.16;
        data[i] = (Math.random() * 2 - 1) * env * 0.65;
      }
    }
    return buffer;
  }

  private createSoftClipCurve(samples: number): Float32Array<ArrayBuffer> {
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    const k = 2.6;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      curve[i] = Math.tanh(k * x) / Math.tanh(k);
    }
    return curve;
  }

  private getReadyBus(): { ctx: AudioContext; out: GainNode } | null {
    if (this.muted || !this.ctx || !this.masterGain) return null;
    if (this.ctx.state === 'suspended') return null;
    return { ctx: this.ctx, out: this.masterGain };
  }

  /**
   * Layered procedural gunshot:
   * 1. Supersonic highpass crack
   * 2. Soft-clipped bandpass muzzle blast (pink noise)
   * 3. Low-end chest thump sweep
   * 4. Delayed metallic bolt/slide cycle
   * 5. Delayed brass shell casing ping
   * 6. Outdoor proving-ground reverb reflection send
   */
  playShot(weaponId: WeaponId): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer || !this.pinkNoiseBuffer) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const p = getShotProfile(weaponId);
    const pitchVar = 0.93 + Math.random() * 0.14;

    // 1. Supersonic transient crack
    const crack = ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const crackFilter = ctx.createBiquadFilter();
    crackFilter.type = 'highpass';
    crackFilter.frequency.setValueAtTime(p.crackHighpassHz * pitchVar, now);
    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(p.crackGain, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + p.crackDurationSec);
    crack.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(out);
    crack.start(now);
    crack.stop(now + p.crackDurationSec + 0.01);

    // 2. Saturated muzzle blast body (sent also to outdoor reverb)
    const blast = ctx.createBufferSource();
    blast.buffer = this.pinkNoiseBuffer;
    const blastFilter = ctx.createBiquadFilter();
    blastFilter.type = 'bandpass';
    blastFilter.frequency.setValueAtTime(p.blastBandpassHz * pitchVar, now);
    blastFilter.frequency.exponentialRampToValueAtTime(p.blastBandpassHz * 0.42, now + p.blastDurationSec);
    blastFilter.Q.setValueAtTime(p.blastQ, now);

    const shaper = ctx.createWaveShaper();
    if (this.shaperCurve) shaper.curve = this.shaperCurve;

    const blastGain = ctx.createGain();
    blastGain.gain.setValueAtTime(p.blastGain, now);
    blastGain.gain.exponentialRampToValueAtTime(0.001, now + p.blastDurationSec);

    blast.connect(blastFilter);
    blastFilter.connect(shaper);
    shaper.connect(blastGain);
    blastGain.connect(out);
    if (this.reverbNode) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(p.reverbSend, now);
      blastGain.connect(send);
      send.connect(this.reverbNode);
    }
    blast.start(now);
    blast.stop(now + p.blastDurationSec + 0.02);

    // 3. Low-end punch / chest thump
    const thump = ctx.createOscillator();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(p.thumpStartHz * pitchVar, now);
    thump.frequency.exponentialRampToValueAtTime(p.thumpEndHz, now + p.thumpDurationSec);
    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(p.thumpGain, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + p.thumpDurationSec);
    thump.connect(thumpGain);
    thumpGain.connect(out);
    thump.start(now);
    thump.stop(now + p.thumpDurationSec + 0.01);

    // 4. Delayed mechanical bolt/slide cycle click
    const boltTime = now + p.boltDelaySec;
    const boltOsc = ctx.createOscillator();
    boltOsc.type = 'square';
    boltOsc.frequency.setValueAtTime(p.boltFreqHz * pitchVar, boltTime);
    boltOsc.frequency.exponentialRampToValueAtTime(p.boltFreqHz * 0.45, boltTime + 0.028);
    const boltFilter = ctx.createBiquadFilter();
    boltFilter.type = 'bandpass';
    boltFilter.frequency.setValueAtTime(p.boltFreqHz, boltTime);
    boltFilter.Q.setValueAtTime(2.5, boltTime);
    const boltGain = ctx.createGain();
    boltGain.gain.setValueAtTime(p.boltGain, boltTime);
    boltGain.gain.exponentialRampToValueAtTime(0.001, boltTime + 0.032);
    boltOsc.connect(boltFilter);
    boltFilter.connect(boltGain);
    boltGain.connect(out);
    boltOsc.start(boltTime);
    boltOsc.stop(boltTime + 0.035);

    // 5. Delayed subtle brass casing clink on concrete
    const casingTime = now + p.casingDelaySec + Math.random() * 0.09;
    const casing = ctx.createOscillator();
    casing.type = 'sine';
    const cFreq = p.casingFreqHz * (0.94 + Math.random() * 0.14);
    casing.frequency.setValueAtTime(cFreq, casingTime);
    casing.frequency.exponentialRampToValueAtTime(cFreq * 0.86, casingTime + 0.055);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.0001, casingTime);
    cGain.gain.linearRampToValueAtTime(p.casingGain, casingTime + 0.004);
    cGain.gain.exponentialRampToValueAtTime(0.0001, casingTime + 0.06);
    casing.connect(cGain);
    cGain.connect(out);
    casing.start(casingTime);
    casing.stop(casingTime + 0.065);
  }

  playKnifeSwing(): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 1.3;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(720, now);
    filter.frequency.exponentialRampToValueAtTime(2450, now + 0.11);
    filter.Q.setValueAtTime(0.8, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + 0.14);
  }

  playKnifeImpact(): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    const cut = ctx.createBufferSource();
    cut.buffer = this.noiseBuffer;
    const cutFilter = ctx.createBiquadFilter();
    cutFilter.type = 'highpass';
    cutFilter.frequency.setValueAtTime(1850, now);
    const cutGain = ctx.createGain();
    cutGain.gain.setValueAtTime(0.18, now);
    cutGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    cut.connect(cutFilter);
    cutFilter.connect(cutGain);
    cutGain.connect(out);
    cut.start(now);
    cut.stop(now + 0.075);

    const thud = ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(320, now);
    thud.frequency.exponentialRampToValueAtTime(94, now + 0.075);
    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.18, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    thud.connect(thudGain);
    thudGain.connect(out);
    thud.start(now);
    thud.stop(now + 0.1);
  }

  /**
   * Surface-aware, alternating L/R footsteps (concrete, metal, wood, earth)
   * scaled for crouch, walk, and sprint cadence.
   */
  playFootstep(surface: FootstepSurface, mode: MovementAudioMode): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const p = getFootstepProfile(surface, mode, this.stepCounter++);
    const jitter = 0.94 + Math.random() * 0.12;

    // Grit / boot scuff noise layer
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = p.noiseFilterType;
    filter.frequency.setValueAtTime(p.noiseFreqHz * jitter, now);
    filter.Q.setValueAtTime(p.noiseQ, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(p.noiseGain, now + 0.008);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + p.noiseDurationSec);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(out);
    src.start(now);
    src.stop(now + p.noiseDurationSec + 0.015);

    // Heel weight thud
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(p.thudStartHz * jitter, now);
    thud.frequency.exponentialRampToValueAtTime(p.thudEndHz, now + p.thudDurationSec);
    const tGain = ctx.createGain();
    tGain.gain.setValueAtTime(p.thudGain, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + p.thudDurationSec);
    thud.connect(tGain);
    tGain.connect(out);
    thud.start(now);
    thud.stop(now + p.thudDurationSec + 0.015);

    // Subtle metallic ring overtone when walking on steel plates/containers
    if (p.ringGain > 0 && p.ringFreqHz > 0) {
      const ring = ctx.createOscillator();
      ring.type = 'triangle';
      ring.frequency.setValueAtTime(p.ringFreqHz * jitter, now);
      ring.frequency.exponentialRampToValueAtTime(p.ringFreqHz * 0.88, now + 0.14);
      const rGain = ctx.createGain();
      rGain.gain.setValueAtTime(p.ringGain, now);
      rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.145);
      ring.connect(rGain);
      rGain.connect(out);
      ring.start(now);
      ring.stop(now + 0.15);
    }
  }

  /**
   * Schedules a multi-stage tactical reload sequence (mag out, mag in, bolt pull, bolt release)
   * synchronized to the weapon's reload duration. Automatically cancellable on weapon switch.
   */
  playReloadSequence(weaponId: WeaponId, reloadDurationSec: number): void {
    this.cancelReloadSequence();
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const cues = getReloadCues(weaponId, reloadDurationSec);

    for (const cue of cues) {
      this.scheduleReloadCue(ctx, out, now + cue.delaySec, cue.kind, cue.durationSec, cue.freqStartHz, cue.freqEndHz, cue.gain);
    }
  }

  cancelReloadSequence(): void {
    if (!this.ctx) {
      this.activeReloadNodes = [];
      return;
    }
    const now = this.ctx.currentTime;
    for (const node of this.activeReloadNodes) {
      if (node instanceof GainNode) {
        try {
          node.gain.cancelScheduledValues(now);
          node.gain.setValueAtTime(0, now);
        } catch {
          // Ignore already detached nodes
        }
      } else {
        try {
          node.stop(now);
        } catch {
          // Ignore already stopped nodes
        }
      }
    }
    this.activeReloadNodes = [];
  }

  private scheduleReloadCue(
    ctx: AudioContext,
    out: GainNode,
    startTime: number,
    kind: ReloadStageKind,
    durationSec: number,
    freqStartHz: number,
    freqEndHz: number,
    gainLevel: number,
  ): void {
    if (!this.noiseBuffer) return;

    // Metallic/polymer mechanical resonance tone
    const osc = ctx.createOscillator();
    osc.type = kind === 'bolt_release' ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(freqStartHz, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEndHz), startTime + durationSec);

    const oscFilter = ctx.createBiquadFilter();
    oscFilter.type = 'bandpass';
    oscFilter.frequency.setValueAtTime((freqStartHz + freqEndHz) * 0.5, startTime);
    oscFilter.Q.setValueAtTime(kind === 'mag_in' ? 1.8 : 2.6, startTime);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.0001, startTime);
    oGain.gain.linearRampToValueAtTime(gainLevel, startTime + 0.009);
    oGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(oscFilter);
    oscFilter.connect(oGain);
    oGain.connect(out);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.01);

    // Friction slide noise layer for realistic mag/bolt scraping
    const slide = ctx.createBufferSource();
    slide.buffer = this.noiseBuffer;
    const sFilter = ctx.createBiquadFilter();
    sFilter.type = 'bandpass';
    sFilter.frequency.setValueAtTime(kind === 'bolt_pull' ? 2400 : 1250, startTime);
    sFilter.frequency.exponentialRampToValueAtTime(kind === 'mag_out' ? 680 : 1850, startTime + durationSec);
    sFilter.Q.setValueAtTime(1.5, startTime);

    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.0001, startTime);
    sGain.gain.linearRampToValueAtTime(gainLevel * 0.55, startTime + 0.012);
    sGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec * 0.92);

    slide.connect(sFilter);
    sFilter.connect(sGain);
    sGain.connect(out);
    slide.start(startTime);
    slide.stop(startTime + durationSec + 0.01);

    this.activeReloadNodes.push(osc, oGain, slide, sGain);
  }

  playReloadStart(): void {
    this.playReloadSequence('m9-blackout', 0.45);
  }

  playReloadComplete(): void {
    // Crisp final lock confirmation when reload state completes (if not already scheduled)
    const bus = this.getReadyBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playEmptyClick(): void {
    const bus = this.getReadyBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1020, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.032);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  playHitConfirm(eliminated: boolean): void {
    const bus = this.getReadyBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    // Steel plate ping
    const ping = ctx.createOscillator();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(eliminated ? 1280 : 980, now);
    ping.frequency.exponentialRampToValueAtTime(eliminated ? 720 : 620, now + (eliminated ? 0.22 : 0.08));
    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(eliminated ? 0.2 : 0.14, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + (eliminated ? 0.23 : 0.09));
    ping.connect(pGain);
    pGain.connect(out);
    ping.start(now);
    ping.stop(now + (eliminated ? 0.24 : 0.1));

    if (eliminated) {
      // Heavy steel target knockdown clang
      const clang = ctx.createOscillator();
      clang.type = 'triangle';
      clang.frequency.setValueAtTime(240, now + 0.04);
      clang.frequency.exponentialRampToValueAtTime(86, now + 0.24);
      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.18, now + 0.04);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      clang.connect(cGain);
      cGain.connect(out);
      clang.start(now + 0.04);
      clang.stop(now + 0.27);
    }
  }

  playJump(): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(340, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(f);
    f.connect(g);
    g.connect(out);
    src.start(now);
    src.stop(now + 0.1);
  }

  playLand(surface: FootstepSurface = 'concrete', impactSpeedMs = 6.0): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const scale = Math.max(0.35, computeLandingGain(impactSpeedMs));
    const p = getFootstepProfile(surface, 'sprint', 0);

    // Dual-foot heel thump
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(p.thudStartHz * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24 * scale, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.16);

    // Surface scuff burst
    const scuff = ctx.createBufferSource();
    scuff.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = p.noiseFilterType;
    f.frequency.setValueAtTime(p.noiseFreqHz * 0.85, now);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(p.noiseGain * scale, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    scuff.connect(f);
    f.connect(sg);
    sg.connect(out);
    scuff.start(now);
    scuff.stop(now + 0.11);
  }

  playSwitch(): void {
    const bus = this.getReadyBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.06);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /**
   * Tactical slide gravel/concrete friction scrape + subtle gear rustle.
   */
  playSlide(surface: FootstepSurface = 'concrete'): void {
    const bus = this.getReadyBus();
    if (!bus || !this.pinkNoiseBuffer) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const duration = 0.56;

    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseHz = surface === 'metal' ? 1480 : surface === 'earth' ? 620 : surface === 'wood' ? 760 : 940;
    filter.frequency.setValueAtTime(baseHz * 1.45, now);
    filter.frequency.exponentialRampToValueAtTime(baseHz * 0.48, now + duration);
    filter.Q.setValueAtTime(surface === 'metal' ? 2.4 : 1.15, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.045);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(now);
    src.stop(now + duration + 0.02);

    // Subtle fabric knee-drop thump
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(110, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.16, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    thud.connect(tg);
    tg.connect(out);
    thud.start(now);
    thud.stop(now + 0.13);
  }

  /**
   * Ledge mantle grab: muted palm thump + tactical vest cloth shift.
   */
  playMantle(climbHeight = 1.1): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const scale = Math.max(0.75, Math.min(1.25, climbHeight / 1.15));

    const grab = ctx.createOscillator();
    grab.type = 'sine';
    grab.frequency.setValueAtTime(135, now);
    grab.frequency.exponentialRampToValueAtTime(52, now + 0.085);
    const gg = ctx.createGain();
    gg.gain.setValueAtTime(0.15 * scale, now);
    gg.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    grab.connect(gg);
    gg.connect(out);
    grab.start(now);
    grab.stop(now + 0.1);

    const rustle = ctx.createBufferSource();
    rustle.buffer = this.noiseBuffer;
    const rf = ctx.createBiquadFilter();
    rf.type = 'bandpass';
    rf.frequency.setValueAtTime(720, now);
    rf.frequency.exponentialRampToValueAtTime(1180, now + 0.18);
    rf.Q.setValueAtTime(1.2, now);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.001, now);
    rg.gain.linearRampToValueAtTime(0.09 * scale, now + 0.04);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    rustle.connect(rf);
    rf.connect(rg);
    rg.connect(out);
    rustle.start(now);
    rustle.stop(now + 0.24);
  }

  /**
   * Soft boot plant upon cresting a mantled ledge.
   */
  playMantleComplete(surface: FootstepSurface = 'concrete'): void {
    this.playFootstep(surface, 'walk');
  }

  /**
   * Dolphin dive launch: crisp upward boot push-off + tactical vest air whoosh.
   */
  playDiveLaunch(): void {
    const bus = this.getReadyBus();
    if (!bus || !this.pinkNoiseBuffer) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    const whoosh = ctx.createBufferSource();
    whoosh.buffer = this.pinkNoiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(380, now);
    f.frequency.exponentialRampToValueAtTime(1120, now + 0.22);
    f.Q.setValueAtTime(1.1, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    whoosh.connect(f);
    f.connect(g);
    g.connect(out);
    whoosh.start(now);
    whoosh.stop(now + 0.3);
  }

  /**
   * Heavy chest-plant dolphin dive landing: low-end body thump + concrete gear skid.
   */
  playDiveLand(surface: FootstepSurface = 'concrete'): void {
    const bus = this.getReadyBus();
    if (!bus || !this.pinkNoiseBuffer) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(125, now);
    thud.frequency.exponentialRampToValueAtTime(34, now + 0.22);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.32, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    thud.connect(tg);
    tg.connect(out);
    thud.start(now);
    thud.stop(now + 0.25);

    const skid = ctx.createBufferSource();
    skid.buffer = this.pinkNoiseBuffer;
    const sf = ctx.createBiquadFilter();
    sf.type = 'bandpass';
    const baseHz = surface === 'metal' ? 1280 : surface === 'earth' ? 540 : 820;
    sf.frequency.setValueAtTime(baseHz * 1.25, now);
    sf.frequency.exponentialRampToValueAtTime(baseHz * 0.45, now + 0.38);
    sf.Q.setValueAtTime(1.1, now);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.22, now + 0.03);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    skid.connect(sf);
    sf.connect(sg);
    sg.connect(out);
    skid.start(now);
    skid.stop(now + 0.42);
  }

  /**
   * Soft cloth/gear rustle when entering or exiting prone stance.
   */
  playProneShift(): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(620, now);
    f.frequency.exponentialRampToValueAtTime(340, now + 0.16);
    f.Q.setValueAtTime(1.0, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(f);
    f.connect(g);
    g.connect(out);
    src.start(now);
    src.stop(now + 0.2);
  }
}
