import { MESSAGE } from '../shared/messages.js';
import {
  addRecentComment,
  addStatEvent,
  getBindings,
  getCustomChoice,
  getFeedback,
  getPersona,
  getPreferences,
  getTemplates,
  setBinding,
  setCustomChoice,
  setFeedback,
  setPreferences,
  setTemplates,
} from '../shared/storage.js';

/**
 * Everything the content UI needs from the extension, behind one interface so
 * the dev test page can supply a fake. The content script never reads API
 * keys: generation happens in the service worker.
 *
 * @typedef {{
 *   getStatus(): Promise<{ ready: boolean, reason: string | null }>,
 *   generate(request: object): Promise<{ occasionId: string | null, options: string[], addressWarning?: boolean, via?: string }>,
 *   loadState(): Promise<{
 *     templates: import('../shared/catalog.js').Template[],
 *     bindings: Record<string, import('../shared/settings-model.js').AuthorBinding>,
 *     custom: import('../shared/settings-model.js').CustomChoice,
 *     persona: import('../shared/settings-model.js').Persona,
 *     preferences: import('../shared/settings-model.js').Preferences,
 *     feedback: import('../shared/settings-model.js').FeedbackEntry[],
 *   }>,
 *   recordPick(text: string, meta: { platform: string, templateKey: string, sent: boolean }): Promise<void>,
 *   saveFeedback(entry: { text: string, vote: 'up' | 'down' | null, occasionId: string }): Promise<void>,
 *   saveCustomChoice(choice: object): Promise<void>,
 *   savePreferences(preferences: import('../shared/settings-model.js').Preferences): Promise<void>,
 *   addTemplate(template: import('../shared/catalog.js').Template): Promise<void>,
 *   bindAuthor(authorKey: string, binding: { templateId: string, name: string } | null): Promise<void>,
 *   openOptions(): Promise<void>,
 *   onOpenPanelRequest(listener: () => void): void,
 *   isAlive(): boolean,
 * }} Bridge
 */

export class BridgeError extends Error {
  /** @param {string} code @param {string} [detail] */
  constructor(code, detail = '') {
    super(detail || code);
    this.name = 'BridgeError';
    this.code = code;
    this.detail = detail;
  }
}

/**
 * @param {string} type
 * @param {unknown} [payload]
 */
async function send(type, payload) {
  const response = await chrome.runtime.sendMessage({ type, payload });
  if (!response?.ok) throw new BridgeError(response?.error?.code ?? 'provider-error', response?.error?.detail ?? '');
  return response.data;
}

/** @returns {Bridge} */
export function createChromeBridge() {
  return {
    getStatus: () => send(MESSAGE.STATUS),
    generate: (request) => send(MESSAGE.GENERATE, request),
    async loadState() {
      const [templates, bindings, custom, persona, preferences, feedback] = await Promise.all([
        getTemplates(),
        getBindings(),
        getCustomChoice(),
        getPersona(),
        getPreferences(),
        getFeedback(),
      ]);
      return { templates, bindings, custom, persona, preferences, feedback };
    },
    async recordPick(text, meta) {
      await addRecentComment(text);
      await addStatEvent({ type: 'pick', ...meta });
    },
    saveFeedback: (entry) => setFeedback(entry),
    saveCustomChoice: (choice) => setCustomChoice(choice),
    savePreferences: (preferences) => setPreferences(preferences),
    async addTemplate(template) {
      const templates = await getTemplates();
      await setTemplates([...templates, template]);
    },
    bindAuthor: (authorKey, binding) => setBinding(authorKey, binding),
    openOptions: () => send(MESSAGE.OPEN_OPTIONS),
    /** False after the extension is reloaded or updated under this page. */
    isAlive: () => Boolean(globalThis.chrome?.runtime?.id),
    onOpenPanelRequest(listener) {
      chrome.runtime.onMessage.addListener((message, sender) => {
        if (sender.id === chrome.runtime.id && message?.type === MESSAGE.OPEN_PANEL) listener();
      });
    },
  };
}
