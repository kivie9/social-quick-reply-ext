import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { authorKeyFromHref } from '../src/content/author-key.js';
import { SELECTORS, THREADS_SELECTORS, X_SELECTORS, selectorsForHost } from '../src/content/selectors.js';
import { buildPrompt } from '../src/background/prompt.js';
import { normalizeGenerateRequest, resolveChoice } from '../src/background/request.js';
import { loadTestCatalog } from './helpers/load-catalog.js';
loadTestCatalog();

describe('selectorsForHost', () => {
  it('picks the hooks for each supported site', () => {
    assert.equal(selectorsForHost('www.facebook.com'), SELECTORS);
    assert.equal(selectorsForHost('x.com'), X_SELECTORS);
    assert.equal(selectorsForHost('twitter.com'), X_SELECTORS);
    assert.equal(selectorsForHost('www.threads.com'), THREADS_SELECTORS);
    assert.equal(selectorsForHost('www.threads.net'), THREADS_SELECTORS);
  });

  it('falls back to Facebook for other hosts, such as the local test page', () => {
    assert.equal(selectorsForHost('localhost'), SELECTORS);
    assert.equal(selectorsForHost('notx.com'), SELECTORS);
  });
});

describe('authorKeyFromHref on X and Threads', () => {
  it('reads X profile links', () => {
    assert.equal(authorKeyFromHref('/ElonMusk', 'https://x.com/home'), 'x:elonmusk');
    assert.equal(authorKeyFromHref('https://twitter.com/jack'), 'x:jack');
  });

  it('ignores X pages that are not profiles', () => {
    assert.equal(authorKeyFromHref('/elonmusk/status/123', 'https://x.com/'), null);
    assert.equal(authorKeyFromHref('/home', 'https://x.com/'), null);
    assert.equal(authorKeyFromHref('/explore', 'https://x.com/'), null);
  });

  it('reads Threads profile links on both domains', () => {
    assert.equal(authorKeyFromHref('/@zuck', 'https://www.threads.com/'), 'th:zuck');
    assert.equal(authorKeyFromHref('https://www.threads.net/@Some.One_1'), 'th:some.one_1');
    assert.equal(authorKeyFromHref('/@zuck/post/abc', 'https://www.threads.com/'), null);
    assert.equal(authorKeyFromHref('/search?q=x', 'https://www.threads.com/'), null);
  });

  it('keeps Facebook keys unchanged', () => {
    assert.equal(authorKeyFromHref('https://www.facebook.com/some.user'), 'u:some.user');
  });
});

describe('platform in the prompt', () => {
  const LIMITS = { maxPostChars: 3000, maxAuthorChars: 80, maxComments: 10, maxCommentChars: 300, maxPreviousOptions: 5, maxOptionChars: 600 };

  it('keeps only known platforms', () => {
    assert.equal(normalizeGenerateRequest({ mode: 'template', post: { platform: 'x' } }, LIMITS).post.platform, 'x');
    assert.equal(normalizeGenerateRequest({ mode: 'template', post: { platform: 'tiktok' } }, LIMITS).post.platform, 'facebook');
    assert.equal(normalizeGenerateRequest({ mode: 'template', post: {} }, LIMITS).post.platform, 'facebook');
  });

  it('names the site and its length limit', () => {
    const base = { text: 'Hôm nay trời đẹp', author: 'A', comments: [] };
    const choice = resolveChoiceForTest();
    const x = buildPrompt({ choice, post: { ...base, platform: 'x' }, refinementId: null, previousOptions: [], optionsCount: 3 });
    assert.match(x.system, /X \(Twitter\)/);
    assert.match(x.system, /280 ký tự/);
    const threads = buildPrompt({ choice, post: { ...base, platform: 'threads' }, refinementId: null, previousOptions: [], optionsCount: 3 });
    assert.match(threads.system, /Threads/);
    const facebook = buildPrompt({ choice, post: { ...base, platform: 'facebook' }, refinementId: null, previousOptions: [], optionsCount: 3 });
    assert.match(facebook.system, /bình luận Facebook/);
  });
});

function resolveChoiceForTest() {
  return resolveChoice(
    normalizeGenerateRequest({ mode: 'custom', custom: { relationId: 'stranger' }, post: {} }, {
      maxPostChars: 10, maxAuthorChars: 10, maxComments: 1, maxCommentChars: 10, maxPreviousOptions: 1, maxOptionChars: 10,
    }),
    { templates: [], persona: { gender: 'female', ageRange: '25-34', region: 'north' } },
  );
}

describe('fallback order', async () => {
  const { tryInOrder, shouldFallBack } = await import('../src/background/generate.js');
  const { AiError } = await import('../src/background/ai-client.js');

  it('uses the first AI that answers and reports which one', async () => {
    const tried = [];
    const { result, index } = await tryInOrder(['a', 'b', 'c'], async (id) => {
      tried.push(id);
      if (id === 'a') throw new AiError('rate-limited');
      return `from ${id}`;
    }, shouldFallBack);
    assert.deepEqual(tried, ['a', 'b']);
    assert.equal(result, 'from b');
    assert.equal(index, 1);
  });

  it('throws the primary error when every AI fails', async () => {
    await assert.rejects(
      tryInOrder(['a', 'b'], async (id) => { throw new AiError(id === 'a' ? 'invalid-key' : 'timeout'); }, shouldFallBack),
      (error) => error.code === 'invalid-key',
    );
  });

  it('does not fall back on a bad request or an unknown error', async () => {
    const tried = [];
    await assert.rejects(tryInOrder(['a', 'b'], async (id) => { tried.push(id); throw new AiError('bad-request'); }, shouldFallBack));
    await assert.rejects(tryInOrder(['a', 'b'], async (id) => { tried.push(id); throw new TypeError('bug'); }, shouldFallBack));
    assert.deepEqual(tried, ['a', 'a']);
  });
});

describe('people typed in by hand', async () => {
  const { authorKeyFromInput } = await import('../src/content/author-key.js');
  it('accepts links, usernames and ids', () => {
    assert.equal(authorKeyFromInput('facebook', 'https://www.facebook.com/profile.php?id=1000123'), 'id:1000123');
    assert.equal(authorKeyFromInput('facebook', 'facebook.com/Nguyen.Van.A/'), 'u:nguyen.van.a');
    assert.equal(authorKeyFromInput('facebook', 'm.facebook.com/nguyenvana'), 'u:nguyenvana');
    assert.equal(authorKeyFromInput('facebook', '100004567890'), 'id:100004567890');
    assert.equal(authorKeyFromInput('facebook', 'nguyenvana'), 'u:nguyenvana');
    assert.equal(authorKeyFromInput('x', '@Jack_Dev'), 'x:jack_dev');
    assert.equal(authorKeyFromInput('x', 'https://x.com/jack'), 'x:jack');
    assert.equal(authorKeyFromInput('threads', '@zuck'), 'th:zuck');
    assert.equal(authorKeyFromInput('facebook', 'https://www.threads.com/@zuck'), 'th:zuck', 'a link names its own site');
  });
  it('rejects what is not a profile', () => {
    assert.equal(authorKeyFromInput('facebook', ''), null);
    assert.equal(authorKeyFromInput('facebook', 'https://www.facebook.com/groups/123'), null);
    assert.equal(authorKeyFromInput('x', 'a/b'), null);
    assert.equal(authorKeyFromInput('x', '@home'), null);
  });
});
