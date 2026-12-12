// Hard mode rules: guess the actual value of every category with a slider.
// Pure logic (no DOM, no storage), like game.js.
//
// Guesses are stored as slider positions 0..SLIDER_STEPS, not as values. Each category scores
// a guess by its own rules (category.scoring, explained at the top of categories.js), but every
// guess comes out in the same shape (scoreGuess), and that shape is all the UI and share code
// read. Each category is a round, checked one at a time (rounds.js).

import { isLocked, isValidLocked, lockRound } from './rounds.js';

export const SLIDER_STEPS = 1000;
export const MAX_CELL_POINTS = 10;

/**
 * Default points table for each measure: [largest error, points], best first. Anything
 * further off than the last row scores 0. A category can bring its own (scoring.tiers).
 *   relative: error as a fraction of the real value, |guess - answer| / answer. Being 20% off
 *             a small country's GDP scores the same as 20% off a large one's.
 *             Used by every category unless it says otherwise.
 *   points:   error in percentage points, for 0–100% shares and per-100 rates:
 *             30% vs 33% is 3 points off, not 10%.
 *   years:    error in years, for life expectancy. Everyone lives 55–85 years, so
 *             "within 10%" would be too easy.
 * Each table is tuned so that always guessing the typical value scores about 2–4 of 10.
 */
export const DEFAULT_TIERS = {
  relative: [[0.02, 10], [0.05, 9], [0.1, 8], [0.2, 6], [0.35, 4], [0.6, 2], [1, 1]],
  points: [[1, 10], [2, 9], [4, 8], [7, 6], [10, 4], [15, 2], [25, 1]],
  years: [[0.5, 10], [1, 9], [2, 8], [3, 6], [5, 4], [8, 2], [12, 1]],
};
export const MEASURES = Object.keys(DEFAULT_TIERS);

/**
 * Colour bands by points, best first. This is the only place a band is decided: the board,
 * the steps, the summary, the legend and the share grid all read what band() gives.
 */
export const BANDS = [
  { band: 'great', minPoints: 8 },
  { band: 'close', minPoints: 4 },
  { band: 'miss', minPoints: 0 },
];

/** Colour band for a guess's points (or a round's average points), from BANDS. */
export function band(points) {
  return BANDS.find(({ minPoints }) => points >= minPoints).band;
}

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
// Typed guesses are stored as slider positions (3 decimals), which shifts them by up to about
// 0.001%. This tolerance stops that tipping a guess into a lower tier.
const EPSILON = 1e-4; // a fraction (relative) or points / years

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

// ---------- Per-category scoring config ----------

/** 'relative', 'points' or 'years': how a category's error is measured (see DEFAULT_TIERS). */
export function measureOf(category) {
  return category.scoring?.measure ?? 'relative';
}

/** The category's own tiers, or its measure's default table. */
export function tiersOf(category) {
  return category.scoring?.tiers ?? DEFAULT_TIERS[measureOf(category)];
}

/** What is wrong with a tiers table (empty when nothing is): see categories.js. */
export function tierProblems(tiers) {
  if (!Array.isArray(tiers) || tiers.length === 0) return ['tiers must be a non-empty list'];
  const wellFormed = (t) => Array.isArray(t) && t.length === 2 && Number.isFinite(t[0]) && Number.isInteger(t[1]);
  if (!tiers.every(wellFormed)) return ['every tier must be [maxError, whole points]'];
  const problems = [];
  if (tiers[0][1] !== MAX_CELL_POINTS) problems.push(`the first tier must score ${MAX_CELL_POINTS}`);
  tiers.forEach(([error, points], i) => {
    if (error < 0) problems.push(`tier ${i + 1}: error can't be negative`);
    if (points < 0) problems.push(`tier ${i + 1}: points can't be negative`);
    if (i === 0) return;
    if (error <= tiers[i - 1][0]) problems.push(`tier ${i + 1}: errors must increase down the table`);
    if (points >= tiers[i - 1][1]) problems.push(`tier ${i + 1}: points must decrease down the table`);
  });
  return problems;
}

/** What is wrong with a category's scoring config (empty when nothing is). */
export function scoringProblems(category) {
  const problems = [];
  if ('closeness' in category) problems.push('`closeness` was replaced by `scoring: { measure }`');
  const { scoring } = category;
  if (scoring === undefined) return problems;
  if (scoring === null || typeof scoring !== 'object') return [...problems, 'scoring must be an object'];
  const unknown = Object.keys(scoring).filter((k) => k !== 'measure' && k !== 'tiers');
  if (unknown.length) problems.push(`unknown scoring keys: ${unknown.join(', ')}`);
  if ('measure' in scoring && !MEASURES.includes(scoring.measure)) problems.push(`unknown measure "${scoring.measure}"`);
  if ('tiers' in scoring) problems.push(...tierProblems(scoring.tiers));
  return problems;
}

