export interface LiveKpSlot {
  timeLabel: string;
  timeIso: string;
  kp: number;
}

export interface LiveWindSample {
  timeLabel: string;
  timeIso: string;
  speed: number;
}

export type FeedState =
  | 'live'
  | 'stale'
  | 'unavailable'
  | 'rate-limited'
  | 'authentication-required'
  | 'invalid-response'
  | 'timeout'
  | 'network-error'
  | 'http-error'
  | 'not-configured';

export interface FeedStatusDetail {
  status: FeedState;
  lastSuccessfulAt: string | null;
  httpStatus?: number;
  message?: string;
}

export interface LiveEventEntry {
  id: string;
  title: string;
  timestamp: string;
  eventTimeIso: string;
  severity: 'orange' | 'amber' | 'violet';
  source: 'NASA DONKI' | 'NOAA SWPC' | 'ISRO Aditya-L1';
  classification: string;
  description: string;
  speedOrPeak: string;
  kind?: 'event' | 'alert';
}

export interface LiveForecastEntry {
  day: string;
  gScale: string;
  label: string;
  tone: 'amber' | 'yellow' | 'green';
  kpRange: string;
  flareProb: string;
}

export interface SourceFeedStatus {
  noaa: 'live' | 'unavailable';
  nasa: 'live' | 'rate-limited' | 'unavailable';
  isro: 'live' | 'portal-auth-required' | 'not-configured' | 'unavailable';
  feeds?: Record<string, FeedStatusDetail>;
}

export interface LiveSpaceWeatherPayload {
  mode: 'live' | 'fallback';
  fetchedAtIso: string;
  flareClass: string;
  solarStatus: 'Quiet' | 'Moderate' | 'High' | 'Extreme' | 'Unavailable';
  solarGaugeRatio: number;
  latestFlareSummary?: string;
  gScale: string;
  latestKp: number | null;
  latestKpTimeIso: string | null;
  estimatedKp: number | null;
  estimatedKpTimeIso: string | null;
  peakKp: number | null;
  stormTitle: string;
  stormSubtitle: string;
  solarWindSpeed: number | null;
  solarWindTimeIso: string | null;
  xrayObservationTimeIso: string | null;
  solarWindStatus: 'Quiet' | 'Steady' | 'Elevated' | 'High Speed' | 'Unavailable';
  kpSlots: LiveKpSlot[];
  windHistory: LiveWindSample[];
  forecast: LiveForecastEntry[];
  recentEvents: LiveEventEntry[];
  impactTiles: {
    id: 'satellites' | 'gps' | 'radio' | 'power';
    label: string;
    status: string;
    tone: 'amber' | 'green';
  }[];
  activityMix: number;
  sources: SourceFeedStatus;
}

export function feedStateFromHttpStatus(httpStatus: number): FeedState {
  if (httpStatus === 401 || httpStatus === 403) return 'authentication-required';
  if (httpStatus === 429) return 'rate-limited';
  return 'http-error';
}

export function staleCachedFeedResult<T>(
  previous: { data: T; lastSuccessfulAt: string },
  failure: FeedState,
  httpStatus?: number
): { data: T; status: FeedStatusDetail } {
  return {
    data: previous.data,
    status: {
      status: 'stale',
      lastSuccessfulAt: previous.lastSuccessfulAt,
      ...(httpStatus === undefined ? {} : { httpStatus }),
      message: failure,
    },
  };
}

export interface ParsedLatestFlare {
  currentClass: string | null;
  maxClass: string | null;
  maxTime: string | null;
  beginTime: string | null;
  endTime: string | null;
  maxFlux: number | null;
  satellite: number | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

function parseFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(String(value));
  return Number.isFinite(parsed) ? parsed : null;
}

function parseTimestamp(value: unknown): string | null {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const trimmed = value.trim();
  // NOAA timestamps commonly omit a zone suffix even though their time basis is UTC.
  // Treat those provider timestamps as UTC instead of inheriting the server's locale.
  const normalized = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(trimmed)
    ? `${trimmed.replace(' ', 'T')}Z`
    : trimmed;
  const millis = Date.parse(normalized);
  return Number.isFinite(millis) ? new Date(millis).toISOString() : null;
}

