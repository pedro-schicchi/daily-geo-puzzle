import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { flagEmoji } from '../src/flags.js';
import { COUNTRIES } from '../data/countries.js';

describe('flags', () => {
  it('builds the emoji flag from the ISO alpha-2 code', () => {
    expect(flagEmoji('BR')).toBe('🇧🇷');
    expect(flagEmoji('gb')).toBe('🇬🇧');
  });

  it('gives nothing for codes that are not two letters', () => {
    for (const bad of ['', 'BRA', '1A', null, undefined]) expect(flagEmoji(bad), String(bad)).toBe('');
  });

  it('has an ISO alpha-2 code and an SVG fallback for every country in the pool', () => {
    for (const c of COUNTRIES) {
      expect(c.iso2, c.name).toMatch(/^[A-Z]{2}$/);
      expect(existsSync(`node_modules/flag-icons/flags/4x3/${c.iso2.toLowerCase()}.svg`), c.name).toBe(true);
    }
  });
});
