import React, { useRef } from 'react';

// Define the structure of our effects state
export interface AudioParams {
    // DYN
    inputGain: number;
    compThreshold: number;
    compRatio: number;
    // TONE
    drive: number;
    clip: number;
    hpf: number; // Treating highpass as tone shaping
    // MOD
    chorus: number;
    phaser: number;
    wobble: number;
    // SPACE
    lpf: number; // Sweep
    delay: number;
    reverb: number;
}

interface DJMixerProps {
  params: AudioParams;
  onChange: (key: keyof AudioParams, value: number) => void;
}

// Configuration for the 4 rack modules
const SECTIONS = [
    {
        id: 'DYN',
        label: 'DYNAMICS',
        color: '#10B981', // Emerald
        controls: [
            { label: 'GAIN', param: 'inputGain' },
            { label: 'THRSH', param: 'compThreshold' },
            { label: 'RATIO', param: 'compRatio' },
        ]
    },
    {
        id: 'TONE',
        label: 'TONE',
        color: '#F59E0B', // Amber
        controls: [
            { label: 'WARM', param: 'drive' },
            { label: 'HARD', param: 'clip' },
            { label: 'HIGHP', param: 'hpf' },
        ]
    },
    {
        id: 'MOD',
        label: 'MODULATION',
        color: '#EC4899', // Pink
        controls: [
            { label: 'CHORUS', param: 'chorus' },
            { label: 'PHASE', param: 'phaser' },
            { label: 'WOBB', param: 'wobble' },
        ]
    },
    {
        id: 'SPACE',
        label: 'SPATIAL',
        color: '#8B5CF6', // Violet
        controls: [
            { label: 'SWEEP', param: 'lpf' },
            { label: 'ECHO', param: 'delay' },
            { label: 'VERB', param: 'reverb' },
        ]
    }
];

