import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildUnifiedLivePayload,
  classifyXrayFlux,
  extractLatestLongXrayFlux,
  extractLatestLongXrayMeasurement,
  extractXray1DayPeakFlux,
  formatUtcStamp,
  feedStateFromHttpStatus,
  gScaleFromKp,
  parseNoaaAlerts,
  parseNoaaKp1mSeries,
  parseNoaaKpArray,
  parseNoaaMagFieldSummary,
  parseNoaaScalesForecast,
  parseNoaaSolarProbabilities,
  parseNoaaWindSeries,
  parseNoaaWindSummary,
  parseNoaaXrayFlaresLatest,
  staleCachedFeedResult,
} from './liveSpaceWeather.ts';

const emptyInputs = {
  kpRaw: [],
  kp1mRaw: [],
  windSummaryRaw: [],
  windSeriesRaw: [],
  windMagFieldRaw: [],
  xrayRaw: [],
  xrayFlaresLatestRaw: [],
  scalesRaw: null,
  solarProbRaw: [],
  alertsRaw: [],
  nasaFlaresRaw: [],
  nasaCmesRaw: [],
  nasaGstRaw: [],
  sources: { noaa: 'unavailable', nasa: 'unavailable', isro: 'not-configured' } as const,
};

describe('liveSpaceWeather API status and cache handling', () => {
  it('distinguishes authentication, rate limiting, and HTTP failures', () => {
    assert.equal(feedStateFromHttpStatus(401), 'authentication-required');
    assert.equal(feedStateFromHttpStatus(403), 'authentication-required');
    assert.equal(feedStateFromHttpStatus(429), 'rate-limited');
    assert.equal(feedStateFromHttpStatus(503), 'http-error');
  });

  it('returns cached values as stale and preserves their original retrieval time after a feed failure', () => {
    const stale = staleCachedFeedResult(
      { data: [{ value: 42 }], lastSuccessfulAt: '2026-12-10T07:00:00.000Z' },
      'network-error',
    );
    assert.deepEqual(stale.data, [{ value: 42 }]);
    assert.equal(stale.status.status, 'stale');
    assert.equal(stale.status.lastSuccessfulAt, '2026-12-10T07:00:00.000Z');
    assert.equal(stale.status.message, 'network-error');
  });
});

describe('liveSpaceWeather scientific classification', () => {
  it('classifies A, B, C, M and X GOES flux levels', () => {
    assert.equal(classifyXrayFlux(5e-8).flareClass, 'A5.0');
    assert.equal(classifyXrayFlux(4.2e-7).flareClass, 'B4.2');
    assert.equal(classifyXrayFlux(4.2e-6).flareClass, 'C4.2');
    assert.equal(classifyXrayFlux(2.3e-5).flareClass, 'M2.3');
    assert.equal(classifyXrayFlux(1.5e-4).flareClass, 'X1.5');
    assert.equal(classifyXrayFlux(1e-3).flareClass, 'X10.0');
    assert.equal(classifyXrayFlux(Number.NaN).flareClass, 'Unavailable');
  });

  it('maps decimal and boundary Kp values to all NOAA G-scale categories', () => {
    assert.equal(gScaleFromKp(4.99).gScale, 'G0');
    assert.equal(gScaleFromKp(5).gScale, 'G1');
    assert.equal(gScaleFromKp(5.99).gScale, 'G1');
    assert.equal(gScaleFromKp(6).gScale, 'G2');
    assert.equal(gScaleFromKp(6.99).gScale, 'G2');
    assert.equal(gScaleFromKp(7).gScale, 'G3');
    assert.equal(gScaleFromKp(7.99).gScale, 'G3');
    assert.equal(gScaleFromKp(8).gScale, 'G4');
    assert.equal(gScaleFromKp(8.99).gScale, 'G4');
    assert.equal(gScaleFromKp(9).gScale, 'G5');
    assert.equal(gScaleFromKp(Number.NaN).gScale, 'Unavailable');
  });
});

