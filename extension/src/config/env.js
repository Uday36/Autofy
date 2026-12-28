const IS_RELEASE_BUILD = import.meta.env?.VITE_RELEASE_BUILD === '1';
const DEFAULT_DEV_API_BASE_URL = IS_RELEASE_BUILD ? '' : 'http://localhost:5000';

function normalizeApiBaseUrl(rawUrl) {
  const candidate = (rawUrl || DEFAULT_DEV_API_BASE_URL).trim();
  if (!candidate) {
    return '';
  }

  try {
    const parsed = new URL(candidate);
    if (IS_RELEASE_BUILD && parsed.protocol !== 'https:') {
      return '';
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return DEFAULT_DEV_API_BASE_URL;
    }
    return candidate.replace(/\/+$/, '');
  } catch {
    return DEFAULT_DEV_API_BASE_URL;
  }
}

export const extensionConfig = Object.freeze({
  apiBaseUrl: normalizeApiBaseUrl(import.meta.env?.VITE_API_BASE_URL),
  googleClientId: (import.meta.env?.VITE_GOOGLE_CLIENT_ID || '').trim(),
});
