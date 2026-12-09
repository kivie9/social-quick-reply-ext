import {
  AGE_RANGES,
  DEFAULT_TEMPLATES,
  GENDERS,
  activePersonalities,
  activeStyles,
  allPersonalities,
  allStyles,
  isTemplateActive,
  callWords,
  selfWords,
  LENGTHS,
  LENGTH_CHARS,
  REGIONS,
  RELATIONS,
  findById,
  findRelationChoice,
  relationChoiceId,
  relationChoices,
  resolveAddress,
} from '../shared/catalog.js';
import {
  PROVIDERS,
  accountBaseUrl,
  accountIdOf,
  connectionLabel,
  getProvider,
  hasOwnUrl,
  isDemo,
  isProviderAvailable,
  originPattern,
  resolveConnection,
} from '../shared/providers.js';
import { createElement } from '../shared/dom.js';
import { initColorMode } from './color-mode.js';
import { attachCombo, attachSelectSearch } from './combobox.js';
import { createCatalogPage } from './catalog-page.js';
import { confirmDialog, initConfirmDialog } from './confirm-dialog.js';
import { authorKeyFromInput } from '../content/author-key.js';
import { THEMES } from '../shared/themes.js';
import { ERROR_TEXT } from '../shared/error-text.js';
import { LIMITS, createId, normalizeTemplate } from '../shared/settings-model.js';
import { AiError, callAi, listModels } from '../background/ai-client.js';
import { WORKER_CONFIG } from '../background/config.js';
import { buildPrompt } from '../background/prompt.js';
import { DEFAULT_SYSTEM_TEMPLATE, MAX_SYSTEM_TEMPLATE, PROMPT_VARIABLES, unknownVariables } from '../shared/prompt-template.js';
import { refreshRemoteCatalog } from '../shared/catalog-sync.js';
import { summarize } from '../shared/stats.js';
import { normalizeGenerateRequest, resolveChoice } from '../background/request.js';
import {
  STORAGE_KEYS,
  clearAll,
  clearBindings,
  clearHistory,
  getAiSettings,
  getApiKey,
  getBindings,
  getFeedback,
  getPersona,
  getPreferences,
  getRecentComments,
  getCustomCatalog,
  getStats,
  clearStats,
  getTemplates,
  hasConsent,
  setAiSettings,
  setApiKey,
  setBinding,
  setConsent,
  setPersona,
  setPreferences,
  setTemplates,
} from '../shared/storage.js';

/** Where users send feedback (public issue tracker of the project). */
const FEEDBACK_URL = 'https://github.com/kivie9/social-quick-reply-ext/issues';

const TEXT = Object.freeze({
  saved: 'Đã lưu.',
  themeSaved: (label) => `Đã chọn giao diện ${label}.`,
  invalidBaseUrl: 'Địa chỉ API không hợp lệ. Chỉ chấp nhận https, hoặc http trên máy (localhost).',
  missingModel: 'Chưa có tên mô hình.',
  missingKey: 'Chưa có API key.',
  invalidAccountId: 'Account ID gồm đúng 32 ký tự chữ và số.',
  permissionDenied: 'Bạn chưa cấp quyền gọi địa chỉ này, nên Gõ Giùm không gửi được yêu cầu.',
  saveFirst: 'Chưa cấp quyền gọi nhà cung cấp này; quyền được cấp khi lưu.',
  testing: 'Đang kiểm tra…',
  testOk: 'Kết nối được. Mô hình trả lời bình thường.',
  loadingModels: 'Đang tải danh sách mô hình…',
  modelsLoaded: (n) => `Tìm thấy ${n} mô hình, hiện trong danh sách ở ô Mô hình.`,
  addressHint: (call, self) => `Câu sẽ gọi "${call}", xưng "${self}". Hai ô trên để trống thì cách gọi theo quan hệ và giới tính; có điền thì dùng từ đã điền.`,
  regionDefault: 'Theo cài đặt của bạn',
  followGeneral: (state) => `Theo cài đặt chung (${state})`,
  noRelations: 'Chưa có kiểu nào.',
  relationNeedsNames: 'Thiếu tên hiển thị hoặc cách gọi.',
  confirmDeleteRelation: (label) => `Xóa kiểu người nhận "${label}"? Kiểu nói chuyện đang dùng nó sẽ quay về "Người lạ".`,
  addAi: 'Thêm AI',
  editAi: 'Sửa AI',
  addFirstAi: '＋ Thêm AI',
  addAnotherAi: '＋ Thêm AI dự phòng',
  noAi: 'Chưa có AI nào. Gõ Giùm đang chạy Chế độ thử: câu mẫu tạo ngay trên máy, không gọi AI, không cần key.',
  allAiOff: 'Đang tắt hết AI, nên Gõ Giùm chạy Chế độ thử.',
  aiPrimary: 'Chính',
  aiFallback: (n) => `Dự phòng ${n}`,
  aiOff: 'Đang tắt',
  aiNoKey: 'Thiếu key',
  aiToggle: (label) => `Bật hoặc tắt ${label}`,
  moveUp: (label) => `Đưa ${label} lên trên`,
  moveDown: (label) => `Đưa ${label} xuống dưới`,
  confirmDeleteAi: (label) => `Xóa ${label} cùng API key của nó?`,
  show: 'Hiện',
  hide: 'Ẩn',
  getKey: (label) => `Lấy API key ${label}`,
  under18: 'Gemini API và nhiều nhà cung cấp khác yêu cầu người dùng từ 18 tuổi.',
  addTemplate: 'Thêm kiểu nói chuyện',
  editTemplate: 'Sửa kiểu nói chuyện',
  saveTemplate: 'Lưu kiểu nói chuyện',
  templateNameRequired: 'Chưa có tên kiểu nói chuyện.',
  templateSaved: 'Đã lưu kiểu nói chuyện.',
  noTemplates: 'Chưa có kiểu nói chuyện nào.',
  edit: 'Sửa',
  remove: 'Xóa',
  confirmDeleteTemplate: (name) => `Xóa kiểu nói chuyện "${name}"?`,
  confirmResetTemplates: 'Thay toàn bộ kiểu nói chuyện hiện tại bằng kiểu nói chuyện mặc định?',
  noBindings: 'Chưa gắn ai.',
  needTemplateFirst: 'Chưa có kiểu nói chuyện nào để gắn.',
  badProfile: 'Không nhận ra trang cá nhân này. Chấp nhận link trang cá nhân, username hoặc ID của mạng đã chọn.',
  personSaved: 'Đã gắn người với kiểu nói chuyện.',
  templateFor: (name) => `Kiểu nói chuyện dùng cho ${name}`,
  missingTemplate: 'kiểu nói chuyện đã xóa',
  confirmClearBindings: 'Xóa toàn bộ danh sách người quen?',
  confirmClearAll: 'Xóa toàn bộ dữ liệu của Gõ Giùm, gồm cả API key? Không hoàn tác được.',
  cleared: 'Đã xóa toàn bộ dữ liệu.',
  historySummary: (picked, up, down) =>
    `Đã lưu ${picked} câu bạn chọn gần đây, ${up} câu 👍 và ${down} câu 👎. Tất cả chỉ nằm trên máy này.`,
  noFeedback: 'Chưa có đánh giá nào. Nút 👍 và 👎 hiện khi rê chuột vào một câu trong khung ✨.',
  confirmClearHistory: 'Xóa các câu đã dùng và mọi đánh giá 👍/👎? Cài đặt và kiểu nói chuyện được giữ nguyên.',
  historyCleared: 'Đã xóa câu đã dùng và đánh giá.',
  confirmClearStats: 'Xóa toàn bộ thống kê sử dụng? Cài đặt và kiểu nói chuyện được giữ nguyên.',
  feedbackFileName: 'go-gium-danh-gia.json',
});

/** @param {string} id */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
/** @param {string} tag @param {Parameters<typeof createElement>[2]} [options] @param {Node[]} [children] */
const el = (tag, options, children) => createElement(document, tag, options, children);

