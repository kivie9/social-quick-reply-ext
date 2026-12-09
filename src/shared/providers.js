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
 * `accountUrl` is for providers whose address contains the user's account id:
 * a template with {id}, filled in when the connection is saved.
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
 *   accountUrl?: string,
 *   noModelList?: boolean,
 *   guide?: string[],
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
    defaultModel: 'gemini-3.5-flash-lite',
    keyUrl: 'https://aistudio.google.com/apikey',
    note: 'Có gói miễn phí. Người dùng phải từ 18 tuổi. Ở gói miễn phí, Google có thể dùng nội dung để cải thiện sản phẩm.',
    guide: [
      "Mở https://aistudio.google.com/apikey và đăng nhập bằng tài khoản Google (tài khoản từ 18 tuổi trở lên).",
      "Bấm \"Create API key\".",
      "Chọn một dự án Google Cloud có sẵn, hoặc để Google Studio tạo dự án mới.",
      "Sao chép khóa vừa tạo, thường bắt đầu bằng \"AIza\".",
      "Dán khóa vào ô API key ở đây rồi bấm Lưu.",
      "Gói miễn phí có giới hạn lượt gọi mỗi phút và mỗi ngày; hết lượt thì Gõ Giùm chuyển sang AI dự phòng nếu có.",
    ],
  },
  {
    id: 'openai',
    label: 'OpenAI',
    kind: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-5-nano',
    keyUrl: 'https://platform.openai.com/api-keys',
    guide: [
      "Mở https://platform.openai.com/api-keys và đăng nhập (hoặc đăng ký tài khoản OpenAI Platform).",
      "Vào Billing (https://platform.openai.com/settings/organization/billing/overview) và nạp trước một khoản tiền; API tính phí theo lượng dùng, không dùng chung với gói ChatGPT.",
      "Quay lại trang API keys, bấm \"Create new secret key\".",
      "Đặt tên cho khóa (ví dụ Gõ Giùm) và giữ quyền mặc định \"All\".",
      "Sao chép khóa ngay, thường bắt đầu bằng \"sk-\". Khóa chỉ hiện đầy đủ một lần.",
      "Dán khóa vào ô API key ở đây rồi bấm Lưu.",
    ],
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-haiku-5-5',
    keyUrl: 'https://platform.claude.com/settings/keys',
    guide: [
      "Mở https://platform.claude.com và đăng nhập bằng tài khoản Anthropic Console.",
      "Vào mục Billing và nạp credits; API tính phí theo lượng dùng, không dùng chung với gói Claude.ai.",
      "Mở https://platform.claude.com/settings/keys rồi bấm \"Create Key\".",
      "Đặt tên cho khóa và chọn workspace (mặc định là Default).",
      "Sao chép khóa ngay, thường bắt đầu bằng \"sk-ant-\". Khóa chỉ hiện đầy đủ một lần.",
      "Dán khóa vào ô API key ở đây rồi bấm Lưu.",
    ],
  },
  {
    id: 'groq',
    label: 'Groq',
    kind: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'openai/gpt-oss-120b',
    keyUrl: 'https://console.groq.com/keys',
    note: 'Có gói miễn phí giới hạn lượt mỗi ngày.',
    guide: [
      "Mở https://console.groq.com/keys và đăng nhập bằng email, Google hoặc GitHub.",
      "Bấm \"Create API Key\".",
      "Đặt tên cho khóa (ví dụ Gõ Giùm) rồi bấm Submit.",
      "Sao chép khóa ngay, thường bắt đầu bằng \"gsk_\". Khóa chỉ hiện đầy đủ một lần.",
      "Dán khóa vào ô API key ở đây rồi bấm Lưu.",
      "Gói miễn phí không cần thẻ thanh toán, có giới hạn lượt gọi mỗi phút và mỗi ngày.",
    ],
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    kind: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openrouter/auto',
    keyUrl: 'https://openrouter.ai/keys',
    guide: [
      "Mở https://openrouter.ai/keys và đăng nhập bằng Google, GitHub hoặc email.",
      "Bấm \"Create Key\".",
      "Đặt tên cho khóa; có thể đặt hạn mức credit tối đa cho khóa này.",
      "Sao chép khóa ngay, thường bắt đầu bằng \"sk-or-\". Khóa chỉ hiện đầy đủ một lần.",
      "Dán khóa vào ô API key ở đây rồi bấm Lưu.",
      "Mô hình có đuôi \":free\" dùng không mất credit nhưng bị giới hạn lượt; mô hình khác trừ credit đã nạp ở https://openrouter.ai/credits .",
    ],
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    kind: 'openai',
    baseUrl: 'https://api.deepseek.com',
    defaultModel: 'deepseek-chat',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    guide: [
      "Mở https://platform.deepseek.com/api_keys và đăng ký hoặc đăng nhập.",
      "Vào mục Top up (https://platform.deepseek.com/top_up) và nạp tiền; API tính phí theo lượng dùng.",
      "Quay lại trang API keys, bấm \"Create new API key\".",
      "Đặt tên cho khóa rồi bấm Create.",
      "Sao chép khóa ngay, thường bắt đầu bằng \"sk-\". Khóa chỉ hiện đầy đủ một lần.",
      "Dán khóa vào ô API key ở đây rồi bấm Lưu.",
    ],
  },
  {
    id: 'cloudflare',
    label: 'Cloudflare Workers AI',
    kind: 'openai',
    baseUrl: '',
    accountUrl: 'https://api.cloudflare.com/client/v4/accounts/{id}/ai/v1',
    defaultModel: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    keyUrl: 'https://dash.cloudflare.com/?to=/:account/ai/workers-ai',
    noModelList: true,
    note: 'Có gói miễn phí 10.000 Neurons mỗi ngày. Cần Account ID và một API token có quyền Workers AI.',
    guide: [
      "Mở https://dash.cloudflare.com và đăng nhập (hoặc đăng ký tài khoản Cloudflare miễn phí).",
      "Lấy Account ID: trong thanh bên chọn \"Workers & Pages\" (hoặc \"Compute\"), mục Overview, cột bên phải có \"Account ID\"; bấm biểu tượng sao chép. Account ID gồm 32 ký tự chữ và số, cũng nằm trong địa chỉ trang sau khi đăng nhập: dash.cloudflare.com/<Account ID>/...",
      "Mở https://dash.cloudflare.com/?to=/:account/ai/workers-ai và chọn \"Use REST API\".",
      "Bấm \"Create a Workers AI API token\". Cloudflare mở trang tạo token với mẫu \"Workers AI\" đã chọn sẵn.",
      "Bấm \"Continue to summary\", rồi \"Create Token\".",
      "Sao chép giá trị token ngay. Token chỉ hiện đầy đủ một lần.",
      "Ở đây dán Account ID vào ô Account ID, dán token vào ô API key, giữ mô hình mặc định hoặc chọn mô hình khác ở https://developers.cloudflare.com/workers-ai/models/ rồi bấm Lưu.",
      "Gói miễn phí có hạn mức 10.000 Neurons mỗi ngày, tính chung cho các mô hình. Giao diện Cloudflare đôi khi đổi vị trí menu nhưng các bước giữ nguyên.",
    ],
  },
  {
    id: 'custom',
    label: 'Tùy chỉnh (tương thích OpenAI)',
    kind: 'openai',
    baseUrl: '',
    defaultModel: '',
    keyUrl: '',
    note: 'Ollama chạy trên máy dùng địa chỉ http://localhost:11434/v1',
    customBaseUrl: true,
    guide: [
      "Dùng cho máy chủ tương thích OpenAI (đường dẫn kết thúc bằng /v1): Ollama, LM Studio, vLLM, hoặc dịch vụ riêng.",
      "Ollama: cài từ https://ollama.com , chạy lệnh \"ollama pull\" kèm tên mô hình để tải mô hình, và đặt biến môi trường OLLAMA_ORIGINS=chrome-extension://* để Ollama nhận yêu cầu từ tiện ích; sau đó khởi động lại Ollama.",
      "Địa chỉ API của Ollama chạy trên máy: http://localhost:11434/v1",
      "LM Studio: mở tab Developer, bật Start Server; địa chỉ mặc định là http://localhost:1234/v1",
      "API key để trống nếu máy chủ không đòi; dịch vụ có khóa thì dán khóa vào ô API key.",
      "Nhập tên mô hình đúng như máy chủ báo (ví dụ khi chạy \"ollama list\"), rồi bấm Lưu.",
    ],
  },
]);

