// Rounds: each of the day's categories is a round, checked one at a time. Shared by both modes.
// Pure logic, like game.js and hard.js.
//
// state.locked lists the category keys already checked, in the order they were checked.
// Once every round is checked the game is done and state.score holds the total.

/** True once a round has been checked (its answer is then shown and can't change). */
export function isLocked(state, key) {
  return state.status === 'done' || (state.locked ?? []).includes(key);
}

/** Index of the round to play next: the first one not yet checked (the last one when done). */
export function currentRound(state, categories) {
  const i = categories.findIndex(({ key }) => !isLocked(state, key));
  return i === -1 ? categories.length - 1 : i;
}

/**
 * Checks one round. When it was the last one, the game is done and finalScore(state)
 * becomes state.score. Never mutates.
 */
export function lockRound(state, key, categories, finalScore) {
  if (state.status !== 'playing' || isLocked(state, key)) return state;
  const locked = [...(state.locked ?? []), key];
  if (locked.length < categories.length) return { ...state, locked };
  return { ...state, locked, status: 'done', score: finalScore(state) };
}

/** Saved `locked` lists are today's keys, each at most once (missing is fine: older saves). */
export function isValidLocked(state, categories) {
  const { locked } = state;
  return locked === undefined || (
    Array.isArray(locked) &&
    new Set(locked).size === locked.length &&
    locked.every((key) => categories.some((c) => c.key === key)));
}
