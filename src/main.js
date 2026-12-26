// Entry point: wires the date, the day's puzzle, the game rules, storage and the UI together.

import { COUNTRIES } from '../data/countries.js';
import { CATEGORIES } from './categories.js';
import {
  getPlayDate, dateKey, parseDateKey, resolvePlayDate, puzzleNumber, pickPuzzle, msUntilTomorrow, LAUNCH_DATE,
} from './daily.js';
import { newGame, moveCountry, checkRound, isValidState, maxScore } from './game.js';
import {
  newHardGame, setGuess, checkHardRound, isValidHardState, readGuess, toPosition,
  openHint, usedHints,
} from './hard.js';
import { currentRound, isLocked } from './rounds.js';
import {
  loadProgress, saveProgress, loadStats, recordResult, loadSetting, saveSetting, clearAll, migrateStorage,
} from './storage.js';
import {
  renderChrome, renderEasy, showMessage, renderStats, startCountdown, EASY_LEGEND,
  longDate, liveStreak, renderStreakChip, openDatePicker, easySpotOn,
} from './ui.js';
import { renderHard, updateHardCell, hardLegend, hardSpotOn, setTipContext } from './ui-hard.js';
import { rulesFor, useRules, configProblems, roundMaxOf, hardBest } from './scoring.js';
import { newClassicGame, setBucket, checkClassicRound, isValidClassicState } from './classic.js';
import { renderClassic, updateClassicCell, classicSpotOn, classicLegend } from './ui-classic.js';
import { BUCKET_COUNT } from './buckets.js';
import { shareClassic } from './share.js';
import { playReveal, stopReveal } from './reveal.js';
import { roundAnnouncement, goatImage } from './goat.js';
import { renderHome, startHomeCountdown, modeCardStatus } from './ui-home.js';
import { rulesHtml } from './rules.js';
import { renderSummary } from './ui-results.js';
import { renderAside } from './ui-aside.js';
import { makeSortable } from './sortable.js';
import { shareEasy, shareHard, share } from './share.js';

const PER_DAY = 4; // countries per mode
const CATEGORIES_PER_DAY = 3; // = pages
const params = new URLSearchParams(location.search);
if (params.has('reset')) clearAll();
migrateStorage(); // saves from before Classic was renamed Easy (storage.js)

const date = getPlayDate();
const key = dateKey(date);
const number = puzzleNumber(date);
const todayKey = dateKey(new Date());
const isToday = key === todayKey;
const todayNumber = puzzleNumber(new Date());

// The points for this puzzle's date (src/scoring-config.js): everyone playing it gets the same.
const rules = rulesFor(key);
useRules(rules);
if (import.meta.env?.DEV) configProblems().forEach((p) => console.error(`src/scoring-config.js: ${p}`));

// If the URL asked for a date that isn't allowed (future, before launch, or nonsense),
// rewrite the address bar to what's actually being played.
if (params.has('date') && params.get('date') !== key) {
  const url = new URL(location.href);
  if (isToday) url.searchParams.delete('date');
  else url.searchParams.set('date', key);
  history.replaceState(null, '', url);
}

// Today's 3 categories (shared by both modes) and 4 countries per mode (never overlapping).
const puzzle = pickPuzzle(COUNTRIES, CATEGORIES, number, { countryCount: PER_DAY, categoryCount: CATEGORIES_PER_DAY });
const categories = puzzle.categories;
// Hard's comparison tips may name any well-known country except today's (that would give answers away).
setTipContext(COUNTRIES, [...puzzle.easy, ...puzzle.buckets, ...puzzle.hard].map((c) => c.iso2));

