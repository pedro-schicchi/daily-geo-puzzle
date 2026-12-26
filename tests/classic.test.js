// Classic mode (the ranges): scoring, words, the order bonus, saves. Made-up buckets and settings.
import { describe, it, expect } from 'vitest';
import {
  pointsForBucketsOff, bucketLabel, rankOf, newClassicGame, setBucket, isRoundComplete,
  isValidClassicState, scoreClassic, checkClassicRound,
} from '../src/classic.js';
import { shareClassic } from '../src/share.js';
import { spokenRange } from '../src/ui-classic.js';
import { classicPointsTable } from '../src/ui-aside.js';
import { TEST_RULES } from './rules-fixture.js';

const rules = TEST_RULES; // classic: 10 / 8 / 5 / 1, bonus 1, round 40
const cat = { key: 'v', format: String };
const decades = { edges: [10, 20, 30, 40, 50, 60, 70, 80, 90] }; // bucket = tens digit
const opts = { bucketsFor: () => decades, pool: Array.from({ length: 100 }, (_, i) => ({ v: i })) };
const countries = [{ v: 15 }, { v: 35 }, { v: 55 }, { v: 95 }]; // buckets 1, 3, 5, 9
const row = (picks, r = rules, cs = countries) => scoreClassic(cs, [cat], { v: picks }, r, opts).rows.v;

describe('points per guess', () => {
  it('follow the buckets off, in both directions, and 0 past the end of the list', () => {
    expect([0, 1, 2, 3, 4, 7].map((off) => pointsForBucketsOff(off, rules))).toEqual([10, 8, 5, 1, 0, 0]);
    expect([-1, -2, -3, -4].map((off) => pointsForBucketsOff(off, rules))).toEqual([8, 5, 1, 0]);
  });
  it('come from the settings', () => {
    const other = { ...rules, classic: { ...rules.classic, pointsByBucketsOff: [10, 5, 2, 0] } };
    expect([0, 1, 2, 3].map((off) => pointsForBucketsOff(off, other))).toEqual([10, 5, 2, 0]);
  });
  it('score the first and last buckets like any other', () => {
    const r = row([0, 3, 5, 9], rules, [{ v: 5 }, { v: 35 }, { v: 55 }, { v: 99 }]);
    expect(r.cells.map((c) => [c.guess, c.answer, c.points])).toEqual([[0, 0, 10], [3, 3, 10], [5, 5, 10], [9, 9, 10]]);
  });
});

describe('words', () => {
  it('say how far and which way; "!" only on green', () => {
    expect(bucketLabel(0, rules)).toBe('Spot on!');
    expect(bucketLabel(1, rules)).toBe('So close! One range too high');
    expect(bucketLabel(-1, rules)).toBe('So close! One range too low');
    expect(bucketLabel(2, rules)).toBe('2 ranges too high');
    expect(bucketLabel(-4, rules)).toBe('4 ranges too low');
  });
  it('drop "So close!" when one off is no longer green', () => {
    const harsh = { ...rules, classic: { ...rules.classic, pointsByBucketsOff: [10, 5] } };
    expect(bucketLabel(1, harsh)).toBe('One range too high');
  });
});

describe('a round', () => {
  it('scores guesses and colours them by their own points', () => {
    const r = row([1, 4, 3, 5]); // 0, +1, -2, -4 off
    expect(r.cells.map((c) => [c.off, c.points, c.band])).toEqual([[0, 10, 'great'], [1, 8, 'great'], [-2, 5, 'close'], [-4, 0, 'miss']]);
    expect(r.cells[0]).toMatchObject({ rank: 85, of: 100 });
  });

  it('adds +1 per country in the right order, never to a guess', () => {
    const r = row([1, 2, 6, 8]); // all in order: 10 + 8 + 8 + 8 = 34, +4
    expect(r).toMatchObject({ guessPoints: 34, points: 38, bonus: { full: 4, capped: false } });
    expect(r.cells.map((c) => c.points)).toEqual([10, 8, 8, 8]);
  });

  it('caps a perfect round at 40', () => {
    expect(row([1, 3, 5, 9])).toMatchObject({ guessPoints: 40, points: 40, max: 40, bonus: { full: 4, capped: true } });
  });

  it('gives no bonus for putting everyone in one bucket', () => {
    expect(row([4, 4, 4, 4]).bonus.full).toBe(0);
  });

  it('counts a shared bucket as ordered when the real values share it too', () => {
    const cs = [{ v: 31 }, { v: 38 }, { v: 55 }, { v: 95 }]; // two really in bucket 3
    expect(row([3, 3, 5, 9], rules, cs).bonus.earned).toEqual([true, true, true, true]);
    expect(row([4, 3, 5, 9], rules, cs).bonus.earned).toEqual([false, false, true, true]); // apart, wrong way
  });

  it('is the band of its guesses alone', () => {
    expect(row([2, 4, 6, 8]).band).toBe('great'); // 8 a guess on average
  });
});

