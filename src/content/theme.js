// Decides whether the extension UI should use its dark palette, matching what
// the user actually sees around the comment box.

/** Relative luminance below this counts as a dark background (0 = black, 1 = white). */
const DARK_LUMINANCE = 0.4;

/**
 * @param {string} color  computed CSS colour, e.g. "rgb(36, 37, 38)" or "rgba(0, 0, 0, 0)"
 * @returns {{ luminance: number, opaque: boolean } | null}
 */
export function parseColor(color) {
  const match = color.match(/rgba?\(([^)]+)\)/u);
  if (!match) return null;
  const [r, g, b, a = 1] = match[1].split(/[\s,/]+/u).filter(Boolean).map(Number);
  if ([r, g, b, a].some((n) => Number.isNaN(n))) return null;
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return { luminance: 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b), opaque: a >= 0.5 };
}

/**
 * Facebook marks dark mode with a class on <html>; when that is missing (the
 * class can change), fall back to the first opaque background behind the
 * comment box, then to the system setting.
 * @param {Document} doc
 * @param {Element | null} near
 * @param {string | null} darkClass  Facebook's dark-mode class; X and Threads have none
 * @returns {boolean}
 */
export function detectDarkTheme(doc, near, darkClass) {
  if (darkClass && doc.documentElement.classList.contains(darkClass)) return true;
  const win = doc.defaultView;
  if (!win) return false;
  for (let node = near; node; node = node.parentElement) {
    const parsed = parseColor(win.getComputedStyle(node).backgroundColor);
    if (parsed?.opaque) return parsed.luminance < DARK_LUMINANCE;
  }
  return win.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}