export const DJMixer: React.FC<DJMixerProps> = ({ params, onChange }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  const handleTrackClick = (e: React.MouseEvent<SVGGElement>, paramKey: keyof AudioParams) => {
    const svg = svgRef.current;
    if (!svg) return;
    
    const trackHeight = 70; // Height of the slider track
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    
    // Transform screen coordinate to local SVG coordinate
    const ctm = e.currentTarget.getScreenCTM();
    if (!ctm) return;
    const localPt = pt.matrixTransform(ctm.inverse());
    
    // Calculate value (0 at bottom, 1 at top) based on Y position
    // The click is relative to the group, track starts at y=0
    let val = 1 - (localPt.y / trackHeight); 
    
    // Snap to ends
    if (val < 0.05) val = 0;
    if (val > 0.95) val = 1;
    val = Math.max(0, Math.min(1, val));
    
    onChange(paramKey, val);
  };

  const renderFader = (label: string, value: number, x: number, y: number, param: any, color: string) => {
    const trackHeight = 70;
    const thumbY = (1 - value) * trackHeight;
    
    return (
      <g transform={`translate(${x}, ${y})`} key={param}>
         {/* Label */}
         <text x="10" y="-10" textAnchor="middle" fontSize="6" fill="#6B7280" fontFamily="'Press Start 2P', cursive">{label}</text>
         
         {/* Interactive Group */}
         <g className="cursor-pointer hover:brightness-125 transition-all" onClick={(e) => handleTrackClick(e, param)}>
             {/* Transparent Hit Box for easier clicking */}
             <rect x="-10" y="-10" width="40" height={trackHeight + 20} fill="transparent" />
             
             {/* Track Groove */}
             <rect x="8" y="0" width="4" height={trackHeight} fill="#111827" rx="2" stroke="#374151" strokeWidth="1" />
             <line x1="10" y1="2" x2="10" y2={trackHeight - 2} stroke="#1F2937" strokeWidth="1" />
             
             {/* Fader Thumb */}
             <g transform={`translate(0, ${thumbY})`} style={{ transition: 'transform 0.15s cubic-bezier(0.2, 0.8, 0.2, 1)' }}>
                 {/* Thumb Body */}
                 <rect x="-4" y="-5" width="28" height="10" fill="#D1D5DB" stroke="#111" rx="1" strokeWidth="1" />
                 {/* Colored Indicator */}
                 <rect x="-2" y="-3" width="24" height="6" fill={color} opacity="0.9" rx="0.5"/>
                 {/* Grip Texture */}
                 <line x1="10" y1="-3" x2="10" y2="3" stroke="rgba(0,0,0,0.5)" strokeWidth="1" />
             </g>
         </g>
         
         {/* Digital Value Readout Box */}
         <rect x="0" y={trackHeight + 8} width="20" height="10" fill="#0a0a0a" stroke="#333" rx="1" strokeWidth="1"/>
         <text x="10" y={trackHeight + 16} textAnchor="middle" fontSize="5" fill={color} style={{ textShadow: `0 0 5px ${color}` }}>
            {(value * 99).toFixed(0)}
         </text>
      </g>
    );
  };

  // Dimensions
  const width = 740;
  const height = 180;
  const moduleWidth = 180;

  return (
    <div className="relative drop-shadow-[0_20px_50px_rgba(0,0,0,0.8)] select-none transform transition-transform hover:scale-[1.01] duration-500">
      <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="w-full h-full pixel-art">
        
        {/* Main Chassis */}
        <rect x="0" y="0" width={width} height={height} rx="6" fill="#1F2937" stroke="#000" strokeWidth="4" />
        {/* Dark Metallic Texture */}
        <rect x="4" y="4" width={width-8} height={height-8} rx="4" fill="#27272a" />
        
        {/* Main Title / Brand */}
        <text x={width/2} y="18" textAnchor="middle" fontSize="8" fill="#52525b" letterSpacing="4px" opacity="0.5">AUDIO FX RACK UNIT</text>

        {/* Render 4 Sections */}
        {SECTIONS.map((section, sectionIdx) => {
            const xOffset = 10 + (sectionIdx * moduleWidth);
            const yOffset = 25;
            
            return (
                <g key={section.id} transform={`translate(${xOffset}, ${yOffset})`}>
                    {/* Module Panel Background */}
                    <rect x="0" y="0" width={moduleWidth - 10} height={height - 35} rx="2" fill="#18181b" stroke="#3f3f46" strokeWidth="1" />
                    
                    {/* Corner Screws */}
                    <circle cx="6" cy="6" r="2" fill="#3f3f46" stroke="#111" strokeWidth="0.5" />
                    <line x1="4.5" y1="4.5" x2="7.5" y2="7.5" stroke="#111" strokeWidth="0.5" />
                    
                    <circle cx={moduleWidth - 16} cy="6" r="2" fill="#3f3f46" stroke="#111" strokeWidth="0.5" />
                    <line x1={moduleWidth - 17.5} y1="4.5" x2={moduleWidth - 14.5} y2="7.5" stroke="#111" strokeWidth="0.5" />
                    
                    <circle cx="6" cy={height - 41} r="2" fill="#3f3f46" stroke="#111" strokeWidth="0.5" />
                    <line x1="4.5" y1={height - 42.5} x2="7.5" y2={height - 39.5} stroke="#111" strokeWidth="0.5" />
                    
                    <circle cx={moduleWidth - 16} cy={height - 41} r="2" fill="#3f3f46" stroke="#111" strokeWidth="0.5" />
                    <line x1={moduleWidth - 17.5} y1={height - 42.5} x2={moduleWidth - 14.5} y2={height - 39.5} stroke="#111" strokeWidth="0.5" />

                    {/* Section Header Label */}
                    <rect x="15" y="8" width={moduleWidth - 40} height="14" rx="1" fill="#09090b" stroke={section.color} strokeWidth="0.5" opacity="0.8"/>
                    <text x={(moduleWidth - 10) / 2} y="18" textAnchor="middle" fontSize="6" fill={section.color} letterSpacing="1px" fontWeight="bold">{section.label}</text>

                    {/* Sliders Row */}
                    {section.controls.map((ctrl, ctrlIdx) => (
                        renderFader(
                            ctrl.label, 
                            (params as any)[ctrl.param], 
                            20 + (ctrlIdx * 45), 
                            45, 
                            ctrl.param, 
                            section.color
                        )
                    ))}
                </g>
            );
        })}

        {/* Power LED (Cosmetic) */}
        <circle cx={width - 15} cy="12" r="4" fill="#10B981" opacity="0.8">
             <animate attributeName="opacity" values="0.8;1;0.8" dur="2s" repeatCount="indefinite" />
        </circle>
        <text x={width - 25} y="14" fontSize="5" fill="#10B981" textAnchor="end">ON</text>

      </svg>
    </div>
  );
};
