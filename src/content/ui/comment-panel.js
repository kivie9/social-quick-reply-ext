import {
  EMOJI_LEVELS,
  GENDERS,
  LENGTHS,
  OCCASIONS,
  PERSONALITIES,
  REFINEMENTS,
  REGIONS,
  RELATIONS,
  STYLES,
  findById,
  resolveAddress,
} from '../../shared/catalog.js';
import { createElement } from '../../shared/dom.js';

/**
 * @typedef {import('../../shared/catalog.js').Template} Template
 * @typedef {import('../../shared/settings-model.js').CustomChoice} CustomChoice
 *
 * @typedef {'templates' | 'custom'} Tab
 *
 * @typedef {{
 *   tab: Tab,
 *   templates: Template[],
 *   selectedTemplateId: string | null,
 *   boundTemplateId: string | null,
 *   authorName: string,
 *   canBind: boolean,
 *   custom: CustomChoice | null,
 *   writerGender: 'male' | 'female',
 *   autoSend: boolean,
 * }} PanelData
 *
 * @typedef {{
 *   status: 'idle' | 'loading' | 'ready' | 'error',
 *   occasionText?: string,
 *   options?: string[],
 *   errorText?: string,
 *   showSettings?: boolean,
 * }} ResultsView
 *
 * @typedef {{
 *   onTabChange(tab: Tab): void,
 *   onSelectTemplate(id: string): void,
 *   onBindToggle(checked: boolean): void,
 *   onCustomChange(choice: CustomChoice): void,
 *   onWriteCustom(): void,
 *   onSaveTemplate(name: string): void,
 *   onRefine(id: string): void,
 *   onRetry(): void,
 *   onPickOption(text: string): void,
 *   onAutoSendToggle(checked: boolean): void,
 *   onOpenSettings(): void,
 *   onClose(): void,
 * }} PanelHandlers
 */

/**
 * Pointer presses inside the panel must not steal focus from the comment box,
 * except on form fields, which need focus to work.
 * @param {Event} event
 */
function keepFocusOutsideFields(event) {
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest('select, input, textarea, label')) return;
  event.preventDefault();
}

/**
 * The ✨ panel: two tabs (templates / custom), results and refine buttons.
 * All content is built with createElement + textContent; nothing is parsed as HTML.
 * @param {{ doc: Document, root: ShadowRoot, text: typeof import('../config.js').CONFIG.text, handlers: PanelHandlers }} options
 */
