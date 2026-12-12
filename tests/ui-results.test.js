import { describe, it, expect } from 'vitest';
import { trailPoint, squaresLabel } from '../src/ui-results.js';

describe('trailPoint', () => {
  const line = [[0, 0], [10, 0], [10, 10]]; // 20 long
  it('starts at the foot and ends at the summit', () => {
    expect(trailPoint(line, 0)).toMatchObject({ x: 0, y: 0 });
    expect(trailPoint(line, 1)).toMatchObject({ x: 10, y: 10 });
  });
  it('finds the point part of the way along, and the trail behind it', () => {
    expect(trailPoint(line, 0.25)).toEqual({ x: 5, y: 0, path: [[0, 0], [5, 0]] });
    expect(trailPoint(line, 0.75)).toEqual({ x: 10, y: 5, path: [[0, 0], [10, 0], [10, 5]] });
  });
  it('keeps the goat on the mountain for scores out of range', () => {
    expect(trailPoint(line, -1)).toMatchObject({ x: 0, y: 0 });
    expect(trailPoint(line, 2)).toMatchObject({ x: 10, y: 10 });
  });
});

describe('squaresLabel', () => {
  it('says the squares in words, best first', () => {
    expect(squaresLabel(['great', 'miss', 'great', 'close'])).toBe('2 green, 1 amber, 1 red');
    expect(squaresLabel(['miss', 'miss'])).toBe('2 red');
  });
});
