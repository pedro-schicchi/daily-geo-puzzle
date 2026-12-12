// Home screen: the day's hero, today's categories, one card per mode and the countdown.
// Reads saved state, draws it; the Play buttons are wired in main.js.

import { $, el, fill, svgIcon } from './ui.js';

/** "05:12:33" for a number of milliseconds (never negative). */
export function formatCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const pad = (x) => String(x).padStart(2, '0');
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

/**
 * What a mode's card says, from its saved game (null when there is none or it isn't valid).
 * Returns { status: 'new' | 'playing' | 'done', note }.
 */
export function modeCardStatus(saved, { title, max, round, rounds }) {
  if (saved?.status === 'done') return { status: 'done', note: `Done · ${saved.score}/${max}` };
  if (saved?.locked?.length) return { status: 'playing', note: `Round ${round} of ${rounds} · ${title}` };
  return { status: 'new', note: `${title} · up to ${max}` };
}

const doneIcon = () => svgIcon('0 0 16 16', [
  ['circle', { cx: 8, cy: 8, r: 7, class: 'done-disc' }],
  ['path', { d: 'M4.5 8.2l2.3 2.3 4.7-4.8', class: 'done-tick' }],
], { width: 16, height: 16 });

function modeCard({ key, label, status, note, score, max }) {
  const done = status === 'done';
  const button = el('button', { type: 'button', className: done ? 'btn btn-secondary' : 'btn btn-lg' }, done ? 'Results' : 'Play');
  button.dataset.play = key;
  button.setAttribute('aria-label', done ? `${label} results` : `Play ${label}`);
  const line = done
    ? el('p', { className: 'status' }, doneIcon(), el('span', {}, 'Done · ', el('span', { className: 'done-score' }, String(score)), `/${max}`))
    : el('p', { className: 'status' }, note);
  return el('article', { className: `card mode-card${done ? ' is-done' : ''}` }, el('h2', {}, label), button, line);
}

/**
 *   number: puzzle number; categories: today's three
 *   modes: [{ key, label, status, note, score, max }]
 */
export function renderHome({ number, categories, modes }) {
  $('home-number').textContent = `Puzzle #${number}`;
  fill($('today-cats'), ...categories.map((cat) => el('span', { className: 'chip' }, cat.label)));
  fill($('mode-cards'), ...modes.map(modeCard));
}

let homeTimer;
/** Ticks the home screen's "Next puzzle in". Unlike the results countdown it never reloads. */
export function startHomeCountdown(msUntil) {
  clearInterval(homeTimer);
  const end = Date.now() + msUntil();
  const tick = () => { $('home-countdown').textContent = formatCountdown(end - Date.now()); };
  tick();
  homeTimer = setInterval(tick, 1000);
}
