// Results screen: the final score as height climbed up a mountain, the streak, each round's
// squares, the player's statistics and a preview of what sharing sends. Draws state only.

import { $, el, fill, verdict, statsHtml } from './ui.js';
import { goatMood, goatImage, goatUrl, MOOD_TITLES } from './goat.js';

// The mountain (viewBox 320 x 170) and the trail Topo climbs, from the foot to the summit flag.
const TRAIL = [[30, 168], [70, 150], [104, 140], [96, 118], [130, 100], [122, 80], [146, 58], [160, 30]];

/**
 * The point `t` (0..1) of the way along a polyline, and the polyline up to there.
 * Returns { x, y, path: [[x, y], ...] }.
 */
export function trailPoint(points, t) {
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let left = Math.min(1, Math.max(0, t)) * lengths.reduce((a, b) => a + b, 0);
  const path = [points[0]];
  for (let i = 0; i < lengths.length; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if (left <= lengths[i]) {
      const f = lengths[i] ? left / lengths[i] : 0;
      const end = [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f];
      path.push(end);
      return { x: end[0], y: end[1], path };
    }
    left -= lengths[i];
    path.push(points[i + 1]);
  }
  const [x, y] = points[points.length - 1];
  return { x, y, path };
}

/** "2 green, 1 amber, 1 red": the band squares in words. */
export function squaresLabel(bands) {
  const names = { great: 'green', close: 'amber', miss: 'red' };
  return Object.entries(names)
    .map(([b, name]) => [bands.filter((x) => x === b).length, name])
    .filter(([n]) => n > 0)
    .map(([n, name]) => `${n} ${name}`)
    .join(', ');
}

function squares(bands, className = 'squares') {
  const row = el('span', { className }, ...bands.map((b) => el('i', { className: `sq ${b}` })));
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', squaresLabel(bands));
  return row;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs, text) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text != null) node.textContent = text;
  return node;
}
const pathD = (pts) => `M${pts.map(([x, y]) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join(' L')}`;

/** Score as altitude: Topo stands total/max of the way up; the summit flag is a perfect day. */
export function mountainSvg(total, max, mood) {
  const ratio = max > 0 ? total / max : 0;
  const at = trailPoint(TRAIL, ratio);
  const svg = svgEl('svg', {
    class: 'mountain', viewBox: '0 0 320 170', role: 'img',
    'aria-label': `Topo climbed ${Math.round(ratio * 100)}% of the way to the summit`,
  });
  svg.append(
    svgEl('path', { class: 'rock', d: 'M0 170 L62 104 L92 122 L160 22 L214 92 L244 70 L320 170 Z' }),
    svgEl('path', { class: 'snow', d: 'M160 22 L180 52 L170 47 L161 56 L151 46 L142 50 Z' }),
    svgEl('path', { class: 'contour', d: 'M38 150 Q90 138 130 146 T260 142 M80 126 Q120 112 168 120 T236 112 M122 84 Q150 76 190 82' }),
    svgEl('path', { class: 'trail', d: pathD(TRAIL) }),
    svgEl('path', { class: 'trail-done', d: pathD(at.path), pathLength: 1 }),
    svgEl('path', { class: 'summit-flag', d: 'M160 22 V4 L174 9 L160 14' }),
    svgEl('text', { x: 180, y: 14 }, String(max)),
    svgEl('image', { class: 'mountain-goat', href: goatUrl(mood), x: Math.round(at.x - 24), y: Math.round(at.y - 44), width: 48, height: 48 }),
  );
  if (total < max) svg.append(svgEl('text', { x: Math.round(at.x + 22), y: Math.round(at.y + 4) }, String(total)));
  return svg;
}

/**
 * The results screen.
 *   done: show it (false hides it); result: the scored board; stats: this mode's statistics
 *   counted: today's puzzle (earlier ones don't count); number, modeLabel, legend
 *   shareTitle: the first line of the share text; otherMode: { key, label } to offer, or null
 */
export function renderSummary({ done, result, categories, stats, modeLabel, counted, legend, number, shareTitle, otherMode }) {
  $('result').hidden = !done;
  if (!done) return;
  const mood = goatMood(result.total, result.max);
  $('result-eyebrow').textContent = `Daily Geo #${number} · ${modeLabel} · final score`;
  $('result-title').textContent = MOOD_TITLES[mood];
  $('result-score').textContent = String(result.total);
  $('result-max').textContent = ` / ${result.max}`;
  $('result-detail').textContent = verdict(result.total / result.max);
  fill($('mountain'), mountainSvg(result.total, result.max, mood));

  // The streak banner: today's game only (earlier puzzles don't count).
  const streak = counted ? stats.streak : 0;
  $('streak-banner').hidden = streak < 1;
  fill($('streak-goat'), goatImage('streak', { size: 'sm' }));
  $('streak-days').textContent = `${streak} ${streak === 1 ? 'day' : 'days'}`;
  $('streak-note').textContent = `${modeLabel} streak · best ${stats.maxStreak}`;

  $('other-mode-wrap').hidden = !otherMode;
  if (otherMode) {
    $('other-mode-btn').textContent = `Play ${otherMode.label}`;
    $('other-mode-btn').dataset.mode = otherMode.key;
  }

  fill($('round-list'), ...categories.map((cat) => {
    const row = result.rows[cat.key];
    return el('li', { className: `round-row ${row.band}` },
      el('span', { className: 'name' }, cat.label),
      squares(row.cells.map((c) => c.band)),
      el('strong', { className: 'points' }, `${row.points} / ${row.max}`));
  }));
  const [great, close, miss] = legend;
  $('legend-great').textContent = great;
  $('legend-close').textContent = close;
  $('legend-miss').textContent = miss;

  $('summary-stats-title').textContent = `Your ${modeLabel} statistics`;
  $('summary-stats').innerHTML = statsHtml(stats) +
    (counted ? '' : '<p class="muted">This was an earlier puzzle, so it isn\'t counted here.</p>');

  // What sharing sends, drawn: the same title line and grid (share.js builds the text).
  fill($('share-preview'),
    el('div', {},
      el('p', { className: 'share-title' }, shareTitle),
      el('div', { className: 'share-grid' }, ...categories.map((cat) => squares(result.rows[cat.key].cells.map((c) => c.band))))),
    goatImage(mood, { size: 'md' }));
}
