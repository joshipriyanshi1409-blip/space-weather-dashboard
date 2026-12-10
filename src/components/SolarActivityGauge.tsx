import React from 'react';
import { Info, Sun } from 'lucide-react';

interface SolarActivityGaugeProps {
  flareClass: string;
  solarStatus: string;
  gaugeRatio: number;
  isElevated: boolean;
  compact?: boolean;
  onInspect?: () => void;
}

export const SolarActivityGauge: React.FC<SolarActivityGaugeProps> = ({
  flareClass,
  solarStatus,
  gaugeRatio,
  isElevated,
  compact = false,
  onInspect,
}) => {
  // Angle spans PI (left) down to 0 (right) across the top semi-circle
  const clamped = Math.max(0.05, Math.min(0.95, gaugeRatio));
  const angle = Math.PI * (1 - clamped);
  const cx = 110;
  const cy = 104;
  const r = 74;

  const innerX = cx + (r - 12) * Math.cos(angle);
  const innerY = cy - (r - 12) * Math.sin(angle);
  const outerX = cx + (r + 12) * Math.cos(angle);
  const outerY = cy - (r + 12) * Math.sin(angle);

  return (
    <section
      data-testid="solar-activity-card"
      className={`sw-glass-card flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
        isElevated
          ? 'border-[#ff8c28]/55 shadow-[0_0_28px_rgba(255,112,24,0.16)]'
          : 'border-[#4682ff]/40'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sun
            className={`h-4 w-4 ${isElevated ? 'text-[#ffa41b]' : 'text-[#ffd43b]'}`}
            aria-hidden="true"
          />
          <h3 className="text-sm font-semibold tracking-tight text-white">Solar Activity</h3>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`font-mono text-[11px] font-semibold uppercase ${
              isElevated ? 'text-[#ff9c38]' : 'text-[#36e26b]'
            }`}
          >
            {solarStatus}
          </span>
          {onInspect && (
            <button
              type="button"
              onClick={onInspect}
              aria-label="Solar Activity details"
              className="rounded-full p-0.5 text-[#8eaad4] transition-colors hover:bg-white/10 hover:text-white"
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="relative mx-auto mt-1 flex w-full max-w-[225px] flex-col items-center">
        <svg
          viewBox="0 0 220 124"
          className={compact ? 'h-[118px] w-full' : 'h-[104px] w-full sm:h-[112px]'}
          role="img"
          aria-label={`Solar X-ray background gauge showing ${flareClass} (${solarStatus})`}
        >
          <defs>
            <linearGradient id="solarArcGrad" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#22c55e" />
              <stop offset="38%" stopColor="#eab308" />
              <stop offset="72%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
          </defs>

          {/* Subtle dark track */}
          <path
            d="M 36 104 A 74 74 0 0 1 184 104"
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="15"
            strokeLinecap="round"
          />

          {/* Multi-hue green->yellow->orange->red active gauge arc */}
          <path
            d="M 36 104 A 74 74 0 0 1 184 104"
            fill="none"
            stroke="url(#solarArcGrad)"
            strokeWidth="14"
            strokeLinecap="round"
          />

          {/* Crisp radial tick indicator */}
          <line
            x1={innerX}
            y1={innerY}
            x2={outerX}
            y2={outerY}
            stroke="#ffffff"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* Current GOES soft X-ray background class */}
          <text
            x="110"
            y="84"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="26"
            fontWeight="700"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            {flareClass}
          </text>
          <text
            x="110"
            y="102"
            textAnchor="middle"
            fill="#a7bee2"
            fontSize="11.5"
            fontWeight="500"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            X-ray Background
          </text>
        </svg>
      </div>
    </section>
  );
};
