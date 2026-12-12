import { describe, it, expect } from 'vitest';
import {
  SLIDER_STEPS, DEFAULT_TIERS, toValue, toPosition, pointsForError, guessError, scoreGuess,
  newHardGame, setGuess, filledCount, isComplete, isValidHardState, scoreHard, checkHardRound, band, parseGuess, readGuess,
  openHint, isHintOpen, usedHints,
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

describe('scoring by closeness', () => {
  const pctCat = { key: 'share', slider: { min: 0, max: 100, scale: 'linear' }, scoring: { measure: 'points' } };
  const yearsCat = { key: 'life', slider: { min: 50, max: 90, scale: 'linear' }, scoring: { measure: 'years' } };

  it('follows the relative table: 10 at <=2% off down to 1 at <=100%, then 0', () => {
    const cases = [[0, 10], [0.02, 10], [0.03, 9], [0.05, 9], [0.08, 8], [0.1, 8], [0.15, 6], [0.2, 6],
      [0.3, 4], [0.35, 4], [0.5, 2], [0.6, 2], [0.9, 1], [1, 1], [1.01, 0], [5, 0]];
    for (const [error, points] of cases) expect(pointsForError(DEFAULT_TIERS.relative, error), `${error}`).toBe(points);
  });

  it('follows the percentage-point table: 1, 2, 4, 7, 10, 15, 25 points off', () => {
    const cases = [[0, 10], [1, 10], [2, 9], [4, 8], [7, 6], [10, 4], [15, 2], [25, 1], [26, 0]];
    for (const [error, points] of cases) expect(pointsForError(DEFAULT_TIERS.points, error), `${error}`).toBe(points);
  });

  it('never scores higher further away, in any table', () => {
    for (const type of Object.keys(DEFAULT_TIERS)) {
      for (let e = 0; e < 30; e += 0.01) expect(pointsForError(DEFAULT_TIERS[type], e + 0.01)).toBeLessThanOrEqual(pointsForError(DEFAULT_TIERS[type], e));
    }
  });

  it('measures log categories in percent of the real value, the same for small and big countries', () => {
    expect(guessError(logCat, 11, 10)).toBeCloseTo(0.1);
    expect(guessError(logCat, 880, 800)).toBeCloseTo(0.1);
    expect(guessError(logCat, 5, 10)).toBeCloseTo(0.5); // half is 50% off
  });

  it('measures 0–100% categories in percentage points, and life expectancy in years', () => {
    expect(guessError(pctCat, 30, 33)).toBeCloseTo(3);
    expect(guessError(pctCat, 2, 1)).toBeCloseTo(1); // 1 point, not 100%
    expect(guessError(yearsCat, 70, 73.5)).toBeCloseTo(3.5);
  });

  it('scores a real 0 on a log slider (Costa Rica\'s army) against the slider start', () => {
    const military = { key: 'mil', slider: { min: 0.1, max: 50, scale: 'log' } };
    expect(pointsForError(DEFAULT_TIERS.relative, guessError(military, 0.1, 0))).toBe(10);
  });

  it('describes closeness in words', () => {
    expect(scoreGuess(logCat, 10.1, 10).label).toBe('Spot on!');
    expect(scoreGuess(logCat, 10.8, 10).label).toBe('Within 8%!');
    expect(scoreGuess(logCat, 13, 10).label).toBe('Within 30%'); // close band: no "!"
    expect(scoreGuess(logCat, 15, 10).label).toBe('Off by 50%'); // a miss says so
    expect(scoreGuess(logCat, 20, 10).label).toBe('Off by 2×');
    expect(scoreGuess(logCat, 4, 10).label).toBe('Off by 2.5×'); // under as well as over
    expect(scoreGuess(logCat, 400, 10).label).toBe('Off by 40×');
    expect(scoreGuess(pctCat, 30, 33).label).toBe('Within 3 points!');
    expect(scoreGuess(pctCat, 33.5, 33).label).toBe('Spot on!');
    expect(scoreGuess(pctCat, 60, 33).label).toBe('Off by 27 points');
    expect(scoreGuess(yearsCat, 72, 73.5).label).toBe('Within 2 years!');
    expect(scoreGuess(yearsCat, 60, 73.5).label).toBe('Off by 14 years');
  });

  it('gives each scored guess its closeness words', () => {
    const r = scoreHard([{ pop: 10 }], [logCat], { pop: [toPosition(logCat, 10.8)] });
    expect(r.rows.pop.cells[0]).toMatchObject({ points: 8, band: 'great', label: 'Within 8%!' });
  });

  it('is not tipped over a threshold by slider-position rounding of a typed guess', () => {
    // A typed value is saved as a slider position to 3 decimals, as setGuess does.
    const viaSlider = (cat, value) => toValue(cat, Math.round(toPosition(cat, value) * 1000) / 1000);
    const real = 4.83;
    for (const [factor, words, points] of [[1.08, 'Within 8%!', 8], [1.1, 'Within 10%!', 8], [1.35, 'Within 35%', 4]]) {
      const guess = viaSlider(logCat, real * factor);
      expect(scoreGuess(logCat, guess, real).label, `${factor}`).toBe(words);
      expect(pointsForError(DEFAULT_TIERS.relative, guessError(logCat, guess, real)), `${factor}`).toBe(points);
    }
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
    expect(r(550)).toBe(8); // 0.55: 10% off
    expect(r(700)).toBe(2); // 0.7: 40% off
    expect(r(1000)).toBe(1); // 1.0: 100% off
    expect(r(0)).toBe(1); // 0: 100% off the other way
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

  it('bands points into colours: great 8–10, close 4–7, miss 0–3', () => {
    expect([10, 9, 8, 6, 4, 2, 1, 0].map(band))
      .toEqual(['great', 'great', 'great', 'close', 'close', 'miss', 'miss', 'miss']);
    expect(band(pointsForError(DEFAULT_TIERS.relative, 0.1))).toBe('great');
    expect(band(pointsForError(DEFAULT_TIERS.relative, 0.35))).toBe('close');
    expect(band(pointsForError(DEFAULT_TIERS.relative, 0.36))).toBe('miss');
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

describe('readGuess (commas, suffixes and clamping)', () => {
  const cat = (key) => CATEGORIES.find((c) => c.key === key);

  it('reads "1,9" births per woman as 1.9, not 19 (max under 1000: comma is a decimal point)', () => {
    expect(readGuess(cat('fertilityRate'), '1,9')).toEqual({ value: 1.9, clamped: false });
  });

  it('reads "1.9" as 1.9', () => {
    expect(readGuess(cat('fertilityRate'), '1.9')).toEqual({ value: 1.9, clamped: false });
  });

  it('still reads "30,000" km² as 30k (in range as thousands)', () => {
    expect(readGuess(cat('landArea'), '30,000')).toEqual({ value: 30_000, clamped: false });
    expect(readGuess(cat('landArea'), '1,234,567')).toEqual({ value: 1_234_567, clamped: false }); // several commas
  });

  it('reads a comma as a decimal point when thousands would fall outside the range', () => {
    expect(readGuess(cat('population'), '1,4B').value).toBeCloseTo(1400); // not 14 B
  });

  it('reads "250k" and "0.65M" with their suffixes', () => {
    expect(readGuess(cat('landArea'), '250k')).toEqual({ value: 250_000, clamped: false });
    expect(readGuess(cat('landArea'), '0.65M').value).toBeCloseTo(650_000);
    expect(readGuess(cat('landArea'), '0.65M').clamped).toBe(false);
  });

  it('clamps "150" percent to 100 and says it was moved', () => {
    expect(readGuess(cat('internetUsers'), '150')).toEqual({ value: 100, clamped: true });
  });

  it('flags every clamp, including a decimal comma still out of range and values under the minimum', () => {
    expect(readGuess(cat('fertilityRate'), '9,5')).toEqual({ value: 7, clamped: true });
    expect(readGuess(cat('population'), '0.65M')).toEqual({ value: 1, clamped: true }); // 650k people, min 1 M
  });

  it('rejects "abc"', () => {
    expect(readGuess(cat('gdp'), 'abc')).toBeNull();
    expect(parseGuess(cat('gdp'), 'abc')).toBeNull();
  });
});

describe('comparison tips (hints)', () => {
  it('loads old saves without a hints field', () => {
    const old = newHardGame(cats, 2);
    delete old.hints;
    expect(isValidHardState(old, cats, 2)).toBe(true);
    expect(usedHints(old)).toBe(false);
  });

  it('remembers which rows had their tip opened, and keeps them through a save', () => {
    let s = openHint(newHardGame(cats, 2), 'pop', 1);
    s = openHint(s, 'pop', 1); // opening twice changes nothing
    expect(s.hints).toEqual(['pop:1']);
    const saved = JSON.parse(JSON.stringify(s));
    expect(isValidHardState(saved, cats, 2)).toBe(true);
    expect(isHintOpen(saved, 'pop', 1)).toBe(true);
    expect(isHintOpen(saved, 'pop', 0)).toBe(false);
    expect(usedHints(saved)).toBe(true);
  });

  it('rejects corrupt hints', () => {
    for (const hints of ['pop:1', [3], ['gdp:0'], ['pop:2'], ['pop:x']]) {
      expect(isValidHardState({ ...newHardGame(cats, 2), hints }, cats, 2)).toBe(false);
    }
  });

  it('does not open tips in a checked round, and never changes the score', () => {
    let s = newHardGame(cats, 2);
    s = setGuess(setGuess(s, 'pop', 0, 500), 'pop', 1, 600);
    const plain = checkHardRound(s, 'pop', countries, cats);
    const hinted = checkHardRound(openHint(s, 'pop', 0), 'pop', countries, cats);
    expect(hinted.score).toBe(plain.score);
    expect(openHint(plain, 'pop', 1)).toBe(plain);
  });
});
