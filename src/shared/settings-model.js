// Pure normalisers for stored data. Anything read from storage goes through
// these first, so corrupt or outdated values never reach the rest of the code.
import {
  AGE_RANGES,
  DEFAULT_TEMPLATES,
  EMOJI_LEVELS,
  GENDERS,
  LENGTHS,
  LENGTH_CHARS,
  OCCASIONS,
  PERSONALITIES,
  REGIONS,
  RELATIONS,
  STYLES,
  allPersonalities,
  allRelations,
  allStyles,
  emptyCustomCatalog,
} from './catalog.js';
import { DEFAULT_PROVIDER_ID, PROVIDERS, hasOwnUrl } from './providers.js';
import { DEFAULT_THEME_ID, THEMES } from './themes.js';
import { normalizeSystemTemplate } from './prompt-template.js';

export const LIMITS = Object.freeze({
  maxTemplates: 30,
  maxTemplateName: 40,
  maxAddressTerm: 20,
  maxCustomItems: 30,
  maxModelName: 100,
  /** AI setups the user can line up as primary + fallbacks. */
  maxConnections: 10,
  maxApiKey: 300,
  maxBindings: 500,
  maxAuthorName: 80,
  /** Comments the user picked, kept so the AI avoids repeating them. */
  maxRecentComments: 30,
  /** 👍/👎 votes kept on this device only. */
  maxFeedback: 200,
  maxCommentChars: 600,
  /** The user's own extra instruction for the AI. */
  maxCustomPrompt: 800,
});

/**
 * @param {unknown} value
 * @param {readonly { id: string }[]} list
 * @param {string} fallback
 */
function pickId(value, list, fallback) {
  return typeof value === 'string' && list.some((item) => item.id === value) ? value : fallback;
}

/**
 * @param {unknown} value
 * @param {number} max
 */
function cleanString(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/** @param {unknown} value @returns {unknown[]} */
function asList(value) {
  return Array.isArray(value) ? value : [];
}

/** @param {unknown} value */
function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? /** @type {Record<string, unknown>} */ (value) : {};
}

/**
 * @typedef {{ gender: 'male' | 'female', ageRange: string, region: string }} Persona
 * @param {unknown} raw
 * @returns {Persona}
 */
export function normalizePersona(raw) {
  const value = asObject(raw);
  return {
    gender: /** @type {'male' | 'female'} */ (pickId(value.gender, GENDERS, 'female')),
    ageRange: pickId(value.ageRange, AGE_RANGES, '25-34'),
    region: pickId(value.region, REGIONS, 'north'),
  };
}

/**
 * @param {unknown} raw
 * @returns {import('./catalog.js').Template | null}
 */
export function normalizeTemplate(raw) {
  const value = asObject(raw);
  const id = cleanString(value.id, 60);
  const name = cleanString(value.name, LIMITS.maxTemplateName);
  if (!id || !name) return null;
  const template = {
    id,
    name,
    relationId: pickId(value.relationId, allRelations(), RELATIONS[0].id),
    gender: /** @type {'male' | 'female'} */ (pickId(value.gender, GENDERS, 'female')),
    personalityId: pickId(value.personalityId, allPersonalities(), PERSONALITIES[0].id),
    styleId: pickId(value.styleId, allStyles(), STYLES[0].id),
  };
  const call = cleanString(value.call, LIMITS.maxAddressTerm);
  const self = cleanString(value.self, LIMITS.maxAddressTerm);
  // Optional: a regional voice for this person; absent means the user's own.
  if (REGIONS.some((r) => r.id === value.regionId)) template.regionId = String(value.regionId);
  // Optional: read the comments under the post for this template, or not.
  // Absent means follow the user's general setting.
  if (typeof value.readComments === 'boolean') template.readComments = value.readComments;
  // Switched off: kept, but not offered in the ✨ panel. Absent means on.
  if (value.active === false) template.active = false;
  // Likewise: remember this template for the post's author when picked, or not.
  if (typeof value.autoRemember === 'boolean') template.autoRemember = value.autoRemember;
  if (call) template.call = call;
  if (self) template.self = self;
  return template;
}

/** @param {unknown} value @returns {string} */
const textOf = (value) => (typeof value === 'string' ? value : '');

