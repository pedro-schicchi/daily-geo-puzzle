// Hard mode's per-category scoring: config validation, unchanged scores, the result shape,
// the words and the bands. See the top of src/categories.js for how a category is tuned.
import { describe, it, expect } from 'vitest';
import {
  DEFAULT_TIERS, MEASURES, BANDS, MAX_CELL_POINTS, SLIDER_STEPS,
  band, measureOf, tiersOf, tierProblems, scoringProblems, pointsForError, closenessLabel,
  scoreGuess, scoreHard, toValue, toPosition,
} from '../src/hard.js';
import { scoreBoard } from '../src/game.js';
import { HARD_LEGEND } from '../src/ui-hard.js';
import { CATEGORIES } from '../src/categories.js';
import { COUNTRIES } from '../data/countries.js';

describe('scoring config', () => {
  it('every category has a valid config', () => {
    for (const cat of CATEGORIES) expect(scoringProblems(cat), cat.key).toEqual([]);
  });

  it('every default table is valid, and there is one per measure', () => {
    expect(MEASURES).toEqual(['relative', 'points', 'years']);
    for (const m of MEASURES) expect(tierProblems(DEFAULT_TIERS[m]), m).toEqual([]);
  });

  it('every category resolves to a known measure and a valid table', () => {
    for (const cat of CATEGORIES) {
      expect(MEASURES, cat.key).toContain(measureOf(cat));
      expect(tierProblems(tiersOf(cat)), cat.key).toEqual([]);
    }
  });

  it('rejects broken configs', () => {
    const cat = (scoring) => ({ key: 'x', scoring });
    const problems = (scoring) => scoringProblems(cat(scoring));
    expect(problems({ measure: 'percent' })).toEqual(['unknown measure "percent"']);
    expect(problems({ measure: 'points', tiers: [[1, 10], [1, 8]] })[0]).toMatch(/errors must increase/);
    expect(problems({ measure: 'points', tiers: [[2, 10], [1, 8]] })[0]).toMatch(/errors must increase/);
    expect(problems({ measure: 'points', tiers: [[1, 10], [2, 10]] })[0]).toMatch(/points must decrease/);
    expect(problems({ measure: 'points', tiers: [[1, 9], [2, 8]] })[0]).toMatch(/first tier must score 10/);
    expect(problems({ measure: 'points', tiers: [[-1, 10]] })[0]).toMatch(/negative/);
    expect(problems({ measure: 'points', tiers: [[1, 10], [2, -1]] })).toEqual(
      expect.arrayContaining([expect.stringMatching(/negative/)]));
    expect(problems({ measure: 'points', tiers: [[1, 10.5]] })[0]).toMatch(/whole points/);
    expect(problems({ measure: 'points', tiers: [] })[0]).toMatch(/non-empty/);
    expect(problems({ measure: 'points', tier: [] })[0]).toMatch(/unknown scoring keys: tier/);
    expect(scoringProblems({ key: 'x', closeness: 'points' })[0]).toMatch(/closeness/); // the old field
  });

  it('accepts a custom table, like the gentler Internet users example in categories.js', () => {
    const gentle = { measure: 'points', tiers: [[2, 10], [4, 9], [6, 8], [10, 6], [15, 4], [20, 2], [30, 1]] };
    expect(scoringProblems({ key: 'internetUsers', scoring: gentle })).toEqual([]);
    expect(tiersOf({ scoring: gentle })).toBe(gentle.tiers);
    expect(tiersOf({ scoring: { measure: 'years' } })).toBe(DEFAULT_TIERS.years);
    expect(tiersOf({})).toBe(DEFAULT_TIERS.relative);
  });
});

