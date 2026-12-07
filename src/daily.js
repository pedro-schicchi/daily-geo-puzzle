// Decides WHICH countries are "today's". Everyone gets the same set on the same local date.

// Puzzle #1 is on this date. Change it to your launch day.
const LAUNCH = { year: 2026, month: 12, day: 1 };
const MS_PER_DAY = 86_400_000;

/** Today's date, or an override from the URL (?date=2026-12-25) for testing. */
export function getPlayDate() {
  const override = new URLSearchParams(location.search).get('date');
  if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) {
    const [y, m, d] = override.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date();
}

/** "YYYY-MM-DD" in the player's local time zone. Used as the save key. */
export function dateKey(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 1-based puzzle number. Uses UTC day counts so daylight-saving changes don't shift it. */
export function puzzleNumber(date) {
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const launch = Date.UTC(LAUNCH.year, LAUNCH.month - 1, LAUNCH.day);
  return Math.floor((today - launch) / MS_PER_DAY) + 1;
}

/** Small seeded random generator (mulberry32): same seed, same sequence, on every device. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Picks `count` different items for a puzzle number. Deterministic. */
export function pickDaily(pool, number, count = 4) {
  const random = seededRandom(number * 2654435761); // spread nearby days apart
  const items = [...pool];
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (items.length - i));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items.slice(0, count);
}

/** Milliseconds until local midnight, for the "next puzzle in" countdown. */
export function msUntilTomorrow(now = new Date()) {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return tomorrow - now;
}
