// Pure game rules: no DOM, no storage. Easy to test, and reusable unchanged in a mobile app.
//
// The player ranks the day's countries 1..N in every category (1 = highest value).
// Each cell scores by how far the guess is from the true rank.

/** Points for a cell by distance from the true rank: exact = 3, one off = 1, further = 0. */
export const POINTS_BY_DISTANCE = [3, 1];

export function pointsFor(distance) {
  return POINTS_BY_DISTANCE[distance] ?? 0;
}

export function maxScore(categoryCount, countryCount) {
  return categoryCount * countryCount * POINTS_BY_DISTANCE[0];
}

/** picks[categoryKey][countryIndex] = rank (1..N) or null while unset. */
export function newGame(categories, countryCount) {
  const picks = {};
  for (const c of categories) picks[c.key] = Array(countryCount).fill(null);
  return { picks, status: 'playing', score: null }; // status: playing | done
}

/**
 * True if a saved state matches the current board shape. Saves from an older version
 * of the game (or with different categories) fail this and should be discarded.
 */
export function isValidState(state, categories, countryCount) {
  const validRank = (r) => r === null || (Number.isInteger(r) && r >= 1 && r <= countryCount);
  return (
    state != null &&
    (state.status === 'playing' || state.status === 'done') &&
    state.picks != null &&
    categories.every(({ key }) =>
      Array.isArray(state.picks[key]) && state.picks[key].length === countryCount && state.picks[key].every(validRank))
  );
}

/**
 * Sets one cell. Ranks stay unique within a row: if another country already has
 * that rank, the two swap. Pass rank = null to clear a cell. Never mutates.
 */
export function setPick(state, key, countryIndex, rank) {
  if (state.status !== 'playing') return state;
  const row = [...state.picks[key]];
  const previous = row[countryIndex];
  const holder = rank == null ? -1 : row.indexOf(rank);
  if (holder !== -1 && holder !== countryIndex) row[holder] = previous;
  row[countryIndex] = rank;
  return { ...state, picks: { ...state.picks, [key]: row } };
}

export function filledCount(state) {
  return Object.values(state.picks).flat().filter((r) => r != null).length;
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

/** Scores a full board. Returns { total, max, rows: { [key]: { points, cells: [{ points, distance, rank }] } } }. */
export function scoreBoard(countries, categories, picks) {
  const rows = {};
  let total = 0;
  for (const { key } of categories) {
    const ranks = trueRanks(countries.map((c) => c[key]));
    const cells = picks[key].map((guess, i) => {
      const d = distance(guess, ranks[i]);
      return { points: pointsFor(d), distance: d, rank: ranks[i].lo };
    });
    const points = cells.reduce((sum, c) => sum + c.points, 0);
    rows[key] = { points, cells };
    total += points;
  }
  return { total, max: maxScore(categories.length, countries.length), rows };
}

/** Locks the board in and records the score. */
export function submit(state, countries, categories) {
  if (state.status !== 'playing' || !isComplete(state)) return state;
  const { total } = scoreBoard(countries, categories, state.picks);
  return { ...state, status: 'done', score: total };
}
