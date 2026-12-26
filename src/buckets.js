// Classic mode's ranges ("buckets"): each category's scale cut into 10 stops. Pure logic, no DOM.
//
// Two kinds, set per category (`buckets` in categories.js):
//   percentile: each bucket holds about 10% of the countries with data (the same pool Hard's
//               percentile scoring ranks, percentiles.js). The first reads "Below X", the last
//               "X or more", so neither gives away the smallest or largest country.
//   even:       for categories whose values clump: 10 equal steps across a fixed scale (0–10%,
//               10–20%, ...). Buckets may be empty.
// Edges are rounded so they read well ("$12 B", not "$11.87 B") and so the category's own
// format() shows them exactly: the label, the scoring and the reveal all use the same edges.
// A value on an edge belongs to the bucket above it.

import { COUNTRIES } from '../data/countries.js';
import { parseGuess } from './hard.js';

export const BUCKET_COUNT = 10;
// A percentile bucket may hold this share of the countries, after rounding its edges.
export const MIN_SHARE = 0.07;
export const MAX_SHARE = 0.13;

// Readable mantissas, coarsest first. An edge uses the coarsest level that keeps every bucket
// within MIN_SHARE..MAX_SHARE; the last level is 3 significant figures.
const LEVELS = [
  [1, 2, 5],
  [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8],
  Array.from({ length: 90 }, (_, i) => 1 + i / 10), // 2 significant figures
  Array.from({ length: 900 }, (_, i) => 1 + i / 100), // 3 significant figures
];

const tidy = (x) => Number(x.toPrecision(12)); // 0.1 * 3 is 0.30000000000000004

/** True when format() prints the edge exactly, so what the player reads is what scores. */
function showsExactly(category, edge) {
  const read = parseGuess(category, category.format(edge));
  return read != null && Math.abs(read - edge) <= Math.abs(edge) * 1e-9;
}

/** Readable numbers between lo and hi (inclusive) at one level of LEVELS. */
function niceBetween(lo, hi, level) {
  if (!(hi > 0)) return [];
  const out = [];
  const start = Math.floor(Math.log10(Math.max(lo, hi * 1e-6)));
  for (let e = start; e <= Math.ceil(Math.log10(hi)); e++) {
    for (const m of LEVELS[level]) {
      const v = tidy(m * 10 ** e);
      if (v >= lo && v <= hi && v > 0) out.push(v);
    }
  }
  return out;
}

