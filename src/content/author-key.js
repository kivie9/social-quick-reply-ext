// Pure: derives a stable key for a Facebook profile from a link, so a template
// can be remembered per person. Display names are not used (they change and
// collide).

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
