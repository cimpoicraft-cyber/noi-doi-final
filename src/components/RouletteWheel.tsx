import React from 'react';
import {WHEEL_WEDGES, WheelWedge} from '../data/roulette';

interface Props {
  rotation: number;
  spinning: boolean;
  landedWedge: WheelWedge | null;
  wedges?: WheelWedge[];
  onSpin: () => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createWedgePath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x,
    start.y,
    'A',
    r,
    r,
    0,
    largeArc,
    0,
    end.x,
    end.y,
    'Z',
  ].join(' ');
}

export const RouletteWheel: React.FC<Props> = ({
  rotation,
  spinning,
  landedWedge,
  wedges = WHEEL_WEDGES,
  onSpin,
}) => {
  const count = wedges.length;
  const step = 360 / count;
  const cx = 160;
  const cy = 160;
  const radius = 148;

  return (
    <div className="relative flex flex-col items-center justify-center py-2 select-none">
      {/* Top Pointer */}
      <div className="relative z-20 -mb-3 flex flex-col items-center">
        <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
          <path
            d="M14 26 L4 6 Q14 2 24 6 Z"
            fill="#FDE68A"
            stroke="#070507"
            strokeWidth="2.5"
          />
        </svg>
      </div>

      {/* Wheel Container */}
      <div className="relative w-[280px] h-[280px] sm:w-[310px] sm:h-[310px]">
        {/* Outer gold rim */}
        <div
          className="w-full h-full rounded-full p-1.5 bg-gradient-to-br from-[#FDE68A]/55 via-[#D4AF37]/25 to-[#E11D48]/45 shadow-[0_0_45px_-12px_rgba(225,29,72,0.55)]"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning
              ? 'transform 3.2s cubic-bezier(0.12, 0.85, 0.18, 1)'
              : 'none',
          }}
        >
          <svg
            viewBox="0 0 320 320"
            className="w-full h-full rounded-full overflow-visible"
            aria-label="Ruleta provocărilor"
          >
            <circle cx={cx} cy={cy} r={radius + 3} fill="#070507" />
            {wedges.map((wedge, i) => {
              const startAngle = i * step;
              const endAngle = (i + 1) * step;
              const midAngle = startAngle + step / 2;
              const isSelected = !spinning && landedWedge?.id === wedge.id;

              return (
                <g key={wedge.id}>
                  <path
                    d={createWedgePath(cx, cy, radius, startAngle, endAngle)}
                    fill={wedge.fill}
                    stroke={isSelected ? '#FDE68A' : 'rgba(253,230,138,0.28)'}
                    strokeWidth={isSelected ? 2.5 : 1}
                  />
                  <g
                    transform={`translate(${cx}, ${cy}) rotate(${midAngle})`}
                  >
                    <text
                      x={0}
                      y={-radius * 0.64}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={wedge.textColor}
                      fontSize="11.5"
                      fontWeight="600"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      transform={`rotate(0)`}
                    >
                      {wedge.label}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Center Spin Hub Button */}
        <button
          type="button"
          onClick={onSpin}
          disabled={spinning}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-[72px] h-[72px] rounded-full bg-gradient-to-br from-[#E11D48] to-[#881337] border-[3px] border-[#FDE68A] text-white text-xs font-bold tracking-wide shadow-2xl hover:brightness-110 active:scale-95 transition-all disabled:opacity-80 flex items-center justify-center"
        >
          {spinning ? '...' : 'ÎNVÂRTE'}
        </button>
      </div>
    </div>
  );
};
