import { WORKER_CONFIG } from './config.js';
import { AiError, callAi } from './ai-client.js';
import { buildPrompt } from './prompt.js';
import { ParseError, filterByAddress, parseModelOutput } from './parse.js';
import { normalizeGenerateRequest, resolveChoice } from './request.js';
import { ERROR_CODE } from '../shared/messages.js';
import { demoComments } from './demo.js';
import { connectionLabel, originPattern, resolveConnection } from '../shared/providers.js';
import { getAiSettings, getApiKey, getCustomCatalog, getPersona, getPreferences, getRecentComments, getTemplates, hasConsent, addStatEvent } from '../shared/storage.js';
import { refreshRemoteCatalog } from '../shared/catalog-sync.js';
import { isCatalogLoaded } from '../shared/remote-catalog.js';

/**
 * Errors after which the next connection is worth trying: the provider is
 * busy, out of quota, unreachable, or this connection's key or model is wrong.
 * A bad request would fail the same way everywhere, so it is not retried.
 */
const FALLBACK_CODES = new Set([
  ERROR_CODE.RATE_LIMITED,
  ERROR_CODE.TIMEOUT,
  ERROR_CODE.NETWORK,
  ERROR_CODE.PROVIDER_ERROR,
  ERROR_CODE.BAD_RESPONSE,
  ERROR_CODE.INVALID_KEY,
  ERROR_CODE.MODEL_NOT_FOUND,
]);

/** @param {unknown} error */
export function shouldFallBack(error) {
  return error instanceof AiError && FALLBACK_CODES.has(error.code);
}

/**
 * Runs `attempt` on each item in order until one succeeds. Moves on only for
 * errors `canFallBack` accepts; if every item fails, throws the first error,
 * which comes from the user's primary choice.
 * @template T, R
 * @param {readonly T[]} items
 * @param {(item: T) => Promise<R>} attempt
 * @param {(error: unknown) => boolean} canFallBack
 * @returns {Promise<{ result: R, index: number }>}
 */
export async function tryInOrder(items, attempt, canFallBack) {
  let firstError;
  for (const [index, item] of items.entries()) {
    try {
      return { result: await attempt(item), index };
    } catch (error) {
      if (!canFallBack(error)) throw error;
      firstError ??= error;
    }
  }
  throw firstError ?? new AiError(ERROR_CODE.NO_API_KEY);
}

/**
 * What stops a connection from being used, or null when it is ready.
 * @param {import('../shared/settings-model.js').AiConnection} connection
 */
async function connectionProblem(connection) {
  const { provider, baseUrl, model } = resolveConnection(connection);
  if (!baseUrl || !model) return ERROR_CODE.NO_API_KEY;
  if (!provider.customBaseUrl && !(await getApiKey(connection.id))) return ERROR_CODE.NO_API_KEY;
  const pattern = originPattern(baseUrl);
  if (!pattern || !(await chrome.permissions.contains({ origins: [pattern] }))) return ERROR_CODE.NO_PERMISSION;
  return null;
}

/**
 * Enabled connections in the user's order, split into ready ones and the
 * reason the first unready one cannot be used.
 */
async function usableConnections() {
  const { connections } = await getAiSettings();
  const enabled = connections.filter((c) => c.enabled);
  const ready = [];
  let reason = null;
  for (const connection of enabled) {
    const problem = await connectionProblem(connection);
    if (problem) reason ??= problem;
    else ready.push(connection);
  }
  return { enabled, ready, reason };
}

/**
 * Checks whether the extension is ready to generate: with no AI set up it
 * runs in demo mode; otherwise at least one enabled AI must be usable.
 * @returns {Promise<{ ready: boolean, reason: string | null }>}
 */
export async function getReadiness() {
  const { enabled, ready, reason } = await usableConnections();
  // Demo mode sends nothing anywhere, so it needs no consent, key or permission.
  if (enabled.length === 0) return { ready: true, reason: null };
  if (!(await hasConsent())) return { ready: false, reason: ERROR_CODE.NO_CONSENT };
  if (ready.length === 0) return { ready: false, reason: reason ?? ERROR_CODE.NO_API_KEY };
  return { ready: true, reason: null };
}

/**
 * Generates comment options for an untrusted request from the content script.
 * @param {unknown} rawRequest
 * @returns {Promise<{ occasionId: string | null, options: string[], addressWarning?: boolean }>}
 */
export async function generateComments(rawRequest) {
  /** @type {{ platform?: string, templateKey?: string, ai?: string, fallback?: boolean }} */
  const meta = {};
  try {
    const result = await produceComments(rawRequest, meta);
    await addStatEvent({ type: 'generate', platform: meta.platform ?? '', templateKey: meta.templateKey ?? 'custom', ai: meta.ai ?? 'demo', ok: true, fallback: Boolean(meta.fallback) });
    return result;
  } catch (error) {
    // Only requests that were well-formed enough to reach an AI are counted.
    if (meta.platform) await addStatEvent({ type: 'generate', platform: meta.platform, templateKey: meta.templateKey ?? 'custom', ai: meta.ai ?? 'demo', ok: false, fallback: false });
    throw error;
  }
}