describe('scores are unchanged by the refactor', () => {
  // Frozen copy of the scoring before per-category configs: the old SCORING tables, and each
  // category's old `closeness` (absent = relative). A category added later isn't listed here.
  const OLD_TABLES = {
    relative: [[0.02, 10], [0.05, 9], [0.1, 8], [0.2, 6], [0.35, 4], [0.6, 2], [1, 1]],
    points: [[1, 10], [2, 9], [4, 8], [7, 6], [10, 4], [15, 2], [25, 1]],
    years: [[0.5, 10], [1, 9], [2, 8], [3, 6], [5, 4], [8, 2], [12, 1]],
  };
  const OLD_MEASURE = {
    population: 'relative', fertilityRate: 'relative', landArea: 'relative', gdp: 'relative',
    gdpPerCapita: 'relative', exports: 'relative', agricultureEmployment: 'points',
    militarySpending: 'relative', remittances: 'relative', lifeExpectancy: 'years',
    roadDeaths: 'relative', internetUsers: 'points', mobileSubscriptions: 'points',
    womenInParliament: 'points', homicideRate: 'relative', forestCover: 'points', arableLand: 'points',
  };
  const oldPoints = (cat, guess, answer) => {
    const type = OLD_MEASURE[cat.key];
    const real = Math.min(cat.slider.max, Math.max(cat.slider.min, answer));
    let error;
    if (type !== 'relative') error = Math.abs(guess - real);
    else if (real <= 0) error = guess === real ? 0 : Infinity;
    else error = Math.abs(guess - real) / real;
    const tier = OLD_TABLES[type].find(([limit]) => error <= limit + 1e-4);
    return tier ? tier[1] : 0;
  };

  it('still has every category that existed before', () => {
    const keys = CATEGORIES.map((c) => c.key);
    for (const key of Object.keys(OLD_MEASURE)) expect(keys).toContain(key);
  });

  for (const cat of CATEGORIES.filter((c) => OLD_MEASURE[c.key])) {
    it(`${cat.key}: same measure, same table, same points for every country and slider position`, () => {
      expect(measureOf(cat)).toBe(OLD_MEASURE[cat.key]);
      expect(tiersOf(cat)).toEqual(OLD_TABLES[OLD_MEASURE[cat.key]]);
      for (const country of COUNTRIES) {
        const answer = country[cat.key];
        if (typeof answer !== 'number') continue;
        // Every 5th slider step, plus the answer itself and guesses on each tier's edges.
        const guesses = [answer];
        for (let p = 0; p <= SLIDER_STEPS; p += 5) guesses.push(toValue(cat, p));
        for (const [limit] of OLD_TABLES[OLD_MEASURE[cat.key]]) {
          const step = OLD_MEASURE[cat.key] === 'relative' ? answer * limit : limit;
          guesses.push(answer + step, answer - step, answer + step * 1.001, answer - step * 1.001);
        }
        for (const guess of guesses) {
          if (guess < 0) continue;
          expect(scoreGuess(cat, guess, answer).points, `${country.name} guess ${guess}`)
            .toBe(oldPoints(cat, guess, answer));
        }
      }
    });
  }
});

describe('result shape', () => {
  const KEYS = ['answerPosition', 'band', 'error', 'label', 'measure', 'points'];

  it('every guess in every category comes out in the same shape', () => {
    for (const cat of CATEGORIES) {
      const country = COUNTRIES.find((c) => typeof c[cat.key] === 'number');
      for (let p = 0; p <= SLIDER_STEPS; p += 50) {
        const cell = scoreGuess(cat, toValue(cat, p), country[cat.key]);
        expect(Object.keys(cell).sort(), cat.key).toEqual(KEYS);
        expect(Number.isInteger(cell.points) && cell.points >= 0 && cell.points <= MAX_CELL_POINTS).toBe(true);
        expect(cell.band).toBe(band(cell.points));
        expect(cell.measure).toBe(measureOf(cat));
        expect(typeof cell.label).toBe('string');
        expect(cell.error).toBeGreaterThanOrEqual(0);
        expect(cell.answerPosition).toBeGreaterThanOrEqual(0);
        expect(cell.answerPosition).toBeLessThanOrEqual(SLIDER_STEPS);
      }
    }
  });

  it('every round row has points, max and a band from its average points', () => {
    const cat = { key: 'pop', slider: { min: 1, max: 1000, scale: 'log' } };
    const countries = [{ pop: 100 }, { pop: 100 }];
    const row = (a, b) => scoreHard(countries, [cat], { pop: [a, b].map((v) => toPosition(cat, v)) }).rows.pop;
    expect(row(100, 100)).toMatchObject({ points: 20, max: 20, band: 'great' });
    expect(row(100, 130)).toMatchObject({ points: 14, band: 'close' }); // 10 + 4: average 7
    expect(row(100, 300)).toMatchObject({ points: 10, band: 'close' }); // 10 + 0: average 5
    expect(row(150, 300)).toMatchObject({ points: 2, band: 'miss' });
    expect(Object.keys(row(100, 100)).sort()).toEqual(['band', 'cells', 'max', 'points']);
  });

  it('gives Classic cells and rows the same band names, without changing its points', () => {
    const countries = [{ v: 4 }, { v: 3 }, { v: 2 }, { v: 1 }];
    const cats = [{ key: 'v' }];
    const perfect = scoreBoard(countries, cats, { v: [1, 2, 3, 4] }).rows.v;
    expect(perfect).toMatchObject({ points: 12, max: 12, band: 'great' });
    expect(perfect.cells.map((c) => c.band)).toEqual(['great', 'great', 'great', 'great']);
    const mixed = scoreBoard(countries, cats, { v: [2, 1, 4, 3] }).rows.v; // each one off
    expect(mixed).toMatchObject({ points: 4, band: 'close' });
    const reversed = scoreBoard(countries, cats, { v: [4, 3, 2, 1] }).rows.v; // 3, 1, 1, 3 off
    expect(reversed.cells.map((c) => [c.points, c.band])).toEqual([[0, 'miss'], [1, 'close'], [1, 'close'], [0, 'miss']]);
    expect(reversed.band).toBe('close');
    expect(scoreBoard(countries, cats, { v: [3, 4, 1, 2] }).rows.v).toMatchObject({ points: 0, band: 'miss' });
  });
});

