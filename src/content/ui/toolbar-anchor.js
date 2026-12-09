import { computeToolbarSpot } from './position.js';

/**
 * Looks at the small buttons under a comment box (emoji, photo, GIF, send…)
 * and returns where a button of `size` px fits in that row. Only reads the
 * page: nothing is added to the site's own markup, so the site cannot remove it.
 * @param {HTMLElement} box
 * @param {number} size
 * @returns {{ top: number, left: number } | null}
 */
export function findToolbarSpot(box, size) {
  const form = box.closest('form');
  if (!form) return null;
  const boxBottom = box.getBoundingClientRect().bottom;
  const icons = [];
  for (const element of form.querySelectorAll('[role="button"], button')) {
    if (element.querySelector('[role="button"], button')) continue; // outer wrapper, not an icon
    const rect = element.getBoundingClientRect();
    const small = rect.width >= 10 && rect.width <= 44 && rect.height >= 10 && rect.height <= 44;
    if (small && rect.top >= boxBottom - 2) icons.push(rect);
  }
  return computeToolbarSpot(icons, size);
}
