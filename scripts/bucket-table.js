// Prints every category's Classic buckets: kind, edges, labels and countries per bucket.
// npm run buckets   (also tries percentile buckets on even categories, and flags crowded buckets)

import { COUNTRIES } from '../data/countries.js';
import { CATEGORIES } from '../src/categories.js';
import { buildBuckets, bucketOf, BUCKET_COUNT } from '../src/buckets.js';

const CROWDED = 0.4; // a bucket holding more than this share of countries is flagged

for (const cat of CATEGORIES) {
  const values = COUNTRIES.map((c) => c[cat.key]).filter(Number.isFinite);
  let b;
  try {
    b = buildBuckets(cat, values);
  } catch (e) {
    console.log(`\n${cat.label} (${cat.key}): ${e.message}`);
    b = buildBuckets(cat, values, 'even');
  }
  const counts = Array(BUCKET_COUNT).fill(0);
  for (const v of values) counts[bucketOf(b, v)]++;
  const shares = counts.map((c) => Math.round((100 * c) / values.length));
  const flag = counts.some((c) => c > CROWDED * values.length) ? '  FLAG: one bucket over 40%' : '';
  console.log(`\n${cat.label} (${cat.key}) | ${b.kind} | ${values.length} countries${flag}`);
  b.labels.forEach((label, i) => console.log(`  ${String(i + 1).padStart(2)}  ${label.padEnd(26)} ${String(counts[i]).padStart(3)}  ${shares[i]}%`));
}
