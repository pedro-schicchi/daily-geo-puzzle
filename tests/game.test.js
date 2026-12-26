import { describe, it, expect } from 'vitest';
import { newGame, moveCountry, orderOf, isComplete, trueRanks, scoreBoard, checkRound, pointsFor, isValidState } from '../src/game.js';

const categories = [{ key: 'pop' }, { key: 'area' }];
const countries = [
  { name: 'A', pop: 100, area: 1 },
  { name: 'B', pop: 50, area: 4 },
  { name: 'C', pop: 10, area: 3 },
  { name: 'D', pop: 1, area: 2 },
];

/** A game with the given positions (picks[key][countryIndex] = position, 1 = top). */
const withPicks = (picks) => ({ ...newGame(categories, 4), picks: { ...newGame(categories, 4).picks, ...picks } });

describe('newGame / orderOf', () => {
  it('starts every list in the day\'s country order, which is already a full answer', () => {
    const s = newGame(categories, 4);
    expect(s.picks.pop).toEqual([1, 2, 3, 4]);
    expect(orderOf(s, 'pop')).toEqual([0, 1, 2, 3]);
    expect(isComplete(s)).toBe(true);
  });

  it('lists country indexes from top to bottom', () => {
    expect(orderOf(withPicks({ pop: [3, 1, 4, 2] }), 'pop')).toEqual([1, 3, 0, 2]);
  });
});

describe('moveCountry', () => {
  it('moves a country down and shifts the ones in between up', () => {
    const s = moveCountry(newGame(categories, 4), 'pop', 0, 2); // A from top to third
    expect(orderOf(s, 'pop')).toEqual([1, 2, 0, 3]);
    expect(s.picks.pop).toEqual([3, 1, 2, 4]);
  });

  it('moves a country up', () => {
    const s = moveCountry(newGame(categories, 4), 'pop', 3, 0); // D to the top
    expect(orderOf(s, 'pop')).toEqual([3, 0, 1, 2]);
  });

  it('does not touch other categories or mutate the previous state', () => {
    const start = newGame(categories, 4);
    const next = moveCountry(start, 'pop', 0, 3);
    expect(start.picks.pop).toEqual([1, 2, 3, 4]);
    expect(next.picks.area).toBe(start.picks.area);
    expect(moveCountry(start, 'pop', 1, 1)).toBe(start);
  });
});

describe('trueRanks', () => {
  it('ranks highest value first', () => {
    expect(trueRanks([5, 9, 1, 3]).map((r) => r.lo)).toEqual([2, 1, 4, 3]);
  });
  it('gives tied values a shared range', () => {
    expect(trueRanks([9, 5, 5, 1])).toEqual([{ lo: 1, hi: 1 }, { lo: 2, hi: 3 }, { lo: 2, hi: 3 }, { lo: 4, hi: 4 }]);
  });
});

describe('scoreBoard', () => {
  it('awards 3 for exact, 1 for one off, 0 otherwise', () => {
    expect([0, 1, 2, 3].map((d) => pointsFor(d))).toEqual([3, 1, 0, 0]);
  });

  it('gives a perfect board full marks', () => {
    const s = withPicks({ pop: [1, 2, 3, 4], area: [4, 1, 2, 3] });
    expect(scoreBoard(countries, categories, s.picks)).toMatchObject({ total: 24, max: 24 });
  });

  it('scores partial orders', () => {
    // pop truth 1,2,3,4; guess swaps the middle two: 3 + 1 + 1 + 3 = 8.
    // area truth 4,1,2,3; guess 1,2,3,4 is 3,1,1,1 off: 0 + 1 + 1 + 1 = 3.
    const s = withPicks({ pop: [1, 3, 2, 4], area: [1, 2, 3, 4] });
    const r = scoreBoard(countries, categories, s.picks);
    expect(r.rows.pop.points).toBe(8);
    expect(r.rows.area.points).toBe(3);
    expect(r.total).toBe(11);
  });
});

describe('isValidState', () => {
  it('accepts new and reordered games', () => {
    expect(isValidState(newGame(categories, 4), categories, 4)).toBe(true);
    expect(isValidState(moveCountry(newGame(categories, 4), 'pop', 0, 3), categories, 4)).toBe(true);
  });

  it('rejects old saves, other days\' categories, and lists that are not an order', () => {
    expect(isValidState({ guesses: ['Peru'], status: 'playing' }, categories, 4)).toBe(false);
    expect(isValidState(null, categories, 4)).toBe(false);
    expect(isValidState({ status: 'playing', picks: { pop: [1, 2, 3, 4] } }, categories, 4)).toBe(false);
    expect(isValidState(newGame([...categories, { key: 'gdp' }], 4), categories, 4)).toBe(false);
    // The previous version saved typed ranks, with gaps and repeats allowed while playing.
    expect(isValidState(withPicks({ pop: [1, null, null, null] }), categories, 4)).toBe(false);
    expect(isValidState(withPicks({ pop: [1, 1, 3, 4] }), categories, 4)).toBe(false);
  });
});

describe('checkRound', () => {
  it('locks one round at a time; the last one finishes with the total score', () => {
    let s = withPicks({ pop: [1, 2, 3, 4], area: [4, 1, 2, 3] });
    s = checkRound(s, 'pop', countries, categories);
    expect(s).toMatchObject({ status: 'playing', locked: ['pop'] });
    expect(moveCountry(s, 'pop', 0, 3)).toBe(s); // checked: can't change
    expect(moveCountry(s, 'area', 0, 3)).not.toBe(s);
    const done = checkRound(s, 'area', countries, categories);
    expect(done).toMatchObject({ status: 'done', score: 24 });
    expect(moveCountry(done, 'area', 0, 3)).toBe(done);
  });

  it('gives every round its own points and maximum', () => {
    const r = scoreBoard(countries, categories, withPicks({ pop: [1, 3, 2, 4] }).picks);
    expect(r.rows.pop).toMatchObject({ points: 8, max: 12 });
  });

  it('keeps saves with checked rounds valid, and rejects unknown ones', () => {
    const s = checkRound(newGame(categories, 4), 'pop', countries, categories);
    expect(isValidState(s, categories, 4)).toBe(true);
    expect(isValidState({ ...s, locked: ['gdp'] }, categories, 4)).toBe(false);
  });
});
