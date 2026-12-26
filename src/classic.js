// Classic mode rules: place each country in one of its category's 10 ranges ("buckets",
// buckets.js) with a slider of 10 stops. Pure logic (no DOM, no storage), like game.js and hard.js.
//
// A guess scores by how many ranges it is from the right one (classic.pointsByBucketsOff in
// src/scoring-config.js), too high or too low alike, and its colour comes from those points.
// Then the round adds the order bonus (order.js). Each category is a round (rounds.js).

import { isLocked, isValidLocked, lockRound } from './rounds.js';
import { bucketsOf, bucketOf, BUCKET_COUNT } from './buckets.js';
import { activeRules, band, orderBonusOf, roundMaxOf } from './scoring.js';
import { inOrder, withOrderBonus } from './order.js';
import { COUNTRIES } from '../data/countries.js';

// ---------- One guess ----------

/** Points for a guess `off` ranges from the right one (either way). Past the end of the list: 0. */
export function pointsForBucketsOff(off, rules = activeRules()) {
  return rules.classic.pointsByBucketsOff[Math.abs(off)] ?? 0;
}

/**
 * A guess in words: "Spot on!", "So close! One range too high", "2 ranges too low". "!" only on
 * green, so "So close!" leads only a green miss.
 *   off: guess bucket - real bucket (above 0: too high)
 */
export function bucketLabel(off, rules = activeRules()) {
  if (off === 0) return 'Spot on!';
  const n = Math.abs(off);
  const words = `${n === 1 ? 'One range' : `${n} ranges`} too ${off > 0 ? 'high' : 'low'}`;
  return band(pointsForBucketsOff(off, rules), rules) === 'great' ? `So close! ${words}` : words;
}

/** Where a value ranks among every country with data: { rank: 1 for the highest, of }. */
export function rankOf(category, value, pool = COUNTRIES) {
  const values = pool.map((c) => c[category.key]).filter(Number.isFinite);
  return { rank: 1 + values.filter((v) => v > value).length, of: values.length };
}

// ---------- Game state ----------

/** picks[categoryKey][countryIndex] = bucket 0..9, or null while that slider is untouched. */
export function newClassicGame(categories, countryCount) {
  const picks = {};
  for (const c of categories) picks[c.key] = Array(countryCount).fill(null);
  return { picks, status: 'playing', score: null, locked: [] };
}

export function setBucket(state, key, countryIndex, bucket) {
  if (state.status !== 'playing' || isLocked(state, key)) return state;
  const row = [...state.picks[key]];
  row[countryIndex] = Math.min(BUCKET_COUNT - 1, Math.max(0, Math.round(bucket)));
  return { ...state, picks: { ...state.picks, [key]: row } };
}

/** True when every slider of one round has been set. */
export function isRoundComplete(state, key) {
  return state.picks[key].every((b) => b != null);
}

/** True if a saved state is a Classic game for exactly these categories. */
export function isValidClassicState(state, categories, countryCount) {
  const validBucket = (b) => b === null || (Number.isInteger(b) && b >= 0 && b < BUCKET_COUNT);
  return (
    state != null &&
    (state.status === 'playing' || state.status === 'done') &&
    state.picks != null && typeof state.picks === 'object' &&
    isValidLocked(state, categories) &&
    Object.keys(state.picks).length === categories.length &&
    categories.every(({ key }) =>
      Array.isArray(state.picks[key]) && state.picks[key].length === countryCount && state.picks[key].every(validBucket))
  );
}

// ---------- Scoring ----------

/**
 * Scores the board (every round; the UI shows only checked ones).
 * Returns { total, max, rows: { [key]: { points, guessPoints, bonus, max, band, cells } } }, a cell being
 *   { points, band, label, off, guess, answer, rank, of }
 * (guess and answer are buckets; off = guess - answer; rank of `of` countries, 1 the highest).
 * The round's points add the order bonus to its guesses, capped at the round maximum; its band
 * comes from the guesses alone. Untouched sliders score as the lowest bucket (they never count:
 * a round is checked only once all are set).
 *   options.bucketsFor / options.pool: for tests (default: each category's buckets, every country)
 */
export function scoreClassic(countries, categories, picks, rules = activeRules(), { bucketsFor = bucketsOf, pool = COUNTRIES } = {}) {
  const rows = {};
  const max = roundMaxOf('classic', countries.length, rules);
  let total = 0;
  for (const cat of categories) {
    const buckets = bucketsFor(cat);
    const reals = countries.map((c) => c[cat.key]);
    const answers = reals.map((v) => bucketOf(buckets, v));
    const guesses = countries.map((_, i) => picks[cat.key][i] ?? 0);
    const cells = guesses.map((guess, i) => {
      const off = guess - answers[i];
      const points = pointsForBucketsOff(off, rules);
      return { points, band: band(points, rules), label: bucketLabel(off, rules), off, guess, answer: answers[i], ...rankOf(cat, reals[i], pool) };
    });
    const guessPoints = cells.reduce((sum, c) => sum + c.points, 0);
    // Two countries in the same bucket are in order only if their real values share it too.
    const earned = inOrder(guesses, reals, { tieIsRight: (i, j) => answers[i] === answers[j] });
    const round = withOrderBonus(guessPoints, earned, orderBonusOf('classic', rules), max);
    rows[cat.key] = { ...round, max, band: band(guessPoints / cells.length, rules), cells };
    total += round.points;
  }
  return { total, max: categories.length * max, rows };
}

/** Checks one round, once all its sliders are set. After the last round the game is done. */
export function checkClassicRound(state, key, countries, categories, rules = activeRules()) {
  if (!isRoundComplete(state, key)) return state;
  return lockRound(state, key, categories, (s) => scoreClassic(countries, categories, s.picks, rules).total);
}
