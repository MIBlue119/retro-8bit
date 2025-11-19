import React from 'react';

interface DiscoLightsProps {
  isOn: boolean;
}

export const DiscoLights: React.FC<DiscoLightsProps> = ({ isOn }) => {
  if (!isOn) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden mix-blend-plus-lighter">
      {/* Ceiling source glow */}
      <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-96 h-64 bg-purple-900 blur-[100px] opacity-40" />

      {/* Rotating Beams 1 */}
      <div className="absolute top-[-30%] left-[-20%] w-[140%] h-[140%] animate-spin-slow opacity-20 mix-blend-screen">
        <div
          className="w-full h-full"
          style={{
            background: 'conic-gradient(from 0deg, transparent 0deg, transparent 20deg, rgba(255, 0, 0, 0.3) 40deg, transparent 60deg, transparent 120deg, rgba(0, 255, 0, 0.3) 140deg, transparent 160deg, transparent 240deg, rgba(0, 0, 255, 0.3) 260deg, transparent 280deg)',
          }}
        />
      </div>

      {/* Rotating Beams 2 (Reverse) */}
      <div className="absolute top-[-30%] left-[-20%] w-[140%] h-[140%] animate-spin-reverse opacity-20 mix-blend-screen">
         <div
          className="w-full h-full"
          style={{
            background: 'conic-gradient(from 180deg, transparent 0deg, transparent 10deg, rgba(255, 255, 0, 0.2) 30deg, transparent 50deg, transparent 180deg, rgba(0, 255, 255, 0.2) 200deg, transparent 220deg, transparent 300deg, rgba(255, 0, 255, 0.2) 320deg, transparent 340deg)',
          }}
        />
      </div>
    </div>
  );
};