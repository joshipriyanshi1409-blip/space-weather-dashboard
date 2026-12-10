export interface KpBarSample {
  timeLabel: string;
  normalKp: number;
  elevatedKp: number;
}

export interface SolarWindSample {
  timeLabel: string;
  normalSpeed: number;
  elevatedSpeed: number;
}

export interface RecentEventItem {
  id: string;
  title: string;
  timestamp: string;
  severity: 'orange' | 'amber' | 'violet';
  classification: string;
  description: string;
  speedOrPeak: string;
}

export interface ForecastDayItem {
  day: string;
  gScale: string;
  label: string;
  tone: 'amber' | 'yellow' | 'green';
  flareProb: string;
  kpRange: string;
}

export interface LearnTopic {
  id: string;
  title: string;
  badge: string;
  summary: string;
}

export const KP_BAR_SAMPLES: KpBarSample[] = [
  { timeLabel: '00:00', normalKp: 1.5, elevatedKp: 1.7 },
  { timeLabel: '', normalKp: 1.8, elevatedKp: 2.2 },
  { timeLabel: '', normalKp: 2.0, elevatedKp: 2.6 },
  { timeLabel: '03:00', normalKp: 1.7, elevatedKp: 2.1 },
  { timeLabel: '', normalKp: 2.1, elevatedKp: 2.9 },
  { timeLabel: '', normalKp: 2.4, elevatedKp: 3.4 },
  { timeLabel: '06:00', normalKp: 2.0, elevatedKp: 2.8 },
  { timeLabel: '', normalKp: 2.2, elevatedKp: 3.0 },
  { timeLabel: '', normalKp: 2.3, elevatedKp: 3.3 },
  { timeLabel: '09:00', normalKp: 2.1, elevatedKp: 3.1 },
  { timeLabel: '', normalKp: 2.5, elevatedKp: 3.6 },
  { timeLabel: '', normalKp: 2.8, elevatedKp: 4.3 },
  { timeLabel: '12:00', normalKp: 3.0, elevatedKp: 4.6 },
  { timeLabel: '', normalKp: 3.3, elevatedKp: 5.8 },
  { timeLabel: '', normalKp: 2.9, elevatedKp: 4.5 },
  { timeLabel: '15:00', normalKp: 2.4, elevatedKp: 3.4 },
  { timeLabel: '', normalKp: 2.5, elevatedKp: 3.6 },
  { timeLabel: '', normalKp: 2.2, elevatedKp: 3.1 },
  { timeLabel: '18:00', normalKp: 2.4, elevatedKp: 3.3 },
  { timeLabel: '', normalKp: 2.3, elevatedKp: 3.2 },
  { timeLabel: '', normalKp: 2.5, elevatedKp: 3.4 },
  { timeLabel: '21:00', normalKp: 2.6, elevatedKp: 3.5 },
];

export const SOLAR_WIND_SAMPLES: SolarWindSample[] = [
  { timeLabel: '00:00', normalSpeed: 385, elevatedSpeed: 495 },
  { timeLabel: '03:00', normalSpeed: 392, elevatedSpeed: 518 },
  { timeLabel: '06:00', normalSpeed: 405, elevatedSpeed: 545 },
  { timeLabel: '09:00', normalSpeed: 398, elevatedSpeed: 532 },
  { timeLabel: '12:00', normalSpeed: 410, elevatedSpeed: 586 },
  { timeLabel: '15:00', normalSpeed: 422, elevatedSpeed: 642 },
  { timeLabel: '18:00', normalSpeed: 416, elevatedSpeed: 618 },
  { timeLabel: '21:00', normalSpeed: 418, elevatedSpeed: 628 },
];

export const RECENT_EVENTS: RecentEventItem[] = [
  {
    id: 'flare-1427',
    title: 'Solar Flare (M2.3)',
    timestamp: 'Today, 14:27 UTC',
    severity: 'orange',
    classification: 'R1 Minor Radio Blackout',
    description:
      'Impulsive soft X-ray emission observed from active region AR 3825, briefly elevating daytime D-region HF radio absorption.',
    speedOrPeak: '2.3 × 10⁻⁵ W/m² peak',
  },
  {
    id: 'cme-1011',
    title: 'CME Detected',
    timestamp: 'Today, 10:11 UTC',
    severity: 'amber',
    classification: 'Earth-Directed Halo CME',
    description:
      'Coronal mass ejection plasma filament lifted off active region AR 3825 with sustained high-speed solar wind stream.',
    speedOrPeak: '628 km/s plasma front',
  },
  {
    id: 'geo-0634',
    title: 'Geomagnetic Activity Increase',
    timestamp: 'Today, 06:34 UTC',
    severity: 'violet',
    classification: 'G1–G2 Aurora Enhancement',
    description:
      'Southward interplanetary magnetic field coupling compressed the dayside magnetosphere and brightened polar auroral ovals.',
    speedOrPeak: 'Kp 5.8 peak index',
  },
];

