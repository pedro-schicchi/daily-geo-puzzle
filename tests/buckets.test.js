// Classic mode's buckets: every category's, and the rules on made-up data.
import { describe, it, expect } from 'vitest';
import { COUNTRIES } from '../data/countries.js';
import { CATEGORIES } from '../src/categories.js';
import { buildBuckets, bucketsOf, bucketOf, percentileEdges, rangeText, BUCKET_COUNT, MIN_SHARE, MAX_SHARE } from '../src/buckets.js';
import { parseGuess } from '../src/hard.js';

const plain = { key: 'x', format: (v) => String(v), slider: { min: 0, max: 100, scale: 'linear' }, base: 1 };

describe('every category', () => {
  for (const cat of CATEGORIES) {
    it(`${cat.key}: 10 rising, readable buckets that every country falls in exactly once`, () => {
      const b = bucketsOf(cat);
      const values = COUNTRIES.map((c) => c[cat.key]).filter(Number.isFinite);
      expect(b.edges).toHaveLength(BUCKET_COUNT - 1);
      expect(b.labels).toHaveLength(BUCKET_COUNT);
      b.edges.slice(1).forEach((e, i) => expect(e).toBeGreaterThan(b.edges[i]));
      // What the player reads is exactly what scores.
      for (const e of b.edges) expect(parseGuess(cat, cat.format(e))).toBeCloseTo(e, 9);
      const counts = Array(BUCKET_COUNT).fill(0);
      for (const v of values) counts[bucketOf(b, v)]++;
      expect(counts.reduce((a, c) => a + c, 0)).toBe(values.length);
      if (b.kind === 'percentile') {
        for (const c of counts) {
          expect(c).toBeGreaterThanOrEqual(Math.ceil(MIN_SHARE * values.length - 1e-9));
          expect(c).toBeLessThanOrEqual(Math.floor(MAX_SHARE * values.length + 1e-9));
        }
        expect(b.labels[0]).toMatch(/^Below /);
        expect(b.labels[BUCKET_COUNT - 1]).toMatch(/ or more$/);
      }
    });
  }
});

describe('bucketOf', () => {
  const b = { edges: [10, 20, 30, 40, 50, 60, 70, 80, 90] };
  it('puts a value on an edge in the upper bucket', () => {
    expect(bucketOf(b, 9.99)).toBe(0);
    expect(bucketOf(b, 10)).toBe(1);
    expect(bucketOf(b, 90)).toBe(9);
  });
  it('sends anything past the ends to the first and last buckets', () => {
    expect(bucketOf(b, -5)).toBe(0);
    expect(bucketOf(b, 1e9)).toBe(9);
  });
});

describe('percentile edges', () => {
  const hundred = Array.from({ length: 100 }, (_, i) => i + 0.5);
  it('rounds to the coarsest numbers that keep each bucket at 7–13%', () => {
    expect(percentileEdges(plain, hundred)).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90]);
  });
  it('never splits countries with equal values', () => {
    const values = [...Array(30).fill(5), ...hundred.slice(30)];
    // 30% share one value: no edge can cut them into 7–13% buckets.
    expect(percentileEdges(plain, values)).toBeNull();
    expect(() => buildBuckets(plain, values)).toThrow(/even/);
  });
  it('uses finer edges when coarse ones would make a bucket too big or small', () => {
    const values = Array.from({ length: 100 }, (_, i) => 1 + i / 1000); // 1.000 .. 1.099
    const edges = percentileEdges(plain, values);
    expect(edges).not.toBeNull();
    expect(edges.every((e) => Number(e.toPrecision(3)) === e)).toBe(true);
  });
  it('labels the ends without outer limits', () => {
    const b = buildBuckets(plain, hundred);
    expect(b.labels[0]).toBe('Below 10');
    expect(b.labels[1]).toBe('10–20');
    expect(b.labels[9]).toBe('90 or more');
  });
});

describe('even buckets', () => {
  it('splits the scale into 10 equal steps, the top one including the maximum', () => {
    const b = buildBuckets(plain, [], 'even');
    expect(b.edges).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90]);
    expect(b.labels[0]).toBe('0–10');
    expect(b.labels[9]).toBe('90–100');
    expect(bucketOf(b, 100)).toBe(9);
  });
  it('can use a narrower scale', () => {
    const b = buildBuckets({ ...plain, bucketScale: { min: 50, max: 100 } }, [], 'even');
    expect(b.edges).toEqual([55, 60, 65, 70, 75, 80, 85, 90, 95]);
  });
});

describe('range labels', () => {
  it('say a shared unit once', () => {
    expect(rangeText('62.0 yrs', '66.0 yrs')).toBe('62.0–66.0 yrs');
    expect(rangeText('$12 B', '$34 B')).toBe('$12–$34 B');
    expect(rangeText('50k km²', '80k km²')).toBe('50k–80k km²');
    expect(rangeText('2%', '4%')).toBe('2–4%');
    expect(rangeText('600k km²', '1.00 M km²')).toBe('600k km²–1.00 M km²');
    expect(rangeText('$600 B', '$2.0 T')).toBe('$600 B–$2.0 T');
    expect(rangeText('1.30', '1.44')).toBe('1.30–1.44');
  });
});
