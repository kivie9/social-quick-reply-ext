// Sends the comment the way the user would: Facebook's comment box posts on
// Enter (Shift+Enter adds a line); X and Threads add a line on Enter and post
// with their Reply/Post button, so that button is clicked instead.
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

/** @param {Element} el */
function isEnabled(el) {
  return !(el instanceof HTMLButtonElement && el.disabled) && el.getAttribute('aria-disabled') !== 'true';
}

/**
 * The site's own send button nearest to the box: the closest ancestor that
 * holds a button marked by `selector`, or labelled exactly with one of `labels`.
 * @param {HTMLElement} box
 * @param {{ selector: string | null, labels: readonly string[], maxLevels?: number }} options
 * @returns {HTMLElement | null}
 */
export function findSendButton(box, { selector, labels, maxLevels = 12 }) {
  const wanted = new Set(labels.map((label) => label.toLocaleLowerCase()));
  const labelOf = (el) => (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
  let level = 0;
  for (let node = box.parentElement; node && level < maxLevels; node = node.parentElement, level += 1) {
    if (selector) {
      const marked = node.querySelector(selector);
      if (marked instanceof HTMLElement) return marked;
    }
    for (const button of node.querySelectorAll('button, [role="button"]')) {
      if (button instanceof HTMLElement && !box.contains(button) && wanted.has(labelOf(button))) return button;
    }
  }
  return null;
}

/**
 * Clicks the site's send button and reports whether the comment left the box.
 * @param {HTMLElement} box
 * @param {{
 *   selector: string | null,
 *   labels: readonly string[],
 *   readText: (box: HTMLElement) => string,
 *   timeoutMs: number,
 *   pollMs: number,
 * }} options
 * @returns {Promise<boolean>}
 */
export async function submitWithButton(box, { selector, labels, readText, timeoutMs, pollMs }) {
  if (!box.isConnected || readText(box).trim() === '') return false;
  const button = findSendButton(box, { selector, labels });
  if (!button) return false;
  // The button turns on only after the editor has seen the text.
  const ready = await waitFor(() => isEnabled(button), { timeoutMs, pollMs });
  if (!ready) return false;
  button.click();
  return waitFor(() => !box.isConnected || readText(box).trim() === '', { timeoutMs, pollMs });
}
