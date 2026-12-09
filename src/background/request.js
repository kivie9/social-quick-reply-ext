// Pure validation of messages coming from the content script, and resolution
// of the user's choices into concrete prompt parameters.
import {
  EMOJI_LEVELS,
  lengthInstruction,
  OCCASIONS,
  allPersonalities,
  REFINEMENTS,
  REGIONS,
  allStyles,
  findById,
  resolveAddress,
} from '../shared/catalog.js';
import { normalizeCustomChoice } from '../shared/settings-model.js';

/**
 * @typedef {import('../shared/settings-model.js').Persona} Persona
 * @typedef {import('../shared/settings-model.js').CustomChoice} CustomChoice
 * @typedef {import('../shared/catalog.js').Template} Template
 *
 * @typedef {{ text: string, author: string, comments: string[], platform: 'facebook' | 'x' | 'threads' }} PostContext
 *
 * @typedef {{
 *   mode: 'template' | 'custom',
 *   templateId: string,
 *   custom: unknown,
 *   post: PostContext,
 *   refinementId: string | null,
 *   previousOptions: string[],
 * }} GenerateRequest
 */

/** Sites the comment can be written for. */
const PLATFORMS = Object.freeze(['facebook', 'x', 'threads']);

/**
 * @param {unknown} value
 * @param {number} max
 */
function text(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/**
 * Validates and truncates an untrusted generate request.
 * @param {unknown} raw
 * @param {{ maxPostChars: number, maxAuthorChars: number, maxComments: number, maxCommentChars: number, maxPreviousOptions: number, maxOptionChars: number }} limits
 * @returns {GenerateRequest | null}
 */
export function normalizeGenerateRequest(raw, limits) {
  if (!raw || typeof raw !== 'object') return null;
  const value = /** @type {Record<string, any>} */ (raw);
  const mode = value.mode === 'custom' ? 'custom' : value.mode === 'template' ? 'template' : null;
  if (!mode) return null;

  const post = value.post && typeof value.post === 'object' ? value.post : {};
  const comments = Array.isArray(post.comments) ? post.comments : [];
  const previous = Array.isArray(value.previousOptions) ? value.previousOptions : [];
  const refinementId = REFINEMENTS.some((r) => r.id === value.refinementId) ? value.refinementId : null;

  return {
    mode,
    templateId: text(value.templateId, 60),
    custom: value.custom,
    post: {
      text: text(post.text, limits.maxPostChars),
      author: text(post.author, limits.maxAuthorChars),
      comments: comments
        .slice(0, limits.maxComments)
        .map((c) => text(c, limits.maxCommentChars))
        .filter(Boolean),
      platform: PLATFORMS.includes(post.platform) ? post.platform : 'facebook',
    },
    refinementId,
    previousOptions: previous
      .slice(0, limits.maxPreviousOptions)
      .map((o) => text(o, limits.maxOptionChars))
      .filter(Boolean),
  };
}

/**
 * Concrete parameters for one prompt.
 * @typedef {{
 *   call: string, self: string, relationLabel: string, relationTone: string,
 *   personality: import('../shared/catalog.js').Personality,
 *   occasion: import('../shared/catalog.js').Occasion,
 *   styleLabel: string, styleInstruction?: string, lengthInstruction: string, emojiInstruction: string,
 *   regionInstruction: string, useComments: boolean, customPrompt?: string, systemPrompt?: string,
 * }} ResolvedChoice
 */

/**
 * Turns a template or custom choice into prompt parameters.
 * @param {GenerateRequest} request
 * @param {{ persona: Persona, templates: Template[], preferences?: import('../shared/settings-model.js').Preferences }} context
 * @returns {ResolvedChoice | null}  null when the template no longer exists
 */
export function resolveChoice(request, { persona, templates, preferences }) {
  const customPrompt = preferences?.customPrompt ?? '';
  const systemPrompt = preferences?.systemPrompt ?? '';
  if (request.mode === 'template') {
    const template = templates.find((t) => t.id === request.templateId);
    if (!template) return null;
    const { call, self, relation } = resolveAddress(template, persona.gender, persona.region);
    return {
      call,
      self,
      relationLabel: relation.label,
      relationTone: relation.tone,
      personality: findById(allPersonalities(), template.personalityId),
      occasion: findById(OCCASIONS, 'auto'),
      styleLabel: findById(allStyles(), template.styleId).label,
      styleInstruction: findById(allStyles(), template.styleId).instruction,
      lengthInstruction: lengthInstruction(preferences?.lengthId ?? 'medium', preferences?.lengthChars ?? 200),
      emojiInstruction: findById(EMOJI_LEVELS, 'few').instruction,
      regionInstruction: findById(REGIONS, template.regionId ?? persona.region).instruction,
      useComments: request.post.comments.length > 0,
      customPrompt,
      systemPrompt,
    };
  }

  const custom = normalizeCustomChoice(request.custom, persona);
  const { call, self, relation } = resolveAddress(
    { id: 'custom', name: 'custom', relationId: custom.relationId, gender: custom.gender, personalityId: custom.personalityId, styleId: custom.styleId, regionId: custom.regionId },
    persona.gender,
  );
  return {
    call,
    self,
    relationLabel: relation.label,
    relationTone: relation.tone,
    personality: findById(allPersonalities(), custom.personalityId),
    occasion: findById(OCCASIONS, custom.occasionId),
    styleLabel: findById(allStyles(), custom.styleId).label,
    styleInstruction: findById(allStyles(), custom.styleId).instruction,
    lengthInstruction: lengthInstruction(custom.lengthId, custom.lengthChars),
    emojiInstruction: findById(EMOJI_LEVELS, custom.emojiId).instruction,
    regionInstruction: findById(REGIONS, custom.regionId).instruction,
    useComments: request.post.comments.length > 0,
    customPrompt,
    systemPrompt,
  };
}
