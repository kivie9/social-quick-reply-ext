import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseColor } from '../src/content/theme.js';
import { loadTestCatalog } from './helpers/load-catalog.js';
loadTestCatalog();

describe('parseColor', () => {
  it('reads dark and light backgrounds', () => {
    assert.ok(parseColor('rgb(36, 37, 38)').luminance < 0.4);
    assert.ok(parseColor('rgb(255, 255, 255)').luminance > 0.9);
  });

  it('treats transparent colours as not opaque', () => {
    assert.equal(parseColor('rgba(0, 0, 0, 0)').opaque, false);
    assert.equal(parseColor('rgb(0 0 0 / 0.1)').opaque, false);
  });

  it('returns null for unknown formats', () => {
    assert.equal(parseColor('transparent'), null);
  });
});
