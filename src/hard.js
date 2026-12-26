// Hard mode rules: guess the actual value of every category with a slider.
// Pure logic (no DOM, no storage), like game.js.
//
// Guesses are stored as slider positions 0..SLIDER_STEPS, not as values. Every category scores a
// guess the same way: by how far it is from the real value on the slider, as a share of the
// slider's width. So a miss that looks small scores well in every category, and the reveal's
// zones are the same width everywhere. A category can be made easier or harder
// (category.scoring, explained at the top of categories.js), and says the miss in its own words
// ("Within 60%", "Within 8 points"). Every guess comes out in the same shape (scoreGuess), and
// that shape is all the UI and share code read. Each category is a round, checked one at a time
// (rounds.js).

import { isLocked, isValidLocked, lockRound } from './rounds.js';

export const SLIDER_STEPS = 1000;
export const MAX_CELL_POINTS = 10;

/**
 * Points by distance on the slider, in % of its width (2 = 2% of the track either side of the
 * real value): [largest distance, points], best first. Further off than the last row scores 0.
 * One table for every category; scoring.profile widens or narrows it, scoring.tiers replaces it.
 * Tuned so a decent player averages about 70–80 of the day's 120: `npm run simulate`.
 */
export const SLIDER_TIERS = [[0.75, 10], [1.75, 9], [3, 8], [4.5, 7], [6, 6], [8, 5], [10, 4], [12.5, 3], [16, 2], [22, 1]];

/** scoring.profile: how much wider (or narrower) than standard a category's tiers are. */
export const PROFILES = { strict: 0.8, standard: 1, lenient: 1.25 };

/**
 * How a category puts a miss into words (scoring.measure). Scoring never depends on it.
 *   relative: how many times too high or too low: "Within 60%", "2.1× too high" (the default)
 *   points:   percentage points, for 0–100% shares and per-100 rates: "Within 8 points"
 *   years:    years, for life expectancy: "Within 2 years"
 */
export const MEASURES = ['relative', 'points', 'years'];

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
// Typed guesses are stored as slider positions (3 decimals), which moves them by up to 0.0005
// of a step. This tolerance (in % of the slider) stops that tipping a guess into a lower tier.
const EPSILON = 1e-4;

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

/** One of MEASURES: how a category puts a miss into words. */
export function measureOf(category) {
  return category.scoring?.measure ?? 'relative';
}

/** True when a category's values compare by "how many times" (2× Germany), not by difference. */
export function comparesByRatio(category) {
  return measureOf(category) === 'relative';
}

/** The category's own tiers, or the default table at the width of its profile. */
export function tiersOf(category) {
  return category.scoring?.tiers ?? profileTiers(category.scoring?.profile);
}

/** The default table with every distance scaled by a profile. */
export function profileTiers(profile = 'standard') {
  const width = PROFILES[profile];
  if (width === 1) return SLIDER_TIERS;
  return SLIDER_TIERS.map(([limit, points]) => [Math.round(limit * width * 100) / 100, points]);
}

