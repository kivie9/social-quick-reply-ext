import {
  AGE_RANGES,
  DEFAULT_TEMPLATES,
  GENDERS,
  PERSONALITIES,
  REGIONS,
  RELATIONS,
  STYLES,
  findById,
  resolveAddress,
} from '../shared/catalog.js';
import { PROVIDERS, connectionFor, getProvider, isDemo, originPattern } from '../shared/providers.js';
import { createElement } from '../shared/dom.js';
import { ERROR_TEXT } from '../shared/error-text.js';
import { createId, normalizeTemplate } from '../shared/settings-model.js';
import { AiError, callAi, listModels } from '../background/ai-client.js';
import { WORKER_CONFIG } from '../background/config.js';
import {
  STORAGE_KEYS,
  clearAll,
  clearBindings,
  getAiSettings,
  getApiKey,
  getBindings,
  getPersona,
  getPreferences,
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

const TEXT = Object.freeze({
  saved: 'Đã lưu.',
  invalidBaseUrl: 'Địa chỉ API không hợp lệ. Chỉ chấp nhận https, hoặc http trên máy (localhost).',
  missingModel: 'Nhập tên mô hình.',
  missingKey: 'Nhập API key.',
  permissionDenied: 'Bạn chưa cấp quyền gọi địa chỉ này, nên Gõ Giùm không gửi được yêu cầu.',
  saveFirst: 'Bấm Lưu trước để cấp quyền gọi nhà cung cấp này.',
  testing: 'Đang kiểm tra…',
  testOk: 'Kết nối được. Mô hình trả lời bình thường.',
  loadingModels: 'Đang tải danh sách mô hình…',
  modelsLoaded: (n) => `Tìm thấy ${n} mô hình. Bấm vào ô Mô hình để chọn.`,
  keyCleared: 'Đã xóa key của nhà cung cấp này.',
  show: 'Hiện',
  hide: 'Ẩn',
  getKey: (label) => `Lấy API key ${label}`,
  under18: 'Gemini API và nhiều nhà cung cấp khác yêu cầu người dùng từ 18 tuổi.',
  addTemplate: 'Thêm mẫu',
  editTemplate: 'Sửa mẫu',
  saveTemplate: 'Lưu mẫu',
  templateNameRequired: 'Nhập tên mẫu.',
  templateSaved: 'Đã lưu mẫu.',
  noTemplates: 'Chưa có mẫu nào.',
  edit: 'Sửa',
  remove: 'Xóa',
  confirmDeleteTemplate: (name) => `Xóa mẫu "${name}"?`,
  confirmResetTemplates: 'Thay toàn bộ mẫu hiện tại bằng mẫu mặc định?',
  noBindings: 'Chưa nhớ ai. Trong khung ✨, chọn "Luôn dùng mẫu này cho…".',
  missingTemplate: 'mẫu đã xóa',
  confirmClearBindings: 'Xóa toàn bộ danh sách người đã nhớ?',
  confirmClearAll: 'Xóa toàn bộ dữ liệu của Gõ Giùm, gồm cả API key? Không hoàn tác được.',
  cleared: 'Đã xóa toàn bộ dữ liệu.',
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

/**
 * @param {HTMLSelectElement} select
 * @param {readonly { id: string, label: string }[]} items
 * @param {string} value
 */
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

async function initConsent() {
  const checkbox = /** @type {HTMLInputElement} */ ($('consent-checkbox'));
  checkbox.checked = await hasConsent();
  checkbox.addEventListener('change', () => void setConsent(checkbox.checked));
}

// ---------- 2. AI provider ----------

const ai = {
  form: /** @type {HTMLFormElement} */ ($('ai-form')),
  provider: /** @type {HTMLSelectElement} */ ($('provider')),
  note: $('provider-note'),
  baseUrlField: $('base-url-field'),
  baseUrl: /** @type {HTMLInputElement} */ ($('base-url')),
  apiKey: /** @type {HTMLInputElement} */ ($('api-key')),
  toggleKey: $('toggle-key'),
  keyLink: /** @type {HTMLAnchorElement} */ ($('key-link')),
  model: /** @type {HTMLInputElement} */ ($('model')),
  modelList: $('model-list'),
  status: $('ai-status'),
};

/** Reads the form into a provider + connection, or returns an error message. */
function readAiForm() {
  const provider = getProvider(ai.provider.value);
  const baseUrl = provider.customBaseUrl ? ai.baseUrl.value.trim() : provider.baseUrl;
  const pattern = originPattern(baseUrl);
  if (!pattern) return { error: TEXT.invalidBaseUrl };
  const model = ai.model.value.trim();
  if (!model) return { error: TEXT.missingModel };
  const apiKey = ai.apiKey.value.trim();
  if (!apiKey && !provider.customBaseUrl) return { error: TEXT.missingKey };
  return { provider, pattern, connection: { baseUrl, model, apiKey } };
}

/** @param {string} providerId */
async function showProvider(providerId) {
  const provider = getProvider(providerId);
  const settings = await getAiSettings();
  const { model } = connectionFor(provider, settings);

  ai.provider.value = provider.id;
  ai.note.textContent = provider.note ?? '';
  for (const node of ai.form.querySelectorAll('[data-network]')) {
    /** @type {HTMLElement} */ (node).hidden = isDemo(provider);
  }
  ai.baseUrlField.hidden = !provider.customBaseUrl;
  ai.baseUrl.value = settings.customBaseUrl;
  ai.keyLink.hidden = !provider.keyUrl;
  if (provider.keyUrl) {
    ai.keyLink.href = provider.keyUrl;
    ai.keyLink.textContent = TEXT.getKey(provider.label);
  }
  ai.apiKey.value = await getApiKey(provider.id);
  ai.model.value = model;
  ai.modelList.replaceChildren();
  setStatus(ai.status, '');
}

/** @param {SubmitEvent} event */
async function saveAi(event) {
  event.preventDefault();
  const selected = getProvider(ai.provider.value);
  if (isDemo(selected)) {
    // Demo mode makes no network calls, so no key or host permission is needed.
    await setAiSettings({ ...(await getAiSettings()), providerId: selected.id });
    setStatus(ai.status, TEXT.saved, 'success');
    return;
  }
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

  const settings = await getAiSettings();
  const { provider, connection } = parsed;
  await setAiSettings({
    providerId: provider.id,
    models: { ...settings.models, [provider.id]: connection.model },
    customBaseUrl: provider.customBaseUrl ? connection.baseUrl : settings.customBaseUrl,
  });
  await setApiKey(provider.id, connection.apiKey);
  setStatus(ai.status, TEXT.saved, 'success');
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
  ai.modelList.replaceChildren(...models.map((id) => el('option', { attrs: { value: id } })));
  setStatus(ai.status, TEXT.modelsLoaded(models.length), 'success');
}

async function initAi() {
  fillSelect(ai.provider, PROVIDERS, (await getAiSettings()).providerId);
  await showProvider(ai.provider.value);

  ai.provider.addEventListener('change', () => void showProvider(ai.provider.value));
  ai.form.addEventListener('submit', (event) => void saveAi(/** @type {SubmitEvent} */ (event)));
  $('test-connection').addEventListener('click', () => void testConnection());
  $('load-models').addEventListener('click', () => void loadModelList());
  $('clear-key').addEventListener('click', async () => {
    await setApiKey(ai.provider.value, '');
    ai.apiKey.value = '';
    setStatus(ai.status, TEXT.keyCleared, 'success');
  });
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
  status: $('persona-status'),
};

function showAgeWarning() {
  if (persona.age.value === 'under-18') setStatus(persona.status, TEXT.under18, 'error');
}

async function initPersona() {
  const current = await getPersona();
  fillSelect(persona.gender, GENDERS, current.gender);
  fillSelect(persona.age, AGE_RANGES, current.ageRange);
  fillSelect(persona.region, REGIONS, current.region);
  showAgeWarning();

  const save = async () => {
    await setPersona({ gender: persona.gender.value, ageRange: persona.age.value, region: persona.region.value });
    setStatus(persona.status, TEXT.saved, 'success');
    showAgeWarning();
    await renderTemplates();
  };
  for (const select of [persona.gender, persona.age, persona.region]) {
    select.addEventListener('change', () => void save());
  }

  persona.autoSend.checked = (await getPreferences()).autoSend;
  persona.autoSend.addEventListener('change', async () => {
    await setPreferences({ autoSend: persona.autoSend.checked });
    setStatus(persona.status, TEXT.saved, 'success');
  });
}

// ---------- 4. templates ----------

const tpl = {
  list: $('template-list'),
  form: /** @type {HTMLFormElement} */ ($('template-form')),
  title: $('template-form-title'),
  name: /** @type {HTMLInputElement} */ ($('tpl-name')),
  relation: /** @type {HTMLSelectElement} */ ($('tpl-relation')),
  gender: /** @type {HTMLSelectElement} */ ($('tpl-gender')),
  call: /** @type {HTMLInputElement} */ ($('tpl-call')),
  self: /** @type {HTMLInputElement} */ ($('tpl-self')),
  personality: /** @type {HTMLSelectElement} */ ($('tpl-personality')),
  style: /** @type {HTMLSelectElement} */ ($('tpl-style')),
  submit: $('tpl-submit'),
  cancel: $('tpl-cancel'),
  status: $('template-status'),
};
/** @type {string | null} */
let editingTemplateId = null;

function resetTemplateForm() {
  editingTemplateId = null;
  tpl.form.reset();
  fillSelect(tpl.relation, RELATIONS, RELATIONS[0].id);
  fillSelect(tpl.gender, GENDERS, GENDERS[0].id);
  fillSelect(tpl.personality, PERSONALITIES, PERSONALITIES[0].id);
  fillSelect(tpl.style, STYLES, STYLES[0].id);
  tpl.title.textContent = TEXT.addTemplate;
  tpl.submit.textContent = TEXT.addTemplate;
  tpl.cancel.hidden = true;
}

/** @param {import('../shared/catalog.js').Template} template */
function editTemplate(template) {
  editingTemplateId = template.id;
  tpl.name.value = template.name;
  tpl.relation.value = template.relationId;
  tpl.gender.value = template.gender;
  tpl.call.value = template.call ?? '';
  tpl.self.value = template.self ?? '';
  tpl.personality.value = template.personalityId;
  tpl.style.value = template.styleId;
  tpl.title.textContent = TEXT.editTemplate;
  tpl.submit.textContent = TEXT.saveTemplate;
  tpl.cancel.hidden = false;
  tpl.name.focus();
}

async function renderTemplates() {
  const [templates, { gender }] = await Promise.all([getTemplates(), getPersona()]);
  if (templates.length === 0) {
    tpl.list.replaceChildren(el('li', { className: 'empty', text: TEXT.noTemplates }));
    return;
  }
  tpl.list.replaceChildren(
    ...templates.map((template) => {
      const { call, self } = resolveAddress(template, gender);
      const style = findById(STYLES, template.styleId).label.toLocaleLowerCase('vi');
      const sub = `Gọi ${call}, xưng ${self}. ${findById(PERSONALITIES, template.personalityId).label}, ${style}.`;
      return el('li', {}, [
        el('div', { className: 'grow' }, [el('div', { className: 'name', text: template.name }), el('div', { className: 'sub', text: sub })]),
        el('button', { className: 'btn small', text: TEXT.edit, attrs: { type: 'button' }, on: { click: () => editTemplate(template) } }),
        el('button', {
          className: 'btn small danger',
          text: TEXT.remove,
          attrs: { type: 'button' },
          on: {
            click: async () => {
              if (!window.confirm(TEXT.confirmDeleteTemplate(template.name))) return;
              await setTemplates((await getTemplates()).filter((t) => t.id !== template.id));
              if (editingTemplateId === template.id) resetTemplateForm();
            },
          },
        }),
      ]);
    }),
  );
}

/** @param {SubmitEvent} event */
async function submitTemplate(event) {
  event.preventDefault();
  const template = normalizeTemplate({
    id: editingTemplateId ?? createId('tpl'),
    name: tpl.name.value,
    relationId: tpl.relation.value,
    gender: tpl.gender.value,
    call: tpl.call.value,
    self: tpl.self.value,
    personalityId: tpl.personality.value,
    styleId: tpl.style.value,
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
  resetTemplateForm();
  setStatus(tpl.status, TEXT.templateSaved, 'success');
}

async function initTemplates() {
  resetTemplateForm();
  await renderTemplates();
  tpl.form.addEventListener('submit', (event) => void submitTemplate(/** @type {SubmitEvent} */ (event)));
  tpl.cancel.addEventListener('click', resetTemplateForm);
  $('tpl-reset').addEventListener('click', async () => {
    if (!window.confirm(TEXT.confirmResetTemplates)) return;
    await setTemplates(DEFAULT_TEMPLATES.map((t) => ({ ...t })));
    resetTemplateForm();
  });
}

// ---------- 5. remembered people ----------

async function renderBindings() {
  const [bindings, templates] = await Promise.all([getBindings(), getTemplates()]);
  const list = $('binding-list');
  const entries = Object.entries(bindings).sort(([, a], [, b]) => b.updatedAt - a.updatedAt);
  if (entries.length === 0) {
    list.replaceChildren(el('li', { className: 'empty', text: TEXT.noBindings }));
    return;
  }
  list.replaceChildren(
    ...entries.map(([key, binding]) => {
      const template = templates.find((t) => t.id === binding.templateId);
      return el('li', {}, [
        el('div', { className: 'grow' }, [
          el('div', { className: 'name', text: binding.name || key }),
          el('div', { className: 'sub', text: template ? template.name : TEXT.missingTemplate }),
        ]),
        el('button', {
          className: 'btn small danger',
          text: TEXT.remove,
          attrs: { type: 'button' },
          on: { click: () => void setBinding(key, null) },
        }),
      ]);
    }),
  );
}

async function initBindings() {
  await renderBindings();
  $('clear-bindings').addEventListener('click', async () => {
    if (window.confirm(TEXT.confirmClearBindings)) await clearBindings();
  });
}

// ---------- 6. data ----------

async function removeOptionalHostPermissions() {
  const { origins = [] } = await chrome.permissions.getAll();
  const required = new Set(chrome.runtime.getManifest().host_permissions ?? []);
  const optional = origins.filter((origin) => !required.has(origin) && !origin.startsWith('https://www.facebook.com'));
  if (optional.length > 0) await chrome.permissions.remove({ origins: optional });
}

function initData() {
  $('clear-all').addEventListener('click', async () => {
    if (!window.confirm(TEXT.confirmClearAll)) return;
    await clearAll();
    await removeOptionalHostPermissions();
    setStatus($('data-status'), TEXT.cleared, 'success');
    window.setTimeout(() => window.location.reload(), 800);
  });
}

// ---------- live updates from other tabs / the content script ----------

chrome.storage.onChanged.addListener((changes) => {
  if (STORAGE_KEYS.templates in changes) void renderTemplates().then(renderBindings);
  if (STORAGE_KEYS.authorBindings in changes) void renderBindings();
  if (STORAGE_KEYS.preferences in changes) {
    void getPreferences().then((preferences) => {
      persona.autoSend.checked = preferences.autoSend;
    });
  }
});

await Promise.all([initConsent(), initAi(), initPersona(), initTemplates(), initBindings()]);
initData();
