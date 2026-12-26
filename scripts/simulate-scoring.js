// Simulated casual, decent and nerd players on real daily rounds, to tune Hard mode's scoring.
//   node scripts/simulate-scoring.js           spread table, then every category's averages
//   node scripts/simulate-scoring.js --play    scores docs/playtests/2026-12-guesses.json
// Add --noise=sd to read "about 35 places" as a standard deviation instead of an average miss.
// One category, with tier proposals: npm run calibrate -- <categoryId>
//
// Players here misjudge a country's place in the ranking (a casual player by about 35 places of
// 190), so a guess is a real country's value from about that far up or down the list. The day
// totals in tests/simulate-hard.js use a second model, where players misjudge the value itself.

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { COUNTRIES } from '../data/countries.js';
import { CATEGORIES } from '../src/categories.js';
import { pickPuzzle, seededRandom } from '../src/daily.js';
import { SLIDER_STEPS, guessError, measureOf, pointsForError, scoreGuess, toPosition, toValue } from '../src/hard.js';
import { useRules } from '../src/scoring.js';
import { SCORING } from '../src/scoring-config.js';

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/** A category with another scoring block. */
export const withScoring = (cat, scoring) => ({ ...cat, scoring });

// ---------- Ranking (for the players, not the scoring) ----------

/** Sorted distinct values with their percentile (0 lowest, 100 highest); ties share the middle. */
export function rankLookup(cat) {
  const sorted = COUNTRIES.map((c) => c[cat.key]).filter(Number.isFinite).sort((a, b) => a - b);
  const points = [];
  for (let i = 0; i < sorted.length;) {
    let j = i;
    while (sorted[j + 1] === sorted[i]) j++;
    points.push({ value: sorted[i], pct: (100 * (i + j)) / 2 / (sorted.length - 1) });
    i = j + 1;
  }
  return { n: sorted.length, points, log: cat.slider.scale === 'log' };
}

const byRatio = (lookup, a) => lookup.log && a.value > 0;

export function percentileOf(lookup, value) {
  const { points } = lookup;
  if (value <= points[0].value) return points[0].pct;
  if (value >= points.at(-1).value) return points.at(-1).pct;
  const i = points.findIndex((p) => p.value > value);
  const [a, b] = [points[i - 1], points[i]];
  const t = byRatio(lookup, a) ? Math.log(value / a.value) / Math.log(b.value / a.value) : (value - a.value) / (b.value - a.value);
  return a.pct + t * (b.pct - a.pct);
}

export function valueAt(lookup, pct) {
  const { points } = lookup;
  if (pct <= points[0].pct) return points[0].value;
  if (pct >= points.at(-1).pct) return points.at(-1).value;
  const i = points.findIndex((p) => p.pct >= pct);
  const [a, b] = [points[i - 1], points[i]];
  const t = (pct - a.pct) / (b.pct - a.pct);
  return byRatio(lookup, a) ? a.value * (b.value / a.value) ** t : a.value + t * (b.value - a.value);
}

// ---------- Scoring options ----------

// How Hard mode scored until 22 December 2026: a table per measure, in the measure's own unit.
const BEFORE = {
  relative: [[1.05, 10], [1.1, 9], [1.2, 8], [1.35, 7], [1.6, 5], [2, 3], [3, 1]],
  points: [[2, 10], [4, 9], [7, 8], [11, 6], [16, 4], [22, 2], [30, 1]],
  years: [[1, 10], [2, 9], [3, 8], [5, 6], [7, 4], [10, 2], [14, 1]],
};

/** before: the old per-measure tables; game: as configured in src/categories.js. */
export const OPTIONS = {
  before: (cat, guess, answer) => {
    const measure = measureOf(cat);
    const real = clamp(answer, cat.slider.min, cat.slider.max);
    const off = measure !== 'relative' ? Math.abs(guess - real)
      : guess === real ? 1 : guess > 0 && real > 0 ? Math.max(guess / real, real / guess) : Infinity;
    return pointsForError(BEFORE[measure], off);
  },
  game: (cat, guess, answer) => scoreGuess(cat, guess, answer).points,
};

