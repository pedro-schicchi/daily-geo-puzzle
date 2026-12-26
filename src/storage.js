// Saves progress, stats and settings in the browser (localStorage).
// Kept behind this small API so it can be swapped for native storage in a mobile app.
//
// Each game mode has its own progress and stats, under its id: "dailygeo:easy:stats",
// "dailygeo:hard:progress:2026-12-26". Settings are shared: "dailygeo:setting:mode".

const PREFIX = 'dailygeo:';
const modeKey = (mode, key) => `${mode}:${key}`;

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

// ---------- Migration ----------
// The ranking mode was called Classic until December 2026 and saved its games under keys with no
// mode in them ("dailygeo:stats", "dailygeo:progress:2026-12-20"); the remembered mode was
// "classic". It is Easy now, and Classic is a different game (id "buckets"), so those saves move
// to Easy's own keys. Moving them, rather than leaving the ranking mode on the old unprefixed
// keys, means no key or setting is ever read as two different modes.
//
// Safe to run on every page load, and to stop half way: each old key is copied first and removed
// only once its copy is written; an Easy key that already exists is never overwritten (the newer
// data wins). A setting of "classic" can only come from before the rename: no code writes it now.

const LEGACY = /^dailygeo:(stats|progress:\d{4}-\d{2}-\d{2})$/;

/** Every key in a Storage, read before anything is changed. */
const keysOf = (store) => Array.from({ length: store.length }, (_, i) => store.key(i));

/** Moves saves from before the rename. Returns the number of keys moved. */
export function migrateStorage(store = globalThis.localStorage) {
  let moved = 0;
  try {
    for (const full of keysOf(store)) {
      const match = full.match(LEGACY);
      if (!match) continue;
      const target = `${PREFIX}${modeKey('easy', match[1])}`;
      if (store.getItem(target) === null) store.setItem(target, store.getItem(full));
      if (store.getItem(target) !== null) store.removeItem(full);
      moved += 1;
    }
    if (store.getItem(`${PREFIX}setting:mode`) === '"classic"') store.setItem(`${PREFIX}setting:mode`, '"easy"');
  } catch {
    // Storage blocked or full: the game still runs, with the old saves left where they were.
  }
  return moved;
}

// ---------- Progress, stats and settings ----------

export function loadProgress(dateKey, mode) {
  return read(modeKey(mode, `progress:${dateKey}`), null);
}

export function saveProgress(dateKey, state, mode) {
  write(modeKey(mode, `progress:${dateKey}`), state);
}

const EMPTY_STATS = { played: 0, totalPoints: 0, best: 0, streak: 0, maxStreak: 0, lastPlayed: null };

export function loadStats(mode) {
  const saved = read(modeKey(mode, 'stats'), {});
  return { ...EMPTY_STATS, ...(saved && typeof saved === 'object' ? saved : {}) };
}

/** Call once when a day's board is submitted. puzzleNumber lets us detect consecutive days. */
export function recordResult(puzzleNumber, score, mode) {
  const stats = loadStats(mode);
  if (stats.lastPlayed === puzzleNumber) return stats; // already counted

  stats.played += 1;
  stats.totalPoints += score;
  stats.best = Math.max(stats.best, score);
  stats.streak = stats.lastPlayed === puzzleNumber - 1 ? stats.streak + 1 : 1;
  stats.maxStreak = Math.max(stats.maxStreak, stats.streak);
  stats.lastPlayed = puzzleNumber;
  write(modeKey(mode, 'stats'), stats);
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
  keysOf(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}
