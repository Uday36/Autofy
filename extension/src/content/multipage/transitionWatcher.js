/**
 * Waits safely for a delayed step transition or newly rendered fields after the user
 * clicks Next/Continue manually. Bounded by timeoutMs and requires DOM stability
 * before returning so half-mounted forms are not scanned prematurely.
 */
export async function waitForStepTransition({
  getSnapshot,
  previousFingerprint = '',
  timeoutMs = 3500,
  pollIntervalMs = 200,
  stableChecksRequired = 2,
  nowFn = () => Date.now(),
  waitFn = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  isCancelled = () => false,
} = {}) {
  if (typeof getSnapshot !== 'function') {
    return { changed: false, timedOut: false, cancelled: false, snapshot: null };
  }

  const deadline = nowFn() + Math.max(0, timeoutMs);
  let lastSnapshot = getSnapshot();
  let lastObservedFingerprint = lastSnapshot?.stepInfo?.stepFingerprint || '';
  let sawChange = Boolean(
    previousFingerprint && lastObservedFingerprint && lastObservedFingerprint !== previousFingerprint
  );
  let stableCount = sawChange ? 1 : 0;

  while (nowFn() <= deadline) {
    if (isCancelled()) {
      return { changed: false, timedOut: false, cancelled: true, snapshot: lastSnapshot };
    }

    await waitFn(pollIntervalMs);

    if (isCancelled()) {
      return { changed: false, timedOut: false, cancelled: true, snapshot: lastSnapshot };
    }

    const nextSnapshot = getSnapshot();
    const nextFingerprint = nextSnapshot?.stepInfo?.stepFingerprint || '';
    const nextFieldCount = nextSnapshot?.fields?.length ?? 0;

    if (previousFingerprint && nextFingerprint && nextFingerprint !== previousFingerprint) {
      if (nextFingerprint === lastObservedFingerprint && nextFieldCount === (lastSnapshot?.fields?.length ?? 0)) {
        stableCount += 1;
      } else {
        sawChange = true;
        stableCount = 1;
      }
      lastSnapshot = nextSnapshot;
      lastObservedFingerprint = nextFingerprint;

      if (sawChange && stableCount >= stableChecksRequired && nextFieldCount > 0) {
        return {
          changed: true,
          timedOut: false,
          cancelled: false,
          snapshot: nextSnapshot,
        };
      }
    } else {
      lastSnapshot = nextSnapshot;
      lastObservedFingerprint = nextFingerprint;
    }
  }

  return {
    changed: sawChange,
    timedOut: !sawChange,
    cancelled: false,
    snapshot: lastSnapshot,
  };
}