function timeLabelFromIso(iso: string): string {
  return `${String(new Date(iso).getUTCHours()).padStart(2, '0')}:${String(
    new Date(iso).getUTCMinutes()
  ).padStart(2, '0')}`;
}

export function classifyXrayFlux(fluxWm2: number): {
  flareClass: string;
  solarStatus: 'Quiet' | 'Moderate' | 'High' | 'Extreme' | 'Unavailable';
  gaugeRatio: number;
} {
  if (!Number.isFinite(fluxWm2) || fluxWm2 <= 0) {
    return { flareClass: 'Unavailable', solarStatus: 'Unavailable', gaugeRatio: 0.05 };
  }

  if (fluxWm2 >= 1e-4) {
    const val = fluxWm2 / 1e-4;
    const ratio = Math.min(0.96, 0.84 + (val / 10) * 0.12);
    return { flareClass: `X${val.toFixed(1)}`, solarStatus: 'Extreme', gaugeRatio: ratio };
  }
  if (fluxWm2 >= 1e-5) {
    const val = fluxWm2 / 1e-5;
    const ratio = 0.62 + (val / 10) * 0.22;
    return { flareClass: `M${val.toFixed(1)}`, solarStatus: 'High', gaugeRatio: ratio };
  }
  if (fluxWm2 >= 1e-6) {
    const val = fluxWm2 / 1e-6;
    const ratio = 0.34 + (val / 10) * 0.28;
    return {
      flareClass: `C${val.toFixed(1)}`,
      solarStatus: val >= 4 ? 'Moderate' : 'Quiet',
      gaugeRatio: ratio,
    };
  }
  if (fluxWm2 >= 1e-7) {
    const val = fluxWm2 / 1e-7;
    return {
      flareClass: `B${val.toFixed(1)}`,
      solarStatus: 'Quiet',
      gaugeRatio: 0.16 + (val / 10) * 0.16,
    };
  }
  const val = Math.max(0.1, fluxWm2 / 1e-8);
  return { flareClass: `A${val.toFixed(1)}`, solarStatus: 'Quiet', gaugeRatio: 0.1 };
}

export function formatUtcStamp(rawIso?: string | null): string {
  const normalized = parseTimestamp(rawIso);
  if (!normalized) return 'Unavailable';
  const d = new Date(normalized);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const now = new Date();
  const sameDay =
    d.getUTCFullYear() === now.getUTCFullYear() &&
    d.getUTCMonth() === now.getUTCMonth() &&
    d.getUTCDate() === now.getUTCDate();
  const dateLabel = sameDay
    ? 'Today'
    : `${d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })} ${d.getUTCDate()}`;
  return `${dateLabel}, ${hh}:${mm} UTC`;
}

export function gScaleFromKp(kp: number): {
  gScale: string;
  stormTitle: string;
  stormSubtitle: string;
  tone: 'amber' | 'yellow' | 'green';
} {
  if (!Number.isFinite(kp) || kp < 0 || kp > 9) {
    return {
      gScale: 'Unavailable',
      stormTitle: 'Geomagnetic Data Unavailable',
      stormSubtitle: 'No valid planetary Kp observation is available.',
      tone: 'green',
    };
  }

  if (kp >= 9) {
    return {
      gScale: 'G5',
      stormTitle: 'Extreme Geomagnetic Storm',
      stormSubtitle: 'NOAA G5 threshold reached (planetary Kp 9).',
      tone: 'amber',
    };
  }
  if (kp >= 8) {
    return {
      gScale: 'G4',
      stormTitle: 'Severe Geomagnetic Storm',
      stormSubtitle: 'NOAA G4 threshold reached (planetary Kp 8 to below 9).',
      tone: 'amber',
    };
  }
  if (kp >= 7) {
    return {
      gScale: 'G3',
      stormTitle: 'Strong Geomagnetic Storm',
      stormSubtitle: 'NOAA G3 threshold reached (planetary Kp 7 to below 8).',
      tone: 'amber',
    };
  }
  if (kp >= 6) {
    return {
      gScale: 'G2',
      stormTitle: 'Moderate Geomagnetic Storm',
      stormSubtitle: 'NOAA G2 threshold reached (planetary Kp 6 to below 7).',
      tone: 'amber',
    };
  }
  if (kp >= 5) {
    return {
      gScale: 'G1',
      stormTitle: 'Minor Geomagnetic Storm',
      stormSubtitle: 'NOAA G1 threshold reached (planetary Kp 5 to below 6).',
      tone: 'yellow',
    };
  }
  return {
    gScale: 'G0',
    stormTitle: 'Quiet Magnetosphere',
    stormSubtitle: 'Latest planetary Kp observation is below the NOAA G1 threshold.',
    tone: 'green',
  };
}

