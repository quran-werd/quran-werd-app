/** Shared expand/collapse timing for the My Memorizations surah card. */
export const SURAH_CARD_TOGGLE_MS = 250;

/**
 * Height of the clipped expanded section. 0 when collapsed or before the
 * first onLayout measurement; otherwise the last measured content height.
 */
export function targetExpandHeight(
  expanded: boolean,
  measuredContentHeight: number,
): number {
  return expanded && measuredContentHeight > 0 ? measuredContentHeight : 0;
}

/** Ignore zero and sub-pixel layout noise when updating the cached height. */
export function shouldCommitMeasuredHeight(
  current: number,
  next: number,
  tolerance = 0.5,
): boolean {
  return next > 0 && Math.abs(next - current) >= tolerance;
}
