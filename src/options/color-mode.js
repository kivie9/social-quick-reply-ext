// Light / dark / follow-the-system for this settings page only (the ✨ panel has its own looks).
// The choice is kept in this page's localStorage: it is a display preference, not user data.

const KEY = 'gogium-color-mode';
const MODES = ['auto', 'light', 'dark'];

/** @returns {string} */
function saved() {
  try {
    const value = localStorage.getItem(KEY);
    return MODES.includes(value ?? '') ? /** @type {string} */ (value) : 'auto';
  } catch {
    return 'auto';
  }
}

/** @param {string} mode */
function apply(mode) {
  const root = document.documentElement;
  if (mode === 'auto') root.removeAttribute('data-mode');
  else root.setAttribute('data-mode', mode);
  for (const button of document.querySelectorAll('.mode [data-mode]')) {
    button.setAttribute('aria-pressed', String(/** @type {HTMLElement} */ (button).dataset.mode === mode));
  }
}

/** Wires the Tự động / Sáng / Tối buttons in the sidebar. */
export function initColorMode() {
  apply(saved());
  for (const button of document.querySelectorAll('.mode [data-mode]')) {
    button.addEventListener('click', () => {
      const mode = /** @type {HTMLElement} */ (button).dataset.mode ?? 'auto';
      try {
        if (mode === 'auto') localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, mode);
      } catch {
        // Private mode or blocked storage: the choice just lasts until the page closes.
      }
      apply(mode);
    });
  }
}
