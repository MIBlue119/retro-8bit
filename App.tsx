import React, { useState, useEffect } from 'react';
import { INITIAL_RADIO_STATE, RadioChannel } from './types';
import { PixelRadio } from './components/PixelRadio';
import { DiscoLights } from './components/DiscoLights';
import { DJMixer, AudioParams } from './components/DJMixer';
import { audioService } from './services/audioService';

// Real US/International Radio Streams (CORS friendly where possible)
const STATIONS = {
  [RadioChannel.NEWS]: {
    name: "NYC RADIO",
    url: "https://fm939.wnyc.org/wnycfm-mobile.aac", // WNYC New York Public Radio
    desc: "NEWS: LIVE FROM NEW YORK"
  },
  [RadioChannel.MUSIC]: {
    name: "RETRO 80s",
    url: "https://ice2.somafm.com/u80s-128-mp3", // SomaFM Underground 80s (San Francisco)
    desc: "MUSIC: 80s SYNTHWAVE"
  },
  [RadioChannel.STORY]: {
    name: "DEEP SPACE",
    url: "https://ice2.somafm.com/dronezone-128-mp3", // SomaFM Drone Zone (Ambient/Sci-Fi feel)
    desc: "SIGNAL: DEEP SPACE ONE"
  }
};

const App: React.FC = () => {
  const [isOn, setIsOn] = useState(INITIAL_RADIO_STATE.isOn);
  const [volume, setVolume] = useState(INITIAL_RADIO_STATE.volume);
  const [channel, setChannel] = useState(INITIAL_RADIO_STATE.channel);
  const [displayText, setDisplayText] = useState(INITIAL_RADIO_STATE.currentText);
  
  // Expanded Audio Params State
  const [audioParams, setAudioParams] = useState<AudioParams>({
      // DYN
      inputGain: 1,
      compThreshold: 1, // 0-1 scale (mapped to -60 to 0 dB)
      compRatio: 0, // 0-1 scale (mapped to 1:1 to 20:1)
      // TONE
      drive: 0,
      clip: 0,
      hpf: 0,
      // MOD
      chorus: 0,
      phaser: 0,
      wobble: 0,
      // SPACE
      lpf: 1, // Start Open
      delay: 0,
      reverb: 0
  });

  // Update Audio Service Effects when state changes
  useEffect(() => {
      audioService.updateParams(audioParams);
  }, [audioParams]);

  const handleParamChange = (key: keyof AudioParams, value: number) => {
      setAudioParams(prev => ({ ...prev, [key]: value }));
  };

  // Effect to handle initial power on or channel changes
  useEffect(() => {
    let tuningTimeout: NodeJS.Timeout;

    if (isOn) {
      const station = STATIONS[channel];
      
      // 1. Update Display
      setDisplayText(`TUNING... ${station.name}`);
      
      // 2. Audio: Silence current music immediately and start static
      audioService.stopStream();
      audioService.startStatic();

      // 3. Simulate tuning delay (1.5 seconds) then play stream
      tuningTimeout = setTimeout(() => {
           setDisplayText(station.desc);
           audioService.stopStatic();
           audioService.playStream(station.url);
      }, 1500);

    } else {
      setDisplayText("");
      audioService.stopAll();
    }

    return () => {
      clearTimeout(tuningTimeout);
    };
  }, [isOn, channel]);

  // Handle Volume Changes
  useEffect(() => {
      audioService.setVolume(volume);
  }, [volume]);

  const handleTogglePower = () => {
    if (!isOn) {
        // Initialize audio context on user interaction
        audioService.init();
        audioService.resume();
        setDisplayText("WELCOME");
    }
    setIsOn(prev => !prev);
  };

  const handleVolumeChange = (delta: number) => {
    setVolume(prev => {
      const newVal = prev + delta;
      return Math.max(0, Math.min(10, newVal));
    });
  };

  const handleChannelChange = (newChannel: RadioChannel) => {
    if (newChannel !== channel) {
      setChannel(newChannel);
    }
  };

  return (
    <div className="relative h-screen w-full bg-[#050505] overflow-hidden flex flex-col select-none font-['Press_Start_2P']">
      
      {/* Global CRT Scanline Effect */}
      <div className="fixed inset-0 pointer-events-none z-50 opacity-10"
           style={{ background: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))', backgroundSize: '100% 2px, 3px 100%' }} 
      />

      {/* --- Upper Section: The Room Wall --- */}
      <div className="flex-1 relative w-full flex items-end justify-center z-20">
          
          {/* Wall Lighting */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_100%,_rgba(40,40,45,1)_0%,_rgba(5,5,5,1)_70%)] -z-10" />
          <div className="absolute inset-0 opacity-5 bg-[linear-gradient(45deg,#000_25%,transparent_25%,transparent_75%,#000_75%,#000),linear-gradient(45deg,#000_25%,transparent_25%,transparent_75%,#000_75%,#000)]" style={{ backgroundSize: '20px 20px', backgroundPosition: '0 0, 10px 10px' }} />
          
          {/* Disco Lights (Behind Radio) */}
          <div className="absolute top-0 left-0 w-full h-full z-0 overflow-hidden">
            <DiscoLights isOn={isOn} />
          </div>

          {/* Instructions / HUD */}
          <div className="absolute top-6 right-6 z-50 p-4 bg-black/40 backdrop-blur-sm border border-white/10 rounded-sm text-[10px] shadow-2xl transform hover:scale-105 transition-transform duration-300 group">
             <div className="absolute -top-1 -left-1 w-2 h-2 border-t border-l border-green-500/50"></div>
             <div className="absolute -bottom-1 -right-1 w-2 h-2 border-b border-r border-green-500/50"></div>
             
             <h3 className="text-green-400 mb-3 pb-2 border-b border-dashed border-green-500/30 tracking-widest text-center">MANUAL</h3>
             <div className="flex flex-col gap-2 text-gray-300 font-mono tracking-wide">
                 <div className="flex justify-between items-center w-40">
                    <span className="text-gray-500">PWR</span> 
                    <span className="bg-red-900/30 text-red-400 px-1 rounded text-[9px]">RED BTN</span>
                 </div>
                 <div className="flex justify-between items-center w-40">
                    <span className="text-gray-500">TUNE</span> 
                    <span className="bg-yellow-900/30 text-yellow-400 px-1 rounded text-[9px]">CLICK KNOB</span>
                 </div>
                 <div className="flex justify-between items-center w-40">
                    <span className="text-gray-500">VOL</span> 
                    <span className="bg-gray-800 text-gray-300 px-1 rounded text-[9px]">+/- BTN</span>
                 </div>
             </div>
          </div>

          {/* The Radio (Centered & Grounded) */}
          <div className="relative z-20 translate-y-[8%] scale-75 md:scale-100 origin-bottom">
             <PixelRadio
               isOn={isOn}
               volume={volume}
               channel={channel}
               displayText={displayText}
               onTogglePower={handleTogglePower}
               onVolumeChange={handleVolumeChange}
               onChannelChange={handleChannelChange}
             />
          </div>
      </div>

      {/* --- Lower Section: The Desk --- */}
      <div className="h-[35vh] w-full relative z-10 bg-[#2d1b15] shadow-[0_-25px_50px_rgba(0,0,0,1)]">
          {/* Desk Edge (Bevel) */}
          <div className="w-full h-3 bg-[#4a2c23] border-t border-[#6d4c41] shadow-sm relative z-20" />
          
          {/* Desk Surface (Wood Grain CSS) */}
          <div className="absolute inset-0 w-full h-full opacity-40 z-10 mix-blend-multiply pointer-events-none" 
               style={{ 
                   backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 50px, rgba(0,0,0,0.2) 50px, rgba(0,0,0,0.2) 53px), repeating-linear-gradient(0deg, transparent, transparent 100px, rgba(0,0,0,0.1) 100px, rgba(0,0,0,0.1) 101px)',
                   backgroundSize: '100% 100%'
               }} 
          />
          
          {/* Desk Gradient (Depth) */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-[#2d1b15]/80 to-[#1a0f0c] z-10" />

          {/* --- DESK ITEMS --- */}
          <div className="relative w-full h-full max-w-7xl mx-auto">
              
              {/* DJ Mixer - Centered on Desk, Block Layout */}
              <div className="absolute bottom-2 md:bottom-4 left-1/2 transform -translate-x-1/2 z-30 w-[95%] max-w-[800px]">
                 <DJMixer params={audioParams} onChange={handleParamChange} />
              </div>

          </div>
      </div>

    </div>
  );
};

export default App;