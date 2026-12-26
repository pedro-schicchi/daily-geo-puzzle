// Tunes one category's Hard mode scoring: npm run calibrate -- <categoryId>
// Prints how its slider spreads the countries, simulated averages for its current scoring and
// for each profile (with the tiers), and a draft entry for docs/scoring-log.md. Changes nothing.
// The routine: CLAUDE.md.

import { pathToFileURL } from 'node:url';
import { CATEGORIES } from '../src/categories.js';
import { measureOf, scoreGuess, tiersOf } from '../src/hard.js';
import { activeRules, useRules } from '../src/scoring.js';
import { SCORING } from '../src/scoring-config.js';
import { PERSONAS, TARGETS, percent, playRounds, spread, summarise, withScoring } from './simulate-scoring.js';

const personas = Object.keys(PERSONAS);

/** The log entry's title line, without its date: "### Exports (`exports`) | slider, said as relative | standard". */
export function logHeading(cat) {
  const { tiers, profile = 'standard' } = cat.scoring ?? {};
  return `### ${cat.label} (\`${cat.key}\`) | slider, said as ${measureOf(cat)} | ${tiers ? 'custom tiers' : profile}`;
}

export const simulateCategory = (cat, rounds) =>
  Object.fromEntries(personas.map((p) => [p, summarise(rounds[p][cat.key], ({ guess, real }) => scoreGuess(cat, guess, real).points)]));

const perRound = (sim) => personas.map((p) => sim[p].perRound.toFixed(1)).join(' / ');

/** The Spread line of a log entry. */
export function spreadLine(cat) {
  const s = spread(cat);
  return `Spread: ${cat.format(s.min)} to ${cat.format(s.max)}, ${s.n} countries, on a ${cat.slider.scale} slider of ${cat.format(cat.slider.min)} to ${cat.format(cat.slider.max)}; the countries use ${s.used.toFixed(0)}% of it; at the middle country 2× off = ${s.twice.toFixed(1)}% and 10 places = ${s.places.toFixed(1)}% of the slider`;
}

/** An entry for docs/scoring-log.md; tests/scoring-log.test.js reads its title and Tiers lines. */
export function logEntry(cat, sim, { date, playtest = 'TODO: one think-aloud round per persona', changed = 'TODO: what changed and why' }) {
  return `${logHeading(cat)} | ${date}
${spreadLine(cat)}
Tiers: ${JSON.stringify(tiersOf(cat))}
Sim per round (casual / decent / nerd): ${perRound(sim)}; casual zeros ${percent(sim.casual.zero)}; decent rounds with a green ${percent(sim.decent.greenRound)}
Playtest: ${playtest}
Changed: ${date} ${changed}
`;
}

/** Whether a simulation meets the standard targets: [] when it does. */
export function targetProblems(sim) {
  const problems = personas.filter((p) => sim[p].perRound < TARGETS[p][0] || sim[p].perRound > TARGETS[p][1])
    .map((p) => `${p} ${sim[p].perRound.toFixed(1)} is outside ${TARGETS[p].join('–')}`);
  if (sim.casual.zero > 0.25) problems.push(`casual players score 0 on ${percent(sim.casual.zero)} of guesses (at most 25%)`);
  if (sim.decent.greenRound < 0.5) problems.push(`decent players get a green guess in only ${percent(sim.decent.greenRound)} of rounds`);
  return problems;
}

function main(key) {
  const cat = CATEGORIES.find((c) => c.key === key);
  if (!cat) {
    console.error(`${key ? `No category "${key}".` : 'Which category?'} Use: npm run calibrate -- <categoryId>\n${CATEGORIES.map((c) => c.key).join(', ')}`);
    process.exitCode = 1;
    return;
  }
  const s = spread(cat);
  console.log(`\n${cat.label}: ${s.n} countries, ${cat.format(s.min)} to ${cat.format(s.max)}${s.zeros ? ` (${s.zeros} at 0)` : ''}.`);
  console.log(spreadLine(cat).replace('Spread: ', ''));
  if (s.used < 60) console.log(`The countries only use ${s.used.toFixed(0)}% of the slider: a narrower range would make it harder, and fairer to compare.`);
  if (cat.slider.scale === 'linear' && s.ratio >= 100) console.log("Values span orders of magnitude: consider a log slider (and measure: 'relative').");

  const rounds = playRounds({ categories: [cat] });
  const candidates = { 'as configured': cat };
  for (const profile of Object.keys(activeRules().hard.profiles)) candidates[profile] = withScoring(cat, { ...cat.scoring, tiers: undefined, profile });
  for (const c of Object.values(candidates)) if (c.scoring && c.scoring.tiers === undefined) delete c.scoring.tiers;
  const sims = Object.fromEntries(Object.entries(candidates).map(([name, c]) => [name, simulateCategory(c, rounds)]));
  console.log(`\nSimulated averages per round of 40 (${rounds.nerd[cat.key].length} rounds). Standard targets: ${personas.map((p) => `${p} ${TARGETS[p].join('–')}`).join(', ')}.`);
  console.table(Object.fromEntries(Object.entries(sims).map(([name, sim]) => [name, {
    ...Object.fromEntries(personas.map((p) => [p, sim[p].perRound.toFixed(1)])),
    'casual zeros (max 25%)': percent(sim.casual.zero), 'decent green rounds (min 50%)': percent(sim.decent.greenRound), 'nerd 40/40': percent(sim.nerd.perfect),
  }])));
  const problems = targetProblems(sims['as configured']);
  console.log(problems.length ? `As configured: ${problems.join('; ')}.` : 'As configured: on target.');
  console.log('\nTiers (distance in % of the slider, points):');
  for (const [name, c] of Object.entries(candidates)) console.log(`  ${name}: ${JSON.stringify(tiersOf(c))}`);
  const now = new Date();
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  console.log(`\nDraft entry for docs/scoring-log.md:\n\n${logEntry(cat, sims['as configured'], { date })}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  useRules(SCORING.at(-1)); // the newest points, even if they start on a future date
  main(process.argv[2]);
}
