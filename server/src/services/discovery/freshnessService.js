/**
 * Honest Job Freshness & Verification Service.
 *
 * Statuses:
 * - ACTIVE: recently verified and listing/application remains available.
 * - UNVERIFIED: verification overdue or temporary source/network error (429/5xx/timeout/403).
 * - CLOSED: confirmed removed (404/410), explicit closed text, or deadline passed.
 *
 * Never marks a job CLOSED because of a single transient network failure.
 */

export const FRESHNESS_OVERDUE_MS = 48 * 60 * 60 * 1000; // 48 hours

const CONFIRMED_CLOSED_RE =
  /\b(this\s+job\s+(?:is\s+no\s+longer\s+available|has\s+(?:expired|been\s+closed|closed|been\s+filled))|position\s+(?:has\s+been\s+filled|is\s+closed)|no\s+longer\s+accepting\s+applications|vacancy\s+(?:is\s+closed|has\s+expired)|job\s+not\s+found|404\s*[-–—]\s*page\s+not\s+found)\b/i;

const TEMPORARY_BLOCK_RE =
  /\b(verify\s+you\s+are\s+human|captcha|checking\s+your\s+browser|access\s+denied|sign\s+in\s+to\s+continue)\b/i;

export function classifyFreshnessOutcome({
  httpStatus = 0,
  bodyText = '',
  networkError = false,
  closesAt = null,
  nowMs = Date.now(),
} = {}) {
  if (closesAt) {
    const ts = new Date(closesAt).getTime();
    if (!Number.isNaN(ts) && ts <= nowMs) {
      return {
        freshnessStatus: 'CLOSED',
        status: 'expired',
        closureReason: 'Verified application deadline passed',
        lastSourceResponse: 'deadline_passed',
      };
    }
  }

  if (networkError) {
    return {
      freshnessStatus: 'UNVERIFIED',
      status: 'needs_recheck',
      closureReason: '',
      lastSourceResponse: 'network_error',
    };
  }

  if (httpStatus === 404 || httpStatus === 410) {
    return {
      freshnessStatus: 'CLOSED',
      status: 'closed',
      closureReason: `Listing returned HTTP ${httpStatus}`,
      lastSourceResponse: `http_${httpStatus}`,
    };
  }

  if (httpStatus === 429 || httpStatus === 403 || httpStatus >= 500 || httpStatus === 0) {
    return {
      freshnessStatus: 'UNVERIFIED',
      status: 'needs_recheck',
      closureReason: '',
      lastSourceResponse: httpStatus ? `http_${httpStatus}` : 'no_response',
    };
  }

  const text = String(bodyText || '');
  if (CONFIRMED_CLOSED_RE.test(text)) {
    return {
      freshnessStatus: 'CLOSED',
      status: 'closed',
      closureReason: 'Listing explicitly indicates the role is closed',
      lastSourceResponse: 'explicit_closed',
    };
  }
  if (TEMPORARY_BLOCK_RE.test(text)) {
    return {
      freshnessStatus: 'UNVERIFIED',
      status: 'needs_recheck',
      closureReason: '',
      lastSourceResponse: 'auth_or_bot_wall',
    };
  }

  return {
    freshnessStatus: 'ACTIVE',
    status: 'active',
    closureReason: '',
    lastSourceResponse: `http_${httpStatus || 200}`,
  };
}

export function isJobFreshnessOverdue(job, nowMs = Date.now()) {
  if (!job) return false;
  if (job.freshnessStatus === 'CLOSED' || job.status === 'closed' || job.status === 'expired') {
    return false;
  }
  const lastVerified = job.lastVerifiedAt
    ? new Date(job.lastVerifiedAt).getTime()
    : job.lastCheckedAt
      ? new Date(job.lastCheckedAt).getTime()
      : 0;
  return !lastVerified || nowMs - lastVerified >= FRESHNESS_OVERDUE_MS;
}
