import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runStrategy, runUntilSuccess, waitFor } from '../src/content/insertion/run-strategies.js';
import { loadTestCatalog } from './helpers/load-catalog.js';
loadTestCatalog();

const TEXT = 'Chúc mừng nha';

/** A fake editor: a mutable text holder standing in for the DOM element. */
function createFakeEditor(initial = '') {
  return { value: initial };
}

/** Fake clock so tests never wait in real time. */
function createClock() {
  let time = 0;
  return {
    now: () => time,
    sleep: async (ms) => {
      time += ms;
    },
  };
}

function createDeps(clock, overrides = {}) {
  return {
    readText: (editor) => editor.value,
    prepare: () => {},
    timeoutMs: 200,
    pollMs: 50,
    now: clock.now,
    sleep: clock.sleep,
    ...overrides,
  };
}

const appendingStrategy = (id) => ({
  id,
  label: id,
  verifiable: true,
  insert: async (editor, text) => {
    editor.value += text;
    return { ok: true };
  },
});

const noOpStrategy = (id) => ({
  id,
  label: id,
  verifiable: true,
  insert: async () => ({ ok: true, detail: 'did nothing' }),
});

const manualStrategy = {
  id: 'clipboard',
  label: 'clipboard',
  verifiable: false,
  insert: async () => ({ ok: true }),
};

describe('waitFor', () => {
  it('resolves true as soon as the predicate holds', async () => {
    const clock = createClock();
    let calls = 0;
    const result = await waitFor(() => ++calls >= 3, { timeoutMs: 1000, pollMs: 10, ...clock });
    assert.equal(result, true);
    assert.equal(calls, 3);
  });

  it('resolves false after the timeout', async () => {
    const clock = createClock();
    const result = await waitFor(() => false, { timeoutMs: 100, pollMs: 25, ...clock });
    assert.equal(result, false);
    assert.ok(clock.now() >= 100);
  });
});

describe('runStrategy', () => {
  it('reports success when the text appears', async () => {
    const editor = createFakeEditor();
    const result = await runStrategy(appendingStrategy('a'), editor, TEXT, createDeps(createClock()));
    assert.equal(result.status, 'success');
    assert.equal(result.strategyId, 'a');
  });

  it('reports failure when the editor did not change', async () => {
    const editor = createFakeEditor();
    const result = await runStrategy(noOpStrategy('b'), editor, TEXT, createDeps(createClock()));
    assert.equal(result.status, 'failed');
    assert.equal(result.detail, 'did nothing');
  });

  it('does not count text that was already in the editor', async () => {
    const editor = createFakeEditor(TEXT);
    const result = await runStrategy(noOpStrategy('b'), editor, TEXT, createDeps(createClock()));
    assert.equal(result.status, 'failed');
  });

  it('marks unverifiable strategies as manual', async () => {
    const result = await runStrategy(manualStrategy, createFakeEditor(), TEXT, createDeps(createClock()));
    assert.equal(result.status, 'manual');
  });

  it('turns thrown errors into an error result', async () => {
    const throwing = {
      id: 'boom',
      label: 'boom',
      verifiable: true,
      insert: async () => {
        throw new TypeError('not allowed');
      },
    };
    const result = await runStrategy(throwing, createFakeEditor(), TEXT, createDeps(createClock()));
    assert.equal(result.status, 'error');
    assert.equal(result.detail, 'TypeError: not allowed');
  });

  it('calls prepare before inserting', async () => {
    const order = [];
    const strategy = {
      ...appendingStrategy('a'),
      insert: async (editor, text) => {
        order.push('insert');
        editor.value += text;
        return { ok: true };
      },
    };
    const deps = createDeps(createClock(), { prepare: () => order.push('prepare') });
    await runStrategy(strategy, createFakeEditor(), TEXT, deps);
    assert.deepEqual(order, ['prepare', 'insert']);
  });
});

describe('runUntilSuccess', () => {
  it('stops at the first verified success', async () => {
    const editor = createFakeEditor();
    const results = await runUntilSuccess(
      [noOpStrategy('first'), appendingStrategy('second'), appendingStrategy('third')],
      editor,
      TEXT,
      createDeps(createClock()),
    );
    assert.deepEqual(results.map((r) => [r.strategyId, r.status]), [
      ['first', 'failed'],
      ['second', 'success'],
    ]);
    assert.equal(editor.value, TEXT);
  });

  it('stops at a manual hand-over', async () => {
    const results = await runUntilSuccess(
      [noOpStrategy('first'), manualStrategy, appendingStrategy('never')],
      createFakeEditor(),
      TEXT,
      createDeps(createClock()),
    );
    assert.deepEqual(results.map((r) => r.status), ['failed', 'manual']);
  });
});
