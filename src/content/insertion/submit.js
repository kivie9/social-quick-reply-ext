// Sends the comment by pressing Enter in the editor, the same key the user
// would press. Facebook's comment box posts on Enter (Shift+Enter adds a line).
import { waitFor } from './run-strategies.js';

/**
 * @param {HTMLElement} box
 * @param {'keydown' | 'keypress' | 'keyup'} type
 */
function pressEnter(box, type) {
  return box.dispatchEvent(
    new KeyboardEvent(type, {
      key: 'Enter',
      code: 'Enter',
      keyCode: 13,
      which: 13,
      bubbles: true,
      cancelable: true,
      composed: true,
    }),
  );
}

/**
 * Presses Enter in the comment box and reports whether the comment left it.
 * Success means the box emptied (or was removed) within the timeout.
 * @param {HTMLElement} box
 * @param {{
 *   readText: (box: HTMLElement) => string,
 *   prepare: (box: HTMLElement) => void,
 *   timeoutMs: number,
 *   pollMs: number,
 * }} options
 * @returns {Promise<boolean>}
 */
export async function submitComment(box, { readText, prepare, timeoutMs, pollMs }) {
  if (!box.isConnected || readText(box).trim() === '') return false;
  prepare(box);
  pressEnter(box, 'keydown');
  pressEnter(box, 'keypress');
  pressEnter(box, 'keyup');
  return waitFor(() => !box.isConnected || readText(box).trim() === '', { timeoutMs, pollMs });
}
