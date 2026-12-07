// Saves progress and stats in the browser (localStorage).
// Kept behind this small API so it can be swapped for native storage in a mobile app.

const PREFIX = 'dailygeo:';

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

export function loadProgress(dateKey) {
  return read(`progress:${dateKey}`, null);
}

export function saveProgress(dateKey, state) {
  write(`progress:${dateKey}`, state);
}

const EMPTY_STATS = { played: 0, totalPoints: 0, best: 0, streak: 0, maxStreak: 0, lastPlayed: null };

export function loadStats() {
  return { ...EMPTY_STATS, ...read('stats', {}) };
}

/** Call once when a day's board is submitted. puzzleNumber lets us detect consecutive days. */
export function recordResult(puzzleNumber, score) {
  const stats = loadStats();
  if (stats.lastPlayed === puzzleNumber) return stats; // already counted

  stats.played += 1;
  stats.totalPoints += score;
  stats.best = Math.max(stats.best, score);
  stats.streak = stats.lastPlayed === puzzleNumber - 1 ? stats.streak + 1 : 1;
  stats.maxStreak = Math.max(stats.maxStreak, stats.streak);
  stats.lastPlayed = puzzleNumber;
  write('stats', stats);
  return stats;
}

/** Dev helper: open the page with ?reset to wipe all saved data. */
export function clearAll() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}
