import { deepFreeze } from '../shared/deep-freeze.js';

/**
 * Every site-specific DOM hook lives here, so a redesign of Facebook, X or
 * Threads only needs changes in this file. Selectors rely on roles and data
 * attributes, never on obfuscated class names, which change often.
 *
 * Fields:
 *   platform      which site the comment is written for (sent to the AI)
 *   commentBox    the rich-text box the user types a comment or reply in
 *   article       one post or comment
 *   postLayout    "nested": comments sit inside the post's article (Facebook);
 *                 "sequence": replies are sibling articles after the post (X, Threads)
 *   dialog        a post opened in a modal
 *   postMessage   main text of a post, when the site marks it (null: none)
 *   quoteFrame    a quoted post inside a post; its text is not the post's own
 *   postAuthorLink link on the author's name in a post header
 *   textBlock     blocks of user-written text
 *   textBlockSkip text blocks inside these are labels, not post text (null: none)
 *   ignoreTexts   short labels that look like text blocks but are not
 *   inlineButton  clickable elements inside a post body (to find "See more")
 *   seeMoreLabels visible labels of the link that expands a truncated post;
 *                 empty where that link opens another page instead
 *   image         images with written descriptions
 *   darkModeClass class the site puts on <html> in dark mode (null: none)
 *   submit        how a comment is posted: Enter in the box, or the site's button
 */
export const SELECTORS = deepFreeze({
  platform: 'facebook',
  commentBox: 'div[contenteditable="true"][role="textbox"]',
  article: '[role="article"]',
  postLayout: 'nested',
  dialog: '[role="dialog"]',
  postMessage: [
    '[data-ad-rendering-role="story_message"]',
    '[data-ad-comet-preview="message"]',
    '[data-ad-preview="message"]',
  ].join(', '),
  quoteFrame: null,
  postAuthorLink: 'h2 a[href], h3 a[href], h4 a[href], strong a[href]',
  textBlock: 'div[dir="auto"]',
  textBlockSkip: null,
  ignoreTexts: [],
  inlineButton: '[role="button"]',
  seeMoreLabels: ['Xem thêm', 'See more'],
  image: 'img[alt]',
  darkModeClass: '__fb-dark-mode',
  submit: { mode: 'enter', buttonSelector: null, buttonLabels: [] },
});

/** X (Twitter). Covers both the older data-testid markup and the newer one. */
export const X_SELECTORS = deepFreeze({
  platform: 'x',
  commentBox: 'div[contenteditable="true"][role="textbox"], div[contenteditable="true"][data-testid^="tweetTextarea"]',
  article: 'article',
  postLayout: 'sequence',
  dialog: '[role="dialog"]',
  postMessage: '[data-testid="tweetText"], div[dir="auto"][lang]',
  quoteFrame: '[data-slot="embedded-tweet-frame"], div[role="link"][tabindex]',
  postAuthorLink: '[data-testid="User-Name"] a[href], a[href]',
  textBlock: 'div[dir="auto"][lang]',
  textBlockSkip: null,
  ignoreTexts: [],
  inlineButton: '[role="button"], button',
  // "Show more" on X opens the post's own page, so it is never clicked.
  seeMoreLabels: [],
  image: 'img[alt]',
  darkModeClass: null,
  submit: {
    mode: 'button',
    buttonSelector: '[data-testid="tweetButtonInline"], [data-testid="tweetButton"]',
    buttonLabels: ['Reply', 'Post', 'Trả lời', 'Đăng', 'Phản hồi'],
  },
});

/** Threads. Posts are "pressable containers"; replies follow the post. */
export const THREADS_SELECTORS = deepFreeze({
  platform: 'threads',
  commentBox: 'div[contenteditable="true"][role="textbox"]',
  article: '[data-pressable-container="true"]',
  postLayout: 'sequence',
  dialog: '[role="dialog"]',
  postMessage: null,
  quoteFrame: null,
  postAuthorLink: 'a[href^="/@"]',
  textBlock: '[dir="auto"]',
  textBlockSkip: 'a, [role="button"], button, time',
  ignoreTexts: ['·', 'Author', 'Tác giả', 'Translate', 'Dịch', 'Xem bản dịch', 'See translation'],
  inlineButton: '[role="button"]',
  seeMoreLabels: [],
  image: 'img[alt]',
  darkModeClass: null,
  submit: { mode: 'button', buttonSelector: null, buttonLabels: ['Post', 'Reply', 'Đăng', 'Trả lời'] },
});

/**
 * Picks the site's hooks from the page's host name. Unknown hosts (the local
 * test page) get Facebook's.
 * @param {string} hostname
 */
export function selectorsForHost(hostname) {
  const host = hostname.toLowerCase();
  if (host === 'x.com' || host.endsWith('.x.com') || host === 'twitter.com' || host.endsWith('.twitter.com')) return X_SELECTORS;
  if (/(^|\.)threads\.(com|net)$/.test(host)) return THREADS_SELECTORS;
  return SELECTORS;
}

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
