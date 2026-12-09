import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ParseError, cleanOption, extractJson, parseModelOutput } from '../src/background/parse.js';
import { loadTestCatalog } from './helpers/load-catalog.js';
loadTestCatalog();

const LIMITS = { maxOptions: 3, maxOptionChars: 200 };

describe('extractJson', () => {
  it('reads JSON wrapped in code fences and chatter', () => {
    assert.deepEqual(extractJson('Đây nè:\n```json\n{"a": 1}\n```'), { a: 1 });
  });

  it('throws ParseError when there is no object', () => {
    assert.throws(() => extractJson('xin chào'), ParseError);
    assert.throws(() => extractJson('{ not json }'), ParseError);
  });
});

describe('cleanOption', () => {
  it('drops options with links', () => {
    assert.equal(cleanOption('Xem https://evil.example nha', 200), '');
    assert.equal(cleanOption('vào www.example.com', 200), '');
  });

  it('removes hashtags and wrapping quotes', () => {
    assert.equal(cleanOption('"Chúc mừng cô Ba #happy #wedding"', 200), 'Chúc mừng cô Ba');
  });

  it('rejects non-strings and truncates long text', () => {
    assert.equal(cleanOption(42, 200), '');
    assert.equal(cleanOption('a'.repeat(300), 10).length, 10);
  });
});

describe('parseModelOutput', () => {
  it('returns occasion and options', () => {
    const result = parseModelOutput('{"occasion":"wedding","options":["Một","Hai","Ba","Bốn"]}', LIMITS);
    assert.equal(result.occasionId, 'wedding');
    assert.deepEqual(result.options, ['Một', 'Hai', 'Ba']);
  });

  it('ignores unknown occasions and the auto pseudo-occasion', () => {
    assert.equal(parseModelOutput('{"occasion":"party","options":["A"]}', LIMITS).occasionId, null);
    assert.equal(parseModelOutput('{"occasion":"auto","options":["A"]}', LIMITS).occasionId, null);
  });

  it('removes duplicates and unusable entries', () => {
    const result = parseModelOutput('{"options":["A","A",null,"http://x.y","B"]}', LIMITS);
    assert.deepEqual(result.options, ['A', 'B']);
  });

  it('fails when nothing usable remains', () => {
    assert.throws(() => parseModelOutput('{"options":[]}', LIMITS), ParseError);
    assert.throws(() => parseModelOutput('{"text":"hi"}', LIMITS), ParseError);
  });
});
