// The "Danh mục" page: everything the suggestion lists are made of, in one
// place. Built-in entries can be edited too: an edit is saved as an override
// and can be restored to the built-in version. The user adds and deletes their
// own entries. Any entry, built-in or not, can be switched off to hide it from
// the pickers. What is saved here shows up in the template form, in the ✨
// panel and in the prompt (see getCustomCatalog in shared/storage.js).
import {
  BASE_CALL_WORDS,
  BASE_SELF_WORDS,
  builtInPersonalities,
  builtInRelations,
  builtInStyles,
  callWords,
  selfWords,
} from '../shared/catalog.js';
import { isHidden, isOverridden, isWordHidden } from '../shared/catalog.js';
import { getCustomCatalog, updateCustomCatalog } from '../shared/storage.js';
import { createId } from '../shared/settings-model.js';
import { attachCombo } from './combobox.js';

/**
 * @typedef {{
 *   name: string, label: string, placeholder?: string, required?: boolean, maxlength: number,
 *   multiline?: boolean, wide?: boolean, words?: () => readonly string[], help?: string,
 * }} Field
 * @typedef {{
 *   key: 'relations' | 'personalities' | 'styles',
 *   title: string, intro: string, addLabel: string, empty: string, idPrefix: string, formHint: string,
 *   fields: Field[],
 *   builtIn: () => readonly any[],
 *   describe: (item: any) => string,
 *   toValues: (item: any) => Record<string, string>,
 *   fromValues: (values: Record<string, string>, id: string) => any,
 * }} Section
 */

/** @param {{ call: Record<string, string> }} relation */
const sayCall = (relation) => (relation.call.male === relation.call.female ? relation.call.male : `${relation.call.male}/${relation.call.female}`);

/** @type {Section[]} */
const SECTIONS = [
  {
    key: 'relations',
    title: 'Người nhận',
    intro: 'Kiểu người bạn viết cho, kèm cách gọi và cách xưng. Hiện ở ô "Người nhận là" khi tạo kiểu nói chuyện hoặc viết tùy chỉnh.',
    addLabel: '＋ Thêm kiểu người nhận',
    empty: 'Chưa có kiểu nào do bạn thêm.',
    idPrefix: 'rel',
    formHint: 'Ô nữ để trống thì dùng chung một từ với ô nam. Ví dụ "Chú/cô": nam gọi "chú", nữ gọi "cô".',
    fields: [
      { name: 'label', label: 'Tên hiển thị', placeholder: 'Mợ', required: true, maxlength: 40, wide: true },
      { name: 'call', label: 'Gọi người nhận là (nam, hoặc chung)', placeholder: 'mợ', required: true, maxlength: 20, words: callWords },
      { name: 'callFemale', label: 'Gọi người nhận là (nữ, để trống nếu giống)', placeholder: 'dì', maxlength: 20, words: callWords },
      { name: 'self', label: 'Tự xưng là (nam, hoặc chung)', placeholder: 'cháu', maxlength: 20, words: selfWords },
      { name: 'selfFemale', label: 'Tự xưng là (nữ, để trống nếu giống)', placeholder: 'cháu', maxlength: 20, words: selfWords },
      { name: 'tone', label: 'Giọng điệu (không bắt buộc)', placeholder: 'lễ phép, thân', maxlength: 60, wide: true },
    ],
    builtIn: builtInRelations,
    describe: (r) => `Gọi ${sayCall(r)}, xưng ${r.self.male === r.self.female ? r.self.male : `${r.self.male}/${r.self.female}`} · ${r.tone}`,
    toValues: (r) => ({
      label: r.label,
      call: r.call.male,
      callFemale: r.call.female === r.call.male ? '' : r.call.female,
      self: r.self.male,
      selfFemale: r.self.female === r.self.male ? '' : r.self.female,
      tone: r.tone,
    }),
    fromValues: (v, id) => ({
      id,
      label: v.label,
      call: { male: v.call, female: v.callFemale || v.call },
      self: { male: v.self, female: v.selfFemale || v.self },
      tone: v.tone,
    }),
  },
  {
    key: 'personalities',
    title: 'Tính cách',
    intro: 'Người viết là người thế nào. Các quy tắc được gửi cho AI để câu viết đúng giọng.',
    addLabel: '＋ Thêm tính cách',
    empty: 'Bạn chưa thêm tính cách nào.',
    idPrefix: 'per',
    formHint: 'Mỗi dòng trong ô quy tắc là một quy tắc gửi cho AI.',
    fields: [
      { name: 'label', label: 'Tên', placeholder: 'Điềm đạm, sâu sắc', required: true, maxlength: 40 },
      { name: 'summary', label: 'Mô tả ngắn', placeholder: 'Ít lời, nói trúng ý', maxlength: 80 },
      { name: 'rules', label: 'Quy tắc cho AI (mỗi dòng một quy tắc)', placeholder: 'Câu ngắn gọn\nKhông dùng tiếng lóng\nTối đa 1 emoji', maxlength: 1000, multiline: true, wide: true },
    ],
    builtIn: builtInPersonalities,
    describe: (p) => `${p.summary}. ${p.rules.join('; ')}.`,
    toValues: (p) => ({ label: p.label, summary: p.summary, rules: p.rules.join('\n') }),
    fromValues: (v, id) => ({ id, label: v.label, summary: v.summary, rules: v.rules.split('\n') }),
  },
  {
    key: 'styles',
    title: 'Phong cách',
    intro: 'Màu sắc của câu: vui, ấm áp, trang trọng... Phần chỉ dẫn được gửi nguyên văn cho AI.',
    addLabel: '＋ Thêm phong cách',
    empty: 'Bạn chưa thêm phong cách nào.',
    idPrefix: 'sty',
    formHint: 'Phần chỉ dẫn là đoạn được gửi nguyên văn cho AI.',
    fields: [
      { name: 'label', label: 'Tên', placeholder: 'Dí dỏm', required: true, maxlength: 40 },
      { name: 'summary', label: 'Mô tả ngắn', placeholder: 'Đùa duyên, không lố', maxlength: 100 },
      { name: 'instruction', label: 'Chỉ dẫn cho AI', placeholder: 'đùa duyên dáng, một chút chơi chữ, không lố, không mỉa mai', maxlength: 200, multiline: true, wide: true },
    ],
    builtIn: builtInStyles,
    describe: (s) => s.summary,
    toValues: (s) => ({ label: s.label, summary: s.summary, instruction: s.instruction }),
    fromValues: (v, id) => ({ id, label: v.label, summary: v.summary, instruction: v.instruction }),
  },
];

