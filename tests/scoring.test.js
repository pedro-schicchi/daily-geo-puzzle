// Hard mode's scoring: every category by distance on the slider. Config validation, the table,
// zones, the result shape, the words and the bands. See the top of src/categories.js.
import { describe, it, expect } from 'vitest';
import {
  MEASURES, SLIDER_STEPS,
  band, measureOf, tiersOf, profileTiers, tierProblems, scoringProblems, pointsForError, closenessLabel,
  guessError, scoreGuess, scoreHard, scoringZones, toValue, toPosition,
} from '../src/hard.js';
import { scoreBoard } from '../src/game.js';
import { hardLegend } from '../src/ui-hard.js';
import { bandsOf } from '../src/scoring.js';
import { TEST_RULES } from './rules-fixture.js';
import { CATEGORIES } from '../src/categories.js';
import { COUNTRIES } from '../data/countries.js';

// The made-up rules every test scores with (tests/setup.js): changing the live points never breaks these.
const SLIDER_TIERS = TEST_RULES.hard.tiers;
const PROFILES = TEST_RULES.hard.profiles;
const MAX_CELL_POINTS = SLIDER_TIERS[0][1];

const byKey = (key) => CATEGORIES.find((c) => c.key === key);
const logCat = { key: 'x', slider: { min: 1, max: 10_000, scale: 'log' } }; // 4 decades: 1% of the slider is 1.0965×
const linCat = { key: 'y', slider: { min: 0, max: 100, scale: 'linear' }, scoring: { measure: 'points' } }; // 1% = 1 point

describe('scoring config', () => {
  it('every category has a valid config, with a rationale', () => {
    for (const cat of CATEGORIES) {
      expect(['percentile', 'even'], `${cat.key} buckets`).toContain(cat.buckets);
      expect(scoringProblems(cat), cat.key).toEqual([]);
      expect(cat.scoring?.rationale, cat.key).toBeTruthy();
    }
  });

  it('the table is valid, and so is every profile of it', () => {
    expect(tierProblems(SLIDER_TIERS)).toEqual([]);
    for (const p of Object.keys(PROFILES)) expect(tierProblems(profileTiers(p)), p).toEqual([]);
    expect(MEASURES).toEqual(['relative', 'points', 'years']);
  });

  it('rejects broken configs', () => {
    const problems = (scoring) => scoringProblems({ key: 'x', scoring });
    expect(problems({ measure: 'percent' })).toEqual(['unknown measure "percent"']);
    expect(problems({ profile: 'easy' })).toEqual(['unknown profile "easy"']);
    expect(problems({ tiers: [[1, 10], [1, 8]] })[0]).toMatch(/distances must increase/);
    expect(problems({ tiers: [[1, 10], [2, 10]] })[0]).toMatch(/points must decrease/);
    expect(problems({ tiers: [[1, 9], [2, 8]] })[0]).toMatch(/first tier must score 10/);
    expect(problems({ tiers: [[-1, 10]] })[0]).toMatch(/negative/);
    expect(problems({ tiers: [[1, 10], [120, 5]] })[0]).toMatch(/at most 100/);
    expect(problems({ tiers: [[1, 10.5]] })[0]).toMatch(/whole points/);
    expect(problems({ tiers: [] })[0]).toMatch(/non-empty/);
    expect(problems({ rationale: 3 })[0]).toMatch(/text/);
    expect(problems({ ratioFloor: 6 })[0]).toMatch(/unknown scoring keys: ratioFloor/);
    expect(scoringProblems({ key: 'x', closeness: 'points' })[0]).toMatch(/closeness/); // the old field
  });

  it('profiles widen or narrow the table; explicit tiers win', () => {
    expect(profileTiers()).toBe(SLIDER_TIERS);
    expect(tiersOf({})).toBe(SLIDER_TIERS);
    profileTiers('standard').forEach(([limit, points], i) => {
      expect(profileTiers('strict')[i]).toEqual([expect.any(Number), points]);
      expect(profileTiers('strict')[i][0]).toBeLessThan(limit);
      expect(profileTiers('lenient')[i][0]).toBeGreaterThan(limit);
    });
    const tiers = [[3, 10], [6, 4]];
    expect(tiersOf({ scoring: { profile: 'lenient', tiers } })).toBe(tiers);
    expect(tiersOf({ scoring: { profile: 'lenient' } })).toEqual(profileTiers('lenient'));
  });
});

