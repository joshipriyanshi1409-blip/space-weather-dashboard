import React, { useEffect, useMemo, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { GlossaryText } from './GlossaryText';

/* Soft, low-glare accent used across the classroom (replaces the bright sky blue). */
const SOFT = '#9fb6dc';
const SOFT_DIM = '#6f8bb8';

interface Part {
  id: string;
  name: string;
  text: string;
  fact: string;
}

const PARTS: Part[] = [
  {
    id: 'sun',
    name: 'The Sun',
    text: 'Our star is a giant ball of hot gas with a tangled magnetic field. Where that field is strongest, cooler, darker sunspots appear in an active region.',
    fact: 'From the inside out: core, radiative zone, convective zone, the visible surface (photosphere), the chromosphere and the corona. Activity rises and falls in a cycle of about 11 years.',
  },
  {
    id: 'flare',
    name: 'Solar flare',
    text: 'A solar flare is a flash of light and X-rays that appears when twisted magnetic fields snap and release energy. The loop in the picture is hot gas trapped along those fields.',
    fact: 'Flare light takes about 8 minutes to reach Earth, so radio blackouts start with almost no warning. Classes run A, B, C, M, X, each 10× stronger.',
  },
  {
    id: 'wind',
    name: 'Solar wind',
    text: 'The solar wind is a never-ending stream of charged particles flowing away from the Sun in every direction.',
    fact: 'It usually moves at 300–800 km/s and needs roughly 2–4 days to cross to Earth. Watch the dots speed up as you raise the activity level.',
  },
  {
    id: 'cme',
    name: 'Coronal mass ejection',
    text: 'A CME is a giant bubble of magnetised gas launched into space. If it is aimed at Earth it can trigger a geomagnetic storm.',
    fact: 'It arrives 1–3 days after the eruption — much later than the flare’s light. Switch to “Storm” to launch one.',
  },
  {
    id: 'l1',
    name: 'L1 lookout',
    text: 'Spacecraft at the L1 point, such as DSCOVR and India’s Aditya-L1, watch the solar wind just before it hits Earth.',
    fact: 'L1 is about 1.5 million km from Earth and gives roughly 15–60 minutes of warning. (Not to scale in this picture!)',
  },
  {
    id: 'bow',
    name: 'Bow shock & magnetosphere',
    text: 'Earth’s magnetic bubble, the magnetosphere, deflects the solar wind. The bow shock is where the wind first slams on the brakes.',
    fact: 'During storms the Sun-facing side of the bubble is squeezed closer to Earth — watch it move as you change the level.',
  },
  {
    id: 'aurora',
    name: 'Earth & aurora',
    text: 'Some particles are funnelled along magnetic field lines toward the poles. They hit the atmosphere and make an aurora glow.',
    fact: 'The stronger the geomagnetic storm, the further from the poles you can see auroras.',
  },
];

interface Level {
  label: 'Calm' | 'Active' | 'Storm';
  particles: number;
  dur: number;
  flare: number;
  cme: boolean;
  glow: number;
  squeeze: number;
  kp: string;
  g: string;
  flareClass: string;
  wind: string;
  aurora: string;
  tryThis: string;
  impacts: { label: string; status: string; note: string; tone: 'ok' | 'warn' | 'bad' }[];
}

const LEVELS: Level[] = [
  {
    label: 'Calm',
    particles: 7,
    dur: 8,
    flare: 0.5,
    cme: false,
    glow: 0.3,
    squeeze: 0,
    kp: '0–2',
    g: 'G0',
    flareClass: 'A–C',
    wind: '~350 km/s',
    aurora: 'Only near the poles (above about 65° latitude)',
    tryThis: 'Compare this with “Storm”: notice how far back the bow shock sits.',
    impacts: [
      { label: 'Satellites', status: 'Normal', note: 'No extra drag or charging', tone: 'ok' },
      { label: 'GPS', status: 'Normal', note: 'Signals steady', tone: 'ok' },
      { label: 'HF radio', status: 'Normal', note: 'No blackouts', tone: 'ok' },
      { label: 'Power grid', status: 'Normal', note: 'No extra currents', tone: 'ok' },
    ],
  },
  {
    label: 'Active',
    particles: 12,
    dur: 5.5,
    flare: 1,
    cme: false,
    glow: 0.65,
    squeeze: 0.5,
    kp: '4–5',
    g: 'G1',
    flareClass: 'M',
    wind: '~500 km/s',
    aurora: 'Visible from high latitudes (about 60°), e.g. northern Scandinavia, Alaska',
    tryThis: 'Open the “Solar flare” card and look at the flare loop growing.',
    impacts: [
      { label: 'Satellites', status: 'Minor', note: 'Slightly more drag', tone: 'warn' },
      { label: 'GPS', status: 'Mostly normal', note: 'Small errors possible at high latitudes', tone: 'ok' },
      { label: 'HF radio', status: 'Brief fades', note: 'Sunlit side, near poles', tone: 'warn' },
      { label: 'Power grid', status: 'Weak fluctuations', note: 'Usually harmless', tone: 'ok' },
    ],
  },
  {
    label: 'Storm',
    particles: 20,
    dur: 3.4,
    flare: 1.6,
    cme: true,
    glow: 1,
    squeeze: 1,
    kp: '7–8',
    g: 'G3',
    flareClass: 'X',
    wind: '700+ km/s',
    aurora: 'Can reach mid-latitudes (about 50°), far south of the usual zone',
    tryThis: 'Tap “Bow shock & magnetosphere” — the shield is pushed in and the CME is on its way.',
    impacts: [
      { label: 'Satellites', status: 'Drag & charging', note: 'Orbit boosts may be needed', tone: 'bad' },
      { label: 'GPS', status: 'Degraded', note: 'Position drift, brief loss of lock', tone: 'bad' },
      { label: 'HF radio', status: 'Blackouts', note: 'Wide areas on the sunlit side', tone: 'bad' },
      { label: 'Power grid', status: 'Voltage alarms', note: 'Operators take precautions', tone: 'warn' },
    ],
  },
];

interface Step {
  time: string;
  title: string;
  text: string;
}

const JOURNEY: Step[] = [
  { time: '0 min', title: 'Eruption', text: 'A flare and a CME leave an active region on the Sun almost together.' },
  { time: '≈ 8 min', title: 'Flare light arrives', text: 'X-rays and light cross 150 million km at light speed. HF radio on the sunlit side of Earth can black out right away.' },
  { time: '≈ 20 min – hours', title: 'Fast particles', text: 'The fastest charged particles follow. They are a concern for satellites and astronauts.' },
  { time: '≈ 15 – 60 min before impact', title: 'L1 sees it coming', text: 'Spacecraft at L1 measure the CME’s speed and magnetic field, giving a short but valuable warning.' },
  { time: '1 – 3 days', title: 'CME arrives', text: 'The magnetised cloud hits Earth’s magnetosphere. If its field points south (negative Bz), a geomagnetic storm and bright auroras can follow.' },
];

const toneClass = {
  ok: 'text-[#8fd0ab]',
  warn: 'text-[#e6c27a]',
  bad: 'text-[#e8a07a]',
} as const;

export const SunEarthExplorer: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const [level, setLevel] = useState<0 | 1 | 2>(1);
  const [selected, setSelected] = useState<string>('sun');
  const [step, setStep] = useState<number>(0);
  const [playing, setPlaying] = useState(false);
  const L = LEVELS[level];
  const part = PARTS.find((p) => p.id === selected) ?? PARTS[0];

  useEffect(() => {
    if (!playing) return;
    if (step >= JOURNEY.length - 1) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setStep((s) => s + 1), reducedMotion ? 900 : 1700);
    return () => window.clearTimeout(id);
  }, [playing, step, reducedMotion]);

  const particles = useMemo(
    () =>
      Array.from({ length: L.particles }, (_, i) => ({
        y: 36 + ((i * 97) % 250),
        delay: -((i * 0.73) % L.dur),
        r: 1.6 + (i % 3) * 0.5,
      })),
    [L.particles, L.dur]
  );

  const ring = (id: string) =>
    selected === id
      ? { stroke: SOFT, strokeOpacity: 0.8, strokeWidth: 1.5, strokeDasharray: '2 5', strokeLinecap: 'round' as const }
      : { stroke: 'transparent', strokeWidth: 1 };

  const hotspot = (id: string, label: string, children: React.ReactNode) => (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={selected === id}
      onClick={() => setSelected(id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setSelected(id);
        }
      }}
      className="cursor-pointer outline-none"
    >
      {children}
    </g>
  );

  const noseX = 630 - 22 * L.squeeze;
  const bowX = 584 - 26 * L.squeeze;

  return (
    <div className="mt-4" data-testid="explorer">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[#aabbd6]">Tap any part of the picture to learn about it, then change how active the Sun is.</p>
        <div
          role="radiogroup"
          aria-label="Solar activity level"
          className="inline-flex rounded-lg border border-[#5d79a8]/40 bg-[#0a1428]/80 p-0.5 font-mono text-[11px]"
        >
          {LEVELS.map((l, i) => (
            <button
              key={l.label}
              type="button"
              role="radio"
              aria-checked={level === i}
              onClick={() => setLevel(i as 0 | 1 | 2)}
              className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
                level === i
                  ? i === 2
                    ? 'bg-[#6a3b22]/70 text-[#f1c9a8]'
                    : i === 1
                    ? 'bg-[#2c4170]/70 text-[#d6e2f7]'
                    : 'bg-[#23483a]/70 text-[#bfe3cf]'
                  : 'text-[#93a8cc] hover:text-white'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <svg
        data-testid="sun-earth-diagram"
        viewBox="0 0 760 320"
        role="group"
        aria-label="Diagram of the Sun, solar wind, L1 point and Earth's magnetic shield (not to scale)"
        className="mt-3 block h-auto w-full rounded-xl border border-[#5d79a8]/30 bg-[#04070f]"
      >
        <defs>
          <radialGradient id="ex-sun" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#fff0b8" />
            <stop offset="0.55" stopColor="#ffbf47" />
            <stop offset="0.85" stopColor="#ee7a22" />
            <stop offset="1" stopColor="#b1400f" />
          </radialGradient>
          <radialGradient id="ex-corona" cx="50%" cy="50%" r="50%">
            <stop offset="0.45" stopColor="#ffb347" stopOpacity="0.5" />
            <stop offset="1" stopColor="#ff8a1f" stopOpacity="0" />
          </radialGradient>
          <filter id="ex-gran" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="3" seed="4" result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.15  0 0 0 0 0.02  1.8 0 0 0 -0.7" result="spots" />
            <feComposite in="spots" in2="SourceAlpha" operator="in" result="clip" />
            <feMerge>
              <feMergeNode in="SourceGraphic" />
              <feMergeNode in="clip" />
            </feMerge>
          </filter>
          <radialGradient id="ex-ocean" cx="35%" cy="35%" r="80%">
            <stop offset="0" stopColor="#5b8fd1" />
            <stop offset="0.6" stopColor="#2a5aa6" />
            <stop offset="1" stopColor="#102a5c" />
          </radialGradient>
          <filter id="ex-land" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.028 0.036" numOctaves="4" seed="9" result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.55  0 0 0 0 0.3  9 0 0 0 -4.4" result="land" />
            <feComposite in="land" in2="SourceAlpha" operator="in" />
          </filter>
          <filter id="ex-cloud" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.018 0.05" numOctaves="3" seed="3" result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  4 0 0 0 -1.8" result="c" />
            <feComposite in="c" in2="SourceAlpha" operator="in" />
          </filter>
          <linearGradient id="ex-night" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0.35" stopColor="#02050d" stopOpacity="0" />
            <stop offset="1" stopColor="#02050d" stopOpacity="0.8" />
          </linearGradient>
          <radialGradient id="ex-atmo" cx="50%" cy="50%" r="50%">
            <stop offset="0.82" stopColor="#8db4e8" stopOpacity="0" />
            <stop offset="0.93" stopColor="#8db4e8" stopOpacity="0.35" />
            <stop offset="1" stopColor="#8db4e8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ex-cme" cx="35%" cy="50%" r="65%">
            <stop offset="0" stopColor="#f08a45" stopOpacity="0.04" />
            <stop offset="0.8" stopColor="#f08a45" stopOpacity="0.28" />
            <stop offset="1" stopColor="#f08a45" stopOpacity="0.5" />
          </radialGradient>
          <clipPath id="ex-earth-clip">
            <circle cx="690" cy="165" r="30" />
          </clipPath>
        </defs>

        {/* stars */}
        {Array.from({ length: 36 }, (_, i) => (
          <circle key={i} cx={(i * 211) % 760} cy={(i * 137) % 320} r={i % 5 === 0 ? 1.2 : 0.7} fill="#cfdcf2" opacity="0.4" />
        ))}

        {/* solar wind particles */}
        <g aria-hidden="true" pointerEvents="none">
          {particles.map((p, i) => (
            <circle key={`${level}-${i}`} cy={p.y} r={p.r} fill="#c4d4ec" opacity="0.7" cx={150}>
              {!reducedMotion ? (
                <animate attributeName="cx" from="150" to="580" dur={`${L.dur}s`} begin={`${p.delay}s`} repeatCount="indefinite" />
              ) : (
                <set attributeName="cx" to={String(180 + ((i * 53) % 380))} />
              )}
            </circle>
          ))}
        </g>

        {/* CME */}
        {L.cme && (
          <g aria-hidden="true" pointerEvents="none">
            <ellipse cy="165" rx="52" ry="84" fill="url(#ex-cme)" stroke="#f0a070" strokeOpacity="0.45" strokeDasharray="3 5" cx={190}>
              {!reducedMotion ? (
                <animate attributeName="cx" from="170" to="500" dur="8s" repeatCount="indefinite" />
              ) : (
                <set attributeName="cx" to="320" />
              )}
            </ellipse>
          </g>
        )}

        {/* Sun */}
        {hotspot(
          'sun',
          'The Sun',
          <>
            <circle cx="86" cy="165" r="132" fill="url(#ex-corona)" opacity={0.45 + 0.4 * L.glow} />
            <g aria-hidden="true">
              {Array.from({ length: 16 }, (_, i) => {
                const a = (i / 16) * Math.PI * 2;
                const r1 = 76;
                const r2 = 88 + ((i * 7) % 5) * 3 + 6 * L.glow;
                return (
                  <line
                    key={i}
                    x1={86 + Math.cos(a) * r1}
                    y1={165 + Math.sin(a) * r1}
                    x2={86 + Math.cos(a) * r2}
                    y2={165 + Math.sin(a) * r2}
                    stroke="#ffcf7a"
                    strokeOpacity="0.1"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
            <circle cx="86" cy="165" r="72" fill="url(#ex-sun)" filter="url(#ex-gran)" />
            {/* sunspot group with penumbra */}
            <ellipse cx="64" cy="140" rx="12" ry="8" fill="#a8480f" opacity="0.7" />
            <ellipse cx="64" cy="140" rx="6" ry="4" fill="#3b1405" />
            <ellipse cx="82" cy="146" rx="6" ry="4.5" fill="#a8480f" opacity="0.7" />
            <ellipse cx="82" cy="146" rx="3" ry="2.2" fill="#3b1405" />
            <ellipse cx="74" cy="196" rx="8" ry="5.5" fill="#a8480f" opacity="0.6" />
            <ellipse cx="74" cy="196" rx="4" ry="2.6" fill="#3b1405" />
            <circle className="ring" cx="86" cy="165" r="80" fill="transparent" {...ring('sun')} />
          </>
        )}

        {/* Flare / prominence loop */}
        {hotspot(
          'flare',
          'Solar flare',
          <>
            <path
              d={`M118 118 C 114 ${118 - 56 * L.flare}, ${170 + 26 * L.flare} ${112 - 42 * L.flare}, 150 168`}
              fill="none"
              stroke="#ff9d3a"
              strokeOpacity="0.55"
              strokeWidth="11"
              strokeLinecap="round"
            />
            <path
              d={`M118 118 C 114 ${118 - 56 * L.flare}, ${170 + 26 * L.flare} ${112 - 42 * L.flare}, 150 168`}
              fill="none"
              stroke="#ffe08a"
              strokeWidth="4"
              strokeLinecap="round"
            >
              {!reducedMotion && <animate attributeName="opacity" values="0.6;1;0.6" dur="2.6s" repeatCount="indefinite" />}
            </path>
            <circle cx="132" cy="140" r={5 + 4 * L.flare} fill="#fff6d0" opacity="0.8">
              {!reducedMotion && <animate attributeName="opacity" values="0.3;0.9;0.3" dur="2.6s" repeatCount="indefinite" />}
            </circle>
            <circle className="ring" cx="140" cy="115" r="46" fill="transparent" {...ring('flare')} />
            <text x="170" y="22" fontSize="11" fill="#e9c98f" textAnchor="middle">solar flare</text>
          </>
        )}

        {/* CME label */}
        {hotspot(
          'cme',
          'Coronal mass ejection',
          <>
            <rect className="ring" x="228" y="42" width="150" height="40" rx="10" fill="#1d130c" fillOpacity={L.cme ? 0.75 : 0.4} {...ring('cme')} />
            <text x="303" y="60" fontSize="12" fill="#f0cfb0" textAnchor="middle" fontWeight="600">CME</text>
            <text x="303" y="74" fontSize="10" fill="#b99a80" textAnchor="middle">{L.cme ? 'launched · 1–3 days' : 'none right now'}</text>
          </>
        )}

        {/* Solar wind label */}
        {hotspot(
          'wind',
          'Solar wind',
          <>
            <rect className="ring" x="228" y="246" width="150" height="48" rx="10" fill="#0d1830" fillOpacity="0.7" {...ring('wind')} />
            <text x="303" y="267" fontSize="12" fill="#d3deef" textAnchor="middle" fontWeight="600">Solar wind</text>
            <text x="303" y="284" fontSize="10.5" fill="#8fa3c4" textAnchor="middle">{L.wind}</text>
          </>
        )}

        {/* L1 spacecraft */}
        {hotspot(
          'l1',
          'L1 lookout point',
          <>
            <g transform="translate(470 165)">
              <rect x="-22" y="-5" width="14" height="10" fill="#4f6fa8" stroke="#a9bfe3" strokeWidth="0.6" />
              <rect x="8" y="-5" width="14" height="10" fill="#4f6fa8" stroke="#a9bfe3" strokeWidth="0.6" />
              <line x1="-8" y1="0" x2="8" y2="0" stroke="#a9bfe3" />
              <rect x="-8" y="-8" width="16" height="16" rx="2" fill="#d7dde8" stroke="#8fa3c4" />
              <circle cx="0" cy="0" r="3" fill="#6f8bb8" />
            </g>
            <circle className="ring" cx="470" cy="165" r="32" fill="transparent" {...ring('l1')} />
            <text x="470" y="218" fontSize="11" fill="#d3deef" textAnchor="middle" fontWeight="600">L1</text>
            <text x="470" y="231" fontSize="9.5" fill="#8fa3c4" textAnchor="middle">lookout</text>
          </>
        )}

        {/* Bow shock + magnetosphere */}
        {hotspot(
          'bow',
          'Bow shock and magnetosphere',
          <>
            <path d={`M 604 48 Q ${bowX} 165 604 282`} fill="none" stroke="transparent" strokeWidth="22" pointerEvents="stroke" />
            <path d={`M 604 48 Q ${bowX} 165 604 282`} fill="none" stroke={SOFT} strokeOpacity="0.6" strokeWidth="2" strokeDasharray="6 5" pointerEvents="none">
              {!reducedMotion && <animate attributeName="stroke-dashoffset" from="0" to="-22" dur="1.8s" repeatCount="indefinite" />}
            </path>
            <path
              d={`M ${noseX} 165 C ${noseX} 105, 660 72, 760 62 L 760 268 C 660 258, ${noseX} 225, ${noseX} 165 Z`}
              fill={SOFT}
              fillOpacity="0.07"
              stroke={SOFT}
              strokeOpacity="0.55"
              strokeWidth="1.4"
            />
            {/* dipole field lines */}
            <g fill="none" stroke={SOFT} strokeOpacity="0.28" strokeWidth="1">
              <path d={`M 690 135 C 690 95, ${noseX + 10} 105, ${noseX + 6} 165 C ${noseX + 10} 225, 690 235, 690 195`} />
              <path d={`M 690 135 C 700 82, 740 88, 760 90`} />
              <path d={`M 690 195 C 700 248, 740 242, 760 240`} />
            </g>
            <rect className="ring" pointerEvents="none" x={bowX - 18} y="34" width={760 - bowX + 18} height="262" rx="18" fill="none" {...ring('bow')} />
            <text x="590" y="26" fontSize="10.5" fill="#a9bcd9" textAnchor="middle">bow shock</text>
            <text x="722" y="46" fontSize="10.5" fill="#a9bcd9" textAnchor="middle">magnetosphere</text>
          </>
        )}

        {/* Earth + aurora */}
        {hotspot(
          'aurora',
          'Earth and aurora',
          <>
            <circle cx="690" cy="165" r="30" fill="url(#ex-ocean)" />
            <g clipPath="url(#ex-earth-clip)">
              <circle cx="690" cy="165" r="30" fill="#fff" filter="url(#ex-land)" />
              <circle cx="690" cy="165" r="30" fill="#fff" opacity="0.5" filter="url(#ex-cloud)" />
              <rect x="660" y="135" width="60" height="60" fill="url(#ex-night)" />
            </g>
            <circle cx="690" cy="165" r="34" fill="url(#ex-atmo)" />
            {/* aurora ovals around both poles, on the night side */}
            <ellipse cx="696" cy="139" rx={9 + 3 * L.glow} ry="2.6" fill="#7fd6ab" opacity={0.25 + 0.6 * L.glow}>
              {!reducedMotion && <animate attributeName="opacity" values={`${0.2 + 0.3 * L.glow};${0.35 + 0.6 * L.glow};${0.2 + 0.3 * L.glow}`} dur="3.2s" repeatCount="indefinite" />}
            </ellipse>
            <ellipse cx="696" cy="191" rx={9 + 3 * L.glow} ry="2.6" fill="#7fd6ab" opacity={0.25 + 0.6 * L.glow} />
            <circle className="ring" cx="690" cy="165" r="42" fill="transparent" {...ring('aurora')} />
            <text x="690" y="224" fontSize="11" fill="#d3deef" textAnchor="middle" fontWeight="600">Earth</text>
          </>
        )}

        <text x="12" y="310" fontSize="9.5" fill="#6d82a8">Not to scale · the real Sun–Earth distance is about 150 million km</text>
      </svg>

      <div
        data-testid="diagram-explainer"
        aria-live="polite"
        className="mt-3 rounded-xl border border-[#5d79a8]/35 bg-[#08101f]/75 p-3.5"
      >
        <div className="font-mono text-[10px] uppercase tracking-wider text-[#9fb6dc]">{part.name}</div>
        <p className="mt-1 text-sm leading-relaxed text-[#e1e9f6]">
          <GlossaryText text={part.text} />
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-[#9aadcc]">
          <span className="font-semibold text-[#c3d3ee]">Good to know: </span>
          <GlossaryText text={part.fact} />
        </p>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {PARTS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelected(p.id)}
            className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] transition-colors ${
              selected === p.id
                ? 'border-[#8aa3cf]/70 bg-[#27395f]/70 text-white'
                : 'border-[#5d79a8]/35 text-[#a3b6d5] hover:bg-white/5 hover:text-white'
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Readouts for the chosen level */}
      <section data-testid="level-readout" className="mt-5">
        <h3 className="text-sm font-bold text-white">
          What “{L.label}” looks like <span className="font-normal text-[#8fa3c4]">· {L.tryThis}</span>
        </h3>
        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {[
            ['Kp index', L.kp],
            ['Storm level', L.g],
            ['Flare class', L.flareClass],
            ['Solar wind', L.wind],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-[#5d79a8]/30 bg-[#08101f]/70 p-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#8fa3c4]">{k}</div>
              <div className="mt-0.5 text-sm font-bold text-[#e1e9f6]">{v}</div>
            </div>
          ))}
          <div className="col-span-2 rounded-xl border border-[#5d79a8]/30 bg-[#08101f]/70 p-2.5 sm:col-span-1">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#8fa3c4]">Aurora</div>
            <div className="mt-0.5 text-[11px] leading-snug text-[#cbd7ec]">{L.aurora}</div>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {L.impacts.map((im) => (
            <div key={im.label} className="rounded-xl border border-[#5d79a8]/25 bg-[#08101f]/55 p-2.5">
              <div className="text-xs font-semibold text-[#d3deef]">{im.label}</div>
              <div className={`mt-0.5 text-xs font-bold ${toneClass[im.tone]}`}>{im.status}</div>
              <div className="text-[11px] leading-snug text-[#8fa3c4]">{im.note}</div>
            </div>
          ))}
        </div>
      </section>

      {/* From the Sun to Earth */}
      <section data-testid="journey" className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white">From the Sun to you: what arrives when?</h3>
          <button
            type="button"
            onClick={() => {
              setStep(0);
              setPlaying(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#8aa3cf]/45 bg-[#27395f]/50 px-3 py-1 text-xs font-semibold text-[#dbe5f6] hover:bg-[#2f4573]/60"
          >
            {playing || step > 0 ? <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
            {playing || step > 0 ? 'Replay' : 'Play the journey'}
          </button>
        </div>
        <ol className="mt-3 space-y-2">
          {JOURNEY.map((s, i) => {
            const reached = i <= step;
            return (
              <li key={s.title}>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStep(i);
                  }}
                  aria-current={i === step ? 'step' : undefined}
                  className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                    i === step
                      ? 'border-[#8aa3cf]/60 bg-[#1b2a4a]/70'
                      : reached
                      ? 'border-[#5d79a8]/35 bg-[#0c1629]/70'
                      : 'border-white/5 bg-[#08101f]/40 opacity-60'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] ${
                      reached ? 'border-[#8aa3cf]/70 bg-[#2c4170]/70 text-white' : 'border-white/15 text-[#8fa3c4]'
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-semibold text-[#e6edf8]">{s.title}</span>
                      <span className="font-mono text-[11px] text-[#9fb6dc]">{s.time}</span>
                    </span>
                    {i <= step && (
                      <span className="mt-0.5 block text-xs leading-relaxed text-[#b4c3dd]">
                        <GlossaryText text={s.text} />
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
};
