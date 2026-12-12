// The desktop aside beside a round (from 960px; hidden on phones, where the same things are in
// the stepper, the How to play sheet and the results screen). It only repeats information.

import { el, fill, $ } from './ui.js';
import { isLocked, currentRound } from './rounds.js';
import { tiersOf, measureOf } from './hard.js';
import { goatImage, thinkingLine } from './goat.js';
import { squaresLabel } from './ui-results.js';

/** "2%", "4", "0.5": an error in a measure's own unit, for the points table. */
function within(measure, error) {
  return measure === 'relative' ? `${Math.round(error * 100)}%` : String(error);
}

/**
 * The round's points table: the first rows as columns, the last as a note.
  * Returns { head: 'Within' | 'Within ± pts' | 'Within ± yrs', cells: [[within, points]], note }.
 */
export function pointsTable(cat) {
  const measure = measureOf(cat);
  const tiers = tiersOf(cat);
  const [lastError, lastPoints] = tiers[tiers.length - 1];
  return {
    head: { relative: 'Within', points: 'Within ± pts', years: 'Within ± yrs' }[measure],
    cells: tiers.slice(0, -1).map(([error, points]) => [within(measure, error), points]),
    note: `Within ${within(measure, lastError)}${measure === 'relative' ? '' : measure === 'years' ? ' years' : ' points'}: ${lastPoints} point${lastPoints === 1 ? '' : 's'}. Untouched sliders count as the middle.`,
  };
}

function squaresOf(bands) {
  const row = el('span', { className: 'squares' }, ...bands.map((b) => el('i', { className: `sq ${b}` })));
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', squaresLabel(bands));
  return row;
}

function eyebrow(text) {
  return el('p', { className: 'eyebrow' }, text);
}

/**
 *   modeKey, modeLabel, legend, max: the mode's
 *   categories, page, state, result, countries: the round being shown
 *   scoringNote: one line about points ("Right spot 3 pts · one off 1 pt · up to 36 today")
 */
export function renderAside({ modeKey, modeLabel, legend, categories, page, state, result, countries, scoringNote }) {
  const cat = categories[page];
  const checked = isLocked(state, cat.key);
  const next = currentRound(state, categories);

  // Before the check Topo muses; after it the round card has Topo, so the aside shows the colours.
  const top = checked
    ? el('section', { className: 'card' },
      eyebrow('Colours'),
      el('p', { className: 'legend' }, ...['great', 'close', 'miss'].map((b, i) => el('span', {}, el('i', { className: b }), legend[i]))))
    : el('section', { className: 'card' },
      el('div', { className: 'goat-say' },
        goatImage('thinking', { size: 'md' }),
        el('p', { className: 'bubble' }, thinkingLine(modeKey, countries))));

  const rounds = el('section', { className: 'card' },
    eyebrow(`Today · ${modeLabel}`),
    el('ol', { className: 'round-rows' }, ...categories.map((c, i) => {
      const done = isLocked(state, c.key);
      const row = result.rows[c.key];
      const reached = done || i === next;
      return el('li', { className: 'round-row' },
        el('span', { className: `name${reached ? '' : ' muted'}` }, `${i + 1} · ${c.label}`),
        done
          ? squaresOf(row.cells.map((cell) => cell.band))
          : el('span', { className: 'muted round-status' }, i === page ? 'playing' : ''),
        el('span', { className: 'points' }, done ? String(row.points) : ''));
    })),
    el('p', { className: 'aside-note muted' }, scoringNote));

  let table = null;
  if (modeKey === 'hard') {
    const { head, cells, note } = pointsTable(cat);
    table = el('section', { className: 'card' },
      eyebrow('Points for this round'),
      el('table', { className: 'score-table' },
        el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, head), ...cells.map(([w]) => el('th', { scope: 'col' }, w)))),
        el('tbody', {}, el('tr', {}, el('td', {}, 'Points'), ...cells.map(([, p]) => el('td', { className: 'pts' }, String(p)))))),
      el('p', { className: 'aside-note muted' }, note));
  }

  const help = el('button', { type: 'button', className: 'btn btn-secondary btn-block', id: 'aside-help' }, 'How to play');
  fill($('aside'), top, rounds, table, help);
}