/**
 * @param {{
 *   $: (id: string) => HTMLElement,
 *   el: (tag: string, options?: any, children?: Node[]) => HTMLElement,
 *   setStatus: (target: HTMLElement, message: string, kind?: 'info' | 'success' | 'error') => void,
 *   toast: (message: string) => void,
 *   initial: (name: string) => string,
 *   confirm: (options: { message: string, confirmLabel?: string, danger?: boolean }) => Promise<boolean>,
 *   onChange: () => void,
 * }} ui
 */
export function createCatalogPage(ui) {
  const { el } = ui;

  /** @param {Section} section */
  function buildSection(section) {
    const p = section.idPrefix;
    const list = el('ul', { className: 'list tiles', attrs: { id: `${p}-list` } });
    const status = el('p', { className: 'status wide', attrs: { id: `${p}-status`, role: 'status' } });
    const addButton = el('button', { className: 'btn', text: section.addLabel, attrs: { type: 'button' } });
    /** @type {string | null} */
    let editingId = null;

    /** @type {Record<string, HTMLInputElement | HTMLTextAreaElement>} */
    const inputs = {};
    // Same layout as the template form: a title, fields in pairs (full-width
    // where marked), a hint line, then the buttons.
    const addTitle = section.addLabel.replace('＋ ', '');
    const editTitle = addTitle.replace('Thêm', 'Sửa');
    const formTitle = el('h2', { className: 'wide', text: addTitle });
    const form = el('form', { className: 'grid editor', attrs: { novalidate: '', hidden: '' } }, [
      formTitle,
      ...section.fields.map((field) => {
        const input = /** @type {HTMLInputElement | HTMLTextAreaElement} */ (
          el(field.multiline ? 'textarea' : 'input', {
            attrs: { ...(field.multiline ? { rows: '4' } : { type: 'text' }), maxlength: String(field.maxlength), placeholder: field.placeholder ?? '', spellcheck: 'false' },
          })
        );
        inputs[field.name] = input;
        const wide = Boolean(field.wide || field.multiline);
        return el('label', { className: wide ? 'field wide' : 'field' }, [document.createTextNode(field.label), input]);
      }),
      el('p', { className: 'hint wide', text: section.formHint }),
      el('div', { className: 'actions wide' }, [
        el('button', { className: 'btn primary', text: 'Lưu', attrs: { type: 'submit' } }),
        el('button', { className: 'btn', text: 'Hủy', attrs: { type: 'button' }, on: { click: close } }),
      ]),
      status,
    ]);
    for (const field of section.fields) if (field.words) attachCombo(/** @type {HTMLInputElement} */ (inputs[field.name]), field.words);

    function close() {
      editingId = null;
      form.hidden = true;
      addButton.hidden = false;
    }

    /** @param {any} item */
    function open(item) {
      editingId = item?.id ?? null;
      formTitle.textContent = item ? editTitle : addTitle;
      form.reset();
      if (item) for (const [name, value] of Object.entries(section.toValues(item))) inputs[name].value = value;
      ui.setStatus(status, '');
      form.hidden = false;
      addButton.hidden = true;
      inputs.label.focus();
    }

    /**
     * The on/off switch of a row: off means hidden from the pickers, not deleted.
     * @param {any} item
     */
    function activeSwitch(item) {
      const on = !isHidden(section.key, item.id);
      const label = `${on ? 'Ẩn' : 'Dùng lại'} ${item.label}`;
      const input = /** @type {HTMLInputElement} */ (el('input', { attrs: { type: 'checkbox', role: 'switch', 'aria-label': label, title: label } }));
      input.checked = on;
      input.addEventListener('change', async () => {
        const hidden = (await getCustomCatalog()).hidden;
        const rest = hidden[section.key].filter((id) => id !== item.id);
        await updateCustomCatalog({ hidden: { ...hidden, [section.key]: input.checked ? rest : [...rest, item.id] } });
        ui.onChange();
      });
      return el('label', { className: 'switch row-switch' }, [input, el('span', { className: 'switch-track', attrs: { 'aria-hidden': 'true' } })]);
    }

    async function render() {
      const custom = (await getCustomCatalog())[section.key];
      const builtIn = section.builtIn().map((item) => {
        const edited = isOverridden(section.key, item.id);
        return el('li', { className: isHidden(section.key, item.id) ? 'built-in is-off' : 'built-in' }, [
          el('span', { className: 'avatar', text: ui.initial(item.label), attrs: { 'aria-hidden': 'true' } }),
          el('div', { className: 'grow' }, [el('div', { className: 'name', text: item.label }), el('div', { className: 'sub', text: section.describe(item) })]),
          el('span', { className: edited ? 'tag primary' : 'tag', text: edited ? 'Đã sửa' : 'Có sẵn' }),
          activeSwitch(item),
          el('div', { className: 'row-actions' }, [
            el('button', { className: 'btn small ghost', text: 'Sửa', attrs: { type: 'button', 'aria-label': `Sửa ${item.label}` }, on: { click: () => open(item) } }),
            ...(edited
              ? [
                  el('button', {
                    className: 'btn small ghost',
                    text: 'Khôi phục',
                    attrs: { type: 'button', 'aria-label': `Khôi phục ${item.label} về mặc định` },
                    on: {
                      click: async () => {
                        if (!(await ui.confirm({ message: `Khôi phục "${item.label}" về bản mặc định? Các chỉnh sửa của bạn sẽ mất.`, confirmLabel: 'Khôi phục', danger: true }))) return;
                        const { overrides } = await getCustomCatalog();
                        await updateCustomCatalog({ overrides: { ...overrides, [section.key]: overrides[section.key].filter((o) => o.id !== item.id) } });
                        ui.onChange();
                      },
                    },
                  }),
                ]
              : []),
          ]),
        ]);
      });
      const own = custom.map((item) =>
        el('li', { className: isHidden(section.key, item.id) ? 'is-off' : '' }, [
          el('span', { className: 'avatar', text: ui.initial(item.label), attrs: { 'aria-hidden': 'true' } }),
          el('div', { className: 'grow' }, [el('div', { className: 'name', text: item.label }), el('div', { className: 'sub', text: section.describe(item) })]),
          el('span', { className: 'tag primary', text: 'Của bạn' }),
          activeSwitch(item),
          el('div', { className: 'row-actions' }, [
            el('button', { className: 'btn small ghost', text: 'Sửa', attrs: { type: 'button', 'aria-label': `Sửa ${item.label}` }, on: { click: () => open(item) } }),
            el('button', {
              className: 'btn small danger subtle',
              text: 'Xóa',
              attrs: { type: 'button', 'aria-label': `Xóa ${item.label}` },
              on: {
                click: async () => {
                  if (!(await ui.confirm({ message: `Xóa "${item.label}"? Kiểu nói chuyện đang dùng sẽ quay về lựa chọn đầu tiên. Ẩn bằng công tắc thì mục vẫn được giữ.`, confirmLabel: 'Xóa', danger: true }))) return;
                  await updateCustomCatalog({ [section.key]: custom.filter((c) => c.id !== item.id) });
                  ui.onChange();
                },
              },
            }),
          ]),
        ]),
      );
      list.replaceChildren(...own, ...(own.length === 0 ? [el('li', { className: 'empty', text: section.empty })] : []), ...builtIn);
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      /** @type {Record<string, string>} */
      const values = {};
      for (const field of section.fields) values[field.name] = inputs[field.name].value.trim();
      const missing = section.fields.find((field) => field.required && !values[field.name]);
      if (missing) {
        ui.setStatus(status, `Cần nhập "${missing.label}".`, 'error');
        inputs[missing.name].focus();
        return;
      }
      const saved = section.fromValues(values, editingId ?? createId(section.idPrefix));
      if (editingId && section.builtIn().some((item) => item.id === editingId)) {
        // An edited built-in entry is kept as an override under its built-in id.
        const { overrides } = await getCustomCatalog();
        await updateCustomCatalog({ overrides: { ...overrides, [section.key]: [...overrides[section.key].filter((o) => o.id !== editingId), saved] } });
      } else {
        const custom = (await getCustomCatalog())[section.key];
        await updateCustomCatalog({ [section.key]: editingId ? custom.map((c) => (c.id === editingId ? saved : c)) : [...custom, saved] });
      }
      close();
      ui.toast('Đã lưu.');
      ui.onChange();
    });
    form.addEventListener('keydown', (event) => {
      if (/** @type {KeyboardEvent} */ (event).key === 'Escape') close();
    });
    addButton.addEventListener('click', () => open(null));

    const card = el('section', { className: 'card', attrs: { 'aria-labelledby': `${p}-title` } }, [
      el('div', { className: 'step-head' }, [
        el('div', { className: 'grow' }, [el('h2', { text: section.title, attrs: { id: `${p}-title` } }), el('p', { className: 'muted', text: section.intro })]),
        addButton,
      ]),
      // List and editor sit side by side on wide screens, stacked otherwise.
      el('div', { className: 'section-body' }, [form, list]),
    ]);
    return { card, render };
  }

  /**
   * One list of address words: the built-in ones as plain tags, the user's own
   * as tags that can be removed.
   * @param {{ key: 'callWords' | 'selfWords', title: string, intro: string, base: readonly string[], placeholder: string }} spec
   */
  function buildWords(spec) {
    const chips = el('div', { className: 'word-tags' });
    const input = /** @type {HTMLInputElement} */ (el('input', { attrs: { type: 'text', maxlength: '20', placeholder: spec.placeholder, 'aria-label': `Thêm từ: ${spec.title}` } }));
    const add = el('button', { className: 'btn', text: 'Thêm', attrs: { type: 'button' } });

    /**
     * One word as a button: pressing it switches the word off (hidden from the
     * suggestions, not deleted) or back on.
     * @param {string} word
     * @param {null} _unused
     * @param {boolean} own
     * @param {HTMLElement[]} [extra]
     */
    function wordTag(word, _unused, own, extra = []) {
      const off = isWordHidden(spec.key, word);
      return el('span', { className: `word${own ? ' own' : ''}${off ? ' is-off' : ''}` }, [
        el('button', {
          className: 'word-toggle',
          text: word,
          attrs: { type: 'button', 'aria-pressed': String(!off), title: off ? `Dùng lại "${word}"` : `Ẩn "${word}" khỏi gợi ý` },
          on: {
            click: async () => {
              const hidden = (await getCustomCatalog()).hidden;
              const rest = hidden[spec.key].filter((w) => w !== word);
              await updateCustomCatalog({ hidden: { ...hidden, [spec.key]: off ? rest : [...rest, word] } });
              ui.onChange();
            },
          },
        }),
        ...extra,
      ]);
    }

    async function render() {
      const mine = (await getCustomCatalog())[spec.key];
      chips.replaceChildren(
        ...spec.base.map((word) => wordTag(word, null, false)),
        ...mine.map((word) =>
          wordTag(word, null, true, [
            el('button', {
              className: 'word-x',
              text: '✕',
              attrs: { type: 'button', 'aria-label': `Xóa từ ${word}` },
              on: {
                click: async () => {
                  await updateCustomCatalog({ [spec.key]: mine.filter((w) => w !== word) });
                  ui.onChange();
                },
              },
            }),
          ]),
        ),
      );
    }
    async function submit() {
      const word = input.value.trim();
      if (!word) return;
      const mine = (await getCustomCatalog())[spec.key];
      input.value = '';
      if (mine.includes(word) || spec.base.includes(word)) return;
      await updateCustomCatalog({ [spec.key]: [...mine, word] });
      ui.onChange();
    }
    add.addEventListener('click', () => void submit());
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        void submit();
      }
    });
    const block = el('div', { className: 'words-block' }, [
      el('h3', { text: spec.title }),
      el('p', { className: 'muted', text: spec.intro }),
      chips,
      el('div', { className: 'input-row' }, [input, add]),
    ]);
    return { block, render };
  }

  const sections = SECTIONS.map(buildSection);
  const call = buildWords({ key: 'callWords', title: 'Từ để gọi người nhận', intro: 'Gợi ý ở ô "Gọi người nhận là". Bấm vào từ để ẩn hoặc hiện trong gợi ý. Từ do bạn thêm có dấu ✕ để xóa hẳn.', base: BASE_CALL_WORDS, placeholder: 'anh Hai' });
  const self = buildWords({ key: 'selfWords', title: 'Từ để tự xưng', intro: 'Gợi ý ở ô "Tự xưng là".', base: BASE_SELF_WORDS, placeholder: 'con' });
  const wordsCard = el('section', { className: 'card words-card', attrs: { 'aria-labelledby': 'words-title' } }, [
    el('div', { className: 'step-head' }, [
      el('div', { className: 'grow' }, [
        el('h2', { text: 'Từ xưng hô', attrs: { id: 'words-title' } }),
        el('p', { className: 'muted', text: 'Các từ có trong danh sách thả xuống của hai ô gọi và xưng. Gõ từ khác vào ô đó vẫn được; từ thêm ở đây sẽ có trong danh sách gợi ý.' }),
      ]),
    ]),
    call.block,
    self.block,
  ]);

  /**
   * One tab per kind of entry, in the order the template form asks for them:
   * who they are, what you call them, then how you sound.
   */
  const byKey = Object.fromEntries(sections.map((s, i) => [SECTIONS[i].key, { id: SECTIONS[i].key, label: SECTIONS[i].title, node: s.card }]));
  const tabs = [byKey.relations, { id: 'words', label: 'Từ xưng hô', node: wordsCard }, byKey.personalities, byKey.styles];
  /** @type {string} */
  let activeTab = tabs[0].id;

  /** @param {HTMLElement} bar */
  function showTab(bar, id) {
    activeTab = id;
    for (const tab of tabs) tab.node.hidden = tab.id !== id;
    for (const button of bar.querySelectorAll('[role="tab"]')) {
      const selected = /** @type {HTMLElement} */ (button).dataset.tab === id;
      button.setAttribute('aria-selected', String(selected));
      /** @type {HTMLElement} */ (button).tabIndex = selected ? 0 : -1;
    }
  }

  const renderers = [...sections.map((s) => s.render), call.render, self.render];
  return {
    /** Fills the page's container with the menu and the cards. */
    mount(root) {
      const bar = el('div', { className: 'subtabs', attrs: { role: 'tablist', 'aria-orientation': 'vertical', 'aria-label': 'Loại danh mục' } },
        tabs.map((tab) =>
          el('button', {
            className: 'subtab',
            text: tab.label,
            attrs: { type: 'button', role: 'tab', 'data-tab': tab.id, 'aria-selected': 'false' },
            on: { click: () => showTab(bar, tab.id) },
          }),
        ),
      );
      // Arrow keys move between tabs, as in any tab list.
      bar.addEventListener('keydown', (event) => {
        const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
        const step = keys[/** @type {KeyboardEvent} */ (event).key];
        if (!step) return;
        const index = tabs.findIndex((t) => t.id === activeTab);
        const next = tabs[(index + step + tabs.length) % tabs.length];
        showTab(bar, next.id);
        /** @type {HTMLElement | null} */ (bar.querySelector(`[data-tab="${next.id}"]`))?.focus();
      });
      // Menu on the left, the chosen list on the right.
      const panels = el('div', { className: 'catalog-panels' }, tabs.map((t) => t.node));
      root.replaceChildren(el('div', { className: 'catalog-layout' }, [bar, panels]));
      showTab(bar, activeTab);
    },
    async render() {
      await Promise.all(renderers.map((render) => render()));
    },
  };
}
