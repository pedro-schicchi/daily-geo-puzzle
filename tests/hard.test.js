import { describe, it, expect } from 'vitest';
import {
  SLIDER_STEPS, toValue, toPosition, pointsForDistance, newHardGame, setGuess, filledCount,
  isComplete, isValidHardState, scoreHard, checkHardRound, band, parseGuess,
} from '../src/hard.js';
import { CATEGORIES } from '../src/categories.js';
import { COUNTRIES } from '../data/countries.js';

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
    expect(checkHardRound(s, 'pop', countries, cats).locked).toEqual(['pop']); // its 2 sliders are set
    expect(checkHardRound(s, 'hci', countries, cats)).toBe(s); // one slider still untouched
    s = setGuess(s, 'hci', 1, 200);
    expect(isComplete(s)).toBe(true);
  });

  it('rounds and clamps positions and never mutates', () => {
    const start = newHardGame(cats, 2);
    const s = setGuess(setGuess(start, 'pop', 0, 12.61234), 'pop', 1, 5000);
    expect(s.guesses.pop).toEqual([12.612, SLIDER_STEPS]);
    expect(start.guesses.pop).toEqual([null, null]);
  });

  it('checks rounds one by one, locking each, and scores a perfect board at full marks', () => {
    let s = newHardGame(cats, 2);
    for (const cat of cats) countries.forEach((c, i) => (s = setGuess(s, cat.key, i, toPosition(cat, c[cat.key]))));
    s = checkHardRound(s, 'pop', countries, cats);
    expect(s.status).toBe('playing');
    expect(setGuess(s, 'pop', 0, 0)).toBe(s); // a checked round can't change
    expect(setGuess(s, 'hci', 0, 0)).not.toBe(s); // the next one still can
    const done = checkHardRound(s, 'hci', countries, cats);
    expect(done).toMatchObject({ status: 'done', score: 40 });
    expect(setGuess(done, 'hci', 0, 0)).toBe(done);
  });

  it('gives every round its own points and maximum', () => {
    const s = newHardGame(cats, 2);
    const r = scoreHard(countries, cats, s.guesses);
    expect(r.rows.pop.max).toBe(20);
    expect(r.max).toBe(40);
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
        if (typeof c[cat.key] !== 'number') continue; // no recent data: never drawn for this category
        const label = `${c.name}.${cat.key} = ${c[cat.key]}`;
        expect(c[cat.key], label).toBeLessThanOrEqual(cat.slider.max);
        // A log slider can't reach 0, so values below its min sit at the very start (Costa Rica's 0% army).
        const lowest = cat.slider.scale === 'log' ? 0 : cat.slider.min;
        expect(c[cat.key], label).toBeGreaterThanOrEqual(lowest);
      }
    }
  });

  it('keeps answers off the ends of log sliders, apart from true zeros', () => {
    // Real values crammed against an end would make the slider useless for them.
    for (const cat of CATEGORIES.filter((c) => c.slider.scale === 'log')) {
      for (const c of COUNTRIES) {
        const v = c[cat.key];
        if (typeof v !== 'number' || v === 0) continue;
        const position = toPosition(cat, v);
        expect(position, `${c.name}.${cat.key}`).toBeGreaterThan(0);
        expect(position, `${c.name}.${cat.key}`).toBeLessThan(SLIDER_STEPS);
      }
    }
  });
});

describe('parseGuess (typed Hard guesses)', () => {
  const cat = (key) => CATEGORIES.find((c) => c.key === key);

  it('reads bare numbers in the data unit', () => {
    expect(parseGuess(cat('population'), '67')).toBe(67); // 67 M people
    expect(parseGuess(cat('gdp'), '350')).toBe(350); // $350 B
    expect(parseGuess(cat('landArea'), '350,000')).toBe(350_000);
    expect(parseGuess(cat('lifeExpectancy'), '72.5')).toBe(72.5);
    expect(parseGuess(cat('fertilityRate'), '.75')).toBe(0.75);
  });

  it('reads k / M / B / T suffixes as absolute amounts', () => {
    expect(parseGuess(cat('population'), '1.4B')).toBeCloseTo(1400);
    expect(parseGuess(cat('population'), '1.4 billion')).toBeCloseTo(1400);
    expect(parseGuess(cat('population'), '500k')).toBeCloseTo(0.5);
    expect(parseGuess(cat('gdp'), '$2.1 T')).toBeCloseTo(2100);
    expect(parseGuess(cat('gdp'), '2.1tn')).toBeCloseTo(2100);
    expect(parseGuess(cat('landArea'), '350k km²')).toBeCloseTo(350_000);
    expect(parseGuess(cat('landArea'), '1.2 M km²')).toBeCloseTo(1_200_000);
  });

  it('does not read the k of km² as thousands', () => {
    expect(parseGuess(cat('landArea'), '350 km²')).toBe(350);
    expect(parseGuess(cat('landArea'), '350km2')).toBe(350);
  });

  it('rejects text that is not a number', () => {
    for (const bad of ['', '   ', 'abc', 'B', '-5', null]) expect(parseGuess(cat('gdp'), bad), String(bad)).toBeNull();
  });

  it('reads back everything the board displays', () => {
    for (const c of CATEGORIES) {
      for (const country of COUNTRIES) {
        if (typeof country[c.key] !== 'number') continue;
        const shown = c.format(country[c.key]);
        // Display rounds, so the check is that reading it back shows the same text again.
        expect(c.format(parseGuess(c, shown)), `${c.key} ${shown}`).toBe(shown);
      }
    }
  });
});
