// Thin wrapper over chrome.storage. Only extension contexts import this file.
//
// Layout:
//   storage.sync  persona, templates, customChoice, preferences (small, synced across devices)
//   storage.local aiSettings, apiKeys, consent, authorBindings (this device only)
//
// API keys live in storage.local only. They are read by the service worker and
// the options page; the content script never asks for them.
import {
  normalizeAiSettings,
  normalizeBindings,
  normalizeCustomChoice,
  normalizePersona,
  normalizePreferences,
  normalizeTemplates,
  LIMITS,
} from './settings-model.js';

export const STORAGE_KEYS = Object.freeze({
  persona: 'persona',
  templates: 'templates',
  customChoice: 'customChoice',
  preferences: 'preferences',
  aiSettings: 'aiSettings',
  apiKeys: 'apiKeys',
  consent: 'consent',
  authorBindings: 'authorBindings',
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

export async function getTemplates() {
  return normalizeTemplates(await read(sync, STORAGE_KEYS.templates));
}

/** @param {unknown[]} templates */
export async function setTemplates(templates) {
  await sync.set({ [STORAGE_KEYS.templates]: normalizeTemplates(templates) });
}

export async function getCustomChoice() {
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

/** @param {string} providerId */
export async function getApiKey(providerId) {
  const keys = (await read(local, STORAGE_KEYS.apiKeys)) ?? {};
  const key = keys[providerId];
  return typeof key === 'string' ? key : '';
}

/** @param {string} providerId @param {string} apiKey */
export async function setApiKey(providerId, apiKey) {
  const keys = { ...((await read(local, STORAGE_KEYS.apiKeys)) ?? {}) };
  const trimmed = String(apiKey).trim().slice(0, LIMITS.maxApiKey);
  if (trimmed) keys[providerId] = trimmed;
  else delete keys[providerId];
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

export async function clearAll() {
  await Promise.all([sync.clear(), local.clear()]);
}
