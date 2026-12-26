// Reads src/scoring-config.js: which version of the points a puzzle uses, the colour bands, and
// checks that the file makes sense. Pure logic, no DOM.
//
// Every scoring function takes a version of the rules (one entry of SCORING) as its last,
// optional argument. Left out, it is the active version: the one main.js picked for the puzzle
// being played (useRules), or today's until then. Tests pass made-up versions instead.

import { SCORING } from './scoring-config.js';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** "YYYY-MM-DD" for a Date, in local time (the puzzle's date). Strings pass through. */
function dayOf(date) {
  if (typeof date === 'string') return date;
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The version of the rules for a puzzle date ("YYYY-MM-DD" or a Date): the last one started by then. */
export function rulesFor(puzzleDate, config = SCORING) {
  const day = dayOf(puzzleDate);
  return config.findLast((v) => v.from === null || v.from <= day) ?? config[0];
}

let active = null;

/** Sets the version every scoring function uses when it isn't given one (main.js, once). */
export function useRules(rules) {
  active = rules;
}

/** The version in use: set by useRules, otherwise today's. */
export function activeRules() {
  return active ?? rulesFor(new Date());
}

// ---------- Bands and maximums ----------

/** Colour bands by points per guess, best first: [{ band: 'great', minPoints }, ..., { band: 'miss', minPoints: 0 }]. */
export function bandsOf(rules = activeRules()) {
  return [
    { band: 'great', minPoints: rules.bands.green },
    { band: 'close', minPoints: rules.bands.orange },
    { band: 'miss', minPoints: 0 },
  ];
}

/** Colour band for a guess's points (or a round's average points per guess). */
export function band(points, rules = activeRules()) {
  return bandsOf(rules).find(({ minPoints }) => points >= minPoints).band;
}

/** "8–10", "4–7", "0–3": the points of each band, up to `best`. */
export function bandRanges(best, rules = activeRules()) {
  const bands = bandsOf(rules);
  return bands.map(({ minPoints }, i) => `${minPoints}–${i === 0 ? best : bands[i - 1].minPoints - 1}`);
}

/** The most one guess can score in Hard (its table's first row). */
export const hardBest = (rules = activeRules()) => rules.hard.tiers[0][1];

/** The most one country can score in Easy. */
export const easyBest = (rules = activeRules()) => rules.easy.pointsByPlacesOff[0] ?? 0;

/** The most one guess can score in Classic. */
export const classicBest = (rules = activeRules()) => rules.classic.pointsByBucketsOff[0] ?? 0;

/** A mode's order bonus per country (0: none). Easy has none. */
export const orderBonusOf = (mode, rules = activeRules()) => rules[mode]?.orderBonus ?? 0;

/**
 * The most a round of `countries` can score in a mode: every guess at its best plus every
 * country's order bonus, capped at the mode's roundMax.
 */
export function roundMaxOf(mode, countries, rules = activeRules()) {
  if (mode === 'easy') return countries * easyBest(rules);
  const best = mode === 'hard' ? hardBest(rules) : classicBest(rules);
  return Math.min(rules[mode].roundMax, countries * (best + orderBonusOf(mode, rules)));
}

// ---------- Validation ----------

const isWhole = (x) => Number.isInteger(x) && x >= 0;

/** Problems with a list of points that should never go up: "8 comes after 5". */
function listProblems(name, list) {
  if (!Array.isArray(list) || list.length === 0) return [`${name}: must be a list of points, best first`];
  const problems = [];
  list.forEach((p, i) => {
    if (!isWhole(p)) problems.push(`${name}: ${p} is not a whole number of points, 0 or more`);
    else if (i > 0 && p > list[i - 1]) problems.push(`${name}: ${p} comes after ${list[i - 1]}`);
  });
  return problems;
}

/** Problems with a Hard tiers table: distances growing (at most 100% of the slider), points falling. */
export function tiersProblems(name, tiers) {
  if (!Array.isArray(tiers) || tiers.length === 0) return [`${name}: must be a non-empty list of [distance, points]`];
  if (!tiers.every((t) => Array.isArray(t) && t.length === 2 && Number.isFinite(t[0]) && Number.isInteger(t[1]))) {
    return [`${name}: every row must be [distance, whole points]`];
  }
  const problems = [];
  tiers.forEach(([distance, points], i) => {
    const row = `${name} row ${i + 1}`;
    if (distance < 0) problems.push(`${row}: distance can't be negative`);
    if (distance > 100) problems.push(`${row}: distance is a % of the slider, at most 100`);
    if (points < 0) problems.push(`${row}: points can't be negative`);
    if (i === 0) return;
    if (distance <= tiers[i - 1][0]) problems.push(`${row}: distances must increase down the table (${distance} comes after ${tiers[i - 1][0]})`);
    if (points >= tiers[i - 1][1]) problems.push(`${row}: points must decrease down the table (${points} comes after ${tiers[i - 1][1]})`);
  });
  return problems;
}

function bonusAndMax(name, section, best, countries) {
  const problems = [];
  if ('orderBonus' in section && !isWhole(section.orderBonus)) problems.push(`${name}.orderBonus: must be a whole number, 0 or more`);
  if (!isWhole(section.roundMax) || section.roundMax === 0) problems.push(`${name}.roundMax: must be a whole number above 0`);
  else if (countries * best > section.roundMax) {
    problems.push(`${name}.roundMax: ${section.roundMax} is less than a round of best guesses (${countries} × ${best})`);
  }
  return problems;
}

/** What is wrong with one version (empty when nothing is). */
function versionProblems(v, countries) {
  const problems = [];
  const { bands, easy, classic, hard } = v;
  if (!bands || !isWhole(bands.green) || !isWhole(bands.orange)) problems.push('bands: green and orange must be whole numbers');
  else if (!(bands.green > bands.orange && bands.orange > 0)) problems.push(`bands: green (${bands.green}) must be above orange (${bands.orange}), and orange above 0`);

  if (!easy) problems.push('easy: missing');
  else problems.push(...listProblems('easy.pointsByPlacesOff', easy.pointsByPlacesOff));

  if (classic) {
    const list = listProblems('classic.pointsByBucketsOff', classic.pointsByBucketsOff);
    problems.push(...list);
    if (!list.length) problems.push(...bonusAndMax('classic', classic, classic.pointsByBucketsOff[0], countries));
  }

  if (!hard) return [...problems, 'hard: missing'];
  const table = tiersProblems('hard.tiers', hard.tiers);
  problems.push(...table);
  const profiles = hard.profiles ?? {};
  if (profiles.standard !== 1) problems.push('hard.profiles: standard must be 1');
  for (const [name, width] of Object.entries(profiles)) {
    if (!(Number.isFinite(width) && width > 0)) problems.push(`hard.profiles.${name}: must be a number above 0`);
  }
  for (const [key, override] of Object.entries(hard.categories ?? {})) {
    if ('profile' in override && !Object.hasOwn(profiles, override.profile)) problems.push(`hard.categories.${key}: unknown profile "${override.profile}"`);
    if ('tiers' in override) problems.push(...tiersProblems(`hard.categories.${key}.tiers`, override.tiers));
  }
  if (!table.length) problems.push(...bonusAndMax('hard', hard, hard.tiers[0][1], countries));
  return problems;
}

/**
 * What is wrong with the whole file (empty when nothing is), each problem naming its version,
 * mode and setting: "version 2, classic.pointsByBucketsOff: 8 comes after 5".
 *   countries: countries per round, for the round maximums
 */
export function configProblems(config = SCORING, { countries = 4 } = {}) {
  if (!Array.isArray(config) || config.length === 0) return ['SCORING must be a non-empty list of versions'];
  const problems = [];
  config.forEach((v, i) => {
    const at = `version ${v?.version ?? i + 1}`;
    if (!Number.isInteger(v?.version)) problems.push(`${at}: version must be a whole number`);
    else if (i > 0 && v.version <= config[i - 1].version) problems.push(`${at}: versions must go up (it comes after ${config[i - 1].version})`);
    if (i === 0 && v?.from !== null) problems.push(`${at}: the first version's from must be null (it covers every earlier puzzle)`);
    if (i > 0) {
      if (typeof v?.from !== 'string' || !DATE.test(v.from) || Number.isNaN(Date.parse(v.from)) || new Date(v.from).toISOString().slice(0, 10) !== v.from) {
        problems.push(`${at}: from must be a real date, "YYYY-MM-DD"`);
      } else if (i > 1 && typeof config[i - 1].from === 'string' && v.from <= config[i - 1].from) {
        problems.push(`${at}: from (${v.from}) must come after version ${config[i - 1].version}'s (${config[i - 1].from})`);
      }
    }
    if (v && typeof v === 'object') problems.push(...versionProblems(v, countries).map((p) => `${at}, ${p}`));
  });
  return problems;
}