/**
 * @param {HTMLElement} target
 * @param {string} message
 * @param {'info' | 'success' | 'error'} [kind]
 */
function setStatus(target, message, kind = 'info') {
  target.textContent = message;
  target.className = kind === 'info' ? 'status' : `status ${kind}`;
}

/** @type {ReturnType<typeof setTimeout> | undefined} */
let toastTimer;
/**
 * Short confirmation for changes that save themselves.
 * @param {string} message
 */
function toast(message) {
  const node = $('toast');
  node.textContent = message;
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    node.hidden = true;
  }, 1800);
}

/** First letter of a name, for list avatars. */
function initial(name) {
  return (name.trim()[0] ?? '?').toLocaleUpperCase('vi');
}

// ---------- 0. pages ----------

const PAGES = ['start', 'you', 'templates', 'people', 'prompt', 'catalog', 'panel', 'stats', 'access', 'data'];

function currentPage() {
  const requested = window.location.hash.slice(1);
  return PAGES.includes(requested) ? requested : 'start';
}

function showPage() {
  const page = currentPage();
  for (const section of document.querySelectorAll('section.page')) {
    /** @type {HTMLElement} */ (section).hidden = /** @type {HTMLElement} */ (section).dataset.page !== page;
  }
  for (const link of document.querySelectorAll('.nav a')) {
    if (/** @type {HTMLElement} */ (link).dataset.page === page) {
      link.setAttribute('aria-current', 'page');
      // On a phone the menu scrolls sideways: keep the open page's entry in view.
      link.scrollIntoView({ block: 'nearest', inline: 'center' });
    } else link.removeAttribute('aria-current');
  }
  window.scrollTo({ top: 0 });
}

function initPages() {
  window.addEventListener('hashchange', showPage);
  showPage();
}

/**
 * @param {HTMLSelectElement} select
 * @param {readonly { id: string, label: string }[]} items
 * @param {string} value
 */
/** Redraws the "Cách AI viết" card after the stored preferences change elsewhere. @type {(p: import('../shared/settings-model.js').Preferences) => void} */
let refreshPrefs = () => {};

/**
 * A small on/off switch for "dùng" / "ẩn" on a list row.
 * @param {boolean} on
 * @param {string} label  accessible name, says what pressing does
 * @param {(checked: boolean) => void | Promise<void>} onChange
 */
function activeSwitch(on, label, onChange) {
  const input = /** @type {HTMLInputElement} */ (
    el('input', { attrs: { type: 'checkbox', role: 'switch', 'aria-label': label, title: label }, on: { change: (event) => void onChange(/** @type {HTMLInputElement} */ (event.target).checked) } })
  );
  input.checked = on;
  return el('label', { className: 'switch row-switch' }, [input, el('span', { className: 'switch-track', attrs: { 'aria-hidden': 'true' } })]);
}

function fillSelect(select, items, value) {
  select.replaceChildren(...items.map((item) => el('option', { text: item.label, attrs: { value: item.id } })));
  select.value = value;
}

/** @param {unknown} error */
function errorMessage(error) {
  if (error instanceof AiError) {
    const base = ERROR_TEXT[error.code] ?? ERROR_TEXT['provider-error'];
    return error.detail ? `${base} (${error.detail})` : base;
  }
  return ERROR_TEXT['provider-error'];
}

// ---------- 1. consent ----------

/** @param {boolean} consented */
function showConsent(consented) {
  $('consent-section').classList.toggle('done', consented);
  $('nav-start-dot').hidden = consented;
  $('setup-banner').hidden = consented || currentPage() === 'start';
}

async function initConsent() {
  void renderAccess();
  const checkbox = /** @type {HTMLInputElement} */ ($('consent-checkbox'));
  checkbox.checked = await hasConsent();
  // Open the details the first time, so the promise is read before agreeing.
  /** @type {HTMLDetailsElement} */ ($('consent-section').querySelector('details')).open = !checkbox.checked;
  showConsent(checkbox.checked);
  checkbox.addEventListener('change', async () => {
    await setConsent(checkbox.checked);
    showConsent(checkbox.checked);
  });
  window.addEventListener('hashchange', () => showConsent(checkbox.checked));
}

// ---------- 2. AI connections: primary + fallbacks ----------

const ai = {
  list: $('ai-list'),
  listStatus: $('ai-list-status'),
  add: $('ai-new'),
  form: /** @type {HTMLFormElement} */ ($('ai-form')),
  title: $('ai-form-title'),
  provider: /** @type {HTMLSelectElement} */ ($('provider')),
  note: $('provider-note'),
  baseUrlField: $('base-url-field'),
  baseUrl: /** @type {HTMLInputElement} */ ($('base-url')),
  accountField: $('account-field'),
  accountId: /** @type {HTMLInputElement} */ ($('account-id')),
  guide: /** @type {HTMLDetailsElement} */ ($('key-guide')),
  guideTitle: $('key-guide-title'),
  guideSteps: $('key-guide-steps'),
  loadModels: $('load-models'),
  apiKey: /** @type {HTMLInputElement} */ ($('api-key')),
  toggleKey: $('toggle-key'),
  keyLink: /** @type {HTMLAnchorElement} */ ($('key-link')),
  model: /** @type {HTMLInputElement} */ ($('model')),
  status: $('ai-status'),
};
/** Models the provider returned for "Tải danh sách"; the model box offers them. @type {readonly string[]} */
let loadedModels = [];
/** Connection being edited, or null while adding a new one. @type {string | null} */
let editingAiId = null;

/** Reads the form into a provider + connection, or returns an error message. */
function readAiForm() {
  const provider = getProvider(ai.provider.value);
  if (provider.accountUrl && !accountBaseUrl(provider, ai.accountId.value)) return { error: TEXT.invalidAccountId };
  const baseUrl = provider.accountUrl ? accountBaseUrl(provider, ai.accountId.value) : provider.customBaseUrl ? ai.baseUrl.value.trim() : provider.baseUrl;
  const pattern = originPattern(baseUrl);
  if (!pattern) return { error: TEXT.invalidBaseUrl };
  const model = ai.model.value.trim();
  if (!model) return { error: TEXT.missingModel };
  const apiKey = ai.apiKey.value.trim();
  if (!apiKey && !provider.customBaseUrl) return { error: TEXT.missingKey };
  return { provider, pattern, connection: { baseUrl, model, apiKey } };
}

/**
 * Turns plain text into nodes, making each web address a link.
 * @param {string} text
 * @returns {Node[]}
 */
function linkify(text) {
  return text.split(/(https?:\/\/[^\s]+)/).map((part) =>
    /^https?:\/\//.test(part)
      ? el('a', { text: part, attrs: { href: part, target: '_blank', rel: 'noopener noreferrer' } })
      : document.createTextNode(part),
  );
}

/** The numbered steps for getting a key from the selected provider. @param {import('../shared/providers.js').Provider} provider */
function renderGuide(provider) {
  const steps = provider.guide ?? [];
  ai.guide.hidden = steps.length === 0;
  ai.guideTitle.textContent = `Hướng dẫn lấy ${provider.id === 'custom' ? 'địa chỉ và mô hình' : 'API key'} ${provider.label}`;
  ai.guideSteps.replaceChildren(...steps.map((step) => el('li', {}, linkify(step))));
}

/** Shows the fields, note and key link for the selected provider. */
function showProviderFields() {
  const provider = getProvider(ai.provider.value);
  ai.note.textContent = provider.note ?? '';
  ai.baseUrlField.hidden = !provider.customBaseUrl;
  ai.accountField.hidden = !provider.accountUrl;
  ai.loadModels.hidden = Boolean(provider.noModelList);
  renderGuide(provider);
  ai.keyLink.hidden = !provider.keyUrl;
  if (provider.keyUrl) {
    ai.keyLink.href = provider.keyUrl;
    ai.keyLink.textContent = TEXT.getKey(provider.label);
  }
  loadedModels = [];
}

/**
 * Opens the editor, empty for a new AI or filled from a saved one.
 * @param {import('../shared/settings-model.js').AiConnection | null} saved
 */
