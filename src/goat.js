// Topo the goat: which expression to show, and what it says. Presentation only: reads scores,
// never decides them. See docs/design-spec.md section 8.

// URL of every goat SVG, keyed by expression ("close"). Bundled like the flags (flags.js).
const GOAT_URLS = Object.fromEntries(
  Object.entries(import.meta.glob('./assets/goat/*.svg', {
    eager: true, query: '?url&no-inline', import: 'default',
  })).map(([path, url]) => [path.match(/goat-([a-z-]+)\.svg$/)[1], url]),
);

/** URL of a goat expression's SVG. */
export function goatUrl(expression) {
  return GOAT_URLS[expression] ?? '';
}

/** Share of the maximum for each result expression, best first (spec: ≥ 85%, 50–84%, below). */
const MOODS = [
  { mood: 'spot-on', minRatio: 0.85 },
  { mood: 'close', minRatio: 0.5 },
  { mood: 'miss', minRatio: 0 },
];

/** 'spot-on' | 'close' | 'miss' for a round's or a day's points. */
export function goatMood(points, max) {
  const ratio = max > 0 ? points / max : 0;
  return MOODS.find(({ minRatio }) => ratio >= minRatio).mood;
}

/** Results titles by mood. */
export const MOOD_TITLES = { 'spot-on': 'Summit!', close: 'Good climb!', miss: 'Lost in the fog' };

/** Alt text where the goat carries the result (the reveal, the results hero). */
export const MOOD_ALT = {
  'spot-on': 'Topo the goat plants a flag: spot on',
  close: 'Topo the goat winks: close',
  miss: 'Topo the goat fell over: miss',
};

/**
 * An <img> of Topo. Decorative (alt="") unless alt is given.
 *   expression: hello | thinking | spot-on | close | miss | streak
 *   size: sm | md | lg (the --goat-* tokens)
 */
export function goatImage(expression, { size = 'md', alt = '', className = '' } = {}) {
  return Object.assign(document.createElement('img'), {
    className: `goat goat-${size} ${className}`.trim(),
    src: goatUrl(expression),
    alt,
    decoding: 'async',
  });
}

/** "Malaysia", "Malaysia and Peru", "Malaysia, Peru and Chad". */
export function listNames(names) {
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** What Topo says under a checked round. `spotOn` names the countries that were spot on. */
export function roundLine(mood, spotOn) {
  const names = listNames(spotOn);
  if (mood === 'spot-on') return 'Flag planted. Summit!';
  if (mood === 'close') return names ? `Good climb! ${names} spot on.` : 'Good climb!';
  return names ? `Lost in the fog, but ${names} spot on.` : 'Lost in the fog. Happens to every goat.';
}

/** What Topo muses beside a round that isn't checked yet (the desktop aside). */
export function thinkingLine(modeKey, countries) {
  const [a, b] = countries.map((c) => c.name);
  if (modeKey === 'easy') return `${a} or ${b} on top? I always mix those two up.`;
  if (modeKey === 'buckets') return `${a} and ${b} in the same range? Could be. Close ranges still score.`;
  return `Not sure about ${b}? Trust your gut: close still scores.`;
}

/** The #message announcement after a check: "Round 1: 22 of 40. Malaysia spot on." */
export function roundAnnouncement(roundIndex, row, spotOn) {
  const names = listNames(spotOn);
  return `Round ${roundIndex + 1}: ${row.points} of ${row.max}.${names ? ` ${names} spot on.` : ''}`;
}

/** Streak milestones that earn the streak goat on the chip: 3, 7, 14, 30, 50, 100, then every 100. */
export function isStreakMilestone(streak) {
  return [3, 7, 14, 30, 50].includes(streak) || (streak >= 100 && streak % 100 === 0);
}
