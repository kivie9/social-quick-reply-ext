/**
 * Creates the single host element that holds all extension UI inside a closed
 * shadow root, isolated from the page's scripts and styles.
 * @param {Document} doc
 * @param {{ css: string, zIndex: number }} options
 */
export function createOverlay(doc, { css, zIndex }) {
  const host = doc.createElement('gogium-overlay');
  host.style.setProperty('position', 'fixed', 'important');
  host.style.setProperty('top', '0', 'important');
  host.style.setProperty('left', '0', 'important');
  host.style.setProperty('width', '0', 'important');
  host.style.setProperty('height', '0', 'important');
  host.style.setProperty('z-index', String(zIndex), 'important');

  const root = host.attachShadow({ mode: 'closed' });
  const style = doc.createElement('style');
  style.textContent = css;
  root.append(style);
  doc.documentElement.append(host);

  return Object.freeze({
    root,
    /** @param {boolean} dark */
    setDarkTheme(dark) {
      if (dark) host.setAttribute('data-theme', 'dark');
      else host.removeAttribute('data-theme');
    },
    /** @param {string} id  a theme id from src/shared/themes.js */
    setStyle(id) {
      host.setAttribute('data-style', id);
    },
    destroy() {
      host.remove();
    },
  });
}
