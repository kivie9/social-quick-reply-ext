// Pure helpers for comparing editor text. No DOM access, so they run in Node tests.

const INVISIBLE_CHARS = /[​-‍⁠﻿]/g;
const NON_BREAKING_SPACES = /[  ]/g;
const WHITESPACE_RUNS = /\s+/g;

/**
 * Normalises text the way rich editors tend to alter it: Unicode form,
 * zero-width characters, non-breaking spaces and collapsed whitespace.
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFC')
    .replace(INVISIBLE_CHARS, '')
    .replace(NON_BREAKING_SPACES, ' ')
    .replace(WHITESPACE_RUNS, ' ')
    .trim();
}

/**
 * Counts non-overlapping occurrences of `needle` in `haystack` after
 * normalisation. Returns 0 for an empty needle.
 * @param {unknown} haystack
 * @param {unknown} needle
 * @returns {number}
 */
export function countOccurrences(haystack, needle) {
  const text = normalizeText(haystack);
  const target = normalizeText(needle);
  if (!target) return 0;

  let count = 0;
  let index = text.indexOf(target);
  while (index !== -1) {
    count += 1;
    index = text.indexOf(target, index + target.length);
  }
  return count;
}
