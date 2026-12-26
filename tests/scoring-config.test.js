// src/scoring-config.js and src/scoring.js: the live file is valid, versions follow the puzzle
// date, and every mistake is caught. Uses small made-up settings, never the live points.
import { describe, it, expect } from 'vitest';
import { SCORING } from '../src/scoring-config.js';
import { rulesFor, configProblems, band, roundMaxOf } from '../src/scoring.js';
import { scoreHard, toPosition } from '../src/hard.js';
import { scoreBoard } from '../src/game.js';
import { TEST_RULES } from './rules-fixture.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const v1 = clone(TEST_RULES);
const v2 = { ...clone(TEST_RULES), version: 2, from: '2027-01-10', easy: { pointsByPlacesOff: [5, 2] }, hard: { ...clone(TEST_RULES.hard), tiers: [[5, 10], [20, 3]] } };
const config = [v1, v2];

/** The problems with one setting changed in a copy of the made-up version 2. */
function problemsWith(change) {
  const next = clone(v2);
  change(next);
  return configProblems([v1, next]);
}

describe('the live file', () => {
  it('is valid', () => {
    expect(configProblems(SCORING)).toEqual([]);
  });
});

describe('rulesFor', () => {
  it('uses the version that had started by the puzzle date', () => {
    expect(rulesFor('2027-01-09', config).version).toBe(1); // the day before
    expect(rulesFor('2027-01-10', config).version).toBe(2); // the day of
    expect(rulesFor('2027-01-11', config).version).toBe(2); // the day after
    expect(rulesFor('2026-12-01', config).version).toBe(1);
  });
  it('reads a Date as its local day', () => {
    expect(rulesFor(new Date(2027, 0, 10, 0, 30), config).version).toBe(2);
    expect(rulesFor(new Date(2027, 0, 9, 23, 59), config).version).toBe(1);
  });
});

describe('past scores', () => {
  it('stay the same when a later version is added', () => {
    const cat = { key: 'pop', slider: { min: 1, max: 1000, scale: 'log' } };
    const countries = [{ pop: 10 }, { pop: 50 }, { pop: 200 }, { pop: 900 }];
    const guesses = { pop: [12, 80, 150, 999].map((v) => toPosition(cat, v)) };
    const picks = { pop: [3, 4, 1, 2] }; // real ranks 4, 3, 2, 1: each one place off
    const day = '2027-01-05';
    const before = [scoreHard(countries, [cat], guesses, rulesFor(day, [v1])), scoreBoard(countries, [cat], picks, rulesFor(day, [v1]))];
    const after = [scoreHard(countries, [cat], guesses, rulesFor(day, config)), scoreBoard(countries, [cat], picks, rulesFor(day, config))];
    expect(after).toEqual(before);
    // ...while the new version's puzzles do score differently.
    expect(scoreBoard(countries, [cat], picks, rulesFor('2027-01-10', config)).total).not.toBe(before[1].total);
  });
});

describe('bands and maximums', () => {
  it('follow the version', () => {
    const wide = { ...clone(v1), bands: { green: 6, orange: 2 } };
    expect([7, 5, 1].map((p) => band(p, wide))).toEqual(['great', 'close', 'miss']);
    expect(roundMaxOf('easy', 4, v2)).toBe(20);
    expect(roundMaxOf('hard', 4, v1)).toBe(40);
    expect(roundMaxOf('hard', 2, v1)).toBe(20); // fewer countries than a full round
  });
});

describe('validation', () => {
  it('names the version, mode and setting of each mistake', () => {
    expect(problemsWith((v) => { v.easy.pointsByPlacesOff = [3, 1, 2]; })).toEqual(['version 2, easy.pointsByPlacesOff: 2 comes after 1']);
    expect(problemsWith((v) => { v.easy.pointsByPlacesOff = [3, -1]; })).toEqual(['version 2, easy.pointsByPlacesOff: -1 is not a whole number of points, 0 or more']);
    expect(problemsWith((v) => { v.easy.pointsByPlacesOff = [2.5]; })[0]).toMatch(/not a whole number/);
    expect(problemsWith((v) => { v.easy.pointsByPlacesOff = []; })[0]).toMatch(/easy.pointsByPlacesOff: must be a list/);
  });

  it('catches Hard tables that go the wrong way', () => {
    expect(problemsWith((v) => { v.hard.tiers = [[5, 10], [3, 8]]; })[0]).toMatch(/version 2, hard.tiers row 2: distances must increase/);
    expect(problemsWith((v) => { v.hard.tiers = [[5, 10], [8, 10]]; })[0]).toMatch(/hard.tiers row 2: points must decrease/);
    expect(problemsWith((v) => { v.hard.tiers = [[5, 10], [8, -1]]; })[0]).toMatch(/points can't be negative/);
    expect(problemsWith((v) => { v.hard.tiers = [[5, 10], [120, 1]]; })[0]).toMatch(/at most 100/);
  });

  it('catches a round maximum below a round of best guesses', () => {
    expect(problemsWith((v) => { v.hard.roundMax = 36; })).toEqual(['version 2, hard.roundMax: 36 is less than a round of best guesses (4 × 10)']);
  });

  it('catches unknown profiles and bad category overrides', () => {
    expect(problemsWith((v) => { v.hard.profiles.standard = 1.1; })[0]).toMatch(/hard.profiles: standard must be 1/);
    expect(problemsWith((v) => { v.hard.profiles.wide = 0; })[0]).toMatch(/hard.profiles.wide: must be a number above 0/);
    expect(problemsWith((v) => { v.hard.categories = { gdp: { profile: 'gentle' } }; })[0]).toMatch(/hard.categories.gdp: unknown profile "gentle"/);
    expect(problemsWith((v) => { v.hard.categories = { gdp: { tiers: [[3, 10], [2, 5]] } }; })[0]).toMatch(/hard.categories.gdp.tiers row 2/);
  });

  it('catches bands out of order', () => {
    expect(problemsWith((v) => { v.bands = { green: 4, orange: 8 }; })[0]).toMatch(/version 2, bands: green \(4\) must be above orange \(8\)/);
    expect(problemsWith((v) => { v.bands = { green: 8, orange: 0 }; })[0]).toMatch(/orange above 0/);
  });

  it('catches dates and versions out of order', () => {
    expect(problemsWith((v) => { v.from = '2027-02-30'; })).toEqual(['version 2: from must be a real date, "YYYY-MM-DD"']);
    expect(problemsWith((v) => { v.from = null; })[0]).toMatch(/from must be a real date/);
    expect(problemsWith((v) => { v.version = 1; })[0]).toMatch(/versions must go up/);
    const v3 = { ...clone(v2), version: 3, from: '2027-01-01' };
    expect(configProblems([v1, v2, v3])).toEqual(['version 3: from (2027-01-01) must come after version 2\'s (2027-01-10)']);
    expect(configProblems([{ ...clone(v1), from: '2026-12-01' }])[0]).toMatch(/first version's from must be null/);
    expect(configProblems([])).toEqual(['SCORING must be a non-empty list of versions']);
  });
});