export const FORECAST_DAYS: ForecastDayItem[] = [
  {
    day: 'Today (Simulated)',
    gScale: 'G2',
    label: 'Moderate',
    tone: 'amber',
    flareProb: '55% M-Class',
    kpRange: 'Kp 4.6 – 5.8',
  },
  {
    day: 'Tomorrow',
    gScale: 'G1',
    label: 'Minor',
    tone: 'yellow',
    flareProb: '35% M-Class',
    kpRange: 'Kp 4.0 – 4.8',
  },
  {
    day: '+2 Days',
    gScale: 'Quiet',
    label: 'Stable',
    tone: 'green',
    flareProb: '15% M-Class',
    kpRange: 'Kp 2.0 – 3.0',
  },
];

export const LEARN_TOPICS: LearnTopic[] = [
  {
    id: 'flares',
    title: 'Solar Flares & Active Region AR 3825',
    badge: 'C / M / X Scale',
    summary:
      'Magnetic reconnection inside twisted coronal loops releases intense X-ray bursts and plasma filaments across interplanetary space.',
  },
  {
    id: 'magnetosphere',
    title: 'Magnetosphere Bow Shock & Aurora',
    badge: 'Dayside Compression',
    summary:
      'Earth’s dipole magnetic field deflects incoming solar plasma around the bow shock while funneling charged particles into polar emerald auroras.',
  },
  {
    id: 'impacts',
    title: 'Satellites, GPS & HF Radio',
    badge: 'G / R / S Scales',
    summary:
      'Geomagnetic storms elevate low-Earth satellite drag, introduce minor ionospheric GPS scintillation, and attenuate high-frequency polar radio paths.',
  },
];

export interface DidYouKnowFact {
  id: string;
  tag: string;
  text: string;
}

export const DID_YOU_KNOW_FACTS: DidYouKnowFact[] = [
  {
    id: 'g2-aurora',
    tag: 'Geomagnetic G2',
    text: 'A G2 storm (Moderate) can cause brighter auroras, minor GPS errors, and brief HF radio disruptions at high latitudes.',
  },
  {
    id: 'aditya-l1',
    tag: 'ISRO Aditya-L1',
    text: 'India’s Aditya-L1 observatory orbits the Sun-Earth L1 point 1.5 million km away, giving continuous solar wind and corona warnings.',
  },
  {
    id: 'aurora-oxygen',
    tag: 'Auroral Physics',
    text: 'Emerald-green auroras glow at 557.7 nm when energetic solar electrons collide with atomic oxygen 100–250 km above Earth.',
  },
  {
    id: 'xray-speed',
    tag: 'Solar Flares',
    text: 'X-ray photons from a solar flare cross 150 million km in just 8 minutes 20 seconds, triggering sunlit radio blackouts almost instantly.',
  },
  {
    id: 'cme-transit',
    tag: 'Coronal Mass Ejection',
    text: 'Unlike light-speed flares, magnetized CME plasma clouds travel 400–2,000 km/s and take 15 hours to 3 days to reach Earth.',
  },
  {
    id: 'kp-scale',
    tag: 'Kp Index',
    text: 'The planetary Kp index is quasi-logarithmic from 0 to 9: Kp 5 signals a G1 minor storm, while Kp 9 marks an extreme G5 event.',
  },
  {
    id: 'sat-drag',
    tag: 'Orbital Drag',
    text: 'Geomagnetic heating swells Earth’s upper thermosphere, increasing atmospheric drag on low-Earth satellites and requiring orbit boosts.',
  },
  {
    id: 'magnetopause',
    tag: 'Bow Shock',
    text: 'Under intense solar wind pressure, Earth’s dayside magnetopause can compress from 10 Earth radii inward toward 6 Earth radii.',
  },
  {
    id: 'carrington',
    tag: 'Solar History',
    text: 'During the 1859 Carrington Event—the strongest geomagnetic storm on record—auroras were spotted as far south as the Caribbean.',
  },
  {
    id: 'gps-tec',
    tag: 'GPS Scintillation',
    text: 'Storm-driven ionospheric plasma bubbles bend L-band GNSS signals, creating multi-meter positioning drift for precision navigation.',
  },
  {
    id: 'coronal-holes',
    tag: 'High-Speed Wind',
    text: 'Dark coronal holes host open magnetic field lines that launch recurring 600–800 km/s solar wind streams every 27-day solar rotation.',
  },
  {
    id: 'violet-aurora',
    tag: 'Nitrogen Glow',
    text: 'Fast electrons reaching 90 km altitude excite ionized nitrogen molecules, painting crimson and violet-blue fringes beneath green auroras.',
  },
];

const FACT_STORAGE_KEY = 'sw_last_fact_idx';

export function pickNextFactIndex(currentIdx?: number): number {
  const total = DID_YOU_KNOW_FACTS.length;
  if (total <= 1) return 0;

  let prevIdx = currentIdx;
  if (prevIdx === undefined && typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(FACT_STORAGE_KEY);
      if (saved !== null) {
        const parsed = Number.parseInt(saved, 10);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed < total) {
          prevIdx = parsed;
        }
      }
    } catch {
      // Ignore storage access restrictions cleanly
    }
  }

  let nextIdx = Math.floor(Math.random() * total);
  if (prevIdx !== undefined && nextIdx === prevIdx) {
    nextIdx = (prevIdx + 1 + Math.floor(Math.random() * (total - 1))) % total;
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(FACT_STORAGE_KEY, String(nextIdx));
    } catch {
      // Ignore storage access restrictions cleanly
    }
  }

  return nextIdx;
}

