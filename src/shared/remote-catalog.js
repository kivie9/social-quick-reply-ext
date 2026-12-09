// The published catalog: recipient types, personalities, styles, occasions and
// the prompt wording. It lives on the website as one JSON file and is loaded
// from there, so it can change without a new store release.
//
// The arrays in catalog.js start empty and are filled in place by
// applyCatalogData(), so every module that already imported them sees the
// new entries. Ids in the file are a contract: user templates, hidden items and
// edited copies are all keyed by id, so an id must never be reused for a
// different meaning.

import {
  BASE_CALL_WORDS,
  BASE_SELF_WORDS,
  DEFAULT_TEMPLATES,
  EMOJI_LEVELS,
  LENGTHS,
  OCCASIONS,
  PERSONALITIES,
  REFINEMENTS,
  REGIONS,
  RELATIONS,
  STYLES,
} from './catalog.js';
import { MAX_SYSTEM_TEMPLATE, setDefaultSystemTemplate } from './prompt-template.js';

export const REMOTE_CATALOG_URL = 'https://gogium.onigix.com/catalog.json';

/** The file layout this build understands. A newer file is ignored. */
export const CATALOG_SCHEMA = 1;

/** Re-download after this long; until then the stored copy is used as is. */
export const CATALOG_MAX_AGE_MS = 6 * 60 * 60 * 1000;

const FETCH_TIMEOUT_MS = 10_000;
const MAX_TEXT = 600;
const MAX_LABEL = 80;
const MAX_LIST = 60;

/** Ids the code asks for by name. A file without them is rejected. */
const REQUIRED_IDS = Object.freeze({
  occasions: ['auto', 'general'],
  lengths: ['chars'],
});

/**
 * Checks a downloaded catalog. Returns the same object when it is usable and
 * throws an Error that names the first problem otherwise.
 * @param {unknown} raw
 */
export function validateCatalog(raw) {
  if (!isObject(raw)) throw new Error('catalog: không phải đối tượng JSON');
  if (raw.schema !== CATALOG_SCHEMA) throw new Error(`catalog: schema ${String(raw.schema)} không được hỗ trợ`);
  text(raw.version, 'version', 40);

  const relationIds = list(raw.relations, 'relations', (item, where) => {
    label(item, where);
    pair(item.call, `${where}.call`);
    pair(item.self, `${where}.self`);
    if (item.tone !== undefined) text(item.tone, `${where}.tone`, MAX_TEXT);
    if (item.regional !== undefined && !isObject(item.regional)) throw new Error(`${where}.regional: sai kiểu`);
  });
  const personalityIds = list(raw.personalities, 'personalities', (item, where) => {
    label(item, where);
    text(item.summary, `${where}.summary`, MAX_TEXT);
    strings(item.rules, `${where}.rules`);
  });
  const styleIds = list(raw.styles, 'styles', (item, where) => {
    label(item, where);
    text(item.summary, `${where}.summary`, MAX_TEXT);
    text(item.instruction, `${where}.instruction`, MAX_TEXT);
  });
  const occasionIds = list(raw.occasions, 'occasions', (item, where) => {
    label(item, where);
    if (item.solemn !== undefined && typeof item.solemn !== 'boolean') throw new Error(`${where}.solemn: phải là true/false`);
  });
  const lengthIds = list(raw.lengths, 'lengths', (item, where) => {
    label(item, where);
    text(item.instruction, `${where}.instruction`, MAX_TEXT, true);
  });
  list(raw.emojiLevels, 'emojiLevels', (item, where) => {
    label(item, where);
    text(item.instruction, `${where}.instruction`, MAX_TEXT);
  });
  list(raw.regions, 'regions', (item, where) => {
    label(item, where);
    text(item.instruction, `${where}.instruction`, MAX_TEXT);
  });
  list(raw.refinements, 'refinements', (item, where) => {
    label(item, where);
    text(item.instruction, `${where}.instruction`, MAX_TEXT);
  });
  list(raw.defaultTemplates, 'defaultTemplates', (item, where) => {
    if (!isObject(item)) throw new Error(`${where}: không phải đối tượng`);
    text(item.id, `${where}.id`, 40);
    text(item.name, `${where}.name`, 40);
    if (!relationIds.has(item.relationId)) throw new Error(`${where}.relationId: "${item.relationId}" không có trong relations`);
    if (!personalityIds.has(item.personalityId)) throw new Error(`${where}.personalityId: "${item.personalityId}" không có trong personalities`);
    if (!styleIds.has(item.styleId)) throw new Error(`${where}.styleId: "${item.styleId}" không có trong styles`);
    if (item.gender !== 'male' && item.gender !== 'female') throw new Error(`${where}.gender: phải là male hoặc female`);
  });
  strings(raw.baseCallWords, 'baseCallWords');
  strings(raw.baseSelfWords, 'baseSelfWords');
  text(raw.defaultSystemTemplate, 'defaultSystemTemplate', MAX_SYSTEM_TEMPLATE);

  for (const [key, required] of Object.entries(REQUIRED_IDS)) {
    const ids = key === 'occasions' ? occasionIds : lengthIds;
    for (const id of required) if (!ids.has(id)) throw new Error(`${key}: thiếu mục "${id}"`);
  }
  return raw;
}

