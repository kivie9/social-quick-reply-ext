// Pure normalisers for stored data. Anything read from storage goes through
// these first, so corrupt or outdated values never reach the rest of the code.
import {
  AGE_RANGES,
  DEFAULT_TEMPLATES,
  EMOJI_LEVELS,
  GENDERS,
  LENGTHS,
  OCCASIONS,
  PERSONALITIES,
  REGIONS,
  RELATIONS,
  STYLES,
} from './catalog.js';
import { DEFAULT_PROVIDER_ID, PROVIDERS } from './providers.js';

export const LIMITS = Object.freeze({
  maxTemplates: 30,
  maxTemplateName: 40,
  maxAddressTerm: 20,
  maxModelName: 100,
  maxApiKey: 300,
  maxBindings: 500,
  maxAuthorName: 80,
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
    relationId: pickId(value.relationId, RELATIONS, RELATIONS[0].id),
    gender: /** @type {'male' | 'female'} */ (pickId(value.gender, GENDERS, 'female')),
    personalityId: pickId(value.personalityId, PERSONALITIES, PERSONALITIES[0].id),
    styleId: pickId(value.styleId, STYLES, STYLES[0].id),
  };
  const call = cleanString(value.call, LIMITS.maxAddressTerm);
  const self = cleanString(value.self, LIMITS.maxAddressTerm);
  if (call) template.call = call;
  if (self) template.self = self;
  return template;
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

/**
 * Options chosen on the "Tùy chỉnh" tab.
 * @typedef {{
 *   relationId: string, gender: 'male' | 'female', personalityId: string,
 *   occasionId: string, styleId: string, lengthId: string, emojiId: string,
 *   regionId: string, readComments: boolean,
 * }} CustomChoice
 * @param {unknown} raw
 * @param {Persona} persona
 * @returns {CustomChoice}
 */
export function normalizeCustomChoice(raw, persona) {
  const value = asObject(raw);
  return {
    relationId: pickId(value.relationId, RELATIONS, RELATIONS[0].id),
    gender: /** @type {'male' | 'female'} */ (pickId(value.gender, GENDERS, 'female')),
    personalityId: pickId(value.personalityId, PERSONALITIES, PERSONALITIES[0].id),
    occasionId: pickId(value.occasionId, OCCASIONS, 'auto'),
    styleId: pickId(value.styleId, STYLES, 'warm'),
    lengthId: pickId(value.lengthId, LENGTHS, 'medium'),
    emojiId: pickId(value.emojiId, EMOJI_LEVELS, 'few'),
    regionId: pickId(value.regionId, REGIONS, persona.region),
    readComments: value.readComments === true,
  };
}

/**
 * @typedef {{ providerId: string, models: Record<string, string>, customBaseUrl: string }} AiSettings
 * @param {unknown} raw
 * @returns {AiSettings}
 */
export function normalizeAiSettings(raw) {
  const value = asObject(raw);
  const models = {};
  for (const [providerId, model] of Object.entries(asObject(value.models))) {
    const name = cleanString(model, LIMITS.maxModelName);
    if (name && PROVIDERS.some((p) => p.id === providerId)) models[providerId] = name;
  }
  return {
    providerId: pickId(value.providerId, PROVIDERS, DEFAULT_PROVIDER_ID),
    models,
    customBaseUrl: cleanString(value.customBaseUrl, 300),
  };
}

/**
 * How the ✨ panel behaves. `autoSend` posts the comment as soon as the user
 * picks a suggestion; it is off unless the user turns it on.
 * @typedef {{ autoSend: boolean }} Preferences
 * @param {unknown} raw
 * @returns {Preferences}
 */
export function normalizePreferences(raw) {
  return { autoSend: asObject(raw).autoSend === true };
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
 * Generates a short random id for user-created templates.
 * @param {string} prefix
 */
export function createId(prefix) {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `${prefix}-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}
