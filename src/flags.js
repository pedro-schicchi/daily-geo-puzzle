// Country flags: the emoji flag where the platform draws one (iPhone, Mac, Android, Linux),
// otherwise a small SVG from the flag-icons package (MIT). Windows has no flag emoji: it
// shows the two letters ("BR") instead, hence the fallback.
//
// The SVGs are bundled with the app rather than loaded from a CDN: no third-party requests,
// and they work offline (as a home-screen app or inside a native wrapper). Each flag is its
// own file, downloaded only when it's shown.

/** "BR" -> "🇧🇷": two regional-indicator letters. Empty for anything that isn't a 2-letter code. */
export function flagEmoji(iso2) {
  if (!/^[a-z]{2}$/i.test(iso2 ?? '')) return '';
  return [...iso2.toUpperCase()].map((ch) => String.fromCodePoint(0x1f1e6 + ch.charCodeAt(0) - 65)).join('');
}

// URL of every flag SVG, keyed by lower-case code ("br"). Only the URLs are in the bundle.
const SVG_URLS = Object.fromEntries(
  Object.entries(import.meta.glob('/node_modules/flag-icons/flags/4x3/*.svg', {
    eager: true, query: '?url&no-inline', import: 'default',
  })).map(([path, url]) => [path.match(/\/([a-z0-9-]+)\.svg$/)[1], url]), // regional flags have digits: pt-20.svg
);

let emojiSupported;
/**
 * True if this device draws flag emoji as flags. Draws 🇺🇸 on a small canvas: a real flag
 * has colour; the letter fallback is black or grey. `?flags=emoji` or `?flags=svg` forces one.
 */
export function supportsFlagEmoji() {
  if (emojiSupported !== undefined) return emojiSupported;
  const forced = new URLSearchParams(location.search).get('flags');
  if (forced === 'emoji' || forced === 'svg') return (emojiSupported = forced === 'emoji');
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.textBaseline = 'top';
    ctx.font = '28px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.fillText(flagEmoji('US'), 0, 0);
    const pixels = ctx.getImageData(0, 0, 32, 32).data;
    emojiSupported = false;
    for (let i = 0; i < pixels.length; i += 4) {
      const [r, g, b, a] = [pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3]];
      if (a > 0 && (Math.abs(r - g) > 40 || Math.abs(g - b) > 40)) return (emojiSupported = true);
    }
  } catch {
    emojiSupported = false;
  }
  return emojiSupported;
}

/** The flag to put before a country's name. Decorative: the name is right next to it. */
export function flagElement(iso2) {
  const code = (iso2 ?? '').toLowerCase();
  if (supportsFlagEmoji() && flagEmoji(code)) {
    return Object.assign(document.createElement('span'), { className: 'flag flag-emoji', textContent: flagEmoji(code), ariaHidden: 'true' });
  }
  if (!SVG_URLS[code]) return null;
  return Object.assign(document.createElement('img'), {
    className: 'flag flag-svg', src: SVG_URLS[code], alt: '', width: 20, height: 15, loading: 'lazy', decoding: 'async',
  });
}