describe('distance on the slider', () => {
  it('is measured in % of the slider, whatever its scale', () => {
    expect(guessError(linCat, 38, 30)).toBeCloseTo(8);
    expect(guessError(logCat, 1000, 100)).toBeCloseTo(25); // 1 of 4 decades
    expect(guessError(logCat, 10, 100)).toBeCloseTo(25); // half the distance either way: a tenth or 10×
    expect(guessError(byKey('lifeExpectancy'), 74, 70)).toBeCloseTo(10); // 4 of the slider's 40 years
  });

  it('scores the same distance the same in every category (on its profile)', () => {
    for (const cat of CATEGORIES) {
      for (const distance of [0.5, 2.5, 5, 9, 15, 30]) {
        const from = 400;
        const to = from + (distance / 100) * SLIDER_STEPS;
        expect(scoreGuess(cat, toValue(cat, to), toValue(cat, from)).points, `${cat.key} ${distance}%`)
          .toBe(pointsForError(tiersOf(cat), distance));
      }
    }
  });

  it('scores exactly on each boundary and drops just past it, on either side', () => {
    SLIDER_TIERS.forEach(([limit, points], i) => {
      const next = SLIDER_TIERS[i + 1]?.[1] ?? 0;
      for (const side of [1, -1]) {
        expect(scoreGuess(linCat, 50 + side * limit, 50).points, `${limit}`).toBe(points);
        expect(scoreGuess(linCat, 50 + side * (limit + 0.01), 50).points, `>${limit}`).toBe(next);
      }
    });
  });

  it('never scores higher further away', () => {
    for (let e = 0; e < 40; e += 0.01) expect(pointsForError(SLIDER_TIERS, e + 0.01)).toBeLessThanOrEqual(pointsForError(SLIDER_TIERS, e));
  });

  it('uses one table: every category is standard, except a profile chosen on purpose', () => {
    const custom = CATEGORIES.filter((c) => c.scoring?.tiers || (c.scoring?.profile ?? 'standard') !== 'standard');
    expect(custom.map((c) => [c.key, c.scoring.profile])).toEqual([['arableLand', 'strict']]);
  });

  it('scores a real 0 on a log slider (Costa Rica\'s army) against the slider start', () => {
    const military = byKey('militarySpending');
    expect(scoreGuess(military, military.slider.min, 0).points).toBe(10);
  });

  it('scores the real value of every country 10', () => {
    for (const cat of CATEGORIES) {
      for (const c of COUNTRIES) if (typeof c[cat.key] === 'number') expect(scoreGuess(cat, c[cat.key], c[cat.key]).points).toBe(10);
    }
  });

  it('is not tipped over a threshold by slider-position rounding of a typed guess', () => {
    const viaSlider = (cat, value) => toValue(cat, Math.round(toPosition(cat, value) * 1000) / 1000);
    SLIDER_TIERS.forEach(([limit, points]) => {
      const guess = viaSlider(logCat, toValue(logCat, 400 + limit * 10));
      expect(scoreGuess(logCat, guess, toValue(logCat, 400)).points, `${limit}`).toBe(points);
    });
  });
});

