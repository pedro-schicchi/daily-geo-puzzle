// The full "How to play" text, kept in one place: the home screen's rules card and the How to
// play dialog both show it (spec section 9). The numbers and the scoring table come from the
// game's own rules, so the text can't drift from them. Static markup: no player data goes in.

import { POINTS_BY_DISTANCE } from './game.js';
import { DEFAULT_TIERS, MAX_CELL_POINTS, BANDS, band } from './hard.js';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * Hard's default points table as rows, best first:
 * { award: 10, band: 'great', within: { relative: "2%", points: "1", years: "0.5" } }.
 */
export function scoringRows() {
  const fmt = { relative: (e) => `${Math.round(e * 100)}%`, points: String, years: String };
  return DEFAULT_TIERS.relative.map(([, award], i) => ({
    award,
    band: band(award),
    within: Object.fromEntries(Object.entries(DEFAULT_TIERS).map(([measure, tiers]) => [measure, fmt[measure](tiers[i][0])])),
  }));
}

/** "8–10", "4–7", "0–3": points per band, from hard.js BANDS. */
export function bandRanges() {
  return BANDS.map(({ minPoints }, i) => `${minPoints}–${i === 0 ? MAX_CELL_POINTS : BANDS[i - 1].minPoints - 1}`);
}

/**
 * The rules as HTML.
 *   countries: countries per mode each day (4); rounds: categories each day (3)
 */
export function rulesHtml({ countries, rounds }) {
  const [right, oneOff] = POINTS_BY_DISTANCE;
  const classicRound = countries * right;
  const hardRound = countries * MAX_CELL_POINTS;
  const [great, close, miss] = bandRanges();
  const rows = scoringRows().map((r) =>
    `<tr><td class="pts ${r.band}">${r.award}</td><td>${r.within.relative}</td><td>${r.within.points}</td><td>${r.within.years}</td></tr>`).join('');
  return `
    <p class="muted">Every day at midnight there's a new puzzle: ${rounds} categories, and two sets of ${countries} countries, one for each mode. Everyone gets the same puzzle.</p>

    <h3>Classic: put them in order</h3>
    <ol>
      <li>Each round is one category, like <b>Population</b>.</li>
      <li>Drag the ${countries} countries into order, highest at the top. With a keyboard, focus a country and press <kbd>↑</kbd> <kbd>↓</kbd>.</li>
      <li>Press <b>Check</b> to lock the round. Locked rounds can't change.</li>
      <li>Right spot: <b>${plural(right, 'point')}</b>. One place off: <b>${plural(oneOff, 'point')}</b>. Up to ${classicRound} a round, ${classicRound * rounds} a day.</li>
    </ol>

    <h3>Hard: guess the real numbers</h3>
    <ol>
      <li>Same ${rounds} categories, ${countries} different countries.</li>
      <li>Drag each slider or type a number. <span class="num">67</span>, <span class="num">67M</span> and <span class="num">1.4B</span> all work.</li>
      <li>Sliders start empty. A slider you never touch counts as a guess in the middle.</li>
      <li>Press <b>Check</b>: the line marks the real value.</li>
      <li>Up to <b>${MAX_CELL_POINTS} points</b> per country, scored by how far off you are. Up to ${hardRound} a round, ${hardRound * rounds} a day.</li>
    </ol>
    <div class="table-scroll">
      <table class="score-table">
        <caption class="visually-hidden">Hard mode points by how far off the guess is</caption>
        <thead><tr><th scope="col">Points</th><th scope="col">Within %</th><th scope="col">Within % points</th><th scope="col">Within years</th></tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr><td class="pts">0</td><td colspan="3" class="muted">further off</td></tr></tfoot>
      </table>
    </div>
    <p class="rules-note">Most categories count <b>percent off</b> (guess 90 for a real 100: 10% off). Categories that are already a share (internet users, forest cover…) count <b>percentage points</b>, and life expectancy counts <b>years</b>.</p>

    <h3>Colours</h3>
    <p class="legend"><span><i class="great"></i>Green: ${great} points (Classic: right spot)</span><span><i class="close"></i>Amber: ${close} (one off)</span><span><i class="miss"></i>Red: ${miss} (further)</span></p>

    <h3>Streaks and other days</h3>
    <p>Finish today's puzzle to grow your streak; each mode keeps its own. Puzzles from other days are for fun and don't count.</p>
    <p>Sharing gives a spoiler-free grid of coloured squares.</p>`;
}