// ---------- Scoring one guess ----------

/** The real value as the slider can show it: Costa Rica's 0% army sits at a log slider's start. */
function reachable(category, answer) {
  return clamp(answer, category.slider.min, category.slider.max);
}

/** How far a guessed value is from the answer, in the category's measure. */
export function guessError(category, guess, answer) {
  const real = reachable(category, answer);
  if (measureOf(category) !== 'relative') return Math.abs(guess - real);
  if (real <= 0) return guess === real ? 0 : Infinity;
  return Math.abs(guess - real) / real;
}

/** Index of the tier an error falls in, or -1 when it's further off than the last one. */
function tierIndex(tiers, error) {
  return tiers.findIndex(([limit]) => error <= limit + EPSILON);
}

/** Points (0–10) for an error, from a tiers table. */
export function pointsForError(tiers, error) {
  const i = tierIndex(tiers, error);
  return i === -1 ? 0 : tiers[i][1];
}

const SCALE = { relative: 100, points: 1, years: 1 }; // error -> the unit the words use

/**
 * The whole number a label shows: the error rounded to the nearest unit, kept inside its own
 * tier, so it never claims a better (or worse) tier than it scored. 10.4% off scores the 6-point
 * tier (over 10%), so it says 11%, not "Within 10%"; 5.3% off says 6%, not 5%.
 */
function labelNumber(tiers, error, scale) {
  const unit = (x) => Number((x * scale).toFixed(6)); // 0.29 * 100 is 28.999…, not 29
  const i = tierIndex(tiers, error);
  const above = i === -1 ? tiers.length - 1 : i - 1; // the next better tier, if any
  const least = above < 0 ? 1 : Math.floor(unit(tiers[above][0])) + 1;
  const most = i === -1 ? Infinity : Math.floor(unit(tiers[i][0]));
  const shown = error * scale;
  // A custom tier narrower than one unit has no honest whole number: round up instead.
  if (least > most) return Math.max(1, Math.ceil(shown - 1e-9));
  return clamp(Math.round(shown), least, most);
}

/**
 * Closeness in words: all the game's wording for a guess. The words always match the band:
 *   10 points  "Spot on!"
 *   great      "Within 6%!"  "Within 2 points!"  "Within 1 year!"
 *   close      "Within 25%"  "Within 8 points"   "Within 4 years"
 *   miss       "Off by 45%"  "Off by 20 points"  "Off by 9 years", or for relative, at 2× or
 *              more either way, "Off by 3×" ("Way off" if the ratio can't be worked out).
 * ratio: max(guess / real, real / guess), only read for 'relative'.
 */
export function closenessLabel(measure, tiers, error, ratio = 1) {
  const points = pointsForError(tiers, error);
  if (points === MAX_CELL_POINTS) return 'Spot on!';
  const where = band(points);
  if (where === 'miss' && measure === 'relative') {
    if (!Number.isFinite(ratio)) return 'Way off';
    if (ratio >= 2) return `Off by ${ratio < 10 ? Number(ratio.toFixed(1)) : Math.round(ratio)}×`;
  }
  const n = labelNumber(tiers, error, SCALE[measure]);
  const word = measure === 'years' ? 'year' : 'point';
  const amount = measure === 'relative' ? `${n}%` : `${n} ${n === 1 ? word : `${word}s`}`;
  if (where === 'great') return `Within ${amount}!`;
  if (where === 'close') return `Within ${amount}`;
  return `Off by ${amount}`;
}

/**
 * Scores one guess. Every guess, in every category, comes out in this shape:
 *   { points: 0–10, band: 'great' | 'close' | 'miss', label, error, measure, answerPosition }
 * band comes only from points (BANDS); label from closenessLabel; error is in the measure's
 * unit (a fraction for relative); answerPosition is where the real value sits on the slider.
 */
export function scoreGuess(category, guess, answer) {
  const measure = measureOf(category);
  const tiers = tiersOf(category);
  const error = guessError(category, guess, answer);
  const points = pointsForError(tiers, error);
  const real = reachable(category, answer);
  const ratio = measure !== 'relative' ? 1
    : guess > 0 && real > 0 ? Math.max(guess / real, real / guess) : Infinity;
  return {
    points,
    band: band(points),
    label: closenessLabel(measure, tiers, error, ratio),
    error,
    measure,
    answerPosition: toPosition(category, answer),
  };
}

