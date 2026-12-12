// Hard mode page: one category per page, the day's countries down the page, each with a
// slider and a box to type the guess into.

import { $, el, fill, renderPager, pageHeader, countryLabel, roundScore } from './ui.js';
import { SLIDER_STEPS, MAX_CELL_POINTS, BANDS, toValue, isRoundComplete, scoreHard } from './hard.js';
import { goatImage } from './goat.js';
import { isLocked, currentRound } from './rounds.js';

const MIDDLE = SLIDER_STEPS / 2;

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
      track.append(el('span', { className: 'answer-marker', title: 'Real value' }));
      const spotOn = cell.points === MAX_CELL_POINTS;
      const row = el('li', { className: `guess-row revealed ${cell.band}` },
        countryLabel(country, null),
        el('p', { className: `closeness ${cell.band}` },
          spotOn ? goatImage('spot-on', { size: 'xs' }) : null, // a small pop next to a "Spot on!"
          cell.label, ' ', el('strong', { className: 'points' }, `+${cell.points}`)),
        track,
        el('p', { className: 'reveal-line' },
          el('span', {}, 'You: ', el('b', {}, cat.format(toValue(cat, position)))),
          el('span', {}, 'Real: ', el('b', {}, cat.format(country[cat.key])))));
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
    const row = el('li', { className: 'guess-row' },
      countryLabel(country),
      el('div', { className: 'value-field' }, box),
      track,
      // Reserved for comparison tips (spec 5.6), so the row never jumps when they arrive.
      el('p', { className: 'tip' }));
    showHardCell(row, cat, position);
    return row;
  });

  // The typing example is the slider's middle value, so it's in this category's own style.
  const example = cat.format(toValue(cat, MIDDLE));
  const hint = done ? 'The line marks the real value' : `Range ${rangeNote(cat)}. Drag, or type a number like ${example}.`;
  fill($('page'),
    pageHeader(cat, page, categories.length, hint),
    done ? roundScore(result.rows[cat.key], hardSpotOn(result, cat, countries)) : null,
    el('ul', { className: 'guess-list' }, ...rows));
  renderHardFooter(state, categories, countries, page, result);
  return result;
}

/**
 * Legend for Hard's colours, by points: "8–10 pts", "4–7 pts", "0–3 pts". Built from hard.js
 * BANDS, so it holds for every category whatever its scoring. Used by the final summary.
 */
export const HARD_LEGEND = BANDS.map(({ minPoints }, i) =>
  `${minPoints}–${i === 0 ? MAX_CELL_POINTS : BANDS[i - 1].minPoints - 1} pts`);

/**
 * Updates one country's row (slider and typed box) after a drag or a typed guess, without
 * redrawing the page, so a drag isn't interrupted and focus stays put.
 */
export function updateHardCell(control, state, categories, countries, page) {
  const cat = categories.find((c) => c.key === control.dataset.key);
  showHardCell(control.closest('.guess-row'), cat, state.guesses[cat.key][Number(control.dataset.index)]);
  renderHardFooter(state, categories, countries, page, scoreHard(countries, categories, state.guesses));
}

function showHardCell(row, cat, position) {
  const set = position != null;
  const slider = row.querySelector('input[type=range]');
  const box = row.querySelector('input.slider-value');
  row.classList.toggle('filled', set);
  slider.classList.toggle('unset', !set);
  if (set) slider.value = position;
  slider.style.setProperty('--fill', String(sliderFill(position)));
  // Echo the guess back in the game's own format ("1.4b" becomes "1.40 B").
  box.value = set ? cat.format(toValue(cat, position)) : '';
}

/** Hard: the countries guessed spot on (full points) in a checked round. */
export function hardSpotOn(result, cat, countries) {
  return result.rows[cat.key].cells.flatMap((cell, i) => (cell.points === MAX_CELL_POINTS ? [countries[i].name] : []));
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
