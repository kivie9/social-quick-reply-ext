import { CONFIG, SETUP_ERRORS } from './config.js';
import { findCommentBox, selectorsForHost } from './selectors.js';
import { createLogger } from '../shared/logger.js';
import { OCCASIONS, findById, isTemplateActive } from '../shared/catalog.js';
import { createId, normalizePreferences } from '../shared/settings-model.js';
import { DEFAULT_STRATEGIES } from './insertion/strategies.js';
import { runUntilSuccess } from './insertion/run-strategies.js';
import { submitComment, submitWithButton } from './insertion/submit.js';
import { focusWithCaret, readEditorText } from './insertion/caret.js';
import { describeLinks, expandPost, readPostContext } from './post-reader.js';
import { BridgeError, createChromeBridge } from './bridge.js';
import { buildStyles } from './ui/styles.js';
import { createOverlay } from './ui/overlay.js';
import { createTriggerButton } from './ui/trigger-button.js';
import { createCommentPanel } from './ui/comment-panel.js';
import { computeButtonPosition, computePanelPosition } from './ui/position.js';
import { findToolbarSpot } from './ui/toolbar-anchor.js';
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
 *   selectors?: ReturnType<typeof selectorsForHost>,
 *   strategies?: typeof DEFAULT_STRATEGIES,
 *   doc?: Document,
 *   bridge?: Bridge,
 * }} [options]
 * @returns {() => void} stop function
 */