const MODES = {
  easy: {
    label: 'Easy',
    title: 'Rank the countries',
    max: maxScore(CATEGORIES_PER_DAY, PER_DAY),
    asideNote: `Right spot ${rules.easy.pointsByPlacesOff[0]} pts · one off ${rules.easy.pointsByPlacesOff[1] ?? 0} · up to ${maxScore(CATEGORIES_PER_DAY, PER_DAY)} today`,
    countries: puzzle.easy,
    fresh: () => newGame(categories, PER_DAY),
    isValid: (s) => isValidState(s, categories, PER_DAY),
    render: (s, c, page) => renderEasy(s, c, categories, page),
    check: (s, key, c) => checkRound(s, key, c, categories),
    legend: EASY_LEGEND,
    spotOn: (r, cat) => easySpotOn(r, cat, puzzle.easy),
    shareText: (r) => shareEasy(number, r, categories),
  },
  // Classic: the ranges mode. Its id is "buckets" because "classic" meant the ranking game
  // (now Easy) until December 2026, in saves and links (storage.js).
  buckets: {
    label: 'Classic',
    title: 'Pick the right range',
    max: CATEGORIES_PER_DAY * roundMaxOf('classic', PER_DAY),
    asideNote: `Right range ${rules.classic.pointsByBucketsOff[0]} pts · one off ${rules.classic.pointsByBucketsOff[1] ?? 0} · up to ${CATEGORIES_PER_DAY * roundMaxOf('classic', PER_DAY)} today`,
    countries: puzzle.buckets,
    fresh: () => newClassicGame(categories, PER_DAY),
    isValid: (s) => isValidClassicState(s, categories, PER_DAY),
    render: (s, c, page) => renderClassic(s, c, categories, page),
    check: (s, key, c) => checkClassicRound(s, key, c, categories),
    legend: classicLegend(),
    spotOn: (r, cat) => classicSpotOn(r, cat, puzzle.buckets),
    shareText: (r) => shareClassic(number, r, categories),
  },
  hard: {
    label: 'Hard',
    title: 'Guess the exact value',
    max: CATEGORIES_PER_DAY * roundMaxOf('hard', PER_DAY),
    asideNote: `Up to ${hardBest()} per country, ${CATEGORIES_PER_DAY * roundMaxOf('hard', PER_DAY)} today`,
    countries: puzzle.hard,
    fresh: () => newHardGame(categories, PER_DAY),
    isValid: (s) => isValidHardState(s, categories, PER_DAY),
    render: (s, c, page) => renderHard(s, c, categories, page),
    check: (s, key, c) => checkHardRound(s, key, c, categories),
    legend: hardLegend(),
    spotOn: (r, cat) => hardSpotOn(r, cat, puzzle.hard),
    shareText: (r) => shareHard(number, r, categories, undefined, { hints: usedHints(state) }),
  },
};

let mode;
let state;
let result;
let page = 0; // which round's page is showing; not saved (a visit resumes at the next unchecked round)
// 'home' (in front of the game), 'rounds' (the round pages) or 'results' (the results
// screen, once the game is done).
let view = 'rounds';
const current = () => MODES[mode];

function draw() {
  stopReveal();
  result = current().render(state, current().countries, page);
  const done = state.status === 'done';
  // A finished game keeps the score the player saw, even if it was played under older rules.
  if (done && Number.isFinite(state.score)) result = { ...result, total: state.score };
  const showHome = view === 'home';
  const showResults = !showHome && done && view === 'results';
  document.body.dataset.view = showHome ? 'home' : showResults ? 'results' : 'rounds';
  document.getElementById('home').hidden = !showHome;
  document.getElementById('home-btn').hidden = showHome;
  // The results screen replaces the round pages; "Review rounds" brings them back.
  document.getElementById('play').hidden = showHome || showResults;
  document.getElementById('results-btn').hidden = !done || showResults;
  if (showHome) renderHome({ number, categories, modes: homeModes() });
  else if (!showResults) {
    renderAside({
      modeKey: mode, modeLabel: current().label, legend: current().legend, scoringNote: current().asideNote,
      categories, page, state, result, countries: current().countries,
    });
  }
  renderSummary({
    done: showResults, result, categories,
    stats: done ? loadStats(mode) : null,
    modeLabel: current().label,
    counted: isToday,
    legend: current().legend,
    number,
    shareTitle: showResults ? current().shareText(result).split('\n')[0] : '',
    otherMode: showResults ? unfinishedOtherMode() : null,
  });
  renderStreakChip(liveStreak(loadStats(mode), todayNumber), current().label);
}

/** The first other mode not finished today, to offer from the results screen (null when all are). */
function unfinishedOtherMode() {
  const other = Object.keys(MODES).find((m) => {
    if (m === mode) return false;
    const saved = loadProgress(key, m);
    return !(MODES[m].isValid(saved) && saved.status === 'done');
  });
  return other ? { key: other, label: MODES[other].label } : null;
}

/** Each mode's card on the home screen, from its saved game. */
function homeModes() {
  return Object.entries(MODES).map(([key_, m]) => {
    const saved = key_ === mode ? state : loadProgress(key, key_);
    const game = m.isValid(saved) ? saved : null;
    const round = game ? currentRound(game, categories) + 1 : 1;
    return {
      key: key_, label: m.label, max: m.max, score: game?.score,
      ...modeCardStatus(game, { title: m.title, max: m.max, round, rounds: categories.length }),
    };
  });
}

