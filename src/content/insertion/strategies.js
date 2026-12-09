/**
 * Ways to put text into a framework-managed contenteditable (Facebook uses
 * Lexical). Each strategy shares the same shape so they can be tried in order
 * and swapped without touching the caller.
 *
 * @typedef {Object} InsertOutcome
 * @property {boolean} ok        The strategy believes it did its part.
 * @property {string} [detail]   Short technical note for the test log.
 *
 * @typedef {Object} InsertStrategy
 * @property {string} id
 * @property {string} label
 * @property {boolean} verifiable  false when success depends on the user (manual paste).
 * @property {(element: HTMLElement, text: string) => Promise<InsertOutcome>} insert
 */

/** @type {InsertStrategy} */
export const execCommandStrategy = Object.freeze({
  id: 'insertText',
  label: 'insertText',
  verifiable: true,
  async insert(element, text) {
    // Deprecated but still supported, and the only API that fires a trusted
    // `beforeinput` event that editors such as Lexical accept.
    const ok = element.ownerDocument.execCommand('insertText', false, text);
    return { ok, detail: `execCommand returned ${ok}` };
  },
});

/** @type {InsertStrategy} */
export const syntheticPasteStrategy = Object.freeze({
  id: 'paste',
  label: 'Paste giả lập',
  verifiable: true,
  async insert(element, text) {
    const data = new DataTransfer();
    data.setData('text/plain', text);
    const event = new ClipboardEvent('paste', {
      clipboardData: data,
      bubbles: true,
      cancelable: true,
      composed: true,
    });
    element.dispatchEvent(event);
    // A synthetic paste has no default action: it only works if the editor
    // handles the event itself, which it signals by calling preventDefault().
    const handled = event.defaultPrevented;
    return { ok: handled, detail: handled ? 'editor handled paste' : 'paste not handled' };
  },
});

/** @type {InsertStrategy} */
export const clipboardStrategy = Object.freeze({
  id: 'clipboard',
  label: 'Clipboard',
  verifiable: false,
  async insert(element, text) {
    const clipboard = element.ownerDocument.defaultView?.navigator.clipboard;
    if (!clipboard) return { ok: false, detail: 'clipboard API unavailable' };
    await clipboard.writeText(text);
    return { ok: true, detail: 'copied; user must press Ctrl+V' };
  },
});

/** Strategies in the order "auto" mode tries them. */
export const DEFAULT_STRATEGIES = Object.freeze([
  execCommandStrategy,
  syntheticPasteStrategy,
  clipboardStrategy,
]);
