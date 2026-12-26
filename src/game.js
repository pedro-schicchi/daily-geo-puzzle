// Pure game rules: no DOM, no storage. Easy to test, and reusable unchanged in a mobile app.
//
// The player puts the day's countries in order for every category (top = highest value).
// Each country scores by how far its position is from its true rank (points: src/scoring-config.js).
// Each category is a round, checked one at a time (rounds.js).

import { isLocked, isValidLocked, lockRound } from './rounds.js';
import { activeRules, roundMaxOf } from './scoring.js';

/** Points for a cell by distance from the true rank (easy.pointsByPlacesOff in src/scoring-config.js). */
export function pointsFor(distance, rules = activeRules()) {
  return rules.easy.pointsByPlacesOff[distance] ?? 0;
}

/**
 * Colour band names, the same as Hard's (src/scoring.js bandsOf), so the board and share code have one
 * path. A cell: 'great' = right spot, 'close' = one off, 'miss' = further. A round: 'great' when
 * every country is in its right spot, 'close' when it scored anything, else 'miss'.
 */
const BAND_BY_DISTANCE = ['great', 'close', 'miss'];
export function cellBand(distance) {
  return BAND_BY_DISTANCE[Math.min(distance, BAND_BY_DISTANCE.length - 1)];
}
export function roundBand(points, max) {
  return points === max ? 'great' : points > 0 ? 'close' : 'miss';
}

export function maxScore(categoryCount, countryCount, rules = activeRules()) {
  return categoryCount * roundMaxOf('easy', countryCount, rules);
}

/**
 * picks[categoryKey][countryIndex] = that country's position (1 = top). Every list starts
 * in the day's country order, so a board is always a complete answer.
 */
export function newGame(categories, countryCount) {
  const picks = {};
  for (const c of categories) picks[c.key] = Array.from({ length: countryCount }, (_, i) => i + 1);
  return { picks, status: 'playing', score: null, locked: [] }; // status: playing | done; locked: see rounds.js
}

/**
 * True if a saved state matches today's board: exactly today's categories, each an order
 * of 1..N. Saves from older versions of the game, or another day's categories, fail this.
 */
export function isValidState(state, categories, countryCount) {
  const isOrder = (row) =>
    Array.isArray(row) && row.length === countryCount &&
    [...row].sort((a, b) => a - b).every((r, i) => r === i + 1);
  return (
    state != null &&
    (state.status === 'playing' || state.status === 'done') &&
    state.picks != null &&
    isValidLocked(state, categories) &&
    Object.keys(state.picks).length === categories.length &&
    categories.every(({ key }) => isOrder(state.picks[key]))
  );
}

/** Country indexes from top to bottom for one category. */
export function orderOf(state, key) {
  const row = state.picks[key];
  return row.map((_, i) => i).sort((a, b) => row[a] - row[b]);
}

/** Moves the country at position `from` to position `to` (0 = top); the rest shift. Never mutates. */
export function moveCountry(state, key, from, to) {
  if (state.status !== 'playing' || from === to || isLocked(state, key)) return state;
  const order = orderOf(state, key);
  const [moved] = order.splice(from, 1);
  order.splice(to, 0, moved);
  const row = [];
  order.forEach((country, position) => (row[country] = position + 1));
  return { ...state, picks: { ...state.picks, [key]: row } };
}

export function isComplete(state) {
  return Object.values(state.picks).every((row) => row.every((r) => r != null));
}

/**
 * True rank of each value as a range, so ties are fair: with values [9, 5, 5, 1]
 * the two 5s can each be ranked 2 or 3.
 */
export function trueRanks(values) {
  return values.map((v) => ({
    lo: 1 + values.filter((x) => x > v).length,
    hi: values.filter((x) => x >= v).length,
  }));
}

function distance(guess, { lo, hi }) {
  if (guess < lo) return lo - guess;
  if (guess > hi) return guess - hi;
  return 0;
}

/**
 * Scores a full board (every round, checked or not: the UI only shows checked ones).
 * Returns { total, max, rows: { [key]: { points, max, band, cells: [{ points, band, distance, rank }] } } }.
 */
export function scoreBoard(countries, categories, picks, rules = activeRules()) {
  const rows = {};
  let total = 0;
  for (const { key } of categories) {
    const ranks = trueRanks(countries.map((c) => c[key]));
    const cells = picks[key].map((guess, i) => {
      const d = distance(guess, ranks[i]);
      return { points: pointsFor(d, rules), band: cellBand(d), distance: d, rank: ranks[i].lo };
    });
    const points = cells.reduce((sum, c) => sum + c.points, 0);
    const max = maxScore(1, countries.length, rules);
    rows[key] = { points, max, band: roundBand(points, max), cells };
    total += points;
  }
  return { total, max: maxScore(categories.length, countries.length, rules), rows };
}

/** Checks one round (a list is always a full answer). After the last round the game is done. */
export function checkRound(state, key, countries, categories, rules = activeRules()) {
  return lockRound(state, key, categories, (s) => scoreBoard(countries, categories, s.picks, rules).total);
}