function showView(next) {
  view = next;
  if (view === 'rounds') page = 0;
  showMessage('');
  draw();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** Opens a mode: its next unchecked round, or its results once done. { home } stays on home. */
function switchMode(next, { home = false } = {}) {
  mode = MODES[next] ? next : 'buckets';
  saveSetting('mode', mode);
  const saved = loadProgress(key, mode);
  state = current().isValid(saved) ? saved : current().fresh();
  // Pick up where the player left off; a finished game opens on its results.
  page = state.status === 'done' ? 0 : currentRound(state, categories);
  view = home ? 'home' : state.status === 'done' ? 'results' : 'rounds';
  renderChrome(mode, number);
  draw();
  showMessage('');
  if (state.status === 'done' && isToday) startCountdown(msUntilTomorrow);
}

function update(next) {
  state = next;
  saveProgress(key, state, mode);
}

function goToPage(next) {
  const target = Math.min(categories.length - 1, Math.max(0, next));
  // Rounds are played in order: only checked rounds and the next one can be opened.
  if (!isLocked(state, categories[target].key) && target !== currentRound(state, categories)) return;
  page = target;
  showMessage('');
  draw();
}

// ---------- Date picker ----------
// Only launch day..today can be picked. Past puzzles are playable but don't count toward stats.

const picker = document.getElementById('date-picker');
picker.min = dateKey(LAUNCH_DATE);
picker.max = todayKey;
picker.value = key;
document.getElementById('date-text').textContent = longDate(date);
document.getElementById('other-days-btn').addEventListener('click', () => openDatePicker(picker));
document.getElementById('archive-banner').hidden = isToday;
document.getElementById('next-puzzle').hidden = !isToday;
document.getElementById('home-next').hidden = !isToday;
if (isToday) startHomeCountdown(msUntilTomorrow);

picker.addEventListener('change', () => {
  // Some mobile browsers ignore min/max on date inputs, so limit the date here too.
  const target = dateKey(resolvePlayDate(parseDateKey(picker.value) ?? new Date()));
  if (target === key) {
    picker.value = key;
    return;
  }
  const url = new URL(location.href);
  url.searchParams.delete('reset');
  if (target === todayKey) url.searchParams.delete('date');
  else url.searchParams.set('date', target);
  location.assign(url);
});

// ---------- Home and How to play ----------

document.getElementById('hero-goat').replaceWith(goatImage('hello', { size: 'lg', alt: "Topo the goat, in an explorer's hat, says hi" }));
document.getElementById('sheet-goat').replaceWith(goatImage('thinking', { size: 'sm' }));
// The same rules text on the home screen and in the How to play dialog.
const rulesText = rulesHtml({ countries: PER_DAY, rounds: CATEGORIES_PER_DAY });
document.getElementById('home-rules').innerHTML = rulesText;
document.getElementById('sheet-rules').innerHTML = rulesText;

const rulesDialog = document.getElementById('rules-dialog');
const openRules = () => rulesDialog.showModal();
document.getElementById('help-btn').addEventListener('click', openRules);
document.getElementById('aside').addEventListener('click', (event) => {
  if (event.target.closest('#aside-help')) openRules();
});
// A click on the scrim (outside the sheet) closes it, like Esc.
rulesDialog.addEventListener('click', (event) => {
  const box = rulesDialog.getBoundingClientRect();
  const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
  if (!inside) rulesDialog.close();
});

// Home sits in front of the game; a ?mode= link still opens that mode straight away.
// Links from before the rename say ?mode=classic for the ranking game, now Easy.
// ?mode=classic opens Classic, the name it shows. New players start on Classic.
const MODE_ALIASES = { classic: 'buckets' };
const asked = params.get('mode');
switchMode(MODE_ALIASES[asked] ?? asked ?? loadSetting('mode', 'buckets'), { home: !params.has('mode') });

// First visit: show the rules once.
if (!loadSetting('seenRules', false)) {
  saveSetting('seenRules', true);
  openRules();
}

// Play / Results on a mode card opens that mode exactly as the tabs do.
document.getElementById('mode-cards').addEventListener('click', (event) => {
  const button = event.target.closest('[data-play]');
  if (!button) return;
  switchMode(button.dataset.play);
  window.scrollTo({ top: 0 });
  document.querySelector('.mode-tabs [aria-selected="true"]').focus();
});

document.getElementById('home-btn').addEventListener('click', () => {
  showView('home');
  document.getElementById('hero-title').focus({ preventScroll: true });
});

// ---------- Events ----------

const pageEl = document.getElementById('page');

document.querySelectorAll('[data-mode-tab]').forEach((tab) => {
  tab.addEventListener('click', () => switchMode(tab.dataset.modeTab));
});

// Paging: steps at the top, Back / Next at the bottom.
document.getElementById('steps').addEventListener('click', (event) => {
  const step = event.target.closest('[data-page]');
  if (step) goToPage(Number(step.dataset.page));
});
document.getElementById('back-btn').addEventListener('click', () => goToPage(page - 1));
document.getElementById('next-btn').addEventListener('click', () => goToPage(page + 1));

// Easy: drag a country to a new place in the list.
function moveOnPage(from, to) {
  if (mode !== 'easy') return;
  update(moveCountry(state, categories[page].key, from, to));
  draw();
}
makeSortable(pageEl, '.rank-item[data-draggable]', moveOnPage);

// Easy: up / down arrows move the focused country, so it works without a mouse too.
pageEl.addEventListener('keydown', (event) => {
  const item = event.target.closest('.rank-item[data-draggable]');
  const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
  if (!item || !step || mode !== 'easy') return;
  event.preventDefault();
  const from = Number(item.dataset.position);
  const to = Math.min(PER_DAY - 1, Math.max(0, from + step));
  if (to === from) return;
  moveOnPage(from, to);
  pageEl.querySelector(`.rank-item[data-position="${to}"]`)?.focus();
});

// Classic: moving a range slider (drag, tap or arrow keys) updates its row live.
pageEl.addEventListener('input', (event) => {
  const input = event.target.closest('input.bucket-input');
  if (!input || mode !== 'buckets') return;
  update(setBucket(state, input.dataset.key, Number(input.dataset.index), Number(input.value)));
  updateClassicCell(input, state, categories, current().countries, page);
});

// Classic: a tap picks the segment under the finger, even the one the empty thumb rests on
// (which fires no input event), so any range can be picked first.
pageEl.addEventListener('pointerdown', (event) => {
  const input = event.target.closest('input.bucket-input');
  if (!input || mode !== 'buckets' || input.disabled) return;
  const box = input.getBoundingClientRect();
  const bucket = Math.min(BUCKET_COUNT - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * BUCKET_COUNT)));
  input.value = bucket;
  update(setBucket(state, input.dataset.key, Number(input.dataset.index), bucket));
  updateClassicCell(input, state, categories, current().countries, page);
});

