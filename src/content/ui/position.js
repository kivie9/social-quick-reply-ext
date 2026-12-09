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

  // Sideways: grow towards whichever side of the button has more room. The
  // panel's right edge lines up with the button's right edge (grows left), or
  // its left edge with the button's left edge (grows right).
  const roomLeft = button.left + buttonSize - viewport.margin;
  const roomRight = viewport.width - viewport.margin - button.left;
  const growLeft = roomLeft >= roomRight || roomRight < width;
  const preferred = growLeft ? button.left + buttonSize - width : button.left;
  const left = clamp(preferred, viewport.margin, viewport.width - width - viewport.margin);

  // Vertically: open on the side with more room, so the panel covers as little
  // as possible and needs the least scrolling.
  const useBelow = spaceBelow >= spaceAbove;
  if (useBelow) {
    return { top: belowTop, left, maxHeight: Math.max(0, Math.min(maxHeight, spaceBelow)) };
  }
  const limit = Math.max(0, Math.min(maxHeight, spaceAbove));
  return { top: button.top - gap - Math.min(wanted, limit), left, maxHeight: limit };
}

/**
 * Where the sparkle goes so it sits in the site's own row of small icons
 * (emoji, photo, GIF…): right after the last icon of the left-hand group,
 * on the same row and at the same spacing. Returns null when the row is not
 * recognisable, so the caller can fall back to floating above the box.
 * @param {Rect[]} icons  small buttons under the comment box
 * @param {number} size   width and height of the sparkle button
 * @returns {Point | null}
 */
export function computeToolbarSpot(icons, size) {
  if (icons.length < 2) return null;
  const centreY = (/** @type {Rect} */ r) => (r.top + r.bottom) / 2;
  const first = icons.reduce((a, b) => (b.top < a.top ? b : a));
  const row = icons.filter((r) => Math.abs(centreY(r) - centreY(first)) <= 8).sort((a, b) => a.left - b.left);

  // The left-hand group ends where the gap to the next icon (usually "send") gets large.
  const group = [row[0]];
  for (let i = 1; i < row.length; i += 1) {
    if (row[i].left - row[i - 1].right > 48) break;
    group.push(row[i]);
  }
  if (group.length < 2) return null;

  const last = group[group.length - 1];
  const pitch = (last.left - group[0].left) / (group.length - 1);
  const left = (last.left + last.right) / 2 + pitch - size / 2;
  const next = row[group.length];
  if (next && left + size > next.left) return null;
  return { top: centreY(first) - size / 2, left };
}
