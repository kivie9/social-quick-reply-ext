import { authorKeyFromHref } from './author-key.js';
import { waitFor } from './insertion/run-strategies.js';

/**
 * @typedef {{
 *   text: string,
 *   author: string,
 *   authorKey: string | null,
 *   comments: string[],
 *   truncated: boolean,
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
 * @typedef {typeof import('./selectors.js').SELECTORS | typeof import('./selectors.js').X_SELECTORS | typeof import('./selectors.js').THREADS_SELECTORS} SiteSelectors
 */

/**
 * Posts in the same scope as the box (its dialog, or the whole page), in page order.
 * @param {HTMLElement} box
 * @param {SiteSelectors} selectors
 */
function postsAround(box, selectors) {
  const scope = box.closest(selectors.dialog) ?? box.ownerDocument;
  return { scope, posts: Array.from(scope.querySelectorAll(selectors.article)) };
}

/**
 * Facebook posts in groups and some feeds are plain blocks, not articles; only
 * their comments carry role="article". A box (the comment box, or a reply box
 * under a comment) then has no article around it, so take the smallest block
 * around it that holds the post's own message.
 * @param {HTMLElement} box
 * @param {SiteSelectors} selectors
 * @returns {Element | null}
 */
function enclosingMessage(box, selectors) {
  if (!selectors.postMessage) return null;
  for (let node = box.parentElement; node; node = node.parentElement) {
    if (node.querySelector(selectors.postMessage)) return node;
  }
  return null;
}

/**
 * Finds the post that owns a comment box.
 * Facebook ("nested"): the outermost article around the box.
 * X and Threads ("sequence"): the reply box sits after the post, so it is the
 * last post before the box on the page (or in its dialog).
 * Either way, falls back to the dialog when the post is opened in a modal.
 * @param {HTMLElement} box
 * @param {SiteSelectors} selectors
 * @returns {Element | null}
 */
export function findPostContainer(box, selectors) {
  let outermost = null;
  for (let node = box.closest(selectors.article); node; node = node.parentElement?.closest(selectors.article) ?? null) {
    outermost = node;
  }
  if (outermost) return outermost;
  if (selectors.postLayout !== 'sequence') return enclosingMessage(box, selectors) ?? box.closest(selectors.dialog);

  const { posts } = postsAround(box, selectors);
  let before = null;
  for (const post of posts) {
    if (post.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING) before = post;
    else break;
  }
  return before ?? box.closest(selectors.dialog);
}

/**
 * True when `el` sits inside a quoted post within `container`.
 * @param {Element} el
 * @param {Element} container
 * @param {SiteSelectors} selectors
 */
function inQuote(el, container, selectors) {
  if (!selectors.quoteFrame) return false;
  const frame = el.closest(selectors.quoteFrame);
  return Boolean(frame && frame !== container && container.contains(frame));
}

/**
 * Text the author wrote in one post, without names, times, buttons or quotes.
 * @param {Element} container
 * @param {SiteSelectors} selectors
 */
function ownText(container, selectors) {
  if (selectors.postMessage) {
    const marked = Array.from(container.querySelectorAll(selectors.postMessage)).find((el) => !inQuote(el, container, selectors));
    const text = clean(marked?.textContent);
    if (text) return text;
  }

  // Fallback: text blocks that belong to the post itself, not to comments.
  const ignore = new Set(selectors.ignoreTexts);
  const blocks = Array.from(container.querySelectorAll(selectors.textBlock)).filter((el) => {
    const owner = el.closest(selectors.article);
    if (owner !== container && owner && container.contains(owner)) return false;
    if (inQuote(el, container, selectors)) return false;
    if (selectors.textBlockSkip && (el.closest(selectors.textBlockSkip) || el.querySelector('time'))) return false;
    return !ignore.has(clean(el.textContent));
  });
  // Keep only the outermost blocks so nested ones are not read twice.
  const outer = blocks.filter((el) => !blocks.some((other) => other !== el && other.contains(el)));
  return clean(outer.map((el) => el.textContent).join(' '));
}

