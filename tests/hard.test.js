import { describe, it, expect } from 'vitest';
import {
  SLIDER_STEPS, toValue, toPosition, pointsForDistance, newHardGame, setGuess, filledCount,
  isComplete, isValidHardState, scoreHard, submitHard, band,
} from '../src/hard.js';
import { CATEGORIES } from '../src/categories.js';
import { COUNTRIES } from '../data/countries.js';
import { pickDaily } from '../src/daily.js';

const logCat = { key: 'pop', slider: { min: 1, max: 1000, scale: 'log' } };
const linCat = { key: 'hci', slider: { min: 0, max: 1, scale: 'linear' } };
const cats = [logCat, linCat];
const countries = [
  { pop: 10, hci: 0.5 },
  { pop: 100, hci: 0.2 },
];

describe('slider mapping', () => {
  it('maps the ends and the middle', () => {
    expect(toValue(logCat, 0)).toBeCloseTo(1);
    expect(toValue(logCat, SLIDER_STEPS)).toBeCloseTo(1000);
    expect(toValue(logCat, SLIDER_STEPS / 2)).toBeCloseTo(Math.sqrt(1000)); // log: middle = geometric mean
    expect(toValue(linCat, SLIDER_STEPS / 2)).toBeCloseTo(0.5);
  });

  it('round-trips value -> position -> value', () => {
    for (const v of [1, 7.3, 50, 999]) expect(toValue(logCat, toPosition(logCat, v))).toBeCloseTo(v);
  });

  it('pins out-of-range values to the ends', () => {
    expect(toPosition(logCat, 0.01)).toBe(0);
    expect(toPosition(logCat, 1e9)).toBe(SLIDER_STEPS);
  });

  it('treats the same % error the same for small and large values on a log slider', () => {
    const d = (v) => Math.abs(toPosition(logCat, v * 1.5) - toPosition(logCat, v));
    expect(d(2)).toBeCloseTo(d(400));
  });
});

describe('pointsForDistance', () => {
  it('gives 10 when spot on, falls to 0 at a fifth of the slider', () => {
    expect(pointsForDistance(0)).toBe(10);
    expect(pointsForDistance(0.1)).toBe(5);
    expect(pointsForDistance(0.2)).toBe(0);
    expect(pointsForDistance(0.9)).toBe(0);
  });

  it('never goes up as you get further away', () => {
    for (let d = 0; d < 0.3; d += 0.001) expect(pointsForDistance(d + 0.001)).toBeLessThanOrEqual(pointsForDistance(d));
  });
});

describe('game state', () => {
  it('requires every slider to be touched', () => {
    let s = newHardGame(cats, 2);
    expect(isComplete(s)).toBe(false);
    s = setGuess(s, 'pop', 0, 300);
    s = setGuess(s, 'pop', 1, 600);
    s = setGuess(s, 'hci', 0, 500);
    expect(filledCount(s)).toBe(3);
    expect(submitHard(s, countries, cats).status).toBe('playing');
    s = setGuess(s, 'hci', 1, 200);
    expect(isComplete(s)).toBe(true);
  });

  it('rounds and clamps positions and never mutates', () => {
    const start = newHardGame(cats, 2);
    const s = setGuess(setGuess(start, 'pop', 0, 12.6), 'pop', 1, 5000);
    expect(s.guesses.pop).toEqual([13, SLIDER_STEPS]);
    expect(start.guesses.pop).toEqual([null, null]);
  });

  it('scores a perfect board at full marks and locks it', () => {
    let s = newHardGame(cats, 2);
    for (const cat of cats) countries.forEach((c, i) => (s = setGuess(s, cat.key, i, toPosition(cat, c[cat.key]))));
    const done = submitHard(s, countries, cats);
    expect(done).toMatchObject({ status: 'done', score: 40 });
    expect(setGuess(done, 'pop', 0, 0)).toBe(done);
  });

  it('scores worse guesses lower', () => {
    const r = (pos) => {
      let s = newHardGame([linCat], 2);
      s = setGuess(s, 'hci', 0, pos);
      s = setGuess(s, 'hci', 1, 200);
      return scoreHard(countries, [linCat], s.guesses).rows.hci.cells[0].points;
    };
    expect(r(500)).toBe(10); // exact (0.5)
    expect(r(550)).toBeLessThan(10);
    expect(r(700)).toBeLessThan(r(550));
    expect(r(1000)).toBe(0);
  });

  it('validates saves, rejecting classic-shaped or corrupt ones', () => {
    expect(isValidHardState(newHardGame(cats, 2), cats, 2)).toBe(true);
    expect(isValidHardState({ status: 'playing', picks: {} }, cats, 2)).toBe(false);
    const bad = newHardGame(cats, 2);
    bad.guesses.pop = [2000, null];
    expect(isValidHardState(bad, cats, 2)).toBe(false);
  });

  it('rejects saves made with a different set of categories', () => {
    const extraRow = newHardGame([...cats, { key: 'gdp' }], 2);
    expect(isValidHardState(extraRow, cats, 2)).toBe(false);
  });

  it('bands points into colours', () => {
    expect([10, 8, 7, 4, 3, 0].map(band)).toEqual(['exact', 'exact', 'close', 'close', 'miss', 'miss']);
  });
});

describe('real data fits the sliders', () => {
  it('has every country value inside its category slider range', () => {
    for (const cat of CATEGORIES) {
      for (const c of COUNTRIES) {
        expect(c[cat.key], `${c.name}.${cat.key}`).toBeGreaterThanOrEqual(cat.slider.min);
        expect(c[cat.key], `${c.name}.${cat.key}`).toBeLessThanOrEqual(cat.slider.max);
      }
    }
  });
});

describe('daily split between modes', () => {
  it('gives Hard 4 countries that never overlap with Classic, and leaves Classic unchanged', () => {
    for (let n = 1; n < 400; n++) {
      const eight = pickDaily(COUNTRIES, n, 8);
      expect(new Set(eight).size).toBe(8);
      expect(eight.slice(0, 4)).toEqual(pickDaily(COUNTRIES, n, 4));
    }
  });
});
