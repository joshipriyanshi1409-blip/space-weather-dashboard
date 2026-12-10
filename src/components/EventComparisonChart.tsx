import React, { useMemo, useState } from 'react';
import { LineChart } from 'lucide-react';
import { KP_BAR_SAMPLES, SOLAR_WIND_SAMPLES } from '../data/spaceWeatherData';
import { LiveKpSlot, LiveWindSample } from '../utils/liveSpaceWeather';
import { lerp } from '../utils/spaceWeatherTimeline';

export interface ChartEvent {
  id: string;
  title: string;
  timestamp: string;
  severity: 'orange' | 'amber' | 'violet';
  /** ISO time for live events; omit for simulated ones that carry a "HH:MM" in `timestamp`. */
  eventTimeIso?: string | null;
}

interface Props {
  useLive: boolean;
  activityMix: number;
  kpSlots: LiveKpSlot[];
  windHistory: LiveWindSample[];
  events: ChartEvent[];
}

interface Pt {
  t: number; // ms since epoch (live) or hours since 00:00 (simulated)
  v: number;
  label: string;
}

const SEV_COLOR: Record<ChartEvent['severity'], string> = {
  orange: '#fb923c',
  amber: '#fbbf24',
  violet: '#c084fc',
};
const SEV_LABEL: Record<ChartEvent['severity'], string> = {
  orange: 'Flare',
  amber: 'CME / alert',
  violet: 'Geomagnetic',
};

const W = 640;
const PAD_L = 38;
const PAD_R = 12;
const PLOT_H = 74;

function hoursFromStamp(ts: string): number | null {
  const m = /(\d{1,2}):(\d{2})/.exec(ts);
  return m ? Number(m[1]) + Number(m[2]) / 60 : null;
}

