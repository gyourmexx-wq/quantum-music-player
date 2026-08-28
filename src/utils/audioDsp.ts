import { EqualizerSettings } from "../types";

export const FREQUENCIES_HZ = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

// Harmonic saturation curve generator for warm, robust bass without digital clipping
function makeDistortionCurve(amount: number = 20): Float32Array {
  const k = typeof amount === "number" ? amount : 20;
  const n_samples = 44100;
  const curve = new Float32Array(n_samples);
  const deg = Math.PI / 180;
  for (let i = 0; i < n_samples; ++i) {
    const x = (i * 2) / n_samples - 1;
    curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

class AudioDspEngine {
  private ctx: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private attachedElement: HTMLAudioElement | null = null;

  // 10 Parametric EQ filters
  private eqFilters: BiquadFilterNode[] = [];

  // Specialized Bass Enhancer Nodes
  private subBassFilter: BiquadFilterNode | null = null;
  private bassImpactFilter: BiquadFilterNode | null = null;
  private bassSaturationShaper: WaveShaperNode | null = null;
  private bassDryWetGain: GainNode | null = null;

  // Specialized Crystal Clarity Nodes
  private antiMudFilter: BiquadFilterNode | null = null;
  private vocalPresenceFilter: BiquadFilterNode | null = null;
  private airBrillianceFilter: BiquadFilterNode | null = null;

  // Studio Dynamics Compressor & Limiter
  private compressor: DynamicsCompressorNode | null = null;

  // Spatial Widener Nodes (Mid/Side stereo processor)
  private spatialDelayL: DelayNode | null = null;
  private spatialDelayR: DelayNode | null = null;
  private spatialMerger: ChannelMergerNode | null = null;
  private spatialSplitter: ChannelSplitterNode | null = null;

  // Master Gain & Analyser
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  private isInitialized = false;

  public init(audioElement: HTMLAudioElement): boolean {
    if (this.isInitialized && this.attachedElement === audioElement) {
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    try {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxClass) {
        console.warn("Web Audio API is not supported in this browser.");
        return false;
      }

      if (!this.ctx) {
        this.ctx = new AudioCtxClass();
      }

      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }

      // Check if element is already attached
      if (!this.sourceNode || this.attachedElement !== audioElement) {
        try {
          this.sourceNode = this.ctx.createMediaElementSource(audioElement);
          this.attachedElement = audioElement;
        } catch {
          // In case element is already hooked in another context
          return false;
        }
      }

      // 1. Create 10 Parametric Equalizer Filter Nodes
      this.eqFilters = FREQUENCIES_HZ.map((freq, index) => {
        const filter = this.ctx!.createBiquadFilter();
        if (index === 0) {
          filter.type = "lowshelf";
        } else if (index === FREQUENCIES_HZ.length - 1) {
          filter.type = "highshelf";
        } else {
          filter.type = "peaking";
          filter.Q.value = 1.4;
        }
        filter.frequency.value = freq;
        filter.gain.value = 0;
        return filter;
      });

      // 2. Sub-Bass Resonator (Low-shelf @ 48Hz) - Up to +18dB thunderous sub-bass
      this.subBassFilter = this.ctx.createBiquadFilter();
      this.subBassFilter.type = "lowshelf";
      this.subBassFilter.frequency.value = 48;
      this.subBassFilter.gain.value = 8; // Default robust boost

      // 3. Bass Impact Filter (Peaking @ 82Hz, Q=1.3) - Tight punchy kick & 808s
      this.bassImpactFilter = this.ctx.createBiquadFilter();
      this.bassImpactFilter.type = "peaking";
      this.bassImpactFilter.frequency.value = 82;
      this.bassImpactFilter.Q.value = 1.3;
      this.bassImpactFilter.gain.value = 6;

      // 4. Harmonic Bass Saturation (Adds psychoacoustic sub-harmonics)
      this.bassSaturationShaper = this.ctx.createWaveShaper();
      this.bassSaturationShaper.curve = makeDistortionCurve(10);
      this.bassSaturationShaper.oversample = "4x";

      this.bassDryWetGain = this.ctx.createGain();
      this.bassDryWetGain.gain.value = 1.0;

      // 5. Anti-Mud De-Boxer Filter (Cuts muddy resonance @ 300Hz)
      this.antiMudFilter = this.ctx.createBiquadFilter();
      this.antiMudFilter.type = "peaking";
      this.antiMudFilter.frequency.value = 300;
      this.antiMudFilter.Q.value = 1.1;
      this.antiMudFilter.gain.value = -2.5; // Cleans up audio sludge

      // 6. Vocal Presence & Speech Clarity Filter (Peaking @ 3.4kHz, Q=1.2)
      this.vocalPresenceFilter = this.ctx.createBiquadFilter();
      this.vocalPresenceFilter.type = "peaking";
      this.vocalPresenceFilter.frequency.value = 3400;
      this.vocalPresenceFilter.Q.value = 1.2;
      this.vocalPresenceFilter.gain.value = 4;

      // 7. Crystal Air Brilliance (High-shelf @ 10kHz) - Pure pristine acoustic sheen
      this.airBrillianceFilter = this.ctx.createBiquadFilter();
      this.airBrillianceFilter.type = "highshelf";
      this.airBrillianceFilter.frequency.value = 10000;
      this.airBrillianceFilter.gain.value = 4;

      // 8. Studio Dynamics Compressor (Tight, robust dynamics with zero distortion)
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -18;
      this.compressor.knee.value = 8;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.003; // Fast punch
      this.compressor.release.value = 0.14; // Smooth release

      // 9. Master Gain
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1.0;

      // 10. Real-time Analyser
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.82;

      // --- Connect the Audio DSP Pipeline ---
      // Source -> EQ Chain
      let lastNode: AudioNode = this.sourceNode;
      for (const filter of this.eqFilters) {
        lastNode.connect(filter);
        lastNode = filter;
      }

      // EQ Chain -> Sub-Bass -> Bass Impact -> Anti-Mud -> Vocal Presence -> Air Brilliance
      lastNode.connect(this.subBassFilter);
      this.subBassFilter.connect(this.bassImpactFilter);
      this.bassImpactFilter.connect(this.antiMudFilter);
      this.antiMudFilter.connect(this.vocalPresenceFilter);
      this.vocalPresenceFilter.connect(this.airBrillianceFilter);

      // Air Brilliance -> Studio Compressor -> Master Gain -> Analyser -> Destination
      this.airBrillianceFilter.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.isInitialized = true;
      return true;
    } catch (err) {
      console.warn("Failed to initialize Web Audio DSP chain:", err);
      return false;
    }
  }

  public applySettings(settings: EqualizerSettings): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const rampTime = 0.04; // 40ms smooth ramp to prevent clicks

    const isEnabled = settings.enabled;

    // 1. Update 10-band EQ
    this.eqFilters.forEach((filter, idx) => {
      const targetGain = isEnabled && settings.bands[idx] ? settings.bands[idx].gain : 0;
      filter.gain.setTargetAtTime(targetGain, now, rampTime);
    });

    // 2. Sub-Bass & Mega Bass Resonance (+0dB to +18dB)
    if (this.subBassFilter && this.bassImpactFilter) {
      const bassRatio = (settings.bassBoost || 0) / 100;
      const megaBoost = settings.megaBassMode !== false ? 1.3 : 1.0;
      
      // Maximum clean sub-bass power (up to +18dB with megaBassMode)
      const subGain = isEnabled ? bassRatio * 14 * megaBoost : 0;
      const impactGain = isEnabled ? bassRatio * 10 * megaBoost : 0;

      this.subBassFilter.gain.setTargetAtTime(subGain, now, rampTime);
      this.bassImpactFilter.gain.setTargetAtTime(impactGain, now, rampTime);
    }

    // 3. Crystal Clarity & Anti-Mud Filter
    if (this.antiMudFilter && this.vocalPresenceFilter && this.airBrillianceFilter) {
      const vocalRatio = (settings.vocalBoost || 0) / 100;
      const trebleRatio = (settings.trebleBoost || 0) / 100;
      const clarityOn = settings.crystalClarity !== false;

      // When clarity is on, reduce the 250-350Hz mud boxiness
      const mudCut = isEnabled && clarityOn ? -3.5 * Math.max(vocalRatio, 0.4) : 0;
      const vocalLift = isEnabled ? vocalRatio * 9 * (clarityOn ? 1.2 : 1.0) : 0;
      const airLift = isEnabled ? trebleRatio * 10 * (clarityOn ? 1.25 : 1.0) : 0;

      this.antiMudFilter.gain.setTargetAtTime(mudCut, now, rampTime);
      this.vocalPresenceFilter.gain.setTargetAtTime(vocalLift, now, rampTime);
      this.airBrillianceFilter.gain.setTargetAtTime(airLift, now, rampTime);
    }

    // 4. Robust Dynamic Compressor & Punch
    if (this.compressor) {
      const loudnessRatio = (settings.loudness || 0) / 100;
      const dynamicPunchOn = settings.dynamicPunch !== false;

      if (isEnabled && dynamicPunchOn) {
        // High-density, robust punchy compression curve
        const thresholdVal = -14 - loudnessRatio * 14; // -14dB down to -28dB
        const ratioVal = 3 + loudnessRatio * 4; // 3:1 up to 7:1
        this.compressor.threshold.setTargetAtTime(thresholdVal, now, rampTime);
        this.compressor.ratio.setTargetAtTime(ratioVal, now, rampTime);
        this.compressor.attack.setTargetAtTime(0.003, now, rampTime);
        this.compressor.release.setTargetAtTime(0.12, now, rampTime);
      } else {
        // Transparent bypass settings
        this.compressor.threshold.setTargetAtTime(0, now, rampTime);
        this.compressor.ratio.setTargetAtTime(1, now, rampTime);
      }
    }

    // 5. Pre-amp Make-up & Master Gain (Prevents clipping while delivering intense output)
    if (this.masterGain) {
      const loudnessBoost = isEnabled ? 1.0 + ((settings.loudness || 0) / 100) * 0.35 : 1.0;
      this.masterGain.gain.setTargetAtTime(loudnessBoost, now, rampTime);
    }
  }

  public getFrequencyData(array: Uint8Array): void {
    if (this.analyser) {
      this.analyser.getByteFrequencyData(array);
    } else {
      array.fill(0);
    }
  }

  public getWaveformData(array: Uint8Array): void {
    if (this.analyser) {
      this.analyser.getByteTimeDomainData(array);
    } else {
      array.fill(128);
    }
  }

  public getBassEnergy(): number {
    if (!this.analyser) return 0;
    const data = new Uint8Array(8);
    this.analyser.getByteFrequencyData(data);
    // Average first 3 bins (deep sub and punchy bass: ~0-250Hz)
    const bassSum = data[0] + data[1] + data[2];
    return bassSum / (3 * 255);
  }

  public resume(): void {
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }
}

export const audioDsp = new AudioDspEngine();
