import { describe, it, expect } from 'vitest';
import { isLocked, currentRound, lockRound, isValidLocked } from '../src/rounds.js';

const categories = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
const fresh = { status: 'playing', score: null, locked: [] };
const final = () => 99;

describe('rounds', () => {
  it('starts at round 1 with nothing locked', () => {
    expect(currentRound(fresh, categories)).toBe(0);
    expect(isLocked(fresh, 'a')).toBe(false);
  });

  it('locks rounds one at a time and moves on', () => {
    const s = lockRound(fresh, 'a', categories, final);
    expect(s.locked).toEqual(['a']);
    expect(s.status).toBe('playing');
    expect(isLocked(s, 'a')).toBe(true);
    expect(currentRound(s, categories)).toBe(1);
    expect(fresh.locked).toEqual([]); // not mutated
  });

  it('ignores checking a round twice', () => {
    const s = lockRound(fresh, 'a', categories, final);
    expect(lockRound(s, 'a', categories, final)).toBe(s);
  });

  it('finishes the game, with the final score, after the last round', () => {
    let s = fresh;
    for (const { key } of categories) s = lockRound(s, key, categories, final);
    expect(s).toMatchObject({ status: 'done', score: 99, locked: ['a', 'b', 'c'] });
    expect(currentRound(s, categories)).toBe(2);
  });

  it('treats every round of a finished game as locked, even an older save without a list', () => {
    const old = { status: 'done', score: 10 };
    expect(categories.every(({ key }) => isLocked(old, key))).toBe(true);
  });

  it('validates saved lists', () => {
    expect(isValidLocked({}, categories)).toBe(true); // older save
    expect(isValidLocked({ locked: ['a', 'c'] }, categories)).toBe(true);
    expect(isValidLocked({ locked: ['a', 'a'] }, categories)).toBe(false);
    expect(isValidLocked({ locked: ['zzz'] }, categories)).toBe(false);
    expect(isValidLocked({ locked: 'a' }, categories)).toBe(false);
  });
});
