// Pure layout maths for the floating UI. No DOM access, so it runs in Node tests.

/**
 * @typedef {{ top: number, right: number, bottom: number, left: number }} Rect
 * @typedef {{ width: number, height: number, margin: number }} Viewport
 * @typedef {{ top: number, left: number }} Point
 */

/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 */
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/**
 * Places the trigger button just above the box's right edge, or below the box
 * when there is no room above.
 * @param {Rect} box
 * @param {{ size: number, gap: number, viewport: Viewport }} options
 * @returns {Point}
 */
export function computeButtonPosition(box, { size, gap, viewport }) {
  const above = box.top - size - gap;
  const top = above >= viewport.margin ? above : box.bottom + gap;
  const left = clamp(box.right - size, viewport.margin, viewport.width - size - viewport.margin);
  return { top, left };
}

/**
 * Places the panel below the button (right-aligned with it), or above when it
 * only fits there. When it fits on neither side it goes on the roomier side
 * and gets a max height so it scrolls instead of covering the button.
 * @param {Point} button
 * @param {{ buttonSize: number, width: number, height: number, maxHeight: number, gap: number, viewport: Viewport }} options
 *   height is the panel's natural content height
 * @returns {Point & { maxHeight: number }}
 */
export function computePanelPosition(button, { buttonSize, width, height, maxHeight, gap, viewport }) {
  const belowTop = button.top + buttonSize + gap;
  const spaceBelow = viewport.height - viewport.margin - belowTop;
  const spaceAbove = button.top - gap - viewport.margin;
  const wanted = Math.min(height, maxHeight);
  const left = clamp(button.left + buttonSize - width, viewport.margin, viewport.width - width - viewport.margin);

  const useBelow = wanted <= spaceBelow || (wanted > spaceAbove && spaceBelow >= spaceAbove);
  if (useBelow) {
    return { top: belowTop, left, maxHeight: Math.max(0, Math.min(maxHeight, spaceBelow)) };
  }
  const limit = Math.max(0, Math.min(maxHeight, spaceAbove));
  return { top: button.top - gap - Math.min(wanted, limit), left, maxHeight: limit };
}
