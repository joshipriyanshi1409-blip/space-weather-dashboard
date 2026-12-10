import React, { useState } from 'react';
import { BarChart3, Info } from 'lucide-react';
import { KP_BAR_SAMPLES } from '../data/spaceWeatherData';
import { LiveKpSlot } from '../utils/liveSpaceWeather';
import { lerp } from '../utils/spaceWeatherTimeline';

interface KpIndexChartProps {
  activityMix: number;
  liveSlots?: LiveKpSlot[];
  onInspect?: () => void;
}

export const KpIndexChart: React.FC<KpIndexChartProps> = ({
  activityMix,
  liveSlots,
  onInspect,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const slots: { timeLabel: string; timeIso?: string; kp: number }[] =
    liveSlots !== undefined
      ? liveSlots
      : KP_BAR_SAMPLES.map((s) => ({
          timeLabel: s.timeLabel,
          kp: lerp(s.normalKp, s.elevatedKp, activityMix),
        }));

  const latestKp = slots.length > 0 ? slots[slots.length - 1].kp : null;
  const peakKp = slots.length > 0 ? Math.max(...slots.map((s) => s.kp)) : null;
  const axisLabels = liveSlots !== undefined
    ? Array.from({ length: 8 }, (_, index) => {
        if (slots.length === 0) return '';
        const sampleIndex = Math.round((index / 7) * (slots.length - 1));
        return slots[sampleIndex]?.timeLabel ?? '';
      })
    : ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'];

  return (
    <section
      data-testid="kp-index-chart"
      className="sw-glass-card flex flex-col justify-between rounded-2xl border border-[#4682ff]/40 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <h3 className="text-sm font-semibold tracking-tight text-white">
            Geomagnetic Activity (Kp Index)
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-[#9eb6dc]">
            {hoveredIdx !== null && slots[hoveredIdx]
              ? `Kp ${slots[hoveredIdx].kp.toFixed(1)}`
              : liveSlots !== undefined
              ? latestKp === null || peakKp === null
                ? 'Kp unavailable'
                : `Latest ${latestKp.toFixed(1)} · Peak ${peakKp.toFixed(1)}`
              : `Peak Kp ${(peakKp ?? 0).toFixed(1)}`}
          </span>
          {onInspect && (
            <button
              type="button"
              onClick={onInspect}
              aria-label="Geomagnetic Kp Index details"
              className="cursor-pointer rounded-full p-0.5 text-[#8eaad4] transition-colors hover:bg-white/10 hover:text-white"
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Bar chart area */}
      <div className="mt-3 flex gap-2.5">
        <div className="flex h-[98px] flex-col justify-between pb-4 text-right font-mono text-[10px] text-[#8ea8d2]">
          <span>9</span>
          <span>7</span>
          <span>5</span>
          <span>3</span>
          <span>0</span>
        </div>

        <div className="flex flex-1 flex-col">
          <div className="relative flex h-[84px] items-end gap-[3px] border-b border-l border-[#3e6bb5]/35 px-1.5 pb-[1px]">
            <div className="pointer-events-none absolute inset-x-0 top-[25%] border-t border-white/[0.06]" />
            <div className="pointer-events-none absolute inset-x-0 top-[50%] border-t border-white/[0.06]" />
            <div className="pointer-events-none absolute inset-x-0 top-[75%] border-t border-white/[0.06]" />

            {liveSlots !== undefined && slots.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center font-mono text-[10px] text-[#8ea8d2]">
                No observed Kp samples available
              </div>
            )}
            {slots.map((slot, idx) => {
              const val = slot.kp;
              const pct = Math.max(8, Math.min(100, (val / 9) * 100));
              const barColor =
                val >= 4.7
                  ? 'from-[#ffb347] to-[#f97316] shadow-[0_0_10px_rgba(249,115,22,0.45)]'
                  : val >= 3.5
                  ? 'from-[#fde047] to-[#eab308] shadow-[0_0_8px_rgba(234,179,8,0.3)]'
                  : 'from-[#4ade80] to-[#22c55e]';

              return (
                <button
                  key={idx}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  aria-label={`${slot.timeIso ?? slot.timeLabel ?? `Slot ${idx + 1}`}: Kp ${val.toFixed(1)}`}
                  style={{ height: `${pct}%` }}
                  className={`relative z-10 flex-1 cursor-pointer rounded-t-[2px] bg-gradient-to-b transition-all duration-150 ${barColor} ${
                    hoveredIdx === idx ? 'brightness-125' : ''
                  }`}
                />
              );
            })}
          </div>

          <div className="mt-1 flex justify-between px-1 font-mono text-[10px] text-[#9eb6dc]">
            {axisLabels.map((lbl, idx) => (
              <span key={`${lbl}-${idx}`}>{lbl}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
