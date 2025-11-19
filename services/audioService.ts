export class AudioService {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private radioFilterLow: BiquadFilterNode | null = null;
  private radioFilterHigh: BiquadFilterNode | null = null;
  private whiteNoiseSource: AudioBufferSourceNode | null = null;
  private isInitialized = false;
  
  // Live Stream Elements
  private audioEl: HTMLAudioElement | null = null;
  private streamSource: MediaElementAudioSourceNode | null = null;

  init() {
    if (this.isInitialized) return;
    
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.context = new AudioContextClass();
    this.masterGain = this.context.createGain();
    
    // Radio Bandwidth Filters (Lo-Fi Effect for retro radio sound)
    this.radioFilterLow = this.context.createBiquadFilter();
    this.radioFilterLow.type = 'lowpass';
    this.radioFilterLow.frequency.value = 3500; 

    this.radioFilterHigh = this.context.createBiquadFilter();
    this.radioFilterHigh.type = 'highpass';
    this.radioFilterHigh.frequency.value = 300;

    // Connect chain: HighPass -> LowPass -> Gain -> Destination
    this.radioFilterHigh.connect(this.radioFilterLow);
    this.radioFilterLow.connect(this.masterGain);
    this.masterGain.connect(this.context.destination);
    
    // Initialize the HTML Audio Element for streaming
    this.audioEl = new Audio();
    this.audioEl.crossOrigin = "anonymous"; // Try to enable CORS for Web Audio filters
    
    // Note: Some streams might fail CORS, preventing them from going through the filters.
    // However, we set up the graph anyway. If the browser blocks the node connection, 
    // we might need to fallback, but for now we try to route it for the cool radio effect.
    try {
        this.streamSource = this.context.createMediaElementSource(this.audioEl);
        this.streamSource.connect(this.radioFilterHigh);
    } catch (e) {
        console.warn("Could not create MediaElementSource, playing direct.", e);
    }

    this.isInitialized = true;
  }

  setVolume(level: number) {
    const gainValue = Math.max(0, Math.min(1, level / 10));
    
    // Update Web Audio Gain
    if (this.masterGain && this.context) {
        this.masterGain.gain.setTargetAtTime(gainValue, this.context.currentTime, 0.1);
    }

    // Also update the Audio Element volume directly (in case filters are bypassed or for double safety)
    if (this.audioEl) {
        this.audioEl.volume = gainValue;
    }
  }

  startStatic() {
    if (!this.context || !this.radioFilterHigh) return;
    this.stopStatic(); 

    const bufferSize = this.context.sampleRate * 2; // 2 seconds loop
    const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.15; 
    }

    this.whiteNoiseSource = this.context.createBufferSource();
    this.whiteNoiseSource.buffer = buffer;
    this.whiteNoiseSource.loop = true;
    this.whiteNoiseSource.connect(this.radioFilterHigh);
    this.whiteNoiseSource.start();
  }

  stopStatic() {
    if (this.whiteNoiseSource) {
      try { this.whiteNoiseSource.stop(); } catch (e) {}
      this.whiteNoiseSource = null;
    }
  }

  // Stop just the stream music (used when tuning starts)
  stopStream() {
    if (this.audioEl) {
        this.audioEl.pause();
    }
  }

  async playStream(url: string) {
    if (!this.audioEl) return;

    // 1. Stop static is handled by the caller usually, but we ensure previous stream is stopped
    this.audioEl.pause();
    
    // 2. Set new source
    this.audioEl.src = url;
    // this.audioEl.load(); // Setting src triggers load automatically

    // 3. Play with error handling for interruptions
    try {
        await this.audioEl.play();
    } catch (e: any) {
        // AbortError is expected if user changes channel quickly (interrupting the play request)
        if (e.name !== 'AbortError') {
             console.error("Stream play error:", e);
        }
    }
  }

  stopAll() {
    this.stopStatic();
    if (this.audioEl) {
        this.audioEl.pause();
        this.audioEl.src = "";
    }
  }
  
  resume() {
      if (this.context && this.context.state === 'suspended') {
          this.context.resume();
      }
  }
}

export const audioService = new AudioService();