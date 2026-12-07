import { describe, it, expect } from 'vitest';
import { puzzleNumber, pickDaily, dateKey, msUntilTomorrow } from '../src/daily.js';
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

describe('pickDaily', () => {
  it('picks 4 different countries from the real pool, every day for two years', () => {
    for (let n = -5; n < 730; n++) {
      const picked = pickDaily(COUNTRIES, n, 4);
      expect(picked).toHaveLength(4);
      expect(new Set(picked).size).toBe(4);
      picked.forEach((c) => expect(COUNTRIES).toContain(c));
    }
  });

  it('is the same for everyone on the same day', () => {
    expect(pickDaily(COUNTRIES, 42)).toEqual(pickDaily(COUNTRIES, 42));
  });

  it('changes from day to day', () => {
    const names = (n) => pickDaily(COUNTRIES, n).map((c) => c.name).join();
    expect(names(1)).not.toBe(names(2));
    const distinct = new Set(Array.from({ length: 100 }, (_, i) => names(i + 1)));
    expect(distinct.size).toBe(100);
  });

  it('does not modify the pool', () => {
    const before = [...COUNTRIES];
    pickDaily(COUNTRIES, 7);
    expect(COUNTRIES).toEqual(before);
  });
});

describe('country data', () => {
  it('has every category value as a number', () => {
    for (const c of COUNTRIES) {
      for (const { key } of CATEGORIES) expect(typeof c[key], `${c.name}.${key}`).toBe('number');
    }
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