describe('liveSpaceWeather NOAA parsers', () => {
  it('parses current object-based planetary Kp and legacy header-array Kp schemas', () => {
    const modern = [
      { time_tag: '2026-12-10T03:00:00Z', Kp: 5.67 },
      { time_tag: '2026-12-10T00:00:00Z', Kp: 2.33 },
      { time_tag: 'not-a-time', Kp: 9 },
      { time_tag: '2026-12-10T06:00:00Z', Kp: 12 },
    ];
    const parsedModern = parseNoaaKpArray(modern);
    assert.equal(parsedModern.length, 2);
    assert.equal(parsedModern[0].timeLabel, '00:00');
    assert.equal(parsedModern[1].kp, 5.67);
    assert.equal(parsedModern[1].timeIso, '2026-12-10T03:00:00.000Z');

    const legacy = [
      ['time_tag', 'Kp', 'a_running', 'station_count'],
      ['2026-12-10 00:00:00.000', '2.33', '8', '8'],
      ['2026-12-10 03:00:00.000', '5.67', '24', '8'],
    ];
    const parsedLegacy = parseNoaaKpArray(legacy);
    assert.equal(parsedLegacy.length, 2);
    assert.equal(parsedLegacy[0].timeLabel, '00:00');
    assert.equal(parsedLegacy[0].kp, 2.33);
  });

  it('parses one-minute Kp estimates without inventing default values', () => {
    const parsed = parseNoaaKp1mSeries([
      { time_tag: '2026-12-10T06:35:00Z', estimated_kp: 1.0 },
      { time_tag: '2026-12-10T06:34:00Z', estimated_kp: 1.67 },
      { time_tag: 'invalid', estimated_kp: 8 },
      { time_tag: '2026-12-10T06:36:00Z', estimated_kp: null },
    ]);
    assert.equal(parsed.length, 2);
    assert.equal(parsed[0].timeLabel, '06:34');
    assert.equal(parsed[1].kp, 1.0);
    assert.deepEqual(parseNoaaKp1mSeries([{ time_tag: 'invalid', estimated_kp: null }]), []);
  });

  it('parses NOAA solar-wind summary arrays, including original timestamps', () => {
    const wind = parseNoaaWindSummary([
      { proton_speed: 404, time_tag: '2026-12-10T07:48:00Z' },
      { proton_speed: null, time_tag: '2026-12-10T07:49:00Z' },
    ]);
    assert.equal(wind.speed, 404);
    assert.equal(wind.timeIso, '2026-12-10T07:48:00.000Z');
    assert.equal(parseNoaaWindSummary([]).speed, null);
  });

  it('parses solar-wind magnetic field summary measurements', () => {
    const mag = parseNoaaMagFieldSummary([{ bt: 5, bz_gsm: -3, time_tag: '2026-12-10T07:40:00Z' }]);
    assert.equal(mag.bt, 5);
    assert.equal(mag.bzGsm, -3);
    assert.equal(mag.timeIso, '2026-12-10T07:40:00.000Z');
  });

  it('parses chronologically ordered RTSW solar-wind history and filters inactive/invalid samples', () => {
    const raw = [
      { time_tag: '2026-12-10T05:00:00Z', active: true, proton_speed: 440 },
      { time_tag: '2026-12-10T04:00:00Z', active: false, proton_speed: 999 },
      { time_tag: '2026-12-10T02:00:00Z', active: true, proton_speed: 405 },
      { time_tag: '2026-12-10T03:00:00Z', active: true, proton_speed: null },
    ];
    const samples = parseNoaaWindSeries(raw);
    assert.equal(samples.length, 2);
    assert.equal(samples[0].timeLabel, '02:00');
    assert.equal(samples[0].speed, 405);
    assert.equal(samples[1].timeLabel, '05:00');
  });

  it('keeps current X-ray background and 24-hour peak as separate calculations', () => {
    const raw = [
      { time_tag: '2026-12-10T01:00:00Z', energy: '0.05-0.4nm', flux: 9e-5 },
      { time_tag: '2026-12-10T05:21:00Z', energy: '0.1-0.8nm', flux: 1.46e-6 },
      { time_tag: '2026-12-10T06:34:00Z', energy: '0.1-0.8nm', flux: 4.78e-7 },
    ];
    assert.equal(extractLatestLongXrayFlux(raw), 4.78e-7);
    assert.deepEqual(extractLatestLongXrayMeasurement(raw), {
      flux: 4.78e-7,
      timeIso: '2026-12-10T06:34:00.000Z',
    });
    assert.deepEqual(extractXray1DayPeakFlux(raw), {
      peakFlux: 1.46e-6,
      peakTime: '2026-12-10T05:21:00.000Z',
    });
  });

  it('parses latest NOAA GOES flare record by event time', () => {
    const latest = parseNoaaXrayFlaresLatest([
      {
        satellite: 18,
        current_class: 'B4.7',
        max_class: 'C1.4',
        max_time: '2026-12-10T05:21:00Z',
        max_xrlong: 1.46e-6,
      },
      {
        satellite: 19,
        current_class: 'B5.0',
        max_class: 'M1.2',
        max_time: '2026-12-10T06:21:00Z',
        max_xrlong: 1.2e-5,
      },
    ]);
    assert.equal(latest?.currentClass, 'B5.0');
    assert.equal(latest?.maxClass, 'M1.2');
    assert.equal(latest?.satellite, 19);
  });

  it('preserves valid solar probabilities and leaves missing percentages unavailable', () => {
    const probabilities = parseNoaaSolarProbabilities([
      {
        date: '2026-12-10T00:00:00Z',
        m_class_1_day: 35,
        m_class_2_day: null,
        m_class_3_day: 25,
        x_class_1_day: 5,
        x_class_2_day: 5,
        x_class_3_day: 1,
      },
    ]);
    assert.deepEqual(probabilities?.mClass, [35, null, 25]);
    assert.deepEqual(probabilities?.xClass, [5, 5, 1]);
  });

  it('uses NOAA forecast days 1–3 and does not mistake key 0 observations for a forecast', () => {
    const raw = {
      '0': { G: { Scale: '5', Text: 'observed storm, not forecast' }, R: { MinorProb: null } },
      '1': { G: { Scale: '2', Text: 'moderate' }, R: { MinorProb: '45' } },
      '2': { G: { Scale: '1', Text: 'minor' }, R: { MinorProb: '25' } },
      '3': { G: { Scale: '0', Text: 'none' }, R: { MinorProb: '10' } },
    };
    const forecast = parseNoaaScalesForecast(raw, [
      {
        date: '2026-12-10T00:00:00Z',
        m_class_1_day: 40,
        m_class_2_day: 35,
        m_class_3_day: 20,
        x_class_1_day: 10,
        x_class_2_day: 5,
        x_class_3_day: 5,
      },
    ]);
    assert.equal(forecast.length, 3);
    assert.deepEqual(forecast.map((item) => item.day), ['Tomorrow', '+2 Days', '+3 Days']);
    assert.equal(forecast[0].gScale, 'G2');
    assert.equal(forecast[0].flareProb, 'M 40% · X 10%');
    assert.equal(forecast[1].gScale, 'G1');
    assert.equal(forecast[2].gScale, 'G0');

    const partial = parseNoaaScalesForecast({
      '1': { G: { Scale: '1', Text: 'minor' } },
    }, null);
    assert.equal(partial[0].gScale, 'G1');
    assert.equal(partial[1].gScale, 'Forecast unavailable');
    assert.equal(partial[2].gScale, 'Forecast unavailable');

    const unavailable = parseNoaaScalesForecast(null, null);
    assert.equal(unavailable[0].gScale, 'Forecast unavailable');
    assert.equal(unavailable[1].kpRange, 'Kp —');
  });

  it('interprets NOAA date-time stamps without a zone suffix as UTC', () => {
    assert.equal(formatUtcStamp('2026-12-10T08:11:00'), 'Today, 08:11 UTC');
    assert.equal(formatUtcStamp('2026-12-10 08:11:00.000'), 'Today, 08:11 UTC');
  });

  it('parses official alerts separately from observed event records', () => {
    const alerts = parseNoaaAlerts([
      {
        product_id: 'K05A',
        issue_datetime: '2026-12-10 07:10:00.000',
        message: 'Space Weather Message Code: ALTK05\nSerial Number: 2065\nALERT: Geomagnetic K-index of 5',
      },
    ]);
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].kind, 'alert');
    assert.equal(alerts[0].classification, 'ALTK05');
    assert.equal(alerts[0].source, 'NOAA SWPC');
  });
});

