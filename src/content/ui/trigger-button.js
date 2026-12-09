import { createElement, keepFocus } from '../../shared/dom.js';

/**
 * The floating sparkle button shown next to the focused comment box.
 * @param {{ doc: Document, root: ShadowRoot, label: string, onActivate: () => void }} options
 */
export function createTriggerButton({ doc, root, label, onActivate }) {
  const button = createElement(doc, 'button', {
    className: 'trigger',
    text: '✨',
    attrs: { type: 'button', 'aria-label': label, title: label },
    on: {
      mousedown: keepFocus,
      click: () => onActivate(),
    },
  });
  button.hidden = true;
  root.append(button);

  return Object.freeze({
    show() {
      button.hidden = false;
    },
    hide() {
      button.hidden = true;
    },
    isVisible() {
      return !button.hidden;
    },
    /** @param {{ top: number, left: number }} point */
    place({ top, left }) {
      button.style.top = `${Math.round(top)}px`;
      button.style.left = `${Math.round(left)}px`;
    },
  });
}