const AVATAR_ALT = /profile picture|profile photo|ảnh đại diện|^@/iu;

/**
 * Profile pictures describe the author, not the post: skip them.
 * @param {Element} img
 * @param {string} base
 */
function isAvatar(img, base) {
  if (AVATAR_ALT.test(clean(img.getAttribute('alt')))) return true;
  const link = img.closest('a[href]');
  // An image that links to someone's profile is their avatar.
  return Boolean(link && authorKeyFromHref(link.getAttribute('href') ?? '', base));
}

/**
 * @param {Element} container
 * @param {SiteSelectors} selectors
 * @param {ReaderLimits} limits
 */
function readPostText(container, selectors, limits) {
  let text = ownText(container, selectors);

  const base = container.ownerDocument.location.href;
  const descriptions = Array.from(container.querySelectorAll(selectors.image))
    .filter((img) => !img.closest(selectors.article) || img.closest(selectors.article) === container)
    .filter((img) => !isAvatar(img, base))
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
 * @param {SiteSelectors} selectors
 * @param {ReaderLimits} limits
 */
function readComments(container, selectors, limits) {
  const comments = [];
  if (selectors.postLayout === 'sequence') {
    // Replies are the posts that follow this one on the page.
    const scope = container.closest(selectors.dialog) ?? container.ownerDocument;
    const posts = Array.from(scope.querySelectorAll(selectors.article));
    for (const post of posts.slice(posts.indexOf(container) + 1)) {
      const text = ownText(post, selectors).slice(0, limits.maxCommentChars);
      if (text) comments.push(text);
      if (comments.length >= limits.maxComments) break;
    }
    return comments;
  }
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
 * Facebook: true when a node sits in the comment area of the post, not in
 * the post itself. Comment lists are <ul>s, the comment box is a <form>, and
 * comments are articles inside the post's article. Any of these means the
 * node is not the post's own.
 * @param {Element} node
 * @param {Element} container
 */
function inFacebookComments(node, container) {
  const form = node.closest('form');
  if (form && container.contains(form)) return true;
  const list = node.closest('ul');
  if (list && container.contains(list)) return true;
  const article = node.closest('[role="article"]');
  if (!article || article === container || !container.contains(article)) return false;
  return true;
}

/**
 * Who wrote the post: a stable key from their profile link, and their name.
 *
 * Facebook: the header markup changes often (names sit in h2/h3/strong, in
 * plain links, or only in an avatar link), so this looks at every link that
 * belongs to the post itself (not to a comment or quote), keeps the first one
 * whose address is a profile, and takes the name from any link to that same
 * profile. Links after the post text are ignored.
 * X and Threads: skip avatar links (no text) and "@handle" links to find the name.
 * @param {Element} container
 * @param {SiteSelectors} selectors
 * @param {string} base
 * @returns {{ key: string | null, name: string }}
 */
function findAuthor(container, selectors, base) {
  /** @param {Element} link */
  const belongsToPost = (link) => {
    const owner = link.closest(selectors.article);
    if (owner && owner !== container && container.contains(owner)) return false;
    if (inQuote(link, container, selectors)) return false;
    return selectors.platform !== 'facebook' || !inFacebookComments(link, container);
  };
  /** @param {Element} link */
  const keyOf = (link) => authorKeyFromHref(link.getAttribute('href') ?? '', base);
  /** @param {Element} link */
  const nameOf = (link) => clean(link.textContent) || clean(link.getAttribute('aria-label')) || clean(link.querySelector('img')?.getAttribute('alt'));

  if (selectors.platform !== 'facebook') {
    const links = Array.from(container.querySelectorAll(selectors.postAuthorLink)).filter(belongsToPost);
    const named = links.filter((link) => {
      const name = clean(link.textContent);
      return name && !name.startsWith('@');
    });
    const link = named.find((l) => keyOf(l)) ?? named[0] ?? null;
    return { key: link ? keyOf(link) : null, name: clean(link?.textContent).slice(0, 80) };
  }

  const message = selectors.postMessage ? container.querySelector(selectors.postMessage) : null;
  const before = (/** @type {Element} */ link) => !message || Boolean(message.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_PRECEDING);
  const links = Array.from(container.querySelectorAll('a[href]')).filter((link) => belongsToPost(link) && before(link) && keyOf(link));
  // Prefer links in the header markup, then any profile link before the text.
  const headerLinks = new Set(Array.from(container.querySelectorAll(selectors.postAuthorLink)));
  const first = links.find((link) => headerLinks.has(link)) ?? links[0];
  if (!first) return { key: null, name: '' };
  const key = keyOf(first);
  const name = links.filter((link) => keyOf(link) === key).map(nameOf).find(Boolean) ?? '';
  return { key, name: name.slice(0, 80) };
}

/**
 * The "See more" button inside the post body, if the post is truncated.
 * Only looks inside the post's own message, never inside comments.
 * @param {Element} container
 * @param {SiteSelectors} selectors
 * @returns {HTMLElement | null}
 */
export function findSeeMore(container, selectors) {
  if (!selectors.postMessage || selectors.seeMoreLabels.length === 0) return null;
  const message = container.querySelector(selectors.postMessage);
  if (!message) return null;
  const labels = selectors.seeMoreLabels.map((label) => label.toLocaleLowerCase());
  for (const button of message.querySelectorAll(selectors.inlineButton)) {
    if (labels.includes(clean(button.textContent).toLocaleLowerCase()) && button instanceof HTMLElement) return button;
  }
  return null;
}

/**
 * Expands a truncated post by clicking its "See more" link, the same as the
 * user would. Only called after the user clicks ✨. Resolves to true when the
 * post is (now) fully shown.
 * @param {HTMLElement} box
 * @param {{ selectors: SiteSelectors, timeoutMs: number, pollMs: number }} options
 */
export async function expandPost(box, { selectors, timeoutMs, pollMs }) {
  const container = findPostContainer(box, selectors);
  const button = container && findSeeMore(container, selectors);
  if (!container || !button) return true;
  button.click();
  return waitFor(() => !button.isConnected || !findSeeMore(container, selectors), { timeoutMs, pollMs });
}

/**
 * For troubleshooting only: the first links of the post, as "text → address",
 * to see why no author was recognised. Contains no more than what is already
 * on the page, and is only printed to the browser console.
 * @param {HTMLElement} box
 * @param {SiteSelectors} selectors
 * @returns {string[]}
 */
export function describeLinks(box, selectors) {
  const container = findPostContainer(box, selectors);
  if (!container) return ['(không tìm thấy bài viết quanh ô bình luận)'];
  return Array.from(container.querySelectorAll('a[href]'))
    .slice(0, 8)
    .map((link) => `${clean(link.textContent).slice(0, 30) || clean(link.getAttribute('aria-label')).slice(0, 30) || '(không chữ)'} → ${(link.getAttribute('href') ?? '').slice(0, 90)}`);
}

/**
 * Reads the post around a comment box. Only called after the user clicks ✨.
 * @param {HTMLElement} box
 * @param {{ selectors: SiteSelectors, limits: ReaderLimits, includeComments: boolean }} options
 * @returns {PostContext}
 */
export function readPostContext(box, { selectors, limits, includeComments }) {
  const container = findPostContainer(box, selectors);
  if (!container) return { text: '', author: '', authorKey: null, comments: [], truncated: false };

  const { key, name } = findAuthor(container, selectors, box.ownerDocument.location.href);

  return {
    text: readPostText(container, selectors, limits),
    author: name,
    authorKey: key,
    comments: includeComments ? readComments(container, selectors, limits) : [],
    truncated: Boolean(findSeeMore(container, selectors)),
  };
}