export function parseNoaaKpArray(raw: unknown): LiveKpSlot[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const rows: { timeIso: string; kp: number }[] = [];

  if (isRecord(raw[0])) {
    for (const value of raw) {
      if (!isRecord(value)) continue;
      const timeIso = parseTimestamp(value.time_tag);
      const kp = parseFiniteNumber(value.Kp ?? value.kp ?? value.kp_index);
      if (timeIso && kp !== null && kp >= 0 && kp <= 9) rows.push({ timeIso, kp });
    }
  } else {
    const header = raw[0];
    if (!Array.isArray(header)) return [];
    const timeIndex = header.indexOf('time_tag');
    const kpIndex = header.indexOf('Kp');
    if (timeIndex < 0 || kpIndex < 0) return [];
    for (const value of raw.slice(1)) {
      if (!Array.isArray(value)) continue;
      const timeIso = parseTimestamp(value[timeIndex]);
      const kp = parseFiniteNumber(value[kpIndex]);
      if (timeIso && kp !== null && kp >= 0 && kp <= 9) rows.push({ timeIso, kp });
    }
  }

  return rows
    .sort((a, b) => a.timeIso.localeCompare(b.timeIso))
    .slice(-22)
    .map((row) => ({ ...row, timeLabel: timeLabelFromIso(row.timeIso) }));
}

export function parseNoaaKp1mSeries(raw: unknown): LiveKpSlot[] {
  if (!Array.isArray(raw)) return [];
  const rows: LiveKpSlot[] = [];
  for (const value of raw) {
    if (!isRecord(value)) continue;
    const timeIso = parseTimestamp(value.time_tag);
    const kp = parseFiniteNumber(value.estimated_kp ?? value.kp_index ?? value.Kp ?? value.kp);
    if (!timeIso || kp === null || kp < 0 || kp > 9) continue;
    rows.push({ timeIso, timeLabel: timeLabelFromIso(timeIso), kp });
  }
  rows.sort((a, b) => a.timeIso.localeCompare(b.timeIso));
  if (rows.length <= 22) return rows;
  return Array.from({ length: 22 }, (_, index) => {
    const position = Math.round((index / 21) * (rows.length - 1));
    return rows[position];
  });
}

export function parseNoaaWindSummary(raw: unknown): { speed: number | null; timeIso: string | null } {
  const records = Array.isArray(raw) ? raw : isRecord(raw) ? [raw] : [];
  const valid = records
    .filter(isRecord)
    .map((item) => ({
      speed: parseFiniteNumber(item.proton_speed ?? item.WindSpeed ?? item.speed),
      timeIso: parseTimestamp(item.time_tag ?? item.time),
    }))
    .filter(
      (item): item is { speed: number; timeIso: string | null } =>
        item.speed !== null && item.speed > 100 && item.speed < 2500
    );
  valid.sort((a, b) => (a.timeIso ?? '').localeCompare(b.timeIso ?? ''));
  const latest = valid[valid.length - 1];
  return { speed: latest ? Math.round(latest.speed) : null, timeIso: latest?.timeIso ?? null };
}

export function parseNoaaMagFieldSummary(raw: unknown): {
  bt: number | null;
  bzGsm: number | null;
  timeIso: string | null;
} {
  const records = Array.isArray(raw) ? raw : isRecord(raw) ? [raw] : [];
  const item = records.filter(isRecord).at(-1);
  if (!item) return { bt: null, bzGsm: null, timeIso: null };
  return {
    bt: parseFiniteNumber(item.bt),
    bzGsm: parseFiniteNumber(item.bz_gsm),
    timeIso: parseTimestamp(item.time_tag),
  };
}