/**
 * @param {unknown} rawRequest
 * @param {{ platform?: string, templateKey?: string, ai?: string, fallback?: boolean }} meta  filled in as the request is understood
 */
async function produceComments(rawRequest, meta) {
  const { limits } = WORKER_CONFIG;
  // The request may name a recipient type the user added; load those first.
  await refreshRemoteCatalog();
  await getCustomCatalog();
  if (!isCatalogLoaded()) throw new AiError(ERROR_CODE.CATALOG_UNAVAILABLE);
  const request = normalizeGenerateRequest(rawRequest, limits);
  if (!request) throw new AiError(ERROR_CODE.BAD_REQUEST, 'invalid request');

  const readiness = await getReadiness();
  if (!readiness.ready) throw new AiError(readiness.reason ?? ERROR_CODE.NO_API_KEY);

  const [{ enabled, ready }, persona, templates, preferences] = await Promise.all([usableConnections(), getPersona(), getTemplates(), getPreferences()]);
  const choice = resolveChoice(request, { persona, templates, preferences });
  if (!choice) throw new AiError(ERROR_CODE.BAD_REQUEST, 'template not found');
  meta.platform = request.post.platform;
  meta.templateKey = request.mode === 'template' ? request.templateId : 'custom';
  meta.ai = enabled.length > 0 ? connectionLabel(enabled[0]) : 'demo';

  if (enabled.length === 0) {
    return demoComments({
      choice,
      post: request.post,
      refinementId: request.refinementId,
      previousOptions: request.previousOptions,
      optionsCount: WORKER_CONFIG.optionsCount,
    });
  }
  const recentComments = (await getRecentComments()).slice(0, WORKER_CONFIG.recentCommentsInPrompt);

  /**
   * One full answer from one connection, including the stricter retry when
   * the address pair was not kept.
   * @param {import('../shared/settings-model.js').AiConnection} saved
   */
  const generateWith = async (saved) => {
    const { provider, baseUrl, model } = resolveConnection(saved);
    const connection = { baseUrl, model, apiKey: await getApiKey(saved.id) };
    /** @param {boolean} strictAddress */
    const ask = async (strictAddress) => {
      const prompt = buildPrompt({
        choice,
        post: request.post,
        refinementId: request.refinementId,
        previousOptions: request.previousOptions,
        optionsCount: WORKER_CONFIG.optionsCount,
        recentComments,
        strictAddress,
      });
      const text = await callAi(provider, connection, prompt, {
        timeoutMs: WORKER_CONFIG.requestTimeoutMs,
        maxOutputTokens: WORKER_CONFIG.maxOutputTokens,
        maxErrorDetailChars: limits.maxErrorDetailChars,
      });
      try {
        return parseModelOutput(text, { maxOptions: WORKER_CONFIG.optionsCount, maxOptionChars: limits.maxOptionChars });
      } catch (error) {
        if (error instanceof ParseError) throw new AiError(ERROR_CODE.BAD_RESPONSE, error.message);
        throw error;
      }
    };
    return pickWellAddressed(await ask(false), () => ask(true), choice, WORKER_CONFIG.optionsCount);
  };

  // Primary first; on quota, outage, timeout or a bad key/model, the next one.
  const { result, index } = await tryInOrder(ready, generateWith, shouldFallBack);
  const used = ready[index];
  meta.ai = connectionLabel(used);
  meta.fallback = used !== enabled[0];
  // Name the AI that answered when it was not the primary, so the panel can say so.
  return used === enabled[0] ? result : { ...result, via: connectionLabel(used) };
}

/**
 * Keeps options that use the agreed address pair. When fewer than two pass,
 * asks the model once more with a stricter instruction. If nothing passes even then,
 * returns the second answer flagged so the UI can warn the user.
 * @param {{ occasionId: string | null, options: string[] }} first
 * @param {() => Promise<{ occasionId: string | null, options: string[] }>} retry
 * @param {{ call: string, self: string }} address
 * @param {number} wanted
 * @returns {Promise<{ occasionId: string | null, options: string[], addressWarning?: boolean }>}
 */
export async function pickWellAddressed(first, retry, address, wanted) {
  const good = filterByAddress(first.options, address);
  // Two good options are enough to show; a retry costs another AI call.
  if (good.length >= Math.min(2, wanted)) return { occasionId: first.occasionId, options: good };

  let second;
  try {
    second = await retry();
  } catch (error) {
    if (good.length > 0) return { occasionId: first.occasionId, options: good };
    throw error;
  }
  const merged = [...new Set([...good, ...filterByAddress(second.options, address)])].slice(0, wanted);
  const occasionId = first.occasionId ?? second.occasionId;
  if (merged.length > 0) return { occasionId, options: merged };
  return { occasionId, options: second.options, addressWarning: true };
}

