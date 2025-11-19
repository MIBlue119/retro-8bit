import React, { useMemo } from 'react';
import { RadioChannel } from '../types';

interface PixelRadioProps {
  isOn: boolean;
  volume: number;
  channel: RadioChannel;
  displayText: string;
  onTogglePower: () => void;
  onVolumeChange: (delta: number) => void;
  onChannelChange: (ch: RadioChannel) => void;
}

export const PixelRadio: React.FC<PixelRadioProps> = ({
  isOn,
  volume,
  channel,
  displayText,
  onTogglePower,
  onVolumeChange,
  onChannelChange,
}) => {
  // Volume visualization bars
  const volumeBars = useMemo(() => {
    return Array.from({ length: 10 }).map((_, i) => (
      <rect
        key={i}
        x={i * 8}
        y={isOn && i < volume ? 0 : 4}
        width={6}
        height={isOn && i < volume ? 10 : 6}
        fill={isOn && i < volume ? (i > 7 ? '#EF4444' : '#10B981') : '#374151'}
      />
    ));
  }, [volume, isOn]);

  // Calculate Knob Rotation based on channel
  const knobRotation = useMemo(() => {
    switch (channel) {
      case RadioChannel.NEWS: return -45;
      case RadioChannel.MUSIC: return 0;
      case RadioChannel.STORY: return 45;
      default: return 0;
    }
  }, [channel]);

  const handleTuningClick = () => {
    if (!isOn) return;
    // Cycle: NEWS -> MUSIC -> STORY -> NEWS
    const nextChannel = 
      channel === RadioChannel.NEWS ? RadioChannel.MUSIC :
      channel === RadioChannel.MUSIC ? RadioChannel.STORY :
      RadioChannel.NEWS;
    onChannelChange(nextChannel);
  };

  return (
    <div className="relative flex items-end justify-center">
      {/* Spotlight Logic: A radial gradient overlay that lights up the radio */}
      <div
        className="absolute inset-0 pointer-events-none -z-10 scale-150"
        style={{
          background: `radial-gradient(circle at 50% 60%, rgba(255,255,255,${isOn ? 0.1 : 0.0}) 0%, transparent 60%)`
        }}
      />

      {/* The Radio SVG */}
      <svg
        viewBox="0 0 280 180"
        className="w-[850px] max-w-[90vw] drop-shadow-2xl pixel-art relative z-20"
        style={{ filter: 'drop-shadow(0 30px 30px rgba(0,0,0,0.8))' }}
      >
        {/* --- Antenna --- */}
        <line x1="60" y1="40" x2="60" y2="10" stroke="#9CA3AF" strokeWidth="4" />
        <circle cx="60" cy="10" r="4" fill="#E5E7EB" />

        {/* --- Handle --- */}
        <path d="M 80 40 L 80 20 L 200 20 L 200 40" fill="none" stroke="#4B5563" strokeWidth="12" strokeLinecap="square" />

        {/* --- Main Body --- */}
        {/* Shadow/Depth */}
        <rect x="44" y="44" width="200" height="130" fill="#1F2937" />
        {/* Main Face */}
        <rect x="40" y="40" width="200" height="130" rx="4" fill="#D1D5DB" />
        {/* Inner Face Plate */}
        <rect x="50" y="50" width="180" height="110" rx="2" fill="#F3F4F6" />

        {/* --- Speaker Grid (Left) --- */}
        {/* Moved slightly left to make room for wider display */}
        <g transform="translate(56, 70)">
           <rect x="0" y="0" width="60" height="60" fill="#111827" rx="2"/>
           {/* Grid Pattern */}
           <defs>
             <pattern id="speakerGrid" x="0" y="0" width="4" height="4" patternUnits="userSpaceOnUse">
               <rect x="0" y="0" width="2" height="2" fill="#374151"/>
             </pattern>
           </defs>
           <rect x="2" y="2" width="56" height="56" fill="url(#speakerGrid)" />
           {/* Speaker Pulse Animation if ON and Volume > 0 */}
           {isOn && volume > 0 && (
             <circle cx="30" cy="30" r="15" fill="none" stroke="#4B5563" strokeWidth="2" opacity="0.5">
               <animate attributeName="r" values="15;18;15" dur={`${1.5 - (volume * 0.1)}s`} repeatCount="indefinite" />
               <animate attributeName="opacity" values="0.5;0;0.5" dur={`${1.5 - (volume * 0.1)}s`} repeatCount="indefinite" />
             </circle>
           )}
        </g>

        {/* --- Display Screen (Top Right) --- */}
        {/* Widened width to 105 (was 90) and shifted X left */}
        <g transform="translate(124, 60)">
          <rect x="0" y="0" width="100" height="30" fill="#111827" stroke="#374151" strokeWidth="2" />
          {isOn ? (
             <svg x="2" y="2" width="96" height="26" viewBox="0 0 96 26">
               <rect width="100%" height="100%" fill="#10B981" opacity="0.1" />
               <text
                 x="50%"
                 y="18"
                 textAnchor="middle"
                 fontSize="10"
                 fill="#10B981"
                 fontFamily="'Press Start 2P', cursive"
                 className={displayText.length > 10 ? "animate-marquee" : ""}
               >
                 {displayText}
               </text>
             </svg>
          ) : (
            <rect x="2" y="2" width="96" height="26" fill="#000" />
          )}
        </g>

        {/* --- Controls Area (Bottom Right) --- */}
        
        {/* Rotary Tuning Knob - Centered below display */}
        <g transform="translate(148, 115)">
           <text x="0" y="-24" textAnchor="middle" fontSize="6" fill="#4B5563">TUNING</text>
           
           {/* Tick Marks on Body */}
           <line x1="-18" y1="-18" x2="-22" y2="-22" stroke="#9CA3AF" strokeWidth="2" />
           <line x1="0" y1="-25" x2="0" y2="-29" stroke="#9CA3AF" strokeWidth="2" />
           <line x1="18" y1="-18" x2="22" y2="-22" stroke="#9CA3AF" strokeWidth="2" />

           {/* Knob Body */}
           <g 
             onClick={handleTuningClick}
             className="cursor-pointer hover:brightness-110 transition-transform"
             style={{ 
               transformOrigin: 'center', 
               transformBox: 'fill-box',
               transform: `rotate(${knobRotation}deg)`,
               transition: 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)' // Bouncy retro feel
             }}
           >
              {/* Outer Rim */}
              <circle cx="0" cy="0" r="18" fill="#1F2937" stroke="#111" strokeWidth="1.5" />
              {/* Inner Top Face */}
              <circle cx="0" cy="0" r="14" fill="#374151" />
              {/* Grip Texture (Dotted Ring) */}
              <circle cx="0" cy="0" r="10" fill="none" stroke="#4B5563" strokeWidth="1" strokeDasharray="1 3" />
              
              {/* Indicator Line (Orange) */}
              <rect x="-2" y="-14" width="4" height="8" fill="#F59E0B" rx="1" />
           </g>
        </g>

        {/* Volume Controls - Moved LEFT to stay inside body */}
        <g transform="translate(186, 110)">
           <text x="17" y="-5" fontSize="6" fill="#4B5563" textAnchor="middle">VOL</text>
           {/* Minus */}
           <g onClick={() => isOn && onVolumeChange(-1)} className="cursor-pointer hover:opacity-80">
             <rect width="15" height="15" fill="#D1D5DB" stroke="#6B7280" rx="2" />
             <text x="7.5" y="11" textAnchor="middle" fontSize="10" fill="#1F2937">-</text>
           </g>
           {/* Plus */}
           <g transform="translate(18, 0)" onClick={() => isOn && onVolumeChange(1)} className="cursor-pointer hover:opacity-80">
             <rect width="15" height="15" fill="#D1D5DB" stroke="#6B7280" rx="2" />
             <text x="7.5" y="11" textAnchor="middle" fontSize="10" fill="#1F2937">+</text>
           </g>
        </g>

        {/* Power Button - Moved inside body, to the right of Volume */}
        <g transform="translate(224, 118)" onClick={onTogglePower} className="cursor-pointer hover:opacity-90">
          <circle cx="0" cy="0" r="9" fill="#991B1B" />
          <circle cx="0" cy="0" r="7" fill={isOn ? '#EF4444' : '#B91C1C'} stroke="#7F1D1D" strokeWidth="1.5" />
          <path d="M 0 -3 L 0 2 M 0 -4 L 0 -4" stroke="#7F1D1D" strokeWidth="1.5" strokeLinecap="round" />
          <text x="0" y="16" textAnchor="middle" fontSize="5" fill="#374151">PWR</text>
        </g>

        {/* Volume Indicators (Visual) - Bottom Center */}
        <g transform="translate(124, 145)">
           <text x="-5" y="9" fontSize="6" fill="#4B5563" textAnchor="end">LVL</text>
           {volumeBars}
        </g>
      </svg>

      {/* Reflection on Desk */}
      <div className="absolute bottom-[-10px] w-[600px] h-[40px] bg-black opacity-50 blur-xl rounded-full transform scale-y-50 pointer-events-none z-10"></div>
      {isOn && (
         <div className="absolute bottom-[-15px] w-[550px] h-[30px] bg-teal-500 opacity-10 blur-2xl rounded-full transform scale-y-50 pointer-events-none z-10 animate-pulse"></div>
      )}
    </div>
  );
};