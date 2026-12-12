// Page pieces shared by every mode, plus the Classic page. Hard mode's page is in ui-hard.js.
// Reads state, draws it; no game rules here.
//
// Both modes are a short form: one page per category of the day, with the day's countries
// listed down the page. Steps at the top, Back / Next / Submit at the bottom.

import { orderOf, scoreBoard } from './game.js';
import { isLocked, currentRound } from './rounds.js';
import { flagElement } from './flags.js';
import { goatImage, goatMood, roundLine, MOOD_ALT } from './goat.js';

export const $ = (id) => document.getElementById(id);

/** Children minus empty slots (null, undefined, false), so `cond ? x : null` can be passed. */
export const present = (children) => children.filter((c) => c != null && c !== false);

export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...present(children));
  return node;
}

/**
 * Replaces a node's children. Use this rather than replaceChildren() directly: the DOM turns
 * a null child into the text "null" (which is how a stray "null" once showed under each hint).
 */
export function fill(node, ...children) {
  node.replaceChildren(...present(children));
  return node;
}

/** Header, mode tabs and intro text for the current mode. */
export function renderChrome(mode, number, { title, intro }) {
  $('puzzle-label').textContent = `#${number}`;
  document.querySelectorAll('[data-mode-tab]').forEach((tab) => {
    tab.setAttribute('aria-selected', String(tab.dataset.modeTab === mode));
  });
  $('intro-title').textContent = title;
  $('intro-text').textContent = intro;
}

/** "Saturday 12 December 2026": the puzzle's full date, for the date line. */
export function longDate(date) {
  const part = (options) => date.toLocaleDateString('en-GB', options);
  return `${part({ weekday: 'long' })} ${date.getDate()} ${part({ month: 'long' })} ${date.getFullYear()}`;
}

/**
 * The streak to show today: the saved one while it's still alive (played today or yesterday),
 * otherwise 0. Saved stats only change when a game is recorded, so a missed day isn't in them yet.
 */
export function liveStreak(stats, todayNumber) {
  return stats.lastPlayed != null && stats.lastPlayed >= todayNumber - 1 ? stats.streak : 0;
}

/** The gold streak chip in the top bar; hidden while there's no streak. */
export function renderStreakChip(streak, modeLabel) {
  const chip = $('streak-chip');
  chip.hidden = streak < 1;
  $('streak-count').textContent = String(streak);
  chip.title = `${streak}-day ${modeLabel} streak`;
  chip.setAttribute('aria-label', chip.title);
}

/** "Other days": opens the date input's own picker, or shows the input where that isn't supported. */
export function openDatePicker(picker) {
  try {
    picker.showPicker();
  } catch {
    picker.classList.remove('visually-hidden');
    picker.tabIndex = 0;
    picker.focus();
  }
}

/** "Population" heading for a page, with "1 of 3" and a hint line. */
export function pageHeader(cat, page, pageCount, hint) {
  return el('header', { className: 'page-head' },
    el('span', { className: 'page-count eyebrow' }, `${page + 1} of ${pageCount}`),
    el('h3', {}, cat.label),
    el('p', { className: 'hint' }, hint));
}

/**
 * Flag, then the country name with a second line underneath: its capital, or what the
 * caller passes instead (a checked Classic row shows the real value there).
 */
export function countryLabel(country, below = country.capital) {
  return el('span', { className: 'country-label' },
    flagElement(country.iso2),
    el('span', { className: 'country' },
      el('span', { className: 'country-name' }, country.name),
      below ? el('small', {}, below) : null));
}

const SVG_NS = 'http://www.w3.org/2000/svg';
/** Builds a small decorative SVG from [tag, attributes] pairs. */
export function svgIcon(viewBox, parts, attrs = {}) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  for (const [name, value] of Object.entries({ viewBox, 'aria-hidden': 'true', ...attrs })) svg.setAttribute(name, value);
  for (const [tag, partAttrs] of parts) {
    const part = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(partAttrs)) part.setAttribute(name, value);
    svg.append(part);
  }
  return svg;
}

