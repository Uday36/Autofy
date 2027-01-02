import { API_PATHS } from '../../../shared/constants.js';
import { extensionConfig } from '../config/env.js';
import {
  clearStoredSession,
  getStoredSession,
  saveStoredSession,
  updateStoredUser,
} from './authStorage.js';

const REQUEST_TIMEOUT_MS = 45000;
const HEALTH_CHECK_TIMEOUT_MS = 50000;
const DOWNLOAD_TIMEOUT_MS = 45000;
const AI_REQUEST_TIMEOUT_MS = 45000;
const ACCESS_TOKEN_REFRESH_BUFFER_MS = 30 * 1000;
const WAKEUP_RETRY_DELAY_MS = 1500;

// Deduplicates concurrent refresh-token rotations so parallel requests never trigger
// false refresh-token reuse detection on the backend.
let inFlightRefreshPromise = null;

// Deduplicates concurrent identical GET /api/jobs/discover requests.
const inFlightDiscoverRequests = new Map();

function parseRetryAfterHeaderSeconds(response) {
  const raw = response?.headers?.get?.('retry-after');
  if (!raw) return undefined;
  const trimmed = String(raw).trim();
  const asNum = Number(trimmed);
  if (Number.isFinite(asNum) && asNum > 0) {
    return Math.ceil(asNum);
  }
  const asDate = Date.parse(trimmed);
  if (Number.isFinite(asDate)) {
    const diffSec = Math.ceil((asDate - Date.now()) / 1000);
    return diffSec > 0 ? diffSec : undefined;
  }
  return undefined;
}

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Bounded retry with exponential backoff specifically for transient HTTP 429 responses
 * on Auto Apply / Job Discovery calls, honoring server Retry-After instructions.
 * Clearly names which service reached its rate limit when retries are exhausted.
 */
export async function requestWith429Retry(
  makeCall,
  {
    serviceLabel = 'Autofy API',
    maxRetries = 2,
    baseDelayMs = 1000,
    maxWaitMs = 15000,
    sleepFn = defaultSleep,
  } = {}
) {
  let lastResult = null;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const result = await makeCall();
    lastResult = result;
    if (result?.ok || result?.status !== 429) {
      return result;
    }

    const retryAfterSec = Number(result.retryAfterSeconds || 0);
    // If server explicitly asks to wait longer than maxWaitMs, don't stall UI — surface immediately.
    if (attempt === maxRetries || (retryAfterSec > 0 && retryAfterSec * 1000 > maxWaitMs)) {
      const waitHint = retryAfterSec > 0 ? ` Retry in ~${retryAfterSec}s.` : ' Please try again shortly.';
      const baseMsg = result.error || `${serviceLabel} rate limit reached.`;
      return {
        ...result,
        service: result.service || serviceLabel,
        error: baseMsg.toLowerCase().includes(serviceLabel.toLowerCase())
          ? `${baseMsg}${waitHint}`
          : `${serviceLabel}: ${baseMsg}${waitHint}`,
      };
    }

    const backoffMs =
      retryAfterSec > 0
        ? Math.min(maxWaitMs, retryAfterSec * 1000)
        : Math.min(maxWaitMs, baseDelayMs * Math.pow(2, attempt));
    await sleepFn(backoffMs);
  }
  return lastResult;
}

function isLocalApiUrl(url = '') {
  try {
    const host = new URL(String(url || '')).hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
  } catch {
    return /localhost|127\.0\.0\.1/i.test(String(url || ''));
  }
}

function getTimeoutErrorMessage(url = '') {
  if (isLocalApiUrl(url)) {
    return 'Request to local Autofy backend timed out. Check local backend logs and retry.';
  }
  return 'Waking up Autofy backend timed out. Free hosting may be waking up—please retry in a few seconds.';
}

