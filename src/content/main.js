import { CONFIG, SETUP_ERRORS } from './config.js';
import { SELECTORS, findCommentBox } from './selectors.js';
import { createLogger } from '../shared/logger.js';
import { OCCASIONS, findById } from '../shared/catalog.js';
import { createId } from '../shared/settings-model.js';
import { DEFAULT_STRATEGIES } from './insertion/strategies.js';
import { runUntilSuccess } from './insertion/run-strategies.js';
import { submitComment } from './insertion/submit.js';
import { focusWithCaret, readEditorText } from './insertion/caret.js';
import { readPostContext } from './post-reader.js';
import { BridgeError, createChromeBridge } from './bridge.js';
import { buildStyles } from './ui/styles.js';
import { createOverlay } from './ui/overlay.js';
import { createTriggerButton } from './ui/trigger-button.js';
import { createCommentPanel } from './ui/comment-panel.js';
import { computeButtonPosition, computePanelPosition } from './ui/position.js';
import { detectDarkTheme } from './theme.js';

const STARTED = Symbol.for('gogium.contentStarted');

/**
 * @typedef {import('./bridge.js').Bridge} Bridge
 * @typedef {import('./post-reader.js').PostContext} PostContext
 * @typedef {import('../shared/catalog.js').Template} Template
 * @typedef {import('../shared/settings-model.js').CustomChoice} CustomChoice
 * @typedef {{ mode: 'template', templateId: string } | { mode: 'custom', custom: CustomChoice }} GenerateBase
 */

/**
 * Maps any failure to one of the UI error codes.
 * @param {unknown} error
 */
function errorCodeOf(error) {
  if (error instanceof BridgeError) return error.code;
  if (error instanceof Error && /context invalidated/i.test(error.message)) return 'context-invalidated';
  return 'provider-error';
}

/**
 * Starts the content script. Safe to call twice.
 * @param {{
 *   config?: typeof CONFIG,
 *   selectors?: typeof SELECTORS,
 *   strategies?: typeof DEFAULT_STRATEGIES,
 *   doc?: Document,
 *   bridge?: Bridge,
 * }} [options]
 * @returns {() => void} stop function
 */
