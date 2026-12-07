// Entry point: wires the date, the game rules, storage and the UI together.

import { COUNTRIES } from '../data/countries.js';
import { CATEGORIES } from './categories.js';
import { getPlayDate, dateKey, puzzleNumber, pickDaily, msUntilTomorrow } from './daily.js';
import { newGame, setPick, submit, isValidState } from './game.js';
import { loadProgress, saveProgress, loadStats, recordResult, clearAll } from './storage.js';
import { render, showMessage, renderStats, startCountdown } from './ui.js';
import { shareText, share } from './share.js';

const COUNTRIES_PER_DAY = 4;

if (new URLSearchParams(location.search).has('reset')) clearAll();

const date = getPlayDate();
const key = dateKey(date);
const number = puzzleNumber(date);
const countries = pickDaily(COUNTRIES, number, COUNTRIES_PER_DAY);

const saved = loadProgress(key);
let state = isValidState(saved, CATEGORIES, COUNTRIES_PER_DAY) ? saved : newGame(CATEGORIES, COUNTRIES_PER_DAY);
let result = render(state, countries, CATEGORIES, number);
if (state.status === 'done') startCountdown(msUntilTomorrow);

function update(next) {
  state = next;
  saveProgress(key, state);
  result = render(state, countries, CATEGORIES, number);
}

document.getElementById('board').addEventListener('change', (event) => {
  const select = event.target.closest('select');
  if (!select) return;
  const rank = select.value ? Number(select.value) : null;
  update(setPick(state, select.dataset.key, Number(select.dataset.index), rank));
  showMessage('');
});

document.getElementById('submit-btn').addEventListener('click', () => {
  update(submit(state, countries, CATEGORIES));
  if (state.status === 'done') {
    recordResult(number, state.score);
    startCountdown(msUntilTomorrow);
  }
});

document.getElementById('share-btn').addEventListener('click', async () => {
  showMessage(await share(shareText(number, result, CATEGORIES)));
});

document.getElementById('stats-btn').addEventListener('click', () => {
  renderStats(loadStats());
  document.getElementById('stats-dialog').showModal();
});
