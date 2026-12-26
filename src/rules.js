// The full "How to play" text, kept in one place: the home screen's rules card and the How to
// play dialog both show it (spec section 9). The numbers and the scoring table come from the
// game's own rules, so the text can't drift from them. Static markup: no player data goes in.

import { limitText } from './hard.js';
import { activeRules, band, bandRanges as rangesOf, hardBest, roundMaxOf } from './scoring.js';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const PLACES = ['Right spot', 'One place off', 'Two places off', 'Three places off'];

/** Hard's points table, best first: [{ award: 10, band: 'great', within: "0.75%" }]. */
export function scoringRows(rules = activeRules()) {
  return rules.hard.tiers.map(([distance, award]) => ({ award, band: band(award, rules), within: limitText(distance) }));
}

/** "8–10", "4–7", "0–3": points per guess in each colour band. */
export function bandRanges(rules = activeRules()) {
  return rangesOf(hardBest(rules), rules);
}

/** "Right spot: <b>3 points</b>. One place off: <b>1 point</b>.", from easy.pointsByPlacesOff. */
function easyPoints(rules) {
  return rules.easy.pointsByPlacesOff.map((p, i) => `${PLACES[i] ?? `${i} places off`}: <b>${plural(p, 'point')}</b>.`).join(' ');
}

/**
 * The rules as HTML.
 *   countries: countries per mode each day (4); rounds: categories each day (3)
 */
export function rulesHtml({ countries, rounds }, rules = activeRules()) {
  const easyRound = roundMaxOf('easy', countries, rules);
  const hardRound = roundMaxOf('hard', countries, rules);
  const [great, close, miss] = bandRanges(rules);
  const rows = scoringRows().map((r) =>
    `<tr><td class="pts ${r.band}">${r.award}</td><td>${r.within}</td></tr>`).join('');
  return `
    <p class="muted">Every day at midnight there's a new puzzle: ${rounds} categories, and two sets of ${countries} countries, one for each mode. Everyone gets the same puzzle.</p>

    <h3>Easy: put them in order</h3>
    <ol>
      <li>Each round is one category, like <b>Population</b>.</li>
      <li>Drag the ${countries} countries into order, highest at the top. With a keyboard, focus a country and press <kbd>↑</kbd> <kbd>↓</kbd>.</li>
      <li>Press <b>Check</b> to lock the round. Locked rounds can't change.</li>
      <li>${easyPoints(rules)} Up to ${easyRound} a round, ${easyRound * rounds} a day.</li>
    </ol>

    <h3>Hard: guess the real numbers</h3>
    <ol>
      <li>Same ${rounds} categories, ${countries} different countries.</li>
      <li>Drag each slider or type a number. <span class="num">67</span>, <span class="num">67M</span> and <span class="num">1.4B</span> all work.</li>
      <li>Sliders start empty. A slider you never touch counts as a guess in the middle.</li>
      <li>Press <b>Check</b>: the line marks the real value, a green zone where a guess scores ${great} points and an amber one where it scores ${close}.</li>
      <li>Up to <b>${hardBest(rules)} points</b> per country, scored by how far off you are. Up to ${hardRound} a round, ${hardRound * rounds} a day.</li>
    </ol>
    <div class="table-scroll">
      <table class="score-table">
        <caption class="visually-hidden">Hard mode points by how far the guess is from the real value on the slider</caption>
        <thead><tr><th scope="col">Points</th><th scope="col">Within (% of the slider)</th></tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr><td class="pts">0</td><td class="muted">further off</td></tr></tfoot>
      </table>
    </div>
    <p class="rules-note">Points count how far your guess is from the real value <b>on the slider</b>, as a share of its width, the same in every category: a miss that looks small scores well. The words after Check say the miss in the category's own terms: <b>how many times</b> too high or low (“Within 60%”), <b>percentage points</b> for shares, <b>years</b> for life expectancy.</p>

    <h3>Colours</h3>
    <p class="legend"><span><i class="great"></i>Green: ${great} points (Easy: right spot)</span><span><i class="close"></i>Amber: ${close} (one off)</span><span><i class="miss"></i>Red: ${miss} (further)</span></p>

    <h3>Streaks and other days</h3>
    <p>Finish today's puzzle to grow your streak; each mode keeps its own. Puzzles from other days are for fun and don't count.</p>
    <p>Sharing gives a spoiler-free grid of coloured squares.</p>`;
}
