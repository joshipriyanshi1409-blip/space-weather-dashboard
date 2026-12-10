import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Flame,
  GraduationCap,
  MapPin,
  Radio,
  RefreshCw,
  Satellite,
  Sparkles,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import {
  DID_YOU_KNOW_FACTS,
  FORECAST_DAYS,
  LEARN_TOPICS,
  pickNextFactIndex,
  RECENT_EVENTS,
} from '../data/spaceWeatherData';
import { formatUtcStamp, LiveSpaceWeatherPayload } from '../utils/liveSpaceWeather';
import { ImpactTileState, TimelineState } from '../utils/spaceWeatherTimeline';
import { KpIndexChart } from './KpIndexChart';
import { SolarActivityGauge } from './SolarActivityGauge';
import { SolarWindCard } from './SolarWindCard';
import { NavTab, TopNav } from './TopNav';
import { AlertPreferencesPanel, AlertToasts, useAlertPrefs } from './AlertPreferences';
import { ClassroomMode } from './ClassroomMode';
import { EventComparisonChart } from './EventComparisonChart';
import { GlossaryText, GlossaryTerm, useGlossaryPopover } from './GlossaryText';
import { GLOSSARY } from '../data/glossary';

interface DashboardOverlayProps {
  timeline: TimelineState;
  liveData: LiveSpaceWeatherPayload | null;
  dataMode: 'live' | 'simulation';
  isRefreshingLive: boolean;
  onSelectLiveMode: () => void;
  onRefreshLive: () => void;
  onJumpToStage: (stage: 1 | 2 | 3 | 4 | 5, subProgress?: number) => void;
}

interface DetailInfo {
  tag: string;
  title: string;
  body: string;
  meta: string;
}

function ImpactTileIcon({ id }: { id: ImpactTileState['id'] }) {
  switch (id) {
    case 'satellites':
      return <Satellite className="h-4 w-4 text-[#93c5fd]" aria-hidden="true" />;
    case 'gps':
      return <MapPin className="h-4 w-4 text-[#f472b6]" aria-hidden="true" />;
    case 'radio':
      return <Radio className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />;
    case 'power':
      return <Zap className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />;
  }
}

