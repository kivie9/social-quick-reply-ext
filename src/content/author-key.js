// Pure: derives a stable key for a Facebook, X or Threads profile from a link,
// so a template can be remembered per person. Display names are not used (they
// change and collide). Facebook keys keep their original "id:"/"u:" form so
// people remembered before X and Threads support still match.

const NON_PROFILE_SEGMENTS = new Set([
  'groups', 'pages', 'watch', 'photo', 'photo.php', 'photos', 'permalink.php', 'story.php',
  'reel', 'reels', 'videos', 'events', 'marketplace', 'gaming', 'hashtag', 'stories', 'share',
]);

const USERNAME_PATTERN = /^[A-Za-z0-9.]{3,80}$/;
const NUMERIC_ID_PATTERN = /^\d{3,25}$/;

/**
 * @param {string} href
 * @param {string} base  page URL used to resolve relative links
 * @returns {string | null}  "id:<number>" or "u:<username>", or null
 */
export function authorKeyFromHref(href, base = 'https://www.facebook.com/') {
  let url;
  try {
    url = new URL(href, base);
  } catch {
    return null;
  }
  if (/(^|\.)(x|twitter)\.com$/.test(url.hostname)) return xKey(url);
  if (/(^|\.)threads\.(com|net)$/.test(url.hostname)) return threadsKey(url);
  if (!/(^|\.)facebook\.com$/.test(url.hostname)) return null;

  const segments = url.pathname.split('/').filter(Boolean);

  if (segments[0] === 'profile.php') {
    const id = url.searchParams.get('id') ?? '';
    return NUMERIC_ID_PATTERN.test(id) ? `id:${id}` : null;
  }

  // Group posts link authors as /groups/<group>/user/<id>/
  const userIndex = segments.indexOf('user');
  if (segments[0] === 'groups' && userIndex > 0) {
    const id = segments[userIndex + 1] ?? '';
    return NUMERIC_ID_PATTERN.test(id) ? `id:${id}` : null;
  }

  const first = segments[0] ?? '';
  if (!first || NON_PROFILE_SEGMENTS.has(first.toLowerCase())) return null;
  if (NUMERIC_ID_PATTERN.test(first)) return `id:${first}`;
  return USERNAME_PATTERN.test(first) ? `u:${first.toLowerCase()}` : null;
}

const X_RESERVED = new Set([
  'home', 'explore', 'notifications', 'messages', 'i', 'settings', 'search', 'compose', 'jobs',
  'communities', 'premium', 'verified', 'lists', 'bookmarks', 'tos', 'privacy', 'login', 'signup', 'hashtag',
]);
const X_HANDLE_PATTERN = /^[A-Za-z0-9_]{1,15}$/;
const THREADS_HANDLE_PATTERN = /^@([A-Za-z0-9._]{1,30})$/;

/** @param {URL} url  "/<handle>" only; status, photo and other sub-pages are not profiles. */
function xKey(url) {
  const segments = url.pathname.split('/').filter(Boolean);
  if (segments.length !== 1) return null;
  const handle = segments[0];
  if (!X_HANDLE_PATTERN.test(handle) || X_RESERVED.has(handle.toLowerCase())) return null;
  return `x:${handle.toLowerCase()}`;
}

/** @param {URL} url  "/@<handle>" only. */
function threadsKey(url) {
  const segments = url.pathname.split('/').filter(Boolean);
  if (segments.length !== 1) return null;
  const match = segments[0].match(THREADS_HANDLE_PATTERN);
  return match ? `th:${match[1].toLowerCase()}` : null;
}

const PROFILE_BASES = Object.freeze({
  facebook: 'https://www.facebook.com/',
  x: 'https://x.com/',
  threads: 'https://www.threads.com/',
});

/**
 * Key for a person the user types in by hand on the options page: a profile
 * link, or a username / numeric ID on the chosen site.
 * @param {'facebook' | 'x' | 'threads'} platform
 * @param {string} value
 * @returns {string | null}
 */
export function authorKeyFromInput(platform, value) {
  const base = PROFILE_BASES[platform];
  const text = String(value ?? '').trim();
  if (!base || !text) return null;
  // A full link decides the site itself.
  if (/^https?:\/\//i.test(text) || /^(www\.|m\.)?(facebook|x|twitter|threads)\.(com|net)\//i.test(text)) {
    const href = /^https?:/i.test(text) ? text : `https://${text}`;
    return authorKeyFromHref(href.replace('://m.facebook.com/', '://www.facebook.com/'), base);
  }
  const name = text.replace(/^@/, '').replace(/\/+$/, '');
  if (!name || name.includes('/')) return null;
  if (platform === 'threads') return authorKeyFromHref(`/@${name}`, base);
  return authorKeyFromHref(`/${name}`, base);
}