export function start({
  config = CONFIG,
  selectors = SELECTORS,
  strategies = DEFAULT_STRATEGIES,
  doc = document,
  bridge = createChromeBridge(),
} = {}) {
  const win = /** @type {Window & { [STARTED]?: () => void }} */ (doc.defaultView);
  if (win[STARTED]) return win[STARTED];

  const log = createLogger(config.appName, { verbose: config.verboseLogging });
  const { ui, timing, text } = config;

  /** @type {HTMLElement | null} */
  let activeBox = null;
  /** @type {ReturnType<typeof createOverlay> | null} */
  let overlay = null;
  /** @type {ReturnType<typeof createTriggerButton> | null} */
  let button = null;
  /** @type {ReturnType<typeof createCommentPanel> | null} */
  let panel = null;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let hideTimer;
  let repositionQueued = false;

  // Per-open session state.
  /** @type {PostContext} */
  let post = { text: '', author: '', authorKey: null, comments: [] };
  /** @type {Template[]} */
  let templates = [];
  /** @type {CustomChoice | null} */
  let custom = null;
  /** @type {string | null} */
  let selectedTemplateId = null;
  /** @type {GenerateBase | null} */
  let lastBase = null;
  /** @type {string[]} */
  let lastOptions = [];
  let requestSeq = 0;
  let inserting = false;
  /** @type {import('../shared/settings-model.js').Preferences} */
  let preferences = { autoSend: false };

  const resizeObserver = new win.ResizeObserver(() => scheduleReposition());

  // ---------- UI lifecycle ----------

  function ensureUi() {
    if (overlay) return;
    overlay = createOverlay(doc, { css: buildStyles(ui), zIndex: ui.zIndex });
    button = createTriggerButton({ doc, root: overlay.root, label: text.triggerLabel, onActivate: togglePanel });
    panel = createCommentPanel({
      doc,
      root: overlay.root,
      text,
      handlers: {
        onTabChange: (tab) => {
          panel?.setData({ tab });
          scheduleReposition();
        },
        onSelectTemplate: selectTemplate,
        onBindToggle: (checked) => void bindAuthor(checked),
        onCustomChange: (choice) => {
          custom = choice;
          bridge.saveCustomChoice(choice).catch((error) => log.warn('Save choice failed', error));
        },
        onWriteCustom: () => {
          if (custom) void generate({ mode: 'custom', custom });
        },
        onSaveTemplate: (name) => void saveTemplate(name),
        onRefine: (id) => {
          if (lastBase) void generate(lastBase, id);
        },
        onRetry: () => {
          if (lastBase) void generate(lastBase);
        },
        onPickOption: (option) => void insertOption(option),
        onAutoSendToggle: (checked) => {
          preferences = { ...preferences, autoSend: checked };
          panel?.setData({ autoSend: checked });
          bridge.savePreferences(preferences).catch((error) => log.warn('Save preferences failed', error));
        },
        onOpenSettings: () => bridge.openOptions().catch((error) => log.warn('Open options failed', error)),
        onClose: closePanel,
      },
    });
  }

  function viewport() {
    return { width: win.innerWidth, height: win.innerHeight, margin: ui.viewportMarginPx };
  }

  function reposition() {
    repositionQueued = false;
    if (!button || !panel) return;
    if (!activeBox?.isConnected) {
      hideAll();
      return;
    }
    const buttonPoint = computeButtonPosition(activeBox.getBoundingClientRect(), {
      size: ui.buttonSizePx,
      gap: ui.gapPx,
      viewport: viewport(),
    });
    button.place(buttonPoint);
    if (panel.isOpen()) {
      const view = viewport();
      const width = Math.min(ui.panelWidthPx, view.width - 2 * view.margin);
      const position = computePanelPosition(buttonPoint, {
        buttonSize: ui.buttonSizePx,
        width,
        height: panel.contentHeight(),
        maxHeight: ui.panelMaxHeightPx,
        gap: ui.gapPx,
        viewport: view,
      });
      panel.place({ ...position, width });
    }
  }

  function scheduleReposition() {
    if (repositionQueued || !activeBox) return;
    repositionQueued = true;
    win.requestAnimationFrame(reposition);
  }

  /** @param {HTMLElement} box */
  function activate(box) {
    clearTimeout(hideTimer);
    if (activeBox !== box) {
      if (activeBox) resizeObserver.unobserve(activeBox);
      if (panel?.isOpen()) closePanel();
      activeBox = box;
      resizeObserver.observe(box);
    }
    ensureUi();
    overlay?.setDarkTheme(detectDarkTheme(doc, box, selectors.darkModeClass));
    button?.show();
    reposition();
  }

  function hideAll() {
    clearTimeout(hideTimer);
    button?.hide();
    panel?.close();
    if (activeBox) resizeObserver.unobserve(activeBox);
    activeBox = null;
  }

  function boxHasFocus() {
    const focused = doc.activeElement;
    return Boolean(activeBox && focused && activeBox.contains(focused));
  }

  function togglePanel() {
    if (panel?.isOpen()) closePanel();
    else void openPanel();
  }

  function closePanel() {
    requestSeq += 1; // ignore any response still in flight
    panel?.close();
    if (!boxHasFocus()) hideAll();
  }

  // ---------- panel flow ----------

  async function openPanel() {
    const box = activeBox;
    if (!box || !panel) return;
    panel.open();
    panel.setNotice('');
    panel.setResults({ status: 'idle' });
    reposition();

    let status;
    try {
      status = await bridge.getStatus();
    } catch (error) {
      panel.setSetup(text.errors[errorCodeOf(error)] ?? text.errors['provider-error']);
      scheduleReposition();
      return;
    }
    if (!status.ready) {
      panel.setSetup(text.errors[status.reason ?? 'no-api-key'] ?? text.errors['no-api-key']);
      scheduleReposition();
      return;
    }

    let state;
    try {
      state = await bridge.loadState();
    } catch (error) {
      panel.setSetup(text.errors[errorCodeOf(error)] ?? text.errors['provider-error']);
      return;
    }
    post = readPostContext(box, { selectors, limits: config.reader, includeComments: true });
    templates = state.templates;
    custom = state.custom;
    preferences = state.preferences;
    lastOptions = [];

    const binding = post.authorKey ? state.bindings[post.authorKey] : undefined;
    const boundTemplateId = binding && templates.some((t) => t.id === binding.templateId) ? binding.templateId : null;
    selectedTemplateId = boundTemplateId ?? templates[0]?.id ?? null;

    panel.setSetup(null);
    panel.setData({
      tab: 'templates',
      templates,
      selectedTemplateId,
      boundTemplateId,
      authorName: post.author,
      canBind: Boolean(post.authorKey && post.author),
      custom,
      writerGender: state.persona.gender,
      autoSend: preferences.autoSend,
    });
    scheduleReposition();

    if (selectedTemplateId) await generate({ mode: 'template', templateId: selectedTemplateId });
  }

  /** @param {string} id */
  function selectTemplate(id) {
    selectedTemplateId = id;
    panel?.setData({ selectedTemplateId: id });
    void generate({ mode: 'template', templateId: id });
  }

  /** @param {boolean} checked */
  async function bindAuthor(checked) {
    if (!post.authorKey || !selectedTemplateId) return;
    const binding = checked ? { templateId: selectedTemplateId, name: post.author } : null;
    try {
      await bridge.bindAuthor(post.authorKey, binding);
      panel?.setData({ boundTemplateId: checked ? selectedTemplateId : null });
    } catch (error) {
      log.warn('Bind author failed', error);
      panel?.setNotice(text.errors['provider-error'], 'error');
    }
  }

  /** @param {string} name */
  async function saveTemplate(name) {
    if (!custom) return;
    /** @type {Template} */
    const template = {
      id: createId('tpl'),
      name,
      relationId: custom.relationId,
      gender: custom.gender,
      personalityId: custom.personalityId,
      styleId: custom.styleId,
    };
    try {
      await bridge.addTemplate(template);
      templates = (await bridge.loadState()).templates;
      panel?.setData({ templates });
      panel?.setNotice(text.templateSaved, 'success');
    } catch (error) {
      log.warn('Save template failed', error);
      panel?.setNotice(text.errors['provider-error'], 'error');
    }
  }

  /**
   * @param {GenerateBase} base
   * @param {string | null} [refinementId]
   */
  async function generate(base, refinementId = null) {
    if (!panel) return;
    const seq = ++requestSeq;
    lastBase = base;
    const useComments = base.mode === 'custom' && base.custom.readComments;

    panel.setNotice('');
    panel.setResults({ status: 'loading' });
    scheduleReposition();

    try {
      const data = await bridge.generate({
        ...base,
        post: { text: post.text, author: post.author, comments: useComments ? post.comments : [] },
        refinementId,
        previousOptions: refinementId ? lastOptions : [],
      });
      if (seq !== requestSeq) return;
      lastOptions = data.options;
      panel.setResults({ status: 'ready', options: data.options, occasionText: occasionText(base, data.occasionId) });
    } catch (error) {
      if (seq !== requestSeq) return;
      const code = errorCodeOf(error);
      log.warn('Generate failed', code, error);
      panel.setResults({
        status: 'error',
        errorText: text.errors[code] ?? text.errors['provider-error'],
        showSettings: SETUP_ERRORS.includes(code),
      });
    }
    scheduleReposition();
  }

  /**
   * @param {GenerateBase} base
   * @param {string | null} detectedId
   */
  function occasionText(base, detectedId) {
    if (base.mode === 'custom' && base.custom.occasionId !== 'auto') {
      return text.occasionChosen(findById(OCCASIONS, base.custom.occasionId).label);
    }
    return detectedId ? text.occasionDetected(findById(OCCASIONS, detectedId).label) : '';
  }

  /** @param {string} option */
  async function insertOption(option) {
    if (inserting || !panel) return;
    const box = activeBox;
    if (!box?.isConnected) {
      panel.setNotice(text.boxGone, 'error');
      return;
    }
    inserting = true;
    try {
      const results = await runUntilSuccess(strategies, box, option, {
        readText: readEditorText,
        prepare: focusWithCaret,
        timeoutMs: timing.verifyTimeoutMs,
        pollMs: timing.verifyPollMs,
      });
      log.debug('Insert results', results);
      const last = results.at(-1);
      if (last?.status === 'success') {
        if (preferences.autoSend) await sendInserted(box);
        else closePanel();
      } else if (last?.status === 'manual') {
        panel.setNotice(text.copiedPaste, 'success');
      } else {
        panel.setNotice(text.insertFailed, 'error');
      }
    } finally {
      inserting = false;
    }
  }

  /**
   * Posts the comment that was just inserted. Leaves the panel open with a
   * hint when Facebook did not take the Enter key, so nothing is lost.
   * @param {HTMLElement} box
   */
  async function sendInserted(box) {
    await new Promise((resolve) => setTimeout(resolve, timing.submitDelayMs));
    const sent = await submitComment(box, {
      readText: readEditorText,
      prepare: focusWithCaret,
      timeoutMs: timing.submitTimeoutMs,
      pollMs: timing.verifyPollMs,
    });
    log.debug('Submit result', sent);
    if (sent) closePanel();
    else panel?.setNotice(text.sendFailed, 'error');
  }

  // ---------- page events ----------

  /** @param {FocusEvent} event */
  function onFocusIn(event) {
    const box = findCommentBox(event.target, selectors.commentBox);
    if (box) activate(box);
  }

  /** @param {FocusEvent} event */
  function onFocusOut(event) {
    if (!activeBox || !(event.target instanceof Node) || !activeBox.contains(event.target)) return;
    if (panel?.isOpen()) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!boxHasFocus()) hideAll();
    }, timing.hideDelayMs);
  }

  /** @param {KeyboardEvent} event */
  function onKeyDown(event) {
    if (event.key === 'Escape' && panel?.isOpen()) closePanel();
  }

  function onShortcut() {
    const box = activeBox ?? findCommentBox(doc.activeElement, selectors.commentBox);
    if (!box) return;
    activate(box);
    if (!panel?.isOpen()) void openPanel();
  }

  const passive = { capture: true, passive: true };
  doc.addEventListener('focusin', onFocusIn, true);
  doc.addEventListener('focusout', onFocusOut, true);
  doc.addEventListener('keydown', onKeyDown, true);
  win.addEventListener('scroll', scheduleReposition, passive);
  win.addEventListener('resize', scheduleReposition, passive);
  bridge.onOpenPanelRequest(onShortcut);

  function stop() {
    doc.removeEventListener('focusin', onFocusIn, true);
    doc.removeEventListener('focusout', onFocusOut, true);
    doc.removeEventListener('keydown', onKeyDown, true);
    win.removeEventListener('scroll', scheduleReposition, passive);
    win.removeEventListener('resize', scheduleReposition, passive);
    resizeObserver.disconnect();
    clearTimeout(hideTimer);
    overlay?.destroy();
    overlay = button = panel = null;
    activeBox = null;
    delete win[STARTED];
  }

  win[STARTED] = stop;
  log.debug('Content script started');
  return stop;
}