async function requestJson(
  path,
  { method = 'GET', body, accessToken, timeoutMs = REQUEST_TIMEOUT_MS, _retriedWakeup = false } = {}
) {
  const normalizedMethod = String(method || 'GET').toUpperCase();
  const canRetryIdempotent =
    !_retriedWakeup && (normalizedMethod === 'GET' || normalizedMethod === 'HEAD');
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const url = `${extensionConfig.apiBaseUrl}${path}`;

  const headers = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  try {
    const response = await fetch(url, {
      method: normalizedMethod,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const isTransientGatewayStatus =
      response.status === 502 || response.status === 503 || response.status === 504;

    if (!contentType.includes('application/json')) {
      if (isTransientGatewayStatus && canRetryIdempotent) {
        clearTimeout(timeoutId);
        await defaultSleep(WAKEUP_RETRY_DELAY_MS);
        return requestJson(path, {
          method: normalizedMethod,
          body,
          accessToken,
          timeoutMs,
          _retriedWakeup: true,
        });
      }
      if (isTransientGatewayStatus) {
        return {
          ok: false,
          status: response.status,
          code: 'SERVER_UNAVAILABLE',
          retryable: true,
          error: `Waking up Autofy backend (HTTP ${response.status}). Free hosting may be waking up—please retry in a few seconds.`,
        };
      }
      return {
        ok: false,
        status: response.status,
        code: 'UNEXPECTED_RESPONSE_FORMAT',
        error: `Unexpected response format (HTTP ${response.status}).`,
      };
    }

    let data;
    try {
      data = await response.json();
    } catch {
      if (isTransientGatewayStatus) {
        return {
          ok: false,
          status: response.status,
          code: 'SERVER_UNAVAILABLE',
          retryable: true,
          error: `Waking up Autofy backend (HTTP ${response.status}). Please retry in a few seconds.`,
        };
      }
      return {
        ok: false,
        status: response.status,
        code: 'MALFORMED_JSON_RESPONSE',
        error: `Server returned malformed JSON (HTTP ${response.status}). Please retry.`,
      };
    }

    if (!response.ok) {
      if (isTransientGatewayStatus && canRetryIdempotent) {
        clearTimeout(timeoutId);
        await defaultSleep(WAKEUP_RETRY_DELAY_MS);
        return requestJson(path, {
          method: normalizedMethod,
          body,
          accessToken,
          timeoutMs,
          _retriedWakeup: true,
        });
      }
      const headerRetryAfter = response.status === 429 ? parseRetryAfterHeaderSeconds(response) : undefined;
      return {
        ok: false,
        status: response.status,
        error: data?.error || `Request failed with HTTP ${response.status}.`,
        code: data?.code,
        service: data?.service,
        retryable: response.status === 429 || isTransientGatewayStatus,
        retryAfterSeconds: data?.retryAfterSeconds ?? headerRetryAfter,
      };
    }

    return {
      ok: true,
      status: response.status,
      data,
    };
  } catch (error) {
    const isTimeout = error?.name === 'AbortError';
    if (!isTimeout && canRetryIdempotent) {
      clearTimeout(timeoutId);
      await defaultSleep(WAKEUP_RETRY_DELAY_MS);
      return requestJson(path, {
        method: normalizedMethod,
        body,
        accessToken,
        timeoutMs,
        _retriedWakeup: true,
      });
    }
    return {
      ok: false,
      status: 0,
      code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
      retryable: !isTimeout,
      error: isTimeout
        ? getTimeoutErrorMessage(extensionConfig.apiBaseUrl)
        : 'Unable to reach the Autofy backend. Check your internet connection and try again.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function fetchBackendHealth() {
  const result = await requestJson(API_PATHS.HEALTH, { timeoutMs: HEALTH_CHECK_TIMEOUT_MS });
  return {
    ...result,
    checkedAt: new Date().toISOString(),
    apiBaseUrl: extensionConfig.apiBaseUrl,
  };
}

export function sendEmailOtp(email) {
  return requestJson(API_PATHS.AUTH_EMAIL_SEND_OTP, {
    method: 'POST',
    body: { email },
  });
}

export async function verifyEmailOtp(email, otp) {
  const result = await requestJson(API_PATHS.AUTH_EMAIL_VERIFY_OTP, {
    method: 'POST',
    body: { email, otp },
  });

  if (result.ok) {
    await saveStoredSession(result.data);
  }

  return result;
}

export async function exchangeGoogleAuthCode({ code, codeVerifier, redirectUri }) {
  const result = await requestJson(API_PATHS.AUTH_GOOGLE, {
    method: 'POST',
    body: { code, codeVerifier, redirectUri },
  });

  if (result.ok) {
    await saveStoredSession(result.data);
  }

  return result;
}

export function fetchCurrentUser(accessToken) {
  return requestJson(API_PATHS.AUTH_ME, {
    method: 'GET',
    accessToken,
  });
}

export function refreshSessionTokens(refreshToken) {
  return requestJson(API_PATHS.AUTH_REFRESH, {
    method: 'POST',
    body: { refreshToken },
  });
}

export async function logoutCurrentSession() {
  const session = await getStoredSession();

  let serverRevoked = true;
  if (session?.accessToken || session?.refreshToken) {
    const result = await requestJson(API_PATHS.AUTH_LOGOUT, {
      method: 'POST',
      accessToken: session?.accessToken,
      body: session?.refreshToken ? { refreshToken: session.refreshToken } : {},
    });
    serverRevoked = result.ok;
  }

  await clearStoredSession();
  return { ok: true, serverRevoked };
}

/**
 * Restores and verifies the persisted authentication session.
 * Automatically rotates tokens using the refresh token when the access token expires.
 */
export async function restoreSession() {
  const session = await getStoredSession();
  if (!session?.refreshToken) {
    return { authenticated: false, user: null, error: null };
  }

  const now = Date.now();
  const hasUsableAccessToken =
    Boolean(session.accessToken) &&
    (!session.accessTokenExpiresAt ||
      session.accessTokenExpiresAt - now > ACCESS_TOKEN_REFRESH_BUFFER_MS);

  if (hasUsableAccessToken) {
    const meResult = await fetchCurrentUser(session.accessToken);
    if (meResult.ok) {
      await updateStoredUser(meResult.data.user);
      return { authenticated: true, user: meResult.data.user, error: null };
    }

    if (meResult.status === 0 || meResult.status >= 500) {
      return { authenticated: false, user: null, error: meResult.error, unreachable: true };
    }

    if (meResult.status === 403) {
      await clearStoredSession();
      return { authenticated: false, user: null, error: meResult.error };
    }
  }

  // Access token is missing, near expiry, or rejected (401) — attempt rotation.
  const refreshResult = await refreshSessionTokens(session.refreshToken);
  if (!refreshResult.ok) {
    if (refreshResult.status === 0 || refreshResult.status >= 500) {
      return { authenticated: false, user: null, error: refreshResult.error, unreachable: true };
    }

    await clearStoredSession();
    return { authenticated: false, user: null, error: null };
  }

  await saveStoredSession(refreshResult.data);
  return { authenticated: true, user: refreshResult.data.user, error: null };
}

async function refreshTokensSingleFlight(refreshToken) {
  if (!inFlightRefreshPromise) {
    inFlightRefreshPromise = (async () => {
      const refreshed = await refreshSessionTokens(refreshToken);
      if (!refreshed.ok) {
        if (refreshed.status === 401 || refreshed.status === 403) {
          await clearStoredSession();
          return {
            ok: false,
            status: refreshed.status,
            error: 'Your session expired. Please sign in again.',
          };
        }
        return {
          ok: false,
          status: refreshed.status,
          error: refreshed.error || 'Unable to refresh session.',
        };
      }
      await saveStoredSession(refreshed.data);
      return { ok: true, accessToken: refreshed.data.accessToken };
    })().finally(() => {
      inFlightRefreshPromise = null;
    });
  }
  return inFlightRefreshPromise;
}

async function getValidAccessToken({ forceRefresh = false } = {}) {
  const session = await getStoredSession();
  if (!session?.refreshToken) {
    return { ok: false, error: 'Please sign in to continue.' };
  }

  const now = Date.now();
  const hasUsableAccessToken =
    !forceRefresh &&
    Boolean(session.accessToken) &&
    (!session.accessTokenExpiresAt ||
      session.accessTokenExpiresAt - now > ACCESS_TOKEN_REFRESH_BUFFER_MS);

  if (hasUsableAccessToken) {
    return { ok: true, accessToken: session.accessToken };
  }

  return refreshTokensSingleFlight(session.refreshToken);
}

async function authenticatedRequestJson(path, options = {}) {
  const tokenResult = await getValidAccessToken();
  if (!tokenResult.ok) {
    return { ok: false, status: tokenResult.status || 401, error: tokenResult.error };
  }

  let result = await requestJson(path, {
    ...options,
    accessToken: tokenResult.accessToken,
  });

  if (!result.ok && result.status === 401) {
    const retryToken = await getValidAccessToken({ forceRefresh: true });
    if (!retryToken.ok) {
      return { ok: false, status: 401, error: retryToken.error };
    }
    result = await requestJson(path, {
      ...options,
      accessToken: retryToken.accessToken,
    });
  }

  return result;
}

export function fetchCurrentResume() {
  return authenticatedRequestJson(API_PATHS.RESUME_CURRENT, { method: 'GET' });
}

export function fetchParsedResume() {
  return authenticatedRequestJson(API_PATHS.RESUME_PARSED, { method: 'GET' });
}

export function deleteCurrentResume() {
  return authenticatedRequestJson(API_PATHS.RESUME_CURRENT, { method: 'DELETE' });
}

function sendResumeXhr(file, accessToken, { onProgress, onStageChange } = {}) {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    const url = `${extensionConfig.apiBaseUrl}${API_PATHS.RESUME_UPLOAD}`;
    const formData = new FormData();
    formData.append('resume', file, file.name);

    xhr.open('POST', url, true);
    xhr.timeout = 45000;
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);

    if (onStageChange) {
      onStageChange('uploading');
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress(percent);
      }
    };

    xhr.upload.onload = () => {
      if (typeof onProgress === 'function') {
        onProgress(100);
      }
      if (onStageChange) {
        onStageChange('parsing');
      }
    };

    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        resolve({
          ok: false,
          status: xhr.status,
          error: `Unexpected server response (HTTP ${xhr.status}).`,
        });
        return;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ ok: true, status: xhr.status, data });
      } else {
        resolve({
          ok: false,
          status: xhr.status,
          error: data?.error || `Upload failed with HTTP ${xhr.status}.`,
          code: data?.code,
        });
      }
    };

    xhr.onerror = () => {
      resolve({
        ok: false,
        status: 0,
        error: 'Network error while uploading resume. Check your connection and try again.',
      });
    };

    xhr.ontimeout = () => {
      resolve({
        ok: false,
        status: 0,
        error: 'Resume upload or parsing timed out. Free hosting may be waking up—please try again.',
      });
    };

    xhr.send(formData);
  });
}

