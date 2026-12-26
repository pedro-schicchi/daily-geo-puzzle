// Hard mode page: one category per page, the day's countries down the page, each with a
// slider and a box to type the guess into.

import { $, el, fill, renderPager, pageHeader, countryLabel, roundScore, svgIcon, orderLine, orderMark } from './ui.js';
import { SLIDER_STEPS, toValue, isRoundComplete, scoreHard, isHintOpen, scoringZones } from './hard.js';
import { bandsOf, bandRanges, hardBest } from './scoring.js';
import { goatImage } from './goat.js';
import { isLocked, currentRound } from './rounds.js';
import { tipAnchor, tipParts } from './tips.js';

const MIDDLE = SLIDER_STEPS / 2;

// Comparison tips: the countries they may compare with, and today's countries, which they
// never may (set once by main.js).
let tipPool = [];
let tipExclude = [];
const anchorCache = new Map(); // category key -> today's anchor (or null)

/** pool: every country; exclude: iso2 of today's countries in every mode. */
export function setTipContext(pool, exclude) {
  tipPool = pool;
  tipExclude = exclude;
  anchorCache.clear();
}

function anchorFor(cat) {
  if (!anchorCache.has(cat.key)) anchorCache.set(cat.key, tipAnchor(cat, tipPool, tipExclude));
  return anchorCache.get(cat.key);
}

export function renderHard(state, countries, categories, page) {
  const result = scoreHard(countries, categories, state.guesses);
  const cat = categories[page];
  const done = isLocked(state, cat.key); // this round is checked: show the answers

  const rows = countries.map((country, i) => {
    const position = state.guesses[cat.key][i];
    const slider = el('input', { type: 'range', min: 0, max: SLIDER_STEPS, step: 1, value: position ?? MIDDLE, disabled: done });
    slider.dataset.key = cat.key;
    slider.dataset.index = i;
    slider.setAttribute('aria-label', `${cat.label}: guess for ${country.name}`);
    const track = el('div', { className: 'slider-track' }, slider);

    if (done) {
      const cell = result.rows[cat.key].cells[i];
      // Your guess stays as a ghost thumb; the marker (a line with a dot on top) is the real
      // value, and the stretch of track between them is tinted in the band's colour.
      Object.entries(revealPositions(position, cell.answerPosition))
        .forEach(([name, value]) => track.style.setProperty(name, value));
      // Behind them, the zones where a guess would have scored green or orange.
      track.prepend(...zoneSpans(cat, country[cat.key]));
      track.append(el('span', { className: 'answer-marker', title: 'Real value' }));
      const spotOn = cell.points === hardBest();
      const row = el('li', { className: `guess-row revealed ${cell.band}` },
        countryLabel(country, null),
        el('p', { className: `closeness ${cell.band}` },
          spotOn ? goatImage('spot-on', { size: 'xs' }) : null, // a small pop next to a "Spot on!"
          cell.label, ' ', el('strong', { className: 'points' }, `+${cell.points}`)),
        track,
        el('p', { className: 'reveal-line' },
          el('span', {}, 'You: ', el('b', {}, cat.format(toValue(cat, position)))),
          el('span', {}, 'Real: ', el('b', {}, cat.format(country[cat.key]))),
          orderMark(result.rows[cat.key], i)));
      row.style.setProperty('--i', i); // reveal stagger
      return row;
    }

    // Typeable alternative to dragging: "67", "1.4B", "350k" (read by readGuess in main.js).
    const box = el('input', {
      type: 'text', inputMode: 'decimal', autocomplete: 'off', className: 'slider-value', placeholder: 'Drag or type',
    });
    box.dataset.key = cat.key;
    box.dataset.index = i;
    box.setAttribute('aria-label', `${cat.label}: type a guess for ${country.name}`);
    // The tip line: the slider's range and a Compare button, then (once opened) what the
    // guess compares with. It describes both inputs, but isn't live: main.js announces it.
    const tip = el('p', { className: 'tip', id: `tip-${cat.key}-${i}` });
    tip.dataset.key = cat.key;
    tip.dataset.index = i;
    tip.dataset.country = country.name;
    slider.setAttribute('aria-describedby', tip.id);
    box.setAttribute('aria-describedby', tip.id);
    const row = el('li', { className: 'guess-row' },
      countryLabel(country),
      el('div', { className: 'value-field' }, box),
      track,
      tip);
    showHardCell(row, cat, position, isHintOpen(state, cat.key, i));
    return row;
  });

  // The typing example is the slider's middle value, so it's in this category's own style.
  const example = cat.format(toValue(cat, MIDDLE));
  const hint = done ? `The line marks the real value. Green zone: ${bandsOf()[0].minPoints}+ points, orange: ${bandsOf()[1].minPoints}+.` : `Range ${rangeNote(cat)}. Drag, or type a number like ${example}.`;
  fill($('page'),
    pageHeader(cat, page, categories.length, hint),
    done ? roundScore(result.rows[cat.key], hardSpotOn(result, cat, countries)) : null,
    el('ul', { className: 'guess-list' }, ...rows),
    done ? orderLine(result.rows[cat.key]) : null);
  renderHardFooter(state, categories, countries, page, result);
  return result;
}

