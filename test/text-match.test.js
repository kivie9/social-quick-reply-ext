import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeText, countOccurrences } from '../src/content/insertion/text-match.js';
import { loadTestCatalog } from './helpers/load-catalog.js';
loadTestCatalog();

describe('normalizeText', () => {
  it('removes zero-width characters and collapses whitespace', () => {
    assert.equal(normalizeText('  Chúc​  mừng\n\nnha﻿ '), 'Chúc mừng nha');
  });

  it('turns non-breaking spaces into normal spaces', () => {
    assert.equal(normalizeText('cô Ba'), 'cô Ba');
  });

  it('unifies decomposed and precomposed Vietnamese characters', () => {
    const decomposed = 'Chúc mừng';
    assert.equal(normalizeText(decomposed), 'Chúc mừng');
  });

  it('handles null and undefined', () => {
    assert.equal(normalizeText(null), '');
    assert.equal(normalizeText(undefined), '');
  });
});

describe('countOccurrences', () => {
  it('returns 0 for an empty needle', () => {
    assert.equal(countOccurrences('anything', ''), 0);
  });

  it('counts non-overlapping matches after normalisation', () => {
    assert.equal(countOccurrences('chúc mừng nha · chúc mừng nha', 'chúc mừng nha'), 2);
    assert.equal(countOccurrences('aaaa', 'aa'), 2);
  });

  it('keeps emoji intact', () => {
    assert.equal(countOccurrences('Hay quá 🌸 nha', 'quá 🌸'), 1);
  });
});
