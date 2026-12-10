export interface GlossaryEntry {
  id: string;
  term: string;
  /** Extra words/phrases in running text that should open this entry. */
  aliases?: string[];
  /** One-sentence plain-language definition. */
  short: string;
  /** A little more detail / why it matters. */
  more: string;
}

export const GLOSSARY: GlossaryEntry[] = [
  {
    id: 'solar-flare',
    term: 'Solar flare',
    aliases: ['solar flares', 'flare', 'flares'],
    short: 'A sudden burst of light and X-rays from the Sun, caused by magnetic energy being released.',
    more: 'Flares are ranked A, B, C, M and X — each letter is 10× stronger than the one before. Their light reaches Earth in about 8 minutes and can briefly disturb radio signals on the sunlit side of the planet.',
  },
  {
    id: 'geomagnetic-storm',
    term: 'Geomagnetic storm',
    aliases: ['geomagnetic storms', 'geomagnetic activity', 'geomagnetic'],
    short: 'A temporary shake-up of Earth’s magnetic field, usually caused by a gust of solar wind or a CME.',
    more: 'Storms are rated G1 (minor) to G5 (extreme). They brighten auroras and, when strong, can affect satellites, GPS and power grids.',
  },
  {
    id: 'solar-wind',
    term: 'Solar wind',
    aliases: ['plasma'],
    short: 'A constant stream of charged particles flowing outward from the Sun.',
    more: 'It usually moves at 300–800 km/s. When it speeds up or carries a strong magnetic field, it pushes harder on Earth’s magnetic shield.',
  },
  {
    id: 'cme',
    term: 'CME',
    aliases: ['coronal mass ejection', 'coronal mass ejections', 'CMEs', 'halo CME'],
    short: 'Coronal Mass Ejection — a huge cloud of magnetised gas thrown out of the Sun.',
    more: 'Unlike flare light, a CME is slow: it takes roughly 15 hours to 3 days to reach Earth. An Earth-facing one is called a “halo” CME and is the main cause of strong geomagnetic storms.',
  },
  {
    id: 'kp-index',
    term: 'Kp index',
    aliases: ['Kp'],
    short: 'A 0–9 score of how disturbed Earth’s magnetic field is, updated every 3 hours.',
    more: 'Kp 0–4 is calm to unsettled. Kp 5 means a minor (G1) storm, and Kp 9 is an extreme (G5) storm.',
  },
  {
    id: 'g-scale',
    term: 'G-scale',
    aliases: ['G-scales', 'G Scale'],
    short: 'NOAA’s 1–5 rating for geomagnetic storms (G1 minor → G5 extreme).',
    more: 'G0 means no storm. The rating comes straight from the Kp index: Kp 5 = G1, Kp 6 = G2, Kp 7 = G3, Kp 8 = G4, Kp 9 = G5.',
  },
  {
    id: 'aurora',
    term: 'Aurora',
    aliases: ['auroras', 'auroral'],
    short: 'Glowing light in the sky made when charged particles hit gases high in the atmosphere.',
    more: 'Green light comes from oxygen about 100–250 km up; red and violet fringes come from higher oxygen and from nitrogen. Strong storms push auroras toward the equator.',
  },
  {
    id: 'magnetosphere',
    term: 'Magnetosphere',
    short: 'The bubble around Earth created by its magnetic field, which deflects most solar particles.',
    more: 'It is squashed on the Sun-facing side and stretched into a long tail on the night side. Without it, the solar wind would slowly strip away our atmosphere.',
  },
  {
    id: 'bow-shock',
    term: 'Bow shock',
    aliases: ['magnetopause'],
    short: 'The boundary in front of Earth where the fast solar wind is suddenly slowed down.',
    more: 'It works a bit like the wave in front of a boat. Just behind it lies the magnetopause, the edge of Earth’s magnetic field, normally about 10 Earth radii from the planet.',
  },
  {
    id: 'l1',
    term: 'L1',
    aliases: ['Lagrange point', 'L1 point'],
    short: 'A spot about 1.5 million km from Earth, toward the Sun, where spacecraft can hover and watch.',
    more: 'Satellites such as DSCOVR and India’s Aditya-L1 sit here, so they see the solar wind roughly 15–60 minutes before it reaches Earth.',
  },
  {
    id: 'xray-flux',
    term: 'X-ray flux',
    aliases: ['X-ray', 'soft X-ray', 'X-ray background', 'flare class'],
    short: 'How much X-ray energy from the Sun is reaching Earth’s orbit, measured by GOES satellites.',
    more: 'It is used to give flares their class. M1 is 1×10⁻⁵ W/m² and X1 is 1×10⁻⁴ W/m².',
  },
  {
    id: 'ionosphere',
    term: 'Ionosphere',
    short: 'A layer of electrically charged gas high above Earth that bounces radio waves and affects GPS.',
    more: 'Flares and storms stir it up, which is why radio and navigation signals can briefly fade or wobble.',
  },
  {
    id: 'hf-radio',
    term: 'HF radio',
    aliases: ['HF radio blackout', 'radio blackout', 'Radio Blackout'],
    short: 'High-frequency radio (3–30 MHz) used by aircraft, ships and amateur radio operators.',
    more: 'A strong flare can add so much ionisation to the day side of Earth that HF signals are absorbed — a “radio blackout”.',
  },
  {
    id: 'gps-scintillation',
    term: 'GPS scintillation',
    aliases: ['scintillation', 'GNSS'],
    short: 'Twinkling of satellite navigation signals caused by uneven clouds of charged gas in the ionosphere.',
    more: 'It can make a position fix drift by metres or briefly lose the signal.',
  },
  {
    id: 'orbital-drag',
    term: 'Atmospheric drag',
    aliases: ['orbital drag', 'satellite drag', 'thermosphere'],
    short: 'Extra air resistance on satellites when a storm heats and puffs up the upper atmosphere.',
    more: 'The extra drag slows low-orbit satellites down, so operators sometimes have to boost them back up.',
  },
  {
    id: 'bz',
    term: 'Bz (southward field)',
    aliases: ['Bz', 'southward interplanetary magnetic field', 'southward'],
    short: 'The up/down direction of the magnetic field carried by the solar wind.',
    more: 'When Bz points south (negative) it links up with Earth’s north-pointing field, letting much more energy in. That is why a southward Bz makes storms stronger.',
  },
  {
    id: 'active-region',
    term: 'Active region',
    aliases: ['active regions'],
    short: 'A patch on the Sun with a tangled, strong magnetic field — usually where sunspots are.',
    more: 'Most flares and CMEs start in active regions. They are numbered, e.g. “AR 3825”.',
  },
  {
    id: 'coronal-hole',
    term: 'Coronal hole',
    aliases: ['coronal holes'],
    short: 'A dark region in the Sun’s atmosphere where the magnetic field is open, letting fast wind escape.',
    more: 'Fast streams from coronal holes can return every ~27 days as the Sun rotates.',
  },
  {
    id: 'carrington',
    term: 'Carrington Event',
    short: 'The strongest geomagnetic storm on record, in September 1859.',
    more: 'Auroras were seen as far south as the Caribbean and telegraph systems sparked. A similar storm today could seriously affect modern technology.',
  },
];

