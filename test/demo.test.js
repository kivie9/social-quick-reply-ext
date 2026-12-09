import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { demoComments, detectOccasion, fillAddress } from '../src/background/demo.js';
import { loadTestCatalog } from './helpers/load-catalog.js';
loadTestCatalog();

const choice = /** @type {any} */ ({ call: 'cô', self: 'cháu', occasion: { id: 'auto' } });
const post = { text: 'Hôm nay con gái út nhà mình lên xe hoa rồi! Cảm ơn cả nhà.', author: 'Thu Ba', comments: [] };
const base = { choice, post, refinementId: null, previousOptions: [], optionsCount: 3 };

describe('detectOccasion', () => {
  it('finds the occasion from keywords', () => {
    assert.equal(detectOccasion(post.text), 'wedding');
    assert.equal(detectOccasion('Chúc mừng sinh nhật tôi'), 'birthday');
  });

  it('prefers solemn occasions', () => {
    assert.equal(detectOccasion('Bố mình đã qua đời. Cảm ơn mọi người.'), 'condolence');
  });

  it('falls back to general', () => {
    assert.equal(detectOccasion('Trời hôm nay đẹp'), 'general');
  });
});

describe('fillAddress', () => {
  it('fills and capitalises the address pair', () => {
    assert.equal(fillAddress('{Self} chúc {call}, {Call} ơi', { call: 'cô', self: 'cháu' }), 'Cháu chúc cô, Cô ơi');
  });
});

describe('demoComments', () => {
  it('returns three options with the right address', () => {
    const result = demoComments(base);
    assert.equal(result.occasionId, 'wedding');
    assert.equal(result.options.length, 3);
    assert.ok(result.options.every((o) => !o.includes('{')));
    assert.ok(result.options[0].startsWith('Cháu chúc mừng cô'));
  });

  it('respects an explicit occasion', () => {
    const result = demoComments({ ...base, choice: { ...choice, occasion: { id: 'birthday' } } });
    assert.equal(result.occasionId, 'birthday');
  });

  it('"again" changes the first option each time', () => {
    const first = demoComments(base).options;
    const second = demoComments({ ...base, refinementId: 'again', previousOptions: first }).options;
    const third = demoComments({ ...base, refinementId: 'again', previousOptions: second }).options;
    assert.notEqual(second[0], first[0]);
    assert.notEqual(third[0], second[0]);
  });

  it('"shorter" keeps only the first sentence', () => {
    const [option] = demoComments({ ...base, refinementId: 'shorter' }).options;
    assert.equal(option, 'Cháu chúc mừng cô nha!');
  });

  it('never jokes on solemn occasions', () => {
    const sad = { ...base, post: { ...post, text: 'Bà mình đã qua đời' }, refinementId: 'funnier' };
    assert.ok(demoComments(sad).options.every((o) => !o.includes('😄')));
  });
});