async function openAiForm(saved) {
  editingAiId = saved?.id ?? null;
  ai.form.reset();
  ai.apiKey.type = 'password';
  ai.toggleKey.textContent = TEXT.show;
  if (saved) {
    ai.provider.value = saved.providerId;
    ai.model.value = resolveConnection(saved).model;
    ai.baseUrl.value = saved.baseUrl;
    ai.accountId.value = accountIdOf(getProvider(saved.providerId), saved.baseUrl);
    ai.apiKey.value = await getApiKey(saved.id);
  } else {
    ai.provider.value = ai.provider.options[0]?.value ?? '';
    ai.model.value = getProvider(ai.provider.value).defaultModel;
  }
  // A saved AI keeps its provider: its key belongs to that provider.
  ai.provider.disabled = Boolean(saved);
  ai.title.textContent = saved ? TEXT.editAi : TEXT.addAi;
  showProviderFields();
  setStatus(ai.status, '');
  ai.form.hidden = false;
  ai.add.hidden = true;
  ai.form.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  (saved ? ai.apiKey : ai.provider).focus();
}

function closeAiForm() {
  editingAiId = null;
  ai.form.hidden = true;
  ai.add.hidden = false;
}

/**
 * @param {import('../shared/settings-model.js').AiConnection[]} connections
 */
async function saveConnections(connections) {
  await setAiSettings({ connections });
  await renderAiList();
}

/** Lists saved AIs in try order, with what each one is for. */
async function renderAiList() {
  const { connections } = await getAiSettings();
  const keys = await Promise.all(connections.map((c) => getApiKey(c.id)));
  ai.add.textContent = connections.length === 0 ? TEXT.addFirstAi : TEXT.addAnotherAi;
  ai.add.hidden = !ai.form.hidden || connections.length >= LIMITS.maxConnections;

  if (connections.length === 0) {
    ai.list.replaceChildren(el('li', { className: 'empty', text: TEXT.noAi }));
    ai.form.closest('.step')?.classList.add('done');
    return;
  }

  let rank = 0;
  ai.list.replaceChildren(
    ...connections.map((connection, index) => {
      const { provider, model } = resolveConnection(connection);
      const hasKey = provider.customBaseUrl || Boolean(keys[index]);
      if (connection.enabled) rank += 1;
      const role = !connection.enabled ? TEXT.aiOff : rank === 1 ? TEXT.aiPrimary : TEXT.aiFallback(rank - 1);

      const toggle = /** @type {HTMLInputElement} */ (el('input', { attrs: { type: 'checkbox', role: 'switch', 'aria-label': TEXT.aiToggle(provider.label) } }));
      toggle.checked = connection.enabled;
      toggle.addEventListener('change', () => {
        const next = connections.map((c) => (c.id === connection.id ? { ...c, enabled: toggle.checked } : c));
        void saveConnections(next).then(() => toast(TEXT.saved));
      });

      /** @param {number} delta */
      const move = (delta) => {
        const next = [...connections];
        const [item] = next.splice(index, 1);
        next.splice(index + delta, 0, item);
        void saveConnections(next);
      };

      return el('li', { className: connection.enabled ? '' : 'off' }, [
        el('span', { className: 'avatar', text: connection.enabled ? String(rank) : '–', attrs: { 'aria-hidden': 'true' } }),
        el('div', { className: 'grow' }, [
          el('div', { className: 'name', text: provider.label }),
          el('div', { className: 'sub', text: model }),
        ]),
        ...(hasKey ? [] : [el('span', { className: 'tag warn', text: TEXT.aiNoKey })]),
        el('span', { className: rank === 1 && connection.enabled ? 'tag primary' : 'tag', text: role }),
        el('div', { className: 'row-actions' }, [
          el('button', {
            className: 'btn small ghost icon',
            text: '↑',
            attrs: { type: 'button', 'aria-label': TEXT.moveUp(provider.label), title: TEXT.moveUp(provider.label), ...(index === 0 ? { disabled: '' } : {}) },
            on: { click: () => move(-1) },
          }),
          el('button', {
            className: 'btn small ghost icon',
            text: '↓',
            attrs: { type: 'button', 'aria-label': TEXT.moveDown(provider.label), title: TEXT.moveDown(provider.label), ...(index === connections.length - 1 ? { disabled: '' } : {}) },
            on: { click: () => move(1) },
          }),
          el('button', { className: 'btn small ghost', text: TEXT.edit, attrs: { type: 'button' }, on: { click: () => void openAiForm(connection) } }),
          el('button', {
            className: 'btn small danger subtle',
            text: TEXT.remove,
            attrs: { type: 'button', 'aria-label': `${TEXT.remove} ${provider.label}` },
            on: {
              click: async () => {
                if (!(await confirmDialog({ message: TEXT.confirmDeleteAi(connectionLabel(connection)), confirmLabel: 'Xóa', danger: true }))) return;
                await setApiKey(connection.id, '');
                if (editingAiId === connection.id) closeAiForm();
                await saveConnections(connections.filter((c) => c.id !== connection.id));
              },
            },
          }),
        ]),
        el('label', { className: 'switch', attrs: { title: TEXT.aiToggle(provider.label) } }, [toggle, el('span', { className: 'switch-track', attrs: { 'aria-hidden': 'true' } })]),
      ]);
    }),
  );

  const ready = connections.some((c, i) => c.enabled && (resolveConnection(c).provider.customBaseUrl || keys[i]));
  const anyEnabled = connections.some((c) => c.enabled);
  ai.form.closest('.step')?.classList.toggle('done', ready || !anyEnabled);
  setStatus(ai.listStatus, anyEnabled ? '' : TEXT.allAiOff);
}

/** @param {SubmitEvent} event */
async function saveAi(event) {
  event.preventDefault();
  const parsed = readAiForm();
  if ('error' in parsed) {
    setStatus(ai.status, parsed.error, 'error');
    return;
  }
  // permissions.request must run directly in the click's user gesture, so it
  // is the first await in this handler.
  let granted = false;
  try {
    granted = await chrome.permissions.request({ origins: [parsed.pattern] });
  } catch (error) {
    setStatus(ai.status, error instanceof Error ? error.message : String(error), 'error');
    return;
  }
  if (!granted) {
    setStatus(ai.status, TEXT.permissionDenied, 'error');
    return;
  }

  const { connections } = await getAiSettings();
  const { provider, connection } = parsed;
  const saved = {
    id: editingAiId ?? createId('ai'),
    providerId: provider.id,
    model: connection.model,
    baseUrl: hasOwnUrl(provider) ? connection.baseUrl : '',
    enabled: connections.find((c) => c.id === editingAiId)?.enabled ?? true,
  };
  const next = editingAiId ? connections.map((c) => (c.id === editingAiId ? saved : c)) : [...connections, saved];
  await setApiKey(saved.id, connection.apiKey);
  closeAiForm();
  await saveConnections(next);
  toast(TEXT.saved);
}

/**
 * Runs a network action with the form's values after checking permission.
 * @template T
 * @param {string} pendingText
 * @param {(provider: import('../shared/providers.js').Provider, connection: { baseUrl: string, model: string, apiKey: string }) => Promise<T>} action
 * @returns {Promise<T | undefined>}
 */
async function withConnection(pendingText, action) {
  const parsed = readAiForm();
  if ('error' in parsed) {
    setStatus(ai.status, parsed.error, 'error');
    return undefined;
  }
  if (!(await chrome.permissions.contains({ origins: [parsed.pattern] }))) {
    setStatus(ai.status, TEXT.saveFirst, 'error');
    return undefined;
  }
  setStatus(ai.status, pendingText);
  try {
    return await action(parsed.provider, parsed.connection);
  } catch (error) {
    setStatus(ai.status, errorMessage(error), 'error');
    return undefined;
  }
}

