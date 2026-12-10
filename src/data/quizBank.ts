export interface QuizQuestion {
  id: string;
  topic: 'Sun' | 'Wind & CMEs' | 'Earth' | 'Scales' | 'Impacts';
  question: string;
  /** options[0] is always the correct answer here; the quiz shuffles them at runtime. */
  options: [string, string, string, string];
  explain: string;
}

// The correct answer is written first for easy authoring. `buildQuiz` shuffles the
// options so the right answer lands in a different place every time.
export const QUIZ_BANK: QuizQuestion[] = [
  {
    id: 'q-flare-time',
    topic: 'Sun',
    question: 'About how long does the light from a solar flare take to reach Earth?',
    options: ['About 8 minutes', 'About 8 seconds', 'About 8 hours', 'About 8 days'],
    explain: 'Light covers the ~150 million km from the Sun in 8 minutes 20 seconds. That is why radio blackouts begin almost instantly.',
  },
  {
    id: 'q-flare-strongest',
    topic: 'Scales',
    question: 'Which solar flare class is the strongest?',
    options: ['X', 'M', 'C', 'B'],
    explain: 'Classes go A, B, C, M, X in order of strength — each is 10 times stronger than the one before.',
  },
  {
    id: 'q-flare-factor',
    topic: 'Scales',
    question: 'An X1 flare is how many times more powerful than an M1 flare?',
    options: ['10 times', '2 times', '100 times', '1,000 times'],
    explain: 'Each letter step is a factor of 10, so X1 is ten times M1.',
  },
  {
    id: 'q-cme-time',
    topic: 'Wind & CMEs',
    question: 'How long does a typical Earth-directed CME take to arrive?',
    options: ['1 to 3 days', 'About 8 minutes', 'About 2 weeks', 'Under 1 minute'],
    explain: 'CMEs are slow, heavy clouds of plasma. Fast ones can arrive in about 15 hours, slow ones in 3 or more days.',
  },
  {
    id: 'q-cme-what',
    topic: 'Wind & CMEs',
    question: 'What does “CME” stand for?',
    options: ['Coronal Mass Ejection', 'Cosmic Magnetic Energy', 'Central Magnetic Eruption', 'Coronal Magnetic Event'],
    explain: 'It is a huge bubble of magnetised gas thrown out of the Sun’s outer atmosphere, the corona.',
  },
  {
    id: 'q-wind-what',
    topic: 'Wind & CMEs',
    question: 'What is the solar wind made of?',
    options: ['Charged particles from the Sun', 'Air blown out by the Sun', 'Visible light only', 'Dust from comets'],
    explain: 'It is plasma — mostly electrons and protons — streaming outward from the Sun’s corona.',
  },
  {
    id: 'q-wind-speed',
    topic: 'Wind & CMEs',
    question: 'Which speed is normal for the solar wind near Earth?',
    options: ['300–800 km/s', '30–80 km/s', '3,000–8,000 km/s', 'Almost 300,000 km/s'],
    explain: 'Typical solar wind is around 400 km/s. Fast streams reach 700–800 km/s. Only light travels near 300,000 km/s.',
  },
  {
    id: 'q-l1-dist',
    topic: 'Wind & CMEs',
    question: 'Roughly how far from Earth is the L1 point where spacecraft like Aditya-L1 watch the Sun?',
    options: ['1.5 million km', '150 km', '150 million km', '15,000 km'],
    explain: 'L1 is about 1.5 million km sunward of Earth — 1% of the way to the Sun — giving a short early warning.',
  },
  {
    id: 'q-l1-why',
    topic: 'Wind & CMEs',
    question: 'Why do we put solar-wind monitors at L1?',
    options: [
      'They see incoming solar wind before it reaches Earth',
      'It is the hottest place in space',
      'It is where the Moon orbits',
      'It protects Earth from flares',
    ],
    explain: 'Being upstream of Earth lets L1 satellites give a warning of roughly 15–60 minutes.',
  },
  {
    id: 'q-aditya',
    topic: 'Wind & CMEs',
    question: 'Which country’s space agency launched Aditya-L1, a solar observatory at the L1 point?',
    options: ['India (ISRO)', 'Japan (JAXA)', 'Canada (CSA)', 'Brazil (AEB)'],
    explain: 'ISRO launched Aditya-L1 in 2023, and it reached its halo orbit around L1 in January 2024.',
  },
  {
    id: 'q-shield',
    topic: 'Earth',
    question: 'What protects Earth from most of the solar wind?',
    options: ['Its magnetic field (the magnetosphere)', 'The ozone layer', 'The Moon', 'Clouds'],
    explain: 'The magnetosphere deflects most charged particles around the planet.',
  },
  {
    id: 'q-bowshock',
    topic: 'Earth',
    question: 'Where does the bow shock form?',
    options: [
      'In front of Earth, on the Sun-facing side',
      'On the Moon',
      'Inside the Sun',
      'Under the ocean',
    ],
    explain: 'It is where the supersonic solar wind abruptly slows down as it meets Earth’s magnetic field, like water piling up at a boat’s bow.',
  },
  {
    id: 'q-aurora-green',
    topic: 'Earth',
    question: 'Which gas produces the common green colour of auroras?',
    options: ['Oxygen', 'Helium', 'Carbon dioxide', 'Hydrogen'],
    explain: 'Atomic oxygen about 100–250 km up glows green at 557.7 nm when struck by energetic particles.',
  },
  {
    id: 'q-aurora-where',
    topic: 'Earth',
    question: 'During a very strong geomagnetic storm, where can auroras be seen?',
    options: [
      'Much closer to the equator than usual',
      'Only exactly at the poles',
      'Only on the night of a full Moon',
      'Only in space',
    ],
    explain: 'The auroral oval expands during storms. In the 1859 Carrington Event, auroras reached the Caribbean.',
  },
  {
    id: 'q-aurora-names',
    topic: 'Earth',
    question: 'What are the northern and southern auroras called?',
    options: [
      'Aurora borealis and aurora australis',
      'Aurora solaris and aurora lunaris',
      'Aurora arctica and aurora terra',
      'Aurora major and aurora minor',
    ],
    explain: 'Borealis means “northern dawn”; australis means “southern”.',
  },
  {
    id: 'q-bz',
    topic: 'Earth',
    question: 'Which direction of the solar wind’s magnetic field (Bz) makes storms strongest?',
    options: ['Southward', 'Northward', 'Sideways only', 'It makes no difference'],
    explain: 'A southward Bz links up with Earth’s north-pointing field and lets much more energy in.',
  },
  {
    id: 'q-kp-range',
    topic: 'Scales',
    question: 'What is the range of the Kp index?',
    options: ['0 to 9', '0 to 5', '1 to 100', '−10 to 10'],
    explain: 'Kp runs from 0 (very quiet) to 9 (extreme storm) and is updated every 3 hours.',
  },
  {
    id: 'q-kp-g1',
    topic: 'Scales',
    question: 'Which Kp value corresponds to a G1 (minor) geomagnetic storm?',
    options: ['Kp 5', 'Kp 1', 'Kp 9', 'Kp 0'],
    explain: 'Kp 5 = G1, 6 = G2, 7 = G3, 8 = G4 and 9 = G5.',
  },
  {
    id: 'q-g5',
    topic: 'Scales',
    question: 'On NOAA’s G-scale, which level is an extreme geomagnetic storm?',
    options: ['G5', 'G1', 'G0', 'G3'],
    explain: 'G1 is minor and G5 is extreme. G0 means no storm.',
  },
  {
    id: 'q-gscale-what',
    topic: 'Scales',
    question: 'What does the “G” in the G-scale describe?',
    options: ['Geomagnetic storms', 'Gamma rays', 'Gravity', 'GPS only'],
    explain: 'NOAA uses G for geomagnetic storms, R for radio blackouts and S for solar radiation storms.',
  },
  {
    id: 'q-r-scale',
    topic: 'Scales',
    question: 'On NOAA’s space-weather scales, what does “R” stand for?',
    options: ['Radio blackouts', 'Radiation', 'Reconnection', 'Rotation'],
    explain: 'R1–R5 rate radio blackouts, which are caused by solar flares. An M1 flare is R1 and an X1 flare is R3.',
  },
  {
    id: 'q-radio',
    topic: 'Impacts',
    question: 'Which part of Earth is hit by radio blackouts from a solar flare?',
    options: ['The sunlit side', 'The night side', 'Only the poles', 'Only the ocean'],
    explain: 'Flare X-rays ionise the upper atmosphere on the day side, which absorbs high-frequency radio waves there.',
  },
  {
    id: 'q-gps',
    topic: 'Impacts',
    question: 'How can a geomagnetic storm affect GPS?',
    options: [
      'It disturbs the ionosphere and signals can drift or flicker',
      'It switches off the satellites permanently',
      'It makes GPS more accurate',
      'It has no effect at all',
    ],
    explain: 'Irregular charged gas in the ionosphere bends and scatters navigation signals, causing position errors.',
  },
  {
    id: 'q-drag',
    topic: 'Impacts',
    question: 'Why do storms make low-orbit satellites sink faster?',
    options: [
      'The upper atmosphere heats up and puffs outward, increasing drag',
      'Gravity gets stronger',
      'The Sun pulls them in',
      'Their batteries run out',
    ],
    explain: 'More atmosphere at orbital height means more drag, so operators may have to fire thrusters to climb back.',
  },
  {
    id: 'q-grid',
    topic: 'Impacts',
    question: 'What can a strong geomagnetic storm do to power grids?',
    options: [
      'Induce extra currents in long power lines',
      'Make electricity cheaper',
      'Freeze the wires',
      'Nothing, ever',
    ],
    explain: 'Changing magnetic fields induce currents in long conductors. In 1989 a storm caused a blackout across Quebec.',
  },
  {
    id: 'q-carrington',
    topic: 'Impacts',
    question: 'In which year did the Carrington Event, the strongest recorded geomagnetic storm, happen?',
    options: ['1859', '1959', '2009', '1759'],
    explain: 'In September 1859 telegraph systems sparked and auroras were seen near the tropics.',
  },
  {
    id: 'q-quebec',
    topic: 'Impacts',
    question: 'A March 1989 geomagnetic storm caused a nine-hour blackout in which Canadian province?',
    options: ['Quebec', 'Alberta', 'Nova Scotia', 'British Columbia'],
    explain: 'Hydro-Québec’s grid collapsed within about 90 seconds as the storm struck.',
  },
  {
    id: 'q-cycle',
    topic: 'Sun',
    question: 'About how long is the Sun’s activity cycle from one maximum to the next?',
    options: ['About 11 years', 'About 1 year', 'About 100 years', 'About 27 days'],
    explain: 'Sunspot numbers rise and fall roughly every 11 years. The ~27-day figure is how long the Sun takes to rotate.',
  },
  {
    id: 'q-sunspot',
    topic: 'Sun',
    question: 'Why do sunspots look dark?',
    options: [
      'They are cooler than the surrounding surface',
      'They are holes in the Sun',
      'They are shadows of planets',
      'They are made of coal',
    ],
    explain: 'Strong magnetic fields hold back heat flow, so sunspots are cooler (and so dimmer) than their surroundings.',
  },
  {
    id: 'q-activeregion',
    topic: 'Sun',
    question: 'Where do most solar flares start?',
    options: [
      'In active regions with tangled magnetic fields',
      'At the Sun’s calm equator only',
      'Inside Earth’s atmosphere',
      'At the L1 point',
    ],
    explain: 'Active regions (often sunspot groups) store magnetic energy that can be released suddenly.',
  },
  {
    id: 'q-corona',
    topic: 'Sun',
    question: 'What is the corona?',
    options: [
      'The Sun’s hot outer atmosphere',
      'The Sun’s core',
      'A ring around Earth',
      'A type of flare',
    ],
    explain: 'The corona is millions of degrees hot and is where solar wind and CMEs originate.',
  },
  {
    id: 'q-coronalhole',
    topic: 'Wind & CMEs',
    question: 'What creates fast solar wind streams that can return every ~27 days?',
    options: ['Coronal holes', 'Solar eclipses', 'Auroras', 'The Moon'],
    explain: 'Coronal holes have open magnetic field lines, letting fast wind escape. They return as the Sun rotates.',
  },
  {
    id: 'q-first',
    topic: 'Wind & CMEs',
    question: 'After a big eruption, which arrives at Earth first?',
    options: ['Flare X-rays and light', 'The CME cloud', 'The slow solar wind', 'The next flare'],
    explain: 'Light-speed X-rays arrive in about 8 minutes, energetic particles within hours, and the CME cloud after 1–3 days.',
  },
  {
    id: 'q-satellites-safe',
    topic: 'Impacts',
    question: 'Which is a safe thing to say about people on the ground during a big geomagnetic storm?',
    options: [
      'Earth’s atmosphere and magnetic field protect us from the harmful radiation',
      'Everyone must stay indoors for a week',
      'Phones explode',
      'Water becomes magnetic',
    ],
    explain: 'The effects are mainly on technology — satellites, radio, GPS and power grids — not on people at ground level.',
  },
];