/** The six-dot drag grip of a Classic row. */
const gripIcon = () => svgIcon('0 0 20 20',
  [[7, 5], [13, 5], [7, 10], [13, 10], [7, 15], [13, 15]].map(([cx, cy]) => ['circle', { cx, cy, r: 1.6 }]),
  { fill: 'currentColor' });

/**
 * Shown on a page once its round is checked: Topo reacting to the score, "7 / 12 points this
 * round" (the first number counts up during the reveal, reveal.js) and Topo's line.
 *   spotOn: names of the countries that were spot on
 */
export function roundScore(row, spotOn = []) {
  const mood = goatMood(row.points, row.max);
  const block = el('div', { className: 'goat-say round-reveal' },
    goatImage(mood, { size: 'md', alt: MOOD_ALT[mood] }),
    el('div', {},
      el('p', { className: 'round-score' },
        el('strong', {}, el('span', { className: 'count' }, String(row.points)), el('small', {}, ` / ${row.max}`)),
        ' points this round'),
      el('p', { className: 'goat-line' }, roundLine(mood, spotOn))));
  block.dataset.mood = mood;
  return block;
}

/** Classic: the countries put in their right spot in a checked round. */
export function classicSpotOn(result, cat, countries) {
  return result.rows[cat.key].cells.flatMap((cell, i) => (cell.band === 'great' ? [countries[i].name] : []));
}

/**
 * Steps and Back / Check / Next for the round-by-round form.
 *   result: the scored board (only checked rounds are shown from it)
 *   current: index of the round to play next; later steps can't be opened yet
 * A checked step is coloured by its round's band (row.band, from the mode's scoring).
 */
export function renderPager({ categories, page, state, current, canCheck, progress, result }) {
  const done = state.status === 'done';
  fill($('steps'), ...categories.map((cat, i) => {
    const locked = isLocked(state, cat.key);
    const step = el('button', { type: 'button', className: 'step', title: cat.label, disabled: !locked && i !== current },
      el('span', { className: 'step-number' }, String(i + 1)),
      el('span', { className: 'step-label' }, cat.label));
    step.dataset.page = i;
    if (i === page) step.setAttribute('aria-current', 'step');
    if (locked) {
      const row = result.rows[cat.key];
      step.classList.add('is-done', row.band);
      step.append(el('span', { className: 'step-score' }, `${row.points}/${row.max}`));
    }
    return step;
  }));

  const locked = isLocked(state, categories[page].key);
  const last = page === categories.length - 1;
  $('back-btn').disabled = page === 0;
  $('next-btn').hidden = !locked || last; // checked rounds lead on to the next one
  $('next-btn').textContent = page + 1 < current || done ? 'Next →' : 'Next round →';
  $('submit-btn').hidden = locked;
  $('submit-btn').disabled = !canCheck;
  $('submit-btn').textContent = last ? 'Check & finish' : 'Check';
  $('progress').textContent = progress;
}

/** The final summary: total, each round's score, and the player's statistics. */
export function renderSummary({ done, result, categories, stats, modeLabel, counted, legend }) {
  $('result').hidden = !done;
  if (!done) return;
  $('result-title').textContent = `${result.total} / ${result.max} points`;
  $('result-detail').textContent = verdict(result.total / result.max);
  fill($('round-list'), ...categories.map((cat) => {
    const row = result.rows[cat.key];
    return el('li', { className: row.band }, el('span', {}, cat.label), el('strong', {}, `${row.points} / ${row.max}`));
  }));
  $('summary-stats-title').textContent = `Your ${modeLabel} statistics`;
  $('summary-stats').innerHTML = statsHtml(stats) +
    (counted ? '' : '<p class="muted">This was an earlier puzzle, so it isn\'t counted here.</p>');
  const [great, close, miss] = legend;
  $('legend-great').textContent = great;
  $('legend-close').textContent = close;
  $('legend-miss').textContent = miss;
}

