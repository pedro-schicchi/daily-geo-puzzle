// The desktop aside beside a round (from 960px; hidden on phones, where the same things are in
// the stepper, the How to play sheet and the results screen). It only repeats information.

import { el, fill, $ } from './ui.js';
import { isLocked, currentRound } from './rounds.js';
import { tiersOf, limitText } from './hard.js';
import { activeRules, orderBonusOf, roundMaxOf } from './scoring.js';
import { goatImage, thinkingLine } from './goat.js';
import { squaresLabel } from './ui-results.js';

/**
 * The round's points table: every other row as columns (all of them don't fit), the last as a note.
 * Returns { head, cells: [[within, points]], note }.
 */
export function pointsTable(cat) {
  const tiers = tiersOf(cat);
  const [lastDistance, lastPoints] = tiers[tiers.length - 1];
  return {
    head: 'Within (% of slider)',
    cells: tiers.slice(0, -1).filter((_, i) => tiers.length <= 7 || i % 2 === 0).map(([distance, points]) => [limitText(distance), points]),
    note: `Within ${limitText(lastDistance)} of the slider: ${lastPoints} point${lastPoints === 1 ? '' : 's'}. The scores in between are on the reveal.${orderBonusOf('hard') ? ` Right order: +${orderBonusOf('hard')} a country.` : ''} Untouched sliders count as the middle.`,
  };
}

/**
 * Classic's points table: ranges off as columns, then a note on the bonus.
 * Returns { head, cells: [[rangesOff, points]], note }.
 */
export function classicPointsTable(countries = 4, rules = activeRules()) {
  const list = rules.classic.pointsByBucketsOff;
  const bonus = orderBonusOf('classic', rules);
  return {
    head: 'Ranges off',
    cells: list.map((points, off) => [String(off), points]),
    note: `Further off: 0.${bonus ? ` Right order: +${bonus} a country.` : ''} Up to ${roundMaxOf('classic', countries, rules)} a round.`,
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
  if (modeKey === 'hard' || modeKey === 'buckets') {
    const { head, cells, note } = modeKey === 'hard' ? pointsTable(cat) : classicPointsTable(countries.length);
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
