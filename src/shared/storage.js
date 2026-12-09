// Thin wrapper over chrome.storage. Only extension contexts import this file.
//
// Layout:
//   storage.sync  persona, templates, customCatalog, customChoice, preferences (small, synced across devices)
//   storage.local aiSettings, apiKeys, consent, authorBindings, recentComments,
//                 feedback (this device only)
//
// API keys live in storage.local only. They are read by the service worker and
// the options page; the content script never asks for them.
import { setCustomCatalog as setCatalog } from './catalog.js';
import { applyCatalogData } from './remote-catalog.js';
import {
  normalizeAiSettings,
  normalizeCustomCatalog,
  normalizeBindings,
  normalizeCustomChoice,
  normalizeFeedback,
  normalizePersona,
  normalizePreferences,
  normalizeRecentComments,
  normalizeTemplates,
  LIMITS,
} from './settings-model.js';
import { normalizeStats, recordEvent } from './stats.js';

export const STORAGE_KEYS = Object.freeze({
  persona: 'persona',
  templates: 'templates',
  customCatalog: 'customCatalog',
  customChoice: 'customChoice',
  preferences: 'preferences',
  aiSettings: 'aiSettings',
  apiKeys: 'apiKeys',
  consent: 'consent',
  authorBindings: 'authorBindings',
  recentComments: 'recentComments',
  feedback: 'feedback',
  stats: 'stats',
  remoteCatalog: 'remoteCatalog',
});

// Resolved lazily so this module can be imported where chrome.* is absent
// (the dev test page) as long as no function is called.
const sync = {
  get: (key) => chrome.storage.sync.get(key),
  set: (items) => chrome.storage.sync.set(items),
  clear: () => chrome.storage.sync.clear(),
};
const local = {
  get: (key) => chrome.storage.local.get(key),
  set: (items) => chrome.storage.local.set(items),
  remove: (key) => chrome.storage.local.remove(key),
  clear: () => chrome.storage.local.clear(),
};

/** @param {{ get(key: string): Promise<Record<string, unknown>> }} area @param {string} key */
async function read(area, key) {
  const result = await area.get(key);
  return result[key];
}

export async function getPersona() {
  return normalizePersona(await read(sync, STORAGE_KEYS.persona));
}

/** @param {unknown} persona */
export async function setPersona(persona) {
  await sync.set({ [STORAGE_KEYS.persona]: normalizePersona(persona) });
}

/**
 * Loads what the user added to the catalog (recipient types, personalities,
 * styles, address words) into the in-memory catalog. Templates and choices
 * that name one of them are only valid once this has run.
 * @returns {Promise<import('./catalog.js').CustomCatalog>}
 */
export async function getCustomCatalog() {
  // The published catalog is applied first, so the user's entries can refer to it.
  const cached = await getRemoteCatalog();
  if (cached) applyCatalogData(cached.data);
  const catalog = normalizeCustomCatalog(await read(sync, STORAGE_KEYS.customCatalog));
  setCatalog(catalog);
  return catalog;
}

/**
 * The published catalog as last downloaded: { version, fetchedAt, data }, or null.
 * @returns {Promise<{ version: string, fetchedAt: number, data: any } | null>}
 */
export async function getRemoteCatalog() {
  const entry = await read(local, STORAGE_KEYS.remoteCatalog);
  return entry && typeof entry === 'object' && entry.data ? entry : null;
}

/** @param {{ version: string, fetchedAt: number, data: unknown }} entry  already validated */
export async function setRemoteCatalog(entry) {
  await local.set({ [STORAGE_KEYS.remoteCatalog]: entry });
}

/** @param {Partial<import('./catalog.js').CustomCatalog>} patch  the parts to replace */
export async function updateCustomCatalog(patch) {
  const next = normalizeCustomCatalog({ ...(await getCustomCatalog()), ...patch });
  await sync.set({ [STORAGE_KEYS.customCatalog]: next });
  setCatalog(next);
}

export async function getTemplates() {
  await getCustomCatalog();
  return normalizeTemplates(await read(sync, STORAGE_KEYS.templates));
}

/** @param {unknown[]} templates */
export async function setTemplates(templates) {
  await sync.set({ [STORAGE_KEYS.templates]: normalizeTemplates(templates) });
}

export async function getCustomChoice() {
  await getCustomCatalog();
  const [raw, persona] = await Promise.all([read(sync, STORAGE_KEYS.customChoice), getPersona()]);
  return normalizeCustomChoice(raw, persona);
}

