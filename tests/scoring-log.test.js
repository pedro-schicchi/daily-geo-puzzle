// docs/scoring-log.md has to say what src/categories.js does: one check per category.
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { CATEGORIES } from '../src/categories.js';
import { tiersOf } from '../src/hard.js';
import { logHeading } from '../scripts/calibrate.js';
import { useRules } from '../src/scoring.js';
import { bucketsOf } from '../src/buckets.js';
import { SCORING } from '../src/scoring-config.js';

// The log describes the live points: the newest version.
useRules(SCORING.at(-1));

const log = readFileSync(new URL('../docs/scoring-log.md', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const entries = log.split(/^(?=### )/m).slice(1);

describe('scoring log', () => {
  it('has one entry per category and no others', () => {
    expect(entries.map((e) => e.match(/\(`(\w+)`\)/)?.[1]).sort()).toEqual(CATEGORIES.map((c) => c.key).sort());
  });

  for (const cat of CATEGORIES) {
    it(`${cat.key}: the config matches the log`, () => {
      const entry = entries.find((e) => e.includes(`(\`${cat.key}\`)`)) ?? '';
      const [title] = entry.split('\n');
      expect(title.replace(/ \| \d{4}-\d{2}-\d{2}$/, '')).toBe(logHeading(cat));
      expect(JSON.parse(entry.match(/^Tiers: (.*)$/m)[1])).toEqual(tiersOf(cat));
      expect(entry).toMatch(/^Changed: \d{4}-\d{2}-\d{2} \S/m);
      expect(cat.scoring?.rationale, 'rationale').toBeTruthy();
      // Classic's ranges move with the data: a refresh must update this line (npm run buckets).
      const b = bucketsOf(cat);
      expect(entry.match(/^Classic buckets: (.*?); edges (.*?);/m)?.slice(1)).toEqual([b.kind, b.edges.map((e) => cat.format(e)).join(', ')]);
    });
  }
});
