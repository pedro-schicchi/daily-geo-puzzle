const SQUARES = ['🟩', '🟨', '🟥']; // exact, one off, further

/** One emoji row per category, one square per country. */
export function shareText(number, result, categories) {
  const lines = categories.map(({ key }) =>
    result.rows[key].cells.map((c) => SQUARES[Math.min(c.distance, 2)]).join('')
  );
  return `Daily Geo #${number}: ${result.total}/${result.max}\n${lines.join('\n')}\n${location.origin}${location.pathname}`;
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