/** @param {unknown} choice */
export async function setCustomChoice(choice) {
  const persona = await getPersona();
  await sync.set({ [STORAGE_KEYS.customChoice]: normalizeCustomChoice(choice, persona) });
}

export async function getPreferences() {
  return normalizePreferences(await read(sync, STORAGE_KEYS.preferences));
}

/** @param {unknown} preferences */
export async function setPreferences(preferences) {
  await sync.set({ [STORAGE_KEYS.preferences]: normalizePreferences(preferences) });
}

export async function getAiSettings() {
  return normalizeAiSettings(await read(local, STORAGE_KEYS.aiSettings));
}

/** @param {unknown} settings */
export async function setAiSettings(settings) {
  await local.set({ [STORAGE_KEYS.aiSettings]: normalizeAiSettings(settings) });
}

/** @param {string} connectionId  keys are stored per AI connection */
export async function getApiKey(connectionId) {
  const keys = (await read(local, STORAGE_KEYS.apiKeys)) ?? {};
  const key = keys[connectionId];
  return typeof key === 'string' ? key : '';
}

/** @param {string} connectionId @param {string} apiKey  an empty key deletes it */
export async function setApiKey(connectionId, apiKey) {
  const keys = { ...((await read(local, STORAGE_KEYS.apiKeys)) ?? {}) };
  const trimmed = String(apiKey).trim().slice(0, LIMITS.maxApiKey);
  if (trimmed) keys[connectionId] = trimmed;
  else delete keys[connectionId];
  await local.set({ [STORAGE_KEYS.apiKeys]: keys });
}

export async function hasConsent() {
  const consent = await read(local, STORAGE_KEYS.consent);
  return Boolean(consent && consent.accepted === true);
}

/** @param {boolean} accepted */
export async function setConsent(accepted) {
  await local.set({ [STORAGE_KEYS.consent]: { accepted, at: Date.now() } });
}

export async function getBindings() {
  return normalizeBindings(await read(local, STORAGE_KEYS.authorBindings));
}

/**
 * @param {string} authorKey
 * @param {{ templateId: string, name: string } | null} binding  null removes it
 */
export async function setBinding(authorKey, binding) {
  const bindings = await getBindings();
  if (binding) bindings[authorKey] = { ...binding, updatedAt: Date.now() };
  else delete bindings[authorKey];
  await local.set({ [STORAGE_KEYS.authorBindings]: normalizeBindings(bindings) });
}

export async function clearBindings() {
  await local.remove(STORAGE_KEYS.authorBindings);
}

export async function getRecentComments() {
  return normalizeRecentComments(await read(local, STORAGE_KEYS.recentComments));
}

/** @param {string} text  newest first; duplicates move to the front */
export async function addRecentComment(text) {
  const recent = await getRecentComments();
  await local.set({ [STORAGE_KEYS.recentComments]: normalizeRecentComments([text, ...recent]) });
}

export async function getFeedback() {
  return normalizeFeedback(await read(local, STORAGE_KEYS.feedback));
}

/**
 * Records or replaces the vote for one suggestion; vote null removes it.
 * @param {{ text: string, vote: 'up' | 'down' | null, occasionId: string }} entry
 */
export async function setFeedback({ text, vote, occasionId }) {
  const others = (await getFeedback()).filter((item) => item.text !== text);
  const next = vote ? [{ text, vote, occasionId, at: Date.now() }, ...others] : others;
  await local.set({ [STORAGE_KEYS.feedback]: normalizeFeedback(next) });
}

/** Removes the comment history and votes, keeping all settings. */
export async function getStats() {
  return normalizeStats(await read(local, STORAGE_KEYS.stats));
}

/**
 * Adds one usage event. Counting never blocks or breaks the real work, so a
 * storage failure is swallowed.
 * @param {import('./stats.js').StatEvent} event
 */
export async function addStatEvent(event) {
  try {
    await local.set({ [STORAGE_KEYS.stats]: recordEvent(await getStats(), event, new Date()) });
  } catch {
    /* statistics are optional */
  }
}

export async function clearStats() {
  await local.remove(STORAGE_KEYS.stats);
}

export async function clearHistory() {
  await local.remove([STORAGE_KEYS.recentComments, STORAGE_KEYS.feedback]);
}

export async function clearAll() {
  await Promise.all([sync.clear(), local.clear()]);
}
