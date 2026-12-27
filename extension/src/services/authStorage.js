export const AUTH_STORAGE_KEY = 'fillo_auth_session';

// In-memory fallback used only during standalone Vite browser preview (`npm run dev`).
// Never uses localStorage for authentication tokens.
let memorySession = null;

function hasChromeStorage() {
  return (
    typeof chrome !== 'undefined' &&
    Boolean(chrome.storage && chrome.storage.local)
  );
}

/**
 * Restricts chrome.storage.local to trusted extension contexts (popup, service worker)
 * so content scripts and web pages cannot read stored authentication tokens.
 * Note: chrome.storage.local does not provide hardware-level encryption.
 */
export async function configureTrustedStorageAccess() {
  if (!hasChromeStorage() || typeof chrome.storage.local.setAccessLevel !== 'function') {
    return;
  }

  try {
    await chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
  } catch {
    // Ignore on older browser builds that do not support setAccessLevel.
  }
}

export async function getStoredSession() {
  if (!hasChromeStorage()) {
    return memorySession;
  }

  const result = await chrome.storage.local.get(AUTH_STORAGE_KEY);
  return result?.[AUTH_STORAGE_KEY] || null;
}

export async function saveStoredSession(sessionPayload) {
  const accessTokenExpiresAt =
    typeof sessionPayload.accessTokenExpiresIn === 'number'
      ? Date.now() + sessionPayload.accessTokenExpiresIn * 1000
      : null;

  const record = {
    accessToken: sessionPayload.accessToken,
    refreshToken: sessionPayload.refreshToken,
    accessTokenExpiresAt,
    refreshTokenExpiresAt: sessionPayload.refreshTokenExpiresAt || null,
    user: sessionPayload.user || null,
  };

  if (!hasChromeStorage()) {
    memorySession = record;
    return record;
  }

  await chrome.storage.local.set({ [AUTH_STORAGE_KEY]: record });
  return record;
}

export async function updateStoredUser(user) {
  const current = await getStoredSession();
  if (!current) {
    return null;
  }

  const updated = { ...current, user };
  if (!hasChromeStorage()) {
    memorySession = updated;
    return updated;
  }

  await chrome.storage.local.set({ [AUTH_STORAGE_KEY]: updated });
  return updated;
}

export async function clearStoredSession() {
  memorySession = null;

  if (!hasChromeStorage()) {
    return;
  }

  await chrome.storage.local.remove(AUTH_STORAGE_KEY);
}