/**
 * Puts a validated catalog into the in-memory lists.
 * @param {ReturnType<typeof validateCatalog>} data
 */
export function applyCatalogData(data) {
  fill(RELATIONS, data.relations);
  fill(PERSONALITIES, data.personalities);
  fill(OCCASIONS, data.occasions);
  fill(STYLES, data.styles);
  fill(LENGTHS, data.lengths);
  fill(EMOJI_LEVELS, data.emojiLevels);
  fill(REGIONS, data.regions);
  fill(REFINEMENTS, data.refinements);
  fill(DEFAULT_TEMPLATES, data.defaultTemplates);
  fill(BASE_CALL_WORDS, data.baseCallWords);
  fill(BASE_SELF_WORDS, data.baseSelfWords);
  setDefaultSystemTemplate(data.defaultSystemTemplate);
}

/** True once a catalog has been applied; generation needs it. */
export function isCatalogLoaded() {
  return RELATIONS.length > 0 && PERSONALITIES.length > 0 && STYLES.length > 0 && OCCASIONS.length > 0 && LENGTHS.length > 0 && REGIONS.length > 0 && REFINEMENTS.length > 0 && EMOJI_LEVELS.length > 0 && DEFAULT_TEMPLATES.length > 0;
}

/**
 * Downloads and validates the catalog. Does not apply it.
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<ReturnType<typeof validateCatalog>>}
 */
export async function fetchCatalog(fetchImpl = fetch) {
  const response = await fetchImpl(REMOTE_CATALOG_URL, {
    cache: 'no-cache',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`catalog: HTTP ${response.status}`);
  return validateCatalog(await response.json());
}

/** @param {unknown} value */
function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Fills a live array in place, keeping its identity. */
function fill(target, items) {
  target.splice(0, target.length, ...items);
}

/**
 * @param {unknown} value
 * @param {string} where
 * @param {number} [max]
 * @param {boolean} [allowEmpty]
 */
function text(value, where, max = MAX_LABEL, allowEmpty = false) {
  if (typeof value !== 'string' || (!allowEmpty && value.trim() === '') || value.length > max) {
    throw new Error(`${where}: chuỗi rỗng hoặc quá ${max} ký tự`);
  }
}

/** @param {any} item @param {string} where */
function label(item, where) {
  if (!isObject(item)) throw new Error(`${where}: không phải đối tượng`);
  text(item.id, `${where}.id`, 40);
  text(item.label, `${where}.label`, MAX_LABEL);
}

/** @param {unknown} value @param {string} where */
function pair(value, where) {
  if (!isObject(value)) throw new Error(`${where}: thiếu male/female`);
  text(value.male, `${where}.male`, 40);
  text(value.female, `${where}.female`, 40);
}

/** @param {unknown} value @param {string} where */
function strings(value, where) {
  if (!Array.isArray(value) || value.length > MAX_LIST) throw new Error(`${where}: phải là danh sách chuỗi`);
  value.forEach((item, index) => text(item, `${where}[${index}]`, MAX_TEXT));
}

/**
 * Checks a list of items with ids: non-empty, no duplicate ids.
 * Returns the set of ids.
 * @param {unknown} value
 * @param {string} name
 * @param {(item: any, where: string) => void} check
 * @returns {Set<string>}
 */
function list(value, name, check) {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_LIST) {
    throw new Error(`${name}: phải là danh sách có từ 1 đến ${MAX_LIST} mục`);
  }
  const ids = new Set();
  value.forEach((item, index) => {
    const where = `${name}[${index}]`;
    check(item, where);
    if (ids.has(item.id)) throw new Error(`${where}: trùng id "${item.id}"`);
    ids.add(item.id);
  });
  return ids;
}
