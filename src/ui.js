// Page pieces shared by every mode, plus the Classic page. Hard mode's page is in ui-hard.js.
// Reads state, draws it; no game rules here.
//
// Both modes are a short form: one page per category of the day, with the day's countries
// listed down the page. Steps at the top, Back / Next / Submit at the bottom.

import { isComplete, orderOf, scoreBoard } from './game.js';

export const $ = (id) => document.getElementById(id);

export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c != null));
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

/** "Population" heading for a page, with "1 of 3" and a hint line. */
export function pageHeader(cat, page, pageCount, hint) {
  return el('header', { className: 'page-head' },
    el('span', { className: 'page-count' }, `${page + 1} of ${pageCount}`),
    el('h3', {}, cat.label),
    el('p', { className: 'muted' }, hint));
}

/** Country name with its capital underneath. */
export function countryLabel(country) {
  return el('span', { className: 'country' }, country.name,
    country.capital ? el('small', {}, country.capital) : null);
}

/**
 * Steps, Back / Next / Submit, and the result card once done.
 * `result` (when done) gives each step its score.
 */
export function renderPager({ categories, page, done, canSubmit, progress, result, legend, pageBand }) {
  $('steps').replaceChildren(...categories.map((cat, i) => {
    const step = el('button', { type: 'button', className: 'step', title: cat.label },
      el('span', { className: 'step-number' }, String(i + 1)),
      el('span', { className: 'step-label' }, cat.label));
    step.dataset.page = i;
    if (i === page) step.setAttribute('aria-current', 'step');
    if (done) {
      step.classList.add(pageBand(result.rows[cat.key]));
      step.append(el('span', { className: 'step-score' }, `+${result.rows[cat.key].points}`));
    }
    return step;
  }));

  const last = page === categories.length - 1;
  $('back-btn').disabled = page === 0;
  $('next-btn').hidden = last;
  $('submit-btn').hidden = !last || done;
  $('submit-btn').disabled = !canSubmit;
  $('progress').textContent = progress;

  $('result').hidden = !done;
  if (done) {
    $('result-title').textContent = `${result.total} / ${result.max} points`;
    $('result-detail').textContent = verdict(result.total / result.max);
    const [exact, close, miss] = legend;
    $('legend-exact').textContent = exact;
    $('legend-close').textContent = close;
    $('legend-miss').textContent = miss;
  }
}

const CELL_CLASS = ['exact', 'close', 'miss'];

/**
 * Classic page: the day's countries in the player's order for one category.
 * While playing, items are dragged (see sortable.js) or moved with the arrow keys.
 */
export function renderClassic(state, countries, categories, page) {
  const done = state.status === 'done';
  const result = done ? scoreBoard(countries, categories, state.picks) : null;
  const cat = categories[page];

  const items = orderOf(state, cat.key).map((countryIndex, position) => {
    const country = countries[countryIndex];
    const item = el('li', { className: 'rank-item' },
      el('span', { className: 'rank-num' }, String(position + 1)),
      countryLabel(country));
    item.dataset.position = position;

    if (done) {
      const cell = result.rows[cat.key].cells[countryIndex];
      item.classList.add(CELL_CLASS[Math.min(cell.distance, 2)]);
      item.append(el('span', { className: 'reveal' },
        el('strong', {}, `+${cell.points}`),
        el('span', {}, `Really #${cell.rank}`),
        el('span', { className: 'muted' }, cat.format(country[cat.key]))));
    } else {
      item.tabIndex = 0;
      item.dataset.draggable = '';
      item.setAttribute('aria-label',
        `${country.name}, position ${position + 1} of ${countries.length}. Drag, or use the up and down arrow keys, to move.`);
      item.append(el('span', { className: 'grip', ariaHidden: 'true' }, '⠿'));
    }
    return item;
  });

  $('page').replaceChildren(
    pageHeader(cat, page, categories.length, done ? 'Your order, with the real ranks' : `${cat.hint}. Drag to reorder.`),
    el('p', { className: 'list-end' }, '▲ Highest'),
    el('ol', { className: 'rank-list' }, ...items),
    el('p', { className: 'list-end' }, '▼ Lowest'));

  renderPager({
    categories, page, done, result,
    canSubmit: isComplete(state),
    progress: done ? '' : `Page ${page + 1} of ${categories.length}`,
    legend: ['exact', 'one off', 'further'],
    pageBand: (row) => (row.points === row.cells.length * 3 ? 'exact' : row.points > 0 ? 'close' : 'miss'),
  });
  return result;
}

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
  const avg = stats.played ? Math.round(stats.totalPoints / stats.played) : 0;
  $('stats-title').textContent = `Statistics: ${modeLabel}`;
  $('stats-body').innerHTML = `
    <div class="stats-grid">
      <div><strong>${stats.played}</strong>Played</div>
      <div><strong>${avg}</strong>Average</div>
      <div><strong>${stats.best}</strong>Best</div>
      <div><strong>${stats.streak}</strong>Streak</div>
    </div>
    <p class="muted">Longest streak: ${stats.maxStreak} days</p>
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
