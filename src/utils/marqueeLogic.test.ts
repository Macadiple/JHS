import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MARQUEE_DRAG_CLICK_THRESHOLD_PX,
  applyMarqueeDragDelta,
  shouldSuppressMarqueeClick,
  wrapMarqueeOffset,
} from './marqueeLogic';

test('wrapMarqueeOffset keeps offsets seamlessly inside [0, loopWidth) in both directions', () => {
  assert.equal(wrapMarqueeOffset(0, 1000), 0);
  assert.equal(wrapMarqueeOffset(250, 1000), 250);
  assert.equal(wrapMarqueeOffset(1000, 1000), 0);
  assert.equal(wrapMarqueeOffset(1250, 1000), 250);
  assert.equal(wrapMarqueeOffset(-1, 1000), 999);
  assert.equal(wrapMarqueeOffset(-1250, 1000), 750);
  assert.equal(wrapMarqueeOffset(120, 0), 0);
});

test('applyMarqueeDragDelta moves track left on negative deltaX and right on positive deltaX across seam boundaries', () => {
  // Drag cursor left by 100px -> track advances left (offset increases)
  assert.equal(applyMarqueeDragDelta(200, -100, 1000), 300);
  // Drag cursor right by 100px -> track moves right (offset decreases)
  assert.equal(applyMarqueeDragDelta(200, 100, 1000), 100);
  // Dragging right past 0 wraps seamlessly to the end of the loop
  assert.equal(applyMarqueeDragDelta(40, 100, 1000), 940);
  // Dragging left past loopWidth wraps seamlessly back near 0
  assert.equal(applyMarqueeDragDelta(960, -100, 1000), 60);
});

test('shouldSuppressMarqueeClick distinguishes normal clicks from cursor drags', () => {
  assert.equal(shouldSuppressMarqueeClick(0), false);
  assert.equal(shouldSuppressMarqueeClick(MARQUEE_DRAG_CLICK_THRESHOLD_PX), false);
  assert.equal(shouldSuppressMarqueeClick(MARQUEE_DRAG_CLICK_THRESHOLD_PX + 1), true);
  assert.equal(shouldSuppressMarqueeClick(-25), true);
});
