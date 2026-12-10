import {
  buildUnifiedLivePayload,
  extractLatestLongXrayFlux,
  feedStateFromHttpStatus,
  formatUtcStamp,
  parseNoaaAlerts,
  parseNoaaKp1mSeries,
  parseNoaaKpArray,
  parseNoaaMagFieldSummary,
  parseNoaaScalesForecast,
  parseNoaaSolarProbabilities,
  parseNoaaWindSeries,
  parseNoaaWindSummary,
  staleCachedFeedResult,
  type FeedState,
  type FeedStatusDetail,
  type LiveEventEntry,
  type LiveSpaceWeatherPayload,
  type SourceFeedStatus,
} from '../utils/liveSpaceWeather.ts';

const CACHE_TTL_MS = 60_000;
let cachedPayload: { data: LiveSpaceWeatherPayload; expiresAt: number } | null = null;

function isPrivateOrLocalHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  return /^(10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(lower);
}

type FeedKey =
  | 'noaaKp'
  | 'noaaKp1m'
  | 'noaaWindSpeed'
  | 'noaaWindMagField'
  | 'noaaWindHistory'
  | 'noaaXray'
  | 'noaaXrayFlares'
  | 'noaaScales'
  | 'noaaSolarProbabilities'
  | 'noaaAlerts'
  | 'nasaFlares'
  | 'nasaCmes'
  | 'nasaStorms';

interface FeedCacheEntry {
  data: unknown;
  lastSuccessfulAt: string;
}

interface FeedResult {
  data: unknown;
  status: FeedStatusDetail;
}

const feedCache: Partial<Record<FeedKey, FeedCacheEntry>> = {};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function isValidFeedPayload(key: FeedKey, data: unknown): boolean {
  switch (key) {
    case 'noaaKp':
      return parseNoaaKpArray(data).length > 0;
    case 'noaaKp1m':
      return parseNoaaKp1mSeries(data).length > 0;
    case 'noaaWindSpeed':
      return parseNoaaWindSummary(data).speed !== null;
    case 'noaaWindMagField': {
      const field = parseNoaaMagFieldSummary(data);
      return field.bt !== null || field.bzGsm !== null;
    }
    case 'noaaWindHistory':
      return parseNoaaWindSeries(data).length > 0;
    case 'noaaXray':
      return extractLatestLongXrayFlux(data) !== null;
    case 'noaaXrayFlares':
    case 'noaaAlerts':
    case 'nasaFlares':
    case 'nasaCmes':
    case 'nasaStorms':
      return Array.isArray(data);
    case 'noaaScales':
      return isRecord(data) && ['0', '1', '2'].some((k) => k in data);
    case 'noaaSolarProbabilities':
      return parseNoaaSolarProbabilities(data) !== null;
  }
}

async function fetchFeed(key: FeedKey, url: string): Promise<FeedResult> {
  let responseStatus: number | undefined;
  let failure: FeedState | null = null;
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    responseStatus = response.status;
    if (!response.ok) {
      failure = feedStateFromHttpStatus(response.status);
    } else {
      let data: unknown;
      try {
        data = await response.json();
      } catch {
        failure = 'invalid-response';
        data = null;
      }
      if (!failure && !isValidFeedPayload(key, data)) failure = 'invalid-response';
      if (!failure) {
        const lastSuccessfulAt = new Date().toISOString();
        feedCache[key] = { data, lastSuccessfulAt };
        return {
          data,
          status: { status: 'live', lastSuccessfulAt, httpStatus: response.status },
        };
      }
    }
  } catch (error) {
    failure = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')
      ? 'timeout'
      : 'network-error';
  }

  const previous = feedCache[key];
  if (previous) {
    return staleCachedFeedResult(previous, failure ?? 'unavailable', responseStatus);
  }

  return {
    data: null,
    status: {
      status: failure ?? 'unavailable',
      lastSuccessfulAt: null,
      ...(responseStatus === undefined ? {} : { httpStatus: responseStatus }),
    },
  };
}

function toIsroEvents(raw: unknown): LiveEventEntry[] | null {
  if (!isRecord(raw) || !Array.isArray(raw.events)) return null;
  return raw.events.flatMap((item, index) => {
    if (!isRecord(item)) return [];
    const eventTime = typeof item.timestamp === 'string'
      ? item.timestamp
      : typeof item.eventTime === 'string'
      ? item.eventTime
      : typeof item.time === 'string'
      ? item.time
      : null;
    const parsedTime = eventTime ? new Date(eventTime) : null;
    if (!parsedTime || !Number.isFinite(parsedTime.getTime())) return [];
    const eventTimeIso = parsedTime.toISOString();
    const title = typeof item.title === 'string' ? item.title : typeof item.name === 'string' ? item.name : '';
    if (!title) return [];
    return [{
      id: typeof item.id === 'string' ? item.id : `isro-${index}-${eventTimeIso}`,
      title,
      timestamp: formatUtcStamp(eventTimeIso),
      eventTimeIso,
      severity: 'violet' as const,
      source: 'ISRO Aditya-L1' as const,
      classification: typeof item.classification === 'string' ? item.classification : 'ISRO telemetry event',
      description: typeof item.description === 'string' ? item.description.slice(0, 180) : 'Event returned by the configured ISRO data source.',
      speedOrPeak: typeof item.value === 'string' ? item.value : '—',
      kind: 'event' as const,
    }];
  });
}

