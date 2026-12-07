// Page pieces shared by every mode, plus the Classic board. Hard mode's board is in ui-hard.js.
// Reads state, draws it; no game rules here.

import { filledCount, isComplete, scoreBoard } from './game.js';

export const $ = (id) => document.getElementById(id);

export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c != null));
  return node;
}

/** Header, mode tabs, intro text and the visible board for the current mode. */
export function renderChrome(mode, number, { title, intro }) {
  $('puzzle-label').textContent = `#${number}`;
  document.querySelectorAll('[data-mode-tab]').forEach((tab) => {
    tab.setAttribute('aria-selected', String(tab.dataset.modeTab === mode));
  });
  document.querySelectorAll('[data-mode-view]').forEach((view) => {
    view.hidden = view.dataset.modeView !== mode;
  });
  $('intro-title').textContent = title;
  $('intro-text').textContent = intro;
}

/** Submit bar while playing; result card once done. */
export function renderFooter({ done, filled, total, complete, unit, result, legend }) {
  document.querySelector('.actions').hidden = done;
  $('submit-btn').disabled = !complete;
  $('progress').textContent = done ? '' : `${filled} / ${total} ${unit}`;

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

/** Classic board. While playing: a rank picker per cell. When done: guesses vs. real values. */
export function renderClassic(state, countries, categories) {
  const done = state.status === 'done';
  const result = done ? scoreBoard(countries, categories, state.picks) : null;
  const n = countries.length;

  const head = el('tr', {}, el('th', { scope: 'col' }),
    ...countries.map((c) => el('th', { scope: 'col' }, c.name, el('small', {}, c.capital))));

  const body = categories.map((cat) => {
    const rowHeader = el('th', { scope: 'row' }, cat.label, el('small', {}, cat.hint));
    if (done) rowHeader.append(el('span', { className: 'row-score' }, `+${result.rows[cat.key].points}`));

    const cells = countries.map((country, i) => {
      const pick = state.picks[cat.key][i];
      if (done) {
        const cell = result.rows[cat.key].cells[i];
        return el('td', { className: `revealed ${CELL_CLASS[Math.min(cell.distance, 2)]}` },
          el('span', { className: 'guess' }, `You: ${pick}`),
          el('span', { className: 'actual' }, `#${cell.rank} · ${cat.format(country[cat.key])}`));
      }
      const select = el('select', {},
        el('option', { value: '', textContent: '–' }),
        ...Array.from({ length: n }, (_, r) => el('option', { value: r + 1, textContent: r + 1 })));
      select.value = pick ?? '';
      select.dataset.key = cat.key;
      select.dataset.index = i;
      select.setAttribute('aria-label', `${cat.label}: rank for ${country.name}`);
      return el('td', { className: pick ? 'filled' : '' }, select);
    });
    return el('tr', {}, rowHeader, ...cells);
  });

  $('board').replaceChildren(el('thead', {}, head), el('tbody', {}, ...body));

  renderFooter({
    done, result,
    filled: filledCount(state),
    total: categories.length * n,
    complete: isComplete(state),
    unit: 'ranked',
    legend: ['exact', 'one off', 'further'],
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
