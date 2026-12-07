// Hard mode board: same grid as Classic (countries across, categories down), a slider in each cell.

import { $, el, renderFooter } from './ui.js';
import { SLIDER_STEPS, toValue, filledCount, isComplete, scoreHard, band } from './hard.js';

const MIDDLE = SLIDER_STEPS / 2;

export function renderHard(state, countries, categories) {
  const done = state.status === 'done';
  const result = done ? scoreHard(countries, categories, state.guesses) : null;

  const head = el('tr', {}, el('th', { scope: 'col' }),
    ...countries.map((c) => el('th', { scope: 'col' }, c.name, el('small', {}, c.capital))));

  const body = categories.map((cat) => {
    const rowHeader = el('th', { scope: 'row' }, cat.label, el('small', {}, rangeNote(cat)));
    if (done) rowHeader.append(el('span', { className: 'row-score' }, `+${result.rows[cat.key].points}`));

    const cells = countries.map((country, i) => {
      const position = state.guesses[cat.key][i];
      const input = el('input', { type: 'range', min: 0, max: SLIDER_STEPS, step: 1, value: position ?? MIDDLE, disabled: done });
      input.dataset.key = cat.key;
      input.dataset.index = i;
      input.setAttribute('aria-label', `${cat.label}: guess for ${country.name}`);
      const track = el('div', { className: 'slider-track' }, input);
      const output = el('output', { className: 'slider-value' });

      if (done) {
        const cell = result.rows[cat.key].cells[i];
        // Marker where the real answer sits on the slider.
        track.append(el('span', {
          className: 'answer-marker',
          title: 'Real value',
          style: `left: ${(cell.answerPosition / SLIDER_STEPS) * 100}%`,
        }));
        return el('td', { className: `revealed slider-cell ${band(cell.points)}` },
          el('span', { className: 'guess' }, `+${cell.points}`),
          track,
          el('span', { className: 'actual' }, `You: ${cat.format(toValue(cat, position))}`),
          el('span', { className: 'actual real' }, `Real: ${cat.format(country[cat.key])}`));
      }
      showSliderValue(input, output, cat, position);
      return el('td', { className: position != null ? 'slider-cell filled' : 'slider-cell' }, output, track);
    });
    return el('tr', {}, rowHeader, ...cells);
  });

  $('hard-board').replaceChildren(el('thead', {}, head), el('tbody', {}, ...body));
  renderHardFooter(state, categories, countries, result);
  return result;
}

/** Called while a slider is dragged: updates just that cell, so the drag isn't interrupted. */
export function updateHardSlider(input, state, categories, countries) {
  const cat = categories.find((c) => c.key === input.dataset.key);
  const position = state.guesses[cat.key][Number(input.dataset.index)];
  showSliderValue(input, input.closest('td').querySelector('output'), cat, position);
  renderHardFooter(state, categories, countries, null);
}

function showSliderValue(input, output, cat, position) {
  const set = position != null;
  input.classList.toggle('unset', !set);
  input.closest('td')?.classList.toggle('filled', set);
  output.textContent = set ? cat.format(toValue(cat, position)) : 'drag';
}

function rangeNote(cat) {
  const { min, max } = cat.slider;
  return `${cat.format(min)} – ${cat.format(max)}`;
}

function renderHardFooter(state, categories, countries, result) {
  renderFooter({
    done: state.status === 'done',
    result,
    filled: filledCount(state),
    total: categories.length * countries.length,
    complete: isComplete(state),
    unit: 'sliders set',
    legend: ['8–10 pts', '4–7 pts', '0–3 pts'],
  });
}