/**
 * Everything the user added to the catalog: recipient types, personalities,
 * styles and address words. Ids stay apart from the built-in ones; anything
 * malformed is dropped.
 * @param {unknown} raw
 * @returns {import('./catalog.js').CustomCatalog}
 */
/** One recipient type. Male and female words default to the same word. @param {unknown} item */
function relationFrom(item) {
  const v = asObject(item);
  const id = cleanString(v.id, 60);
  const label = cleanString(v.label, LIMITS.maxTemplateName);
  const callMale = cleanString(textOf(v.call) || asObject(v.call).male, LIMITS.maxAddressTerm);
  if (!id || !label || !callMale) return null;
  const callFemale = cleanString(asObject(v.call).female, LIMITS.maxAddressTerm) || callMale;
  const selfMale = cleanString(textOf(v.self) || asObject(v.self).male, LIMITS.maxAddressTerm) || 'mình';
  const selfFemale = cleanString(asObject(v.self).female, LIMITS.maxAddressTerm) || selfMale;
  return {
    id,
    label,
    call: { male: callMale, female: callFemale },
    self: { male: selfMale, female: selfFemale },
    tone: cleanString(v.tone, 60) || 'thân thiện',
  };
}

/** @param {unknown} item */
function personalityFrom(item) {
  const v = asObject(item);
  const id = cleanString(v.id, 60);
  const label = cleanString(v.label, LIMITS.maxTemplateName);
  if (!id || !label) return null;
  const rules = asList(v.rules).map((rule) => cleanString(rule, 140)).filter(Boolean).slice(0, 8);
  return { id, label, summary: cleanString(v.summary, 80), rules };
}

/** @param {unknown} item */
function styleFrom(item) {
  const v = asObject(item);
  const id = cleanString(v.id, 60);
  const label = cleanString(v.label, LIMITS.maxTemplateName);
  if (!id || !label) return null;
  const summary = cleanString(v.summary, 100);
  return { id, label, summary, instruction: cleanString(v.instruction, 200) || summary || label };
}

/**
 * Everything the user added to the catalog: recipient types, personalities,
 * styles and address words. Ids stay apart from the built-in ones; anything
 * malformed is dropped. Edited built-in entries live in `overrides`, and only
 * entries whose id is a built-in id are kept there.
 * @param {unknown} raw
 * @returns {import('./catalog.js').CustomCatalog}
 */
export function normalizeCustomCatalog(raw) {
  const value = asObject(raw);
  const catalog = emptyCustomCatalog();
  const max = LIMITS.maxCustomItems;

  const builtIn = {
    relations: new Set(RELATIONS.map((r) => r.id)),
    personalities: new Set(PERSONALITIES.map((p) => p.id)),
    styles: new Set(STYLES.map((s) => s.id)),
  };
  const readers = { relations: relationFrom, personalities: personalityFrom, styles: styleFrom };

  // Own entries: their ids must not clash with a built-in id.
  for (const kind of /** @type {const} */ (['relations', 'personalities', 'styles'])) {
    const taken = new Set(builtIn[kind]);
    for (const item of asList(value[kind]).slice(0, max)) {
      const entry = readers[kind](item);
      if (!entry || taken.has(entry.id)) continue;
      taken.add(entry.id);
      /** @type {any[]} */ (catalog[kind]).push(entry);
    }
    // Edited built-ins: one copy per built-in id.
    const seen = new Set();
    for (const item of asList(asObject(value.overrides)[kind]).slice(0, max)) {
      const entry = readers[kind](item);
      if (!entry || !builtIn[kind].has(entry.id) || seen.has(entry.id)) continue;
      seen.add(entry.id);
      /** @type {any[]} */ (catalog.overrides[kind]).push(entry);
    }
  }

  for (const key of /** @type {const} */ (['callWords', 'selfWords'])) {
    const words = asList(value[key]).map((word) => cleanString(word, LIMITS.maxAddressTerm)).filter(Boolean);
    catalog[key] = [...new Set(words)].slice(0, 40);
  }
  const hidden = asObject(value.hidden);
  for (const kind of /** @type {const} */ (['relations', 'personalities', 'styles', 'callWords', 'selfWords'])) {
    catalog.hidden[kind] = [...new Set(asList(hidden[kind]).map((id) => cleanString(id, 60)).filter(Boolean))].slice(0, 200);
  }
  return catalog;
}

