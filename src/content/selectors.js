import { deepFreeze } from '../shared/deep-freeze.js';

/**
 * Every Facebook-specific DOM hook lives here, so a Facebook redesign only
 * needs changes in this file. Selectors rely on roles and data attributes,
 * never on Facebook's obfuscated class names, which change often.
 */
export const SELECTORS = deepFreeze({
  /** Rich-text comment or reply box. */
  commentBox: 'div[contenteditable="true"][role="textbox"]',
  /** A post or a comment. Posts contain nested comment articles. */
  article: '[role="article"]',
  /** Post opened in a modal (photo viewer, permalink dialog). */
  dialog: '[role="dialog"]',
  /** Main text of a post, when Facebook marks it. */
  postMessage: [
    '[data-ad-rendering-role="story_message"]',
    '[data-ad-comet-preview="message"]',
    '[data-ad-preview="message"]',
  ].join(', '),
  /** Link on the author's name in a post header. */
  postAuthorLink: 'h2 a[href], h3 a[href], h4 a[href], strong a[href]',
  /** Blocks of user-written text (post body, comment body). */
  textBlock: 'div[dir="auto"]',
  /** Images with Facebook's auto-generated descriptions. */
  image: 'img[alt]',
  /** Class Facebook puts on <html> when dark mode is on. */
  darkModeClass: '__fb-dark-mode',
});

/**
 * Returns the comment box that contains the given node, or null.
 * @param {EventTarget | null} target
 * @param {string} selector
 * @returns {HTMLElement | null}
 */
export function findCommentBox(target, selector = SELECTORS.commentBox) {
  if (!(target instanceof Element)) return null;
  const box = target.closest(selector);
  return box instanceof HTMLElement ? box : null;
}
