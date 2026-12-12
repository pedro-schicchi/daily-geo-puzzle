// Comparison tips for Hard mode (spec 5.6): the line under a slider says what the current
// guess means, e.g. "17 M ≈ ⅕ of Germany". Display only: never part of scoring, and never
// reads the answer of the row it's in (today's countries can't be anchors at all).

import { measureOf } from './hard.js';

/** Well-known countries to compare against, by iso2. A category may set `tipAnchors` instead. */
export const DEFAULT_ANCHORS = ['US', 'CN', 'IN', 'BR', 'RU', 'JP', 'DE', 'GB', 'FR', 'IT', 'ES', 'MX', 'CA', 'AU', 'NG', 'EG', 'ZA', 'NL', 'CH'];

/** Share of the gap between two anchors the guess must pass before the tip switches (no flicker). */
export const SWITCH_MARGIN = 0.15;

/** Where a value sits on the category's slider scale (0..1 inside the range, not clamped). */
export function scalePosition(category, value) {
  const { min, max, scale } = category.slider;
  if (scale === 'log') return value > 0 ? Math.log(value / min) / Math.log(max / min) : null;
  return (value - min) / (max - min);
}

/**
 * The anchors a category's tips may use: its list (or the default), minus countries without
 * data for it, minus every country in today's puzzle.
 *   pool: all countries; exclude: iso2 codes of today's Classic and Hard countries
 * Returns [{ iso2, name, value, position }].
 */
export function usableAnchors(category, pool, exclude = []) {
  const banned = new Set(exclude.map((c) => c.toUpperCase()));
  const relative = measureOf(category) === 'relative';
  return (category.tipAnchors ?? DEFAULT_ANCHORS)
    .filter((iso2) => !banned.has(iso2))
    .map((iso2) => pool.find((c) => c.iso2 === iso2))
    .filter((c) => c && Number.isFinite(c[category.key]) && !(relative && c[category.key] <= 0))
    .map((c) => ({ iso2: c.iso2, name: c.name, value: c[category.key], position: scalePosition(category, c[category.key]) }))
    .filter((a) => a.position != null);
}

/**
 * The anchor nearest the guess on the slider's own scale. `current` (an iso2) is kept until
 * another anchor is nearer by more than SWITCH_MARGIN of the gap between the two, so the
 * name doesn't flicker while dragging across a boundary.
 */
export function chooseAnchor(category, guess, anchors, current = null) {
  if (!anchors.length) return null;
  const at = scalePosition(category, guess) ?? 0;
  const distance = (a) => Math.abs(a.position - at);
  const nearest = anchors.reduce((best, a) => (distance(a) < distance(best) ? a : best));
  const kept = anchors.find((a) => a.iso2 === current);
  if (!kept || kept === nearest) return nearest;
  const gap = Math.abs(kept.position - nearest.position);
  return distance(nearest) < distance(kept) - SWITCH_MARGIN * gap ? nearest : kept;
}

/** One significant figure: 0.34 -> 0.3, 27 -> 30, 1.5 -> 2. */
function oneFigure(x) {
  return Number(x.toPrecision(1));
}

const FRACTIONS = { 2: '½', 3: '⅓', 4: '¼', 5: '⅕', 6: '⅙' };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * The tip as two parts: the guess in the category's format with its joiner, and the
 * comparison (bold on screen). { lead: "17 M ≈", comparison: "⅕ of Germany" }.
 */
export function tipParts(category, guess, anchor) {
  const value = category.format(guess);
  const name = anchor.name;
  const measure = measureOf(category);

  if (measure !== 'relative') {
    const diff = Math.round(guess - anchor.value);
    const unit = measure === 'years' ? 'year' : 'point';
    if (Math.abs(guess - anchor.value) < 0.5 || diff === 0) return { lead: `${value} is`, comparison: `about ${name}'s level` };
    return { lead: `${value} is`, comparison: `${plural(Math.abs(diff), unit)} ${diff > 0 ? 'above' : 'below'} ${name}` };
  }

  const ratio = guess / anchor.value;
  let comparison;
  if (ratio >= 1.5) comparison = `${oneFigure(ratio).toLocaleString('en-US')}× ${name}`;
  else if (ratio >= 0.9 && ratio <= 1.1) comparison = name;
  else if (ratio >= 0.5) {
    const r = Math.round(ratio * 10) / 10;
    comparison = r === 1 ? name : `${r}× ${name}`;
  } else if (ratio <= 0) comparison = `0× ${name}`;
  else {
    const n = Math.round(1 / ratio);
    comparison = FRACTIONS[n] ? `${FRACTIONS[n]} of ${name}` : `1/${oneFigure(n).toLocaleString('en-US')} of ${name}`;
  }
  return { lead: `${value} ≈`, comparison };
}

/** The whole tip as plain text: "17 M ≈ ⅕ of Germany", "45% is 3 points above Germany". */
export function tipText(category, guess, anchor) {
  const { lead, comparison } = tipParts(category, guess, anchor);
  return `${lead} ${comparison}`;
}
