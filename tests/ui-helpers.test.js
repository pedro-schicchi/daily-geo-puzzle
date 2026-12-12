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

import { sliderFill, revealPositions } from '../src/ui-hard.js';

describe('sliderFill', () => {
  it('is empty while the slider is untouched', () => {
    expect(sliderFill(null)).toBe(0);
    expect(sliderFill(undefined)).toBe(0);
  });
  it('follows the slider position, 0..1', () => {
    expect(sliderFill(0)).toBe(0);
    expect(sliderFill(373)).toBeCloseTo(0.373);
    expect(sliderFill(1000)).toBe(1);
  });
});

describe('revealPositions', () => {
  it('tints from the lower to the higher of guess and real value', () => {
    expect(revealPositions(559, 527)).toEqual({ '--guess': '0.559', '--answer': '0.527', '--gap-from': '0.527', '--gap-to': '0.559' });
    expect(revealPositions(373, 382)['--gap-from']).toBe('0.373');
  });
  it('has no gap when the guess is spot on', () => {
    const p = revealPositions(471, 471);
    expect(p['--gap-from']).toBe(p['--gap-to']);
  });
});
