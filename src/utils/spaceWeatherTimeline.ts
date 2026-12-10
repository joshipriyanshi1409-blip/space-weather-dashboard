export type StoryStage = 1 | 2 | 3 | 4 | 5;

export type ActivityLevel = 'normal' | 'elevated';

export interface ImpactTileState {
  id: 'satellites' | 'gps' | 'radio' | 'power';
  label: string;
  status: string;
  tone: 'amber' | 'green';
}

export interface TimelineState {
  /** Clamped normalized scroll progress [0..1] */
  progress: number;
  /** Story stage 1..5 */
  stage: StoryStage;
  stageLabel: string;
  /** 0..1 intensity of solar activity on the Sun surface & corona */
  solarIntensity: number;
  /** 0..1 horizontal reach of the plasma stream from Sun limb toward Earth's magnetosphere */
  flareReach: number;
  /** 0..1 brightness/thickness of the solar plasma flare */
  flareIntensity: number;
  /** 0..1 compression & bow shock reaction of Earth's magnetic field lines */
  magnetosphereStress: number;
  /** 0..1 electric-blue & emerald-green auroral glow around Earth */
  earthAuroraGlow: number;
  /** Visibility [0..1] of Stage 4 prominent Solar Activity spotlight */
  solarSpotlightOpacity: number;
  /** Visibility [0..1] of Stage 5 top nav, hero title, and full dashboard */
  dashboardOpacity: number;
  /** Staggered [0..1] reveal of main dashboard cards */
  cardsOpacity: number;
  /** Staggered [0..1] reveal of lower Kp / Solar Wind / Did You Know cards */
  chartsOpacity: number;
  /** Continuous [0..1] mix between Normal (0) and Elevated (1) dashboard readings */
  activityMix: number;
  /** Discrete state label for dashboard status text & colors */
  activityLevel: ActivityLevel;
  /** Solar flare class label (C4.2 -> M2.3) */
  flareClass: string;
  /** Solar activity status text (Moderate -> High) */
  solarStatus: string;
  /** Gauge needle fraction [0..1] across semi-circular arc */
  solarGaugeRatio: number;
  /** Geomagnetic G-scale badge (G1 -> G2) */
  gScale: string;
  /** Storm title */
  stormTitle: string;
  stormSubtitle: string;
  /** Simulated solar wind speed in km/s */
  solarWindSpeed: number;
  /** Forecast today card */
  todayForecastScale: string;
  todayForecastLabel: string;
  /** Current space weather impact tiles */
  impactTiles: ImpactTileState[];
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

export const STAGE_ANCHORS: Record<StoryStage, number> = {
  1: 0.0,
  2: 0.27,
  3: 0.48,
  4: 0.63,
  5: 0.94,
};

export const STAGE_NAMES: Record<StoryStage, string> = {
  1: 'Opening Space Scene',
  2: 'Solar Flare Activation',
  3: 'Magnetospheric Impact',
  4: 'Solar Activity',
  5: 'Space Weather Dashboard',
};

export function getStageFromProgress(rawProgress: number): StoryStage {
  const p = clamp01(rawProgress);
  if (p < 0.16) return 1;
  if (p < 0.38) return 2;
  if (p < 0.56) return 3;
  if (p < 0.70) return 4;
  return 5;
}

export function computeTimelineState(rawProgress: number): TimelineState {
  const progress = clamp01(rawProgress);
  const stage = getStageFromProgress(progress);

  const stage2FlareGrow = smoothstep(0.14, 0.40, progress);
  const stage3Peak = smoothstep(0.34, 0.50, progress);
  const postClimaxEase = smoothstep(0.54, 0.76, progress);
  const stage5StormMix = smoothstep(0.81, 0.93, progress);

  let flareReach = stage2FlareGrow;
  if (progress > 0.54) {
    const settledReach = lerp(1.0, 0.22, postClimaxEase);
    flareReach = lerp(settledReach, 1.0, stage5StormMix);
  } else if (progress < 0.14) {
    flareReach = 0;
  }

  let flareIntensity = clamp01(smoothstep(0.14, 0.46, progress));
  if (progress > 0.54) {
    const normalDashIntensity = lerp(1.0, 0.26, postClimaxEase);
    flareIntensity = lerp(normalDashIntensity, 1.0, stage5StormMix);
  }

  const solarIntensity = clamp01(0.18 + flareIntensity * 0.82);

  let magnetosphereStress = smoothstep(0.33, 0.50, progress);
  if (progress > 0.54) {
    const normalStress = lerp(1.0, 0.16, postClimaxEase);
    magnetosphereStress = lerp(normalStress, 0.96, stage5StormMix);
  }

  let earthAuroraGlow = smoothstep(0.24, 0.52, progress);
  if (progress > 0.54) {
    const normalAurora = lerp(1.0, 0.22, postClimaxEase);
    earthAuroraGlow = lerp(normalAurora, 1.0, stage5StormMix);
  }

  const solarSpotlightOpacity =
    smoothstep(0.56, 0.62, progress) * (1 - smoothstep(0.68, 0.74, progress));

  const dashboardOpacity = smoothstep(0.68, 0.74, progress);
  const cardsOpacity = smoothstep(0.69, 0.76, progress);
  const chartsOpacity = smoothstep(0.71, 0.78, progress);

  const activityMix = progress < 0.70 ? stage3Peak * (1 - postClimaxEase * 0.5) : stage5StormMix;
  const isElevated = progress >= 0.86 || (progress >= 0.40 && progress <= 0.68);
  const activityLevel: ActivityLevel = isElevated ? 'elevated' : 'normal';

  const flareClass = isElevated ? 'M2.3' : 'C4.2';
  const solarStatus = isElevated ? 'High' : 'Moderate';
  const solarGaugeRatio = lerp(0.38, 0.72, activityMix);
  const gScale = isElevated ? 'G2' : 'G1';
  const stormTitle = isElevated
    ? 'Moderate Geomagnetic Storm'
    : 'Minor Geomagnetic Activity';
  const stormSubtitle = isElevated
    ? 'Elevated activity from recent solar flare & CME stream'
    : 'Background solar wind coupling at high latitudes';
  const solarWindSpeed = Math.round(lerp(418, 628, activityMix));

  const impactTiles: ImpactTileState[] = isElevated
    ? [
        { id: 'satellites', label: 'Satellites', status: 'Possible', tone: 'amber' },
        { id: 'gps', label: 'GPS', status: 'Minor', tone: 'amber' },
        { id: 'radio', label: 'Radio', status: 'Caution', tone: 'amber' },
        { id: 'power', label: 'Power', status: 'Low', tone: 'green' },
      ]
    : [
        { id: 'satellites', label: 'Satellites', status: 'Low', tone: 'green' },
        { id: 'gps', label: 'GPS', status: 'Nominal', tone: 'green' },
        { id: 'radio', label: 'Radio', status: 'Normal', tone: 'green' },
        { id: 'power', label: 'Power', status: 'Low', tone: 'green' },
      ];

  return {
    progress,
    stage,
    stageLabel: STAGE_NAMES[stage],
    solarIntensity,
    flareReach,
    flareIntensity,
    magnetosphereStress,
    earthAuroraGlow,
    solarSpotlightOpacity,
    dashboardOpacity,
    cardsOpacity,
    chartsOpacity,
    activityMix,
    activityLevel,
    flareClass,
    solarStatus,
    solarGaugeRatio,
    gScale,
    stormTitle,
    stormSubtitle,
    solarWindSpeed,
    todayForecastScale: gScale,
    todayForecastLabel: isElevated ? 'Moderate' : 'Minor',
    impactTiles,
  };
}