// Hard: dragging a slider updates its row live.
pageEl.addEventListener('input', (event) => {
  const input = event.target.closest('input[type=range]');
  if (!input || mode !== 'hard') return;
  update(setGuess(state, input.dataset.key, Number(input.dataset.index), Number(input.value)));
  updateHardCell(input, state, categories, current().countries, page);
});

// Hard: touching a slider without moving it also counts as a guess (the middle can be right).
pageEl.addEventListener('pointerdown', (event) => {
  const input = event.target.closest('input[type=range]');
  if (!input || mode !== 'hard' || input.disabled) return;
  const index = Number(input.dataset.index);
  if (state.guesses[input.dataset.key][index] != null) return;
  update(setGuess(state, input.dataset.key, index, Number(input.value)));
  updateHardCell(input, state, categories, current().countries, page);
});

// Hard: a typed guess is read when the box is left or Enter is pressed.
pageEl.addEventListener('change', (event) => {
  const box = event.target.closest('input.slider-value');
  if (!box || mode !== 'hard') return;
  const cat = categories.find((c) => c.key === box.dataset.key);
  const guess = readGuess(cat, box.value);
  const { min, max } = cat.slider;
  if (guess == null) {
    if (box.value.trim()) showMessage('Type a number, like 67, 1.4B or 350k.');
  } else {
    // Any guess moved inside the range says so: the box then shows the end value, not the typed one.
    showMessage(guess.clamped
      ? `${cat.label} goes from ${cat.format(min)} to ${cat.format(max)}, so your guess was moved to the end.`
      : '');
    update(setGuess(state, cat.key, Number(box.dataset.index), toPosition(cat, guess.value)));
  }
  updateHardCell(box, state, categories, current().countries, page); // shows the guess, or undoes bad text
  // The tip line isn't live (it changes on every drag step); a typed guess announces it once,
  // 500ms after typing stops, unless a message about the guess is showing instead.
  clearTimeout(tipTimer);
  if (guess && !guess.clamped) {
    const line = document.getElementById(box.getAttribute('aria-describedby'));
    tipTimer = setTimeout(() => {
      // Only an opened tip is read out (a closed one is just the range and a button).
      if (line?.isConnected && line.querySelector('b')) showMessage(line.textContent);
    }, 500);
  }
});

