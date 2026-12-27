export const BANNER_AUTO_DISMISS_MS = 3500;

/**
 * Transient success messages auto-dismiss; errors, warnings, and info stay
 * until the user explicitly dismisses them unless overridden.
 */
export function getBannerAutoDismissMs(tone, explicitMs) {
  if (typeof explicitMs === 'number' && Number.isFinite(explicitMs)) {
    return Math.max(0, explicitMs);
  }
  return tone === 'success' ? BANNER_AUTO_DISMISS_MS : 0;
}

/**
 * Computes the next focused index inside a roving keyboard menu.
 */
export function getNextMenuIndex(currentIndex, key, itemCount) {
  if (!Number.isInteger(itemCount) || itemCount <= 0) {
    return -1;
  }
  const safeCurrent =
    Number.isInteger(currentIndex) && currentIndex >= 0 && currentIndex < itemCount
      ? currentIndex
      : 0;

  if (key === 'ArrowDown') {
    return (safeCurrent + 1) % itemCount;
  }
  if (key === 'ArrowUp') {
    return (safeCurrent - 1 + itemCount) % itemCount;
  }
  if (key === 'Home') {
    return 0;
  }
  if (key === 'End') {
    return itemCount - 1;
  }
  return safeCurrent;
}
