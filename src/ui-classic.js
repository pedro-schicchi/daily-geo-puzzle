// Classic mode page: one category per page, the day's countries down the page, each with a
// slider of 10 ranges (buckets.js). Draws state only; main.js wires the events.

import { $, el, fill, renderPager, pageHeader, countryLabel, roundScore, orderLine, orderMark } from './ui.js';
import { bucketsOf, unitOf, BUCKET_COUNT } from './buckets.js';
import { scoreClassic, isRoundComplete } from './classic.js';
import { goatImage } from './goat.js';
import { isLocked, currentRound } from './rounds.js';
import { bandRanges, classicBest } from './scoring.js';

// Words a screen reader should say for the units the formatters print.
const SPOKEN = [
  [/\$([\d.,]+) T\b/g, '$1 trillion dollars'],
  [/\$([\d.,]+) B\b/g, '$1 billion dollars'],
  [/\$([\d.,]+)/g, '$1 dollars'],
  [/([\d.,]+) M km²/g, '$1 million square kilometres'],
  [/([\d.,]+)k km²/g, '$1 thousand square kilometres'],
  [/([\d.,]+) km²/g, '$1 square kilometres'],
  [/([\d.,]+) B\b/g, '$1 billion'],
  [/([\d.,]+) M\b/g, '$1 million'],
  [/%/g, ' percent'],
  [/per 100k/g, 'per 100,000 people'],
  [/per 100(?![\d,k])/g, 'per 100 people'],
  [/ yrs/g, ' years'],
];

/**
 * A range label as a screen reader should hear it: "$12–$34 B" -> "12 to 34 billion dollars",
 * "Below 5 M" -> "Below 5 million". The unit said once goes with both ends.
 */
export function spokenRange(label) {
  // "$12–$34 B" and "5–6 M": give the first number the shared unit, then read each part.
  const [from, to] = label.split('–');
  if (to === undefined) return SPOKEN.reduce((s, [re, words]) => s.replace(re, words), label);
  const say = (part) => SPOKEN.reduce((s, [re, words]) => s.replace(re, words), part);
  // "50k" of "50k–80k km²" lacks " km²"; "$12" of "$12–$34 B" lacks " B".
  const [unit, own] = [unitOf(to), unitOf(from)];
  const first = unit.startsWith(own) ? `${from}${unit.slice(own.length)}` : from;
  const [a, b] = [say(first), say(to)];
  // "12 billion dollars to 34 billion dollars" -> "12 to 34 billion dollars" when the words match.
  const tailA = a.replace(/^[^\d]*[\d.,]+/, '');
  const tailB = b.replace(/^[^\d]*[\d.,]+/, '');
  return tailA && tailA === tailB ? `${a.slice(0, a.length - tailA.length)} to ${b}` : `${a} to ${b}`;
}