export function start({
  config = CONFIG,
  doc = document,
  selectors = selectorsForHost(doc.location.hostname),
  strategies = DEFAULT_STRATEGIES,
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
  /** @type {HTMLFormElement | null} */
  let activeForm = null;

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
  /** Occasion of the current suggestions, stored with 👍/👎 votes. */
  let lastOccasionId = 'general';
  /** @type {Map<string, 'up' | 'down'>} */
  let votes = new Map();
  /** @type {import('../shared/settings-model.js').Preferences} */
  let preferences = normalizePreferences({});

  /** True once the extension was reloaded or updated under this open page. */
  let contextLost = false;

  const resizeObserver = new win.ResizeObserver(() => scheduleReposition());

  // ---------- errors ----------

  /**
   * After the extension is reloaded or updated, this page keeps running the old
   * script, which can no longer reach the extension. That is not a bug: tell the
   * user to reload the page instead of logging a warning on every action.
   * @param {string} label
   * @param {unknown} error
   * @returns {boolean} true when the error was the extension going away
   */
  function report(label, error) {
    if (errorCodeOf(error) !== 'context-invalidated') {
      log.warn(label, error);
      return false;
    }
    contextLost = true;
    panel?.setNotice(text.errors['context-invalidated'], 'error');
    scheduleReposition();
    return true;
  }

  // ---------- UI lifecycle ----------

  function ensureUi() {
    if (overlay) return;
    overlay = createOverlay(doc, { css: buildStyles(ui), zIndex: ui.zIndex });
    overlay.setStyle(preferences.theme);
    // Show the saved look on the ✨ button before the panel is ever opened.
    bridge
      .loadState()
      .then((state) => {
        preferences = state.preferences;
        overlay?.setStyle(preferences.theme);
      })
      .catch((error) => report('Load theme failed', error));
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
          bridge.saveCustomChoice(choice).catch((error) => report('Save choice failed', error));
        },
        onGenerate: () => {
          if (selectedTemplateId) void generate({ mode: 'template', templateId: selectedTemplateId });
        },
        onLengthChange: (lengthId, lengthChars) => {
          preferences = { ...preferences, lengthId, lengthChars };
          panel?.setData({ lengthId, lengthChars });
          bridge.savePreferences(preferences).catch((error) => report('Save preferences failed', error));
        },
        onAutoGenerateToggle: (checked) => {
          preferences = { ...preferences, autoGenerate: checked };
          panel?.setData({ autoGenerate: checked });
          bridge.savePreferences(preferences).catch((error) => report('Save preferences failed', error));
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
        onVote: (option, vote) => {
          if (vote) votes.set(option, vote);
          else votes.delete(option);
          bridge.saveFeedback({ text: option, vote, occasionId: lastOccasionId }).catch((error) => report('Save feedback failed', error));
        },
        onAutoSendToggle: (checked) => {
          preferences = { ...preferences, autoSend: checked };
          panel?.setData({ autoSend: checked });
          bridge.savePreferences(preferences).catch((error) => report('Save preferences failed', error));
        },
        onAutoRememberToggle: (checked) => {
          preferences = { ...preferences, autoRemember: checked };
          panel?.setData({ autoRemember: checked });
          bridge.savePreferences(preferences).catch((error) => report('Save preferences failed', error));
          if (checked && post.authorKey && selectedTemplateId) void bindAuthor(true);
        },
        onReadCommentsToggle: (checked) => {
          preferences = { ...preferences, readComments: checked };
          panel?.setData({ readComments: checked });
          bridge.savePreferences(preferences).catch((error) => report('Save preferences failed', error));
          // Only redo what is on screen; with nothing written yet there is nothing to redo.
          if (lastBase && lastOptions.length > 0) void generate(lastBase);
        },
        onThemeChange: (id) => {
          preferences = { ...preferences, theme: id };
          overlay?.setStyle(id);
          panel?.setData({ theme: id });
          scheduleReposition();
          bridge.savePreferences(preferences).catch((error) => report('Save preferences failed', error));
        },
        onLayoutChange: scheduleReposition,
        onOpenSettings: () => bridge.openOptions().catch((error) => report('Open options failed', error)),
        onClose: closePanel,
      },
    });
  }

  function unwatchBox() {
    if (activeBox) resizeObserver.unobserve(activeBox);
    if (activeForm) resizeObserver.unobserve(activeForm);
    activeForm = null;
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
    // Prefer the spot in the site's own icon row; float above the box when that row is not found.
    const spot = findToolbarSpot(activeBox, ui.inlineButtonSizePx);
    const buttonSize = spot ? ui.inlineButtonSizePx : ui.buttonSizePx;
    const buttonPoint =
      spot ??
      computeButtonPosition(activeBox.getBoundingClientRect(), {
        size: ui.buttonSizePx,
        gap: ui.gapPx,
        viewport: viewport(),
      });
    button.place({ ...buttonPoint, size: buttonSize, inline: Boolean(spot) });
    if (panel.isOpen()) {
      const view = viewport();
      const width = Math.min(ui.panelWidthPx, view.width - 2 * view.margin);
      const position = computePanelPosition(buttonPoint, {
        buttonSize,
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
      unwatchBox();
      if (panel?.isOpen()) closePanel();
      activeBox = box;
      resizeObserver.observe(box);
      // The icon row appears (and the form grows) a moment after the box gets focus.
      activeForm = box.closest('form');
      if (activeForm) resizeObserver.observe(activeForm);
    }
    ensureUi();
    overlay?.setDarkTheme(detectDarkTheme(doc, box, selectors.darkModeClass));
    button?.show();
    reposition();
    win.setTimeout(scheduleReposition, 250);
  }

  function hideAll() {
    clearTimeout(hideTimer);
    button?.hide();
    panel?.close();
    unwatchBox();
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
    if (contextLost || !bridge.isAlive()) {
      contextLost = true;
      panel.setSetup(text.errors['context-invalidated']);
      scheduleReposition();
      return;
    }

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
    await expandPost(box, { selectors, timeoutMs: timing.expandTimeoutMs, pollMs: timing.verifyPollMs });
    post = readPostContext(box, { selectors, limits: config.reader, includeComments: true });
    if (!post.authorKey) log.info('Chưa nhận ra người đăng bài. Các liên kết trong bài:', describeLinks(box, selectors));
    templates = state.templates.filter(isTemplateActive);
    custom = state.custom;
    preferences = state.preferences;
    overlay?.setStyle(preferences.theme);
    votes = new Map(state.feedback.map((entry) => [entry.text, entry.vote]));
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
      authorName: authorLabel(),
      canBind: Boolean(post.authorKey),
      custom,
      writerGender: state.persona.gender,
      writerRegion: state.persona.region,
      autoSend: preferences.autoSend,
      autoRemember: preferences.autoRemember,
      readComments: preferences.readComments,
      autoGenerate: preferences.autoGenerate,
      lengthId: preferences.lengthId,
      lengthChars: preferences.lengthChars,
      theme: preferences.theme,
    });
    scheduleReposition();

    if (selectedTemplateId && preferences.autoGenerate) await generate({ mode: 'template', templateId: selectedTemplateId });
    else if (selectedTemplateId) {
      panel.setResults({ status: 'start' });
      scheduleReposition();
    }
    if (post.truncated) panel.setNotice(text.postTruncated);
  }

  /** The author's name, or their handle/ID when the page shows no readable name. */
  function authorLabel() {
    if (post.author) return post.author;
    const value = (post.authorKey ?? '').slice((post.authorKey ?? '').indexOf(':') + 1);
    return post.authorKey?.startsWith('id:') ? `ID ${value}` : `@${value}`;
  }

  /** @param {string} id */
  function selectTemplate(id) {
    selectedTemplateId = id;
    panel?.setData({ selectedTemplateId: id });
    if (preferences.autoGenerate) {
      void generate({ mode: 'template', templateId: id });
    } else {
      // Wait for the write button; drop whatever the previous template wrote.
      requestSeq += 1;
      lastOptions = [];
      panel?.setNotice('');
      panel?.setResults({ status: 'start' });
      scheduleReposition();
    }
    const own = templates.find((t) => t.id === id)?.autoRemember;
    if ((own ?? preferences.autoRemember) && post.authorKey) void bindAuthor(true);
  }

  /** @param {boolean} checked */
  async function bindAuthor(checked) {
    if (!post.authorKey || !selectedTemplateId) return;
    const binding = checked ? { templateId: selectedTemplateId, name: authorLabel() } : null;
    try {
      await bridge.bindAuthor(post.authorKey, binding);
      panel?.setData({ boundTemplateId: checked ? selectedTemplateId : null });
    } catch (error) {
      if (!report('Bind author failed', error)) panel?.setNotice(text.errors['provider-error'], 'error');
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
      templates = (await bridge.loadState()).templates.filter(isTemplateActive);
      panel?.setData({ templates });
      panel?.setNotice(text.templateSaved, 'success');
    } catch (error) {
      if (!report('Save template failed', error)) panel?.setNotice(text.errors['provider-error'], 'error');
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
    // A template can force reading comments on or off; otherwise the general setting applies.
    const chosen = base.mode === 'template' ? templates.find((t) => t.id === base.templateId) : undefined;
    const useComments = chosen?.readComments ?? preferences.readComments;

    panel.setNotice('');
    panel.setResults({ status: 'loading' });
    scheduleReposition();

    try {
      const data = await bridge.generate({
        ...base,
        post: { text: post.text, author: post.author, comments: useComments ? post.comments : [], platform: selectors.platform },
        refinementId,
        previousOptions: refinementId ? lastOptions : [],
      });
      if (seq !== requestSeq) return;
      lastOptions = data.options;
      lastOccasionId = base.mode === 'custom' && base.custom.occasionId !== 'auto' ? base.custom.occasionId : data.occasionId ?? 'general';
      panel.setResults({ status: 'ready', options: data.options, occasionText: occasionText(base, data.occasionId), votes });
      if (data.addressWarning) panel.setNotice(text.addressWarning, 'error');
      else if (data.via) panel.setNotice(text.usedFallback(data.via));
    } catch (error) {
      if (seq !== requestSeq) return;
      const code = errorCodeOf(error);
      if (code === 'context-invalidated') contextLost = true;
      else log.warn('Generate failed', code, error);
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
        bridge
          .recordPick(option, { platform: selectors.platform, templateKey: lastBase?.mode === 'template' ? lastBase.templateId : 'custom', sent: preferences.autoSend })
          .catch((error) => report('Record pick failed', error));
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
   * hint when the site did not take it, so nothing is lost.
   * @param {HTMLElement} box
   */
  async function sendInserted(box) {
    await new Promise((resolve) => setTimeout(resolve, timing.submitDelayMs));
    const { submit } = selectors;
    const sent =
      submit.mode === 'button'
        ? await submitWithButton(box, {
            selector: submit.buttonSelector,
            labels: submit.buttonLabels,
            readText: readEditorText,
            timeoutMs: timing.submitTimeoutMs,
            pollMs: timing.verifyPollMs,
          })
        : await submitComment(box, {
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
    // Alt+Q opens the panel for the focused comment box. Read from the page too,
    // so it works even when Chrome has no key assigned to the extension command
    // (opening twice is harmless: the handler only opens).
    if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.code === 'KeyQ') {
      const box = activeBox ?? findCommentBox(doc.activeElement, selectors.commentBox);
      if (box) {
        event.preventDefault();
        event.stopPropagation();
        onShortcut();
      }
    }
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