function fmtTime(t: number, live: boolean) {
  if (!live) {
    const h = Math.floor(t);
    return `${String(h).padStart(2, '0')}:${String(Math.round((t - h) * 60)).padStart(2, '0')}`;
  }
  const d = new Date(t);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(
    d.getUTCMinutes()
  ).padStart(2, '0')}`;
}

export const EventComparisonChart: React.FC<Props> = ({ useLive, activityMix, kpSlots, windHistory, events }) => {
  const [hoverT, setHoverT] = useState<number | null>(null);

  const { kp, wind, events: marks, t0, t1 } = useMemo(() => {
    let kp: Pt[];
    let wind: Pt[];
    let marks: (ChartEvent & { t: number | null })[];
    if (useLive) {
      kp = kpSlots.map((s) => ({ t: Date.parse(s.timeIso), v: s.kp, label: s.timeLabel }));
      wind = windHistory.map((s) => ({ t: Date.parse(s.timeIso), v: s.speed, label: s.timeLabel }));
      marks = events.map((e) => ({ ...e, t: e.eventTimeIso ? Date.parse(e.eventTimeIso) : null }));
    } else {
      kp = KP_BAR_SAMPLES.map((s, i) => ({
        t: (i / (KP_BAR_SAMPLES.length - 1)) * 23,
        v: lerp(s.normalKp, s.elevatedKp, activityMix),
        label: '',
      }));
      wind = SOLAR_WIND_SAMPLES.map((s, i) => ({
        t: i * 3,
        v: lerp(s.normalSpeed, s.elevatedSpeed, activityMix),
        label: s.timeLabel,
      }));
      marks = events.map((e) => ({ ...e, t: hoursFromStamp(e.timestamp) }));
    }
    kp = kp.filter((p) => Number.isFinite(p.t) && Number.isFinite(p.v)).sort((a, b) => a.t - b.t);
    wind = wind.filter((p) => Number.isFinite(p.t) && Number.isFinite(p.v)).sort((a, b) => a.t - b.t);
    const all = [...kp, ...wind].map((p) => p.t);
    const t0 = all.length ? Math.min(...all) : 0;
    const t1 = all.length ? Math.max(...all) : 1;
    return { kp, wind, events: marks, t0, t1: t1 === t0 ? t0 + 1 : t1 };
  }, [useLive, activityMix, kpSlots, windHistory, events]);

  const x = (t: number) => PAD_L + ((t - t0) / (t1 - t0)) * (W - PAD_L - PAD_R);
  const inWindow = (t: number | null): t is number => t !== null && Number.isFinite(t) && t >= t0 && t <= t1;
  const visibleMarks = marks.filter((m) => inWindow(m.t));
  const hiddenMarks = marks.filter((m) => !inWindow(m.t));

  const nearest = (pts: Pt[], t: number) =>
    pts.length ? pts.reduce((best, p) => (Math.abs(p.t - t) < Math.abs(best.t - t) ? p : best)) : null;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const clamped = Math.max(PAD_L, Math.min(W - PAD_R, px));
    setHoverT(t0 + ((clamped - PAD_L) / (W - PAD_L - PAD_R)) * (t1 - t0));
  };

  const panel = (
    pts: Pt[],
    opts: { name: string; unit: string; min: number; max: number; ticks: number[]; color: string; top: number }
  ) => {
    const y = (v: number) => opts.top + PLOT_H - ((v - opts.min) / (opts.max - opts.min)) * PLOT_H;
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
    const area = pts.length
      ? `${line} L${x(pts[pts.length - 1].t).toFixed(1)},${y(opts.min)} L${x(pts[0].t).toFixed(1)},${y(opts.min)} Z`
      : '';
    const hp = hoverT !== null ? nearest(pts, hoverT) : null;
    return (
      <g key={opts.name}>
        <text x={PAD_L} y={opts.top - 6} fontSize="10.5" fill="#c4d6f0" fontWeight="600">
          {opts.name} <tspan fill="#8ea8d2" fontWeight="400">({opts.unit})</tspan>
        </text>
        {opts.ticks.map((tv) => (
          <g key={tv}>
            <line x1={PAD_L} x2={W - PAD_R} y1={y(tv)} y2={y(tv)} stroke="#ffffff" strokeOpacity="0.07" />
            <text x={PAD_L - 6} y={y(tv) + 3} fontSize="9.5" textAnchor="end" fill="#8ea8d2" fontFamily="monospace">
              {tv}
            </text>
          </g>
        ))}
        {pts.length === 0 ? (
          <text x={W / 2} y={opts.top + PLOT_H / 2} fontSize="11" textAnchor="middle" fill="#8ea8d2">
            No samples available
          </text>
        ) : (
          <>
            <path d={area} fill={opts.color} fillOpacity="0.12" />
            <path d={line} fill="none" stroke={opts.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          </>
        )}
        {hp && (
          <circle cx={x(hp.t)} cy={y(hp.v)} r="4" fill={opts.color} stroke="#040c1f" strokeWidth="2" />
        )}
      </g>
    );
  };

  const kpTop = 28;
  const windTop = kpTop + PLOT_H + 46;
  const H = windTop + PLOT_H + 26;

  const windVals = wind.map((p) => p.v);
  const wMin = windVals.length ? Math.floor(Math.min(...windVals) / 100) * 100 : 300;
  const wMax = windVals.length ? Math.max(wMin + 100, Math.ceil(Math.max(...windVals) / 100) * 100) : 700;
  const wTicks = Array.from(new Set([wMin, Math.round((wMin + wMax) / 2 / 50) * 50, wMax]));

  const hk = hoverT !== null ? nearest(kp, hoverT) : null;
  const hw = hoverT !== null ? nearest(wind, hoverT) : null;

  const axisTicks = Array.from({ length: 5 }, (_, i) => t0 + ((t1 - t0) * i) / 4);

  return (
    <section
      data-testid="event-comparison-chart"
      className="rounded-xl border border-[#4682ff]/35 bg-[#051129]/65 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <LineChart className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <h3 className="text-sm font-semibold tracking-tight text-white">
            Recent events compared over time
          </h3>
        </div>
        <span className="font-mono text-[11px] text-[#9eb6dc]" aria-live="polite">
          {hoverT === null
            ? useLive
              ? 'Live observations · UTC'
              : 'Simulated sample · UTC hours'
            : `${fmtTime(hoverT, useLive)}${hk ? ` · Kp ${hk.v.toFixed(1)}` : ''}${
                hw ? ` · ${Math.round(hw.v)} km/s` : ''
              }`}
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-[#8eaad4]">
        Both lines share one time axis. Each dot at the top marks an event, so you can see whether
        geomagnetic activity and solar wind changed around it. Move over the chart to read values.
      </p>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Kp index and solar wind speed over time with recent solar events marked"
        className="mt-2 block h-auto w-full touch-pan-y"
        onPointerMove={onMove}
        onPointerLeave={() => setHoverT(null)}
      >
        {panel(kp, { name: 'Kp index', unit: '0–9', min: 0, max: 9, ticks: [0, 3, 5, 9], color: '#38bdf8', top: kpTop })}
        {panel(wind, { name: 'Solar wind speed', unit: 'km/s', min: wMin, max: wMax, ticks: wTicks, color: '#a78bfa', top: windTop })}

        {/* Event markers span both panels */}
        {visibleMarks.map((m) => (
          <g key={m.id}>
            <line
              x1={x(m.t as number)}
              x2={x(m.t as number)}
              y1={14}
              y2={windTop + PLOT_H}
              stroke={SEV_COLOR[m.severity]}
              strokeOpacity="0.6"
              strokeDasharray="3 3"
            />
            <circle cx={x(m.t as number)} cy={14} r="5" fill={SEV_COLOR[m.severity]} stroke="#040c1f" strokeWidth="2">
              <title>{`${m.title} · ${m.timestamp}`}</title>
            </circle>
          </g>
        ))}

        {hoverT !== null && (
          <line x1={x(hoverT)} x2={x(hoverT)} y1={kpTop} y2={windTop + PLOT_H} stroke="#e2edff" strokeOpacity="0.45" />
        )}

        {axisTicks.map((t, i) => (
          <text
            key={i}
            x={x(t)}
            y={H - 6}
            fontSize="9.5"
            fill="#8ea8d2"
            fontFamily="monospace"
            textAnchor={i === 0 ? 'start' : i === axisTicks.length - 1 ? 'end' : 'middle'}
          >
            {fmtTime(t, useLive)}
          </text>
        ))}
      </svg>

      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#c4d6f0]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-[#38bdf8]" aria-hidden="true" /> Kp index
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-[#a78bfa]" aria-hidden="true" /> Solar wind speed
        </span>
        {(['orange', 'amber', 'violet'] as const).map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: SEV_COLOR[s] }} aria-hidden="true" />
            {SEV_LABEL[s]} event
          </span>
        ))}
      </div>

      <ul className="mt-3 space-y-1">
        {marks.length === 0 && (
          <li className="text-xs text-[#9eb6dc]">No recent events available to mark.</li>
        )}
        {marks.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-2 text-xs">
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: SEV_COLOR[m.severity] }} aria-hidden="true" />
              <span className="truncate text-[#e6f0ff]">{m.title}</span>
            </span>
            <span className="shrink-0 font-mono text-[11px] text-[#9eb6dc]">
              {m.timestamp}
              {hiddenMarks.includes(m) ? ' · outside chart range' : ''}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};