/**
 * Classic page: the day's countries in the player's order for one category.
 * While playing, items are dragged (see sortable.js) or moved with the arrow keys.
 */
export function renderClassic(state, countries, categories, page) {
  const result = scoreBoard(countries, categories, state.picks);
  const cat = categories[page];
  const done = isLocked(state, cat.key); // this round is checked: show the answers

  const items = orderOf(state, cat.key).map((countryIndex, position) => {
    const country = countries[countryIndex];
    const cell = done ? result.rows[cat.key].cells[countryIndex] : null;
    const item = el('li', { className: 'rank-item' },
      el('span', { className: 'rank-num' }, String(position + 1)),
      // Checked: the real value takes the capital's place under the name.
      countryLabel(country, done ? cat.format(country[cat.key]) : country.capital));
    item.dataset.position = position;
    item.style.setProperty('--i', position); // reveal stagger

    if (done) {
      item.classList.add('revealed', cell.band);
      item.append(el('span', { className: 'reveal' },
        el('strong', { className: 'points' }, `+${cell.points}`),
        el('span', {}, `Really #${cell.rank}`)));
    } else {
      item.tabIndex = 0;
      item.dataset.draggable = '';
      item.setAttribute('aria-label',
        `${country.name}, position ${position + 1} of ${countries.length}. Drag, or use the up and down arrow keys, to move.`);
      item.append(el('span', { className: 'grip', ariaHidden: 'true' }, gripIcon()));
    }
    return item;
  });

  fill($('page'),
    pageHeader(cat, page, categories.length, done ? 'Your order, with the real ranks' : `${cat.hint}. Drag to reorder.`),
    done ? roundScore(result.rows[cat.key], classicSpotOn(result, cat, countries)) : null,
    el('p', { className: 'list-end eyebrow' }, '▲ Highest'),
    el('ol', { className: 'rank-list' }, ...items),
    el('p', { className: 'list-end eyebrow' }, '▼ Lowest'));

  renderPager({
    categories, page, state, result,
    current: currentRound(state, categories),
    canCheck: true, // a list is always a full answer
    progress: `Round ${page + 1} of ${categories.length}`,
  });
  return result;
}

/** Legend for Classic's colours (game.js cellBand: great, close, miss), used by the final summary. */
export const CLASSIC_LEGEND = ['exact', 'one off', 'further'];

function verdict(ratio) {
  if (ratio === 1) return 'Perfect board! 🌍';
  if (ratio >= 0.75) return 'Excellent: you know your world.';
  if (ratio >= 0.5) return 'Solid effort.';
  return 'Tough one: try again tomorrow.';
}

export function showMessage(text) {
  $('message').textContent = text ?? '';
}

export function renderStats(stats, modeLabel) {
  $('stats-title').textContent = `Statistics: ${modeLabel}`;
  $('stats-body').innerHTML = statsHtml(stats);
}

/** Played / average / best / streak grid, used by the stats dialog and the final summary. */
function statsHtml(stats) {
  const avg = stats.played ? Math.round(stats.totalPoints / stats.played) : 0;
  return `
    <div class="stats-grid">
      <div><strong>${stats.played}</strong>Played</div>
      <div><strong>${avg}</strong>Average</div>
      <div><strong>${stats.best}</strong>Best</div>
      <div><strong>${stats.streak}</strong>Streak</div>
    </div>
    <p class="muted">Longest streak: ${stats.maxStreak} ${stats.maxStreak === 1 ? 'day' : 'days'}</p>
  `;
}

let countdownTimer;
export function startCountdown(msUntil) {
  clearInterval(countdownTimer);
  const end = Date.now() + msUntil();
  const tick = () => {
    const s = Math.max(0, Math.floor((end - Date.now()) / 1000));
    const pad = (x) => String(x).padStart(2, '0');
    $('countdown').textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
    if (s === 0) location.reload(); // new day, new puzzle
  };
  tick();
  countdownTimer = setInterval(tick, 1000);
}