describe('liveSpaceWeather unified payload', () => {
  it('uses the latest Kp observation, not the peak Kp, for the current G-scale', () => {
    const payload = buildUnifiedLivePayload({
      ...emptyInputs,
      kpRaw: [
        { time_tag: '2026-12-10T00:00:00Z', Kp: 6 },
        { time_tag: '2026-12-10T03:00:00Z', Kp: 3 },
      ],
      sources: { noaa: 'live', nasa: 'unavailable', isro: 'not-configured' },
    });
    assert.equal(payload.latestKp, 3);
    assert.equal(payload.peakKp, 6);
    assert.equal(payload.gScale, 'G0');
  });

  it('does not promote a one-minute Kp estimate to an observed Kp or G-scale', () => {
    const payload = buildUnifiedLivePayload({
      ...emptyInputs,
      kp1mRaw: [{ time_tag: '2026-12-10T12:00:00Z', estimated_kp: 8.5 }],
      sources: { noaa: 'live', nasa: 'unavailable', isro: 'not-configured' },
    });
    assert.equal(payload.latestKp, null);
    assert.equal(payload.estimatedKp, 8.5);
    assert.equal(payload.gScale, 'Unavailable');
    assert.deepEqual(payload.kpSlots, []);
  });

  it('keeps NOAA data usable when NASA is unavailable and NASA events usable when NOAA is unavailable', () => {
    const noaaOnly = buildUnifiedLivePayload({
      ...emptyInputs,
      kpRaw: [{ time_tag: '2026-12-10T03:00:00Z', Kp: 5 }],
      sources: { noaa: 'live', nasa: 'unavailable', isro: 'not-configured' },
    });
    assert.equal(noaaOnly.mode, 'live');
    assert.equal(noaaOnly.gScale, 'G1');

    const nasaOnly = buildUnifiedLivePayload({
      ...emptyInputs,
      nasaFlaresRaw: [{ flrID: 'flr-a', classType: 'M1.0', peakTime: '2026-12-10T04:00:00Z' }],
      sources: { noaa: 'unavailable', nasa: 'live', isro: 'not-configured' },
    });
    assert.equal(nasaOnly.mode, 'live');
    assert.equal(nasaOnly.flareClass, 'Unavailable');
    assert.equal(nasaOnly.recentEvents.length, 1);
    assert.equal(nasaOnly.recentEvents[0].source, 'NASA DONKI');
  });

  it('returns fallback/unavailable measurements when all providers fail, with no synthetic event rows', () => {
    const payload = buildUnifiedLivePayload(emptyInputs);
    assert.equal(payload.mode, 'fallback');
    assert.equal(payload.latestKp, null);
    assert.equal(payload.gScale, 'Unavailable');
    assert.equal(payload.solarWindSpeed, null);
    assert.equal(payload.flareClass, 'Unavailable');
    assert.deepEqual(payload.kpSlots, []);
    assert.deepEqual(payload.windHistory, []);
    assert.deepEqual(payload.recentEvents, []);
  });

  it('creates only genuine, chronologically sorted event and alert records', () => {
    const payload = buildUnifiedLivePayload({
      ...emptyInputs,
      nasaFlaresRaw: [
        { flrID: 'older', classType: 'C1.0', peakTime: '2026-12-09T01:00:00Z' },
        { flrID: 'newer', classType: 'M1.0', peakTime: '2026-12-10T01:00:00Z' },
      ],
      nasaCmesRaw: [{ activityID: 'cme-1', startTime: '2026-12-10T05:00:00Z' }],
      nasaGstRaw: [{
        gstID: 'gst-1',
        startTime: '2026-12-10T02:00:00Z',
        allKpIndex: [{ kpIndex: '4.0' }, { kpIndex: '7.0' }],
      }],
      alertsRaw: [{ product_id: 'K05A', issue_datetime: '2026-12-10 06:00:00Z', message: 'ALERT: Kp 5' }],
      sources: { noaa: 'live', nasa: 'live', isro: 'not-configured' },
    });
    assert.equal(payload.recentEvents.length, 3);
    assert.equal(payload.recentEvents[0].kind, 'alert');
    assert.equal(payload.recentEvents[1].id, 'cme-1');
    assert.equal(payload.recentEvents[2].id, 'gst-1');
    assert.equal(payload.recentEvents[2].title, 'Geomagnetic Storm (Kp 7.0)');
    assert.ok(payload.recentEvents.every((item) => item.eventTimeIso));
  });

  it('does not create event timestamps when the source timestamp is missing', () => {
    assert.equal(formatUtcStamp(null), 'Unavailable');
    const payload = buildUnifiedLivePayload({
      ...emptyInputs,
      nasaFlaresRaw: [{ flrID: 'missing-time', classType: 'M1.0' }],
      sources: { noaa: 'unavailable', nasa: 'live', isro: 'not-configured' },
    });
    assert.deepEqual(payload.recentEvents, []);
  });
});
