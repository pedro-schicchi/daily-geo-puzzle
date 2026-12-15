import { describe, it, expect } from 'vitest';
import { CATEGORIES } from '../src/categories.js';
import { COUNTRIES } from '../data/countries.js';
import { pickPuzzle } from '../src/daily.js';
import { usableAnchors, tipAnchor, tipText, tipParts, scalePosition, DEFAULT_ANCHORS } from '../src/tips.js';

const cat = (key) => CATEGORIES.find((c) => c.key === key);
const anchor = (name, value) => ({ iso2: name.slice(0, 2).toUpperCase(), name, value });
const pool = [
  { iso2: 'DE', name: 'Germany', population: 83.5, fertilityRate: 1.36 },
  { iso2: 'NL', name: 'Netherlands', population: 18.1, fertilityRate: 1.43 },
  { iso2: 'CH', name: 'Switzerland', population: 9.09 }, // no fertility data
];
const names = (list) => list.map((x) => x.name);
const withAnchors = (key, tipAnchors) => ({ ...cat(key), tipAnchors });

describe('tipAnchor', () => {
  it('always compares with the first choice, whatever the guess', () => {
    expect(tipAnchor(withAnchors('population', ['DE', 'NL']), pool).name).toBe('Germany');
  });
  it('uses the backup when the first choice is in today\'s puzzle', () => {
    expect(tipAnchor(withAnchors('population', ['DE', 'NL']), pool, ['FR', 'de']).name).toBe('Netherlands');
  });
  it('uses the backup when the first choice has no data', () => {
    expect(tipAnchor(withAnchors('fertilityRate', ['CH', 'NL']), pool).name).toBe('Netherlands');
  });
  it('skips zero values where a ratio is needed', () => {
    const zero = [{ iso2: 'DE', name: 'Germany', militarySpending: 0 }, { iso2: 'FR', name: 'France', militarySpending: 2 }];
    expect(tipAnchor(withAnchors('militarySpending', ['DE', 'FR']), zero).name).toBe('France');
  });
  it('is null when neither can be used', () => {
    expect(tipAnchor(withAnchors('population', ['DE', 'NL']), pool, ['DE', 'NL'])).toBeNull();
  });
  it('lists both, first choice first', () => {
    expect(names(usableAnchors(withAnchors('population', ['NL', 'DE']), pool))).toEqual(['Netherlands', 'Germany']);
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

describe('each category\'s anchors', () => {
  it('has all 17 categories', () => {
    expect(CATEGORIES).toHaveLength(17);
  });
  it.each(CATEGORIES.map((c) => [c.key, c]))('%s has two usable anchors from the default list', (key, c) => {
    expect(c.tipAnchors).toHaveLength(2);
    expect(c.tipAnchors.every((iso2) => DEFAULT_ANCHORS.includes(iso2))).toBe(true);
    expect(usableAnchors(c, COUNTRIES)).toHaveLength(2);
  });
  it.each(CATEGORIES.map((c) => [c.key, c]))('%s compares with a country away from the slider\'s ends', (key, c) => {
    const { position } = tipAnchor(c, COUNTRIES);
    expect(position).toBeGreaterThan(0.2);
    expect(position).toBeLessThan(0.8);
  });
  it('never compares with one of the day\'s countries, and rarely has to go without', () => {
    let days = 0;
    let without = 0;
    for (let n = 1; n <= 730; n++) {
      const p = pickPuzzle(COUNTRIES, CATEGORIES, n, { countryCount: 4, categoryCount: 3 });
      const today = [...p.classic, ...p.hard].map((x) => x.iso2);
      for (const c of p.categories) {
        days += 1;
        const anchor = tipAnchor(c, COUNTRIES, today);
        if (!anchor) without += 1; // both are in today's puzzle: the line keeps the range
        else expect(today.includes(anchor.iso2), `#${n} ${c.key}`).toBe(false);
      }
    }
    expect(without / days).toBeLessThan(0.01);
  });
  it('every default anchor is in the country pool', () => {
    expect(DEFAULT_ANCHORS.filter((iso2) => !COUNTRIES.some((c) => c.iso2 === iso2))).toEqual([]);
  });
});