describe('game state', () => {
  const cats = [cat, { key: 'w' }];
  it('starts empty and needs every slider set to check', () => {
    let s = newClassicGame(cats, 4);
    expect(isRoundComplete(s, 'v')).toBe(false);
    for (let i = 0; i < 4; i++) s = setBucket(s, 'v', i, i + 1);
    expect(s.picks.v).toEqual([1, 2, 3, 4]);
    expect(setBucket(s, 'v', 0, 12).picks.v[0]).toBe(9); // clamped
    const checked = checkClassicRound(s, 'v', [{ v: 15, w: 1 }, { v: 25, w: 2 }, { v: 35, w: 3 }, { v: 45, w: 4 }], cats, rules);
    expect(checked.locked).toEqual(['v']);
    expect(setBucket(checked, 'v', 0, 5)).toBe(checked);
    expect(checkClassicRound(newClassicGame(cats, 4), 'v', [], cats, rules).locked).toEqual([]);
  });
  it('accepts its own saves and rejects others', () => {
    const s = setBucket(newClassicGame(cats, 4), 'v', 0, 3);
    expect(isValidClassicState(s, cats, 4)).toBe(true);
    expect(isValidClassicState({ ...s, picks: { v: [1, 2, 3, 4], w: [1, 2, 3, 4.5] } }, cats, 4)).toBe(false);
    expect(isValidClassicState({ ...s, picks: { v: [1, 2, 3, 10], w: [null, null, null, null] } }, cats, 4)).toBe(false);
    expect(isValidClassicState({ guesses: s.picks, status: 'playing' }, cats, 4)).toBe(false); // a Hard save
    expect(isValidClassicState(null, cats, 4)).toBe(false);
    expect(isValidClassicState('junk', cats, 4)).toBe(false);
  });
});

describe('rank', () => {
  it('counts 1 for the highest country', () => {
    expect(rankOf(cat, 99, opts.pool)).toEqual({ rank: 1, of: 100 });
    expect(rankOf(cat, 0, opts.pool)).toEqual({ rank: 100, of: 100 });
  });
});

describe('around the game', () => {
  it('shares one square per guess, the bonus colouring nothing', () => {
    const result = scoreClassic(countries, [cat], { v: [1, 4, 3, 5] }, rules, opts);
    expect(shareClassic(22, result, [cat], 'u')).toBe(`Daily Geo #22 (Classic): ${result.total}/40\n🟩🟩🟨🟥\nu`);
  });
  it('says ranges aloud the way a person would', () => {
    expect(spokenRange('$12–$34 B')).toBe('12 to 34 billion dollars');
    expect(spokenRange('5–6 M')).toBe('5 to 6 million');
    expect(spokenRange('Below 5 M')).toBe('Below 5 million');
    expect(spokenRange('50k–80k km²')).toBe('50 to 80 thousand square kilometres');
    expect(spokenRange('2–4%')).toBe('2 to 4 percent');
    expect(spokenRange('5–7.7 per 100k')).toBe('5 to 7.7 per 100,000 people');
    expect(spokenRange('$50,000 or more')).toBe('50,000 dollars or more');
  });
  it('lists the points on the desktop aside, from the settings', () => {
    expect(classicPointsTable(4, rules)).toEqual({
      head: 'Ranges off', cells: [['0', 10], ['1', 8], ['2', 5], ['3', 1]], note: 'Further off: 0. Right order: +1 a country. Up to 40 a round.',
    });
  });
});