/**
 * Returns the stored templates, or the defaults when nothing valid is stored.
 * @param {unknown} raw
 */
export function normalizeTemplates(raw) {
  if (!Array.isArray(raw)) return DEFAULT_TEMPLATES.map((t) => ({ ...t }));
  const seen = new Set();
  const templates = [];
  for (const item of raw.slice(0, LIMITS.maxTemplates)) {
    const template = normalizeTemplate(item);
    if (template && !seen.has(template.id)) {
      seen.add(template.id);
      templates.push(template);
    }
  }
  return templates;
}

/** @param {unknown} value @returns {number} */
export function normalizeLengthChars(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n <= 0) return LENGTH_CHARS.fallback;
  return Math.min(LENGTH_CHARS.max, Math.max(LENGTH_CHARS.min, n));
}

/**
 * Options chosen on the "Tùy chỉnh" tab.
 * @typedef {{
 *   relationId: string, gender: 'male' | 'female', personalityId: string,
 *   occasionId: string, styleId: string, lengthId: string, emojiId: string,
 *   lengthChars: number, regionId: string, readComments: boolean,
 * }} CustomChoice
 * @param {unknown} raw
 * @param {Persona} persona
 * @returns {CustomChoice}
 */
export function normalizeCustomChoice(raw, persona) {
  const value = asObject(raw);
  return {
    relationId: pickId(value.relationId, allRelations(), RELATIONS[0].id),
    gender: /** @type {'male' | 'female'} */ (pickId(value.gender, GENDERS, 'female')),
    personalityId: pickId(value.personalityId, allPersonalities(), PERSONALITIES[0].id),
    occasionId: pickId(value.occasionId, OCCASIONS, 'auto'),
    styleId: pickId(value.styleId, allStyles(), 'warm'),
    lengthId: pickId(value.lengthId, LENGTHS, 'medium'),
    lengthChars: normalizeLengthChars(value.lengthChars),
    emojiId: pickId(value.emojiId, EMOJI_LEVELS, 'few'),
    regionId: pickId(value.regionId, REGIONS, persona.region),
    readComments: value.readComments === true,
  };
}

/**
 * One way to reach an AI: a provider, a model and, for the custom provider, a
 * base URL. Its API key is stored apart, under the connection's id.
 * @typedef {{ id: string, providerId: string, model: string, baseUrl: string, enabled: boolean }} AiConnection
 *
 * The connections in the order they are tried: the first enabled one is the
 * primary, the rest are fallbacks. No enabled connection means demo mode.
 * @typedef {{ connections: AiConnection[] }} AiSettings
 */

/**
 * @param {unknown} raw
 * @returns {AiConnection | null}
 */
export function normalizeConnection(raw) {
  const value = asObject(raw);
  const id = cleanString(value.id, 60);
  const provider = PROVIDERS.find((p) => p.id === value.providerId && p.id !== DEFAULT_PROVIDER_ID);
  if (!id || !provider) return null;
  return {
    id,
    providerId: provider.id,
    model: cleanString(value.model, LIMITS.maxModelName) || provider.defaultModel,
    baseUrl: hasOwnUrl(provider) ? cleanString(value.baseUrl, 300) : '',
    enabled: value.enabled !== false,
  };
}

/**
 * Settings saved before fallbacks existed held one provider id, a model per
 * provider and the custom base URL. Each provider becomes a connection whose
 * id is the provider id, which is also where its API key was stored, so saved
 * keys keep working. Only the provider that was in use stays enabled.
 * @param {Record<string, unknown>} value
 * @returns {AiConnection[]}
 */
function migrateLegacyAi(value) {
  const models = asObject(value.models);
  const primary = typeof value.providerId === 'string' ? value.providerId : '';
  const ids = [primary, ...Object.keys(models)].filter((id, index, all) => id && all.indexOf(id) === index);
  return ids
    .map((id) => normalizeConnection({ id, providerId: id, model: models[id], baseUrl: value.customBaseUrl, enabled: id === primary }))
    .filter((connection) => connection !== null);
}

/**
 * @param {unknown} raw
 * @returns {AiSettings}
 */
