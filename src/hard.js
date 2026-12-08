// Hard mode rules: guess the actual value of every category with a slider.
// Pure logic (no DOM, no storage), like game.js.
//
// Guesses are stored as slider positions 0..SLIDER_STEPS, not as values. Scoring uses the
// distance between your position and the true value's position, as a fraction of the slider.
// On a log slider that means being 20% off counts the same for a small country as a large one.
// Each category is a round, checked one at a time (rounds.js).

import { isLocked, isValidLocked, lockRound } from './rounds.js';

export const SLIDER_STEPS = 1000;
export const MAX_CELL_POINTS = 10;
/** A guess this far from the answer (as a fraction of the slider's width) scores 0. */
export const ZERO_POINT_DISTANCE = 0.2;

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/** Slider position -> value. */
export function toValue(category, position) {
  const { min, max, scale } = category.slider;
  const t = position / SLIDER_STEPS;
  return scale === 'log' ? min * (max / min) ** t : min + (max - min) * t;
}

/** Value -> slider position (not rounded). Values outside the range stick to the ends. */
export function toPosition(category, value) {
  const { min, max, scale } = category.slider;
  const v = clamp(value, min, max);
  const t = scale === 'log' ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min);
  return t * SLIDER_STEPS;
}

/** 10 points when spot on, falling in a straight line to 0 at ZERO_POINT_DISTANCE away. */
export function pointsForDistance(distance) {
  return Math.max(0, Math.round(MAX_CELL_POINTS * (1 - distance / ZERO_POINT_DISTANCE)));
}

/** guesses[categoryKey][countryIndex] = slider position, or null while the slider is untouched. */
export function newHardGame(categories, countryCount) {
  const guesses = {};
  for (const c of categories) guesses[c.key] = Array(countryCount).fill(null);
  return { guesses, status: 'playing', score: null, locked: [] }; // locked: see rounds.js
}

/**
 * Reads a typed guess into the category's data unit, or null if it isn't a number.
 * "67" -> 67 (data unit), "1.4B" / "1.4 bn" / "$2.1 T" / "350k km²" -> scaled by the suffix.
 * Whatever cat.format() prints can be read back. Values outside the slider are not clamped here.
 */
export function parseGuess(category, text) {
  const match = String(text ?? '').trim().replace(/,/g, '').match(/^\$?\s*(\d*\.?\d+)\s*(.*)$/);
  if (!match) return null;
  // \b stops the "k" of "km²" being read as thousands.
  const word = match[2].toLowerCase().match(/^([a-z]+)\b/)?.[1];
  const number = Number(match[1]);
  return SUFFIXES[word] ? (number * SUFFIXES[word]) / category.base : number;
}
const SUFFIXES = {
  k: 1e3, thousand: 1e3,
  m: 1e6, mn: 1e6, million: 1e6,
  b: 1e9, bn: 1e9, billion: 1e9,
  t: 1e12, tn: 1e12, trillion: 1e12,
};

export function setGuess(state, key, countryIndex, position) {
  if (state.status !== 'playing' || isLocked(state, key)) return state;
  const row = [...state.guesses[key]];
  // Kept to 3 decimals rather than whole steps, so a typed "67" isn't shown back as "67.2".
  row[countryIndex] = clamp(Math.round(position * 1000) / 1000, 0, SLIDER_STEPS);
  return { ...state, guesses: { ...state.guesses, [key]: row } };
}

export function filledCount(state) {
  return Object.values(state.guesses).flat().filter((g) => g != null).length;
}

export function isComplete(state) {
  return Object.values(state.guesses).every((row) => row.every((g) => g != null));
}

/** True when every slider of one round has been set. */
export function isRoundComplete(state, key) {
  return state.guesses[key].every((g) => g != null);
}

export function isValidHardState(state, categories, countryCount) {
  const validPosition = (p) => p === null || (Number.isFinite(p) && p >= 0 && p <= SLIDER_STEPS);
  return (
    state != null &&
    (state.status === 'playing' || state.status === 'done') &&
    state.guesses != null &&
    isValidLocked(state, categories) &&
    // Exactly these rows: a save made with a different set of categories is discarded.
    Object.keys(state.guesses).length === categories.length &&
    categories.every(({ key }) =>
      Array.isArray(state.guesses[key]) &&
      state.guesses[key].length === countryCount &&
      state.guesses[key].every(validPosition))
  );
}

/** Returns { total, max, rows: { [key]: { points, max, cells: [{ points, distance, answerPosition }] } } }. */
export function scoreHard(countries, categories, guesses) {
  const rows = {};
  let total = 0;
  for (const cat of categories) {
    const cells = countries.map((country, i) => {
      const answerPosition = toPosition(cat, country[cat.key]);
      const distance = Math.abs((guesses[cat.key][i] ?? 0) - answerPosition) / SLIDER_STEPS;
      return { points: pointsForDistance(distance), distance, answerPosition };
    });
    const points = cells.reduce((sum, c) => sum + c.points, 0);
    rows[cat.key] = { points, max: countries.length * MAX_CELL_POINTS, cells };
    total += points;
  }
  return { total, max: categories.length * countries.length * MAX_CELL_POINTS, rows };
}

/** Checks one round, once all its sliders are set. After the last round the game is done. */
export function checkHardRound(state, key, countries, categories) {
  if (!isRoundComplete(state, key)) return state;
  return lockRound(state, key, categories, (s) => scoreHard(countries, categories, s.guesses).total);
}

/** Colour band for a cell's points, shared by the board and the share grid. */
export function band(points) {
  if (points >= 8) return 'exact';
  if (points >= 4) return 'close';
  return 'miss';
}
