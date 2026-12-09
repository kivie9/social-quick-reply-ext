// Pure parsing and validation of model output.
import { OCCASIONS } from '../shared/catalog.js';

const URL_PATTERN = /(https?:\/\/|www\.)\S+/i;
const HASHTAG_PATTERN = /(^|\s)#[\p{L}\p{N}_]+/gu;

export class ParseError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ParseError';
  }
}

/**
 * Extracts the first JSON object from model text, tolerating code fences and
 * surrounding chatter.
 * @param {string} text
 * @returns {unknown}
 */
export function extractJson(text) {
  const source = String(text ?? '').replace(/```(?:json)?/gi, '');
  const start = source.indexOf('{');
  const end = source.lastIndexOf('}');
  if (start === -1 || end <= start) throw new ParseError('no JSON object in response');
  try {
    return JSON.parse(source.slice(start, end + 1));
  } catch {
    throw new ParseError('invalid JSON in response');
  }
}

/**
 * Cleans one option. Returns '' when it must be dropped.
 * @param {unknown} value
 * @param {number} maxChars
 */
export function cleanOption(value, maxChars) {
  if (typeof value !== 'string') return '';
  const cleaned = value
    .replace(HASHTAG_PATTERN, '$1')
    .replace(/^["“”'\s]+|["“”'\s]+$/g, '')
    .replace(/\s+\n/g, '\n')
    .trim();
  if (!cleaned || URL_PATTERN.test(cleaned)) return '';
  return cleaned.slice(0, maxChars);
}

/** @param {string} value */
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * True when `option` uses the address term as a whole word. Vietnamese words
 * are separated by spaces or punctuation, so a letter-boundary check is enough.
 * @param {string} option
 * @param {string} term
 */
export function containsTerm(option, term) {
  const word = term.trim();
  if (!word) return false;
  return new RegExp(`(?<![\\p{L}\\p{M}])${escapeRegExp(word)}(?![\\p{L}\\p{M}])`, 'iu').test(option.normalize('NFC'));
}

/**
 * Keeps the options that address the recipient correctly: they must use the
 * agreed call term ("cô", "bác"…) or at least the agreed self term.
 * @param {string[]} options
 * @param {{ call: string, self: string }} address
 */
export function filterByAddress(options, { call, self }) {
  return options.filter((option) => containsTerm(option, call.normalize('NFC')) || containsTerm(option, self.normalize('NFC')));
}

/**
 * @param {string} text  raw model output
 * @param {{ maxOptions: number, maxOptionChars: number }} limits
 * @returns {{ occasionId: string | null, options: string[] }}
 */
export function parseModelOutput(text, { maxOptions, maxOptionChars }) {
  const data = extractJson(text);
  if (!data || typeof data !== 'object') throw new ParseError('response is not an object');
  const value = /** @type {Record<string, unknown>} */ (data);
  if (!Array.isArray(value.options)) throw new ParseError('response has no options');

  const seen = new Set();
  const options = [];
  for (const item of value.options) {
    const option = cleanOption(item, maxOptionChars);
    if (option && !seen.has(option)) {
      seen.add(option);
      options.push(option);
    }
    if (options.length >= maxOptions) break;
  }
  if (options.length === 0) throw new ParseError('no usable options');

  const occasionId =
    typeof value.occasion === 'string' && OCCASIONS.some((o) => o.id === value.occasion && o.id !== 'auto')
      ? value.occasion
      : null;

  return { occasionId, options };
}