export function normalizeAiSettings(raw) {
  const value = asObject(raw);
  if (!Array.isArray(value.connections)) return { connections: migrateLegacyAi(value) };
  const seen = new Set();
  const connections = [];
  for (const item of value.connections.slice(0, LIMITS.maxConnections)) {
    const connection = normalizeConnection(item);
    if (connection && !seen.has(connection.id)) {
      seen.add(connection.id);
      connections.push(connection);
    }
  }
  return { connections };
}

/**
 * How the ✨ panel behaves and looks. `autoSend` posts the comment as soon as
 * the user picks a suggestion; it is off unless the user turns it on.
 * `theme` is an id from src/shared/themes.js.
 * `autoRemember` saves the chosen template for the post's author as soon as
 * the user picks one, so they need not tick "always use this template".
 * `readComments` lets the AI see the comments already under the post and write
 * along with the majority.
 * `autoGenerate` asks the AI as soon as the panel opens (on by default); when
 * off, the panel waits for the user to press the write button.
 * `lengthId`/`lengthChars` set how long templates write; `customPrompt` is the
 * user's own extra instruction added to every request; `systemPrompt` is the
 * user's rewrite of the writing rules ('' = the built-in ones).
 * @typedef {{ autoSend: boolean, autoRemember: boolean, readComments: boolean, autoGenerate: boolean, lengthId: string, lengthChars: number, customPrompt: string, systemPrompt: string, theme: string }} Preferences
 * @param {unknown} raw
 * @returns {Preferences}
 */
export function normalizePreferences(raw) {
  const value = asObject(raw);
  return { autoSend: value.autoSend === true, autoRemember: value.autoRemember === true, readComments: value.readComments === true, autoGenerate: value.autoGenerate !== false, lengthId: pickId(value.lengthId, LENGTHS, 'medium'), lengthChars: normalizeLengthChars(value.lengthChars), customPrompt: cleanString(value.customPrompt, LIMITS.maxCustomPrompt), systemPrompt: normalizeSystemTemplate(value.systemPrompt), theme: pickId(value.theme, THEMES, DEFAULT_THEME_ID) };
}

/**
 * @typedef {{ templateId: string, name: string, updatedAt: number }} AuthorBinding
 * @param {unknown} raw
 * @returns {Record<string, AuthorBinding>}
 */
export function normalizeBindings(raw) {
  const result = {};
  const entries = Object.entries(asObject(raw)).slice(0, LIMITS.maxBindings);
  for (const [key, entry] of entries) {
    const value = asObject(entry);
    const templateId = cleanString(value.templateId, 60);
    if (!key || !templateId) continue;
    result[key] = {
      templateId,
      name: cleanString(value.name, LIMITS.maxAuthorName),
      updatedAt: typeof value.updatedAt === 'number' ? value.updatedAt : 0,
    };
  }
  return result;
}

/**
 * Comments the user recently picked, newest first.
 * @param {unknown} raw
 * @returns {string[]}
 */
export function normalizeRecentComments(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const result = [];
  for (const item of raw) {
    const text = cleanString(item, LIMITS.maxCommentChars);
    if (!text || seen.has(text)) continue;
    seen.add(text);
    result.push(text);
    if (result.length >= LIMITS.maxRecentComments) break;
  }
  return result;
}

/**
 * @typedef {{ text: string, vote: 'up' | 'down', occasionId: string, at: number }} FeedbackEntry
 * @param {unknown} raw
 * @returns {FeedbackEntry[]}
 */
export function normalizeFeedback(raw) {
  if (!Array.isArray(raw)) return [];
  const result = [];
  for (const item of raw) {
    const value = asObject(item);
    const text = cleanString(value.text, LIMITS.maxCommentChars);
    const vote = value.vote === 'up' || value.vote === 'down' ? value.vote : null;
    if (!text || !vote) continue;
    result.push({
      text,
      vote,
      occasionId: pickId(value.occasionId, OCCASIONS, 'general'),
      at: typeof value.at === 'number' ? value.at : 0,
    });
    if (result.length >= LIMITS.maxFeedback) break;
  }
  return result;
}

/**
 * Generates a short random id for user-created templates.
 * @param {string} prefix
 */
export function createId(prefix) {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `${prefix}-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}