async function testConnection() {
  const text = await withConnection(TEXT.testing, (provider, connection) =>
    callAi(
      provider,
      connection,
      { system: 'Chỉ trả về JSON.', user: 'Trả về đúng chuỗi JSON sau: {"ok": true}' },
      {
        timeoutMs: WORKER_CONFIG.requestTimeoutMs,
        maxOutputTokens: WORKER_CONFIG.maxOutputTokens,
        maxErrorDetailChars: WORKER_CONFIG.limits.maxErrorDetailChars,
      },
    ),
  );
  if (text !== undefined) setStatus(ai.status, TEXT.testOk, 'success');
}

async function loadModelList() {
  const models = await withConnection(TEXT.loadingModels, (provider, connection) =>
    listModels(provider, connection, {
      timeoutMs: WORKER_CONFIG.requestTimeoutMs,
      maxErrorDetailChars: WORKER_CONFIG.limits.maxErrorDetailChars,
    }),
  );
  if (!models) return;
  loadedModels = models;
  setStatus(ai.status, TEXT.modelsLoaded(models.length), 'success');
}

async function initAi() {
  const hostPatterns = chrome.runtime.getManifest().optional_host_permissions ?? [];
  // Demo mode is what runs when no AI is set up, so it is not listed here.
  const available = PROVIDERS.filter((provider) => !isDemo(provider) && isProviderAvailable(provider, hostPatterns));
  fillSelect(ai.provider, available, available[0]?.id ?? '');
  closeAiForm();
  await renderAiList();

  ai.add.addEventListener('click', () => void openAiForm(null));
  ai.provider.addEventListener('change', () => {
    ai.model.value = getProvider(ai.provider.value).defaultModel;
    showProviderFields();
  });
  ai.form.addEventListener('submit', (event) => void saveAi(/** @type {SubmitEvent} */ (event)));
  ai.form.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeAiForm();
  });
  $('ai-cancel').addEventListener('click', closeAiForm);
  $('test-connection').addEventListener('click', () => void testConnection());
  $('load-models').addEventListener('click', () => void loadModelList());
  attachCombo(ai.model, () => loadedModels);
  ai.toggleKey.addEventListener('click', () => {
    const show = ai.apiKey.type === 'password';
    ai.apiKey.type = show ? 'text' : 'password';
    ai.toggleKey.textContent = show ? TEXT.hide : TEXT.show;
    ai.toggleKey.setAttribute('aria-pressed', String(show));
  });
}

// ---------- 3. persona ----------

const persona = {
  gender: /** @type {HTMLSelectElement} */ ($('persona-gender')),
  age: /** @type {HTMLSelectElement} */ ($('persona-age')),
  region: /** @type {HTMLSelectElement} */ ($('persona-region')),
  autoSend: /** @type {HTMLInputElement} */ ($('auto-send')),
  autoRemember: /** @type {HTMLInputElement} */ ($('auto-remember')),
  autoGenerate: /** @type {HTMLInputElement} */ ($('auto-generate')),
  readComments: /** @type {HTMLInputElement} */ ($('read-comments')),
  status: $('persona-status'),
};

function showAgeWarning() {
  setStatus(persona.status, persona.age.value === 'under-18' ? TEXT.under18 : '', persona.age.value === 'under-18' ? 'error' : 'info');
}

async function initPersona() {
  const current = await getPersona();
  fillSelect(persona.gender, GENDERS, current.gender);
  fillSelect(persona.age, AGE_RANGES, current.ageRange);
  fillSelect(persona.region, REGIONS, current.region);
  showAgeWarning();

  const save = async () => {
    await setPersona({ gender: persona.gender.value, ageRange: persona.age.value, region: persona.region.value });
    toast(TEXT.saved);
    showAgeWarning();
    await renderTemplates();
  };
  for (const select of [persona.gender, persona.age, persona.region]) {
    select.addEventListener('change', () => void save());
  }

  const preferences = await getPreferences();
  persona.autoSend.checked = preferences.autoSend;
  persona.autoRemember.checked = preferences.autoRemember;
  persona.readComments.checked = preferences.readComments;
  const pref = {
    length: /** @type {HTMLSelectElement} */ ($('pref-length')),
    chars: /** @type {HTMLInputElement} */ ($('pref-chars')),
    charsField: $('pref-chars-field'),
    prompt: /** @type {HTMLTextAreaElement} */ ($('pref-prompt')),
    count: $('pref-prompt-count'),
  };
  const showPrefs = (/** @type {import('../shared/settings-model.js').Preferences} */ p) => {
    fillSelect(pref.length, LENGTHS, p.lengthId);
    pref.chars.value = String(p.lengthChars);
    pref.charsField.hidden = p.lengthId !== 'chars';
    if (document.activeElement !== pref.prompt) pref.prompt.value = p.customPrompt;
    pref.count.textContent = `${pref.prompt.value.length}/${LIMITS.maxCustomPrompt}`;
  };
  showPrefs(preferences);
  const savePrefs = async () => {
    const current = await getPreferences();
    await setPreferences({
      ...current,
      lengthId: pref.length.value,
      lengthChars: Math.min(LENGTH_CHARS.max, Math.max(LENGTH_CHARS.min, Math.round(Number(pref.chars.value)) || LENGTH_CHARS.fallback)),
      customPrompt: pref.prompt.value,
    });
    toast(TEXT.saved);
    void renderPromptPreview();
  };
  pref.length.addEventListener('change', () => {
    pref.charsField.hidden = pref.length.value !== 'chars';
    void savePrefs();
  });
  pref.chars.addEventListener('change', () => void savePrefs());
  pref.prompt.addEventListener('input', () => {
    pref.count.textContent = `${pref.prompt.value.length}/${LIMITS.maxCustomPrompt}`;
  });
  pref.prompt.addEventListener('change', () => void savePrefs());
  refreshPrefs = showPrefs;
  persona.autoGenerate.checked = preferences.autoGenerate;
  persona.autoGenerate.addEventListener('change', async () => {
    await setPreferences({ ...(await getPreferences()), autoGenerate: persona.autoGenerate.checked });
    toast(TEXT.saved);
  });
  persona.autoSend.addEventListener('change', async () => {
    await setPreferences({ ...(await getPreferences()), autoSend: persona.autoSend.checked });
    toast(TEXT.saved);
  });
  persona.readComments.addEventListener('change', async () => {
    await setPreferences({ ...(await getPreferences()), readComments: persona.readComments.checked });
    toast(TEXT.saved);
  });
  persona.autoRemember.addEventListener('change', async () => {
    await setPreferences({ ...(await getPreferences()), autoRemember: persona.autoRemember.checked });
    toast(TEXT.saved);
  });
  renderThemes(preferences.theme);
}

/** @param {string} current */
function renderThemes(current) {
  const grid = $('theme-grid');
  grid.replaceChildren(
    ...THEMES.map((theme) => {
      const input = /** @type {HTMLInputElement} */ (createElement(document, 'input', { attrs: { type: 'radio', name: 'theme', value: theme.id } }));
      input.checked = theme.id === current;
      input.addEventListener('change', async () => {
        if (!input.checked) return;
        await setPreferences({ ...(await getPreferences()), theme: theme.id });
        toast(TEXT.themeSaved(theme.label));
      });
      const preview = createElement(document, 'span', { className: `theme-preview tp-${theme.id}`, attrs: { 'aria-hidden': 'true' } }, [
        createElement(document, 'span', { className: 'tp-line' }),
        createElement(document, 'span', { className: 'tp-line short' }),
        createElement(document, 'span', { className: 'tp-pill' }),
      ]);
      return createElement(document, 'label', { className: 'theme-card' }, [
        input,
        preview,
        createElement(document, 'span', { className: 'theme-name', text: theme.label }),
        createElement(document, 'span', { className: 'theme-hint', text: theme.hint }),
      ]);
    }),
  );
}

// ---------- 4. templates ----------

