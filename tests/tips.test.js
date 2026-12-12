import { describe, it, expect } from 'vitest';
import { CATEGORIES } from '../src/categories.js';
import { COUNTRIES } from '../data/countries.js';
import { pickPuzzle } from '../src/daily.js';
import { usableAnchors, chooseAnchor, tipText, tipParts, scalePosition, DEFAULT_ANCHORS } from '../src/tips.js';

const cat = (key) => CATEGORIES.find((c) => c.key === key);
const anchor = (name, value) => ({ iso2: name.slice(0, 2).toUpperCase(), name, value });
const pool = [
  { iso2: 'DE', name: 'Germany', population: 83.5, fertilityRate: 1.36 },
  { iso2: 'NL', name: 'Netherlands', population: 18.1, fertilityRate: 1.43 },
  { iso2: 'IN', name: 'India', population: 1460, fertilityRate: 1.96 },
  { iso2: 'NG', name: 'Nigeria', population: 238, fertilityRate: 4.38 },
  { iso2: 'CH', name: 'Switzerland', population: 9.09 }, // no fertility data
];
const names = (list) => list.map((a) => a.name);

describe('usableAnchors', () => {
  it('skips anchors without data for the category', () => {
    expect(names(usableAnchors(cat('fertilityRate'), pool))).toEqual(['India', 'Germany', 'Nigeria', 'Netherlands']);
  });
  it('never uses a country in today\'s puzzle', () => {
    expect(names(usableAnchors(cat('population'), pool, ['DE', 'ng']))).toEqual(['India', 'Netherlands', 'Switzerland']);
  });
  it('skips zero values where a ratio is needed', () => {
    const zero = [{ iso2: 'DE', name: 'Germany', militarySpending: 0 }, { iso2: 'FR', name: 'France', militarySpending: 2 }];
    expect(names(usableAnchors(cat('militarySpending'), zero))).toEqual(['France']);
  });
  it('lets a category bring its own list', () => {
    expect(names(usableAnchors({ ...cat('population'), tipAnchors: ['CH'] }, pool))).toEqual(['Switzerland']);
  });
});

describe('chooseAnchor', () => {
  it('picks the nearest on a log scale, not by plain difference', () => {
    const anchors = usableAnchors(cat('population'), pool);
    // 40 M: 43 from Germany and 22 from the Netherlands, but nearer Germany on the log slider.
    expect(chooseAnchor(cat('population'), 40, anchors).name).toBe('Germany');
    expect(chooseAnchor(cat('population'), 12, anchors).name).toBe('Switzerland');
  });
  it('picks the nearest on a linear scale', () => {
    const anchors = usableAnchors(cat('fertilityRate'), pool);
    expect(chooseAnchor(cat('fertilityRate'), 1.38, anchors).name).toBe('Germany');
    expect(chooseAnchor(cat('fertilityRate'), 3.5, anchors).name).toBe('Nigeria');
  });
  it('keeps the current anchor near a boundary, then switches once clearly nearer', () => {
    const c = cat('fertilityRate');
    const anchors = usableAnchors(c, pool);
    const mid = (1.96 + 4.38) / 2; // the boundary between India and Nigeria
    expect(chooseAnchor(c, mid + 0.05, anchors).name).toBe('Nigeria'); // fresh: plain nearest
    expect(chooseAnchor(c, mid + 0.05, anchors, 'IN').name).toBe('India'); // no flicker
    expect(chooseAnchor(c, mid - 0.05, anchors, 'NG').name).toBe('Nigeria');
    expect(chooseAnchor(c, mid + 0.3, anchors, 'IN').name).toBe('Nigeria'); // clearly nearer
  });
  it('is null when there is nothing to compare with', () => {
    expect(chooseAnchor(cat('population'), 10, [])).toBeNull();
  });
  it('places values on the slider\'s own scale', () => {
    expect(scalePosition(cat('population'), 1)).toBe(0);
    expect(scalePosition(cat('population'), 2000)).toBeCloseTo(1);
    expect(scalePosition(cat('fertilityRate'), 3.5)).toBeCloseTo(0.5);
  });
});

