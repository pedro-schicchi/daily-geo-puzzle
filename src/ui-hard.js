// Hard mode page: one category per page, the day's countries down the page, each with a
// slider and a box to type the guess into.

import { $, el, renderPager, pageHeader, countryLabel } from './ui.js';
import { SLIDER_STEPS, toValue, filledCount, isComplete, scoreHard, band } from './hard.js';

const MIDDLE = SLIDER_STEPS / 2;

export function renderHard(state, countries, categories, page) {
  const done = state.status === 'done';
  const result = done ? scoreHard(countries, categories, state.guesses) : null;
  const cat = categories[page];

  const rows = countries.map((country, i) => {
    const position = state.guesses[cat.key][i];
    const slider = el('input', { type: 'range', min: 0, max: SLIDER_STEPS, step: 1, value: position ?? MIDDLE, disabled: done });
    slider.dataset.key = cat.key;
    slider.dataset.index = i;
    slider.setAttribute('aria-label', `${cat.label}: guess for ${country.name}`);
    const track = el('div', { className: 'slider-track' }, slider);

    if (done) {
      const cell = result.rows[cat.key].cells[i];
      // Marker where the real answer sits on the slider.
      track.append(el('span', {
        className: 'answer-marker',
        title: 'Real value',
        style: `left: ${(cell.answerPosition / SLIDER_STEPS) * 100}%`,
      }));
      return el('li', { className: `guess-row revealed ${band(cell.points)}` },
        countryLabel(country),
        el('div', { className: 'guess-input' },
          el('div', { className: 'reveal-line' },
            el('span', {}, `You: ${cat.format(toValue(cat, position))}`),
            el('strong', {}, `Real: ${cat.format(country[cat.key])}`)),
          track),
        el('strong', { className: 'row-points' }, `+${cell.points}`));
    }

    // Typeable alternative to dragging: "67", "1.4B", "350k" (read by parseGuess in main.js).
    const box = el('input', {
      type: 'text', inputMode: 'decimal', autocomplete: 'off', className: 'slider-value', placeholder: 'type or drag',
    });
    box.dataset.key = cat.key;
    box.dataset.index = i;
    box.setAttribute('aria-label', `${cat.label}: type a guess for ${country.name}`);
    const row = el('li', { className: 'guess-row' }, countryLabel(country), el('div', { className: 'guess-input' }, box, track));
    showHardCell(row, cat, position);
    return row;
  });

  // The typing example is the slider's middle value, so it's in this category's own style.
  const example = cat.format(toValue(cat, MIDDLE));
  const hint = done ? 'The black line marks the real value' : `Range ${rangeNote(cat)}. Drag, or type a number like ${example}.`;
  $('page').replaceChildren(pageHeader(cat, page, categories.length, hint), el('ul', { className: 'guess-list' }, ...rows));
  renderHardFooter(state, categories, countries, page, result);
  return result;
}

/**
 * Updates one country's row (slider and typed box) after a drag or a typed guess, without
 * redrawing the page, so a drag isn't interrupted and focus stays put.
 */
export function updateHardCell(control, state, categories, countries, page) {
  const cat = categories.find((c) => c.key === control.dataset.key);
  showHardCell(control.closest('.guess-row'), cat, state.guesses[cat.key][Number(control.dataset.index)]);
  renderHardFooter(state, categories, countries, page, null);
}

function showHardCell(row, cat, position) {
  const set = position != null;
  const slider = row.querySelector('input[type=range]');
  const box = row.querySelector('input.slider-value');
  row.classList.toggle('filled', set);
  slider.classList.toggle('unset', !set);
  if (set) slider.value = position;
  // Echo the guess back in the game's own format ("1.4b" becomes "1.40 B").
  box.value = set ? cat.format(toValue(cat, position)) : '';
}

function rangeNote(cat) {
  const { min, max } = cat.slider;
  return `${cat.format(min)} to ${cat.format(max)}`;
}

function renderHardFooter(state, categories, countries, page, result) {
  const done = state.status === 'done';
  renderPager({
    categories, page, done, result,
    canSubmit: isComplete(state),
    progress: done ? '' : `${filledCount(state)} / ${categories.length * countries.length} set`,
    legend: ['8–10 pts', '4–7 pts', '0–3 pts'],
    pageBand: (row) => band(row.points / row.cells.length),
  });
}
