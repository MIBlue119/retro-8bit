export class AudioService {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isInitialized = false;

  // --- INPUT STAGE ---
  private audioEl: HTMLAudioElement | null = null;
  private streamSource: MediaElementAudioSourceNode | null = null;
  private whiteNoiseSource: AudioBufferSourceNode | null = null;
  private inputGain: GainNode | null = null; // Pre-fx gain

  // --- DYNAMICS ---
  private compressor: DynamicsCompressorNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;

  // --- TONE / DRIVE ---
  private distortionNode: WaveShaperNode | null = null; // Soft Clip
  private clipperNode: WaveShaperNode | null = null;    // Hard Clip

  // --- MODULATION ---
  private phaserInput: GainNode | null = null;
  private phaserOutput: GainNode | null = null;
  private phaserFilters: BiquadFilterNode[] = [];
  private phaserLFO: OscillatorNode | null = null;
  private phaserLFOGain: GainNode | null = null;

  private chorusInput: GainNode | null = null;
  private chorusOutput: GainNode | null = null;
  private chorusDelay: DelayNode | null = null;
  private chorusLFO: OscillatorNode | null = null;
  private chorusLFOGain: GainNode | null = null;

  private tremoloNode: GainNode | null = null;
  private tremoloOsc: OscillatorNode | null = null;
  private tremoloDepth: GainNode | null = null;

  // --- FILTERS ---
  private highPassFilter: BiquadFilterNode | null = null;
  private lowPassFilter1: BiquadFilterNode | null = null; // Cascaded for "Ladder" feel
  private lowPassFilter2: BiquadFilterNode | null = null;

  // --- SPACE ---
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayGain: GainNode | null = null;
  private delayFeedback: GainNode | null = null;
  private dryGain: GainNode | null = null;

  init() {
    if (this.isInitialized) return;
    
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.context = new AudioContextClass();
    
    // 1. CREATE NODES
    
    // Input / Master
    this.inputGain = this.context.createGain();
    this.masterGain = this.context.createGain();

    // Dynamics: Compressor
    this.compressor = this.context.createDynamicsCompressor();
    this.compressor.threshold.value = -24; 
    this.compressor.knee.value = 30; 
    this.compressor.ratio.value = 1; 
    this.compressor.attack.value = 0.003; 
    this.compressor.release.value = 0.25;

    // Tone: Distortion (Soft) & Clipper (Hard)
    this.distortionNode = this.context.createWaveShaper();
    this.distortionNode.curve = this.makeDistortionCurve(0);
    this.distortionNode.oversample = '4x';

    this.clipperNode = this.context.createWaveShaper();
    this.clipperNode.curve = this.makeHardClipCurve(0);
    this.clipperNode.oversample = '4x';

    // Modulation: Phaser (Chain of Allpass filters)
    this.phaserInput = this.context.createGain();
    this.phaserOutput = this.context.createGain();
    // Create 4 stage allpass filter
    const stageCount = 4;
    for (let i = 0; i < stageCount; i++) {
        const filter = this.context.createBiquadFilter();
        filter.type = 'allpass';
        filter.frequency.value = 1000; 
        this.phaserFilters.push(filter);
    }
    // Connect phaser chain
    if (this.phaserFilters.length > 0) {
        for (let i = 0; i < stageCount - 1; i++) {
            this.phaserFilters[i].connect(this.phaserFilters[i+1]);
        }
    }
    // Phaser LFO
    this.phaserLFO = this.context.createOscillator();
    this.phaserLFO.type = 'sine';
    this.phaserLFO.frequency.value = 0.5; // Hz
    this.phaserLFOGain = this.context.createGain();
    this.phaserLFOGain.gain.value = 0; // Depth
    this.phaserLFO.connect(this.phaserLFOGain);
    this.phaserFilters.forEach(f => this.phaserLFOGain!.connect(f.frequency));
    this.phaserLFO.start();


    // Modulation: Chorus
    this.chorusInput = this.context.createGain();
    this.chorusOutput = this.context.createGain();
    this.chorusDelay = this.context.createDelay(0.1);
    this.chorusDelay.delayTime.value = 0.03; // 30ms
    this.chorusLFO = this.context.createOscillator();
    this.chorusLFO.type = 'sine';
    this.chorusLFO.frequency.value = 1.5;
    this.chorusLFOGain = this.context.createGain();
    this.chorusLFOGain.gain.value = 0; // Depth
    this.chorusLFO.connect(this.chorusLFOGain);
    this.chorusLFOGain.connect(this.chorusDelay.delayTime);
    this.chorusLFO.start();


    // Modulation: Tremolo (Wobble)
    this.tremoloNode = this.context.createGain();
    this.tremoloOsc = this.context.createOscillator();
    this.tremoloOsc.frequency.value = 5; 
    this.tremoloDepth = this.context.createGain();
    this.tremoloDepth.gain.value = 0;
    this.tremoloOsc.connect(this.tremoloDepth);
    this.tremoloDepth.connect(this.tremoloNode.gain);
    this.tremoloOsc.start();

    // Filters (EQ)
    this.highPassFilter = this.context.createBiquadFilter();
    this.highPassFilter.type = 'highpass';
    this.highPassFilter.frequency.value = 20; // Pass through

    // Cascaded LPF for steeper slope (Ladder-like)
    this.lowPassFilter1 = this.context.createBiquadFilter();
    this.lowPassFilter1.type = 'lowpass';
    this.lowPassFilter1.frequency.value = 22000;
    this.lowPassFilter2 = this.context.createBiquadFilter();
    this.lowPassFilter2.type = 'lowpass';
    this.lowPassFilter2.frequency.value = 22000;
    // Link frequencies
    
    // Space: Reverb & Delay
    this.reverbNode = this.context.createConvolver();
    this.reverbNode.buffer = this.impulseResponse(2, 2, false);
    this.reverbGain = this.context.createGain();
    this.reverbGain.gain.value = 0;

    this.delayNode = this.context.createDelay(2.0);
    this.delayNode.delayTime.value = 0.4;
    this.delayGain = this.context.createGain();
    this.delayGain.gain.value = 0;
    this.delayFeedback = this.context.createGain();
    this.delayFeedback.gain.value = 0.4;
    this.delayNode.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);

    this.dryGain = this.context.createGain();

    // Dynamics: Output Limiter
    this.limiter = this.context.createDynamicsCompressor();
    this.limiter.threshold.value = -1.0;
    this.limiter.knee.value = 0;
    this.limiter.ratio.value = 20; // Infinity-ish
    this.limiter.attack.value = 0.001;
    this.limiter.release.value = 0.1;


    // 2. GRAPH ROUTING (Chain)
    // Source -> InputGain -> Compressor -> Distortion -> Clipper -> 
    // [Phaser/Chorus/Tremolo in series] -> HighPass -> LowPass1 -> LowPass2 ->
    // [Splitter] -> Dry/Delay/Reverb -> Limiter -> Master

    // --- Main Series Chain ---
    this.inputGain.connect(this.compressor);
    this.compressor.connect(this.distortionNode);
    this.distortionNode.connect(this.clipperNode);
    
    // -- Mod Section --
    // Phaser (Parallel Mix)
    this.clipperNode.connect(this.phaserInput);
    this.phaserInput.connect(this.phaserOutput); // Dry pass
    this.phaserInput.connect(this.phaserFilters[0]); // Wet
    this.phaserFilters[this.phaserFilters.length-1].connect(this.phaserOutput);
    
    // Chorus (Parallel Mix)
    this.phaserOutput.connect(this.chorusInput);
    this.chorusInput.connect(this.chorusOutput); // Dry pass
    this.chorusInput.connect(this.chorusDelay); // Wet
    this.chorusDelay.connect(this.chorusOutput);

    // Tremolo (Series)
    this.chorusOutput.connect(this.tremoloNode);

    // -- Filters --
    this.tremoloNode.connect(this.highPassFilter);
    this.highPassFilter.connect(this.lowPassFilter1);
    this.lowPassFilter1.connect(this.lowPassFilter2);

    // -- Space Splitter --
    const endOfChain = this.lowPassFilter2;

    // Dry
    endOfChain.connect(this.dryGain);
    // Reverb
    endOfChain.connect(this.reverbNode);
    this.reverbNode.connect(this.reverbGain);
    // Delay
    endOfChain.connect(this.delayNode);
    this.delayNode.connect(this.delayGain);

    // -- Summing --
    this.dryGain.connect(this.limiter);
    this.reverbGain.connect(this.limiter);
    this.delayGain.connect(this.limiter);

    // Output
    this.limiter.connect(this.masterGain);
    this.masterGain.connect(this.context.destination);


    // 3. INPUT SOURCES
    this.audioEl = new Audio();
    this.audioEl.crossOrigin = "anonymous";
    try {
        this.streamSource = this.context.createMediaElementSource(this.audioEl);
        this.streamSource.connect(this.inputGain);
    } catch (e) { console.warn(e); }

    this.isInitialized = true;
  }

  // Update all 10+ params efficiently
  updateParams(params: any) {
      if (!this.context) return;
      const t = this.context.currentTime;
      const ramp = 0.1;

      // --- DYNAMICS ---
      if (this.inputGain) this.inputGain.gain.setTargetAtTime(params.inputGain, t, ramp);
      if (this.compressor) {
          // Thresh: -60 to 0
          const thresh = (params.compThreshold * 60) - 60; 
          this.compressor.threshold.setTargetAtTime(thresh, t, ramp);
          // Ratio: 1 to 20
          const ratio = 1 + (params.compRatio * 19);
          this.compressor.ratio.setTargetAtTime(ratio, t, ramp);
      }

      // --- TONE ---
      if (this.distortionNode) {
          this.distortionNode.curve = this.makeDistortionCurve(params.drive * 400);
      }
      if (this.clipperNode) {
          this.clipperNode.curve = this.makeHardClipCurve(params.clip * 100);
      }

      // --- MOD ---
      // Phaser (Mix simulated by Frequency modulation depth for now)
      if (this.phaserLFOGain) {
          this.phaserLFOGain.gain.setTargetAtTime(params.phaser * 800, t, ramp); // Depth of sweep
      }
      // Chorus (Delay mod depth)
      if (this.chorusLFOGain) {
          this.chorusLFOGain.gain.setTargetAtTime(params.chorus * 0.002, t, ramp);
      }
      // Wobble (Tremolo)
      if (this.tremoloDepth) {
          this.tremoloDepth.gain.setTargetAtTime(params.wobble * 0.8, t, ramp);
      }

      // --- FILTERS & SPACE ---
      // Ladder LP (Cascaded)
      if (this.lowPassFilter1 && this.lowPassFilter2) {
         const minLog = Math.log(200);
         const maxLog = Math.log(22000);
         const freq = Math.exp(minLog + (maxLog - minLog) * params.lpf);
         this.lowPassFilter1.frequency.setTargetAtTime(freq, t, ramp);
         this.lowPassFilter2.frequency.setTargetAtTime(freq, t, ramp);
         
         // Resonance based on HPF knob for fun, or fixed? Let's stick to standard Q
         this.lowPassFilter1.Q.value = 1; 
      }
      // HPF
      if (this.highPassFilter) {
         const hpfFreq = 20 + (params.hpf * 1000);
         this.highPassFilter.frequency.setTargetAtTime(hpfFreq, t, ramp);
      }

      // Delay
      if (this.delayGain) this.delayGain.gain.setTargetAtTime(params.delay, t, ramp);
      // Reverb
      if (this.reverbGain) this.reverbGain.gain.setTargetAtTime(params.reverb * 2, t, ramp);
  }

  setVolume(level: number) {
    if (this.masterGain && this.context) {
        this.masterGain.gain.setTargetAtTime(level / 10, this.context.currentTime, 0.1);
    }
    if (this.audioEl) this.audioEl.volume = Math.max(0.1, level/10);
  }

  startStatic() {
    if (!this.context || !this.inputGain) return;
    this.stopStatic();
    const bufferSize = this.context.sampleRate * 2;
    const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.15;
    
    this.whiteNoiseSource = this.context.createBufferSource();
    this.whiteNoiseSource.buffer = buffer;
    this.whiteNoiseSource.loop = true;
    this.whiteNoiseSource.connect(this.inputGain);
    this.whiteNoiseSource.start();
  }

  stopStatic() {
    if (this.whiteNoiseSource) {
      try { this.whiteNoiseSource.stop(); } catch (e) {}
      this.whiteNoiseSource = null;
    }
  }

  stopStream() {
    if (this.audioEl) this.audioEl.pause();
  }

  async playStream(url: string) {
    if (!this.audioEl) return;
    this.audioEl.pause();
    this.audioEl.src = url;
    try { await this.audioEl.play(); } catch (e: any) {}
  }

  stopAll() {
    this.stopStatic();
    this.stopStream();
  }

  resume() {
    if (this.context && this.context.state === 'suspended') this.context.resume();
  }

  // Soft Clipping (Warm Distortion)
  private makeDistortionCurve(amount: number) {
    const k = amount;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      // Sigmoid function
      curve[i] = (3 + k) * x * 20 * deg / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  // Hard Clipping (Digital Distortion)
  private makeHardClipCurve(amount: number) {
      const n_samples = 44100;
      const curve = new Float32Array(n_samples);
      for (let i = 0; i < n_samples; ++i) {
          let x = (i * 2) / n_samples - 1;
          // Pre-gain
          x = x * (1 + amount/10);
          // Hard Clip
          if (x > 1) x = 1;
          if (x < -1) x = -1;
          curve[i] = x;
      }
      return curve;
  }

  private impulseResponse(duration: number, decay: number, reverse: boolean) {
    if (!this.context) return this.context!.createBuffer(2, 1, 44100); // fallback
    const sampleRate = this.context.sampleRate;
    const length = sampleRate * duration;
    const impulse = this.context.createBuffer(2, length, sampleRate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);
    for (let i = 0; i < length; i++) {
      const n = reverse ? length - i : i;
      const val = Math.pow(1 - n / length, decay);
      left[i] = (Math.random() * 2 - 1) * val;
      right[i] = (Math.random() * 2 - 1) * val;
    }
    return impulse;
  }
}

export const audioService = new AudioService();