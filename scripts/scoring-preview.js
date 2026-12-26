// Plays simulated players on the newest points version and the one before it, every mode, side by
// side: npm run scoring:preview   (add --days=N; default 2000). Changes nothing.
//
// The players misjudge a country's place in the ranking (casual about 35 places of 190, decent 18,
// nerd 7, scaled to our pool: scripts/simulate-scoring.js) and then:
//   Easy:    order the countries by their guesses;  Classic: pick the range their guess falls in;
//   Hard:    put the slider on their guess.          random: guesses uniformly at random.
// Classic also plays "fullest bucket": always the range holding the most countries.

import { pathToFileURL } from 'node:url';
import { COUNTRIES } from '../data/countries.js';
import { CATEGORIES } from '../src/categories.js';
import { pickPuzzle, seededRandom } from '../src/daily.js';
import { SCORING } from '../src/scoring-config.js';
import { scoreBoard } from '../src/game.js';
import { scoreClassic } from '../src/classic.js';
import { scoreHard, toPosition, SLIDER_STEPS } from '../src/hard.js';
import { bucketsOf, bucketOf, BUCKET_COUNT } from '../src/buckets.js';
import { PERSONAS, playRounds } from './simulate-scoring.js';

const MODES = { easy: 'easy', classic: 'buckets', hard: 'hard' }; // settings section -> puzzle set

/** Ranks 1..n by guessed value, highest first: Easy's picks from a list of guesses. */
const ranksOf = (values) => values.map((v) => 1 + values.filter((w) => w > v).length + values.slice(0, values.indexOf(v)).filter((w) => w === v).length);

/** The bucket holding the most countries, per category. */
const fullest = new Map(CATEGORIES.map((cat) => {
  const counts = Array(BUCKET_COUNT).fill(0);
  for (const c of COUNTRIES) if (Number.isFinite(c[cat.key])) counts[bucketOf(bucketsOf(cat), c[cat.key])]++;
  return [cat.key, counts.indexOf(Math.max(...counts))];
}));

/** One mode's round: { points, guessPoints, max } for 4 guessed values (or 'random' / 'fullest'). */
function playRound(mode, cat, countries, guesses, rules, random) {
  const key = cat.key;
  if (mode === 'easy') {
    const picks = guesses === 'random' ? [1, 2, 3, 4].sort(() => random() - 0.5) : ranksOf(guesses);
    const row = scoreBoard(countries, [cat], { [key]: picks }, rules).rows[key];
    return { points: row.points, guessPoints: row.points, max: row.max };
  }
  if (mode === 'classic') {
    const picks = guesses === 'random' ? countries.map(() => Math.floor(random() * BUCKET_COUNT))
      : guesses === 'fullest' ? countries.map(() => fullest.get(key))
      : guesses.map((g) => bucketOf(bucketsOf(cat), g));
    return scoreClassic(countries, [cat], { [key]: picks }, rules).rows[key];
  }
  const positions = guesses === 'random' ? countries.map(() => random() * SLIDER_STEPS) : guesses.map((g) => toPosition(cat, g));
  return scoreHard(countries, [cat], { [key]: positions }, rules).rows[key];
}

/** { [mode]: { [player]: { round, roundNoBonus, perfectRounds, perfectDays } } } for one version. */
export function preview(rules, { days = 2000 } = {}) {
  const out = {};
  for (const [mode, set] of Object.entries(MODES)) {
    const rounds = playRounds({ days, set });
    const players = [...Object.keys(PERSONAS), 'random', ...(mode === 'classic' ? ['fullest'] : [])];
    out[mode] = {};
    for (const player of players) {
      const random = seededRandom(3);
      const next = Object.fromEntries(CATEGORIES.map((c) => [c.key, 0]));
      let [sum, sumNoBonus, n, perfect, perfectDays] = [0, 0, 0, 0, 0];
      for (let day = 1; day <= days; day++) {
        const p = pickPuzzle(COUNTRIES, CATEGORIES, day);
        let allPerfect = true;
        for (const cat of p.categories) {
          const played = rounds[Object.keys(PERSONAS)[0]][cat.key][next[cat.key]];
          const guesses = PERSONAS[player] ? rounds[player][cat.key][next[cat.key]].map((g) => g.guess) : player;
          next[cat.key]++;
          if (!played) continue;
          const r = playRound(mode, cat, p[set], guesses, rules, random);
          sum += r.points; sumNoBonus += r.guessPoints; n++;
          if (r.points === r.max) perfect++; else allPerfect = false;
        }
        if (allPerfect) perfectDays++;
      }
      out[mode][player] = { round: sum / n, roundNoBonus: sumNoBonus / n, perfectRounds: perfect / n, perfectDays: perfectDays / days };
    }
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const days = Number(process.argv.find((a) => a.startsWith('--days='))?.split('=')[1] ?? 2000);
  const versions = SCORING.slice(-2);
  const results = versions.map((v) => preview(v, { days }));
  const pct = (x) => `${(x * 100).toFixed(0)}%`;
  for (const mode of Object.keys(MODES)) {
    const max = mode === 'easy' ? '' : '/40';
    console.log(`\n${mode.toUpperCase()}: average round${max || ' (of ' + 4 * versions.at(-1).easy.pointsByPlacesOff[0] + ')'}, without -> with the order bonus; perfect rounds; perfect days (${days} days)`);
    console.table(Object.fromEntries(Object.keys(results.at(-1)[mode]).map((player) => [player, Object.fromEntries(results.flatMap((r, i) => {
      const x = r[mode][player];
      const v = `v${versions[i].version}`;
      return [[`${v} round`, `${x.roundNoBonus.toFixed(1)} -> ${x.round.toFixed(1)}`], [`${v} perfect rounds`, pct(x.perfectRounds)], [`${v} perfect days`, pct(x.perfectDays)]];
    }))])));
  }
}