// Hard: Compare opens that row's tip, which then stays open (saved; marked in the share text).
pageEl.addEventListener('click', (event) => {
  const button = event.target.closest('button.tip-toggle');
  if (!button || mode !== 'hard') return;
  update(openHint(state, button.dataset.key, Number(button.dataset.index)));
  const row = button.closest('.guess-row');
  const slider = row.querySelector('input[type=range]');
  updateHardCell(slider, state, categories, current().countries, page);
  // The button is gone: focus moves to the row's slider, and the tip is read out once.
  slider.focus();
  showMessage(row.querySelector('.tip').textContent);
});

// Typing again cancels a tip announcement still waiting.
let tipTimer;
pageEl.addEventListener('input', (event) => {
  if (event.target.matches('input.slider-value')) clearTimeout(tipTimer);
});

// Hard: Enter moves to the next box (which also commits this one); after the last, to Next / Submit.
pageEl.addEventListener('keydown', (event) => {
  const box = event.target.closest('input.slider-value');
  if (!box || event.key !== 'Enter') return;
  event.preventDefault();
  const boxes = [...pageEl.querySelectorAll('input.slider-value')];
  const next = boxes[boxes.indexOf(box) + 1];
  box.blur(); // commits the guess first, which can enable Submit
  if (next) next.focus();
  else [document.getElementById('next-btn'), document.getElementById('submit-btn')].find((b) => !b.hidden)?.focus();
});

// Clicking or tabbing into a typing box selects its contents, so typing replaces them.
pageEl.addEventListener('focusin', (event) => {
  if (event.target.matches('input[type=text]')) event.target.select();
});

// Check: locks the current round and shows its score. The last round finishes the game: it
// stays on screen while its reveal plays out, then "See results" appears and takes focus.
document.getElementById('submit-btn').addEventListener('click', () => {
  const cat = categories[page];
  update(current().check(state, cat.key, current().countries));
  if (state.status === 'done' && isToday) {
    recordResult(number, state.score, mode); // before drawing, so the summary's stats include today
    startCountdown(msUntilTomorrow);
  }
  if (state.status === 'done') {
    draw();
    const resultsBtn = document.getElementById('results-btn');
    resultsBtn.hidden = true; // until the reveal is over
    playReveal(pageEl, {
      onEnd: ({ interrupted }) => {
        if (view !== 'rounds') return; // already left for results or home
        resultsBtn.hidden = false;
        if (!interrupted) resultsBtn.focus({ preventScroll: true });
      },
    });
  } else {
    draw();
    document.getElementById('next-btn').focus();
    playReveal(pageEl); // visual only: the round is already drawn as checked
  }
  // The live region says what the reveal shows: "Round 1: 22 of 40. Malaysia spot on."
  if (isLocked(state, cat.key)) {
    const said = roundAnnouncement(categories.indexOf(cat), result.rows[cat.key], current().spotOn(result, cat));
    showMessage(state.status === 'done' ? `${said} Final score: ${result.total} of ${result.max}.` : said);
  }
});

document.getElementById('review-btn').addEventListener('click', () => showView('rounds'));
document.getElementById('other-mode-btn').addEventListener('click', (event) => {
  switchMode(event.currentTarget.dataset.mode);
  window.scrollTo({ top: 0 });
  document.querySelector('.mode-tabs [aria-selected="true"]').focus();
});
document.getElementById('results-btn').addEventListener('click', () => {
  showView('results');
  document.getElementById('review-btn').focus({ preventScroll: true });
});

document.getElementById('share-btn').addEventListener('click', async () => {
  showMessage(await share(current().shareText(result)));
});

document.getElementById('stats-btn').addEventListener('click', () => {
  renderStats(loadStats(mode), current().label);
  document.getElementById('stats-dialog').showModal();
});