const SEEN_KEY = 'sw_quiz_seen_ids';

function readSeen(): string[] {
  try {
    const raw = window.localStorage.getItem(SEEN_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeSeen(ids: string[]) {
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
  } catch {
    // Storage may be blocked (private mode); the quiz still works, it just can't remember.
  }
}

/** Remember that these questions were shown. Safe to call twice (it is a set union). */
export function markQuizSeen(ids: string[]) {
  if (typeof window === 'undefined') return;
  const union = Array.from(new Set([...readSeen(), ...ids]));
  // Whole bank used up: start a new cycle containing only the latest round.
  writeSeen(union.length >= QUIZ_BANK.length ? Array.from(new Set(ids)) : union);
}

export function shuffle<T>(items: readonly T[], rand: () => number = Math.random): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface PlayableQuestion {
  id: string;
  topic: QuizQuestion['topic'];
  question: string;
  options: string[];
  correctIndex: number;
  explain: string;
}

/**
 * Builds a fresh quiz. Questions that were not shown in earlier rounds are
 * preferred, so two quizzes in a row never repeat; once the whole bank has been
 * seen it starts over. Answer order is shuffled for every question.
 */
export function buildQuiz(
  count = 5,
  opts: { seen?: string[]; rand?: () => number } = {}
): PlayableQuestion[] {
  const rand = opts.rand ?? Math.random;
  const seen = new Set(opts.seen ?? (typeof window !== 'undefined' ? readSeen() : []));
  const fresh = QUIZ_BANK.filter((q) => !seen.has(q.id));
  const pool = fresh.length >= count ? fresh : QUIZ_BANK;
  const picked = shuffle(pool, rand).slice(0, count);

  return picked.map((q) => {
    const order = shuffle([0, 1, 2, 3], rand);
    return {
      id: q.id,
      topic: q.topic,
      question: q.question,
      options: order.map((i) => q.options[i]),
      correctIndex: order.indexOf(0),
      explain: q.explain,
    };
  });
}
