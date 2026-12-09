import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PROVIDER_ID } from '../src/shared/providers.js';
import {
  createId,
  normalizeAiSettings,
  normalizeBindings,
  normalizeCustomChoice,
  normalizePersona,
  normalizeTemplates,
} from '../src/shared/settings-model.js';
import { DEFAULT_TEMPLATES, RELATIONS, resolveAddress } from '../src/shared/catalog.js';
import { originPattern, parseBaseUrl } from '../src/shared/providers.js';
import { authorKeyFromHref } from '../src/content/author-key.js';

describe('settings normalisers', () => {
  it('falls back to safe defaults for garbage input', () => {
    assert.deepEqual(normalizePersona('x'), { gender: 'female', ageRange: '25-34', region: 'north' });
    assert.equal(normalizeAiSettings(null).providerId, DEFAULT_PROVIDER_ID);
    assert.deepEqual(normalizeBindings([1, 2]), {});
  });

  it('returns default templates only when nothing is stored', () => {
    assert.equal(normalizeTemplates(undefined).length, DEFAULT_TEMPLATES.length);
    assert.deepEqual(normalizeTemplates([]), []);
  });

  it('drops invalid and duplicate templates and fixes unknown ids', () => {
    const templates = normalizeTemplates([
      { id: 'a', name: 'A', relationId: 'nope' },
      { id: 'a', name: 'dup' },
      { id: '', name: 'no id' },
      { id: 'b', name: '  ' },
    ]);
    assert.equal(templates.length, 1);
    assert.equal(templates[0].relationId, RELATIONS[0].id);
  });

  it('keeps only models of known providers', () => {
    const settings = normalizeAiSettings({ models: { gemini: ' g-1 ', evil: 'x' } });
    assert.deepEqual(settings.models, { gemini: 'g-1' });
  });

  it('uses the persona region as the default custom region', () => {
    assert.equal(normalizeCustomChoice({}, { gender: 'male', ageRange: '18-24', region: 'south' }).regionId, 'south');
  });

  it('creates prefixed random ids', () => {
    assert.match(createId('tpl'), /^tpl-[0-9a-f]{12}$/);
    assert.notEqual(createId('tpl'), createId('tpl'));
  });
});

describe('resolveAddress', () => {
  it('prefers template overrides over relation defaults', () => {
    const template = { id: 't', name: 'Cô Ba', relationId: 'uncle-aunt-paternal', gender: 'female', personalityId: 'polite', styleId: 'warm', self: 'con' };
    assert.deepEqual(
      { call: resolveAddress(template, 'male').call, self: resolveAddress(template, 'male').self },
      { call: 'cô', self: 'con' },
    );
  });
});

describe('provider URLs', () => {
  it('accepts https and local http only', () => {
    assert.ok(parseBaseUrl('https://api.example.com/v1'));
    assert.ok(parseBaseUrl('http://localhost:11434/v1'));
    assert.equal(parseBaseUrl('http://example.com'), null);
    assert.equal(parseBaseUrl('https://user:pass@example.com'), null);
    assert.equal(parseBaseUrl('javascript:alert(1)'), null);
  });

  it('builds host permission patterns without ports', () => {
    assert.equal(originPattern('http://localhost:11434/v1'), 'http://localhost/*');
    assert.equal(originPattern('https://api.openai.com/v1'), 'https://api.openai.com/*');
  });
});

describe('authorKeyFromHref', () => {
  it('reads usernames, numeric ids and profile.php', () => {
    assert.equal(authorKeyFromHref('/Thu.Ba?__cft__=x'), 'u:thu.ba');
    assert.equal(authorKeyFromHref('https://www.facebook.com/100012345678'), 'id:100012345678');
    assert.equal(authorKeyFromHref('/profile.php?id=1000123&ref=x'), 'id:1000123');
  });

  it('reads group member links', () => {
    assert.equal(authorKeyFromHref('/groups/12345/user/678901/'), 'id:678901');
  });

  it('rejects non-profile and foreign links', () => {
    assert.equal(authorKeyFromHref('/groups/12345/'), null);
    assert.equal(authorKeyFromHref('/photo.php?fbid=1'), null);
    assert.equal(authorKeyFromHref('https://evil.example/Thu.Ba'), null);
  });
});