describe('closeness words', () => {
  const { relative, points, years } = DEFAULT_TIERS;

  it('relative: spot on, great, close, miss, and N× for 2× or more', () => {
    expect(closenessLabel('relative', relative, 0.01)).toBe('Spot on!');
    expect(closenessLabel('relative', relative, 0.06)).toBe('Within 6%!');
    expect(closenessLabel('relative', relative, 0.1)).toBe('Within 10%!');
    expect(closenessLabel('relative', relative, 0.25)).toBe('Within 25%');
    expect(closenessLabel('relative', relative, 0.45, 1.45)).toBe('Off by 45%');
    expect(closenessLabel('relative', relative, 2, 3)).toBe('Off by 3×');
    expect(closenessLabel('relative', relative, 0.6, 2.5)).toBe('Off by 2.5×'); // under: 40% of the real value
    expect(closenessLabel('relative', relative, 39, 40)).toBe('Off by 40×');
    expect(closenessLabel('relative', relative, 1, Infinity)).toBe('Way off'); // guessed 0
  });

  it('points: great, close, miss, singular and plural', () => {
    expect(closenessLabel('points', points, 0.5)).toBe('Spot on!');
    expect(closenessLabel('points', points, 1.5)).toBe('Within 2 points!');
    expect(closenessLabel('points', points, 8)).toBe('Within 8 points');
    expect(closenessLabel('points', points, 20)).toBe('Off by 20 points');
    expect(closenessLabel('points', points, 40)).toBe('Off by 40 points'); // past the last tier
  });

  it('years: great, close, miss, singular and plural', () => {
    expect(closenessLabel('years', years, 0.3)).toBe('Spot on!');
    expect(closenessLabel('years', years, 0.8)).toBe('Within 1 year!');
    expect(closenessLabel('years', years, 1.6)).toBe('Within 2 years!');
    expect(closenessLabel('years', years, 4)).toBe('Within 4 years');
    expect(closenessLabel('years', years, 9)).toBe('Off by 9 years');
  });

  it('rounds to the nearest unit, but never across a tier boundary', () => {
    expect(closenessLabel('relative', relative, 0.084)).toBe('Within 8%!'); // nearest
    expect(closenessLabel('relative', relative, 0.053)).toBe('Within 6%!'); // 5% would be the 9-point tier
    expect(closenessLabel('relative', relative, 0.104)).toBe('Within 11%'); // 10% would be the 8-point tier
    expect(closenessLabel('relative', relative, 0.353, 1.353)).toBe('Off by 36%'); // 35% would be close
    expect(closenessLabel('points', points, 4.4)).toBe('Within 5 points');
    expect(closenessLabel('points', points, 10.3)).toBe('Off by 11 points');
    expect(closenessLabel('years', years, 2.2)).toBe('Within 3 years');
  });

  // Any number a label shows, read back as an error, scores the same tier: so "Within 10%"
  // really is within 10%, and "Off by 36%" really is outside the close band.
  const gentle = [[2, 10], [4, 9], [6, 8], [10, 6], [15, 4], [20, 2], [30, 1]];
  const tables = [['relative', relative, 100], ['points', points, 1], ['years', years, 1], ['points', gentle, 1]];
  for (const [measure, tiers, scale] of tables) {
    it(`${measure}${tiers === gentle ? ' (custom tiers)' : ''}: words always match the points and band`, () => {
      const top = tiers[tiers.length - 1][0] * 1.5;
      for (let error = 0; error <= top; error += top / 3000) {
        const pts = pointsForError(tiers, error);
        const where = band(pts);
        const label = closenessLabel(measure, tiers, error, measure === 'relative' ? 1 + error : 1);
        const at = `${error} -> ${label}`;
        if (pts === MAX_CELL_POINTS) { expect(label, at).toBe('Spot on!'); continue; }
        if (label.endsWith('×')) { expect(where, at).toBe('miss'); continue; }
        expect(label.endsWith('!'), at).toBe(where === 'great');
        expect(label.startsWith('Within '), at).toBe(where !== 'miss');
        expect(label.startsWith('Off by '), at).toBe(where === 'miss');
        const n = Number(label.match(/(\d+)/)[1]);
        expect(pointsForError(tiers, n / scale), at).toBe(pts);
      }
    });
  }
});

describe('bands', () => {
  it('come from points alone: great 8–10, close 4–7, miss 0–3', () => {
    const byPoints = Array.from({ length: 11 }, (_, p) => band(p));
    expect(byPoints).toEqual(['miss', 'miss', 'miss', 'miss', 'close', 'close', 'close', 'close', 'great', 'great', 'great']);
    expect(band(7.99)).toBe('close'); // a round's average
  });

  it('are listed best first, down to 0', () => {
    expect(BANDS.map((b) => b.band)).toEqual(['great', 'close', 'miss']);
    expect(BANDS[BANDS.length - 1].minPoints).toBe(0);
  });

  it('give a points legend that holds for every category', () => {
    expect(HARD_LEGEND).toEqual(['8–10 pts', '4–7 pts', '0–3 pts']);
  });
});
