import {
  EMOJI_LEVELS,
  GENDERS,
  LENGTHS,
  LENGTH_CHARS,
  OCCASIONS,
  activePersonalities,
  activeStyles,
  allPersonalities,
  REFINEMENTS,
  REGIONS,
  RELATIONS,
  allStyles,
  findById,
  findRelationChoice,
  relationChoiceId,
  relationChoices,
  resolveAddress,
} from '../../shared/catalog.js';
import { createElement } from '../../shared/dom.js';
import { THEMES } from '../../shared/themes.js';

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
 *   writerRegion: string,
 *   autoSend: boolean,
 *   autoRemember: boolean,
 *   readComments: boolean,
 *   autoGenerate: boolean,
 *   lengthId: string,
 *   lengthChars: number,
 *   theme: string,
 * }} PanelData
 *
 * @typedef {{
 *   status: 'idle' | 'start' | 'loading' | 'ready' | 'error',
 *   occasionText?: string,
 *   options?: string[],
 *   errorText?: string,
 *   showSettings?: boolean,
 *   votes?: Map<string, 'up' | 'down'>,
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
 *   onAutoRememberToggle(checked: boolean): void,
 *   onAutoGenerateToggle(checked: boolean): void,
 *   onGenerate(): void,
 *   onLengthChange(lengthId: string, lengthChars: number): void,
 *   onReadCommentsToggle(checked: boolean): void,
 *   onThemeChange(id: string): void,
 *   onVote(text: string, vote: 'up' | 'down' | null): void,
 *   onOpenSettings(): void,
 *   onClose(): void,
 *   onLayoutChange?(): void,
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
    writerRegion: 'north',
    autoSend: false,
    autoRemember: false,
    readComments: false,
    autoGenerate: true,
    lengthId: 'medium',
    lengthChars: LENGTH_CHARS.fallback,
    theme: THEMES[0].id,
  };
  /** @type {string | null} */
  let setupMessage = null;
  let naming = false;

  const tabButtons = /** @type {Record<Tab, HTMLElement>} */ ({
    templates: el('button', { className: 'tab', text: text.tabTemplates, attrs: { type: 'button', role: 'tab' }, on: { click: () => handlers.onTabChange('templates') } }),
    custom: el('button', { className: 'tab', text: text.tabCustom, attrs: { type: 'button', role: 'tab' }, on: { click: () => handlers.onTabChange('custom') } }),
  });
  const tabs = el('div', { className: 'tabs', attrs: { role: 'tablist' } }, [tabButtons.templates, tabButtons.custom]);

  // 🎨 opens a row of looks; picking one restyles the panel at once.
  const themeBar = el('div', { className: 'theme-bar', attrs: { role: 'group', 'aria-label': text.theme } });
  themeBar.hidden = true;
  const themeButton = el('button', {
    className: 'icon-btn',
    text: '🎨',
    attrs: { type: 'button', 'aria-label': text.theme, title: text.theme, 'aria-expanded': 'false' },
    on: {
      click: () => {
        themeBar.hidden = !themeBar.hidden;
        themeButton.setAttribute('aria-expanded', String(!themeBar.hidden));
        renderThemeBar();
        handlers.onLayoutChange?.();
      },
    },
  });

  function renderThemeBar() {
    if (themeBar.hidden) return;
    themeBar.replaceChildren(
      ...THEMES.map((theme) => {
        const dot = el('span', { className: 'theme-dot', attrs: { 'aria-hidden': 'true' } });
        dot.style.setProperty('--sw-bg', theme.swatch.bg);
        dot.style.setProperty('--sw-accent', theme.swatch.accent);
        return el(
          'button',
          {
            className: 'theme-chip',
            attrs: { type: 'button', title: theme.hint, 'aria-pressed': String(theme.id === data.theme) },
            on: { click: () => handlers.onThemeChange(theme.id) },
          },
          [dot, el('span', { text: theme.label })],
        );
      }),
    );
  }

  const header = el('div', { className: 'header' }, [
    el('span', { className: 'brand', text: text.brand, attrs: { 'aria-hidden': 'true' } }),
    tabs,
    themeButton,
    el('button', { className: 'icon-btn', text: '⚙', attrs: { type: 'button', 'aria-label': text.settings, title: text.settings }, on: { click: () => handlers.onOpenSettings() } }),
    el('button', { className: 'icon-btn', text: '✕', attrs: { type: 'button', 'aria-label': text.close, title: text.close }, on: { click: () => handlers.onClose() } }),
  ]);
  const body = el('div', { attrs: { role: 'tabpanel' } });
  const results = el('div', { className: 'results', attrs: { 'aria-live': 'polite' } });
  const notice = el('p', { className: 'notice', attrs: { role: 'status' } });

  const optionsBody = el('div', { className: 'opts-body' });
  const options = el('details', { className: 'opts' }, [el('summary', { text: text.options }), optionsBody]);
  options.hidden = true;

  // Choices on the left, suggestions on the right (stacks when narrow).
  const content = el('div', { className: 'content' }, [body, results]);
  const panel = el('section', { className: 'panel', attrs: { role: 'dialog', 'aria-label': text.panelTitle }, on: { mousedown: keepFocusOutsideFields } }, [
    header,
    themeBar,
    content,
    options,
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
    const { call, self } = resolveAddress(template, data.writerGender, data.writerRegion);
    return text.addressLine(call, self);
  }

  /** @param {Template} template */
  function templateTone(template) {
    const style = findById(allStyles(), template.styleId).label.toLocaleLowerCase('vi');
    return `${findById(allPersonalities(), template.personalityId).label}, ${style}`;
  }

  function renderTemplates() {
    if (data.templates.length === 0) return el('p', { className: 'notice', text: text.noTemplates });

    // One compact row of chips instead of a tall list; the chosen one is described below it.
    const chips = el(
      'div',
      { className: 'chips', attrs: { role: 'group', 'aria-label': text.tabTemplates } },
      data.templates.map((template) =>
        el(
          'button',
          {
            className: 'chip',
            attrs: {
              type: 'button',
              'aria-pressed': String(template.id === data.selectedTemplateId),
              title: `${templateAddress(template)} · ${templateTone(template)}`,
            },
            on: { click: () => handlers.onSelectTemplate(template.id) },
          },
          [
            el('span', { text: template.name }),
            ...(template.id === data.boundTemplateId ? [el('span', { className: 'badge', text: text.remembered })] : []),
          ],
        ),
      ),
    );

    const selected = data.templates.find((template) => template.id === data.selectedTemplateId);
    const children = [chips];
    if (selected) {
      const line = [
        el('p', { className: 'tpl-detail' }, [
          el('strong', { text: templateAddress(selected) }),
          el('span', { text: ` · ${templateTone(selected)}` }),
        ]),
      ];
      if (data.canBind) {
        const checkbox = el('input', {
          attrs: { type: 'checkbox' },
          on: { change: (event) => handlers.onBindToggle(/** @type {HTMLInputElement} */ (event.target).checked) },
        });
        /** @type {HTMLInputElement} */ (checkbox).checked = data.boundTemplateId === data.selectedTemplateId;
        line.push(el('label', { className: 'check', attrs: { title: text.rememberFor(data.authorName) } }, [checkbox, doc.createTextNode(text.rememberShort(data.authorName))]));
      }
      children.push(el('div', { className: 'tpl-line' }, line));
    }
    if (!data.canBind) children.push(el('p', { className: 'hint', text: text.cannotRemember }));
    return el('div', { className: 'tpl-list' }, children);
  }

  /**
   * @param {string} label
   * @param {keyof CustomChoice} key
   * @param {readonly { id: string, label: string }[]} items
   * @param {boolean} [wide]
   * @param {(id: string) => string} [describe]  one-line explanation of the chosen item
   */
  function selectField(label, key, items, wide = false, describe) {
    const note = describe ? el('span', { className: 'field-note' }) : null;
    const select = /** @type {HTMLSelectElement} */ (
      el('select', {
        on: {
          change: (event) => {
            if (!data.custom) return;
            data.custom = { ...data.custom, [key]: /** @type {HTMLSelectElement} */ (event.target).value };
            handlers.onCustomChange(data.custom);
            if (note && describe) note.textContent = describe(/** @type {HTMLSelectElement} */ (event.target).value);
            // The region changes the words ("o" or "cô"), so the relation list is rebuilt.
            if (key === 'regionId' || key === 'lengthId') renderBody();
          },
        },
      }, items.map((item) => el('option', { text: item.label, attrs: { value: item.id } })))
    );
    select.value = String(data.custom?.[key] ?? '');
    if (note && describe) note.textContent = describe(select.value);
    return el('label', { className: wide ? 'field wide' : 'field' }, [el('span', { text: label }), select, ...(note ? [note] : [])]);
  }

  /** One choice for relation and recipient gender, so they cannot disagree. */
  function relationField(label) {
    const region = data.custom?.regionId;
    const choices = relationChoices(region, data.custom?.relationId);
    const select = /** @type {HTMLSelectElement} */ (
      el('select', {
        on: {
          change: (event) => {
            if (!data.custom) return;
            const chosen = findRelationChoice(/** @type {HTMLSelectElement} */ (event.target).value, data.custom.regionId);
            data.custom = { ...data.custom, relationId: chosen.relationId, gender: chosen.gender ?? data.custom.gender };
            handlers.onCustomChange(data.custom);
          },
        },
      }, choices.map((choice) => el('option', { text: choice.label, attrs: { value: choice.id } })))
    );
    if (data.custom) select.value = relationChoiceId(data.custom.relationId, data.custom.gender, region);
    return el('label', { className: 'field span2' }, [el('span', { text: label }), select]);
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
    return el('div', { className: 'tpl-list' }, [
      el('div', { className: 'form' }, [
        selectField(f.region, 'regionId', REGIONS),
        relationField(f.relation),
        selectField(f.personality, 'personalityId', activePersonalities(data.custom?.personalityId), false, (id) => findById(allPersonalities(), id).summary),
        selectField(f.occasion, 'occasionId', OCCASIONS),
        selectField(f.style, 'styleId', activeStyles(data.custom?.styleId), false, (id) => findById(allStyles(), id).summary),
        selectField(f.length, 'lengthId', LENGTHS),
        ...(data.custom?.lengthId === 'chars'
          ? [charsField(data.custom.lengthChars, (n) => {
              if (!data.custom) return;
              data.custom = { ...data.custom, lengthChars: n };
              handlers.onCustomChange(data.custom);
            })]
          : []),
        selectField(f.emoji, 'emojiId', EMOJI_LEVELS),
      ]),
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
    options.hidden = Boolean(setupMessage);
    renderOptions();
    for (const [tab, button] of Object.entries(tabButtons)) {
      button.setAttribute('aria-selected', String(tab === data.tab));
    }
    if (setupMessage) body.replaceChildren(renderSetup());
    else body.replaceChildren(data.tab === 'templates' ? renderTemplates() : renderCustom());
  }

  // ---------- results ----------

  /**
   * One suggestion: the text (click to use it) and 👍/👎 votes kept on this device.
   * @param {string} option
   * @param {Map<string, 'up' | 'down'> | undefined} votes
   */
  function renderOption(option, votes) {
    let current = votes?.get(option) ?? null;
    /** @type {Record<'up' | 'down', HTMLElement>} */
    const buttons = {
      up: el('button', { className: 'vote', text: '👍', attrs: { type: 'button', 'aria-label': text.voteUp, title: text.voteUp } }),
      down: el('button', { className: 'vote', text: '👎', attrs: { type: 'button', 'aria-label': text.voteDown, title: text.voteDown } }),
    };
    const row = el('div', { className: 'option-row' }, [
      el('button', { className: 'option', text: option, attrs: { type: 'button' }, on: { click: () => handlers.onPickOption(option) } }),
      el('div', { className: 'votes' }, [buttons.up, buttons.down]),
    ]);
    const sync = () => {
      for (const [vote, button] of Object.entries(buttons)) button.setAttribute('aria-pressed', String(current === vote));
      row.classList.toggle('voted', current !== null);
    };
    for (const [vote, button] of /** @type {['up' | 'down', HTMLElement][]} */ (Object.entries(buttons))) {
      button.addEventListener('click', () => {
        current = current === vote ? null : vote;
        votes?.[current ? 'set' : 'delete'](option, /** @type {'up' | 'down'} */ (current));
        sync();
        handlers.onVote(option, current);
      });
    }
    sync();
    return row;
  }

  /** The few switches that are rarely changed live in a collapsed section, so the panel stays quick. */
  /**
   * @param {string} label
   * @param {string} hint
   * @param {boolean} checked
   * @param {(checked: boolean) => void} onChange
   */
  function switchRow(label, hint, checked, onChange) {
    const input = /** @type {HTMLInputElement} */ (
      el('input', { attrs: { type: 'checkbox', role: 'switch' }, on: { change: (event) => onChange(/** @type {HTMLInputElement} */ (event.target).checked) } })
    );
    input.checked = checked;
    return el('label', { className: 'switch', attrs: { title: hint } }, [
      input,
      el('span', { className: 'switch-track', attrs: { 'aria-hidden': 'true' } }),
      el('span', { text: label }),
    ]);
  }

  /**
   * Number box for "theo số ký tự"; saves when the user leaves it.
   * @param {number} value
   * @param {(n: number) => void} onChange
   */
  function charsField(value, onChange) {
    const input = /** @type {HTMLInputElement} */ (
      el('input', {
        attrs: { type: 'number', min: String(LENGTH_CHARS.min), max: String(LENGTH_CHARS.max), step: '10', inputmode: 'numeric', 'aria-label': text.charsUnit },
        on: {
          change: (event) => {
            const target = /** @type {HTMLInputElement} */ (event.target);
            const n = Math.min(LENGTH_CHARS.max, Math.max(LENGTH_CHARS.min, Math.round(Number(target.value)) || LENGTH_CHARS.fallback));
            target.value = String(n);
            onChange(n);
          },
        },
      })
    );
    input.value = String(value);
    return el('label', { className: 'field' }, [el('span', { text: text.charsUnit }), input]);
  }

  /** Length for templates, in the quick options. */
  function lengthRow() {
    const select = /** @type {HTMLSelectElement} */ (
      el('select', {
        on: {
          change: (event) => {
            handlers.onLengthChange(/** @type {HTMLSelectElement} */ (event.target).value, data.lengthChars);
          },
        },
      }, LENGTHS.map((item) => el('option', { text: item.label, attrs: { value: item.id } })))
    );
    select.value = data.lengthId;
    return el('div', { className: 'form' }, [
      el('label', { className: 'field' }, [el('span', { text: text.lengthLabel }), select]),
      ...(data.lengthId === 'chars' ? [charsField(data.lengthChars, (n) => handlers.onLengthChange(data.lengthId, n))] : []),
    ]);
  }

  function renderOptions() {
    optionsBody.replaceChildren(
      lengthRow(),
      switchRow(text.autoGenerate, text.autoGenerateHint, data.autoGenerate, (v) => handlers.onAutoGenerateToggle(v)),
      switchRow(text.readComments, text.readCommentsHint, data.readComments, (v) => handlers.onReadCommentsToggle(v)),
      switchRow(text.autoRemember, text.autoRememberHint, data.autoRemember, (v) => handlers.onAutoRememberToggle(v)),
      switchRow(text.autoSend, data.autoSend ? text.pickHintAutoSend : text.pickHint, data.autoSend, (v) => handlers.onAutoSendToggle(v)),
    );
  }

  /** @param {ResultsView} view */
  function renderResults(view) {
    results.hidden = view.status === 'idle' || Boolean(setupMessage);
    content.classList.toggle('split', !results.hidden);
    if (view.status === 'start') {
      results.replaceChildren(
        el('p', { className: 'hint', text: text.writePrompt }),
        el('div', { className: 'row' }, [
          el('button', { className: 'btn primary', text: text.writeNow, attrs: { type: 'button' }, on: { click: () => handlers.onGenerate() } }),
        ]),
      );
      return;
    }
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
          (view.options ?? []).map((option) => renderOption(option, view.votes)),
        ),
        el('div', { className: 'results-foot' }, [
          el(
            'div',
            { className: 'row refine' },
            REFINEMENTS.map((r) => el('button', { className: 'btn', text: r.label, attrs: { type: 'button' }, on: { click: () => handlers.onRefine(r.id) } })),
          ),
        ]),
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
      if ('theme' in patch) renderThemeBar();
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
