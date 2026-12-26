// The order bonus (order.js), shared by Classic and Hard.
import { describe, it, expect } from 'vitest';
import { inOrder, withOrderBonus } from '../src/order.js';

const count = (earned) => earned.filter(Boolean).length;

describe('inOrder', () => {
  const reals = [10, 20, 30, 40];

  it('gives every country its place when the order is right', () => {
    expect(inOrder([1, 2, 3, 4], reals)).toEqual([true, true, true, true]);
    expect(inOrder([0.5, 7, 7.5, 900], reals)).toEqual([true, true, true, true]); // only the order counts
  });

  it('costs only the two swapped countries an adjacent swap', () => {
    expect(inOrder([1, 2, 4, 3], reals)).toEqual([true, true, false, false]); // top two swapped
    expect(inOrder([2, 1, 3, 4], reals)).toEqual([false, false, true, true]);
  });

  it('gives nothing for a fully reversed order', () => {
    expect(count(inOrder([4, 3, 2, 1], reals))).toBe(0);
  });

  it('counts equal guesses only when tieIsRight says so', () => {
    expect(count(inOrder([5, 5, 5, 5], reals))).toBe(0); // all in one bucket, different real buckets
    expect(count(inOrder([5, 5, 5, 5], reals, { tieIsRight: () => true }))).toBe(4); // all really share it
    // Two really share a bucket and were put together; the others are apart and right.
    const sameBucket = (i, j) => [0, 1].includes(i) && [0, 1].includes(j);
    expect(inOrder([2, 2, 5, 7], reals, { tieIsRight: sameBucket })).toEqual([true, true, true, true]);
  });

  it('compares exact values when two that share a bucket were put in different ones', () => {
    expect(inOrder([2, 3, 5, 7], reals)).toEqual([true, true, true, true]);
    expect(inOrder([3, 2, 5, 7], reals)).toEqual([false, false, true, true]);
  });

  it('accepts any order of countries whose real values are equal', () => {
    expect(inOrder([2, 1, 3, 4], [10, 10, 30, 40])).toEqual([true, true, true, true]);
    expect(inOrder([1, 1, 3, 4], [10, 10, 30, 40])).toEqual([true, true, true, true]);
  });
});

describe('withOrderBonus', () => {
  it('adds the bonus per country to the round, not to any guess', () => {
    expect(withOrderBonus(30, [true, true, false, false], 1, 40)).toEqual({
      points: 32, guessPoints: 30, bonus: { perCountry: 1, earned: [true, true, false, false], points: 2, full: 2, capped: false },
    });
  });
  it('caps the round', () => {
    const r = withOrderBonus(38, [true, true, true, true], 1, 40);
    expect(r).toMatchObject({ points: 40, bonus: { points: 2, full: 4, capped: true } });
    expect(withOrderBonus(40, [true, true, true, true], 2, 40).points).toBe(40);
  });
  it('is off at 0', () => {
    expect(withOrderBonus(25, [true, true, true, true], 0, 40)).toMatchObject({ points: 25, bonus: { full: 0, capped: false } });
  });
});
