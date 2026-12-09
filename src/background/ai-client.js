// Provider-agnostic AI client. Request building and response parsing are pure
// functions (tested in Node); only `callAi` and `listModels` touch the network.
// Works from both the service worker and the options page.
import { ERROR_CODE } from '../shared/messages.js';

/**
 * @typedef {import('../shared/providers.js').Provider} Provider
 * @typedef {{ apiKey: string, model: string, baseUrl: string }} Connection
 * @typedef {{ system: string, user: string }} Prompt
 */

export class AiError extends Error {
  /**
   * @param {string} code    one of ERROR_CODE
   * @param {string} [detail]
   * @param {number} [status]
   */
  constructor(code, detail = '', status = 0) {
    super(detail || code);
    this.name = 'AiError';
    this.code = code;
    this.detail = detail;
    this.status = status;
  }
}

/** @param {string} baseUrl */
function trimSlash(baseUrl) {
  return baseUrl.replace(/\/+$/, '');
}

/** @param {string} model */
function geminiModelPath(model) {
  return encodeURIComponent(model.replace(/^models\//, ''));
}

/**
 * @param {Provider} provider
 * @param {Connection} connection
 * @param {Prompt} prompt
 * @param {{ maxOutputTokens: number }} generation
 * @returns {{ url: string, init: RequestInit }}
 */
export function buildChatRequest(provider, connection, prompt, { maxOutputTokens }) {
  const base = trimSlash(connection.baseUrl);
  const headers = { 'Content-Type': 'application/json' };

  if (provider.kind === 'gemini') {
    headers['x-goog-api-key'] = connection.apiKey;
    return {
      url: `${base}/models/${geminiModelPath(connection.model)}:generateContent`,
      init: {
        method: 'POST',
        headers,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: prompt.system }] },
          contents: [{ role: 'user', parts: [{ text: prompt.user }] }],
          generationConfig: { maxOutputTokens, responseMimeType: 'application/json' },
        }),
      },
    };
  }

  if (provider.kind === 'anthropic') {
    headers['x-api-key'] = connection.apiKey;
    headers['anthropic-version'] = '2023-06-01';
    // Official opt-in for calling the API from a browser context; safe here
    // because the key belongs to the user (bring-your-own-key).
    headers['anthropic-dangerous-direct-browser-access'] = 'true';
    return {
      url: `${base}/messages`,
      init: {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: connection.model,
          max_tokens: maxOutputTokens,
          system: prompt.system,
          messages: [{ role: 'user', content: prompt.user }],
        }),
      },
    };
  }

  if (connection.apiKey) headers.Authorization = `Bearer ${connection.apiKey}`;
  return {
    url: `${base}/chat/completions`,
    init: {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: connection.model,
        messages: [
          { role: 'system', content: prompt.system },
          { role: 'user', content: prompt.user },
        ],
      }),
    },
  };
}

/**
 * @param {Provider['kind']} kind
 * @param {any} json
 * @returns {string}
 */
export function extractChatText(kind, json) {
  if (kind === 'gemini') {
    const parts = json?.candidates?.[0]?.content?.parts;
    if (Array.isArray(parts)) {
      return parts.filter((p) => !p?.thought).map((p) => (typeof p?.text === 'string' ? p.text : '')).join('');
    }
    const blocked = json?.promptFeedback?.blockReason;
    throw new AiError(ERROR_CODE.BAD_RESPONSE, blocked ? `blocked: ${blocked}` : 'empty response');
  }
  if (kind === 'anthropic') {
    const content = json?.content;
    if (Array.isArray(content)) return content.filter((c) => c?.type === 'text').map((c) => c.text).join('');
    throw new AiError(ERROR_CODE.BAD_RESPONSE, 'empty response');
  }
  const message = json?.choices?.[0]?.message?.content;
  if (typeof message === 'string') return message;
  throw new AiError(ERROR_CODE.BAD_RESPONSE, 'empty response');
}

/**
 * @param {Provider} provider
 * @param {Connection} connection
 * @returns {{ url: string, init: RequestInit }}
 */