const tpl = {
  list: $('template-list'),
  form: /** @type {HTMLFormElement} */ ($('template-form')),
  title: $('template-form-title'),
  name: /** @type {HTMLInputElement} */ ($('tpl-name')),
  relation: /** @type {HTMLSelectElement} */ ($('tpl-relation')),
  call: /** @type {HTMLInputElement} */ ($('tpl-call')),
  self: /** @type {HTMLInputElement} */ ($('tpl-self')),
  addressHint: $('tpl-address-hint'),
  personalityHint: $('tpl-personality-hint'),
  styleHint: $('tpl-style-hint'),
  personality: /** @type {HTMLSelectElement} */ ($('tpl-personality')),
  style: /** @type {HTMLSelectElement} */ ($('tpl-style')),
  region: /** @type {HTMLSelectElement} */ ($('tpl-region')),
  comments: /** @type {HTMLSelectElement} */ ($('tpl-comments')),
  remember: /** @type {HTMLSelectElement} */ ($('tpl-remember')),
  submit: $('tpl-submit'),
  cancel: $('tpl-cancel'),
  add: $('tpl-new'),
  status: $('template-status'),
  /** Region the relation choices were last built for. @type {string | undefined} */
  relationRegion: undefined,
};
/** @type {string | null} */
let editingTemplateId = null;

/**
 * Per-template switches that otherwise follow the general setting: the first
 * choice says what the general setting is now; the others force it on or off.
 * @param {string} comments  '' | 'true' | 'false'
 * @param {string} remember  '' | 'true' | 'false'
 */
async function fillCommentsChoice(comments, remember) {
  const preferences = await getPreferences();
  const choices = (general, yes, no) => [
    { id: '', label: TEXT.followGeneral(general ? 'đang bật' : 'đang tắt') },
    { id: 'true', label: yes },
    { id: 'false', label: no },
  ];
  fillSelect(tpl.comments, choices(preferences.readComments, 'Luôn đọc', 'Không đọc'), comments);
  fillSelect(tpl.remember, choices(preferences.autoRemember, 'Luôn nhớ', 'Không nhớ'), remember);
}

/** Explains the chosen personality and style in a line each. */
function showToneHints() {
  const personality = findById(allPersonalities(), tpl.personality.value);
  const style = findById(allStyles(), tpl.style.value);
  tpl.personalityHint.textContent = `${personality.summary}. ${personality.rules.join('; ')}.`;
  tpl.styleHint.textContent = style.summary;
}

/** The region whose words apply: the template's own, else the user's. */
async function effectiveRegion() {
  return tpl.region.value || (await getPersona()).region;
}

/**
 * Rebuilds "Người nhận là" for the chosen region ("o" in Trung, "cô" elsewhere),
 * keeping the same person selected.
 * @param {string} [keepRelationId]  a relation to list even if switched off (the one being edited)
 */
async function refreshRelationChoices(keepRelationId) {
  await getCustomCatalog();
  const region = await effectiveRegion();
  const previous = tpl.relation.value ? findRelationChoice(tpl.relation.value, tpl.relationRegion) : null;
  const choices = relationChoices(region, previous?.relationId ?? keepRelationId);
  const keep = previous ? choices.find((c) => c.relationId === previous.relationId && (previous.gender === null || c.gender === previous.gender)) : null;
  fillSelect(tpl.relation, choices, (keep ?? choices[0]).id);
  tpl.relationRegion = region;
}

/**
 * Shows, as the placeholder, the words the chosen relation already gives, so
 * the address fields only need filling when the user wants something else.
 */
async function showAddressHint() {
  const { gender } = await getPersona();
  const region = await effectiveRegion();
  const who = findRelationChoice(tpl.relation.value, region);
  const { call, self } = resolveAddress({ relationId: who.relationId, gender: who.gender ?? 'female' }, gender, region);
  tpl.call.placeholder = call;
  tpl.self.placeholder = self;
  const usedCall = tpl.call.value.trim() || call;
  const usedSelf = tpl.self.value.trim() || self;
  tpl.addressHint.textContent = TEXT.addressHint(usedCall, usedSelf);
}

function resetTemplateForm() {
  editingTemplateId = null;
  tpl.form.reset();
  fillSelect(tpl.personality, activePersonalities(), activePersonalities()[0].id);
  fillSelect(tpl.style, activeStyles(), activeStyles()[0].id);
  fillSelect(tpl.region, [{ id: '', label: TEXT.regionDefault }, ...REGIONS], '');
  tpl.relation.replaceChildren();
  tpl.relationRegion = undefined;
  showToneHints();
  void fillCommentsChoice('', '');
  void refreshRelationChoices().then(showAddressHint);
  tpl.title.textContent = TEXT.addTemplate;
  tpl.submit.textContent = TEXT.addTemplate;
  void showAddressHint();
}

/** The add/edit form shows only while the user is adding or editing. */
function closeTemplateForm() {
  resetTemplateForm();
  tpl.form.hidden = true;
  tpl.add.hidden = false;
}

function openTemplateForm() {
  tpl.form.hidden = false;
  tpl.add.hidden = true;
  tpl.form.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  tpl.name.focus();
}

/** @param {import('../shared/catalog.js').Template} template */
function editTemplate(template) {
  editingTemplateId = template.id;
  tpl.name.value = template.name;
  tpl.region.value = template.regionId ?? '';
  tpl.call.value = template.call ?? '';
  tpl.self.value = template.self ?? '';
  fillSelect(tpl.personality, activePersonalities(template.personalityId), template.personalityId);
  fillSelect(tpl.style, activeStyles(template.styleId), template.styleId);
  tpl.title.textContent = TEXT.editTemplate;
  tpl.submit.textContent = TEXT.saveTemplate;
  void fillCommentsChoice(template.readComments === undefined ? '' : String(template.readComments), template.autoRemember === undefined ? '' : String(template.autoRemember));
  showToneHints();
  tpl.relation.replaceChildren();
  tpl.relationRegion = undefined;
  void refreshRelationChoices(template.relationId).then(async () => {
    tpl.relation.value = relationChoiceId(template.relationId, template.gender, await effectiveRegion());
    await showAddressHint();
  });
  openTemplateForm();
}

async function renderTemplates() {
  const [templates, me] = await Promise.all([getTemplates(), getPersona()]);
  const { gender } = me;
  $('nav-templates-count').textContent = String(templates.length);
  if (templates.length === 0) {
    tpl.list.replaceChildren(el('li', { className: 'empty', text: TEXT.noTemplates }));
    return;
  }
  tpl.list.replaceChildren(
    ...templates.map((template) => {
      const { call, self } = resolveAddress(template, gender, me.region);
      const style = findById(allStyles(), template.styleId).label.toLocaleLowerCase('vi');
      const region = template.regionId ? ` · giọng ${findById(REGIONS, template.regionId).label}` : '';
      const comments = template.readComments === undefined ? '' : template.readComments ? ' · đọc bình luận' : ' · không đọc bình luận';
      const remember = template.autoRemember === undefined ? '' : template.autoRemember ? ' · tự nhớ người đăng' : ' · không tự nhớ';
      const sub = `Gọi ${call}, xưng ${self} · ${findById(allPersonalities(), template.personalityId).label}, ${style}${region}${comments}${remember}`;
      const on = isTemplateActive(template);
      return el('li', { className: on ? '' : 'is-off' }, [
        el('span', { className: 'avatar', text: initial(template.name), attrs: { 'aria-hidden': 'true' } }),
        el('div', { className: 'grow' }, [el('div', { className: 'name', text: template.name }), el('div', { className: 'sub', text: sub })]),
        activeSwitch(on, `${on ? 'Ẩn' : 'Dùng lại'} kiểu nói chuyện ${template.name}`, async (checked) => {
          await setTemplates((await getTemplates()).map((t) => (t.id === template.id ? normalizeTemplate({ ...t, active: checked }) : t)));
        }),
        el('div', { className: 'row-actions' }, [
        el('button', { className: 'btn small ghost', text: TEXT.edit, attrs: { type: 'button', 'aria-label': `${TEXT.edit} ${template.name}` }, on: { click: () => editTemplate(template) } }),
        el('button', {
          className: 'btn small danger subtle',
          text: TEXT.remove,
          attrs: { type: 'button' },
          on: {
            click: async () => {
              if (!(await confirmDialog({ message: TEXT.confirmDeleteTemplate(template.name), confirmLabel: 'Xóa', danger: true }))) return;
              await setTemplates((await getTemplates()).filter((t) => t.id !== template.id));
              if (editingTemplateId === template.id) closeTemplateForm();
            },
          },
        }),
        ]),
      ]);
    }),
  );
}

