import { authorKeyFromHref } from './author-key.js';

/**
 * @typedef {{
 *   text: string,
 *   author: string,
 *   authorKey: string | null,
 *   comments: string[],
 * }} PostContext
 *
 * @typedef {{
 *   maxPostChars: number, maxComments: number, maxCommentChars: number, maxImageDescriptions: number,
 * }} ReaderLimits
 */

/** @param {string | null | undefined} value */
function clean(value) {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * Finds the post that owns a comment box: the outermost article around it,
 * or the dialog when the post is opened in a modal.
 * @param {HTMLElement} box
 * @param {typeof import('./selectors.js').SELECTORS} selectors
 * @returns {Element | null}
 */
export function findPostContainer(box, selectors) {
  let outermost = null;
  for (let node = box.closest(selectors.article); node; node = node.parentElement?.closest(selectors.article) ?? null) {
    outermost = node;
  }
  return outermost ?? box.closest(selectors.dialog);
}

/**
 * @param {Element} container
 * @param {typeof import('./selectors.js').SELECTORS} selectors
 * @param {ReaderLimits} limits
 */
function readPostText(container, selectors, limits) {
  const marked = container.querySelector(selectors.postMessage);
  let text = clean(marked?.textContent);

  if (!text) {
    // Fallback: text blocks that belong to the post itself, not to comments.
    const blocks = Array.from(container.querySelectorAll(selectors.textBlock)).filter(
      (el) => el.closest(selectors.article) === container || !el.closest(selectors.article),
    );
    text = clean(blocks.map((el) => el.textContent).join(' '));
  }

  const descriptions = Array.from(container.querySelectorAll(selectors.image))
    .filter((img) => !img.closest(selectors.article) || img.closest(selectors.article) === container)
    .map((img) => clean(img.getAttribute('alt')))
    .filter((alt) => alt.length > 10)
    .slice(0, limits.maxImageDescriptions);
  if (descriptions.length > 0) text = `${text}\n[Ảnh: ${descriptions.join(' | ')}]`.trim();

  return text.slice(0, limits.maxPostChars);
}

/**
 * Reads the text of visible comments under the post. Names are not included:
 * only comment bodies are collected, and the prompt labels them "Người 1, 2…".
 * @param {Element} container
 * @param {typeof import('./selectors.js').SELECTORS} selectors
 * @param {ReaderLimits} limits
 */
function readComments(container, selectors, limits) {
  const comments = [];
  for (const article of container.querySelectorAll(selectors.article)) {
    if (article === container) continue;
    const body = article.querySelector(selectors.textBlock);
    const text = clean(body?.textContent).slice(0, limits.maxCommentChars);
    if (text) comments.push(text);
    if (comments.length >= limits.maxComments) break;
  }
  return comments;
}

/**
 * Reads the post around a comment box. Only called after the user clicks ✨.
 * @param {HTMLElement} box
 * @param {{ selectors: typeof import('./selectors.js').SELECTORS, limits: ReaderLimits, includeComments: boolean }} options
 * @returns {PostContext}
 */
export function readPostContext(box, { selectors, limits, includeComments }) {
  const container = findPostContainer(box, selectors);
  if (!container) return { text: '', author: '', authorKey: null, comments: [] };

  const authorLink = container.querySelector(selectors.postAuthorLink);
  const href = authorLink?.getAttribute('href') ?? '';

  return {
    text: readPostText(container, selectors, limits),
    author: clean(authorLink?.textContent).slice(0, 80),
    authorKey: href ? authorKeyFromHref(href, box.ownerDocument.location.href) : null,
    comments: includeComments ? readComments(container, selectors, limits) : [],
  };
}