export function createCommentPanel({ doc, root, text, handlers }) {
  const el = (tag, options, children) => createElement(doc, tag, options, children);

  /** @type {PanelData} */
  let data = {
    tab: 'templates',
    templates: [],
    selectedTemplateId: null,
    boundTemplateId: null,
    authorName: '',
    canBind: false,
    custom: null,
    writerGender: 'female',
    autoSend: false,
  };
  /** @type {string | null} */
  let setupMessage = null;
  let naming = false;

  const tabButtons = /** @type {Record<Tab, HTMLElement>} */ ({
    templates: el('button', { className: 'tab', text: text.tabTemplates, attrs: { type: 'button', role: 'tab' }, on: { click: () => handlers.onTabChange('templates') } }),
    custom: el('button', { className: 'tab', text: text.tabCustom, attrs: { type: 'button', role: 'tab' }, on: { click: () => handlers.onTabChange('custom') } }),
  });
  const tabs = el('div', { className: 'tabs', attrs: { role: 'tablist' } }, [tabButtons.templates, tabButtons.custom]);

  const header = el('div', { className: 'header' }, [
    el('span', { className: 'brand', text: text.brand, attrs: { 'aria-hidden': 'true' } }),
    tabs,
    el('button', { className: 'icon-btn', text: '⚙', attrs: { type: 'button', 'aria-label': text.settings, title: text.settings }, on: { click: () => handlers.onOpenSettings() } }),
    el('button', { className: 'icon-btn', text: '✕', attrs: { type: 'button', 'aria-label': text.close, title: text.close }, on: { click: () => handlers.onClose() } }),
  ]);
  const body = el('div', { attrs: { role: 'tabpanel' } });
  const results = el('div', { className: 'results', attrs: { 'aria-live': 'polite' } });
  const notice = el('p', { className: 'notice', attrs: { role: 'status' } });

  // Choices on the left, suggestions on the right (stacks when narrow).
  const content = el('div', { className: 'content' }, [body, results]);
  const panel = el('section', { className: 'panel', attrs: { role: 'dialog', 'aria-label': text.panelTitle }, on: { mousedown: keepFocusOutsideFields } }, [
    header,
    content,
    notice,
  ]);
  panel.hidden = true;
  results.hidden = true;
  root.append(panel);

  // ---------- body ----------

  function renderSetup() {
    return el('div', { className: 'setup' }, [
      el('p', { className: 'notice error', text: setupMessage ?? '' }),
      el('button', { className: 'btn primary', text: text.openSettings, attrs: { type: 'button' }, on: { click: () => handlers.onOpenSettings() } }),
    ]);
  }

  /** @param {Template} template */
  /** @param {Template} template */
  function templateAddress(template) {
    const { call, self } = resolveAddress(template, data.writerGender);
    return text.addressLine(call, self);
  }

  /** @param {Template} template */
  function templateTone(template) {
    const style = findById(STYLES, template.styleId).label.toLocaleLowerCase('vi');
    return `${findById(PERSONALITIES, template.personalityId).label}, ${style}`;
  }

  function renderTemplates() {
    if (data.templates.length === 0) return el('p', { className: 'notice', text: text.noTemplates });

    const list = el(
      'div',
      { className: 'tpl-list' },
      data.templates.map((template) =>
        el(
          'button',
          {
            className: 'tpl',
            attrs: { type: 'button', 'aria-pressed': String(template.id === data.selectedTemplateId) },
            on: { click: () => handlers.onSelectTemplate(template.id) },
          },
          [
            el('span', { className: 'tpl-name' }, [
              el('span', { text: template.name }),
              ...(template.id === data.boundTemplateId ? [el('span', { className: 'badge', text: text.remembered })] : []),
            ]),
            el('span', { className: 'tpl-address', text: templateAddress(template) }),
            el('span', { className: 'tpl-tone', text: templateTone(template) }),
          ],
        ),
      ),
    );

    const children = [list];
    if (data.canBind && data.selectedTemplateId) {
      const checkbox = el('input', {
        attrs: { type: 'checkbox' },
        on: { change: (event) => handlers.onBindToggle(/** @type {HTMLInputElement} */ (event.target).checked) },
      });
      /** @type {HTMLInputElement} */ (checkbox).checked = data.boundTemplateId === data.selectedTemplateId;
      children.push(el('label', { className: 'check' }, [checkbox, doc.createTextNode(text.rememberFor(data.authorName))]));
    }
    return el('div', { className: 'tpl-list' }, children);
  }

  /**
   * @param {string} label
   * @param {keyof CustomChoice} key
   * @param {readonly { id: string, label: string }[]} items
   * @param {boolean} [wide]
   */
  function selectField(label, key, items, wide = false) {
    const select = /** @type {HTMLSelectElement} */ (
      el('select', {
        on: {
          change: (event) => {
            if (!data.custom) return;
            data.custom = { ...data.custom, [key]: /** @type {HTMLSelectElement} */ (event.target).value };
            handlers.onCustomChange(data.custom);
          },
        },
      }, items.map((item) => el('option', { text: item.label, attrs: { value: item.id } })))
    );
    select.value = String(data.custom?.[key] ?? '');
    return el('label', { className: wide ? 'field wide' : 'field' }, [el('span', { text: label }), select]);
  }

  function renderNaming() {
    const input = /** @type {HTMLInputElement} */ (el('input', { attrs: { type: 'text', maxlength: '40', placeholder: text.templateNamePlaceholder, 'aria-label': text.templateNamePlaceholder } }));
    const submit = () => {
      const name = input.value.trim();
      if (!name) {
        input.focus();
        return;
      }
      naming = false;
      handlers.onSaveTemplate(name);
    };
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') submit();
      if (event.key === 'Escape') {
        event.stopPropagation();
        naming = false;
        renderBody();
      }
    });
    queueMicrotask(() => input.focus());
    return el('div', { className: 'row' }, [
      el('label', { className: 'field', attrs: { style: 'flex:1' } }, [input]),
      el('button', { className: 'btn primary', text: text.save, attrs: { type: 'button' }, on: { click: submit } }),
      el('button', { className: 'btn', text: text.cancel, attrs: { type: 'button' }, on: { click: () => { naming = false; renderBody(); } } }),
    ]);
  }

  function renderCustom() {
    const f = text.fields;
    const readComments = /** @type {HTMLInputElement} */ (
      el('input', {
        attrs: { type: 'checkbox' },
        on: {
          change: (event) => {
            if (!data.custom) return;
            data.custom = { ...data.custom, readComments: /** @type {HTMLInputElement} */ (event.target).checked };
            handlers.onCustomChange(data.custom);
          },
        },
      })
    );
    readComments.checked = Boolean(data.custom?.readComments);

    return el('div', { className: 'tpl-list' }, [
      el('div', { className: 'form' }, [
        selectField(f.relation, 'relationId', RELATIONS, true),
        selectField(f.gender, 'gender', GENDERS),
        selectField(f.personality, 'personalityId', PERSONALITIES),
        selectField(f.occasion, 'occasionId', OCCASIONS),
        selectField(f.style, 'styleId', STYLES),
        selectField(f.length, 'lengthId', LENGTHS),
        selectField(f.emoji, 'emojiId', EMOJI_LEVELS),
        selectField(f.region, 'regionId', REGIONS),
      ]),
      el('label', { className: 'check' }, [readComments, doc.createTextNode(f.readComments)]),
      naming
        ? renderNaming()
        : el('div', { className: 'row' }, [
            el('button', { className: 'btn primary', text: text.write, attrs: { type: 'button' }, on: { click: () => handlers.onWriteCustom() } }),
            el('button', { className: 'btn', text: text.saveAsTemplate, attrs: { type: 'button' }, on: { click: () => { naming = true; renderBody(); } } }),
          ]),
    ]);
  }

  function renderBody() {
    tabs.hidden = Boolean(setupMessage);
    for (const [tab, button] of Object.entries(tabButtons)) {
      button.setAttribute('aria-selected', String(tab === data.tab));
    }
    if (setupMessage) body.replaceChildren(renderSetup());
    else body.replaceChildren(data.tab === 'templates' ? renderTemplates() : renderCustom());
  }

  // ---------- results ----------

  function renderSendControls() {
    const toggle = /** @type {HTMLInputElement} */ (
      el('input', {
        attrs: { type: 'checkbox', role: 'switch' },
        on: { change: (event) => handlers.onAutoSendToggle(/** @type {HTMLInputElement} */ (event.target).checked) },
      })
    );
    toggle.checked = data.autoSend;
    return el('div', { className: 'send-controls' }, [
      el('label', { className: 'switch' }, [toggle, el('span', { className: 'switch-track', attrs: { 'aria-hidden': 'true' } }), el('span', { text: text.autoSend })]),
      el('p', { className: 'hint', text: data.autoSend ? text.pickHintAutoSend : text.pickHint }),
    ]);
  }

  /** @param {ResultsView} view */
  function renderResults(view) {
    results.hidden = view.status === 'idle' || Boolean(setupMessage);
    content.classList.toggle('split', !results.hidden);
    if (view.status === 'loading') {
      results.replaceChildren(
        el('span', { className: 'occasion', text: text.loading }),
        el('div', { className: 'sheet' }, [el('div', { className: 'skeleton' }), el('div', { className: 'skeleton' }), el('div', { className: 'skeleton' })]),
      );
      return;
    }
    if (view.status === 'error') {
      const actions = [el('button', { className: 'btn', text: text.retry, attrs: { type: 'button' }, on: { click: () => handlers.onRetry() } })];
      if (view.showSettings) {
        actions.unshift(el('button', { className: 'btn primary', text: text.openSettings, attrs: { type: 'button' }, on: { click: () => handlers.onOpenSettings() } }));
      }
      results.replaceChildren(el('p', { className: 'notice error', text: view.errorText ?? '' }), el('div', { className: 'row' }, actions));
      return;
    }
    if (view.status === 'ready') {
      results.replaceChildren(
        ...(view.occasionText ? [el('span', { className: 'occasion', text: view.occasionText })] : []),
        el(
          'div',
          { className: 'sheet' },
          (view.options ?? []).map((option) =>
            el('button', { className: 'option', text: option, attrs: { type: 'button' }, on: { click: () => handlers.onPickOption(option) } }),
          ),
        ),
        el(
          'div',
          { className: 'row refine' },
          REFINEMENTS.map((r) => el('button', { className: 'btn', text: r.label, attrs: { type: 'button' }, on: { click: () => handlers.onRefine(r.id) } })),
        ),
        renderSendControls(),
      );
      return;
    }
    results.replaceChildren();
  }

  return Object.freeze({
    open() {
      panel.hidden = false;
    },
    close() {
      panel.hidden = true;
      naming = false;
    },
    isOpen() {
      return !panel.hidden;
    },
    /** Natural content height, independent of the current max-height. */
    contentHeight() {
      const border = panel.offsetHeight - panel.clientHeight;
      return panel.scrollHeight + border;
    },
    /** @param {{ top: number, left: number, maxHeight: number, width: number }} position */
    place({ top, left, maxHeight, width }) {
      panel.style.width = `${Math.round(width)}px`;
      panel.style.top = `${Math.round(top)}px`;
      panel.style.left = `${Math.round(left)}px`;
      panel.style.maxHeight = `${Math.round(maxHeight)}px`;
    },
    /** @param {string | null} message  non-null shows the setup screen */
    setSetup(message) {
      setupMessage = message;
      renderBody();
      renderResults({ status: 'idle' });
    },
    /** @param {Partial<PanelData>} patch */
    setData(patch) {
      data = { ...data, ...patch };
      renderBody();
      if ('autoSend' in patch) results.querySelector('.send-controls')?.replaceWith(renderSendControls());
    },
    /** @param {ResultsView} view */
    setResults(view) {
      renderResults(view);
    },
    /** @param {string} message @param {'info' | 'error' | 'success'} [kind] */
    setNotice(message, kind = 'info') {
      notice.textContent = message;
      notice.className = kind === 'info' ? 'notice' : `notice ${kind}`;
    },
  });
}
