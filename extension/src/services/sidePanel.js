import { EXTENSION_MESSAGES } from '../../../shared/constants.js';

export const SIDE_PANEL_PATH = 'index.html?view=sidepanel';

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

export function isSidePanelSupported(chromeApi = getChromeApi()) {
  return Boolean(
    chromeApi?.sidePanel &&
      typeof chromeApi.sidePanel.open === 'function' &&
      typeof chromeApi.sidePanel.setPanelBehavior === 'function'
  );
}

/**
 * Returns true when Autofy is currently rendered inside Chrome's persistent side panel.
 * Uses the explicit `?view=sidepanel` query param set in manifest.json `side_panel.default_path`.
 */
export function isRunningInSidePanel(loc = globalThis.location) {
  try {
    const search = loc?.search || '';
    const params = new URLSearchParams(search);
    return params.get('view') === 'sidepanel';
  } catch {
    return false;
  }
}

/**
 * Configures Chrome so clicking the Autofy toolbar icon opens the persistent
 * right-side panel directly (falling back to popup on older Chromium versions).
 */
export async function configureSidePanelBehavior(chromeApi = getChromeApi()) {
  if (!chromeApi?.sidePanel || typeof chromeApi.sidePanel.setPanelBehavior !== 'function') {
    return { ok: false, supported: false };
  }

  try {
    await chromeApi.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
    return { ok: true, supported: true };
  } catch {
    return { ok: false, supported: true };
  }
}

/**
 * Explicitly opens the persistent side panel for the active window.
 */
export async function openSidePanel({ windowId = null, chromeApi = getChromeApi() } = {}) {
  if (!chromeApi?.sidePanel || typeof chromeApi.sidePanel.open !== 'function') {
    // Fallback to background worker message when called from popup context.
    if (chromeApi?.runtime && typeof chromeApi.runtime.sendMessage === 'function') {
      try {
        const res = await chromeApi.runtime.sendMessage({
          type: EXTENSION_MESSAGES.SIDE_PANEL_OPEN,
          windowId,
        });
        return res || { ok: false, supported: false };
      } catch {
        return { ok: false, supported: false };
      }
    }
    return { ok: false, supported: false };
  }

  try {
    let targetWindowId = windowId;
    if (!Number.isInteger(targetWindowId) && chromeApi?.windows?.getLastFocused) {
      const win = await chromeApi.windows.getLastFocused();
      targetWindowId = win?.id ?? null;
    }
    if (!Number.isInteger(targetWindowId)) {
      return { ok: false, error: 'Unable to determine the current browser window.' };
    }
    await chromeApi.sidePanel.open({ windowId: targetWindowId });
    return { ok: true, supported: true };
  } catch {
    return { ok: false, error: 'Unable to open the Autofy side panel.' };
  }
}

/**
 * Closes the current side panel or popup window safely under user control.
 */
export function closeAssistantWindow(win = globalThis.window) {
  try {
    if (win && typeof win.close === 'function') {
      win.close();
      return true;
    }
  } catch {
    // Ignore restricted close calls.
  }
  return false;
}
