import assert from 'node:assert/strict';
import test from 'node:test';
import { activeAlertLevels, DEFAULT_ALERT_PREFS, flareLetter, sanitizePrefs } from './alertPrefs.ts';
import { buildQuiz, QUIZ_BANK } from '../data/quizBank.ts';
import { splitWithGlossary, GLOSSARY } from '../data/glossary.ts';

test('alerts: higher storm satisfies lower ticked levels, disabled gives none', () => {
  const prefs = { ...DEFAULT_ALERT_PREFS, enabled: true, levels: ['G2', 'FLARE_X'] as const };
  assert.deepEqual(activeAlertLevels({ ...prefs, levels: [...prefs.levels] }, { gScale: 'G3', flareClass: 'C1.0' }), ['G2']);
  assert.deepEqual(activeAlertLevels({ ...prefs, levels: [...prefs.levels] }, { gScale: 'G1', flareClass: 'M2.0' }), []);
  assert.deepEqual(activeAlertLevels({ ...prefs, levels: [...prefs.levels] }, { gScale: 'G0', flareClass: 'X1.2' }), ['FLARE_X']);
  assert.deepEqual(activeAlertLevels({ ...DEFAULT_ALERT_PREFS }, { gScale: 'G5', flareClass: 'X9' }), []);
  assert.equal(flareLetter('Unavailable'), null);
});

test('alerts: sanitizePrefs drops junk', () => {
  const p = sanitizePrefs({ enabled: true, levels: ['G1', 'bogus', 7], browser: 'yes' });
  assert.deepEqual(p.levels, ['G1']);
  assert.equal(p.browser, false);
});

test('quiz: every question is well formed', () => {
  for (const q of QUIZ_BANK) {
    assert.equal(new Set(q.options).size, 4, q.id);
  }
  assert.equal(new Set(QUIZ_BANK.map((q) => q.id)).size, QUIZ_BANK.length);
});

test('quiz: consecutive rounds do not repeat and answers are shuffled', () => {
  const seen: string[] = [];
  const positions = new Set<number>();
  for (let round = 0; round < 6; round++) {
    const quiz = buildQuiz(5, { seen });
    for (const q of quiz) {
      assert.ok(!seen.includes(q.id), `repeated ${q.id}`);
      assert.equal(q.options.length, 4);
      positions.add(q.correctIndex);
    }
    seen.push(...quiz.map((q) => q.id));
  }
  assert.ok(positions.size > 1);
});

test('glossary: links first occurrence of each term and keeps text intact', () => {
  const text = 'A solar flare and a CME hit; solar wind follows. Another solar flare.';
  const parts = splitWithGlossary(text);
  assert.equal(parts.map((p) => p.text).join(''), text);
  assert.deepEqual(parts.filter((p) => p.entry).map((p) => p.entry!.id), ['solar-flare', 'cme', 'solar-wind']);
  assert.ok(GLOSSARY.some((g) => g.id === 'geomagnetic-storm'));
});