/** @param {SubmitEvent} event */
async function submitTemplate(event) {
  event.preventDefault();
  const region = await effectiveRegion();
  const savedGender = (await getTemplates()).find((t) => t.id === editingTemplateId)?.gender ?? 'female';
  const template = normalizeTemplate({
    id: editingTemplateId ?? createId('tpl'),
    name: tpl.name.value,
    relationId: findRelationChoice(tpl.relation.value, region).relationId,
    // A relation with one word for both genders keeps the gender already saved.
    gender: findRelationChoice(tpl.relation.value, region).gender ?? savedGender,
    call: tpl.call.value,
    self: tpl.self.value,
    personalityId: tpl.personality.value,
    styleId: tpl.style.value,
    regionId: tpl.region.value,
    active: (await getTemplates()).find((t) => t.id === editingTemplateId)?.active,
    readComments: tpl.comments.value === '' ? undefined : tpl.comments.value === 'true',
    autoRemember: tpl.remember.value === '' ? undefined : tpl.remember.value === 'true',
  });
  if (!template) {
    setStatus(tpl.status, TEXT.templateNameRequired, 'error');
    tpl.name.focus();
    return;
  }
  const templates = await getTemplates();
  const next = editingTemplateId
    ? templates.map((t) => (t.id === editingTemplateId ? template : t))
    : [...templates, template];
  await setTemplates(next);
  closeTemplateForm();
  toast(TEXT.templateSaved);
}

const catalogPage = createCatalogPage({
  $,
  el,
  setStatus,
  toast,
  initial,
  confirm: confirmDialog,
  onChange: () => refreshAfterCatalogChange(),
});

/** Everything that lists catalog entries is redrawn after the catalog changes. */
async function refreshAfterCatalogChange() {
  await getCustomCatalog();
  await Promise.all([catalogPage.render(), renderTemplates()]);
  if (!tpl.form.hidden) {
    const { personality, style } = { personality: tpl.personality.value, style: tpl.style.value };
    fillSelect(tpl.personality, activePersonalities(personality), allPersonalities().some((p) => p.id === personality) ? personality : activePersonalities()[0].id);
    fillSelect(tpl.style, activeStyles(style), allStyles().some((x) => x.id === style) ? style : activeStyles()[0].id);
    showToneHints();
    await refreshRelationChoices();
    await showAddressHint();
  }
}

async function initCatalog() {
  await getCustomCatalog();
  catalogPage.mount($('catalog-root'));
  await catalogPage.render();
}

async function initTemplates() {
  await getCustomCatalog();
  closeTemplateForm();
  await renderTemplates();
  tpl.form.addEventListener('submit', (event) => void submitTemplate(/** @type {SubmitEvent} */ (event)));
  tpl.cancel.addEventListener('click', closeTemplateForm);
  tpl.personality.addEventListener('change', showToneHints);
  tpl.style.addEventListener('change', showToneHints);
  for (const select of [tpl.relation, tpl.personality, tpl.style]) attachSelectSearch(select);
  attachCombo(tpl.call, callWords);
  attachCombo(tpl.self, selfWords);
  tpl.region.addEventListener('change', () => void refreshRelationChoices().then(showAddressHint));
  for (const input of [tpl.relation, tpl.call, tpl.self]) {
    input.addEventListener('input', () => void showAddressHint());
  }
  tpl.add.addEventListener('click', () => {
    resetTemplateForm();
    openTemplateForm();
  });
  tpl.form.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeTemplateForm();
  });
  $('tpl-reset').addEventListener('click', async () => {
    if (!(await confirmDialog({ message: TEXT.confirmResetTemplates, confirmLabel: 'Thay toàn bộ', danger: true }))) return;
    await setTemplates(DEFAULT_TEMPLATES.map((t) => ({ ...t })));
    closeTemplateForm();
  });
}

// ---------- 5. remembered people ----------

const person = {
  form: /** @type {HTMLFormElement} */ ($('person-form')),
  platform: /** @type {HTMLSelectElement} */ ($('person-platform')),
  template: /** @type {HTMLSelectElement} */ ($('person-template')),
  profile: /** @type {HTMLInputElement} */ ($('person-profile')),
  name: /** @type {HTMLInputElement} */ ($('person-name')),
  status: $('person-status'),
  add: $('person-new'),
};

const PROFILE_PLACEHOLDERS = {
  facebook: 'facebook.com/ten.ban hoặc 1000123456789',
  threads: '@tenban hoặc threads.com/@tenban',
  x: '@tenban hoặc x.com/tenban',
};

async function openPersonForm() {
  const templates = await getTemplates();
  if (templates.length === 0) {
    toast(TEXT.needTemplateFirst);
    return;
  }
  person.form.reset();
  fillSelect(person.template, templates.map((t) => ({ id: t.id, label: t.name })), templates[0].id);
  person.profile.placeholder = PROFILE_PLACEHOLDERS.facebook;
  setStatus(person.status, '');
  person.form.hidden = false;
  person.add.hidden = true;
  person.profile.focus();
}

function closePersonForm() {
  person.form.hidden = true;
  person.add.hidden = false;
}

/** @param {SubmitEvent} event */
async function submitPerson(event) {
  event.preventDefault();
  const platform = /** @type {'facebook' | 'x' | 'threads'} */ (person.platform.value);
  const key = authorKeyFromInput(platform, person.profile.value);
  if (!key) {
    setStatus(person.status, TEXT.badProfile, 'error');
    person.profile.focus();
    return;
  }
  const typed = person.profile.value.trim();
  const fallbackName = key.startsWith('id:') ? typed : `@${key.slice(key.indexOf(':') + 1)}`;
  await setBinding(key, { templateId: person.template.value, name: person.name.value.trim() || fallbackName });
  closePersonForm();
  toast(TEXT.personSaved);
}

async function renderBindings() {
  const [bindings, templates] = await Promise.all([getBindings(), getTemplates()]);
  const list = $('binding-list');
  const entries = Object.entries(bindings).sort(([, a], [, b]) => b.updatedAt - a.updatedAt);
  $('nav-people-count').textContent = entries.length > 0 ? String(entries.length) : '';
  $('clear-bindings').hidden = entries.length === 0;
  if (entries.length === 0) {
    list.replaceChildren(el('li', { className: 'empty', text: TEXT.noBindings }));
    return;
  }
  list.replaceChildren(
    ...entries.map(([key, binding]) => {
      const name = binding.name || key;
      const exists = templates.some((t) => t.id === binding.templateId);
      const choices = templates.map((t) => ({ id: t.id, label: t.name }));
      if (!exists) choices.unshift({ id: binding.templateId, label: TEXT.missingTemplate });
      const select = /** @type {HTMLSelectElement} */ (el('select', { attrs: { 'aria-label': TEXT.templateFor(name) } }));
      fillSelect(select, choices, binding.templateId);
      select.addEventListener('change', () => {
        void setBinding(key, { templateId: select.value, name: binding.name }).then(() => toast(TEXT.saved));
      });
      return el('li', {}, [
        el('span', { className: 'avatar', text: initial(name.replace(/^@/, '')), attrs: { 'aria-hidden': 'true' } }),
        el('div', { className: 'grow' }, [
          el('div', { className: 'name', text: name }),
          el('div', { className: 'sub', text: profileLabel(key) }),
        ]),
        el('span', { className: 'tag', text: platformOf(key) }),
        el('label', { className: 'field inline' }, [select]),
        el('div', { className: 'row-actions' }, [
          el('button', {
            className: 'btn small danger subtle',
            text: TEXT.remove,
            attrs: { type: 'button', 'aria-label': `${TEXT.remove} ${name}` },
            on: { click: () => void setBinding(key, null) },
          }),
        ]),
      ]);
    }),
  );
}

