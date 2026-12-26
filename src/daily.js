// Decides WHAT is played today: which date, which categories, which countries.
// Everyone gets the same puzzle on the same local date.

// Puzzle #1 is on this date. Change it to your launch day.
const LAUNCH = { year: 2026, month: 12, day: 1 };
const MS_PER_DAY = 86_400_000;

/** Local midnight of puzzle #1. Nothing before this can be played. */
export const LAUNCH_DATE = new Date(LAUNCH.year, LAUNCH.month - 1, LAUNCH.day);

/** Local midnight of the given moment. */
export function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** "YYYY-MM-DD" -> local Date, or null if it isn't a real calendar date. */
export function parseDateKey(text) {
  if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const [y, m, d] = text.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  // Rejects things like 2026-02-31, which Date would silently roll into March.
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}

/**
 * The date that will actually be played. Future dates become today, dates before
 * launch become launch day, so players can only ever see today's or past puzzles.
 */
export function resolvePlayDate(requested, now = new Date()) {
  const today = startOfDay(now);
  if (!requested || requested > today) return today;
  if (requested < LAUNCH_DATE) return LAUNCH_DATE;
  return startOfDay(requested);
}

/** The date requested in the URL (?date=2026-12-25), limited to launch day..today. */
export function getPlayDate(now = new Date()) {
  return resolvePlayDate(parseDateKey(new URLSearchParams(location.search).get('date')), now);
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

/** A shuffled copy (Fisher-Yates) using the given random generator. */
function shuffled(items, random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * The day's puzzle, the same on every device:
 *   categories: `categoryCount` categories, each from a different `group` where possible.
 *   easy / hard / buckets: `countryCount` countries each, never the same country in two modes
 *   (each mode's results reveal real values). Only countries with data for all the day's categories qualify.
 *
 * Note: it's computed from the data, so refreshing data/countries.json can change past puzzles.
 */
export function pickPuzzle(countries, categories, number, { countryCount = 4, categoryCount = 3 } = {}) {
  const random = seededRandom(number * 2654435761); // the multiplier spreads nearby days apart

  const order = shuffled(categories, random);
  const chosen = [];
  for (const cat of order) {
    if (chosen.length < categoryCount && !chosen.some((c) => c.group === cat.group)) chosen.push(cat);
  }
  // Fewer groups than categories needed: fill up regardless of group.
  for (const cat of order) if (chosen.length < categoryCount && !chosen.includes(cat)) chosen.push(cat);

  const eligible = countries.filter((c) => chosen.every(({ key }) => typeof c[key] === 'number'));
  // Easy's and Hard's sets come first, as they did before Classic (buckets) was added, so
  // adding its set changed no earlier puzzle.
  const drawn = shuffled(eligible, random).slice(0, countryCount * 3);
  return {
    categories: chosen,
    easy: drawn.slice(0, countryCount),
    hard: drawn.slice(countryCount, countryCount * 2),
    buckets: drawn.slice(countryCount * 2),
  };
}

/** Milliseconds until local midnight, for the "next puzzle in" countdown. */
export function msUntilTomorrow(now = new Date()) {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return tomorrow - now;
}