/** Number of values below x (sorted ascending): the countries in the buckets under edge x. */
function countBelow(sorted, x) {
  let [lo, hi] = [0, sorted.length];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Percentile edges: 9 rounded numbers cutting the sorted values into 10 buckets of
 * MIN_SHARE..MAX_SHARE each, as coarse as that allows. null when no readable edges can
 * (heavy ties, or too few countries): such a category needs even buckets.
 */
export function percentileEdges(category, values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  const n = sorted.length;
  const [least, most] = [Math.ceil(MIN_SHARE * n - 1e-9), Math.floor(MAX_SHARE * n + 1e-9)];
  if (n < BUCKET_COUNT || least > most) return null;

  // Candidates per edge: readable numbers whose cut lands within reach of the edge's decile.
  const candidates = [];
  for (let k = 1; k < BUCKET_COUNT; k++) {
    const [fromCount, toCount] = [Math.max(k * least, n - (BUCKET_COUNT - k) * most), Math.min(k * most, n - (BUCKET_COUNT - k) * least)];
    if (fromCount > toCount) return null;
    // An edge cutting off exactly c countries lies in (sorted[c-1], sorted[c]].
    const lo = fromCount === 0 ? 0 : sorted[fromCount - 1];
    const hi = sorted[Math.min(n - 1, toCount)];
    const byValue = new Map();
    LEVELS.forEach((_, level) => {
      for (const v of niceBetween(lo, hi, level)) {
        if (byValue.has(v) || !showsExactly(category, v)) continue;
        const count = countBelow(sorted, v);
        if (count >= fromCount && count <= toCount) byValue.set(v, { value: v, level, count, miss: Math.abs(count - (k * n) / BUCKET_COUNT) });
      }
    });
    candidates.push([...byValue.values()]);
  }

  // Cheapest path: fewest digits overall (sum of levels), then closest to the deciles.
  const cost = (c) => c.level * 1000 + c.miss;
  let paths = candidates[0].filter((c) => c.count >= least && c.count <= most).map((c) => ({ cost: cost(c), edges: [c] }));
  for (let k = 1; k < candidates.length; k++) {
    paths = candidates[k].map((c) => {
      let best = null;
      for (const p of paths) {
        const size = c.count - p.edges[p.edges.length - 1].count;
        if (size < least || size > most) continue;
        if (!best || p.cost < best.cost) best = p;
      }
      return best && { cost: best.cost + cost(c), edges: [...best.edges, c] };
    }).filter(Boolean);
  }
  const done = paths.filter((p) => {
    const top = n - p.edges[p.edges.length - 1].count;
    return top >= least && top <= most;
  });
  if (!done.length) return null;
  return done.reduce((a, b) => (b.cost < a.cost ? b : a)).edges.map((c) => c.value);
}

/** The fixed scale of an even category: scoring.measure 'points' on 0–100 runs 0..100; otherwise the slider's. */
export function evenScale(category) {
  const { min, max } = category.bucketScale ?? category.slider;
  return { min, max };
}

/** Even edges: 9 equal steps inside the scale (0–100 gives 10, 20, ..., 90). */
export function evenEdges(category) {
  const { min, max } = evenScale(category);
  return Array.from({ length: BUCKET_COUNT - 1 }, (_, i) => tidy(min + ((i + 1) * (max - min)) / BUCKET_COUNT));
}

/**
 * A category's buckets from a list of values:
 *   { kind, edges: [9 numbers, rising], min, max, labels: [10 strings] }
 * min / max are the even scale's ends (null for percentile buckets, which have no outer limits).
 * kind defaults to the category's `buckets` setting ('percentile' when it has none).
 * Throws when percentile edges can't be built: the category should use even buckets.
 */
export function buildBuckets(category, values, kind = category.buckets ?? 'percentile') {
  const fmt = category.format;
  if (kind === 'even') {
    const edges = evenEdges(category);
    const { min, max } = evenScale(category);
    const ends = [min, ...edges, max];
    return { kind, edges, min, max, labels: ends.slice(0, -1).map((lo, i) => rangeText(fmt(lo), fmt(ends[i + 1]))) };
  }
  const edges = percentileEdges(category, values);
  if (!edges) throw new Error(`${category.key}: no readable percentile buckets; use buckets: 'even'`);
  const labels = [`Below ${fmt(edges[0])}`, ...edges.slice(1).map((hi, i) => rangeText(fmt(edges[i]), fmt(hi))), `${fmt(edges[edges.length - 1])} or more`];
  return { kind, edges, min: null, max: null, labels };
}

/** What follows a formatted number: " M", "k km²", "%", " per 100k" ("" when nothing does). */
export const unitOf = (text) => text.match(/^[^\d]*[\d.,]+(.*)$/)?.[1] ?? '';

/** "62.0–66.0 yrs", "$12–$34 B", "50k–80k km²", "600k km²–1.00 M km²": the unit once when both ends share it. */
export function rangeText(from, to) {
  const unit = unitOf(from);
  if (!unit || unit !== unitOf(to)) return `${from}–${to}`;
  const shared = unit.startsWith('k') ? unit.slice(1) : unit; // "50k–80k km²": a bare "50" would read as 50 km²
  return `${shared ? from.slice(0, -shared.length) : from}–${to}`;
}

const cache = new WeakMap();

/** The category's buckets over the whole country pool, built on first use. */
export function bucketsOf(category) {
  if (!cache.has(category)) cache.set(category, buildBuckets(category, COUNTRIES.map((c) => c[category.key])));
  return cache.get(category);
}

/** Which bucket (0..9) a value falls in. On an edge: the upper one. Outside an even scale: the nearest end. */
export function bucketOf(buckets, value) {
  return countBelow(buckets.edges, value + 0) + buckets.edges.filter((e) => e === value).length;
}