/** Demo mode works with zero setup, so it is the default until the user picks an AI. */
export const DEFAULT_PROVIDER_ID = 'demo';

/** Providers whose address is typed or built by the user, not fixed here. @param {Provider} provider */
export const hasOwnUrl = (provider) => Boolean(provider.customBaseUrl || provider.accountUrl);

/**
 * The address for an account id, or '' when the id is not 32 hex characters.
 * @param {Provider} provider
 * @param {string} id
 */
export function accountBaseUrl(provider, id) {
  const clean = id.trim();
  return provider.accountUrl && /^[0-9a-f]{32}$/i.test(clean) ? provider.accountUrl.replace('{id}', clean.toLowerCase()) : '';
}

/**
 * The account id inside a saved address.
 * @param {Provider} provider
 * @param {string} baseUrl
 */
export function accountIdOf(provider, baseUrl) {
  if (!provider.accountUrl) return '';
  const [head, tail] = provider.accountUrl.split('{id}');
  return baseUrl.startsWith(head) && baseUrl.endsWith(tail) ? baseUrl.slice(head.length, baseUrl.length - tail.length) : '';
}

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
 * Provider, model and base URL of a saved connection.
 * @param {{ providerId: string, model: string, baseUrl: string }} connection
 * @returns {{ provider: Provider, model: string, baseUrl: string }}
 */
export function resolveConnection(connection) {
  const provider = getProvider(connection.providerId);
  return {
    provider,
    model: connection.model || provider.defaultModel,
    baseUrl: hasOwnUrl(provider) ? connection.baseUrl : provider.baseUrl,
  };
}

/**
 * Short name of a connection for lists and notices, e.g. "Groq · openai/gpt-oss-120b".
 * @param {{ providerId: string, model: string, baseUrl: string }} connection
 */
export function connectionLabel(connection) {
  const { provider, model } = resolveConnection(connection);
  return `${provider.label} · ${model}`;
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

/** Host pattern that lets the custom provider reach any HTTPS address. */
export const ANY_HTTPS_PATTERN = 'https://*/*';

/**
 * Whether the manifest lets this build reach the provider. The Chrome Web
 * Store build drops the broad custom-address patterns, which hides "custom".
 * @param {Provider} provider
 * @param {readonly string[]} optionalHostPatterns  manifest.optional_host_permissions
 */
export function isProviderAvailable(provider, optionalHostPatterns) {
  if (isDemo(provider)) return true;
  if (provider.customBaseUrl) return optionalHostPatterns.includes(ANY_HTTPS_PATTERN);
  const pattern = originPattern(provider.accountUrl ? provider.accountUrl.replace('{id}', '0') : provider.baseUrl);
  return pattern !== null && optionalHostPatterns.includes(pattern);
}