export async function uploadResumeFile(file, callbacks = {}) {
  const tokenResult = await getValidAccessToken();
  if (!tokenResult.ok) {
    return { ok: false, status: tokenResult.status || 401, error: tokenResult.error };
  }

  let result = await sendResumeXhr(file, tokenResult.accessToken, callbacks);

  if (!result.ok && result.status === 401) {
    const retryToken = await getValidAccessToken({ forceRefresh: true });
    if (!retryToken.ok) {
      return { ok: false, status: 401, error: retryToken.error };
    }
    result = await sendResumeXhr(file, retryToken.accessToken, callbacks);
  }

  return result;
}

async function authenticatedDownloadBlob(path, defaultFileName = 'resume.pdf') {
  const execute = async (accessToken) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
    const url = `${extensionConfig.apiBaseUrl}${path}`;

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        let errorMessage = `Download failed (HTTP ${response.status}).`;
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = await response.json();
          errorMessage = data?.error || errorMessage;
        }
        return { ok: false, status: response.status, error: errorMessage };
      }

      const blob = await response.blob();
      const disposition = response.headers.get('content-disposition') || '';
      const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
      const basicMatch = /filename="([^"]+)"/i.exec(disposition);
      let fileName = defaultFileName;
      if (utf8Match?.[1]) {
        try {
          fileName = decodeURIComponent(utf8Match[1]);
        } catch {
          fileName = utf8Match[1];
        }
      } else if (basicMatch?.[1]) {
        fileName = basicMatch[1];
      }

      return { ok: true, status: response.status, blob, fileName };
    } catch (error) {
      const isTimeout = error?.name === 'AbortError';
      return {
        ok: false,
        status: 0,
        error: isTimeout
          ? 'Download timed out. Free hosting may be waking up—please try again.'
          : 'Unable to download file. Check your internet connection and try again.',
      };
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const tokenResult = await getValidAccessToken();
  if (!tokenResult.ok) {
    return { ok: false, status: tokenResult.status || 401, error: tokenResult.error };
  }

  let result = await execute(tokenResult.accessToken);
  if (!result.ok && result.status === 401) {
    const retryToken = await getValidAccessToken({ forceRefresh: true });
    if (!retryToken.ok) {
      return { ok: false, status: 401, error: retryToken.error };
    }
    result = await execute(retryToken.accessToken);
  }

  return result;
}

