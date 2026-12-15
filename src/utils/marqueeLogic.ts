export const MARQUEE_DRAG_CLICK_THRESHOLD_PX = 6;

/**
 * Wraps a horizontal marquee offset cleanly into `[0, loopWidth)` so the
 * two-copy track loops seamlessly in both left and right directions.
 */
export function wrapMarqueeOffset(offset: number, loopWidth: number): number {
  if (!Number.isFinite(offset) || !Number.isFinite(loopWidth) || loopWidth <= 0) {
    return 0;
  }
  const wrapped = offset % loopWidth;
  return wrapped < 0 ? wrapped + loopWidth : wrapped;
}

/**
 * Applies a cursor/touch drag delta (`deltaX = currentClientX - prevClientX`)
 * to the marquee offset. Dragging the cursor right (`deltaX > 0`) moves the
 * track to the right (reducing the leftward offset); dragging left (`deltaX < 0`)
 * advances the track to the left.
 */
export function applyMarqueeDragDelta(
  currentOffset: number,
  deltaX: number,
  loopWidth: number,
): number {
  return wrapMarqueeOffset(currentOffset - deltaX, loopWidth);
}

/**
 * Returns true when pointer movement exceeded the click threshold so releasing
 * a drag does not accidentally trigger a brand tile's click-to-filter action.
 */
export function shouldSuppressMarqueeClick(totalDragDistancePx: number): boolean {
  return Math.abs(totalDragDistancePx) > MARQUEE_DRAG_CLICK_THRESHOLD_PX;
}
