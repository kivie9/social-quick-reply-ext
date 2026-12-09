import { deepFreeze } from './deep-freeze.js';

/**
 * AI providers. Endpoints are public API addresses, not secrets. API keys are
 * never stored here: the user enters them on the options page.
 *
 * `kind` selects the request format:
 *   - demo:      no network; canned sentences built locally (UI testing)
 *   - gemini:    Google Generative Language API
 *   - anthropic: Anthropic Messages API
 *   - openai:    OpenAI-compatible Chat Completions
 *
 * `defaultModel` is only a starting suggestion. Models get retired, so the
 * options page lets the user load the provider's live model list.
 *
 * @typedef {{
 *   id: string,
 *   label: string,
 *   kind: 'demo' | 'gemini' | 'anthropic' | 'openai',
 *   baseUrl: string,
 *   defaultModel: string,
 *   keyUrl: string,
 *   note?: string,
 *   customBaseUrl?: boolean,
 * }} Provider
 */

/** @type {readonly Provider[]} */
export const PROVIDERS = deepFreeze([
  {
    id: 'demo',
    label: 'Chế độ thử (không gọi AI)',
    kind: 'demo',
    baseUrl: '',
    defaultModel: 'demo',
    keyUrl: '',
    note: 'Câu mẫu tạo sẵn ngay trên máy, theo đúng xưng hô và dịp, để thử giao diện. Không cần API key, không gửi dữ liệu đi đâu.',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    kind: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash-lite',
    keyUrl: 'https://aistudio.google.com/apikey',
    note: 'Có gói miễn phí. Người dùng phải từ 18 tuổi. Ở gói miễn phí, Google có thể dùng nội dung để cải thiện sản phẩm.',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    kind: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-5-nano',
    keyUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-haiku-5-5',
    keyUrl: 'https://platform.claude.com/settings/keys',
  },
  {
    id: 'groq',
    label: 'Groq',
    kind: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'openai/gpt-oss-120b',
    keyUrl: 'https://console.groq.com/keys',
    note: 'Có gói miễn phí giới hạn lượt mỗi ngày.',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    kind: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openrouter/auto',
    keyUrl: 'https://openrouter.ai/keys',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    kind: 'openai',
    baseUrl: 'https://api.deepseek.com',
    defaultModel: 'deepseek-chat',
    keyUrl: 'https://platform.deepseek.com/api_keys',
  },
  {
    id: 'custom',
    label: 'Tùy chỉnh (tương thích OpenAI)',
    kind: 'openai',
    baseUrl: '',
    defaultModel: '',
    keyUrl: '',
    note: 'Ví dụ Ollama chạy trên máy: http://localhost:11434/v1',
    customBaseUrl: true,
  },
]);

/** Demo mode works with zero setup, so it is the default until the user picks an AI. */
export const DEFAULT_PROVIDER_ID = 'demo';

/** @param {Provider} provider */
export function isDemo(provider) {
  return provider.kind === 'demo';
}

/**
 * @param {string | undefined} id
 * @returns {Provider}
 */
export function getProvider(id) {
  return PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0];
}

/**
 * Validates a user-supplied base URL. Only https, or http on the local machine.
 * @param {string} value
 * @returns {URL | null}
 */
export function parseBaseUrl(value) {
  let url;
  try {
    url = new URL(String(value).trim());
  } catch {
    return null;
  }
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol === 'https:' || (url.protocol === 'http:' && isLocal)) {
    if (url.username || url.password) return null;
    return url;
  }
  return null;
}

/**
 * Model and base URL to use for a provider, given saved settings.
 * @param {Provider} provider
 * @param {{ models: Record<string, string>, customBaseUrl: string }} settings
 * @returns {{ model: string, baseUrl: string }}
 */
export function connectionFor(provider, settings) {
  return {
    model: settings.models[provider.id] || provider.defaultModel,
    baseUrl: provider.customBaseUrl ? settings.customBaseUrl : provider.baseUrl,
  };
}

/**
 * Host permission pattern needed to call a base URL.
 * @param {string} baseUrl
 * @returns {string | null}
 */
export function originPattern(baseUrl) {
  const url = parseBaseUrl(baseUrl);
  return url ? `${url.protocol}//${url.hostname}/*` : null;
}