/** Which site a remembered person is from, by the prefix of their key. */
function platformOf(key) {
  if (key.startsWith('x:')) return 'X';
  if (key.startsWith('th:')) return 'Threads';
  return 'Facebook';
}

/** The ID or username behind a key, as the user would recognise it. */
function profileLabel(key) {
  const value = key.slice(key.indexOf(':') + 1);
  return key.startsWith('id:') ? `ID ${value}` : `@${value}`;
}

async function initBindings() {
  await renderBindings();
  person.add.addEventListener('click', () => void openPersonForm());
  $('person-cancel').addEventListener('click', closePersonForm);
  person.form.addEventListener('submit', (event) => void submitPerson(/** @type {SubmitEvent} */ (event)));
  person.form.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closePersonForm();
  });
  person.platform.addEventListener('change', () => {
    person.profile.placeholder = PROFILE_PLACEHOLDERS[/** @type {'facebook'} */ (person.platform.value)];
  });
  $('clear-bindings').addEventListener('click', async () => {
    if (await confirmDialog({ message: TEXT.confirmClearBindings, confirmLabel: 'Xóa', danger: true })) await clearBindings();
  });
}

// ---------- 6. data ----------

async function removeOptionalHostPermissions() {
  const { origins = [] } = await chrome.permissions.getAll();
  const required = new Set(chrome.runtime.getManifest().host_permissions ?? []);
  // Sites the content script runs on are granted at install; never remove them.
  const contentSites = (chrome.runtime.getManifest().content_scripts ?? []).flatMap((script) => script.matches ?? []);
  const optional = origins.filter((origin) => !required.has(origin) && !contentSites.includes(origin));
  if (optional.length > 0) await chrome.permissions.remove({ origins: optional });
}

async function renderHistorySummary() {
  const [recent, feedback] = await Promise.all([getRecentComments(), getFeedback()]);
  const up = feedback.filter((entry) => entry.vote === 'up').length;
  $('history-summary').textContent = TEXT.historySummary(recent.length, up, feedback.length - up);
}