// ---------- Players ----------

/** Places missed on average, on a list of 190. Scaled to our pool (122 to 135 countries). */
export const PERSONAS = { casual: 35, decent: 18, nerd: 7 };

/** What every category should average per round of 40 on the standard profile. */
export const TARGETS = { casual: [16, 22], decent: [22, 28], nerd: [30, 35] };

/** 0.5 (most talked about) to 1.5 (most obscure), 1 on average: by GDP and population together. */
const obscurity = (() => {
  const ranks = ['gdp', 'population'].map((key) =>
    new Map([...COUNTRIES].sort((a, b) => (b[key] ?? 0) - (a[key] ?? 0)).map((c, i) => [c, i])));
  const fame = (c) => ranks[0].get(c) + ranks[1].get(c);
  return new Map([...COUNTRIES].sort((a, b) => fame(a) - fame(b)).map((c, i, all) => [c, 0.5 + i / (all.length - 1)]));
})();

/**
 * Simulated guesses on the first `days` puzzles: { [persona]: { [categoryKey]: [round, ...] } },
 * a round being 4 { guess, real }. The guesses don't depend on how the category is scored.
 * set: whose countries they guess: 'hard' (default), 'easy' or 'buckets' (Classic).
 */
export function playRounds({ days = 8000, noise = 'mean', categories: wanted = CATEGORIES, set = 'hard' } = {}) {
  const puzzles = Array.from({ length: days }, (_, i) => pickPuzzle(COUNTRIES, CATEGORIES, i + 1));
  const out = {};
  for (const [persona, places] of Object.entries(PERSONAS)) {
    const sd = ((places / 190) * 100) / (noise === 'sd' ? 1 : Math.sqrt(2 / Math.PI));
    out[persona] = {};
    for (const cat of wanted) {
      const random = seededRandom(7); // the same luck for every persona and category
      const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
      const lookup = rankLookup(cat);
      out[persona][cat.key] = puzzles.filter((p) => p.categories.includes(cat)).map((p) => p[set].map((country) => {
        const real = country[cat.key];
        const jitter = (random() - 0.5) * (100 / (lookup.n - 1)); // within one place
        let pct = percentileOf(lookup, real) + normal() * sd * obscurity.get(country) + jitter;
        if (pct < 0) pct = -pct; // bounce off the ends, or the top country would be guessed exactly
        if (pct > 100) pct = 200 - pct;
        const position = Math.round(toPosition(cat, valueAt(lookup, clamp(pct, 0, 100))));
        return { guess: toValue(cat, clamp(position, 0, SLIDER_STEPS)), real };
      }));
    }
  }
  return out;
}

/** Averages for a list of rounds; score: ({ guess, real }) => points. */
export function summarise(rounds, score) {
  const scored = rounds.map((r) => r.map(score));
  const all = scored.flat();
  const share = (test) => all.filter(test).length / all.length;
  return {
    rounds: rounds.length, perGuess: mean(all), perRound: 4 * mean(all),
    zero: share((p) => p === 0), low: share((p) => p >= 1 && p <= 3), mid: share((p) => p >= 4 && p <= 7), high: share((p) => p >= 8),
    greenRound: scored.filter((r) => r.some((p) => p >= 8)).length / scored.length,
    perfect: scored.filter((r) => r.every((p) => p === 10)).length / scored.length,
  };
}

/**
 * Whole days, as the game scores them: { [persona]: { average, best } } out of 120, over the
 * first `days` puzzles. tests/simulation.test.js keeps a decent player at about 70–80.
 */
export function simulateDays({ days = 2000, categories = CATEGORIES } = {}) {
  const rounds = playRounds({ days });
  const byKey = new Map(categories.map((c) => [c.key, c]));
  const out = {};
  for (const persona of Object.keys(PERSONAS)) {
    const next = Object.fromEntries(CATEGORIES.map((c) => [c.key, 0]));
    const totals = [];
    for (let day = 1; day <= days; day++) {
      const { categories: today } = pickPuzzle(COUNTRIES, CATEGORIES, day);
      totals.push(today.reduce((sum, c) => sum + rounds[persona][c.key][next[c.key]++]
        .reduce((s, { guess, real }) => s + scoreGuess(byKey.get(c.key) ?? c, guess, real).points, 0), 0));
    }
    out[persona] = { average: mean(totals), best: Math.max(...totals) };
  }
  return out;
}

