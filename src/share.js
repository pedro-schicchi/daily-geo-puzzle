import { band } from './hard.js';

const SQUARE = { exact: '🟩', close: '🟨', miss: '🟥' };
const CLASSIC_BANDS = ['exact', 'close', 'miss']; // by distance from the true rank

function build(title, result, categories, cellBand) {
  const lines = categories.map(({ key }) => result.rows[key].cells.map((c) => SQUARE[cellBand(c)]).join(''));
  return `${title}: ${result.total}/${result.max}\n${lines.join('\n')}\n${location.origin}${location.pathname}`;
}

/** One emoji row per category, one square per country. */
export function shareClassic(number, result, categories) {
  return build(`Daily Geo #${number}`, result, categories, (c) => CLASSIC_BANDS[Math.min(c.distance, 2)]);
}

export function shareHard(number, result, categories) {
  return build(`Daily Geo #${number} (Hard)`, result, categories, (c) => band(c.points));
}

/** Uses the phone's share sheet when available, otherwise copies to the clipboard. */
export async function share(text) {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return 'Shared!';
    } catch {
      /* user cancelled: fall through to clipboard */
    }
  }
  await navigator.clipboard.writeText(text);
  return 'Copied to clipboard!';
}