export function downloadResumeFile() {
  return authenticatedDownloadBlob(API_PATHS.RESUME_DOWNLOAD, 'resume');
}

export function fetchProfile() {
  return authenticatedRequestJson(API_PATHS.PROFILE, { method: 'GET' });
}

export function updateProfileSection(patch) {
  return authenticatedRequestJson(API_PATHS.PROFILE, {
    method: 'PUT',
    body: patch,
  });
}

export function fetchResumeProfileComparison() {
  return authenticatedRequestJson(API_PATHS.PROFILE_RESUME_COMPARISON, {
    method: 'GET',
  });
}

export function syncProfileFromResume(decisions) {
  return authenticatedRequestJson(API_PATHS.PROFILE_RESUME_SYNC, {
    method: 'POST',
    body: { decisions },
  });
}

export function analyzeJobDescription(payload) {
  return authenticatedRequestJson(API_PATHS.JOB_ANALYSIS, {
    method: 'POST',
    body: payload,
    timeoutMs: AI_REQUEST_TIMEOUT_MS,
  });
}

export function fetchJobAnalyses(limit = 20) {
  return authenticatedRequestJson(`${API_PATHS.JOB_ANALYSIS}?limit=${encodeURIComponent(limit)}`, {
    method: 'GET',
  });
}

export function fetchJobAnalysisById(analysisId) {
  return authenticatedRequestJson(
    `${API_PATHS.JOB_ANALYSIS}/${encodeURIComponent(analysisId)}`,
    { method: 'GET' }
  );
}

export function deleteJobAnalysis(analysisId) {
  return authenticatedRequestJson(
    `${API_PATHS.JOB_ANALYSIS}/${encodeURIComponent(analysisId)}`,
    { method: 'DELETE' }
  );
}

export function generateOptimizedResume(jobAnalysisId) {
  return authenticatedRequestJson(API_PATHS.OPTIMIZED_RESUMES, {
    method: 'POST',
    body: { jobAnalysisId },
    timeoutMs: AI_REQUEST_TIMEOUT_MS,
  });
}

export function fetchOptimizedResumes({ jobAnalysisId = null, limit = 20 } = {}) {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  if (jobAnalysisId) {
    params.set('jobAnalysisId', jobAnalysisId);
  }
  return authenticatedRequestJson(`${API_PATHS.OPTIMIZED_RESUMES}?${params.toString()}`, {
    method: 'GET',
  });
}

export function fetchOptimizedResumeById(id) {
  return authenticatedRequestJson(`${API_PATHS.OPTIMIZED_RESUMES}/${encodeURIComponent(id)}`, {
    method: 'GET',
  });
}

