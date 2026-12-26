import { describe, it, expect } from 'vitest';
import { simulateDays } from '../scripts/simulate-scoring.js';
import { useRules } from '../src/scoring.js';
import { SCORING } from '../src/scoring-config.js';

// Simulates the live points: the newest version.
useRules(SCORING.at(-1));

// Simulated players over 2,000 real days (scripts/simulate-scoring.js): they misjudge a country's
// place in the ranking, a decent player by about 18 places of 190.
describe('Hard mode difficulty (simulated players)', () => {
  const days = simulateDays({ days: 2000 });
  it('gives a decent player about 70–80 of 120', () => {
    expect(days.decent.average).toBeGreaterThanOrEqual(70);
    expect(days.decent.average).toBeLessThanOrEqual(80);
  });
  it('lets a nerd pass 100 on a good day, but keeps a perfect 120 out of reach', () => {
    expect(days.nerd.best).toBeGreaterThanOrEqual(100);
    expect(days.nerd.best).toBeLessThan(120);
  });
  it('still tells the players apart', () => {
    expect(days.nerd.average).toBeGreaterThan(days.decent.average + 10);
    expect(days.decent.average).toBeGreaterThan(days.casual.average + 10);
  });
});