export function parseNoaaWindSeries(raw: unknown): LiveWindSample[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const rows: LiveWindSample[] = [];

  if (Array.isArray(raw[0])) {
    const header = raw[0] as unknown[];
    const timeIndex = header.indexOf('time_tag');
    const speedIndex = header.indexOf('proton_speed') >= 0 ? header.indexOf('proton_speed') : header.indexOf('speed');
    if (timeIndex < 0 || speedIndex < 0) return [];
    for (const value of raw.slice(1)) {
      if (!Array.isArray(value)) continue;
      const timeIso = parseTimestamp(value[timeIndex]);
      const speed = parseFiniteNumber(value[speedIndex]);
      if (!timeIso || speed === null || speed <= 100 || speed >= 2500) continue;
      rows.push({ timeIso, timeLabel: timeLabelFromIso(timeIso), speed: Math.round(speed) });
    }
  } else {
    for (const value of raw) {
      if (!isRecord(value) || value.active === false) continue;
      const timeIso = parseTimestamp(value.time_tag);
      const speed = parseFiniteNumber(value.proton_speed ?? value.speed);
      if (!timeIso || speed === null || speed <= 100 || speed >= 2500) continue;
      rows.push({ timeIso, timeLabel: timeLabelFromIso(timeIso), speed: Math.round(speed) });
    }
  }

  rows.sort((a, b) => a.timeIso.localeCompare(b.timeIso));
  const window = rows.slice(-360);
  if (window.length <= 8) return window;
  return Array.from({ length: 8 }, (_, index) => {
    const position = Math.round((index / 7) * (window.length - 1));
    return window[position];
  });
}

export function extractLatestLongXrayMeasurement(raw: unknown): { flux: number | null; timeIso: string | null } {
  if (!Array.isArray(raw)) return { flux: null, timeIso: null };
  const rows = raw
    .filter((value): value is Record<string, unknown> => isRecord(value))
    .filter((row) => !('energy' in row) || String(row.energy) === '0.1-0.8nm')
    .map((row) => ({
      timeIso: parseTimestamp(row.time_tag),
      flux: parseFiniteNumber(row.flux),
    }))
    .filter((row): row is { timeIso: string | null; flux: number } => row.flux !== null);
  rows.sort((a, b) => (a.timeIso ?? '').localeCompare(b.timeIso ?? ''));
  const latest = rows.at(-1);
  return latest && latest.flux > 0
    ? { flux: latest.flux, timeIso: latest.timeIso }
    : { flux: null, timeIso: null };
}

export function extractLatestLongXrayFlux(raw: unknown): number | null {
  return extractLatestLongXrayMeasurement(raw).flux;
}

export function extractXray1DayPeakFlux(raw: unknown): { peakFlux: number | null; peakTime: string | null } {
  if (!Array.isArray(raw)) return { peakFlux: null, peakTime: null };
  let peakFlux = -1;
  let peakTime: string | null = null;
  for (const value of raw) {
    if (!isRecord(value) || ('energy' in value && String(value.energy) !== '0.1-0.8nm')) continue;
    const flux = parseFiniteNumber(value.flux);
    if (flux === null || flux <= peakFlux) continue;
    peakFlux = flux;
    peakTime = parseTimestamp(value.time_tag);
  }
  return peakFlux > 0 ? { peakFlux, peakTime } : { peakFlux: null, peakTime: null };
}

export function parseNoaaXrayFlaresLatest(raw: unknown): ParsedLatestFlare | null {
  if (!Array.isArray(raw)) return null;
  const candidates = raw
    .filter(isRecord)
    .map((item) => ({ item, time: parseTimestamp(item.max_time ?? item.begin_time) }))
    .filter((entry) => entry.time !== null)
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''));
  const item = candidates.at(-1)?.item;
  if (!item) return null;
  const maxFlux = parseFiniteNumber(item.max_xrlong);
  const satellite = parseFiniteNumber(item.satellite);
  return {
    currentClass: typeof item.current_class === 'string' ? item.current_class : null,
    maxClass: typeof item.max_class === 'string' ? item.max_class : null,
    maxTime: parseTimestamp(item.max_time),
    beginTime: parseTimestamp(item.begin_time),
    endTime: parseTimestamp(item.end_time),
    maxFlux: maxFlux !== null && maxFlux > 0 ? maxFlux : null,
    satellite: satellite !== null ? satellite : null,
  };
}

