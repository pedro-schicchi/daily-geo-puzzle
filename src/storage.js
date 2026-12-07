// Saves progress, stats and settings in the browser (localStorage).
// Kept behind this small API so it can be swapped for native storage in a mobile app.
//
// Each game mode has its own progress and stats. Classic keeps the original key names
// so existing players don't lose their stats; other modes are prefixed ("hard:stats").

const PREFIX = 'dailygeo:';
const modePrefix = (mode) => (mode === 'classic' ? '' : `${mode}:`);

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}

export function loadProgress(dateKey, mode = 'classic') {
  return read(`${modePrefix(mode)}progress:${dateKey}`, null);
}

export function saveProgress(dateKey, state, mode = 'classic') {
  write(`${modePrefix(mode)}progress:${dateKey}`, state);
}

const EMPTY_STATS = { played: 0, totalPoints: 0, best: 0, streak: 0, maxStreak: 0, lastPlayed: null };

export function loadStats(mode = 'classic') {
  return { ...EMPTY_STATS, ...read(`${modePrefix(mode)}stats`, {}) };
}

/** Call once when a day's board is submitted. puzzleNumber lets us detect consecutive days. */
export function recordResult(puzzleNumber, score, mode = 'classic') {
  const stats = loadStats(mode);
  if (stats.lastPlayed === puzzleNumber) return stats; // already counted

  stats.played += 1;
  stats.totalPoints += score;
  stats.best = Math.max(stats.best, score);
  stats.streak = stats.lastPlayed === puzzleNumber - 1 ? stats.streak + 1 : 1;
  stats.maxStreak = Math.max(stats.maxStreak, stats.streak);
  stats.lastPlayed = puzzleNumber;
  write(`${modePrefix(mode)}stats`, stats);
  return stats;
}

export function loadSetting(name, fallback) {
  return read(`setting:${name}`, fallback);
}

export function saveSetting(name, value) {
  write(`setting:${name}`, value);
}

/** Dev helper: open the page with ?reset to wipe all saved data. */
export function clearAll() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}
