import { WORKER_CONFIG } from './config.js';
import { AiError, callAi } from './ai-client.js';
import { buildPrompt } from './prompt.js';
import { ParseError, parseModelOutput } from './parse.js';
import { normalizeGenerateRequest, resolveChoice } from './request.js';
import { ERROR_CODE } from '../shared/messages.js';
import { demoComments } from './demo.js';
import { connectionFor, getProvider, isDemo, originPattern } from '../shared/providers.js';
import { getAiSettings, getApiKey, getPersona, getTemplates, hasConsent } from '../shared/storage.js';

/**
 * Checks whether the extension is ready to generate.
 * @returns {Promise<{ ready: boolean, reason: string | null }>}
 */
export async function getReadiness() {
  const settings = await getAiSettings();
  const provider = getProvider(settings.providerId);
  // Demo mode sends nothing anywhere, so it needs no consent, key or permission.
  if (isDemo(provider)) return { ready: true, reason: null };
  if (!(await hasConsent())) return { ready: false, reason: ERROR_CODE.NO_CONSENT };
  const { baseUrl, model } = connectionFor(provider, settings);
  if (!baseUrl || !model) return { ready: false, reason: ERROR_CODE.NO_API_KEY };
  if (!provider.customBaseUrl && !(await getApiKey(provider.id))) {
    return { ready: false, reason: ERROR_CODE.NO_API_KEY };
  }
  const pattern = originPattern(baseUrl);
  if (!pattern || !(await chrome.permissions.contains({ origins: [pattern] }))) {
    return { ready: false, reason: ERROR_CODE.NO_PERMISSION };
  }
  return { ready: true, reason: null };
}

/**
 * Generates comment options for an untrusted request from the content script.
 * @param {unknown} rawRequest
 * @returns {Promise<{ occasionId: string | null, options: string[] }>}
 */
export async function generateComments(rawRequest) {
  const { limits } = WORKER_CONFIG;
  const request = normalizeGenerateRequest(rawRequest, limits);
  if (!request) throw new AiError(ERROR_CODE.BAD_REQUEST, 'invalid request');

  const readiness = await getReadiness();
  if (!readiness.ready) throw new AiError(readiness.reason ?? ERROR_CODE.NO_API_KEY);

  const [settings, persona, templates] = await Promise.all([getAiSettings(), getPersona(), getTemplates()]);
  const choice = resolveChoice(request, { persona, templates });
  if (!choice) throw new AiError(ERROR_CODE.BAD_REQUEST, 'template not found');

  const provider = getProvider(settings.providerId);
  if (isDemo(provider)) {
    return demoComments({
      choice,
      post: request.post,
      refinementId: request.refinementId,
      previousOptions: request.previousOptions,
      optionsCount: WORKER_CONFIG.optionsCount,
    });
  }
  const connection = { ...connectionFor(provider, settings), apiKey: await getApiKey(provider.id) };

  const prompt = buildPrompt({
    choice,
    post: request.post,
    refinementId: request.refinementId,
    previousOptions: request.previousOptions,
    optionsCount: WORKER_CONFIG.optionsCount,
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
}