export function parseNoaaSolarProbabilities(
  raw: unknown
): { mClass: [number | null, number | null, number | null]; xClass: [number | null, number | null, number | null] } | null {
  if (!Array.isArray(raw)) return null;
  const sorted = raw
    .filter(isRecord)
    .sort((a, b) => String(a.date ?? '').localeCompare(String(b.date ?? '')));
  const latest = sorted.at(-1);
  if (!latest) return null;
  const n = (key: string): number | null => {
    const value = parseFiniteNumber(latest[key]);
    return value !== null && value >= 0 && value <= 100 ? Math.round(value) : null;
  };
  return {
    mClass: [n('m_class_1_day'), n('m_class_2_day'), n('m_class_3_day')],
    xClass: [n('x_class_1_day'), n('x_class_2_day'), n('x_class_3_day')],
  };
}

function unavailableForecast(day: string, flareProb = 'Unavailable'): LiveForecastEntry {
  return {
    day,
    gScale: 'Forecast unavailable',
    label: 'Forecast unavailable',
    tone: 'green',
    kpRange: 'Kp —',
    flareProb,
  };
}

function kpRangeForScale(scale: number): string {
  if (scale === 0) return 'Kp < 5';
  return `Kp ${scale + 4}`;
}

export function parseNoaaScalesForecast(
  raw: unknown,
  solarProbRaw?: unknown
): LiveForecastEntry[] {
  const probs = parseNoaaSolarProbabilities(solarProbRaw);
  // NOAA key 0 is the current observed scale. The forecast period starts at key 1.
  const forecastDays = [
    { key: '1', day: 'Tomorrow' },
    { key: '2', day: '+2 Days' },
    { key: '3', day: '+3 Days' },
  ];
  const obj = isRecord(raw) ? raw : {};

  return forecastDays.map(({ key, day }, index) => {
    const block = isRecord(obj[key]) ? obj[key] : null;
    const scaleValue = block && isRecord(block.G) ? parseFiniteNumber(block.G.Scale) : null;
    const flareValues = [probs?.mClass[index], probs?.xClass[index]];
    const probabilityParts = [
      flareValues[0] === null || flareValues[0] === undefined ? null : `M ${flareValues[0]}%`,
      flareValues[1] === null || flareValues[1] === undefined ? null : `X ${flareValues[1]}%`,
    ].filter((value): value is string => value !== null);
    const flareProb = probabilityParts.length > 0
      ? probabilityParts.join(' · ')
      : block && isRecord(block.R) && parseFiniteNumber(block.R.MinorProb) !== null
      ? `${parseFiniteNumber(block.R.MinorProb)}% R1`
      : 'Unavailable';

    if (scaleValue === null || !Number.isInteger(scaleValue) || scaleValue < 0 || scaleValue > 5) {
      return unavailableForecast(day, flareProb);
    }

    const rawText = block && isRecord(block.G) ? block.G.Text : null;
    const text = typeof rawText === 'string' && rawText.trim() !== '' ? rawText.trim() : null;
    const label = scaleValue === 0 ? 'No G-level storm' : text ? text : 'Storm forecast';
    const tone: LiveForecastEntry['tone'] = scaleValue >= 2 ? 'amber' : scaleValue === 1 ? 'yellow' : 'green';
    return {
      day,
      gScale: `G${scaleValue}`,
      label,
      tone,
      kpRange: kpRangeForScale(scaleValue),
      flareProb,
    };
  });
}