// ---------- Spread report ----------

/**
 * How spread out a category is, and what its slider makes of that: how much of the slider a 2×
 * error and a miss of 10 places in the ranking cover, at the middle country.
 */
export function spread(cat) {
  const lookup = rankLookup(cat);
  const values = COUNTRIES.map((c) => c[cat.key]).filter(Number.isFinite).sort((a, b) => a - b);
  const positive = values.filter((v) => v > 0);
  const log = cat.slider.scale === 'log';
  const xs = log ? positive.map(Math.log10) : values;
  const median = valueAt(lookup, 50);
  const tenPlaces = (1000 / (lookup.n - 1));
  return {
    n: values.length, min: values[0], max: values.at(-1), zeros: values.length - positive.length,
    ratio: positive.at(-1) / positive[0],
    sdOf: log ? 'log10' : 'value', sd: Math.sqrt(mean(xs.map((x) => (x - mean(xs)) ** 2))),
    twice: mean([median * 2, median / 2].map((g) => guessError(cat, g, median))),
    places: mean([50 + tenPlaces, 50 - tenPlaces].map((p) => guessError(cat, valueAt(lookup, p), median))),
    used: guessError(cat, values[0], values.at(-1)),
  };
}

// ---------- Command line ----------

const one = (x) => Number(x.toFixed(1));
export const percent = (x) => `${Math.round(x * 100)}%`;

function printPlaytest() {
  const { rounds } = JSON.parse(readFileSync(new URL('../docs/playtests/2026-12-guesses.json', import.meta.url), 'utf8'));
  for (const { puzzle, category, players } of rounds) {
    const cat = CATEGORIES.find((c) => c.key === category);
    const { hard } = pickPuzzle(COUNTRIES, CATEGORIES, puzzle);
    for (const [player, guesses] of Object.entries(players)) {
      console.log(`\n#${puzzle} ${cat.label}, ${player}`);
      console.table(guesses.map(([name, guess]) => {
        const real = hard.find((c) => c.name === name)[cat.key];
        return { name, guess: cat.format(guess), real: cat.format(real), before: OPTIONS.before(cat, guess, real), now: OPTIONS.game(cat, guess, real), label: scoreGuess(cat, guess, real).label };
      }));
    }
  }
}

function printAll(noise) {
  console.log('2x / 10 places: how much of the slider (%) a 2x error and a miss of 10 places cover at the middle country. used: % of the slider between the lowest and highest country.');
  console.table(Object.fromEntries(CATEGORIES.map((c) => {
    const s = spread(c);
    return [c.key, { n: s.n, min: s.min, max: s.max, 'max/min': Math.round(s.ratio), sd: `${s.sd.toFixed(2)} ${s.sdOf}`, '2x': one(s.twice), '10 places': one(s.places), used: Math.round(s.used) }];
  })));
  const rounds = playRounds({ noise });
  const table = {};
  for (const cat of CATEGORIES) {
    for (const [option, score] of Object.entries(OPTIONS)) {
      for (const persona of Object.keys(PERSONAS)) {
        const s = summarise(rounds[persona][cat.key], ({ guess, real }) => score(cat, guess, real));
        table[`${cat.key} ${option} ${persona}`] = {
          '/guess': one(s.perGuess), '/40': one(s.perRound), 'pts 0': percent(s.zero), 'pts 1-3': percent(s.low), 'pts 4-7': percent(s.mid),
          'pts 8-10': percent(s.high), 'rounds with green': percent(s.greenRound), '40/40': percent(s.perfect),
        };
      }
    }
  }
  console.table(table);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  useRules(SCORING.at(-1)); // the newest points, even if they start on a future date
  if (process.argv.includes('--play')) printPlaytest();
  else printAll(process.argv.includes('--noise=sd') ? 'sd' : 'mean');
}