describe('scoring zones (shown on the reveal)', () => {
  it('are the same width for every country, centred on the real value', () => {
    for (const answer of [3, 100, 2000]) {
      const at = toPosition(logCat, answer);
      expect(scoringZones(logCat, answer)).toEqual({ great: { from: at - 30, to: at + 30 }, close: { from: at - 100, to: at + 100 } });
    }
  });

  it('are cut off at the slider ends', () => {
    expect(scoringZones(linCat, 1)).toEqual({ great: { from: 0, to: 40 }, close: { from: 0, to: 110 } });
    expect(scoringZones(linCat, 98).close).toEqual({ from: 880, to: SLIDER_STEPS });
  });

  it('agree with the score, for every category, country and slider position', () => {
    const wrong = []; // collected, not one expect() per position: 230,000 of those take over 5 seconds
    for (const cat of CATEGORIES) {
      for (const country of COUNTRIES) {
        const answer = country[cat.key];
        if (typeof answer !== 'number') continue;
        const { great, close } = scoringZones(cat, answer);
        for (let p = 0; p <= SLIDER_STEPS; p += 10) {
          const edges = [great.from, great.to, close.from, close.to];
          if (edges.some((e) => Math.abs(e - p) < 0.1)) continue; // on an edge: rounding decides
          const inside = (z) => p > z.from && p < z.to;
          const expected = inside(great) ? 'great' : inside(close) ? 'close' : 'miss';
          const got = scoreGuess(cat, toValue(cat, p), answer).band;
          if (got !== expected) wrong.push(`${country.name}.${cat.key} at ${p}: ${got}, zone says ${expected}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  }, 20_000); // about 2 seconds alone; more when the machine is busy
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
    expect(row(100, 117)).toMatchObject({ points: 18, band: 'great' }); // 10 + 8 (2.3% of the slider): average 9
    expect(row(100, 600)).toMatchObject({ points: 10, band: 'close' }); // 10 + 0 (26%): average 5
    expect(row(200, 300)).toMatchObject({ points: 5, band: 'miss' }); // 3 (10% of the slider) + 2 (16%): average 2.5
    expect(Object.keys(row(100, 100)).sort()).toEqual(['band', 'bonus', 'cells', 'guessPoints', 'max', 'points']);
  });

  it('gives Easy cells and rows the same band names, without changing its points', () => {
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
  // closenessLabel(measure, points, guess, real)
  it('say 10 points as "Spot on!", whatever the miss', () => {
    expect(closenessLabel('relative', 10, 103, 100)).toBe('Spot on!');
    expect(closenessLabel('points', 10, 30.4, 30)).toBe('Spot on!');
  });

  it('relative: a percent up to 2× off, then how many times too high or low; "!" only on green', () => {
    expect(closenessLabel('relative', 8, 115, 100)).toBe('Within 15%!');
    expect(closenessLabel('relative', 8, 100, 115)).toBe('Within 15%!'); // too low reads the same
    expect(closenessLabel('relative', 5, 145, 100)).toBe('Within 45%');
    expect(closenessLabel('relative', 2, 190, 100)).toBe('Within 90%');
    expect(closenessLabel('relative', 9, 100.2, 100)).toBe('Within 1%!'); // never "Within 0%"
    expect(closenessLabel('relative', 2, 210, 100)).toBe('2.1× too high');
    expect(closenessLabel('relative', 1, 100, 300)).toBe('3× too low');
    expect(closenessLabel('relative', 0, 4000, 100)).toBe('40× too high');
    expect(closenessLabel('relative', 0, 0, 2)).toBe('Way off'); // a guess of 0: no ratio
  });

  it('points and years: one decimal under 10, "Off by" for misses', () => {
    expect(closenessLabel('points', 8, 35.8, 30)).toBe('Within 5.8 points!');
    expect(closenessLabel('points', 5, 42, 30)).toBe('Within 12 points');
    expect(closenessLabel('points', 1, 50, 30)).toBe('Off by 20 points');
    expect(closenessLabel('years', 9, 71, 70)).toBe('Within 1 year!');
    expect(closenessLabel('years', 9, 70.04, 70)).toBe('Within 0.1 years!'); // never "0"
    expect(closenessLabel('years', 2, 63.5, 70)).toBe('Off by 6.5 years');
  });

  it('every label in every category is clean, and only green ones have "!"', () => {
    for (const cat of CATEGORIES) {
      const country = COUNTRIES.find((c) => typeof c[cat.key] === 'number' && c[cat.key] > 0);
      for (let p = 0; p <= SLIDER_STEPS; p += 5) {
        const cell = scoreGuess(cat, toValue(cat, p), country[cat.key]);
        expect(cell.label, `${cat.key} ${p}`).not.toMatch(/NaN|Infinity|undefined| 0 |\b0%/);
        if (cell.points < MAX_CELL_POINTS) expect(cell.label.endsWith('!'), `${cat.key} ${p}: ${cell.label}`).toBe(cell.band === 'great');
      }
    }
  });

  it('zeros never put NaN or Infinity in a label', () => {
    for (const cat of CATEGORIES) {
      for (const [guess, answer] of [[0, 0], [0, cat.slider.max], [cat.slider.max, 0], [cat.slider.min, 0]]) {
        const cell = scoreGuess(cat, guess, answer);
        expect(cell.label, cat.key).not.toMatch(/NaN|Infinity|undefined/);
        expect(Number.isInteger(cell.points), cat.key).toBe(true);
      }
    }
    const births = byKey('fertilityRate'); // said as a ratio, and its slider starts at 0
    expect(scoreGuess(births, 0, 2)).toMatchObject({ label: 'Way off' });
    expect(scoreGuess(births, 0, 0)).toMatchObject({ points: 10, label: 'Spot on!' });
  });
});

describe('bands', () => {
  it('come from points alone: great 8–10, close 4–7, miss 0–3', () => {
    const byPoints = Array.from({ length: 11 }, (_, p) => band(p));
    expect(byPoints).toEqual(['miss', 'miss', 'miss', 'miss', 'close', 'close', 'close', 'close', 'great', 'great', 'great']);
    expect(band(7.99)).toBe('close'); // a round's average
  });

  it('are listed best first, down to 0', () => {
    expect(bandsOf().map((b) => b.band)).toEqual(['great', 'close', 'miss']);
    expect(bandsOf().at(-1).minPoints).toBe(0);
  });

  it('give a points legend that holds for every category', () => {
    expect(hardLegend()).toEqual(['8–10 pts', '4–7 pts', '0–3 pts']);
  });
});
