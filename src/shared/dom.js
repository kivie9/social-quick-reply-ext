/**
 * Small, safe element factory. Text is always set through textContent and
 * attributes through setAttribute, so no string is ever parsed as HTML.
 *
 * @param {Document} doc
 * @param {string} tag
 * @param {{
 *   className?: string,
 *   text?: string,
 *   attrs?: Record<string, string>,
 *   on?: Record<string, EventListener>,
 * }} [options]
 * @param {Node[]} [children]
 * @returns {HTMLElement}
 */
export function createElement(doc, tag, options = {}, children = []) {
  const { className, text, attrs = {}, on = {} } = options;
  const element = doc.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  for (const [name, value] of Object.entries(attrs)) {
    element.setAttribute(name, value);
  }
  for (const [type, listener] of Object.entries(on)) {
    element.addEventListener(type, listener);
  }
  element.append(...children);
  return element;
}

/**
 * Stops a pointer press from moving focus away from the comment box, which
 * would otherwise lose the caret before we insert text.
 * @param {Event} event
 */
export function keepFocus(event) {
  event.preventDefault();
}
