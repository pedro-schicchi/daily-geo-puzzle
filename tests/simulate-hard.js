// A second opinion on Hard mode's difficulty: players here misjudge the value itself, by a fixed
// amount per measure (PLAYERS), rather than a country's place in the ranking. Those amounts were
// set to fit the per-measure tables used until December 2026, so they flatter categories said in
// points or years. The tuning and tests/simulation.test.js use scripts/simulate-scoring.js.
//   node tests/simulate-hard.js

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CATEGORIES } from '../src/categories.js';
import { pickPuzzle, seededRandom } from '../src/daily.js';
import { comparesByRatio, measureOf, pointsForError, scoreGuess, toPosition, toValue } from '../src/hard.js';

/** Typical error (one standard deviation) per measure; relative is on the log scale (0.45 ≈ ±45%). */
export const PLAYERS = {
  strong: { relative: 0.25, points: 5, years: 2 },
  decent: { relative: 0.45, points: 9, years: 4 },
  casual: { relative: 0.9, points: 18, years: 7 },
};

// The old tiers. Their relative error was |guess - real| / real.
const OLD_TIERS = {
  relative: [[0.02, 10], [0.05, 9], [0.1, 8], [0.2, 6], [0.35, 4], [0.6, 2], [1, 1]],
  points: [[1, 10], [2, 9], [4, 8], [7, 6], [10, 4], [15, 2], [25, 1]],
  years: [[0.5, 10], [1, 9], [2, 8], [3, 6], [5, 4], [8, 2], [12, 1]],
};

function oldPoints(measure, guess, real) {
  const off = Math.abs(guess - real);
  return pointsForError(OLD_TIERS[measure], measure === 'relative' ? off / real : off);
}

/** Returns { [player]: { old, new, best, perMeasure: { [measure]: { old, new } } } }: day totals, points per guess. */
export function simulate(countries, days = 3000) {
  const report = {};
  for (const [player, spread] of Object.entries(PLAYERS)) {
    const random = seededRandom(1);
    const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
    const sums = {};
    let [oldTotal, newTotal, best] = [0, 0, 0];
    for (let day = 1; day <= days; day++) {
      const { categories, hard } = pickPuzzle(countries, CATEGORIES, day);
      let today = 0;
      for (const cat of categories) {
        const measure = measureOf(cat);
        const kind = comparesByRatio(cat) ? 'relative' : measure; // how the player errs, whatever the scoring
        const onSlider = (v) => toValue(cat, toPosition(cat, v)); // kept inside the range
        for (const country of hard) {
          const real = onSlider(country[cat.key]);
          const noise = normal() * spread[kind];
          const guess = onSlider(kind === 'relative' ? real * Math.exp(noise) : real + noise);
          const before = oldPoints(kind, guess, real);
          const after = scoreGuess(cat, guess, country[cat.key]).points;
          const sum = (sums[measure] ??= { old: 0, new: 0, count: 0 });
          sum.old += before;
          sum.new += after;
          sum.count += 1;
          oldTotal += before;
          today += after;
        }
      }
      newTotal += today;
      best = Math.max(best, today);
    }
    report[player] = {
      old: oldTotal / days, new: newTotal / days, best,
      perMeasure: Object.fromEntries(Object.entries(sums).map(([m, s]) => [m, { old: s.old / s.count, new: s.new / s.count }])),
    };
  }
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { countries } = JSON.parse(readFileSync(new URL('../data/countries.json', import.meta.url), 'utf8'));
  const change = (x, digits) => `${x.old.toFixed(digits)} -> ${x.new.toFixed(digits)}`;
  console.log('Average points, old -> new tiers');
  console.table(Object.fromEntries(Object.entries(simulate(countries)).map(([player, r]) => [player, {
    ...Object.fromEntries(['percentile', 'relative', 'points', 'years'].map((m) => [`${m} /10`, change(r.perMeasure[m], 1)])),
    'day /120': change(r, 0),
    'best day': r.best,
  }])));
}