/** What is wrong with a tiers table (empty when nothing is): see categories.js. */
export function tierProblems(tiers) {
  if (!Array.isArray(tiers) || tiers.length === 0) return ['tiers must be a non-empty list'];
  const wellFormed = (t) => Array.isArray(t) && t.length === 2 && Number.isFinite(t[0]) && Number.isInteger(t[1]);
  if (!tiers.every(wellFormed)) return ['every tier must be [maxDistance, whole points]'];
  const problems = [];
  if (tiers[0][1] !== MAX_CELL_POINTS) problems.push(`the first tier must score ${MAX_CELL_POINTS}`);
  tiers.forEach(([distance, points], i) => {
    if (distance < 0) problems.push(`tier ${i + 1}: distance can't be negative`);
    if (distance > 100) problems.push(`tier ${i + 1}: distance is a % of the slider, at most 100`);
    if (points < 0) problems.push(`tier ${i + 1}: points can't be negative`);
    if (i === 0) return;
    if (distance <= tiers[i - 1][0]) problems.push(`tier ${i + 1}: distances must increase down the table`);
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
  const unknown = Object.keys(scoring).filter((k) => !['measure', 'tiers', 'profile', 'rationale'].includes(k));
  if (unknown.length) problems.push(`unknown scoring keys: ${unknown.join(', ')}`);
  if ('measure' in scoring && !MEASURES.includes(scoring.measure)) problems.push(`unknown measure "${scoring.measure}"`);
  if ('profile' in scoring && !Object.hasOwn(PROFILES, scoring.profile)) problems.push(`unknown profile "${scoring.profile}"`);
  if ('rationale' in scoring && typeof scoring.rationale !== 'string') problems.push('rationale must be text');
  if ('tiers' in scoring) problems.push(...tierProblems(scoring.tiers));
  return problems;
}

// ---------- Scoring one guess ----------

/** The real value as the slider can show it: Costa Rica's 0% army sits at a log slider's start. */
function reachable(category, answer) {
  return clamp(answer, category.slider.min, category.slider.max);
}

/** How far a guess is from the answer on the slider, in % of its width (0 = on it, 100 = end to end). */
export function guessError(category, guess, answer) {
  return (Math.abs(toPosition(category, guess) - toPosition(category, answer)) / SLIDER_STEPS) * 100;
}

/** Index of the tier a distance falls in, or -1 when it's further off than the last one. */
function tierIndex(tiers, error) {
  return tiers.findIndex(([limit]) => error <= limit + EPSILON);
}

/** Points (0–10) for a distance, from a tiers table. */
export function pointsForError(tiers, error) {
  const i = tierIndex(tiers, error);
  return i === -1 ? 0 : tiers[i][1];
}

/**
 * Where a band's points are earned on a category's slider: { from, to } as slider positions
 * around the real value, the same width for every country, cut off at the slider's ends.
 * null if no tier scores that much.
 */
function zone(category, answer, minPoints) {
  const limit = tiersOf(category).findLast(([, points]) => points >= minPoints)?.[0];
  if (limit === undefined) return null;
  const at = toPosition(category, answer);
  const reach = (limit / 100) * SLIDER_STEPS;
  return { from: Math.max(0, at - reach), to: Math.min(SLIDER_STEPS, at + reach) };
}

/** The reveal's shaded zones: { great, close }, where a guess would have scored 8+ and 4+. */
export function scoringZones(category, answer) {
  return Object.fromEntries(BANDS.filter(({ minPoints }) => minPoints > 0)
    .map(({ band: name, minPoints }) => [name, zone(category, answer, minPoints)]));
}

/** A tier's distance in words: "5%" of the slider. */
export function limitText(limit) {
  return `${limit}%`;
}

// Ratios up to this read as a percent ("Within 60%"), further ones as "2.1× too high".
const MAX_PERCENT_RATIO = 2;

/** "1.5", "12": one decimal under 10, whole numbers from 10 up. */
const amount = (x) => (x < 10 ? String(Number(x.toFixed(1))) : Math.round(x).toLocaleString('en-US'));

/**
 * Closeness in words: all the game's wording for a guess. The points say how good it was;
 * the words say by how much it missed, in the category's own terms. "!" only on green results:
 *   10 points  "Spot on!"
 *   relative   up to 2× off: "Within 15%!" (green), "Within 45%" (the rest). Further:
 *              "2.1× too high", "3× too low", or "Way off" if there's no ratio (a guess of 0).
 *   others     great "Within 6 points!", close "Within 4 years", miss "Off by 20 points"
 * guess and real are values; real as the slider shows it.
 */
export function closenessLabel(measure, points, guess, real) {
  if (points === MAX_CELL_POINTS) return 'Spot on!';
  const where = band(points);
  const mark = where === 'great' ? '!' : '';
  if (measure === 'relative') {
    if (guess <= 0 || real <= 0) return guess === real ? 'Spot on!' : 'Way off';
    const ratio = Math.max(guess / real, real / guess);
    if (ratio <= MAX_PERCENT_RATIO) return `Within ${Math.max(1, Math.round((ratio - 1) * 100))}%${mark}`;
    return `${amount(ratio)}× too ${guess > real ? 'high' : 'low'}`;
  }
  const off = Math.abs(guess - real);
  const n = off < 10 ? Math.max(0.1, Number(off.toFixed(1))) : Math.round(off);
  const word = measure === 'years' ? 'year' : 'point';
  return `${where === 'miss' ? 'Off by' : 'Within'} ${n.toLocaleString('en-US')} ${n === 1 ? word : `${word}s`}${mark}`;
}

/**
 * Scores one guess. Every guess, in every category, comes out in this shape:
 *   { points: 0–10, band: 'great' | 'close' | 'miss', label, error, measure, answerPosition }
 * band comes only from points (BANDS); label from closenessLabel; error is the distance on the
 * slider in % of its width; answerPosition is where the real value sits on the slider.
 */
export function scoreGuess(category, guess, answer) {
  const measure = measureOf(category);
  const error = guessError(category, guess, answer);
  const points = pointsForError(tiersOf(category), error);
  return {
    points,
    band: band(points),
    label: closenessLabel(measure, points, guess, reachable(category, answer)),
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

/** A finished save's score under today's tiers: they may have changed since it was played. */
export function rescoreHard(state, countries, categories) {
  if (state.status !== 'done') return state;
  return { ...state, score: scoreHard(countries, categories, state.guesses).total };
}

/** Checks one round, once all its sliders are set. After the last round the game is done. */
export function checkHardRound(state, key, countries, categories) {
  if (!isRoundComplete(state, key)) return state;
  return lockRound(state, key, categories, (s) => scoreHard(countries, categories, s.guesses).total);
}
