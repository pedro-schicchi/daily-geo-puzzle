// Both modes give every cell a band ('great' | 'close' | 'miss': hard.js BANDS for Hard,
// game.js cellBand for Classic), so the grid is one path: one square per cell's band.
const SQUARE = { great: '🟩', close: '🟨', miss: '🟥' };

function build(title, result, categories, url) {
  const lines = categories.map(({ key }) => result.rows[key].cells.map((c) => SQUARE[c.band]).join(''));
  return `${title}: ${result.total}/${result.max}\n${lines.join('\n')}\n${url}`;
}

const pageUrl = () => `${location.origin}${location.pathname}`;

/** One emoji row per category, one square per country. */
export function shareClassic(number, result, categories, url = pageUrl()) {
  return build(`Daily Geo #${number}`, result, categories, url);
}

export function shareHard(number, result, categories, url = pageUrl()) {
  return build(`Daily Geo #${number} (Hard)`, result, categories, url);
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