/**
 * Legend for Hard's colours, by points: "8–10 pts", "4–7 pts", "0–3 pts". Built from the
 * version's bands, so it holds for every category whatever its scoring. Used by the final summary.
 */
export function hardLegend(rules) {
  return bandRanges(hardBest(rules), rules).map((range) => `${range} pts`);
}

/**
 * Updates one country's row (slider and typed box) after a drag or a typed guess, without
 * redrawing the page, so a drag isn't interrupted and focus stays put.
 */
export function updateHardCell(control, state, categories, countries, page) {
  const cat = categories.find((c) => c.key === control.dataset.key);
  const index = Number(control.dataset.index);
  showHardCell(control.closest('.guess-row'), cat, state.guesses[cat.key][index], isHintOpen(state, cat.key, index));
  renderHardFooter(state, categories, countries, page, scoreHard(countries, categories, state.guesses));
}

function showHardCell(row, cat, position, hintOpen) {
  const set = position != null;
  const slider = row.querySelector('input[type=range]');
  const box = row.querySelector('input.slider-value');
  row.classList.toggle('filled', set);
  slider.classList.toggle('unset', !set);
  if (set) slider.value = position;
  slider.style.setProperty('--fill', String(sliderFill(position)));
  // Echo the guess back in the game's own format ("1.4b" becomes "1.40 B").
  box.value = set ? cat.format(toValue(cat, position)) : '';
  showTip(row.querySelector('.tip'), cat, position, hintOpen);
}

const tipIcon = () => svgIcon('0 0 16 16', [['path', { d: 'M2 12h3V7H2zM6.5 12h3V3h-3zM11 12h3V9h-3z' }]],
  { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round' });

const bulbIcon = () => svgIcon('0 0 16 16', [
  ['path', { d: 'M8 1.75a4.25 4.25 0 0 0-2.5 7.7c.45.33.75.8.75 1.35v.7h3.5v-.7c0-.55.3-1.02.75-1.35A4.25 4.25 0 0 0 8 1.75z' }],
  ['path', { d: 'M6.25 13.75h3.5' }],
], { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });

/**
 * The line under a slider. Until the player opens it: the slider's range and a Compare
 * button. Opened: the comparison, updated as the guess changes ("17 M ≈ ⅕ of Canada").
 */
function showTip(line, cat, position, open) {
  if (!line) return;
  const anchor = anchorFor(cat);
  const range = el('span', {}, `${rangeNote(cat)} on the slider`);
  // (Rarely) both of the category's anchors are in today's puzzle: no tip, just the range.
  if (!anchor) {
    fill(line, range);
    return;
  }
  if (!open) {
    const button = el('button', { type: 'button', className: 'tip-toggle' }, bulbIcon(), 'Compare');
    button.dataset.key = line.dataset.key;
    button.dataset.index = line.dataset.index;
    button.setAttribute('aria-label', `Compare ${line.dataset.country} with a well-known country`);
    fill(line, range, button);
    return;
  }
  if (position == null) {
    fill(line, tipIcon(), el('span', {}, 'Set a guess to compare with ', el('b', {}, anchor.name)));
    return;
  }
  const guess = toValue(cat, position);
  const { lead, comparison } = tipParts(cat, guess, anchor);
  fill(line, tipIcon(), el('span', {}, `${lead} `, el('b', {}, comparison)));
}

/** Hard: the countries guessed spot on (full points) in a checked round. */
export function hardSpotOn(result, cat, countries) {
  return result.rows[cat.key].cells.flatMap((cell, i) => (cell.points === hardBest() ? [countries[i].name] : []));
}

/** How much of the slider's track is filled (0..1): none while the slider is untouched. */
export function sliderFill(position) {
  return position == null ? 0 : position / SLIDER_STEPS;
}

/**
 * CSS variables for a checked row's slider, each 0..1 along the track: the guess (ghost
 * thumb), the real value (marker) and the tinted stretch between them.
 */
export function revealPositions(guess, answer) {
  const [g, a] = [guess / SLIDER_STEPS, answer / SLIDER_STEPS];
  return { '--guess': String(g), '--answer': String(a), '--gap-from': String(Math.min(g, a)), '--gap-to': String(Math.max(g, a)) };
}

/** The scoring zones behind a checked slider, widest first so green sits on top of orange. */
function zoneSpans(cat, answer) {
  const zones = scoringZones(cat, answer);
  return ['close', 'great'].filter((name) => zones[name]).map((name) => {
    const span = el('span', { className: `zone ${name}` });
    span.style.setProperty('--from', String(zones[name].from / SLIDER_STEPS));
    span.style.setProperty('--to', String(zones[name].to / SLIDER_STEPS));
    return span;
  });
}

function rangeNote(cat) {
  const { min, max } = cat.slider;
  return `${cat.format(min)} to ${cat.format(max)}`;
}

function renderHardFooter(state, categories, countries, page, result) {
  const { key } = categories[page];
  const set = state.guesses[key].filter((g) => g != null).length;
  renderPager({
    categories, page, state, result,
    current: currentRound(state, categories),
    canCheck: isRoundComplete(state, key),
    progress: isLocked(state, key) ? `Round ${page + 1} of ${categories.length}` : `${set} / ${countries.length} set`,
  });
}
