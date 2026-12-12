import { describe, it, expect } from 'vitest';
import { scoringRows, bandRanges, rulesHtml } from '../src/rules.js';
import { formatCountdown, modeCardStatus } from '../src/ui-home.js';

describe('rules text', () => {
  it('builds the scoring table from the default tiers (spec section 6)', () => {
    expect(scoringRows().map((r) => [r.award, r.within.relative, r.within.points, r.within.years, r.band])).toEqual([
      [10, '2%', '1', '0.5', 'great'], [9, '5%', '2', '1', 'great'], [8, '10%', '4', '2', 'great'],
      [6, '20%', '7', '3', 'close'], [4, '35%', '10', '5', 'close'],
      [2, '60%', '15', '8', 'miss'], [1, '100%', '25', '12', 'miss'],
    ]);
  });
  it('names the band ranges by points', () => {
    expect(bandRanges()).toEqual(['8–10', '4–7', '0–3']);
  });
  it('states the day\'s maximums', () => {
    const html = rulesHtml({ countries: 4, rounds: 3 });
    expect(html).toContain('Up to 12 a round, 36 a day.');
    expect(html).toContain('Up to 40 a round, 120 a day.');
    expect(html).toContain('Right spot: <b>3 points</b>. One place off: <b>1 point</b>.');
  });
});

describe('home helpers', () => {
  it('formats the countdown', () => {
    expect(formatCountdown((5 * 3600 + 12 * 60 + 33) * 1000 + 400)).toBe('05:12:33');
    expect(formatCountdown(-5)).toBe('00:00:00');
  });
  it('describes each mode card from its saved game', () => {
    const info = { title: 'Guess the real numbers', max: 120, round: 2, rounds: 3 };
    expect(modeCardStatus(null, info)).toEqual({ status: 'new', note: 'Guess the real numbers · up to 120' });
    expect(modeCardStatus({ status: 'playing', locked: [] }, info).status).toBe('new');
    expect(modeCardStatus({ status: 'playing', locked: ['gdp'] }, info)).toEqual({ status: 'playing', note: 'Round 2 of 3 · Guess the real numbers' });
    expect(modeCardStatus({ status: 'done', score: 70 }, info)).toEqual({ status: 'done', note: 'Done · 70/120' });
  });
});