function EventIcon({ severity }: { severity: 'orange' | 'amber' | 'violet' }) {
  if (severity === 'orange') {
    return (
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-orange-400/40 bg-orange-500/20 text-orange-300">
        <Sun className="h-4 w-4" aria-hidden="true" />
      </div>
    );
  }
  if (severity === 'amber') {
    return (
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/20 text-amber-300">
        <Flame className="h-4 w-4" aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-purple-400/40 bg-purple-500/20 text-purple-300">
      <Sparkles className="h-4 w-4" aria-hidden="true" />
    </div>
  );
}

export const DashboardOverlay: React.FC<DashboardOverlayProps> = ({
  timeline,
  liveData,
  dataMode,
  isRefreshingLive,
  onSelectLiveMode,
  onRefreshLive,
  onJumpToStage,
}) => {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [detail, setDetail] = useState<DetailInfo | null>(null);
  const [factIdx, setFactIdx] = useState<number>(() => pickNextFactIndex());
  const [alertsOpen, setAlertsOpen] = useState<boolean>(false);
  const glossary = useGlossaryPopover();

  // Live mode remains live even when one or more providers are unavailable.
  // Missing live observations must never be replaced with simulated dashboard values.
  const useLive = dataMode === 'live';

  const flareClass = useLive ? liveData?.flareClass ?? 'Unavailable' : timeline.flareClass;
  const solarStatus = useLive ? liveData?.solarStatus ?? 'Unavailable' : timeline.solarStatus;
  const solarGaugeRatio = useLive ? liveData?.solarGaugeRatio ?? 0.05 : timeline.solarGaugeRatio;
  const gScale = useLive ? liveData?.gScale ?? 'Unavailable' : timeline.gScale;
  const stormTitle = useLive ? liveData?.stormTitle ?? 'Awaiting live observations' : timeline.stormTitle;
  const stormSubtitle = useLive
    ? liveData?.stormSubtitle ?? 'No successful space-weather observation has been retrieved yet.'
    : timeline.stormSubtitle;
  const solarWindSpeed = useLive ? liveData?.solarWindSpeed ?? null : timeline.solarWindSpeed;
  const solarWindStatus = useLive ? liveData?.solarWindStatus ?? 'Unavailable' : undefined;
  const activityMix = useLive ? liveData?.activityMix ?? 0.08 : timeline.activityMix;
  const unavailableImpactTiles: ImpactTileState[] = [
    { id: 'satellites', label: 'Satellites', status: 'Unavailable', tone: 'amber' },
    { id: 'gps', label: 'GPS', status: 'Unavailable', tone: 'amber' },
    { id: 'radio', label: 'Radio', status: 'Unavailable', tone: 'amber' },
    { id: 'power', label: 'Power', status: 'Unavailable', tone: 'amber' },
  ];
  const impactTiles = useLive ? liveData?.impactTiles ?? unavailableImpactTiles : timeline.impactTiles;
  const unavailableForecast = [
    { day: 'Tomorrow', gScale: 'Forecast unavailable', label: 'Forecast unavailable', tone: 'green' as const, kpRange: 'Kp —', flareProb: 'Unavailable' },
    { day: '+2 Days', gScale: 'Forecast unavailable', label: 'Forecast unavailable', tone: 'green' as const, kpRange: 'Kp —', flareProb: 'Unavailable' },
    { day: '+3 Days', gScale: 'Forecast unavailable', label: 'Forecast unavailable', tone: 'green' as const, kpRange: 'Kp —', flareProb: 'Unavailable' },
  ];
  const forecastList = useLive
    ? liveData?.forecast ?? unavailableForecast
    : FORECAST_DAYS.map((d, i) =>
        i === 0
          ? {
              ...d,
              day: 'Today',
              gScale: timeline.todayForecastScale,
              label: timeline.todayForecastLabel,
              tone: (timeline.activityLevel === 'elevated' ? 'amber' : 'yellow') as
                | 'amber'
                | 'yellow'
                | 'green',
            }
          : d
      );
  const recentEvents = useLive
    ? liveData?.recentEvents ?? []
    : RECENT_EVENTS.map((ev) => ({ ...ev, source: 'Simulated Sample' as const }));

  const isElevated = useLive
    ? Boolean(liveData && (liveData.activityMix >= 0.45 || (liveData.gScale !== 'G0' && liveData.gScale !== 'Unavailable')))
    : timeline.activityLevel === 'elevated';

  const feedState = (key: string) => liveData?.sources.feeds?.[key]?.status ?? 'unavailable';
  const feedStateText = (key: string) => {
    const state = feedState(key);
    if (state === 'live') return 'live';
    if (state === 'stale') return 'stale';
    if (state === 'rate-limited') return 'rate-limited';
    if (state === 'authentication-required') return 'auth required';
    if (state === 'invalid-response') return 'invalid data';
    if (state === 'timeout') return 'timeout';
    if (state === 'network-error') return 'network error';
    if (state === 'http-error') return 'HTTP error';
    return 'unavailable';
  };
  const feedLastSuccess = (key: string) => formatUtcStamp(liveData?.sources.feeds?.[key]?.lastSuccessfulAt);
  const hasStaleFeeds = Object.values(liveData?.sources.feeds ?? {}).some((feed) => feed.status === 'stale');
  const sourceNames = [
    liveData?.sources.noaa === 'live' ? 'NOAA' : null,
    liveData?.sources.nasa === 'live' ? 'NASA' : null,
    liveData?.sources.isro === 'live' ? 'ISRO' : null,
  ].filter(Boolean).join(' · ');

  const stage4Or5Opacity = Math.min(1, timeline.solarSpotlightOpacity + timeline.dashboardOpacity);
  const solarCardOpacity = Math.min(1, timeline.solarSpotlightOpacity + timeline.cardsOpacity);
  const showDashboard = stage4Or5Opacity > 0.02;
  const currentFact = DID_YOU_KNOW_FACTS[factIdx] ?? DID_YOU_KNOW_FACTS[0];

  // Alerts watch what the dashboard is showing (live or simulated) once the dashboard is on screen.
  const alerts = useAlertPrefs({ gScale, flareClass }, showDashboard);
  const prefersReducedMotion =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  const handleSelectTab = (tab: NavTab) => {
    setDetail(null);
    setActiveTab(tab);
  };

  const inspectTile = (tile: ImpactTileState) => {
    const descriptions: Record<ImpactTileState['id'], string> = {
      satellites:
        'Strong space-weather conditions can affect spacecraft operations, charging environments, and atmospheric drag on low-Earth-orbit satellites. These are potential impacts, not confirmed spacecraft faults.',
      gps:
        'Geomagnetic disturbances can affect ionospheric conditions and may reduce positioning accuracy in some circumstances.',
      radio:
        'Solar flares can increase ionospheric absorption and disrupt some high-frequency radio communications, particularly on the sunlit side of Earth.',
      power:
        'Strong geomagnetic storms can induce currents in power networks. Actual impacts depend on storm conditions and local infrastructure.',
    };

    setDetail({
      tag: `${gScale} Impact Assessment`,
      title: `${tile.label} — ${tile.status}`,
      body: descriptions[tile.id],
      meta: `Solar Wind: ${solarWindSpeed === null ? 'Unavailable' : `${solarWindSpeed} km/s`} · Flare background: ${flareClass}`, 
    });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Stage 4 (in-place Solar Activity intro) & Stage 5 (Translucent SpaceWeather Hub Dashboard) */}
      {showDashboard && (
        <div
          data-testid="stage5-dashboard"
          className="flex h-full w-full flex-col overflow-y-auto lg:overflow-visible"
        >
          <TopNav
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            activityLevel={isElevated ? 'elevated' : 'normal'}
            dataMode={dataMode}
            isLiveConnected={Boolean(liveData && liveData.mode === 'live')}
            isRefreshing={isRefreshingLive}
            opacity={stage4Or5Opacity}
            onSelectLiveMode={onSelectLiveMode}
            onSelectActivityLevel={(lvl) => onJumpToStage(5, lvl === 'elevated' ? 0.96 : 0.79)}
            onRefreshLive={onRefreshLive}
            onToggleAlerts={() => setAlertsOpen((o) => !o)}
            alertsOn={alerts.prefs.enabled}
            alertCount={alerts.activeCount}
          />

          {alertsOpen && (
            <AlertPreferencesPanel
              prefs={alerts.prefs}
              onChange={alerts.setPrefs}
              onClose={() => setAlertsOpen(false)}
              onTest={() =>
                alerts.notify('Test alert', 'This is how a space weather alert will look. Nothing is wrong with the Sun.')
              }
            />
          )}
          <AlertToasts toasts={alerts.toasts} onDismiss={alerts.dismissToast} />

          {activeTab === 'dashboard' ? (
            <main className="pointer-events-none mx-auto flex w-full max-w-[1380px] flex-1 flex-col justify-between px-4 pb-5 pt-2 sm:px-7 sm:pb-6 sm:pt-3 lg:pr-14">
              {/* Centered Hero Title */}
              <div
                data-testid="dashboard-hero"
                style={{
                  opacity: stage4Or5Opacity,
                  transform: `translateY(${(1 - stage4Or5Opacity) * 14}px)`,
                }}
                className="pointer-events-none mt-[180px] text-center sm:mt-1"
              >
                <h1 className="text-2xl font-bold tracking-tight text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.75)] sm:text-[34px] lg:text-[38px]">
                  Space Weather Dashboard
                </h1>
                <p className="mt-1 text-xs text-[#c7d7ef] drop-shadow-[0_1px_10px_rgba(0,0,0,0.85)] sm:text-sm">
                  {useLive
                    ? 'Live provider data · observations and feed status shown below'
                    : 'Simulated solar activity and its potential impact on Earth'}
                </p>

                {/* Mobile quick Live / Normal / Elevated switcher */}
                <div className="pointer-events-auto mt-2.5 inline-flex items-center rounded-lg border border-[#3a6ec4]/45 bg-[#071530]/75 p-0.5 font-mono text-[11px] md:hidden">
                  <button
                    type="button"
                    onClick={onSelectLiveMode}
                    className={`cursor-pointer rounded-md px-2.5 py-0.5 ${
                      dataMode === 'live' ? 'bg-sky-500/30 text-sky-100' : 'text-[#9bb4da]'
                    }`}
                  >
                    Live
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToStage(5, 0.79)}
                    className={`cursor-pointer rounded-md px-2.5 py-0.5 ${
                      dataMode === 'simulation' && !isElevated
                        ? 'bg-emerald-500/25 text-emerald-200'
                        : 'text-[#9bb4da]'
                    }`}
                  >
                    Normal
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToStage(5, 0.96)}
                    className={`cursor-pointer rounded-md px-2.5 py-0.5 ${
                      dataMode === 'simulation' && isElevated
                        ? 'bg-orange-500/30 text-orange-200'
                        : 'text-[#9bb4da]'
                    }`}
                  >
                    Elevated
                  </button>
                </div>
              </div>

              {/* Asymmetric 12-Column SpaceWeather Hub Layout */}
              <div className="mt-4 grid grid-cols-1 items-end gap-3.5 lg:mt-auto lg:grid-cols-12 lg:gap-4">
                {/* LEFT 7 COLUMNS: 2x2 Grid (Solar Activity stays right here in position) */}
                <div
                  data-testid="left-dashboard-grid"
                  className="grid grid-cols-1 gap-3.5 sm:grid-cols-12 lg:col-span-7"
                >
                  {/* Row 1 Left: Solar Activity Arc Gauge (introduces in-place during Stage 4) */}
                  <div
                    style={{
                      opacity: solarCardOpacity,
                      transform: `translateY(${(1 - solarCardOpacity) * 18}px)`,
                    }}
                    className="pointer-events-auto sm:col-span-5"
                  >
                    <SolarActivityGauge
                      flareClass={flareClass}
                      solarStatus={solarStatus}
                      gaugeRatio={solarGaugeRatio}
                      isElevated={useLive ? solarStatus === 'High' || solarStatus === 'Extreme' : isElevated}
                      onInspect={() =>
                        setDetail({
                          tag: useLive ? 'NOAA GOES-Primary Live X-Ray' : 'Solar X-Ray Telemetry',
                          title: `X-ray Background ${flareClass} (${solarStatus})`,
                          body: useLive
                            ? 'This value classifies the latest GOES 0.1–0.8 nm soft X-ray measurement. It describes the current X-ray background and is not the classification of an individual flare event.'
                            : 'The simulated solar X-ray background level is part of the educational space-weather sequence.',
                          meta: useLive
                            ? `${liveData?.latestFlareSummary ?? 'X-ray data unavailable'} · Observation: ${formatUtcStamp(liveData?.xrayObservationTimeIso)}`
                            : 'Simulated GOES-class soft X-ray flux',
                        })
                      }
                    />
                  </div>

                  {/* Row 1 Right: Space Weather Forecast */}
                  <section
                    data-testid="forecast-summary-card"
                    style={{
                      opacity: timeline.cardsOpacity,
                      transform: `translateY(${(1 - timeline.cardsOpacity) * 18}px)`,
                    }}
                    className={`sw-glass-card flex flex-col justify-between rounded-2xl border border-[#4682ff]/40 p-4 sm:col-span-7 ${
                      timeline.cardsOpacity > 0.05 ? 'pointer-events-auto' : 'pointer-events-none'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-sky-400" aria-hidden="true" />
                        <h3 className="text-sm font-semibold tracking-tight text-white">
                          Space Weather Forecast
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectTab('forecast')}
                        className="cursor-pointer font-mono text-[11px] text-sky-300 hover:text-white"
                      >
                        3-Day →
                      </button>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                      {forecastList.map((item) => (
                        <div
                          key={item.day}
                          className="rounded-xl border border-white/5 bg-[#06122b]/45 px-2 py-2.5"
                        >
                          <div className="text-xs font-medium text-[#b8cce8]">{item.day}</div>
                          <div
                            className={`mt-1 text-xl font-bold ${
                              item.tone === 'amber'
                                ? 'text-[#ffa41b]'
                                : item.tone === 'yellow'
                                ? 'text-[#ffd43b]'
                                : 'text-[#36e26b]'
                            }`}
                          >
                            {item.gScale}
                          </div>
                          <div
                            className={`text-xs font-semibold ${
                              item.tone === 'amber'
                                ? 'text-[#ffa41b]'
                                : item.tone === 'yellow'
                                ? 'text-[#ffd43b]'
                                : 'text-[#36e26b]'
                            }`}
                          >
                            {item.label}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Row 2 Left: Geomagnetic Activity (Kp Index) */}
                  <div
                    style={{ opacity: timeline.chartsOpacity }}
                    className={`sm:col-span-7 ${
                      timeline.chartsOpacity > 0.05 ? 'pointer-events-auto' : 'pointer-events-none'
                    }`}
                  >
                    <KpIndexChart
                      activityMix={activityMix}
                      liveSlots={useLive ? liveData?.kpSlots ?? [] : undefined}
                      onInspect={() =>
                        setDetail({
                          tag: useLive ? 'NOAA SWPC Planetary Kp' : 'Planetary Geomagnetic Index',
                          title: `Kp Index — ${gScale} Activity`,
                          body: 'The 3-hour Kp index quantifies horizontal geomagnetic field fluctuations from 0 (quiet) to 9 (extreme storming).',
                          meta: useLive
                            ? `Latest observation: ${formatUtcStamp(liveData?.latestKpTimeIso)} · Latest Kp ${liveData?.latestKp?.toFixed(2) ?? 'Unavailable'} · Peak Kp ${liveData?.peakKp?.toFixed(2) ?? 'Unavailable'} · 1-min estimate ${liveData?.estimatedKp?.toFixed(2) ?? 'Unavailable'}`
                            : 'Simulated planetary Kp storm sequence',
                        })
                      }
                    />
                  </div>

                  {/* Row 2 Right: Solar Wind (Speed) */}
                  <div
                    style={{ opacity: timeline.chartsOpacity }}
                    className={`sm:col-span-5 ${
                      timeline.chartsOpacity > 0.05 ? 'pointer-events-auto' : 'pointer-events-none'
                    }`}
                  >
                    <SolarWindCard
                      solarWindSpeed={solarWindSpeed}
                      windStatusLabel={solarWindStatus}
                      activityMix={activityMix}
                      isElevated={isElevated}
                      liveHistory={useLive ? liveData?.windHistory ?? [] : undefined}
                      onInspect={() =>
                        setDetail({
                          tag: useLive ? 'DSCOVR / L1 Live Solar Wind' : 'L1 Solar Wind Stream',
                          title: `Bulk Plasma Speed: ${solarWindSpeed === null ? 'Unavailable' : `${solarWindSpeed} km/s`}`,
                          body: 'Solar wind plasma measured at the Sun-Earth L1 Lagrange point drives magnetopause compression and auroral energy transfer.',
                          meta: useLive
                            ? `Observation: ${formatUtcStamp(liveData?.solarWindTimeIso)} · Feed: ${feedStateText('noaaWindSpeed')}`
                            : 'Simulated L1 upstream solar wind telemetry',
                        })
                      }
                    />
                  </div>
                </div>

                {/* RIGHT 5 COLUMNS: 3 Stacked Translucent Cards */}
                <div
                  data-testid="right-dashboard-stack"
                  style={{
                    opacity: timeline.cardsOpacity,
                    transform: `translateY(${(1 - timeline.cardsOpacity) * 16}px)`,
                  }}
                  className={`flex flex-col gap-3.5 lg:col-span-5 ${
                    timeline.cardsOpacity > 0.05 ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  {/* 1. Current Space Weather */}
                  <section
                    data-testid="current-space-weather-card"
                    className={`sw-glass-card rounded-2xl border p-4 ${
                      isElevated ? 'border-[#ff9c38]/45' : 'border-[#4682ff]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${sourceNames ? 'bg-[#36e26b]' : hasStaleFeeds ? 'bg-[#ffbe2e]' : 'bg-[#7b8ba8]'}`}
                          aria-hidden="true"
                        />
                        <h3 className="text-sm font-semibold tracking-tight text-white">
                          Current Space Weather
                        </h3>
                      </div>
                      <span className="font-mono text-[11px] text-[#84d8b0]">
                        {useLive
                          ? sourceNames
                            ? `● ${sourceNames}${hasStaleFeeds ? ' · Stale cached feeds' : ''}`
                            : hasStaleFeeds
                            ? '◐ Stale cached data'
                            : '○ No live sources'
                          : '◆ Simulated Sample'}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3.5">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl font-bold text-white shadow-lg ${
                          isElevated
                            ? 'bg-gradient-to-br from-[#ff9f1c] to-[#d95800] shadow-orange-500/30'
                            : 'bg-gradient-to-br from-[#38bdf8] to-[#1d6ae5] shadow-sky-500/25'
                        }`}
                      >
                        {gScale}
                      </div>
                      <div className="min-w-0">
                        <div
                          className={`truncate text-base font-bold ${
                            isElevated ? 'text-[#ffbe3b]' : 'text-[#7dd3fc]'
                          }`}
                        >
                          {stormTitle}
                        </div>
                        <div className="truncate text-xs text-[#b8cce8]">{stormSubtitle}</div>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-4 gap-2">
                      {impactTiles.map((tile) => (
                        <button
                          key={tile.id}
                          type="button"
                          data-testid={`impact-tile-${tile.id}`}
                          onClick={() => inspectTile(tile)}
                          className="flex cursor-pointer flex-col items-center rounded-xl border border-[#4682ff]/25 bg-[#061430]/55 px-1.5 py-2 text-center transition-colors hover:border-sky-400/60 hover:bg-[#0b1f48]/70"
                        >
                          <ImpactTileIcon id={tile.id} />
                          <span className="mt-1 text-[11px] font-medium text-[#d8e6fb]">
                            {tile.label}
                          </span>
                          <span
                            className={`mt-0.5 flex items-center gap-0.5 text-[11px] font-semibold ${
                              tile.tone === 'amber' ? 'text-[#ffbe2e]' : 'text-[#36e26b]'
                            }`}
                          >
                            {tile.tone === 'amber' ? (
                              <AlertTriangle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                            ) : (
                              <CheckCircle2 className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                            )}
                            <span>{tile.status}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* 2. Recent Solar Events */}
                  <section
                    data-testid="recent-events-card"
                    style={{ opacity: timeline.chartsOpacity }}
                    className="sw-glass-card rounded-2xl border border-[#4682ff]/40 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold tracking-tight text-white">
                        Recent Solar Events
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleSelectTab('impacts')}
                        className="cursor-pointer text-xs font-medium text-sky-300 transition-colors hover:text-white"
                      >
                        View All →
                      </button>
                    </div>

                    <ul className="mt-2 divide-y divide-[#3b6bb8]/25">
                      {recentEvents.length === 0 ? (
                        <li className="px-1.5 py-3 text-xs text-[#9eb6dc]">No recent events available</li>
                      ) : recentEvents.map((ev) => (
                        <li key={ev.id}>
                          <button
                            type="button"
                            onClick={() =>
                              setDetail({
                                tag: `${ev.source} · ${ev.classification}`,
                                title: ev.title,
                                body: ev.description,
                                meta: `${ev.timestamp} · ${ev.speedOrPeak}`,
                              })
                            }
                            className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg px-1.5 py-2 text-left transition-colors hover:bg-white/[0.05]"
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <EventIcon severity={ev.severity} />
                              <span className="truncate text-[13px] font-medium text-[#edf4ff]">
                                {ev.title}
                              </span>
                            </span>
                            <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#9eb6dc]">
                              {ev.timestamp}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>

                  {/* 3. Did You Know? (fresh rotated fact on every visit + New Fact button) */}
                  <section
                    data-testid="did-you-know-card"
                    style={{ opacity: timeline.chartsOpacity }}
                    className="sw-glass-card flex items-center justify-between gap-3.5 rounded-2xl border border-[#4682ff]/40 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <GraduationCap className="h-4 w-4 text-sky-400" aria-hidden="true" />
                          <h3 className="text-sm font-semibold tracking-tight text-white">
                            Did You Know?
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFactIdx((prev) => pickNextFactIndex(prev))}
                          title="Show another space weather fact"
                          aria-label="New space weather fact"
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] text-sky-200 transition-colors hover:bg-sky-500/25"
                        >
                          <RefreshCw className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>New Fact</span>
                        </button>
                      </div>
                      <p data-testid="did-you-know-text" className="mt-1.5 text-xs leading-relaxed text-[#c4d6f0]">
                        <GlossaryText text={currentFact.text} />
                      </p>
                    </div>

                    {/* Procedural Aurora Curtain Preview Thumbnail */}
                    <div
                      aria-hidden="true"
                      className="relative h-[74px] w-[108px] shrink-0 overflow-hidden rounded-xl border border-emerald-400/25 bg-[#020816]"
                    >
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            'radial-gradient(ellipse at 65% 42%, rgba(45, 255, 165, 0.72) 0%, rgba(34, 211, 238, 0.35) 38%, rgba(124, 58, 237, 0.25) 68%, transparent 100%)',
                        }}
                      />
                      <div
                        className="absolute inset-x-0 bottom-0 h-5"
                        style={{
                          background:
                            'linear-gradient(180deg, transparent 0%, rgba(2, 10, 24, 0.95) 65%)',
                        }}
                      />
                    </div>
                  </section>
                </div>
              </div>
            </main>
          ) : (
            /* Secondary Interactive Tab Panel: Forecast / Impacts / Learn */
            <main className="pointer-events-auto mx-auto my-auto w-full max-w-4xl px-4 py-6">
              <div className="sw-glass-card max-h-[calc(100vh-7.5rem)] overflow-y-auto overscroll-contain rounded-2xl border border-[#4682ff]/50 p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Activity className="h-5 w-5 text-sky-400" aria-hidden="true" />
                    <h2 className="text-lg font-bold text-white">
                      {activeTab === 'forecast'
                        ? useLive
                          ? '3-Day NOAA SWPC Geomagnetic Forecast'
                          : '3-Day Geomagnetic Outlook (Simulated)'
                        : activeTab === 'impacts'
                        ? 'System Impacts, Live Agencies & Event Log'
                        : activeTab === 'classroom'
                        ? 'Classroom: Sun–Earth Explorer & Quiz'
                        : 'Space Weather Mechanics'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('dashboard')}
                    className="cursor-pointer rounded-lg border border-sky-400/35 px-3 py-1 text-xs font-semibold text-sky-200 hover:bg-sky-500/15"
                  >
                    Back to Dashboard
                  </button>
                </div>

                {activeTab === 'forecast' && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {forecastList.map((item) => (
                      <div
                        key={item.day}
                        className="rounded-xl border border-[#4682ff]/35 bg-[#051129]/65 p-4"
                      >
                        <div className="text-xs font-medium text-[#9fb6da]">{item.day}</div>
                        <div
                          className={`mt-1 text-2xl font-bold ${
                            item.tone === 'amber'
                              ? 'text-[#ffa41b]'
                              : item.tone === 'yellow'
                              ? 'text-[#ffd43b]'
                              : 'text-[#36e26b]'
                          }`}
                        >
                          {item.gScale}
                        </div>
                        <div className="text-sm font-semibold text-white">{item.label}</div>
                        <div className="mt-3 space-y-1 border-t border-white/10 pt-2 font-mono text-xs text-[#b8cce8]">
                          <div>{item.kpRange}</div>
                          <div>{item.flareProb}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'impacts' && (
                  <div className="mt-4 space-y-4">
                    {/* Agency Feed Connectivity Status */}
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <div className="rounded-xl border border-[#4682ff]/30 bg-[#051129]/65 p-3">
                        <div className="text-xs font-semibold text-white">NOAA SWPC</div>
                        <div className="mt-1 font-mono text-[11px] text-emerald-300">
                          {liveData?.sources.noaa === 'live'
                            ? '● Live · one or more feeds responding'
                            : '○ No live NOAA feeds'}
                        </div>
                        <div className="mt-1 text-[10px] leading-relaxed text-[#8eaad4]" title={`Last Kp success: ${feedLastSuccess('noaaKp')}; last X-ray success: ${feedLastSuccess('noaaXray')}`}>
                          Kp {feedStateText('noaaKp')} · 1m {feedStateText('noaaKp1m')} · Wind {feedStateText('noaaWindSpeed')} · RTSW {feedStateText('noaaWindHistory')} · Bz {feedStateText('noaaWindMagField')} · GOES {feedStateText('noaaXray')} · Flare {feedStateText('noaaXrayFlares')} · Scales {feedStateText('noaaScales')} · Prob. {feedStateText('noaaSolarProbabilities')} · Alerts {feedStateText('noaaAlerts')}
                        </div>
                        <div className="mt-1 text-[10px] text-[#8eaad4]">Kp last success: {feedLastSuccess('noaaKp')}</div>
                      </div>
                      <div className="rounded-xl border border-[#4682ff]/30 bg-[#051129]/65 p-3">
                        <div className="text-xs font-semibold text-white">NASA DONKI</div>
                        <div
                          className={`mt-1 font-mono text-[11px] ${
                            liveData?.sources.nasa === 'live'
                              ? 'text-emerald-300'
                              : 'text-amber-300'
                          }`}
                        >
                          {liveData?.sources.nasa === 'live'
                            ? '● Live · one or more catalogs responding'
                            : liveData?.sources.nasa === 'rate-limited'
                            ? '◐ Rate limited'
                            : '○ No live DONKI catalogs'}
                        </div>
                        <div className="mt-1 text-[10px] leading-relaxed text-[#8eaad4]" title={`Last FLR success: ${feedLastSuccess('nasaFlares')}; last CME success: ${feedLastSuccess('nasaCmes')}; last GST success: ${feedLastSuccess('nasaStorms')}`}>
                          FLR {feedStateText('nasaFlares')} · CME {feedStateText('nasaCmes')} · GST {feedStateText('nasaStorms')}
                        </div>
                        <div className="mt-1 text-[10px] text-[#8eaad4]">FLR last success: {feedLastSuccess('nasaFlares')}</div>
                      </div>
                      <div className="rounded-xl border border-[#4682ff]/30 bg-[#051129]/65 p-3">
                        <div className="text-xs font-semibold text-white">ISRO Aditya-L1</div>
                        <div
                          className={`mt-1 font-mono text-[11px] ${
                            liveData?.sources.isro === 'live'
                              ? 'text-emerald-300'
                              : 'text-sky-300'
                          }`}
                        >
                          {liveData?.sources.isro === 'live'
                            ? '● Live · configured endpoint responding'
                            : liveData?.sources.isro === 'portal-auth-required'
                            ? '◐ Authentication required'
                            : liveData?.sources.isro === 'unavailable'
                            ? '○ Configured source unavailable'
                            : '○ Not configured'}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {impactTiles.map((tile) => (
                        <div
                          key={tile.id}
                          className="rounded-xl border border-[#4682ff]/35 bg-[#051129]/65 p-3"
                        >
                          <div className="flex items-center gap-2 text-xs font-semibold text-white">
                            <ImpactTileIcon id={tile.id} />
                            <span>{tile.label}</span>
                          </div>
                          <div
                            className={`mt-1.5 text-sm font-bold ${
                              tile.tone === 'amber' ? 'text-[#ffbe2e]' : 'text-[#36e26b]'
                            }`}
                          >
                            {tile.status}
                          </div>
                        </div>
                      ))}
                    </div>

                    <EventComparisonChart
                      useLive={useLive}
                      activityMix={activityMix}
                      kpSlots={liveData?.kpSlots ?? []}
                      windHistory={liveData?.windHistory ?? []}
                      events={recentEvents.map((ev) => ({
                        id: ev.id,
                        title: ev.title,
                        timestamp: ev.timestamp,
                        severity: ev.severity,
                        eventTimeIso: 'eventTimeIso' in ev ? ev.eventTimeIso : null,
                      }))}
                    />

                    <div className="space-y-2">
                      {recentEvents.length === 0 ? (
                        <div className="rounded-xl border border-[#4682ff]/25 bg-[#051129]/45 p-3 text-xs text-[#b5c9e8]">
                          No recent events available
                        </div>
                      ) : recentEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="flex flex-col justify-between gap-1 rounded-xl border border-[#4682ff]/30 bg-[#051129]/55 p-3 sm:flex-row sm:items-center"
                        >
                          <div className="flex items-center gap-3">
                            <EventIcon severity={ev.severity} />
                            <div>
                              <div className="text-sm font-semibold text-white">
                                {ev.title}{' '}
                                {'kind' in ev && ev.kind === 'alert' ? <span className="ml-1 font-mono text-[10px] text-amber-300">[ALERT]</span> : null}
                                <span className="ml-1 font-mono text-[10px] text-sky-300">
                                  ({ev.source})
                                </span>
                              </div>
                              <div className="text-xs text-[#b5c9e8]">{ev.description}</div>
                            </div>
                          </div>
                          <div className="shrink-0 font-mono text-xs text-sky-300">
                            {ev.timestamp}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'classroom' && <ClassroomMode reducedMotion={prefersReducedMotion} />}

                {activeTab === 'learn' && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {LEARN_TOPICS.map((topic) => (
                      <article
                        key={topic.id}
                        className="rounded-xl border border-[#4682ff]/35 bg-[#051129]/65 p-4"
                      >
                        <span className="inline-block rounded border border-sky-400/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-sky-300">
                          {topic.badge}
                        </span>
                        <h3 className="mt-2 text-sm font-bold text-white">{topic.title}</h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#b4c8e6]">
                          <GlossaryText text={topic.summary} />
                        </p>
                      </article>
                    ))}
                  </div>
                )}

                {activeTab === 'learn' && (
                  <section data-testid="glossary-section" className="mt-5 border-t border-white/10 pt-4">
                    <h3 className="text-sm font-bold text-white">Glossary</h3>
                    <p className="mt-0.5 text-xs text-[#9fb6da]">
                      Tap a word to see what it means. You will also find dotted underlines on hard words across the dashboard.
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {GLOSSARY.map((entry) => (
                        <span
                          key={entry.id}
                          className="rounded-lg border border-[#4682ff]/30 bg-[#051129]/65 px-2.5 py-1 text-xs"
                        >
                          <GlossaryTerm entry={entry} onToggle={glossary.toggle} active={glossary.openId === entry.id}>
                            {entry.term}
                          </GlossaryTerm>
                        </span>
                      ))}
                    </div>
                    {glossary.popover}
                  </section>
                )}
              </div>
            </main>
          )}

          {/* Optional inline detail drawer */}
          {detail && activeTab === 'dashboard' && (
            <div
              data-testid="detail-inspector"
              className="pointer-events-auto fixed bottom-6 left-1/2 z-30 w-[min(92vw,520px)] -translate-x-1/2 rounded-xl border border-sky-400/60 bg-[#040f24]/95 p-4 shadow-[0_12px_40px_rgba(0,0,0,0.8)] backdrop-blur-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-sky-300">
                    {detail.tag}
                  </div>
                  <h4 className="mt-0.5 text-base font-bold text-white">{detail.title}</h4>
                </div>
                <button
                  type="button"
                  aria-label="Close detail panel"
                  onClick={() => setDetail(null)}
                  className="cursor-pointer rounded-lg p-1 text-[#9db4d8] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#c6d7f0]">
                <GlossaryText text={detail.body} />
              </p>
              <div className="mt-2.5 font-mono text-xs text-sky-200">{detail.meta}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
