// Hard mode rules: guess the actual value of every category with a slider.
// Pure logic (no DOM, no storage), like game.js.
//
// Guesses are stored as slider positions 0..SLIDER_STEPS, not as values. Scoring uses the
// distance between your position and the true value's position, as a fraction of the slider.
// On a log slider that means being 20% off counts the same for a small country as a large one.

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
  return { guesses, status: 'playing', score: null };
}

export function setGuess(state, key, countryIndex, position) {
  if (state.status !== 'playing') return state;
  const row = [...state.guesses[key]];
  row[countryIndex] = clamp(Math.round(position), 0, SLIDER_STEPS);
  return { ...state, guesses: { ...state.guesses, [key]: row } };
}

export function filledCount(state) {
  return Object.values(state.guesses).flat().filter((g) => g != null).length;
}

export function isComplete(state) {
  return Object.values(state.guesses).every((row) => row.every((g) => g != null));
}

export function isValidHardState(state, categories, countryCount) {
  const validPosition = (p) => p === null || (Number.isInteger(p) && p >= 0 && p <= SLIDER_STEPS);
  return (
    state != null &&
    (state.status === 'playing' || state.status === 'done') &&
    state.guesses != null &&
    // Exactly these rows: a save made with a different set of categories is discarded.
    Object.keys(state.guesses).length === categories.length &&
    categories.every(({ key }) =>
      Array.isArray(state.guesses[key]) &&
      state.guesses[key].length === countryCount &&
      state.guesses[key].every(validPosition))
  );
}

/** Returns { total, max, rows: { [key]: { points, cells: [{ points, distance, answerPosition }] } } }. */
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
    rows[cat.key] = { points, cells };
    total += points;
  }
  return { total, max: categories.length * countries.length * MAX_CELL_POINTS, rows };
}

export function submitHard(state, countries, categories) {
  if (state.status !== 'playing' || !isComplete(state)) return state;
  return { ...state, status: 'done', score: scoreHard(countries, categories, state.guesses).total };
}

/** Colour band for a cell's points, shared by the board and the share grid. */
export function band(points) {
  if (points >= 8) return 'exact';
  if (points >= 4) return 'close';
  return 'miss';
}