export function buildModelListRequest(provider, connection) {
  const base = trimSlash(connection.baseUrl);
  if (provider.kind === 'gemini') {
    return { url: `${base}/models?pageSize=1000`, init: { headers: { 'x-goog-api-key': connection.apiKey } } };
  }
  if (provider.kind === 'anthropic') {
    return {
      url: `${base}/models?limit=100`,
      init: {
        headers: {
          'x-api-key': connection.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
      },
    };
  }
  return {
    url: `${base}/models`,
    init: { headers: connection.apiKey ? { Authorization: `Bearer ${connection.apiKey}` } : {} },
  };
}

/**
 * @param {Provider['kind']} kind
 * @param {any} json
 * @returns {string[]} sorted model ids usable for text generation
 */
export function parseModelList(kind, json) {
  if (kind === 'gemini') {
    const models = Array.isArray(json?.models) ? json.models : [];
    return models
      .filter((m) => !Array.isArray(m?.supportedGenerationMethods) || m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => String(m?.name ?? '').replace(/^models\//, ''))
      .filter(Boolean)
      .sort();
  }
  const data = Array.isArray(json?.data) ? json.data : [];
  return data.map((m) => String(m?.id ?? '')).filter(Boolean).sort();
}

/**
 * Maps an HTTP failure to an error code.
 * @param {number} status
 * @param {string} message  provider error text
 */
export function classifyHttpError(status, message) {
  const lower = message.toLowerCase();
  if (status === 401 || status === 403) return ERROR_CODE.INVALID_KEY;
  if (status === 400 && (lower.includes('api key') || lower.includes('api_key'))) return ERROR_CODE.INVALID_KEY;
  if (status === 404) return ERROR_CODE.MODEL_NOT_FOUND;
  if (status === 429) return ERROR_CODE.RATE_LIMITED;
  if (status === 400) return ERROR_CODE.BAD_REQUEST;
  return ERROR_CODE.PROVIDER_ERROR;
}

/**
 * Pulls a readable message out of a provider error body and removes the key
 * in case a provider echoes it back.
 * @param {string} body
 * @param {string} apiKey
 * @param {number} maxChars
 */
export function errorDetail(body, apiKey, maxChars) {
  let message = body;
  try {
    const json = JSON.parse(body);
    message = json?.error?.message ?? json?.message ?? json?.error ?? body;
  } catch {
    // Body is not JSON; keep raw text.
  }
  let text = typeof message === 'string' ? message : JSON.stringify(message);
  if (apiKey) text = text.split(apiKey).join('***');
  return text.slice(0, maxChars);
}

/**
 * @param {string} url
 * @param {RequestInit} init
 * @param {{ timeoutMs: number, apiKey: string, maxErrorDetailChars: number }} options
 * @returns {Promise<any>}
 */
async function fetchJson(url, init, { timeoutMs, apiKey, maxErrorDetailChars }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(url, { ...init, signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  } catch (error) {
    if (controller.signal.aborted) throw new AiError(ERROR_CODE.TIMEOUT);
    throw new AiError(ERROR_CODE.NETWORK, error instanceof Error ? error.message : String(error));
  } finally {
    clearTimeout(timer);
  }

  const body = await response.text();
  if (!response.ok) {
    const detail = errorDetail(body, apiKey, maxErrorDetailChars);
    throw new AiError(classifyHttpError(response.status, detail), detail, response.status);
  }
  try {
    return JSON.parse(body);
  } catch {
    throw new AiError(ERROR_CODE.BAD_RESPONSE, 'response is not JSON');
  }
}

/**
 * @param {Provider} provider
 * @param {Connection} connection
 * @param {Prompt} prompt
 * @param {{ timeoutMs: number, maxOutputTokens: number, maxErrorDetailChars: number }} options
 * @returns {Promise<string>}
 */
export async function callAi(provider, connection, prompt, options) {
  const { url, init } = buildChatRequest(provider, connection, prompt, options);
  const json = await fetchJson(url, init, { ...options, apiKey: connection.apiKey });
  return extractChatText(provider.kind, json);
}

/**
 * @param {Provider} provider
 * @param {Connection} connection
 * @param {{ timeoutMs: number, maxErrorDetailChars: number }} options
 * @returns {Promise<string[]>}
 */
export async function listModels(provider, connection, options) {
  const { url, init } = buildModelListRequest(provider, connection);
  const json = await fetchJson(url, init, { ...options, apiKey: connection.apiKey });
  return parseModelList(provider.kind, json);
}
