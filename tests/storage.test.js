// Saved games and stats, and moving saves from before Classic was renamed Easy.
import { describe, it, expect, beforeEach } from 'vitest';

/** A minimal Storage: getItem / setItem / removeItem / key / length, like the browser's. */
function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    get length() { return data.size; },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    dump: () => Object.fromEntries(data),
  };
}

const { migrateStorage, loadProgress, saveProgress, loadStats, recordResult, loadSetting } = await import('../src/storage.js');

const oldStats = JSON.stringify({ played: 9, totalPoints: 250, best: 36, streak: 4, maxStreak: 6, lastPlayed: 24 });
const halfDone = JSON.stringify({ picks: { gdp: [2, 1, 3, 4], landArea: [1, 2, 3, 4], forestCover: [1, 2, 3, 4] }, status: 'playing', score: null, locked: ['gdp'] });
const hardStats = JSON.stringify({ played: 3, totalPoints: 200, best: 80, streak: 1, maxStreak: 2, lastPlayed: 20 });

describe('migrating saves from before the rename', () => {
  let store;
  beforeEach(() => {
    store = fakeStorage({
      'dailygeo:stats': oldStats,
      'dailygeo:progress:2026-12-25': halfDone,
      'dailygeo:progress:2026-12-24': '{"status":"done"}',
      'dailygeo:setting:mode': '"classic"',
      'dailygeo:setting:seenRules': 'true',
      'dailygeo:hard:stats': hardStats,
      'dailygeo:hard:progress:2026-12-25': '{"status":"playing"}',
      'other-site': 'x',
    });
    globalThis.localStorage = store;
  });

  it('moves the ranking game to Easy and leaves Hard, settings and other sites alone', () => {
    expect(migrateStorage(store)).toBe(3);
    expect(store.dump()).toEqual({
      'dailygeo:easy:stats': oldStats,
      'dailygeo:easy:progress:2026-12-25': halfDone,
      'dailygeo:easy:progress:2026-12-24': '{"status":"done"}',
      'dailygeo:setting:mode': '"easy"',
      'dailygeo:setting:seenRules': 'true',
      'dailygeo:hard:stats': hardStats,
      'dailygeo:hard:progress:2026-12-25': '{"status":"playing"}',
      'other-site': 'x',
    });
  });

  it('shows the same scores, streak and half-finished game under Easy, and Hard unchanged', () => {
    migrateStorage(store);
    expect(loadStats('easy')).toMatchObject({ played: 9, best: 36, streak: 4, lastPlayed: 24 });
    expect(loadProgress('2026-12-25', 'easy')).toEqual(JSON.parse(halfDone));
    expect(loadStats('hard')).toEqual(JSON.parse(hardStats));
    expect(loadStats('buckets')).toMatchObject({ played: 0, streak: 0, lastPlayed: null });
    expect(loadSetting('mode', null)).toBe('easy');
  });

  it('is safe to run twice', () => {
    migrateStorage(store);
    const once = store.dump();
    expect(migrateStorage(store)).toBe(0);
    expect(store.dump()).toEqual(once);
  });

  it('never overwrites Easy data that already exists, and still clears the old key', () => {
    store.setItem('dailygeo:easy:stats', hardStats);
    migrateStorage(store);
    expect(store.getItem('dailygeo:easy:stats')).toBe(hardStats);
    expect(store.getItem('dailygeo:stats')).toBeNull();
  });

  it('keeps the old key when its copy could not be written', () => {
    const full = { ...store, setItem: () => { throw new Error('QuotaExceededError'); } };
    Object.defineProperty(full, 'length', { get: () => store.length });
    expect(() => migrateStorage(full)).not.toThrow();
    expect(store.getItem('dailygeo:stats')).toBe(oldStats);
  });

  it('copes with missing storage', () => {
    expect(migrateStorage(null)).toBe(0);
  });
});

describe('progress and stats', () => {
  beforeEach(() => { globalThis.localStorage = fakeStorage(); });

  it('keeps each mode apart', () => {
    saveProgress('2026-12-26', { status: 'playing' }, 'buckets');
    expect(loadProgress('2026-12-26', 'buckets')).toEqual({ status: 'playing' });
    expect(loadProgress('2026-12-26', 'easy')).toBeNull();
    recordResult(26, 90, 'buckets');
    expect(loadStats('buckets')).toMatchObject({ played: 1, best: 90, streak: 1 });
    expect(loadStats('hard').played).toBe(0);
  });

  it('counts a day once and grows the streak on consecutive days', () => {
    recordResult(25, 10, 'easy');
    recordResult(25, 30, 'easy');
    expect(recordResult(26, 20, 'easy')).toMatchObject({ played: 2, totalPoints: 30, streak: 2, best: 20 });
    expect(recordResult(28, 5, 'easy').streak).toBe(1);
  });

  it('reads corrupt saves as nothing', () => {
    localStorage.setItem('dailygeo:easy:stats', '{not json');
    localStorage.setItem('dailygeo:easy:progress:2026-12-26', 'null');
    expect(loadStats('easy')).toMatchObject({ played: 0 });
    expect(loadProgress('2026-12-26', 'easy')).toBeNull();
  });
});
