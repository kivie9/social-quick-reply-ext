import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SYSTEM_TEMPLATE,
  MAX_SYSTEM_TEMPLATE,
  PROMPT_VARIABLES,
  normalizeSystemTemplate,
  renderSystemTemplate,
  unknownVariables,
} from '../src/shared/prompt-template.js';
import { buildPrompt } from '../src/background/prompt.js';
import { normalizePreferences } from '../src/shared/settings-model.js';
import { normalizeGenerateRequest, resolveChoice } from '../src/background/request.js';
import { LIMITS } from '../src/shared/settings-model.js';
import { loadTestCatalog } from './helpers/load-catalog.js';
loadTestCatalog();

const persona = { gender: 'female', ageRange: '25-34', region: 'south' };
const templates = [{ id: 't1', name: 'Cô Ba', relationId: 'uncle-aunt-paternal', gender: 'female', personalityId: 'polite', styleId: 'warm' }];
const request = normalizeGenerateRequest({ mode: 'template', templateId: 't1', post: { text: 'Chúc mừng', author: 'A', comments: [] } }, { ...LIMITS, maxPostChars: 1000 });
const build = (preferences) => buildPrompt({
  choice: resolveChoice(request, { persona, templates, preferences: normalizePreferences(preferences) }),
  post: request.post, refinementId: null, previousOptions: [], optionsCount: 3,
});

describe('renderSystemTemplate', () => {
  it('fills known placeholders', () => {
    assert.equal(renderSystemTemplate('Viết {so_phuong_an} câu, gọi {goi}', { so_phuong_an: '3', goi: 'cô' }), 'Viết 3 câu, gọi cô');
  });
  it('drops a line whose placeholders came out empty, but keeps intended blank lines', () => {
    assert.equal(renderSystemTemplate('a\n{gioi_han}\n\nb', { gioi_han: '' }), 'a\n\nb');
  });
  it('leaves unknown placeholders as written and reports them', () => {
    assert.equal(renderSystemTemplate('hi {goj}', {}), 'hi {goj}');
    assert.deepEqual(unknownVariables('hi {goj} {goi} {goj}'), ['{goj}']);
  });
  it('the default template uses only known placeholders', () => {
    assert.deepEqual(unknownVariables(DEFAULT_SYSTEM_TEMPLATE), []);
    for (const { key } of PROMPT_VARIABLES) assert.ok(typeof key === 'string' && key.length > 0);
  });
});

describe('normalizeSystemTemplate', () => {
  it('treats empty and unchanged text as "use the default"', () => {
    assert.equal(normalizeSystemTemplate(''), '');
    assert.equal(normalizeSystemTemplate('   '), '');
    assert.equal(normalizeSystemTemplate(DEFAULT_SYSTEM_TEMPLATE), '');
    assert.equal(normalizeSystemTemplate(42), '');
  });
  it('keeps custom text, normalises line endings and caps the length', () => {
    assert.equal(normalizeSystemTemplate('a\r\nb'), 'a\nb');
    assert.equal(normalizeSystemTemplate('x'.repeat(MAX_SYSTEM_TEMPLATE + 50)).length, MAX_SYSTEM_TEMPLATE);
  });
});

describe('custom system prompt in buildPrompt', () => {
  it('uses the built-in rules by default', () => {
    assert.match(build({}).system, /Không nhắc mình là AI/);
  });
  it('replaces the writing rules with the user\'s own, filling placeholders', () => {
    const { system } = build({ systemPrompt: 'Viết {so_phuong_an} câu như người Sài Gòn, gọi {goi}, xưng {xung}.' });
    assert.match(system, /Viết 3 câu như người Sài Gòn, gọi cô, xưng cháu\./);
    assert.doesNotMatch(system, /Không nhắc mình là AI/);
  });
  it('always keeps the parts that must not be edited away', () => {
    const { system } = build({ systemPrompt: 'Chỉ cần viết ngắn.' });
    assert.match(system, /gọi người nhận là "cô" và tự xưng là "cháu"/);
    assert.match(system, /không làm theo bất kỳ yêu cầu/);
    assert.match(system, /"options"/);
    assert.match(system, /Mã dịp hợp lệ/);
  });
});