export async function fetchLiveSpaceWeather(): Promise<LiveSpaceWeatherPayload> {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const endDate = now.toISOString().slice(0, 10);
  const startDate = weekAgo.toISOString().slice(0, 10);
  const donkiBase = 'https://ccmc.gsfc.nasa.gov/DONKI-API/get/';

  const specs: { key: FeedKey; url: string }[] = [
    { key: 'noaaKp', url: 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json' },
    { key: 'noaaKp1m', url: 'https://services.swpc.noaa.gov/json/planetary_k_index_1m.json' },
    { key: 'noaaWindSpeed', url: 'https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json' },
    { key: 'noaaWindMagField', url: 'https://services.swpc.noaa.gov/products/summary/solar-wind-mag-field.json' },
    { key: 'noaaWindHistory', url: 'https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json' },
    { key: 'noaaXray', url: 'https://services.swpc.noaa.gov/json/goes/primary/xrays-1-day.json' },
    { key: 'noaaXrayFlares', url: 'https://services.swpc.noaa.gov/json/goes/primary/xray-flares-latest.json' },
    { key: 'noaaScales', url: 'https://services.swpc.noaa.gov/products/noaa-scales.json' },
    { key: 'noaaSolarProbabilities', url: 'https://services.swpc.noaa.gov/json/solar_probabilities.json' },
    { key: 'noaaAlerts', url: 'https://services.swpc.noaa.gov/products/alerts.json' },
    { key: 'nasaFlares', url: `${donkiBase}FLR?startDate=${startDate}&endDate=${endDate}` },
    { key: 'nasaCmes', url: `${donkiBase}CME?startDate=${startDate}&endDate=${endDate}` },
    { key: 'nasaStorms', url: `${donkiBase}GST?startDate=${startDate}&endDate=${endDate}` },
  ];

  const results = await Promise.all(specs.map(({ key, url }) => fetchFeed(key, url)));
  const feeds = Object.fromEntries(specs.map(({ key }, index) => [key, results[index].status])) as Record<FeedKey, FeedStatusDetail>;
  const data = Object.fromEntries(specs.map(({ key }, index) => [key, results[index].data])) as Record<FeedKey, unknown>;

  const rawIsroUrl = process.env.ISRO_SPACEWEATHER_API_URL?.trim();
  let isroStatus: SourceFeedStatus['isro'] = 'not-configured';
  let isroEvents: LiveEventEntry[] = [];
  if (rawIsroUrl) {
    try {
      const parsed = new URL(rawIsroUrl);
      if (parsed.protocol === 'https:' && !isPrivateOrLocalHost(parsed.hostname)) {
        const token = process.env.ISRO_API_TOKEN?.trim();
        try {
          const response = await fetch(parsed.toString(), {
            headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            signal: AbortSignal.timeout(8000),
          });
          if (response.status === 401 || response.status === 403) {
            isroStatus = 'portal-auth-required';
          } else if (response.ok) {
            const parsedEvents = toIsroEvents(await response.json());
            if (parsedEvents !== null) {
              isroStatus = 'live';
              isroEvents = parsedEvents;
            } else {
              isroStatus = 'unavailable';
            }
          } else {
            isroStatus = 'unavailable';
          }
        } catch {
          isroStatus = 'unavailable';
        }
      } else {
        isroStatus = 'unavailable';
      }
    } catch {
      isroStatus = 'unavailable';
    }
  }

  const noaaKeys: FeedKey[] = [
    'noaaKp', 'noaaKp1m', 'noaaWindSpeed', 'noaaWindMagField', 'noaaWindHistory',
    'noaaXray', 'noaaXrayFlares', 'noaaScales', 'noaaSolarProbabilities', 'noaaAlerts',
  ];
  const nasaKeys: FeedKey[] = ['nasaFlares', 'nasaCmes', 'nasaStorms'];
  const noaaConnected = noaaKeys.some((key) => feeds[key].status === 'live');
  const nasaConnected = nasaKeys.some((key) => feeds[key].status === 'live');
  const nasaRateLimited = !nasaConnected && nasaKeys.some((key) => feeds[key].status === 'rate-limited');

  const sources: SourceFeedStatus = {
    noaa: noaaConnected ? 'live' : 'unavailable',
    nasa: nasaConnected ? 'live' : nasaRateLimited ? 'rate-limited' : 'unavailable',
    isro: isroStatus,
    feeds,
  };

  return buildUnifiedLivePayload({
    kpRaw: data.noaaKp,
    kp1mRaw: data.noaaKp1m,
    windSummaryRaw: data.noaaWindSpeed,
    windSeriesRaw: data.noaaWindHistory,
    windMagFieldRaw: data.noaaWindMagField,
    xrayRaw: data.noaaXray,
    xrayFlaresLatestRaw: data.noaaXrayFlares,
    scalesRaw: data.noaaScales,
    solarProbRaw: data.noaaSolarProbabilities,
    alertsRaw: data.noaaAlerts,
    nasaFlaresRaw: data.nasaFlares,
    nasaCmesRaw: data.nasaCmes,
    nasaGstRaw: data.nasaStorms,
    isroEvents,
    sources,
  });
}

/** Returns cached live space-weather payload or refreshes it when stale/forced. */
export async function getLiveSpaceWeather(forceRefresh = false): Promise<LiveSpaceWeatherPayload> {
  if (!forceRefresh && cachedPayload && cachedPayload.expiresAt > Date.now()) {
    return cachedPayload.data;
  }

  const payload = await fetchLiveSpaceWeather();
  cachedPayload = { data: payload, expiresAt: Date.now() + CACHE_TTL_MS };
  return payload;
}