// ---------- Game state ----------

/** guesses[categoryKey][countryIndex] = slider position, or null while the slider is untouched. */
export function newHardGame(categories, countryCount) {
  const guesses = {};
  for (const c of categories) guesses[c.key] = Array(countryCount).fill(null);
  return { guesses, status: 'playing', score: null, locked: [] }; // locked: see rounds.js
}

/**
 * Reads a typed guess into the category's data unit, or null if it isn't a number.
 * "67" -> 67 (data unit), "1.4B" / "1.4 bn" / "$2.1 T" / "350k km²" -> scaled by the suffix.
 * Whatever cat.format() prints can be read back. Values outside the slider are not clamped here
 * (readGuess does that).
 *
 * A comma is a thousands separator ("30,000" km² = 30k), except that a single comma with no
 * dot is read as a decimal point ("1,9" births = 1.9) when the stat's max is under 1000, or
 * when reading it as thousands would fall outside the stat's range ("1,4B" people = 1.4 B).
 */
export function parseGuess(category, text) {
  const raw = String(text ?? '').trim();
  const thousands = readNumber(category, raw.replace(/,/g, ''));
  const decimal = /^[^,.]*,[^,.]*$/.test(raw) ? readNumber(category, raw.replace(',', '.')) : null;
  if (decimal == null) return thousands;
  const { min, max } = category.slider;
  const outside = thousands == null || thousands < min || thousands > max;
  return max < 1000 || outside ? decimal : thousands;
}

/**
 * A typed guess, ready to save: { value, clamped } with value moved inside the slider's range
 * (clamped tells the UI to say so), or null if the text isn't a number.
 */
export function readGuess(category, text) {
  const value = parseGuess(category, text);
  if (value == null) return null;
  const { min, max } = category.slider;
  return { value: clamp(value, min, max), clamped: value < min || value > max };
}

function readNumber(category, text) {
  const match = text.match(/^\$?\s*(\d*\.?\d+)\s*(.*)$/);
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

// ---------- Comparison tips (display only) ----------
// A row's tip stays hidden until the player opens it. Opened rows are saved as "key:index"
// in an optional `hints` list (older saves have none). Never scored; the share text marks a
// day where any tip was opened.

const hintId = (key, countryIndex) => `${key}:${countryIndex}`;

/** Opens one row's tip. Only while that round is still being played. */
export function openHint(state, key, countryIndex) {
  if (state.status !== 'playing' || isLocked(state, key) || isHintOpen(state, key, countryIndex)) return state;
  return { ...state, hints: [...(state.hints ?? []), hintId(key, countryIndex)] };
}

export function isHintOpen(state, key, countryIndex) {
  return (state.hints ?? []).includes(hintId(key, countryIndex));
}

/** True when any tip was opened in this game. */
export function usedHints(state) {
  return (state.hints ?? []).length > 0;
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
      state.guesses[key].every(validPosition)) &&
    // Optional: saves from before comparison tips have no `hints`.
    (state.hints === undefined || (Array.isArray(state.hints) && state.hints.every((h) => {
      const [key, index] = String(h).split(':');
      return typeof h === 'string' && categories.some((c) => c.key === key) &&
        /^\d+$/.test(index) && Number(index) < countryCount;
    })))
  );
}

/**
 * Returns { total, max, rows: { [key]: { points, max, band, cells: [scoreGuess shape] } } }.
 * A row's band is the band of its average points per guess.
 * An unset slider (null) scores as its starting point, the middle: it never counts in a
 * checked round, which needs every slider set.
 */
export function scoreHard(countries, categories, guesses) {
  const rows = {};
  let total = 0;
  for (const cat of categories) {
    const cells = countries.map((country, i) =>
      scoreGuess(cat, toValue(cat, guesses[cat.key][i] ?? SLIDER_STEPS / 2), country[cat.key]));
    const points = cells.reduce((sum, c) => sum + c.points, 0);
    rows[cat.key] = { points, max: countries.length * MAX_CELL_POINTS, band: band(points / cells.length), cells };
    total += points;
  }
  return { total, max: categories.length * countries.length * MAX_CELL_POINTS, rows };
}

/** Checks one round, once all its sliders are set. After the last round the game is done. */
export function checkHardRound(state, key, countries, categories) {
  if (!isRoundComplete(state, key)) return state;
  return lockRound(state, key, categories, (s) => scoreHard(countries, categories, s.guesses).total);
}