describe('tipText: relative categories', () => {
  const pop = cat('population');
  const de = anchor('Germany', 100);
  it('says N× from 1.5 up, to one significant figure', () => {
    expect(tipText(pop, 150, de)).toBe('150 M ≈ 2× Germany');
    expect(tipText(pop, 260, de)).toBe('260 M ≈ 3× Germany');
    expect(tipText(pop, 1, anchor('Malta', 0.034))).toBe('1 M ≈ 30× Malta');
    expect(tipText(pop, 1460, anchor('Malta', 0.5))).toBe('1.46 B ≈ 3,000× Malta');
  });
  it('says just the country from 0.9 to 1.1', () => {
    expect(tipText(pop, 90, de)).toBe('90 M ≈ Germany');
    expect(tipText(pop, 110, de)).toBe('110 M ≈ Germany');
  });
  it('says 0.7× or 1.3× between 0.5 and 1.5', () => {
    expect(tipText(pop, 70, de)).toBe('70 M ≈ 0.7× Germany');
    expect(tipText(pop, 130, de)).toBe('130 M ≈ 1.3× Germany');
    expect(tipText(pop, 50, de)).toBe('50 M ≈ 0.5× Germany');
  });
  it('says a fraction below 0.5', () => {
    expect(tipText(pop, 49, de)).toBe('49 M ≈ ½ of Germany');
    expect(tipText(pop, 33, de)).toBe('33 M ≈ ⅓ of Germany');
    expect(tipText(pop, 25, de)).toBe('25 M ≈ ¼ of Germany');
    expect(tipText(pop, 20, de)).toBe('20 M ≈ ⅕ of Germany');
    expect(tipText(pop, 17, de)).toBe('17 M ≈ ⅙ of Germany');
    expect(tipText(pop, 5, de)).toBe('5 M ≈ 1/20 of Germany');
    expect(tipText(pop, 1, de)).toBe('1 M ≈ 1/100 of Germany');
  });
  it('bolds only the comparison', () => {
    expect(tipParts(pop, 17, anchor('Germany', 83.5))).toEqual({ lead: '17 M ≈', comparison: '⅕ of Germany' });
  });
});

describe('tipText: points and years categories', () => {
  it('says the difference in whole points', () => {
    expect(tipText(cat('forestCover'), 36, anchor('Germany', 32.8))).toBe('36% is 3 points above Germany');
    expect(tipText(cat('forestCover'), 31.5, anchor('Germany', 32.8))).toBe('31.5% is 1 point below Germany');
  });
  it('says the difference in whole years', () => {
    expect(tipText(cat('lifeExpectancy'), 76, anchor('Japan', 84))).toBe('76.0 yrs is 8 years below Japan');
    expect(tipText(cat('lifeExpectancy'), 85, anchor('Japan', 84))).toBe('85.0 yrs is 1 year above Japan');
  });
  it('says "about … level" within half a unit', () => {
    expect(tipText(cat('lifeExpectancy'), 84.3, anchor('Japan', 84))).toBe("84.3 yrs is about Japan's level");
    expect(tipText(cat('forestCover'), 32.5, anchor('Germany', 32.8))).toBe("32.5% is about Germany's level");
  });
});

describe('anchor coverage', () => {
  it('has all 17 categories', () => {
    expect(CATEGORIES).toHaveLength(17);
  });
  it.each(CATEGORIES.map((c) => [c.key, c]))('%s has at least 6 usable anchors', (key, c) => {
    expect(usableAnchors(c, COUNTRIES).length).toBeGreaterThanOrEqual(6);
  });
  it('keeps at least 6 on every day of the first two years, after removing that day\'s countries', () => {
    for (let n = 1; n <= 730; n++) {
      const p = pickPuzzle(COUNTRIES, CATEGORIES, n, { countryCount: 4, categoryCount: 3 });
      const today = [...p.classic, ...p.hard].map((c) => c.iso2);
      for (const c of p.categories) {
        const anchors = usableAnchors(c, COUNTRIES, today);
        expect(anchors.length, `#${n} ${c.key}`).toBeGreaterThanOrEqual(6);
        expect(anchors.some((a) => today.includes(a.iso2)), `#${n} ${c.key}`).toBe(false);
      }
    }
  });
  it('every default anchor is in the country pool', () => {
    expect(DEFAULT_ANCHORS.filter((iso2) => !COUNTRIES.some((c) => c.iso2 === iso2))).toEqual([]);
  });
});