export function updateOptimizedResume(id, patch) {
  return authenticatedRequestJson(`${API_PATHS.OPTIMIZED_RESUMES}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: patch,
  });
}

export function downloadOptimizedResumePdf(id) {
  return authenticatedDownloadBlob(
    `${API_PATHS.OPTIMIZED_RESUMES}/${encodeURIComponent(id)}/download`,
    'Resume.pdf'
  );
}

export function deleteOptimizedResume(id) {
  return authenticatedRequestJson(`${API_PATHS.OPTIMIZED_RESUMES}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function generateCoverLetter(payload) {
  return authenticatedRequestJson(API_PATHS.COVER_LETTERS, {
    method: 'POST',
    body: payload,
    timeoutMs: AI_REQUEST_TIMEOUT_MS,
  });
}

export function regenerateCoverLetter(id, { tone } = {}) {
  return authenticatedRequestJson(
    `${API_PATHS.COVER_LETTERS}/${encodeURIComponent(id)}/regenerate`,
    {
      method: 'POST',
      body: tone ? { tone } : {},
      timeoutMs: AI_REQUEST_TIMEOUT_MS,
    }
  );
}

export function fetchCoverLetters({ jobAnalysisId = null, limit = 20 } = {}) {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  if (jobAnalysisId) {
    params.set('jobAnalysisId', jobAnalysisId);
  }
  return authenticatedRequestJson(`${API_PATHS.COVER_LETTERS}?${params.toString()}`, {
    method: 'GET',
  });
}

export function fetchCoverLetterById(id) {
  return authenticatedRequestJson(`${API_PATHS.COVER_LETTERS}/${encodeURIComponent(id)}`, {
    method: 'GET',
  });
}

export function updateCoverLetter(id, patch) {
  return authenticatedRequestJson(`${API_PATHS.COVER_LETTERS}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: patch,
  });
}

export function downloadCoverLetterPdf(id) {
  return authenticatedDownloadBlob(
    `${API_PATHS.COVER_LETTERS}/${encodeURIComponent(id)}/download`,
    'Cover_Letter.pdf'
  );
}

export function deleteCoverLetter(id) {
  return authenticatedRequestJson(`${API_PATHS.COVER_LETTERS}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function generateApplicationAnswers(payload) {
  return authenticatedRequestJson(API_PATHS.APPLICATION_ANSWERS_GENERATE, {
    method: 'POST',
    body: payload,
    timeoutMs: AI_REQUEST_TIMEOUT_MS,
  });
}

export function fetchAnswerMemories(limit = 50) {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  return authenticatedRequestJson(`${API_PATHS.ANSWER_MEMORY}?${params.toString()}`, {
    method: 'GET',
  });
}

export function createAnswerMemory(payload) {
  return authenticatedRequestJson(API_PATHS.ANSWER_MEMORY, {
    method: 'POST',
    body: payload,
  });
}

export function updateAnswerMemory(id, patch) {
  return authenticatedRequestJson(`${API_PATHS.ANSWER_MEMORY}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: patch,
  });
}

export function deleteAnswerMemory(id) {
  return authenticatedRequestJson(`${API_PATHS.ANSWER_MEMORY}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

async function executeGenerateApplicationEmail(payload) {
  let result = await authenticatedRequestJson(API_PATHS.APPLICATION_EMAIL_GENERATE, {
    method: 'POST',
    body: payload,
    timeoutMs: 48000,
  });

  // Safe single retry ONLY for proxy/gateway unavailability (HTML 502/503/504) or transient
  // connection drop. Never retries timeouts, auth errors, validation errors, or Gmail send.
  if (
    !result.ok &&
    (result.code === 'SERVER_UNAVAILABLE' || result.code === 'NETWORK_ERROR')
  ) {
    await new Promise((resolve) => setTimeout(resolve, 900));
    result = await authenticatedRequestJson(API_PATHS.APPLICATION_EMAIL_GENERATE, {
      method: 'POST',
      body: payload,
      timeoutMs: 48000,
    });
  }

  return result;
}

export function generateApplicationEmail(payload) {
  return executeGenerateApplicationEmail(payload);
}

export function fetchGmailServerStatus() {
  return authenticatedRequestJson(API_PATHS.APPLICATION_EMAIL_GMAIL_STATUS, {
    method: 'GET',
  });
}

export function connectGmailServerAccount({ code, codeVerifier, redirectUri }) {
  return authenticatedRequestJson(API_PATHS.APPLICATION_EMAIL_GMAIL_CONNECT, {
    method: 'POST',
    body: { code, codeVerifier, redirectUri },
  });
}

export function disconnectGmailServerAccount() {
  return authenticatedRequestJson(API_PATHS.APPLICATION_EMAIL_GMAIL_DISCONNECT, {
    method: 'DELETE',
  });
}

export function sendGmailEmail(payload) {
  return authenticatedRequestJson(API_PATHS.APPLICATION_EMAIL_GMAIL_SEND, {
    method: 'POST',
    body: payload,
    timeoutMs: 35000,
  });
}

export function verifyGmailSendStatuses(idempotencyKeys = []) {
  return authenticatedRequestJson(API_PATHS.APPLICATION_EMAIL_GMAIL_VERIFY, {
    method: 'POST',
    body: { idempotencyKeys },
    timeoutMs: 20000,
  });
}

export function createEmailOperation(payload) {
  return authenticatedRequestJson(API_PATHS.APPLICATION_EMAIL_OPERATIONS, {
    method: 'POST',
    body: payload,
    timeoutMs: 45000,
  });
}

export function listEmailOperations(limit = 10) {
  return authenticatedRequestJson(
    `${API_PATHS.APPLICATION_EMAIL_OPERATIONS}?limit=${encodeURIComponent(limit)}`,
    { method: 'GET' }
  );
}

export function getEmailOperation(operationId) {
  return authenticatedRequestJson(
    `${API_PATHS.APPLICATION_EMAIL_OPERATIONS}/${encodeURIComponent(operationId)}`,
    { method: 'GET', timeoutMs: 25000 }
  );
}

export function processEmailOperation(operationId, options = {}) {
  return authenticatedRequestJson(
    `${API_PATHS.APPLICATION_EMAIL_OPERATIONS}/${encodeURIComponent(operationId)}/process`,
    { method: 'POST', body: options, timeoutMs: 45000 }
  );
}

export function retryEmailOperation(operationId, options = {}) {
  return authenticatedRequestJson(
    `${API_PATHS.APPLICATION_EMAIL_OPERATIONS}/${encodeURIComponent(operationId)}/retry-failed`,
    { method: 'POST', body: options, timeoutMs: 45000 }
  );
}

export function verifyEmailOperation(operationId) {
  return authenticatedRequestJson(
    `${API_PATHS.APPLICATION_EMAIL_OPERATIONS}/${encodeURIComponent(operationId)}/verify-uncertain`,
    { method: 'POST', timeoutMs: 25000 }
  );
}

export function discoverJobs({
  query = '',
  location = '',
  country = '',
  freshness = 'any',
  minMatchScore = 0,
  workMode = '',
  experienceLevel = '',
  jobType = '',
  company = '',
  source = '',
  postedWithinDays = 0,
  tab = 'for_you',
  page = 1,
  limit = 40,
} = {}) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (location) params.set('location', location);
  if (country && country !== 'all') params.set('country', country);
  if (freshness && freshness !== 'any' && freshness !== 'all') params.set('freshness', freshness);
  if (Number(minMatchScore) > 0) params.set('minMatchScore', String(Math.round(Number(minMatchScore))));
  if (workMode && workMode !== 'all') params.set('workMode', workMode);
  if (experienceLevel && experienceLevel !== 'all') params.set('experienceLevel', experienceLevel);
  if (jobType && jobType !== 'all') params.set('jobType', jobType);
  if (company) params.set('company', company);
  if (source && source !== 'all') params.set('source', source);
  if (postedWithinDays > 0) params.set('postedWithinDays', String(postedWithinDays));
  if (tab) params.set('tab', tab);
  if (page > 1) params.set('page', String(page));
  params.set('limit', String(limit));
  const queryPath = `${API_PATHS.JOB_DISCOVER}?${params.toString()}`;
  const existing = inFlightDiscoverRequests.get(queryPath);
  if (existing) {
    return existing;
  }
  const reqPromise = requestWith429Retry(
    () =>
      authenticatedRequestJson(queryPath, {
        method: 'GET',
        timeoutMs: 30000,
      }),
    { serviceLabel: 'Job Discovery', maxRetries: 2, baseDelayMs: 1000 }
  ).finally(() => {
    inFlightDiscoverRequests.delete(queryPath);
  });
  inFlightDiscoverRequests.set(queryPath, reqPromise);
  return reqPromise;
}

export function fetchJobDetail(jobId) {
  return authenticatedRequestJson(`${API_PATHS.JOB_DETAIL}/${encodeURIComponent(jobId)}`, {
    method: 'GET',
    timeoutMs: 15000,
  });
}

export function fetchJobActions(action = '') {
  const qs = action ? `?action=${encodeURIComponent(action)}` : '';
  return authenticatedRequestJson(`${API_PATHS.JOB_ACTIONS}${qs}`, {
    method: 'GET',
    timeoutMs: 15000,
  });
}

export function saveJobAction({ jobId, action, canonicalUrl = '', metadata = null }) {
  return authenticatedRequestJson(API_PATHS.JOB_ACTIONS, {
    method: 'POST',
    body: { jobId, action, canonicalUrl, metadata },
    timeoutMs: 15000,
  });
}

export function removeJobAction(jobId, action) {
  return authenticatedRequestJson(
    `${API_PATHS.JOB_ACTIONS}/${encodeURIComponent(jobId)}/${encodeURIComponent(action)}`,
    {
      method: 'DELETE',
      timeoutMs: 15000,
    }
  );
}

export function registerCompanyCareerPage({ name, url, country = 'GLOBAL' }) {
  return authenticatedRequestJson(API_PATHS.JOB_COMPANIES_REGISTER, {
    method: 'POST',
    body: { name, url, country },
    timeoutMs: 15000,
  });
}

export function fetchDiscoveryDiagnostics() {
  return authenticatedRequestJson(API_PATHS.JOB_DISCOVERY_DIAGNOSTICS, {
    method: 'GET',
    timeoutMs: 15000,
  });
}

export function fetchJobSources() {
  return authenticatedRequestJson(API_PATHS.JOB_SOURCES, {
    method: 'GET',
    timeoutMs: 15000,
  });
}

export function checkJobsAvailability(urls = []) {
  return requestWith429Retry(
    () =>
      authenticatedRequestJson(API_PATHS.JOB_CHECK_AVAILABILITY, {
        method: 'POST',
        body: { urls },
        timeoutMs: 25000,
      }),
    { serviceLabel: 'Job Discovery', maxRetries: 1, baseDelayMs: 1000 }
  );
}

export function ingestBrowserJobs(jobs = []) {
  return requestWith429Retry(
    () =>
      authenticatedRequestJson(API_PATHS.JOB_BROWSER_INGEST, {
        method: 'POST',
        body: { jobs },
        timeoutMs: 25000,
      }),
    { serviceLabel: 'Job Discovery', maxRetries: 2, baseDelayMs: 1200 }
  );
}

export function requestAgentDecision(payload) {
  return requestWith429Retry(
    () =>
      authenticatedRequestJson(API_PATHS.AGENT_REASON, {
        method: 'POST',
        body: payload,
        timeoutMs: AI_REQUEST_TIMEOUT_MS,
      }),
    { serviceLabel: 'Auto Apply AI Reasoning (Gemini)', maxRetries: 2, baseDelayMs: 1500 }
  );
}

export function exportUserData() {
  return authenticatedDownloadBlob(API_PATHS.ACCOUNT_EXPORT, 'autofy-data-export.json');
}

export async function deleteUserAccount(confirmText) {
  const result = await authenticatedRequestJson(API_PATHS.ACCOUNT, {
    method: 'DELETE',
    body: { confirm: confirmText },
  });
  if (result.ok) {
    await clearStoredSession();
  }
  return result;
}

// --- Personal Answer Library (independent reusable knowledge graph) ---

export function fetchLibraryQuestions({ q = '', category = '', page = 1, limit = 50 } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (category && category !== 'all') params.set('category', category);
  if (page > 1) params.set('page', String(page));
  params.set('limit', String(limit));
  return authenticatedRequestJson(`${API_PATHS.PERSONAL_LIBRARY_QUESTIONS}?${params.toString()}`, {
    method: 'GET',
    timeoutMs: 12000,
  });
}

export function createLibraryQuestion(payload) {
  return authenticatedRequestJson(API_PATHS.PERSONAL_LIBRARY_QUESTIONS, {
    method: 'POST',
    body: payload,
    timeoutMs: 12000,
  });
}

export function fetchLibraryQuestionDetail(id) {
  return authenticatedRequestJson(`${API_PATHS.PERSONAL_LIBRARY_QUESTIONS}/${encodeURIComponent(id)}`, {
    method: 'GET',
    timeoutMs: 12000,
  });
}

export function updateLibraryQuestion(id, patch) {
  return authenticatedRequestJson(`${API_PATHS.PERSONAL_LIBRARY_QUESTIONS}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: patch,
    timeoutMs: 12000,
  });
}

export function deleteLibraryQuestion(id) {
  return authenticatedRequestJson(`${API_PATHS.PERSONAL_LIBRARY_QUESTIONS}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    timeoutMs: 12000,
  });
}

export function fetchLibraryAnswers({ q = '', category = '', answerType = '', page = 1, limit = 50 } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (category && category !== 'all') params.set('category', category);
  if (answerType && answerType !== 'all') params.set('answerType', answerType);
  if (page > 1) params.set('page', String(page));
  params.set('limit', String(limit));
  return authenticatedRequestJson(`${API_PATHS.PERSONAL_LIBRARY_ANSWERS}?${params.toString()}`, {
    method: 'GET',
    timeoutMs: 12000,
  });
}

export function createLibraryAnswer(payload) {
  return authenticatedRequestJson(API_PATHS.PERSONAL_LIBRARY_ANSWERS, {
    method: 'POST',
    body: payload,
    timeoutMs: 12000,
  });
}

export function fetchLibraryAnswerDetail(id) {
  return authenticatedRequestJson(`${API_PATHS.PERSONAL_LIBRARY_ANSWERS}/${encodeURIComponent(id)}`, {
    method: 'GET',
    timeoutMs: 12000,
  });
}

export function updateLibraryAnswer(id, patch) {
  return authenticatedRequestJson(`${API_PATHS.PERSONAL_LIBRARY_ANSWERS}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: patch,
    timeoutMs: 12000,
  });
}

export function deleteLibraryAnswer(id) {
  return authenticatedRequestJson(`${API_PATHS.PERSONAL_LIBRARY_ANSWERS}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    timeoutMs: 12000,
  });
}

export function linkLibraryAnswer({ questionId, answerId, priority = 5, contextOverride = '' }) {
  return authenticatedRequestJson(API_PATHS.PERSONAL_LIBRARY_LINKS, {
    method: 'POST',
    body: { questionId, answerId, priority, contextOverride },
    timeoutMs: 12000,
  });
}

export function updateLibraryLink(linkId, patch) {
  return authenticatedRequestJson(`${API_PATHS.PERSONAL_LIBRARY_LINKS}/${encodeURIComponent(linkId)}`, {
    method: 'PUT',
    body: patch,
    timeoutMs: 12000,
  });
}

export function unlinkLibraryAnswer(questionId, answerId) {
  return authenticatedRequestJson(
    `${API_PATHS.PERSONAL_LIBRARY_LINKS}/${encodeURIComponent(questionId)}/${encodeURIComponent(answerId)}`,
    { method: 'DELETE', timeoutMs: 12000 }
  );
}

export function fetchPersonalLibrarySnapshot() {
  return authenticatedRequestJson(API_PATHS.PERSONAL_LIBRARY_SNAPSHOT, {
    method: 'GET',
    timeoutMs: 12000,
  });
}

export function retrievePersonalLibraryAnswers({ questionText, role = '', industry = '', limit = 8 }) {
  return authenticatedRequestJson(API_PATHS.PERSONAL_LIBRARY_RETRIEVE, {
    method: 'POST',
    body: { questionText, role, industry, limit },
    timeoutMs: 6000,
  });
}

export function seedInitialPersonalLibrary() {
  return authenticatedRequestJson(API_PATHS.PERSONAL_LIBRARY_SEED, {
    method: 'POST',
    body: {},
    timeoutMs: 25000,
  });
}

export function fetchLibraryEntries({ q = '', page = 1, limit = 500 } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  params.set('page', String(page));
  params.set('limit', String(limit));
  return authenticatedRequestJson(`${API_PATHS.PERSONAL_LIBRARY_ENTRIES}?${params.toString()}`, {
    method: 'GET',
    timeoutMs: 15000,
  });
}

export function createLibraryEntry({ question, answer }) {
  return authenticatedRequestJson(API_PATHS.PERSONAL_LIBRARY_ENTRIES, {
    method: 'POST',
    body: { question, answer },
    timeoutMs: 12000,
  });
}

export function updateLibraryEntry(id, { question, answer }) {
  return authenticatedRequestJson(`${API_PATHS.PERSONAL_LIBRARY_ENTRIES}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: { question, answer },
    timeoutMs: 12000,
  });
}

export function deleteLibraryEntry(id) {
  return authenticatedRequestJson(`${API_PATHS.PERSONAL_LIBRARY_ENTRIES}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    timeoutMs: 12000,
  });
}

// ==========================================
// Automation Tasks (Multi-Tab Activity Sync)
// ==========================================

export function fetchBackendAutomationTasks({ workflow = '', status = '', limit = 50 } = {}) {
  const params = new URLSearchParams();
  if (workflow) params.set('workflow', workflow);
  if (status) params.set('status', status);
  params.set('limit', String(limit));
  return requestWith429Retry(
    () =>
      authenticatedRequestJson(`${API_PATHS.AGENT_TASKS}?${params.toString()}`, {
        method: 'GET',
        timeoutMs: 10000,
      }),
    { serviceLabel: 'Auto Apply Task Sync', maxRetries: 1, baseDelayMs: 1200 }
  );
}

export function upsertBackendAutomationTask(payload) {
  return requestWith429Retry(
    () =>
      authenticatedRequestJson(API_PATHS.AGENT_TASKS, {
        method: 'POST',
        body: payload,
        timeoutMs: 10000,
      }),
    { serviceLabel: 'Auto Apply Task Sync', maxRetries: 1, baseDelayMs: 1500 }
  );
}

export function patchAutomationTaskStatus(taskId, patch) {
  return requestWith429Retry(
    () =>
      authenticatedRequestJson(`${API_PATHS.AGENT_TASKS}/${encodeURIComponent(taskId)}`, {
        method: 'PATCH',
        body: patch,
        timeoutMs: 10000,
      }),
    { serviceLabel: 'Auto Apply Task Sync', maxRetries: 1, baseDelayMs: 1500 }
  );
}

export function stopAllBackendAutomationTasks() {
  return authenticatedRequestJson(API_PATHS.AGENT_TASKS_STOP_ALL, {
    method: 'POST',
    body: {},
    timeoutMs: 10000,
  });
}

export function fetchAppliedJobs({ limit = 100 } = {}) {
  return requestWith429Retry(
    () =>
      authenticatedRequestJson(`${API_PATHS.APPLIED_JOBS}?limit=${encodeURIComponent(String(limit))}`, {
        method: 'GET',
        timeoutMs: 10000,
      }),
    { serviceLabel: 'Applied Jobs History', maxRetries: 1, baseDelayMs: 1200 }
  );
}

export function recordAppliedJob(payload) {
  return requestWith429Retry(
    () =>
      authenticatedRequestJson(API_PATHS.APPLIED_JOBS, {
        method: 'POST',
        body: payload,
        timeoutMs: 10000,
      }),
    { serviceLabel: 'Applied Jobs History', maxRetries: 2, baseDelayMs: 1200 }
  );
}
