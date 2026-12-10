import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DashboardOverlay } from './components/DashboardOverlay';
import { ScrollDownHint } from './components/ScrollDownHint';
import { ScrollProgressRail } from './components/ScrollProgressRail';
import { SpaceCanvas } from './components/SpaceCanvas';
import { LiveSpaceWeatherPayload } from './utils/liveSpaceWeather';
import {
  clamp01,
  computeTimelineState,
  lerp,
  STAGE_ANCHORS,
  StoryStage,
} from './utils/spaceWeatherTimeline';

export default function App() {
  const [targetProgress, setTargetProgress] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    const params = new URLSearchParams(window.location.search);
    const explicitProgress = params.get('progress');
    if (explicitProgress !== null) {
      return clamp01(Number.parseFloat(explicitProgress));
    }
    const explicitStage = params.get('stage');
    if (explicitStage !== null) {
      const s = Number.parseInt(explicitStage, 10) as StoryStage;
      if (s >= 1 && s <= 5) return STAGE_ANCHORS[s];
    }
    if (params.get('autostart') === '1') {
      return STAGE_ANCHORS[5];
    }
    return 0;
  });

  const [smoothProgress, setSmoothProgress] = useState<number>(targetProgress);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [liveData, setLiveData] = useState<LiveSpaceWeatherPayload | null>(null);
  const [dataMode, setDataMode] = useState<'live' | 'simulation'>(() => {
    if (typeof window === 'undefined') return 'live';
    const params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'sim' ? 'simulation' : 'live';
  });
  const [isRefreshingLive, setIsRefreshingLive] = useState<boolean>(false);

  const openedAtStartRef = useRef<boolean>(targetProgress < 0.02);
  const smoothRef = useRef<number>(smoothProgress);
  const targetRef = useRef<number>(targetProgress);
  targetRef.current = targetProgress;

  const fetchLiveSpaceWeather = useCallback(async (force = false) => {
    setIsRefreshingLive(true);
    try {
      const res = await fetch(force ? '/api/space-weather?refresh=1' : '/api/space-weather', {
        signal: AbortSignal.timeout(12_000),
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`Space-weather API returned HTTP ${res.status}`);
      const payload = (await res.json()) as LiveSpaceWeatherPayload;
      if (!payload || !payload.sources || !Array.isArray(payload.kpSlots)) {
        throw new Error('Space-weather API returned an invalid payload');
      }
      setLiveData(payload);
    } catch {
      // Retain already retrieved observations, but mark their source data stale.
      setLiveData((previous) => {
        if (!previous) return null;
        const feeds = Object.fromEntries(
          Object.entries(previous.sources.feeds ?? {}).map(([key, feed]) => [
            key,
            feed.status === 'live' ? { ...feed, status: 'stale' as const, message: 'dashboard request failed' } : feed,
          ])
        );
        return {
          ...previous,
          mode: 'fallback',
          sources: { ...previous.sources, noaa: 'unavailable', nasa: 'unavailable', feeds },
        };
      });
    } finally {
      setIsRefreshingLive(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveSpaceWeather(false);
    const intervalId = window.setInterval(() => {
      fetchLiveSpaceWeather(false);
    }, 180_000);
    return () => window.clearInterval(intervalId);
  }, [fetchLiveSpaceWeather]);

  // Detect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Sync initial scrollY if URL parameter requested a specific stage/progress
  useEffect(() => {
    if (targetProgress > 0) {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 0) {
        window.scrollTo({ top: targetProgress * maxScroll, behavior: 'instant' as ScrollBehavior });
      }
    }
    // Only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Native scroll listener drives normalized progress [0..1]
  useEffect(() => {
    const handleScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) {
        setTargetProgress(0);
        return;
      }
      const next = clamp01(window.scrollY / maxScroll);
      setTargetProgress(next);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  // Smooth exponential damping between scroll target and visual timeline
  useEffect(() => {
    if (reducedMotion) {
      smoothRef.current = targetProgress;
      setSmoothProgress(targetProgress);
      return;
    }

    let rafId = 0;
    const tick = () => {
      const diff = targetRef.current - smoothRef.current;
      if (Math.abs(diff) > 0.002) {
        smoothRef.current += diff * 0.28;
        setSmoothProgress(smoothRef.current);
        rafId = requestAnimationFrame(tick);
      } else if (smoothRef.current !== targetRef.current) {
        smoothRef.current = targetRef.current;
        setSmoothProgress(smoothRef.current);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [targetProgress, reducedMotion]);

  const jumpToStage = useCallback(
    (stage: StoryStage, overrideProgress?: number) => {
      if (overrideProgress !== undefined) {
        setDataMode('simulation');
      }
      const p = clamp01(overrideProgress ?? STAGE_ANCHORS[stage]);
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 0) {
        window.scrollTo({
          top: p * maxScroll,
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      }
    },
    [reducedMotion]
  );

  const handleSelectLiveMode = useCallback(() => {
    setDataMode('live');
    if (smoothProgress < 0.76) {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 0) {
        window.scrollTo({
          top: STAGE_ANCHORS[5] * maxScroll,
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      }
    }
  }, [reducedMotion, smoothProgress]);

  const baseTimeline = useMemo(() => computeTimelineState(smoothProgress), [smoothProgress]);

  // In Stage 5 Live mode, sync canvas solar flare & auroral glow to real live NOAA/NASA readings
  const canvasTimeline = useMemo(() => {
    if (
      baseTimeline.stage === 5 &&
      dataMode === 'live' &&
      liveData &&
      liveData.mode === 'live'
    ) {
      const mix = liveData.activityMix;
      return {
        ...baseTimeline,
        flareReach: lerp(0.28, 1.0, mix),
        flareIntensity: lerp(0.32, 1.0, mix),
        solarIntensity: clamp01(0.24 + mix * 0.76),
        magnetosphereStress: lerp(0.2, 0.96, mix),
        earthAuroraGlow: lerp(0.28, 1.0, mix),
      };
    }
    return baseTimeline;
  }, [baseTimeline, dataMode, liveData]);

  const activeModeLabel =
    baseTimeline.stage === 5 && dataMode === 'live' && liveData?.mode === 'live'
      ? 'live'
      : baseTimeline.activityLevel;

  return (
    <div
      data-testid="app-root"
      data-stage={baseTimeline.stage}
      data-activity={activeModeLabel}
      className="relative min-h-screen w-full bg-[#010206] text-[#f2f7ff]"
    >
      {/* Scroll runway providing smooth, reversible 5-stage control */}
      <div className="h-[600vh] w-full" aria-hidden="true" />

      {/* Fixed space canvas (Sun, Earth, magnetic field lines, scroll/live-driven flare) */}
      <SpaceCanvas timeline={canvasTimeline} reducedMotion={reducedMotion} />

      {/* Stage 4 Solar Activity introduction & Stage 5 Dashboard overlay */}
      <DashboardOverlay
        timeline={baseTimeline}
        liveData={liveData}
        dataMode={dataMode}
        isRefreshingLive={isRefreshingLive}
        onSelectLiveMode={handleSelectLiveMode}
        onRefreshLive={() => fetchLiveSpaceWeather(true)}
        onJumpToStage={jumpToStage}
      />

      {/* Opening Stage 1 scroll prompt (displays for ~5.5s or until user starts scrolling down) */}
      <ScrollDownHint
        visibleOnStart={openedAtStartRef.current}
        progress={targetProgress}
        reducedMotion={reducedMotion}
        onStartScroll={() => jumpToStage(2)}
      />

      {/* Discreet right-edge stage rail (hidden in Stage 1-3) */}
      <ScrollProgressRail
        progress={baseTimeline.progress}
        stage={baseTimeline.stage}
        onJumpToStage={jumpToStage}
      />
    </div>
  );
}
