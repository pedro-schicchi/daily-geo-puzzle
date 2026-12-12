import { describe, it, expect } from 'vitest';
import { longDate, liveStreak } from '../src/ui.js';

describe('longDate', () => {
  it('writes the full date without commas', () => {
    expect(longDate(new Date(2026, 11, 12))).toBe('Saturday 12 December 2026');
    expect(longDate(new Date(2027, 0, 1))).toBe('Friday 1 January 2027');
  });
});

describe('liveStreak', () => {
  const stats = { streak: 5, lastPlayed: 40 };
  it('keeps a streak played today or yesterday', () => {
    expect(liveStreak(stats, 40)).toBe(5);
    expect(liveStreak(stats, 41)).toBe(5);
  });
  it('shows 0 once a day was missed, before the saved stats know it', () => {
    expect(liveStreak(stats, 42)).toBe(0);
  });
  it('shows 0 before the first game', () => {
    expect(liveStreak({ streak: 0, lastPlayed: null }, 1)).toBe(0);
  });
});
