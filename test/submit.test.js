import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { submitComment } from '../src/content/insertion/submit.js';
import { normalizePreferences } from '../src/shared/settings-model.js';
import { loadTestCatalog } from './helpers/load-catalog.js';
loadTestCatalog();

// Minimal KeyboardEvent stand-in for Node.
globalThis.KeyboardEvent ??= class KeyboardEvent {
  constructor(type, init) {
    Object.assign(this, init, { type });
  }
};

/** A fake editor box that clears itself on Enter when `postsOnEnter`. */
function fakeBox({ text, postsOnEnter }) {
  const box = {
    isConnected: true,
    text,
    events: [],
    dispatchEvent(event) {
      box.events.push(event.type);
      if (postsOnEnter && event.type === 'keydown' && event.key === 'Enter') box.text = '';
      return true;
    },
  };
  return box;
}

const deps = { readText: (box) => box.text, prepare: () => {}, timeoutMs: 30, pollMs: 5 };

describe('submitComment', () => {
  it('reports success when the box empties after Enter', async () => {
    const box = fakeBox({ text: 'Chúc mừng cô!', postsOnEnter: true });
    assert.equal(await submitComment(box, deps), true);
    assert.deepEqual(box.events, ['keydown', 'keypress', 'keyup']);
  });

  it('reports failure when the page ignores Enter', async () => {
    const box = fakeBox({ text: 'Chúc mừng cô!', postsOnEnter: false });
    assert.equal(await submitComment(box, deps), false);
  });

  it('never presses Enter on an empty box', async () => {
    const box = fakeBox({ text: '  ', postsOnEnter: true });
    assert.equal(await submitComment(box, deps), false);
    assert.deepEqual(box.events, []);
  });
});

describe('normalizePreferences', () => {
  it('keeps auto-send off unless explicitly true', () => {
    assert.equal(normalizePreferences(null).autoSend, false);
    assert.equal(normalizePreferences({ autoSend: 'yes' }).autoSend, false);
    assert.equal(normalizePreferences({ autoSend: true }).autoSend, true);
    assert.equal(normalizePreferences(null).theme, 'gogium');
    assert.equal(normalizePreferences({ theme: 'glass' }).theme, 'glass');
    assert.equal(normalizePreferences({ theme: 'nope' }).theme, 'gogium');
  });
});
