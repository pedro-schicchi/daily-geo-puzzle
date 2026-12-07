// Entry point: wires the date, the game rules, storage and the UI together.

import { COUNTRIES } from '../data/countries.js';
import { CATEGORIES } from './categories.js';
import { getPlayDate, dateKey, puzzleNumber, pickDaily, msUntilTomorrow } from './daily.js';
import { newGame, setPick, submit, isValidState } from './game.js';
import { newHardGame, setGuess, submitHard, isValidHardState } from './hard.js';
import { loadProgress, saveProgress, loadStats, recordResult, loadSetting, saveSetting, clearAll } from './storage.js';
import { renderChrome, renderClassic, showMessage, renderStats, startCountdown } from './ui.js';
import { renderHard, updateHardSlider } from './ui-hard.js';
import { shareClassic, shareHard, share } from './share.js';

const PER_DAY = 4;
// Hard mode uses fewer rows so a round is quick. Any keys from src/categories.js work here.
const HARD_CATEGORIES = CATEGORIES.filter((c) => ['population', 'area', 'gdp'].includes(c.key));
const params = new URLSearchParams(location.search);
if (params.has('reset')) clearAll();

const date = getPlayDate();
const key = dateKey(date);
const number = puzzleNumber(date);

// Draw 8 different countries: Classic gets the first 4, Hard the next 4. They never overlap,
// because Classic's results reveal the real values.
const daily = pickDaily(COUNTRIES, number, PER_DAY * 2);

const MODES = {
  classic: {
    label: 'Classic',
    title: "Rank today's 4 countries",
    intro: 'In each row, give every country a rank: 1 is the highest. Exact rank = 3 pts, one off = 1 pt.',
    countries: daily.slice(0, PER_DAY),
    fresh: () => newGame(CATEGORIES, PER_DAY),
    isValid: (s) => isValidState(s, CATEGORIES, PER_DAY),
    render: (s, c) => renderClassic(s, c, CATEGORIES),
    submit: (s, c) => submit(s, c, CATEGORIES),
    shareText: (r) => shareClassic(number, r, CATEGORIES),
  },
  hard: {
    label: 'Hard',
    title: 'Guess the real numbers',
    intro: 'Drag each slider to your best guess. The closer you are, the more points: up to 10 per slider.',
    countries: daily.slice(PER_DAY),
    fresh: () => newHardGame(HARD_CATEGORIES, PER_DAY),
    isValid: (s) => isValidHardState(s, HARD_CATEGORIES, PER_DAY),
    render: (s, c) => renderHard(s, c, HARD_CATEGORIES),
    submit: (s, c) => submitHard(s, c, HARD_CATEGORIES),
    shareText: (r) => shareHard(number, r, HARD_CATEGORIES),
  },
};

let mode;
let state;
let result;
const current = () => MODES[mode];

function switchMode(next) {
  mode = MODES[next] ? next : 'classic';
  saveSetting('mode', mode);
  const saved = loadProgress(key, mode);
  state = current().isValid(saved) ? saved : current().fresh();
  renderChrome(mode, number, current());
  result = current().render(state, current().countries);
  showMessage('');
  if (state.status === 'done') startCountdown(msUntilTomorrow);
}

function update(next) {
  state = next;
  saveProgress(key, state, mode);
}

switchMode(params.get('mode') ?? loadSetting('mode', 'classic'));

// ---------- Events ----------

document.querySelectorAll('[data-mode-tab]').forEach((tab) => {
  tab.addEventListener('click', () => switchMode(tab.dataset.modeTab));
});

document.getElementById('board').addEventListener('change', (event) => {
  const select = event.target.closest('select');
  if (!select || mode !== 'classic') return;
  const rank = select.value ? Number(select.value) : null;
  update(setPick(state, select.dataset.key, Number(select.dataset.index), rank));
  result = current().render(state, current().countries);
});

document.getElementById('hard-board').addEventListener('input', (event) => {
  const input = event.target.closest('input[type=range]');
  if (!input || mode !== 'hard') return;
  update(setGuess(state, input.dataset.key, Number(input.dataset.index), Number(input.value)));
  updateHardSlider(input, state, HARD_CATEGORIES, current().countries);
});

document.getElementById('submit-btn').addEventListener('click', () => {
  update(current().submit(state, current().countries));
  result = current().render(state, current().countries);
  if (state.status === 'done') {
    recordResult(number, state.score, mode);
    startCountdown(msUntilTomorrow);
    document.getElementById('result').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
});

document.getElementById('share-btn').addEventListener('click', async () => {
  showMessage(await share(current().shareText(result)));
});

document.getElementById('stats-btn').addEventListener('click', () => {
  renderStats(loadStats(mode), current().label);
  document.getElementById('stats-dialog').showModal();
});
