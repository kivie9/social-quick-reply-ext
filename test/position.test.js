import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clamp, computeButtonPosition, computePanelPosition, computeToolbarSpot } from '../src/content/ui/position.js';
import { loadTestCatalog } from './helpers/load-catalog.js';
loadTestCatalog();

const viewport = { width: 1000, height: 800, margin: 8 };

describe('clamp', () => {
  it('keeps values inside the range', () => {
    assert.equal(clamp(5, 0, 10), 5);
    assert.equal(clamp(-1, 0, 10), 0);
    assert.equal(clamp(11, 0, 10), 10);
  });

  it('prefers the minimum when the range is inverted', () => {
    assert.equal(clamp(5, 8, 2), 8);
  });
});

describe('computeButtonPosition', () => {
  const options = { size: 28, gap: 6, viewport };

  it('sits above the right edge of the box', () => {
    const box = { top: 400, bottom: 440, left: 100, right: 600 };
    assert.deepEqual(computeButtonPosition(box, options), { top: 366, left: 572 });
  });

  it('moves below the box when there is no room above', () => {
    const box = { top: 10, bottom: 50, left: 100, right: 600 };
    assert.equal(computeButtonPosition(box, options).top, 56);
  });

  it('stays inside the viewport horizontally', () => {
    const box = { top: 400, bottom: 440, left: 900, right: 1200 };
    assert.equal(computeButtonPosition(box, options).left, 1000 - 28 - 8);
  });
});

describe('computePanelPosition', () => {
  const options = { buttonSize: 28, width: 300, height: 200, maxHeight: 640, gap: 6, viewport };

  it('opens below the button, right-aligned', () => {
    const result = computePanelPosition({ top: 100, left: 572 }, options);
    assert.equal(result.top, 134);
    assert.equal(result.left, 300);
    assert.equal(result.maxHeight, Math.min(640, 800 - 8 - 134));
  });

  it('flips above when it only fits above', () => {
    const result = computePanelPosition({ top: 700, left: 572 }, options);
    assert.equal(result.top, 700 - 6 - 200);
    assert.ok(result.top + 200 <= 700);
  });

  it('never covers the button when it fits on neither side', () => {
    const tall = { ...options, height: 1000 };
    const below = computePanelPosition({ top: 200, left: 572 }, tall);
    assert.equal(below.top, 234);
    assert.equal(below.maxHeight, 800 - 8 - 234);
    const above = computePanelPosition({ top: 600, left: 572 }, tall);
    assert.ok(above.top + above.maxHeight <= 600 - 6);
    assert.ok(above.top >= 8);
  });

  it('caps the height at maxHeight', () => {
    assert.equal(computePanelPosition({ top: 0, left: 572 }, { ...options, maxHeight: 300 }).maxHeight, 300);
  });

  it('grows to the right when the button is near the left edge', () => {
    // Little room on the left, plenty on the right: start at the button's left edge.
    assert.equal(computePanelPosition({ top: 100, left: 20 }, options).left, 20);
  });

  it('stays inside the viewport on the right', () => {
    const result = computePanelPosition({ top: 100, left: 780 }, options);
    assert.ok(result.left + 300 <= 1000 - 8);
  });

  it('opens on the side with more room, even if it would also fit on the other', () => {
    // 800 high viewport: a button at y=500 has about 260 below and 494 above.
    const above = computePanelPosition({ top: 500, left: 572 }, options);
    assert.ok(above.top + 200 <= 500, 'above the button');
    const below = computePanelPosition({ top: 100, left: 572 }, options);
    assert.equal(below.top, 134);
  });
});

describe('computeToolbarSpot', () => {
  const icon = (left) => ({ top: 100, bottom: 116, left, right: left + 16 });

  it('goes after the last icon of the left group, at the same spacing', () => {
    const icons = [icon(16), icon(48), icon(80), icon(112), icon(144), icon(416)]; // last one is "send"
    const spot = computeToolbarSpot(icons, 24);
    assert.deepEqual(spot, { top: 104 - 8, left: 152 + 32 - 12 });
  });

  it('gives up when the row is not recognisable', () => {
    assert.equal(computeToolbarSpot([], 24), null);
    assert.equal(computeToolbarSpot([icon(16)], 24), null);
    assert.equal(computeToolbarSpot([icon(16), icon(400)], 24), null); // no left group
  });

  it('gives up when there is no room before the next icon', () => {
    assert.equal(computeToolbarSpot([icon(16), icon(80), icon(150)], 24), null);
  });
});
