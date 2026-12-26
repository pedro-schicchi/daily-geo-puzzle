import { describe, it, expect } from 'vitest';
import { scoringRows, bandRanges, rulesHtml } from '../src/rules.js';
import { TEST_RULES } from './rules-fixture.js';
import { formatCountdown, modeCardStatus } from '../src/ui-home.js';

describe('rules text', () => {
  it('builds the scoring table from the slider table (spec section 6)', () => {
    expect(scoringRows().map((r) => [r.award, r.within, r.band])).toEqual([
      [10, '0.75%', 'great'], [9, '1.75%', 'great'], [8, '3%', 'great'], [7, '4.5%', 'close'], [6, '6%', 'close'],
      [5, '8%', 'close'], [4, '10%', 'close'], [3, '12.5%', 'miss'], [2, '16%', 'miss'], [1, '22%', 'miss'],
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
    expect(html).toContain('Right range: <b>10 points</b>. One range off: <b>8</b>. Two off: <b>5</b>. Three off: <b>1</b>. Further: 0.');
    expect(html).not.toMatch(/Classic: put|ranking game/);
  });
  it('states the order bonus only for modes that have one', () => {
    const bonusRules = (n) => (html) => html.match(/<b>Right order:<\/b>/g)?.length ?? 0;
    const count = bonusRules();
    expect(count(rulesHtml({ countries: 4, rounds: 3 }))).toBe(1); // Classic only: the made-up Hard bonus is 0
    const both = { ...TEST_RULES, hard: { ...TEST_RULES.hard, orderBonus: 2 } };
    expect(count(rulesHtml({ countries: 4, rounds: 3 }, both))).toBe(2);
    expect(rulesHtml({ countries: 4, rounds: 3 }, both)).toContain('earns <b>+2</b>');
    const none = { ...both, classic: { ...both.classic, orderBonus: 0 }, hard: { ...both.hard, orderBonus: 0 } };
    expect(count(rulesHtml({ countries: 4, rounds: 3 }, none))).toBe(0);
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