async function exportFeedback() {
  const feedback = await getFeedback();
  if (feedback.length === 0) {
    setStatus($('data-status'), TEXT.noFeedback);
    return;
  }
  const { version } = chrome.runtime.getManifest();
  const file = new Blob([JSON.stringify({ app: 'Gõ Giùm', version, feedback }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(file);
  const link = el('a', { attrs: { href: url, download: TEXT.feedbackFileName } });
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function initData() {
  const feedbackLink = /** @type {HTMLAnchorElement} */ ($('feedback-link'));
  feedbackLink.href = FEEDBACK_URL;
  $('export-feedback').addEventListener('click', () => void exportFeedback());
  $('clear-history').addEventListener('click', async () => {
    if (!(await confirmDialog({ message: TEXT.confirmClearHistory, confirmLabel: 'Xóa', danger: true }))) return;
    await clearHistory();
    setStatus($('data-status'), TEXT.historyCleared, 'success');
  });
  void renderHistorySummary();

  $('clear-stats').addEventListener('click', async () => {
    if (!(await confirmDialog({ message: TEXT.confirmClearStats, confirmLabel: 'Xóa', danger: true }))) return;
    await clearStats();
    await renderStats();
  });
  void renderStats();
  chrome.permissions.onAdded?.addListener(() => void renderAccess());
  chrome.permissions.onRemoved?.addListener(() => void renderAccess());

  $('clear-all').addEventListener('click', async () => {
    if (!(await confirmDialog({ message: TEXT.confirmClearAll, confirmLabel: 'Xóa tất cả', danger: true }))) return;
    await clearAll();
    await removeOptionalHostPermissions();
    setStatus($('data-status'), TEXT.cleared, 'success');
    window.setTimeout(() => window.location.reload(), 800);
  });
}

// ---------- sites and permissions ----------

/** Which site a page address in the manifest belongs to. */
const SITE_OF_HOST = [
  [/(^|\.)facebook\.com$/, 'Facebook'],
  [/(^|\.)(x|twitter)\.com$/, 'X (Twitter)'],
  [/(^|\.)threads\.(com|net)$/, 'Threads'],
];

/**
 * "Cấp quyền" button for one AI address. permissions.request has to run
 * straight from the click, so nothing is awaited before it. The list redraws
 * itself through permissions.onAdded.
 * @param {string} label @param {string} pattern
 */
function grantButton(label, pattern) {
  const button = el('button', { className: 'btn small', text: 'Cấp quyền', attrs: { type: 'button', 'aria-label': `Cấp quyền gọi ${label}` } });
  button.addEventListener('click', () => {
    button.disabled = true;
    chrome.permissions.request({ origins: [pattern] }).then(
      (ok) => {
        if (ok) return;
        button.disabled = false;
        button.textContent = 'Chưa được cấp, thử lại';
      },
      () => {
        button.disabled = false;
        button.textContent = 'Không cấp được, thử lại';
      },
    );
  });
  return button;
}

/** Lists the sites the content script runs on and the AI addresses, read from the manifest. */
async function renderAccess() {
  const manifest = chrome.runtime.getManifest();
  /** @type {Map<string, string[]>} */
  const sites = new Map();
  for (const script of manifest.content_scripts ?? []) {
    for (const match of script.matches ?? []) {
      const host = match.replace(/^\w+:\/\//, '').replace(/\/\*$/, '');
      const name = SITE_OF_HOST.find(([pattern]) => pattern.test(host))?.[1] ?? host;
      sites.set(name, [...(sites.get(name) ?? []), host]);
    }
  }
  const names = [...sites.keys()];
  $('consent-sites').textContent = names.length > 1 ? `${names.slice(0, -1).join(', ')} và ${names.at(-1)}` : names.join('');
  $('access-sites').replaceChildren(
    ...[...sites].map(([name, hosts]) => el('li', {}, [el('strong', { text: name }), el('span', { className: 'muted', text: hosts.join(', ') })])),
  );

  const hostPatterns = manifest.optional_host_permissions ?? [];
  const rows = [];
  for (const provider of PROVIDERS) {
    if (isDemo(provider) || provider.customBaseUrl || !isProviderAvailable(provider, hostPatterns)) continue;
    const pattern = originPattern(provider.accountUrl ? provider.accountUrl.replace('{id}', '0') : provider.baseUrl);
    const granted = pattern ? await chrome.permissions.contains({ origins: [pattern] }) : false;
    rows.push(
      el('li', {}, [
        el('strong', { text: provider.label }),
        el('span', { className: 'muted', text: pattern?.replace(/^https:\/\//, '').replace(/\/\*$/, '') ?? '' }),
        granted || !pattern ? el('span', { className: granted ? 'tag primary' : 'tag', text: granted ? 'Đã cấp' : 'Chưa cấp' }) : grantButton(provider.label, pattern),
      ]),
    );
  }
  if (hostPatterns.includes('https://*/*')) {
    rows.push(el('li', {}, [el('strong', { text: 'Địa chỉ tùy chọn' }), el('span', { className: 'muted', text: 'máy chủ riêng, Ollama (localhost)' }), el('span', { className: 'tag', text: 'Xin khi dùng' })]));
  }
  $('access-ais').replaceChildren(...rows);
}

// ---------- usage statistics ----------

const SITE_NAMES = { facebook: 'Facebook', x: 'X', threads: 'Threads' };

/** Redraws the "Thống kê sử dụng" card from the counters kept on this device. */
async function renderStats() {
  const [stats, templates] = await Promise.all([getStats(), getTemplates()]);
  const now = new Date();
  const { total, series } = summarize(stats, now, 14);
  const rate = total.gen > 0 ? `${Math.round((total.pick / total.gen) * 100)}%` : '–';
  $('stats-since').textContent = stats.since ? `Tính từ ${stats.since.split('-').reverse().join('/')}.` : 'Chưa có số liệu.';

  const tile = (/** @type {string} */ value, /** @type {string} */ label) =>
    el('div', { className: 'stat-tile' }, [el('strong', { text: value }), el('span', { text: label })]);
  $('stat-tiles').replaceChildren(
    tile(String(total.gen), 'lần viết'),
    tile(String(total.pick), 'câu đã chọn'),
    tile(rate, 'số câu chọn trên số lần viết'),
    tile(String(total.send), 'câu gửi luôn'),
    tile(String(total.err), 'lần lỗi'),
  );

  const peak = Math.max(1, ...series.map((d) => d.gen));
  $('stat-bars').replaceChildren(
    ...series.map((d) => {
      const [, month, day] = d.day.split('-');
      const bar = el('span', { className: 'stat-bar', attrs: { style: `--h:${Math.round((d.gen / peak) * 100)}%`, title: `${day}/${month}: ${d.gen} lần viết, ${d.pick} câu chọn` } });
      return el('span', { className: 'stat-day' }, [bar, el('span', { className: 'stat-day-label', text: day })]);
    }),
  );

  /** @param {string} id @param {Record<string, import('../shared/stats.js').Counts>} map @param {(key: string) => string} name */
  const fillList = (id, map, name) => {
    const rows = Object.entries(map).sort((a, b) => b[1].gen - a[1].gen).slice(0, 8);
    $(id).replaceChildren(
      ...(rows.length === 0
        ? [el('li', { className: 'muted', text: 'Chưa có số liệu.' })]
        : rows.map(([key, c]) => el('li', {}, [el('span', { className: 'grow', text: name(key) }), el('span', { className: 'muted', text: `${c.gen} lần viết · ${c.pick} chọn${c.err ? ` · ${c.err} lỗi` : ''}` })]))),
    );
  };
  fillList('stat-templates', stats.templates, (key) => (key === 'custom' ? 'Tab Tùy chỉnh' : templates.find((t) => t.id === key)?.name ?? '(đã xóa)'));
  fillList('stat-platforms', stats.platforms, (key) => SITE_NAMES[key] ?? key);
  fillList('stat-ais', stats.ais, (key) => (key === 'demo' ? 'Chế độ thử' : key));
}

// ---------- prompt preview ----------

/**
 * Shows the exact prompt the worker builds, filled with placeholders where the
 * post's own text goes, so the user can see what the AI is told.
 */
async function renderPromptPreview() {
  const select = /** @type {HTMLSelectElement} */ ($('prompt-template'));
  await getCustomCatalog();
  const [persona, templates, preferences] = await Promise.all([getPersona(), getTemplates(), getPreferences()]);
  if (templates.length === 0) {
    $('prompt-system').textContent = TEXT.noTemplates;
    $('prompt-user').textContent = '';
    select.replaceChildren();
    return;
  }
  const keep = templates.some((t) => t.id === select.value) ? select.value : (templates.find(isTemplateActive) ?? templates[0]).id;
  fillSelect(select, templates.map((t) => ({ id: t.id, label: t.name })), keep);
  const request = normalizeGenerateRequest(
    {
      mode: 'template',
      templateId: select.value,
      post: {
        text: '[nội dung bài viết]',
        author: '[tên người đăng]',
        comments: preferences.readComments ? ['[bình luận có sẵn dưới bài]'] : [],
        platform: 'facebook',
      },
    },
    WORKER_CONFIG.limits,
  );
  const choice = request && resolveChoice(request, { persona, templates, preferences });
  if (!request || !choice) return;
  const prompt = buildPrompt({
    choice,
    post: request.post,
    refinementId: null,
    previousOptions: [],
    optionsCount: WORKER_CONFIG.optionsCount,
    recentComments: ['[các câu bạn đã chọn gần đây]'],
  });
  $('prompt-system').textContent = prompt.system;
  $('prompt-user').textContent = prompt.user;
}

/**
 * The editable "writing rules" of the prompt. The text is saved as typed;
 * {placeholders} are filled in by the worker on every request. Empty or
 * unchanged text means "use the built-in rules".
 */
function initPromptEditor() {
  const box = /** @type {HTMLTextAreaElement} */ ($('prompt-sys-edit'));
  const count = $('prompt-sys-count');
  const status = $('prompt-sys-status');
  box.maxLength = MAX_SYSTEM_TEMPLATE;

  const showCount = () => {
    count.textContent = `${box.value.length}/${MAX_SYSTEM_TEMPLATE}`;
    const unknown = unknownVariables(box.value);
    if (unknown.length > 0) setStatus(status, `Biến không có trong danh sách: ${unknown.join(', ')}. Nó sẽ được gửi nguyên chữ.`, 'error');
    else if (box.value.trim() === '') setStatus(status, 'Để trống thì dùng quy tắc mặc định.');
    else setStatus(status, '');
  };

  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  const save = async () => {
    window.clearTimeout(timer);
    const current = await getPreferences();
    await setPreferences({ ...current, systemPrompt: box.value });
    toast(TEXT.saved);
    void renderPromptPreview();
  };

  getPreferences().then((p) => {
    box.value = p.systemPrompt || DEFAULT_SYSTEM_TEMPLATE;
    showCount();
  });

  box.addEventListener('input', () => {
    showCount();
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void save(), 700);
  });
  box.addEventListener('change', () => void save());

  const chips = $('prompt-vars');
  chips.replaceChildren(
    ...PROMPT_VARIABLES.map((variable) =>
      el('button', {
        className: 'var-chip',
        attrs: { type: 'button', title: `${variable.hint}. Ví dụ: ${variable.sample || '(để trống)'}` },
        on: {
          click: () => {
            const token = `{${variable.key}}`;
            const start = box.selectionStart ?? box.value.length;
            const end = box.selectionEnd ?? start;
            if (box.value.length - (end - start) + token.length > MAX_SYSTEM_TEMPLATE) return;
            box.setRangeText(token, start, end, 'end');
            box.focus();
            box.dispatchEvent(new Event('input'));
          },
        },
      }, [el('span', { text: variable.label }), el('code', { text: `{${variable.key}}` })]),
    ),
  );

  $('prompt-sys-reset').addEventListener('click', () => {
    box.value = DEFAULT_SYSTEM_TEMPLATE;
    showCount();
    void save();
  });
}

function initPromptPreview() {
  $('prompt-template').addEventListener('change', () => void renderPromptPreview());
  void renderPromptPreview();
}

// ---------- live updates from other tabs / the content script ----------

chrome.storage.onChanged.addListener((changes) => {
  void renderPromptPreview();
  if (STORAGE_KEYS.stats in changes || STORAGE_KEYS.templates in changes) void renderStats();
  if (STORAGE_KEYS.aiSettings in changes && ai.form.hidden) void renderAiList();
  if (STORAGE_KEYS.templates in changes) void renderTemplates().then(renderBindings);
  if (STORAGE_KEYS.customCatalog in changes) refreshAfterCatalogChange();
  if (STORAGE_KEYS.authorBindings in changes) void renderBindings();
  if (STORAGE_KEYS.recentComments in changes || STORAGE_KEYS.feedback in changes) void renderHistorySummary();
  if (STORAGE_KEYS.preferences in changes) {
    void getPreferences().then((preferences) => {
      persona.autoSend.checked = preferences.autoSend;
      persona.autoRemember.checked = preferences.autoRemember;
      persona.readComments.checked = preferences.readComments;
      persona.autoGenerate.checked = preferences.autoGenerate;
      refreshPrefs(preferences);
      for (const input of document.querySelectorAll('input[name="theme"]')) {
        /** @type {HTMLInputElement} */ (input).checked = /** @type {HTMLInputElement} */ (input).value === preferences.theme;
      }
    });
  }
});

initColorMode();
initConfirmDialog();
initPages();
// The page needs the published catalog before it can draw any list.
await refreshRemoteCatalog();
await Promise.all([initConsent(), initAi(), initPersona(), initTemplates(), initCatalog(), initBindings()]);
initData();
initPromptPreview();
initPromptEditor();