export function parseNoaaAlerts(raw: unknown): LiveEventEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isRecord)
    .map((item) => {
      const eventTimeIso = parseTimestamp(item.issue_datetime);
      const productId = typeof item.product_id === 'string' ? item.product_id : 'NOAA';
      const message = typeof item.message === 'string' ? item.message : '';
      const code = /Space Weather Message Code:\s*([^\s\r\n]+)/i.exec(message)?.[1];
      const firstText = message
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => line && !line.startsWith('Space Weather Message Code:') && !line.startsWith('Serial Number:'));
      if (!eventTimeIso || !message.trim()) return null;
      return {
        id: `noaa-alert-${productId}-${eventTimeIso}`,
        title: `NOAA Alert (${productId})`,
        timestamp: formatUtcStamp(eventTimeIso),
        eventTimeIso,
        severity: 'amber' as const,
        source: 'NOAA SWPC' as const,
        classification: code ?? productId,
        description: (firstText ?? 'Official NOAA Space Weather Prediction Center alert.').slice(0, 180),
        speedOrPeak: 'Official alert',
        kind: 'alert' as const,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

function createEvent(input: Omit<LiveEventEntry, 'timestamp' | 'eventTimeIso'> & { eventTimeIso: string | null }): LiveEventEntry | null {
  if (!input.eventTimeIso) return null;
  return { ...input, timestamp: formatUtcStamp(input.eventTimeIso), kind: input.kind ?? 'event' };
}

export function buildUnifiedLivePayload(inputs: {
  kpRaw: unknown;
  kp1mRaw?: unknown;
  windSummaryRaw: unknown;
  windSeriesRaw: unknown;
  windMagFieldRaw?: unknown;
  xrayRaw: unknown;
  xrayFlaresLatestRaw?: unknown;
  scalesRaw: unknown;
  solarProbRaw?: unknown;
  alertsRaw?: unknown;
  nasaFlaresRaw: unknown;
  nasaCmesRaw: unknown;
  nasaGstRaw: unknown;
  isroEvents?: LiveEventEntry[];
  sources: SourceFeedStatus;
}): LiveSpaceWeatherPayload {
  const kpSlots = parseNoaaKpArray(inputs.kpRaw);
  const kp1mSlots = parseNoaaKp1mSeries(inputs.kp1mRaw);
  // The Kp chart and G-scale use official 3-hour planetary Kp observations only.
  // Keep the 1-minute product separate because its values are estimates, not observed 3-hour Kp.
  const latestKpSlot = kpSlots.at(-1) ?? null;
  const latestKp = latestKpSlot?.kp ?? null;
  const latestEstimatedKpSlot = kp1mSlots.at(-1) ?? null;
  const peakKp = kpSlots.length > 0 ? Math.max(...kpSlots.map((slot) => slot.kp)) : null;
  const storm = gScaleFromKp(latestKp ?? Number.NaN);

  const windHistory = parseNoaaWindSeries(inputs.windSeriesRaw);
  const windSummary = parseNoaaWindSummary(inputs.windSummaryRaw);
  const windSpeed = windSummary.speed ?? windHistory.at(-1)?.speed ?? null;
  const windTimeIso = windSummary.speed !== null ? windSummary.timeIso : windHistory.at(-1)?.timeIso ?? null;
  const windStatus: LiveSpaceWeatherPayload['solarWindStatus'] =
    windSpeed === null
      ? 'Unavailable'
      : windSpeed >= 650
      ? 'High Speed'
      : windSpeed >= 500
      ? 'Elevated'
      : windSpeed >= 380
      ? 'Steady'
      : 'Quiet';

  const xrayMeasurement = extractLatestLongXrayMeasurement(inputs.xrayRaw);
  const flux = xrayMeasurement.flux;
  const xray1DayPeak = extractXray1DayPeakFlux(inputs.xrayRaw);
  const latestFlare = parseNoaaXrayFlaresLatest(inputs.xrayFlaresLatestRaw);
  const classified = flux === null
    ? { flareClass: 'Unavailable', solarStatus: 'Unavailable' as const, gaugeRatio: 0.05 }
    : classifyXrayFlux(flux);

  const peak24hClass = xray1DayPeak.peakFlux !== null
    ? classifyXrayFlux(xray1DayPeak.peakFlux).flareClass
    : latestFlare?.maxClass ?? 'Unavailable';
  const latestFlareSummary = [
    `Current background ${classified.flareClass} (${formatUtcStamp(xrayMeasurement.timeIso)})`,
    latestFlare?.maxClass
      ? `latest GOES flare ${latestFlare.maxClass} (${formatUtcStamp(latestFlare.maxTime)})`
      : 'latest GOES flare unavailable',
    xray1DayPeak.peakFlux !== null
      ? `24h maximum ${peak24hClass} (${formatUtcStamp(xray1DayPeak.peakTime)})`
      : '24h maximum unavailable',
  ].join(' · ');

  const events: LiveEventEntry[] = [];
  if (latestFlare?.maxClass) {
    const event = createEvent({
      id: `goes-latest-${latestFlare.maxTime ?? latestFlare.beginTime}`,
      title: `GOES X-Ray Flare (${latestFlare.maxClass})`,
      eventTimeIso: latestFlare.maxTime ?? latestFlare.beginTime,
      severity: latestFlare.maxClass.startsWith('X') || latestFlare.maxClass.startsWith('M') ? 'orange' : 'amber',
      source: 'NOAA SWPC',
      classification: `GOES-${latestFlare.satellite ?? 'Primary'} X-ray`,
      description: `Observed GOES soft X-ray flare; peak class ${latestFlare.maxClass}. Current background is ${classified.flareClass}.`,
      speedOrPeak: latestFlare.maxFlux !== null
        ? `${latestFlare.maxFlux.toExponential(2)} W/m²`
        : `${latestFlare.maxClass} peak`,
      kind: 'event',
    });
    if (event) events.push(event);
  }

  if (Array.isArray(inputs.nasaFlaresRaw)) {
    for (const value of inputs.nasaFlaresRaw) {
      if (!isRecord(value)) continue;
      const classType = typeof value.classType === 'string' ? value.classType : 'Class unavailable';
      const event = createEvent({
        id: typeof value.flrID === 'string' ? value.flrID : `nasa-flr-${String(value.peakTime ?? value.beginTime ?? '')}`,
        title: `Solar Flare (${classType})`,
        eventTimeIso: parseTimestamp(value.peakTime) ?? parseTimestamp(value.beginTime),
        severity: classType.startsWith('X') || classType.startsWith('M') ? 'orange' : 'amber',
        source: 'NASA DONKI',
        classification: `AR ${value.activeRegionNum ?? 'Solar'} ${typeof value.sourceLocation === 'string' ? value.sourceLocation : ''}`.trim(),
        description: `Solar flare event catalogued by NASA DONKI (${classType}).`,
        speedOrPeak: classType,
        kind: 'event',
      });
      if (event) events.push(event);
    }
  }

  if (Array.isArray(inputs.nasaCmesRaw)) {
    for (const value of inputs.nasaCmesRaw) {
      if (!isRecord(value)) continue;
      const analyses = Array.isArray(value.cmeAnalyses) ? value.cmeAnalyses.filter(isRecord) : [];
      const preferredAnalysis = analyses.find((analysis) => analysis.isMostAccurate === true) ?? analyses[0];
      const speed = preferredAnalysis ? parseFiniteNumber(preferredAnalysis.speed) : null;
      const event = createEvent({
        id: typeof value.activityID === 'string' ? value.activityID : `nasa-cme-${String(value.startTime ?? '')}`,
        title: 'Coronal Mass Ejection',
        eventTimeIso: parseTimestamp(value.startTime),
        severity: 'amber',
        source: 'NASA DONKI',
        classification: 'CME',
        description: typeof value.note === 'string' && value.note.trim()
          ? value.note.trim().slice(0, 180)
          : 'Coronal mass ejection event catalogued by NASA DONKI.',
        speedOrPeak: speed !== null ? `${Math.round(speed)} km/s plane-of-sky` : 'Speed unavailable',
        kind: 'event',
      });
      if (event) events.push(event);
    }
  }

  if (Array.isArray(inputs.nasaGstRaw)) {
    for (const value of inputs.nasaGstRaw) {
      if (!isRecord(value)) continue;
      const indices = Array.isArray(value.allKpIndex) ? value.allKpIndex.filter(isRecord) : [];
      const eventKpValues = indices
        .map((item) => parseFiniteNumber(item.kpIndex))
        .filter((kp): kp is number => kp !== null && kp >= 0 && kp <= 9);
      const eventKp = eventKpValues.length > 0 ? Math.max(...eventKpValues) : null;
      const event = createEvent({
        id: typeof value.gstID === 'string' ? value.gstID : `nasa-gst-${String(value.startTime ?? '')}`,
        title: eventKp === null ? 'Geomagnetic Storm' : `Geomagnetic Storm (Kp ${eventKp.toFixed(1)})`,
        eventTimeIso: parseTimestamp(value.startTime),
        severity: 'violet',
        source: 'NASA DONKI',
        classification: 'Geomagnetic storm (GST)',
        description: 'Geomagnetic storm event catalogued by NASA DONKI.',
        speedOrPeak: eventKp === null ? 'Kp unavailable' : `Peak Kp ${eventKp.toFixed(1)} in DONKI record`,
        kind: 'event',
      });
      if (event) events.push(event);
    }
  }

  events.push(...parseNoaaAlerts(inputs.alertsRaw));
  if (inputs.isroEvents) events.push(...inputs.isroEvents);
  events.sort((a, b) => b.eventTimeIso.localeCompare(a.eventTimeIso));

  const xrayImpact = classified.flareClass.startsWith('M') || classified.flareClass.startsWith('X');
  const gValue = storm.gScale.startsWith('G') ? Number.parseInt(storm.gScale.slice(1), 10) : null;
  const hasGeomagneticObservation = latestKp !== null;
  const isPotentialStorm = gValue !== null && gValue >= 1;
  const impactTiles: LiveSpaceWeatherPayload['impactTiles'] = [
    {
      id: 'satellites',
      label: 'Satellites',
      status: !hasGeomagneticObservation ? 'Unavailable' : gValue !== null && gValue >= 3 ? 'Potential' : isPotentialStorm ? 'Monitor potential' : 'Low potential',
      tone: !hasGeomagneticObservation || (gValue !== null && gValue >= 3) ? 'amber' : 'green',
    },
    {
      id: 'gps',
      label: 'GPS',
      status: !hasGeomagneticObservation ? 'Unavailable' : isPotentialStorm ? 'Potential' : 'Low potential',
      tone: !hasGeomagneticObservation || isPotentialStorm ? 'amber' : 'green',
    },
    {
      id: 'radio',
      label: 'Radio',
      status: flux === null ? 'Unavailable' : xrayImpact ? 'Potential' : 'Low potential',
      tone: flux === null || xrayImpact ? 'amber' : 'green',
    },
    {
      id: 'power',
      label: 'Power',
      status: !hasGeomagneticObservation ? 'Unavailable' : gValue !== null && gValue >= 3 ? 'Potential' : 'Low potential',
      tone: !hasGeomagneticObservation || (gValue !== null && gValue >= 3) ? 'amber' : 'green',
    },
  ];

  const windSignal = windSpeed !== null && windSpeed >= 500 ? (windSpeed - 450) / 250 : 0;
  const kpSignal = latestKp !== null && latestKp >= 4.5 ? (latestKp - 4.0) / 3.0 : 0;
  const flareSignal = classified.gaugeRatio > 0.6 ? (classified.gaugeRatio - 0.55) / 0.4 : 0;
  const activityMix = Math.max(0.08, Math.min(1, Math.max(windSignal, kpSignal, flareSignal)));

  return {
    mode: inputs.sources.noaa === 'live' || inputs.sources.nasa === 'live' ? 'live' : 'fallback',
    fetchedAtIso: new Date().toISOString(),
    flareClass: classified.flareClass,
    solarStatus: classified.solarStatus,
    solarGaugeRatio: classified.gaugeRatio,
    latestFlareSummary,
    gScale: storm.gScale,
    latestKp,
    latestKpTimeIso: latestKpSlot?.timeIso ?? null,
    estimatedKp: latestEstimatedKpSlot?.kp ?? null,
    estimatedKpTimeIso: latestEstimatedKpSlot?.timeIso ?? null,
    peakKp,
    stormTitle: storm.stormTitle,
    stormSubtitle: storm.stormSubtitle,
    solarWindSpeed: windSpeed,
    solarWindTimeIso: windTimeIso,
    xrayObservationTimeIso: xrayMeasurement.timeIso,
    solarWindStatus: windStatus,
    kpSlots,
    windHistory,
    forecast: parseNoaaScalesForecast(inputs.scalesRaw, inputs.solarProbRaw),
    recentEvents: events.slice(0, 3),
    impactTiles,
    activityMix,
    sources: inputs.sources,
  };
}
