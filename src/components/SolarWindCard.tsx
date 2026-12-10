import React from 'react';
import { Info, Wind } from 'lucide-react';
import { SOLAR_WIND_SAMPLES } from '../data/spaceWeatherData';
import { LiveWindSample } from '../utils/liveSpaceWeather';
import { lerp } from '../utils/spaceWeatherTimeline';

interface SolarWindCardProps {
  solarWindSpeed: number | null;
  windStatusLabel?: string;
  activityMix: number;
  isElevated: boolean;
  liveHistory?: LiveWindSample[];
  onInspect?: () => void;
}

export const SolarWindCard: React.FC<SolarWindCardProps> = ({
  solarWindSpeed,
  windStatusLabel,
  activityMix,
  isElevated,
  liveHistory,
  onInspect,
}) => {
  const width = 260;
  const height = 54;

  const series: number[] =
    liveHistory !== undefined
      ? liveHistory.map((s) => s.speed)
      : SOLAR_WIND_SAMPLES.map((s) => lerp(s.normalSpeed, s.elevatedSpeed, activityMix));

  const minS = Math.min(340, ...series) - 25;
  const maxS = Math.max(660, ...series) + 25;
  const range = Math.max(60, maxS - minS);

  const coords = series.map((val, i) => {
    const x = (i / Math.max(1, series.length - 1)) * width;
    const norm = Math.max(0.08, Math.min(0.94, (val - minS) / range));
    const y = height - norm * (height - 10) - 4;
    return { x, y };
  });

  let linePath = coords.length > 0 ? `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}` : '';
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const mx = ((p0.x + p1.x) * 0.5).toFixed(1);
    linePath += ` C ${mx} ${p0.y.toFixed(1)}, ${mx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(
      1
    )} ${p1.y.toFixed(1)}`;
  }

  const areaPath = linePath ? `${linePath} L ${width} ${height} L 0 ${height} Z` : '';
  const badgeText = windStatusLabel ?? (isElevated ? '↑ Elevated' : '→ Steady');

  return (
    <section
      data-testid="solar-wind-card"
      className="sw-glass-card flex flex-col justify-between rounded-2xl border border-[#4682ff]/40 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wind className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <h3 className="text-sm font-semibold tracking-tight text-white">Solar Wind (Speed)</h3>
        </div>

        {onInspect && (
          <button
            type="button"
            onClick={onInspect}
            aria-label="Solar Wind Speed details"
            className="cursor-pointer rounded-full p-0.5 text-[#8eaad4] transition-colors hover:bg-white/10 hover:text-white"
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mt-2 flex items-baseline gap-2.5">
        <div className="font-mono text-2xl font-bold tracking-tight text-white tabular-nums sm:text-[28px]">
          {solarWindSpeed === null ? '—' : solarWindSpeed}
          <span className="ml-1 text-sm font-normal text-[#9eb6dc]">km/s</span>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
            isElevated
              ? 'border-[#36e26b]/55 bg-[#12452b]/65 text-[#66f792]'
              : 'border-sky-400/40 bg-sky-500/15 text-sky-200'
          }`}
        >
          {badgeText}
        </span>
      </div>

      <div className="mt-2">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-[52px] w-full overflow-visible">
          <defs>
            <linearGradient id="solarWindArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isElevated ? '#4ade80' : '#38bdf8'} stopOpacity="0.34" />
              <stop offset="100%" stopColor={isElevated ? '#4ade80' : '#38bdf8'} stopOpacity="0" />
            </linearGradient>
          </defs>
          {linePath ? (
            <>
              <path d={areaPath} fill="url(#solarWindArea)" />
              <path
                d={linePath}
                fill="none"
                stroke={isElevated ? '#4ade80' : '#38bdf8'}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </>
          ) : null}
          {liveHistory !== undefined && liveHistory.length === 0 && (
            <text x="130" y="31" textAnchor="middle" fill="#8ea8d2" fontSize="10">
              No solar-wind samples available
            </text>
          )}
        </svg>
      </div>
    </section>
  );
};
