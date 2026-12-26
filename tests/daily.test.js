import { describe, it, expect } from 'vitest';
import {
  puzzleNumber, pickPuzzle, dateKey, msUntilTomorrow, parseDateKey, resolvePlayDate, LAUNCH_DATE,
} from '../src/daily.js';
import { COUNTRIES } from '../data/countries.js';
import { CATEGORIES } from '../src/categories.js';

describe('puzzleNumber', () => {
  it('is 1 on launch day and counts up by one each day', () => {
    expect(puzzleNumber(new Date(2026, 11, 1))).toBe(1);
    expect(puzzleNumber(new Date(2026, 11, 2))).toBe(2);
    expect(puzzleNumber(new Date(2027, 0, 1))).toBe(32);
  });

  it('is the same all day long', () => {
    expect(puzzleNumber(new Date(2026, 11, 5, 0, 0, 1))).toBe(puzzleNumber(new Date(2026, 11, 5, 23, 59, 59)));
  });

  it('is not shifted by daylight-saving changes', () => {
    // Every day across a full year must step by exactly one.
    let prev = puzzleNumber(new Date(2027, 0, 1));
    for (let d = 2; d <= 365; d++) {
      const n = puzzleNumber(new Date(2027, 0, d));
      expect(n).toBe(prev + 1);
      prev = n;
    }
  });
});

describe('pickPuzzle', () => {
  const day = (n) => pickPuzzle(COUNTRIES, CATEGORIES, n);

  it('gives 3 categories from different groups and 4 + 4 + 4 different countries, every day for two years', () => {
    for (let n = -5; n < 730; n++) {
      const { categories, easy, hard, buckets } = day(n);
      expect(categories).toHaveLength(3);
      expect(new Set(categories.map((c) => c.group)).size).toBe(3);
      expect(easy).toHaveLength(4);
      expect(hard).toHaveLength(4);
      expect(buckets).toHaveLength(4);
      expect(new Set([...easy, ...hard, ...buckets]).size).toBe(12); // no country in two modes
    }
  });

  it('kept Easy\'s and Hard\'s countries when Classic\'s set was added', () => {
    // Puzzle #20 before the change: the first 8 drawn were Easy's 4, then Hard's 4.
    const { easy, hard } = day(20);
    const eight = pickPuzzle(COUNTRIES, CATEGORIES, 20, { countryCount: 8 }).easy;
    expect([...easy, ...hard]).toEqual(eight);
  });

  it('only picks countries that have data for all of the day\'s categories', () => {
    for (let n = 1; n < 730; n++) {
      const { categories, easy, hard, buckets } = day(n);
      for (const country of [...easy, ...hard, ...buckets]) {
        for (const { key } of categories) expect(typeof country[key], `#${n} ${country.name}.${key}`).toBe('number');
      }
    }
  });

  it('is the same for everyone on the same day', () => {
    expect(day(42)).toEqual(day(42));
  });

  it('changes from day to day, and uses every category', () => {
    const summary = (n) => [...day(n).categories.map((c) => c.key), ...day(n).easy.map((c) => c.name)].join();
    expect(new Set(Array.from({ length: 100 }, (_, i) => summary(i + 1))).size).toBe(100);
    const used = new Set(Array.from({ length: 365 }, (_, i) => day(i + 1).categories.map((c) => c.key)).flat());
    expect(used.size).toBe(CATEGORIES.length);
  });

  it('does not modify the pool or the category list', () => {
    const before = [...COUNTRIES];
    const cats = [...CATEGORIES];
    day(7);
    expect(COUNTRIES).toEqual(before);
    expect(CATEGORIES).toEqual(cats);
  });

  it('still fills 3 categories when there are fewer groups', () => {
    const oneGroup = CATEGORIES.map((c) => ({ ...c, group: 'same' }));
    expect(pickPuzzle(COUNTRIES, oneGroup, 1).categories).toHaveLength(3);
  });
});

describe('country data', () => {
  it('has a big enough pool, with names and the core numbers for every country', () => {
    expect(COUNTRIES.length).toBeGreaterThan(100);
    for (const c of COUNTRIES) {
      expect(c.name).toBeTruthy();
      expect(typeof c.population, c.name).toBe('number');
      expect(typeof c.landArea, c.name).toBe('number');
    }
  });

  it('has data for every category in the game, for most countries', () => {
    for (const { key } of CATEGORIES) {
      const covered = COUNTRIES.filter((c) => typeof c[key] === 'number').length;
      expect(covered / COUNTRIES.length, key).toBeGreaterThan(0.85);
    }
  });
});

describe('parseDateKey', () => {
  it('parses real dates in local time', () => {
    expect(parseDateKey('2026-12-25')).toEqual(new Date(2026, 11, 25));
  });
  it('rejects nonsense and impossible dates', () => {
    for (const bad of [null, '', 'tomorrow', '2026-1-5', '2026-02-31', '2026-13-01', '2026-12-25T00:00']) {
      expect(parseDateKey(bad), String(bad)).toBeNull();
    }
  });
});

describe('resolvePlayDate', () => {
  const now = new Date(2026, 11, 10, 15, 30); // 10 Dec, mid-afternoon

  it('allows today and past dates since launch', () => {
    expect(resolvePlayDate(new Date(2026, 11, 10), now)).toEqual(new Date(2026, 11, 10));
    expect(resolvePlayDate(new Date(2026, 11, 3), now)).toEqual(new Date(2026, 11, 3));
    expect(resolvePlayDate(LAUNCH_DATE, now)).toEqual(LAUNCH_DATE);
  });

  it('turns any future date into today', () => {
    expect(resolvePlayDate(new Date(2026, 11, 11), now)).toEqual(new Date(2026, 11, 10));
    expect(resolvePlayDate(new Date(2030, 0, 1), now)).toEqual(new Date(2026, 11, 10));
  });

  it('turns dates before launch into launch day', () => {
    expect(resolvePlayDate(new Date(2020, 0, 1), now)).toEqual(LAUNCH_DATE);
  });

  it('uses today when nothing (or an invalid date) was requested', () => {
    expect(resolvePlayDate(null, now)).toEqual(new Date(2026, 11, 10));
    expect(resolvePlayDate(parseDateKey('2026-02-31'), now)).toEqual(new Date(2026, 11, 10));
  });
});

describe('dateKey / msUntilTomorrow', () => {
  it('formats local dates', () => {
    expect(dateKey(new Date(2026, 0, 9))).toBe('2026-01-09');
  });
  it('counts down to midnight', () => {
    expect(msUntilTomorrow(new Date(2026, 11, 6, 23, 0, 0))).toBe(3_600_000);
  });
});
