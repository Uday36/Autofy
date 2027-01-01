/**
 * Tab-scoped Auto Apply user-action modal (Shadow DOM isolated).
 *
 * IMPORTANT UX CHANGE:
 * - NO floating bottom-right progress card during ordinary Auto Apply execution.
 *   Normal progress belongs inside the regular Autofy interface on Auto Apply-owned tabs.
 * - Renders a centered, clear action-required modal ONLY when genuine user intervention
 *   is needed: login, OTP, CAPTCHA, or missing essential personal information.
 * - Closing (`×`) hides the modal without stopping background automation.
 * - Never renders on normal browser tabs or unrelated listing tabs.
 */

const HOST_ID = 'autofy-agent-tab-progress-host';

const USER_ACTION_STAGES = new Set([
  'waiting_for_login',
  'waiting_for_otp',
  'waiting_for_captcha',
  'waiting_for_user_info',
  'needs_user_action',
]);

const STAGE_TITLES = {
  waiting_for_login: 'Sign In Required',
  waiting_for_otp: 'Verification Code Required',
  waiting_for_captcha: 'Security Check Required',
  waiting_for_user_info: 'Action Needed',
  needs_user_action: 'Action Needed',
};

const STAGE_DEFAULT_MESSAGES = {
  waiting_for_login: 'Sign in on this page to continue your application. Autofy will resume automatically once signed in.',
  waiting_for_otp: 'Enter the OTP or verification code shown on this page. Autofy will resume automatically.',
  waiting_for_captcha: 'Complete the security verification on this page. Autofy will resume automatically.',
  waiting_for_user_info: 'Complete the required detail on this page to continue your application.',
  needs_user_action: 'Complete the required action on this page to continue.',
};

export function isUserActionRequiredStage(stage = '') {
  return USER_ACTION_STAGES.has(String(stage || '').trim());
}

export function createAgentTabProgressOverlay({ doc = globalThis.document, onStopTask = () => {} } = {}) {
  let hostEl = null;
  let shadow = null;
  let currentTaskId = '';
  let dismissedStageKey = '';

  const ensureHost = () => {
    if (!doc?.body) return null;
    if (hostEl && doc.contains(hostEl)) return shadow;
    const existing = doc.getElementById(HOST_ID);
    if (existing) existing.remove();

    hostEl = doc.createElement('div');
    hostEl.id = HOST_ID;
    hostEl.style.cssText =
      'position:fixed;inset:0;z-index:2147483646;display:flex;align-items:center;justify-content:center;background:rgba(15,23,20,0.45);padding:16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;';
    shadow = hostEl.attachShadow({ mode: 'open' });
    doc.body.appendChild(hostEl);
    return shadow;
  };

  const escapeHtml = (raw = '') =>
    String(raw || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const hide = () => {
    if (hostEl && hostEl.parentNode) {
      hostEl.parentNode.removeChild(hostEl);
    }
    hostEl = null;
    shadow = null;
  };

  const render = (payload = {}) => {
    const taskId = String(payload.taskId || '').trim();
    const stage = String(payload.stage || 'idle').trim();

    // Never render a floating progress card during normal autonomous execution.
    if (!taskId || !isUserActionRequiredStage(stage)) {
      hide();
      return false;
    }

    const stageKey = `${taskId}:${stage}`;
    if (dismissedStageKey === stageKey) return false;

    const root = ensureHost();
    if (!root) return false;

    currentTaskId = taskId;
    const heading = STAGE_TITLES[stage] || 'Action Needed';
    const title = String(payload.jobTitle || 'Job Application').slice(0, 100);
    const company = String(payload.company || '').slice(0, 70);
    const message = String(payload.message || STAGE_DEFAULT_MESSAGES[stage] || '').slice(0, 260);

    root.innerHTML = `
      <style>
        .modal {
          width: min(420px, 92vw);
          background: #ffffff;
          border: 1px solid #d7d0c2;
          border-radius: 12px;
          box-shadow: 0 20px 48px rgba(15, 35, 30, 0.28);
          color: #18221f;
          padding: 20px 22px;
          box-sizing: border-box;
          font-size: 13px;
          line-height: 1.45;
        }
        .header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
        .brand { font-size: 10.5px; font-weight: 700; letter-spacing: 0.05em; color: #15453b; text-transform: uppercase; }
        .heading { margin: 4px 0 0; font-size: 16px; font-weight: 700; color: #121c19; }
        .close { border: 0; background: transparent; color: #64706c; font-size: 20px; line-height: 1; cursor: pointer; padding: 0 4px; }
        .job { margin-top: 10px; padding: 8px 10px; border-radius: 6px; background: #f8f6f1; font-size: 12px; color: #394440; }
        .job strong { color: #121c19; }
        .msg { margin-top: 12px; font-size: 13px; color: #2a3330; }
        .actions { margin-top: 18px; display: flex; justify-content: flex-end; gap: 8px; }
        .btn-dismiss { border: 1px solid #d7d0c2; background: #ffffff; color: #15453b; border-radius: 6px; padding: 7px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer; }
        .btn-dismiss:hover { background: #f8f6f1; }
        .btn-stop { border: 1px solid #fecaca; background: #fef2f2; color: #991b1b; border-radius: 6px; padding: 7px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer; }
        .btn-stop:hover { background: #fee2e2; }
      </style>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="autofy-ua-title" data-autofy-task-id="${escapeHtml(taskId)}" data-autofy-stage="${escapeHtml(stage)}">
        <div class="header">
          <div>
            <div class="brand">Autofy Auto Apply</div>
            <h2 class="heading" id="autofy-ua-title">${escapeHtml(heading)}</h2>
          </div>
          <button class="close" type="button" id="autofy-ov-close" aria-label="Dismiss prompt">×</button>
        </div>
        <div class="job"><strong>${escapeHtml(title)}</strong>${company ? ` · ${escapeHtml(company)}` : ''}</div>
        <p class="msg">${escapeHtml(message)}</p>
        <div class="actions">
          <button class="btn-dismiss" type="button" id="autofy-ov-continue">I'll complete it</button>
          <button class="btn-stop" type="button" id="autofy-ov-stop">Stop</button>
        </div>
      </div>
    `;

    const dismiss = () => {
      dismissedStageKey = stageKey;
      hide();
    };
    root.getElementById('autofy-ov-close')?.addEventListener('click', dismiss);
    root.getElementById('autofy-ov-continue')?.addEventListener('click', dismiss);
    root.getElementById('autofy-ov-stop')?.addEventListener('click', () => {
      onStopTask(currentTaskId);
    });

    return true;
  };

  return { render, hide };
}