export function renderClassic(state, countries, categories, page) {
  const result = scoreClassic(countries, categories, state.picks);
  const cat = categories[page];
  const buckets = bucketsOf(cat);
  const done = isLocked(state, cat.key);
  const row = result.rows[cat.key];

  const items = countries.map((country, i) => {
    const pick = state.picks[cat.key][i];
    const slider = el('input', { type: 'range', min: 0, max: BUCKET_COUNT - 1, step: 1, value: pick ?? 4, disabled: done, className: 'bucket-input' });
    slider.dataset.key = cat.key;
    slider.dataset.index = i;
    slider.setAttribute('aria-label', `${cat.label}: range for ${country.name}`);
    const track = el('div', { className: 'slider-track bucket-track' }, segments(), slider);
    const ends = el('p', { className: 'bucket-ends', ariaHidden: 'true' },
      el('span', {}, cat.format(buckets.edges[0])),
      el('span', {}, cat.format(buckets.edges[buckets.edges.length - 1])));

    if (done) {
      const cell = row.cells[i];
      track.querySelectorAll('.segment')[cell.answer].classList.add('is-answer');
      track.querySelectorAll('.segment')[cell.guess].classList.add('is-guess');
      const spotOn = cell.off === 0;
      const item = el('li', { className: `guess-row bucket-row revealed ${cell.band}` },
        countryLabel(country, null),
        el('p', { className: `closeness ${cell.band}` },
          spotOn ? goatImage('spot-on', { size: 'xs' }) : null,
          cell.label, ' ', el('strong', { className: 'points' }, `+${cell.points}`)),
        track,
        el('p', { className: 'reveal-line' },
          el('span', {}, 'You: ', el('b', {}, buckets.labels[cell.guess])),
          el('span', {}, 'Real: ', el('b', {}, `${cat.format(country[cat.key])}, #${cell.rank} of ${cell.of}`)),
          orderMark(row, i)));
      item.style.setProperty('--i', i); // reveal stagger
      return item;
    }

    const shown = el('p', { className: 'bucket-range', id: `range-${cat.key}-${i}` });
    const item = el('li', { className: 'guess-row bucket-row' }, countryLabel(country), shown, track, ends);
    showClassicCell(item, buckets, pick);
    return item;
  });

  const hint = done ? 'The filled range is the real one; the ringed one is yours.' : 'Pick a range for each country, low on the left. Two can share a range.';
  fill($('page'),
    pageHeader(cat, page, categories.length, hint),
    done ? roundScore(row, classicSpotOn(result, cat, countries)) : null,
    el('ul', { className: 'guess-list' }, ...items),
    done ? orderLine(row) : null);
  renderClassicFooter(state, categories, countries, page, result);
  return result;
}

/** Ten equal segments behind the slider, low to high. */
function segments() {
  return el('div', { className: 'bucket-segments', ariaHidden: 'true' },
    ...Array.from({ length: BUCKET_COUNT }, () => el('span', { className: 'segment' })));
}

/** Updates one row after its slider moved, without redrawing the page (a drag isn't interrupted). */
export function updateClassicCell(slider, state, categories, countries, page) {
  const cat = categories.find((c) => c.key === slider.dataset.key);
  showClassicCell(slider.closest('.guess-row'), bucketsOf(cat), state.picks[cat.key][Number(slider.dataset.index)]);
  renderClassicFooter(state, categories, countries, page, scoreClassic(countries, categories, state.picks));
}

function showClassicCell(row, buckets, pick) {
  const set = pick != null;
  const slider = row.querySelector('input[type=range]');
  const shown = row.querySelector('.bucket-range');
  row.classList.toggle('filled', set);
  slider.classList.toggle('unset', !set);
  if (set) slider.value = pick;
  row.querySelectorAll('.segment').forEach((s, i) => s.classList.toggle('is-picked', i === pick));
  shown.textContent = set ? buckets.labels[pick] : 'Pick a range';
  slider.setAttribute('aria-valuetext', set ? spokenRange(buckets.labels[pick]) : 'No range picked yet');
}

/** Classic: the countries placed in the right range in a checked round. */
export function classicSpotOn(result, cat, countries) {
  return result.rows[cat.key].cells.flatMap((cell, i) => (cell.off === 0 ? [countries[i].name] : []));
}

/** Legend for Classic's colours, by points per guess: "8–10 pts", "4–7 pts", "0–3 pts". */
export function classicLegend(rules) {
  return bandRanges(classicBest(rules), rules).map((range) => `${range} pts`);
}

function renderClassicFooter(state, categories, countries, page, result) {
  const { key } = categories[page];
  const set = state.picks[key].filter((b) => b != null).length;
  renderPager({
    categories, page, state, result,
    current: currentRound(state, categories),
    canCheck: isRoundComplete(state, key),
    progress: isLocked(state, key) ? `Round ${page + 1} of ${categories.length}` : `${set} / ${countries.length} set`,
  });
}
