// Every mode gives every cell a band ('great' | 'close' | 'miss': src/scoring.js band() for Classic
// and Hard, game.js cellBand for Easy), so the grid is one path: one square per cell's band.
// The order bonus never colours a square.
const SQUARE = { great: '🟩', close: '🟨', miss: '🟥' };

// A 💡 after the score tells friends a comparison tip was opened that day (Hard only).
function build(title, result, categories, url, hints = false) {
  const lines = categories.map(({ key }) => result.rows[key].cells.map((c) => SQUARE[c.band]).join(''));
  return `${title}: ${result.total}/${result.max}${hints ? ' 💡' : ''}\n${lines.join('\n')}\n${url}`;
}

const pageUrl = () => `${location.origin}${location.pathname}`;

/** One emoji row per category, one square per country. */
export function shareEasy(number, result, categories, url = pageUrl()) {
  return build(`Daily Geo #${number} (Easy)`, result, categories, url);
}

/** Classic (the ranges mode): one square per guess, coloured by its band. */
export function shareClassic(number, result, categories, url = pageUrl()) {
  return build(`Daily Geo #${number} (Classic)`, result, categories, url);
}

/** { hints }: true when any comparison tip was opened that day. */
export function shareHard(number, result, categories, url = pageUrl(), { hints = false } = {}) {
  return build(`Daily Geo #${number} (Hard)`, result, categories, url, hints);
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
