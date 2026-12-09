/**
 * Focuses the editor and makes sure the caret is inside it. An existing caret
 * inside the editor is kept (the user may have placed it on purpose);
 * otherwise the caret moves to the end of the content.
 * @param {HTMLElement} element
 * @returns {boolean} true when a selection inside the element is in place
 */
export function focusWithCaret(element) {
  const doc = element.ownerDocument;
  const selection = doc.defaultView?.getSelection();
  element.focus({ preventScroll: true });
  if (!selection) return false;

  if (selection.rangeCount > 0 && element.contains(selection.anchorNode)) {
    return true;
  }

  const range = doc.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
  return true;
}

/**
 * Reads the visible text of an editor element.
 * @param {HTMLElement} element
 * @returns {string}
 */
export function readEditorText(element) {
  return element.innerText ?? element.textContent ?? '';
}
