import { describe, it, expect } from 'vitest';
import { newGame, setPick, isComplete, filledCount, trueRanks, scoreBoard, submit, pointsFor, isValidState } from '../src/game.js';

const categories = [{ key: 'pop' }, { key: 'area' }];
const countries = [
  { name: 'A', pop: 100, area: 1 },
  { name: 'B', pop: 50, area: 4 },
  { name: 'C', pop: 10, area: 3 },
  { name: 'D', pop: 1, area: 2 },
];

function fill(picks) {
  let s = newGame(categories, 4);
  for (const [key, row] of Object.entries(picks)) row.forEach((r, i) => (s = setPick(s, key, i, r)));
  return s;
}

describe('setPick', () => {
  it('swaps when a rank is already used in the row', () => {
    let s = newGame(categories, 4);
    s = setPick(s, 'pop', 0, 1);
    s = setPick(s, 'pop', 1, 2);
    s = setPick(s, 'pop', 1, 1); // B takes 1, A gets B's old 2
    expect(s.picks.pop).toEqual([2, 1, null, null]);
  });

  it('moving a rank to an empty cell leaves the old cell empty', () => {
    let s = setPick(newGame(categories, 4), 'pop', 0, 3);
    s = setPick(s, 'pop', 2, 3);
    expect(s.picks.pop).toEqual([null, null, 3, null]);
  });

  it('does not touch other rows or mutate the previous state', () => {
    const start = newGame(categories, 4);
    const next = setPick(start, 'pop', 0, 1);
    expect(start.picks.pop).toEqual([null, null, null, null]);
    expect(next.picks.area).toBe(start.picks.area);
  });

  it('tracks completeness', () => {
    const s = fill({ pop: [1, 2, 3, 4], area: [1, 2, 3] });
    expect(filledCount(s)).toBe(7);
    expect(isComplete(s)).toBe(false);
    expect(isComplete(setPick(s, 'area', 3, 4))).toBe(true);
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
    expect([0, 1, 2, 3].map(pointsFor)).toEqual([3, 1, 0, 0]);
  });

  it('gives a perfect board full marks', () => {
    const s = fill({ pop: [1, 2, 3, 4], area: [4, 1, 2, 3] });
    expect(scoreBoard(countries, categories, s.picks)).toMatchObject({ total: 24, max: 24 });
  });

  it('scores partial orders', () => {
    // pop truth 1,2,3,4; guess swaps the middle two: 3 + 1 + 1 + 3 = 8.
    // area truth 4,1,2,3; guess 1,2,3,4 is 3,1,1,1 off: 0 + 1 + 1 + 1 = 3.
    const s = fill({ pop: [1, 3, 2, 4], area: [1, 2, 3, 4] });
    const r = scoreBoard(countries, categories, s.picks);
    expect(r.rows.pop.points).toBe(8);
    expect(r.rows.area.points).toBe(3);
    expect(r.total).toBe(11);
  });
});

describe('isValidState', () => {
  it('accepts new and in-progress games', () => {
    expect(isValidState(newGame(categories, 4), categories, 4)).toBe(true);
    expect(isValidState(fill({ pop: [1, 2] }), categories, 4)).toBe(true);
  });

  it('rejects saves from the old clue game, missing rows, and bad ranks', () => {
    expect(isValidState({ guesses: ['Peru'], status: 'playing' }, categories, 4)).toBe(false);
    expect(isValidState(null, categories, 4)).toBe(false);
    expect(isValidState({ status: 'playing', picks: { pop: [null, null, null, null] } }, categories, 4)).toBe(false);
    const bad = newGame(categories, 4);
    bad.picks.pop = [9, null, null, null];
    expect(isValidState(bad, categories, 4)).toBe(false);
  });
});

describe('submit', () => {
  it('refuses an incomplete board', () => {
    const s = fill({ pop: [1, 2, 3, 4] });
    expect(submit(s, countries, categories).status).toBe('playing');
  });

  it('locks the board and stores the score', () => {
    const done = submit(fill({ pop: [1, 2, 3, 4], area: [4, 1, 2, 3] }), countries, categories);
    expect(done).toMatchObject({ status: 'done', score: 24 });
    expect(setPick(done, 'pop', 0, 4)).toBe(done);
  });
});
