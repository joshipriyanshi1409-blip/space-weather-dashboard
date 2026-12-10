export type AlertLevelId = 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'FLARE_M' | 'FLARE_X';

export interface AlertLevelDef {
  id: AlertLevelId;
  group: 'Geomagnetic storm' | 'Solar flare';
  label: string;
  hint: string;
}

export const ALERT_LEVELS: AlertLevelDef[] = [
  { id: 'G1', group: 'Geomagnetic storm', label: 'G1 Minor', hint: 'Kp 5 · weak grid fluctuations, aurora at high latitudes' },
  { id: 'G2', group: 'Geomagnetic storm', label: 'G2 Moderate', hint: 'Kp 6 · aurora to ~55° latitude' },
  { id: 'G3', group: 'Geomagnetic storm', label: 'G3 Strong', hint: 'Kp 7 · possible GPS and radio issues' },
  { id: 'G4', group: 'Geomagnetic storm', label: 'G4 Severe', hint: 'Kp 8 · widespread voltage-control problems' },
  { id: 'G5', group: 'Geomagnetic storm', label: 'G5 Extreme', hint: 'Kp 9 · rare, grid and satellite impacts' },
  { id: 'FLARE_M', group: 'Solar flare', label: 'M-class flare', hint: 'Medium flare · brief radio blackouts on the sunlit side' },
  { id: 'FLARE_X', group: 'Solar flare', label: 'X-class flare', hint: 'Strongest flare class · wider radio blackouts' },
];

export interface AlertPrefs {
  enabled: boolean;
  levels: AlertLevelId[];
  /** Also send an operating-system notification (needs browser permission). */
  browser: boolean;
}

export const DEFAULT_ALERT_PREFS: AlertPrefs = {
  enabled: false,
  levels: ['G1', 'G2', 'G3', 'G4', 'G5', 'FLARE_X'],
  browser: false,
};

const STORAGE_KEY = 'sw_alert_prefs_v1';
const VALID = new Set<string>(ALERT_LEVELS.map((l) => l.id));

export function sanitizePrefs(raw: unknown): AlertPrefs {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_ALERT_PREFS };
  const r = raw as Partial<AlertPrefs>;
  return {
    enabled: r.enabled === true,
    browser: r.browser === true,
    levels: Array.isArray(r.levels)
      ? (Array.from(new Set(r.levels.filter((x): x is AlertLevelId => typeof x === 'string' && VALID.has(x)))))
      : [...DEFAULT_ALERT_PREFS.levels],
  };
}

export function loadAlertPrefs(): AlertPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? sanitizePrefs(JSON.parse(raw)) : { ...DEFAULT_ALERT_PREFS };
  } catch {
    return { ...DEFAULT_ALERT_PREFS };
  }
}

export function saveAlertPrefs(prefs: AlertPrefs) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Storage can be unavailable; preferences then last only for this visit.
  }
}

/** "G3" -> 3, "G0"/"Unavailable"/anything else -> 0 */
export function gLevelNumber(gScale: string | null | undefined): number {
  const m = /^G([1-5])$/.exec(gScale ?? '');
  return m ? Number(m[1]) : 0;
}

/** "M2.3" -> "M", "X1.0" -> "X", "Unavailable" -> null */
export function flareLetter(flareClass: string | null | undefined): string | null {
  const m = /^([ABCMX])/i.exec((flareClass ?? '').trim());
  return m ? m[1].toUpperCase() : null;
}

/**
 * Which alert levels are active *right now* given the readings?
 * A level is active when conditions are at or above it (G3 also satisfies G1/G2),
 * and the person has ticked it.
 */
export function activeAlertLevels(
  prefs: AlertPrefs,
  reading: { gScale: string; flareClass: string }
): AlertLevelId[] {
  if (!prefs.enabled) return [];
  const g = gLevelNumber(reading.gScale);
  const letter = flareLetter(reading.flareClass);
  const out: AlertLevelId[] = [];
  for (const id of prefs.levels) {
    if (id.startsWith('G')) {
      if (g >= Number(id.slice(1))) out.push(id);
    } else if (id === 'FLARE_M') {
      if (letter === 'M' || letter === 'X') out.push(id);
    } else if (id === 'FLARE_X') {
      if (letter === 'X') out.push(id);
    }
  }
  return out;
}

/**
 * The single highest level among those active, used to describe an alert and to
 * avoid re-notifying every refresh while conditions stay the same.
 */
export function describeAlert(
  active: AlertLevelId[],
  reading: { gScale: string; flareClass: string }
): { key: string; title: string; body: string } | null {
  if (active.length === 0) return null;
  const g = gLevelNumber(reading.gScale);
  const flare = flareLetter(reading.flareClass);
  const gActive = active.filter((a) => a.startsWith('G'));
  const flareActive = active.filter((a) => a.startsWith('FLARE'));
  const parts: string[] = [];
  const keyParts: string[] = [];
  if (gActive.length) {
    parts.push(`Geomagnetic storm level G${g}`);
    keyParts.push(`G${g}`);
  }
  if (flareActive.length) {
    parts.push(`${flare}-class solar X-ray level (${reading.flareClass})`);
    keyParts.push(`F${flare}`);
  }
  return {
    key: keyParts.join('+'),
    title: 'Space weather alert',
    body: `${parts.join(' · ')} — matches your alert settings.`,
  };
}