interface TermMatcher {
  entry: GlossaryEntry;
  phrase: string;
}

const MATCHERS: TermMatcher[] = GLOSSARY.flatMap((entry) =>
  [entry.term, ...(entry.aliases ?? [])].map((phrase) => ({ entry, phrase }))
).sort((a, b) => b.phrase.length - a.phrase.length);

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Case-insensitive, whole-word match, longest phrase first.
const MATCH_RE = new RegExp(
  `(?<![\\w-])(${MATCHERS.map((m) => escapeRegExp(m.phrase)).join('|')})(?![\\w-])`,
  'gi'
);

const BY_PHRASE = new Map<string, GlossaryEntry>(MATCHERS.map((m) => [m.phrase.toLowerCase(), m.entry]));

export type TextPart = { text: string; entry?: GlossaryEntry };

/**
 * Split text into plain and glossary parts. Only the first occurrence of each
 * glossary entry is linked so a paragraph never turns into a wall of underlines.
 */
export function splitWithGlossary(text: string): TextPart[] {
  const parts: TextPart[] = [];
  const seen = new Set<string>();
  let last = 0;
  for (const m of text.matchAll(MATCH_RE)) {
    const entry = BY_PHRASE.get(m[0].toLowerCase());
    const idx = m.index ?? 0;
    if (!entry || seen.has(entry.id)) continue;
    seen.add(entry.id);
    if (idx > last) parts.push({ text: text.slice(last, idx) });
    parts.push({ text: m[0], entry });
    last = idx + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts.length ? parts : [{ text }];
}
