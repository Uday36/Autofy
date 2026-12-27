const UNIT_SECONDS = Object.freeze({
  s: 1,
  m: 60,
  h: 60 * 60,
  d: 60 * 60 * 24,
});

const DURATION_REGEX = /^(\d+)([smhd])$/;

export function parseDurationToSeconds(rawValue, label = 'Duration') {
  const value = String(rawValue || '').trim().toLowerCase();
  const match = DURATION_REGEX.exec(value);

  if (!match) {
    throw new Error(
      `Invalid ${label} "${rawValue}". Expected a positive integer followed by s, m, h, or d (e.g. "15m", "30d").`
    );
  }

  const amount = Number(match[1]);
  const unit = match[2];

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error(`Invalid ${label} "${rawValue}". Amount must be a positive integer.`);
  }

  return amount * UNIT_SECONDS[unit];
}
