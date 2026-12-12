import { describe, it, expect } from 'vitest';
import { goatMood, roundLine, roundAnnouncement, listNames, isStreakMilestone, MOOD_TITLES } from '../src/goat.js';
import { countUpValue, confettiVectors } from '../src/reveal.js';

describe('goatMood (spec section 8)', () => {
  it('is spot-on from 85% of the max', () => {
    expect(goatMood(12, 12)).toBe('spot-on');
    expect(goatMood(34, 40)).toBe('spot-on');
    expect(goatMood(102, 120)).toBe('spot-on');
  });
  it('is close from 50% to 84%', () => {
    expect(goatMood(10, 12)).toBe('close');
    expect(goatMood(33, 40)).toBe('close');
    expect(goatMood(60, 120)).toBe('close');
  });
  it('is miss under 50%', () => {
    expect(goatMood(59, 120)).toBe('miss');
    expect(goatMood(0, 12)).toBe('miss');
  });
  it('has a results title for every mood', () => {
    expect(MOOD_TITLES[goatMood(70, 120)]).toBe('Good climb!');
  });
});

describe('Topo lines', () => {
  it('lists names in plain English', () => {
    expect(listNames([])).toBe('');
    expect(listNames(['Peru'])).toBe('Peru');
    expect(listNames(['Peru', 'Chad'])).toBe('Peru and Chad');
    expect(listNames(['Peru', 'Chad', 'Fiji'])).toBe('Peru, Chad and Fiji');
  });
  it('mentions spot-on countries', () => {
    expect(roundLine('close', ['Malaysia'])).toBe('Good climb! Malaysia spot on.');
    expect(roundLine('close', [])).toBe('Good climb!');
    expect(roundLine('spot-on', ['A', 'B'])).toBe('Flag planted. Summit!');
  });
  it('announces a round for the live region', () => {
    expect(roundAnnouncement(0, { points: 22, max: 40 }, ['Malaysia'])).toBe('Round 1: 22 of 40. Malaysia spot on.');
    expect(roundAnnouncement(2, { points: 3, max: 12 }, [])).toBe('Round 3: 3 of 12.');
  });
});

describe('isStreakMilestone', () => {
  it('marks 3, 7, 14, 30, 50, 100, then every 100', () => {
    expect([1, 2, 3, 7, 14, 15, 30, 50, 99, 100, 150, 200].filter(isStreakMilestone)).toEqual([3, 7, 14, 30, 50, 100, 200]);
  });
});

describe('reveal helpers', () => {
  it('counts up from 0 to the score and stops there', () => {
    expect(countUpValue(22, 0)).toBe(0);
    expect(countUpValue(22, 1)).toBe(22);
    expect(countUpValue(22, 2)).toBe(22);
    expect(countUpValue(22, 0.5)).toBeGreaterThan(11); // eases out
  });
  it('bursts 12 triangles all around the goat', () => {
    const v = confettiVectors();
    expect(v).toHaveLength(12);
    expect(v.some((p) => p.dx < 0) && v.some((p) => p.dx > 0)).toBe(true);
  });
});
