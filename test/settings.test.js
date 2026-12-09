import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createId,
  normalizeAiSettings,
  normalizeBindings,
  normalizeCustomChoice,
  normalizePersona,
  normalizeTemplate,
  normalizeTemplates,
} from '../src/shared/settings-model.js';
import { DEFAULT_TEMPLATES, RELATIONS, resolveAddress } from '../src/shared/catalog.js';
import { originPattern, parseBaseUrl } from '../src/shared/providers.js';
import { authorKeyFromHref } from '../src/content/author-key.js';
import { loadTestCatalog } from './helpers/load-catalog.js';
loadTestCatalog();

describe('settings normalisers', () => {
  it('falls back to safe defaults for garbage input', () => {
    assert.deepEqual(normalizePersona('x'), { gender: 'female', ageRange: '25-34', region: 'north' });
    assert.deepEqual(normalizeAiSettings(null), { connections: [] });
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

  it('moves settings saved before fallbacks into connections, keeping key ids', () => {
    const { connections } = normalizeAiSettings({ providerId: 'groq', models: { gemini: ' g-1 ', groq: 'm', evil: 'x' } });
    assert.deepEqual(
      connections.map((c) => [c.id, c.providerId, c.model, c.enabled]),
      [['groq', 'groq', 'm', true], ['gemini', 'gemini', 'g-1', false]],
    );
    // Demo was "no AI": it becomes an empty list.
    assert.deepEqual(normalizeAiSettings({ providerId: 'demo', models: {} }), { connections: [] });
  });

  it('cleans saved connections', () => {
    const { connections } = normalizeAiSettings({
      connections: [
        { id: 'a', providerId: 'groq', model: '' },
        { id: 'a', providerId: 'openai' },
        { id: 'b', providerId: 'demo' },
        { id: 'c', providerId: 'nope' },
        { id: 'd', providerId: 'custom', baseUrl: ' http://localhost:11434/v1 ', enabled: false },
        { id: 'e', providerId: 'openai', baseUrl: 'https://evil.example' },
      ],
    });
    assert.deepEqual(connections.map((c) => c.id), ['a', 'd', 'e']);
    assert.equal(connections[0].model, 'openai/gpt-oss-120b');
    assert.equal(connections[1].baseUrl, 'http://localhost:11434/v1');
    assert.equal(connections[1].enabled, false);
    assert.equal(connections[2].baseUrl, '', 'only the custom provider takes a base URL');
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

describe('template region', () => {
  it('keeps a known region and drops an unknown one', () => {
    assert.equal(normalizeTemplate({ id: 'a', name: 'A', regionId: 'south' }).regionId, 'south');
    assert.equal('regionId' in normalizeTemplate({ id: 'a', name: 'A', regionId: 'mars' }), false);
    assert.equal('regionId' in normalizeTemplate({ id: 'a', name: 'A', regionId: '' }), false);
  });
});

describe('relation choices', async () => {
  const { relationChoices, relationChoiceId, findRelationChoice } = await import('../src/shared/catalog.js');
  it('splits gendered relations and keeps neutral ones single', () => {
    const labels = relationChoices().map((c) => c.label);
    assert.ok(labels.includes('Chú (em của bố)') && labels.includes('Cô (em của bố)'));
    assert.ok(labels.includes('Thầy giáo') && labels.includes('Cô giáo'));
    assert.ok(labels.includes('Bạn bè') && !labels.some((l) => l.startsWith('Bạn bè ·')));
    assert.equal(new Set(relationChoices().map((c) => c.id)).size, relationChoices().length);
  });
  it('round-trips a saved relation and gender', () => {
    const choice = findRelationChoice(relationChoiceId('uncle-aunt-paternal', 'male'));
    assert.deepEqual([choice.relationId, choice.gender], ['uncle-aunt-paternal', 'male']);
    assert.equal(findRelationChoice(relationChoiceId('friend', 'male')).gender, null);
  });
});

describe('regional words', async () => {
  const { relationChoices, resolveAddress } = await import('../src/shared/catalog.js');
  const aunt = { id: 't', name: 't', relationId: 'uncle-aunt-paternal', gender: 'female', personalityId: 'x', styleId: 'x' };
  it('says "o" in Trung and "cô" elsewhere', () => {
    assert.equal(resolveAddress(aunt, 'male', 'north').call, 'cô');
    assert.equal(resolveAddress(aunt, 'male', 'central').call, 'o');
    assert.equal(resolveAddress({ ...aunt, regionId: 'south' }, 'male', 'central').call, 'cô', 'the template region wins');
    assert.ok(relationChoices('central').some((c) => c.label.startsWith('O (')));
  });
  it('uses mi/tau between close friends in Trung', () => {
    const friend = { ...aunt, relationId: 'close-friend' };
    const { call, self } = resolveAddress(friend, 'male', 'central');
    assert.deepEqual([call, self], ['mi', 'tau']);
  });
});

describe('auto remember preference', async () => {
  const { normalizePreferences } = await import('../src/shared/settings-model.js');
  it('is off unless explicitly true', () => {
    assert.equal(normalizePreferences({}).autoRemember, false);
    assert.equal(normalizePreferences({ autoRemember: true }).autoRemember, true);
  });
});

describe('auto generate preference', async () => {
  const { normalizePreferences } = await import('../src/shared/settings-model.js');
  it('is on unless explicitly false', () => {
    assert.equal(normalizePreferences({}).autoGenerate, true);
    assert.equal(normalizePreferences({ autoGenerate: 'no' }).autoGenerate, true);
    assert.equal(normalizePreferences({ autoGenerate: false }).autoGenerate, false);
  });
});

describe('template switches that can override the general setting', () => {
  it('keeps true/false and leaves anything else unset', () => {
    const t = (extra) => normalizeTemplate({ id: 'a', name: 'A', ...extra });
    assert.equal(t({ readComments: true }).readComments, true);
    assert.equal(t({ readComments: false }).readComments, false);
    assert.equal('readComments' in t({ readComments: 'yes' }), false);
    assert.equal(t({ autoRemember: false }).autoRemember, false);
    assert.equal('autoRemember' in t({}), false);
  });
});

describe('switching entries off instead of deleting them', async () => {
  const catalog = await import('../src/shared/catalog.js');
  const model = await import('../src/shared/settings-model.js');
  it('keeps hidden ids, drops junk, and hides them from pickers only', () => {
    const saved = model.normalizeCustomCatalog({ hidden: { personalities: ['polite', '', 5, 'polite'], styles: 'oops' } });
    assert.deepEqual(saved.hidden, { relations: [], personalities: ['polite'], styles: [], callWords: [], selfWords: [] });
    catalog.setCustomCatalog(saved);
    assert.ok(!catalog.activePersonalities().some((p) => p.id === 'polite'));
    assert.ok(catalog.activePersonalities('polite').some((p) => p.id === 'polite'), 'the chosen one stays listed');
    assert.ok(catalog.allPersonalities().some((p) => p.id === 'polite'), 'still resolvable');
    catalog.setCustomCatalog(model.normalizeCustomCatalog({}));
  });
  it('a template is on unless active is false', () => {
    const t = (extra) => model.normalizeTemplate({ id: 'a', name: 'A', ...extra });
    assert.equal(catalog.isTemplateActive(t({})), true);
    assert.equal(catalog.isTemplateActive(t({ active: false })), false);
    assert.equal(catalog.isTemplateActive(t({ active: 'no' })), true);
  });
});

describe('length and custom prompt preferences', async () => {
  const catalog = await import('../src/shared/catalog.js');
  const model = await import('../src/shared/settings-model.js');
  it('clamps the character count and keeps a known length id', () => {
    assert.equal(model.normalizePreferences({}).lengthId, 'medium');
    assert.equal(model.normalizePreferences({ lengthId: 'nope' }).lengthId, 'medium');
    assert.equal(model.normalizePreferences({ lengthChars: 5 }).lengthChars, 20);
    assert.equal(model.normalizePreferences({ lengthChars: 99999 }).lengthChars, 800);
    assert.equal(model.normalizePreferences({ customPrompt: ` ${'a'.repeat(900)} ` }).customPrompt.length, 800);
  });
  it('turns a character count into an instruction', () => {
    assert.match(catalog.lengthInstruction('chars', 100), /100 ký tự/);
    assert.equal(catalog.lengthInstruction('short', 100), 'đúng 1 câu');
  });
});

describe('hiding address words', async () => {
  const catalog = await import('../src/shared/catalog.js');
  const model = await import('../src/shared/settings-model.js');
  it('leaves switched-off words out of the suggestions only', () => {
    catalog.setCustomCatalog(model.normalizeCustomCatalog({ callWords: ['anh Hai'], hidden: { callWords: ['mày', 'anh Hai'], selfWords: ['tao'] } }));
    assert.ok(!catalog.callWords().includes('mày'));
    assert.ok(!catalog.callWords().includes('anh Hai'));
    assert.ok(catalog.callWords().includes('bạn'));
    assert.ok(!catalog.selfWords().includes('tao'));
    assert.equal(catalog.isWordHidden('callWords', 'mày'), true);
    catalog.setCustomCatalog(model.normalizeCustomCatalog({}));
  });
});

describe('Cloudflare Workers AI provider', async () => {
  const providers = await import('../src/shared/providers.js');
  const model = await import('../src/shared/settings-model.js');
  const cloudflare = providers.getProvider('cloudflare');
  const id = '0123456789abcdef0123456789abcdef';
  it('builds the address from a 32-character account id', () => {
    assert.equal(providers.accountBaseUrl(cloudflare, id), `https://api.cloudflare.com/client/v4/accounts/${id}/ai/v1`);
    assert.equal(providers.accountBaseUrl(cloudflare, 'short'), '');
    assert.equal(providers.accountIdOf(cloudflare, providers.accountBaseUrl(cloudflare, id)), id);
  });
  it('keeps the address in a saved connection', () => {
    const saved = model.normalizeConnection({ id: 'a', providerId: 'cloudflare', model: 'm', baseUrl: providers.accountBaseUrl(cloudflare, id), enabled: true });
    assert.match(saved.baseUrl, /accounts\//);
    assert.equal(providers.resolveConnection(saved).baseUrl, saved.baseUrl);
  });
  it('every real provider has a key guide', () => {
    for (const p of providers.PROVIDERS) if (p.kind !== 'demo') assert.ok(p.guide?.length >= 4, p.id);
  });
});

describe('usage statistics', async () => {
  const stats = await import('../src/shared/stats.js');
  const now = new Date(2026, 11, 9);
  it('counts generations, errors and picks without keeping any text', () => {
    let s = stats.normalizeStats(undefined);
    s = stats.recordEvent(s, { type: 'generate', platform: 'facebook', templateKey: 't1', ai: 'Groq · x', ok: true, fallback: false }, now);
    s = stats.recordEvent(s, { type: 'generate', platform: 'x', templateKey: 'custom', ai: 'Groq · x', ok: false, fallback: false }, now);
    s = stats.recordEvent(s, { type: 'pick', platform: 'facebook', templateKey: 't1', sent: true }, now);
    const { total } = stats.summarize(s, now, 7);
    assert.deepEqual(total, { gen: 2, pick: 1, send: 1, err: 1 });
    assert.equal(s.templates.t1.pick, 1);
    assert.equal(s.ais['Groq · x'].err, 1);
    assert.equal(s.since, '2026-12-09');
  });
  it('drops junk and keeps only recent days', () => {
    const days = Object.fromEntries(Array.from({ length: 120 }, (_, i) => [stats.dayKey(new Date(2026, 0, 1 + i)), { gen: 1 }]));
    const s = stats.normalizeStats({ days: { ...days, bad: { gen: 5 } }, platforms: { myspace: { gen: 1 }, x: { gen: -3 } } });
    assert.equal(Object.keys(s.days).length, stats.STATS_DAYS);
    assert.ok(!('bad' in s.days));
    assert.deepEqual(Object.keys(s.platforms), ['x']);
    assert.equal(s.platforms.x.gen, 0);
  });
});
