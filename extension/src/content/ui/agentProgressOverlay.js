/**
 * Tab-scoped Auto Apply monitoring overlay (Shadow DOM isolated).
 *
 * Strictly a read-only monitoring interface + Stop control rendered ONLY inside
 * the specific browser tab opened/authorized for that individual Auto Apply task.
 * - Never renders on normal browser tabs or the original listing tab.
 * - Closing this overlay (`×`) ONLY hides the UI; background automation keeps running.
 * - Closing the browser tab destroys the overlay automatically (zero orphans).
 */

const HOST_ID = 'autofy-agent-tab-progress-host';

const STAGE_LABELS = {
  searching_jobs: 'Finding job listings',
  listing_detected: 'Job listing detected',
  selecting_job: 'Selecting job',
  opening_job: 'Opening job page',
  opening_job_details: 'Opening job details',
  analysing_job: 'Analysing job',
  inspecting_requirements: 'Inspecting requirements',
  checking_login: 'Checking login',
  reasoning: 'Planning next step',
  searching_cta: 'Searching for Apply button',
  monitoring_page: 'Monitoring page',
  opening_portal: 'Opening application portal',
  form_detected: 'Application form detected',
  waiting_for_login: 'Waiting for login',
  waiting_for_otp: 'Waiting for OTP',
  waiting_for_captcha: 'Waiting for CAPTCHA',
  waiting_for_page_load: 'Waiting for page load',
  waiting_for_user_info: 'Action needed',
  finding_form: 'Finding application form',
  filling_details: 'Filling application',
  uploading_resume: 'Uploading resume',
  answering_questions: 'Answering questions',
  next_step: 'Moving to next step',
  verifying: 'Verifying fields',
  submitting: 'Submitting application',
  submission_unconfirmed: 'Submission unconfirmed',
  ready_for_review: 'Ready for review',
  awaiting_user_submission: 'Ready for review',
  submitted: 'Submitted & confirmed',
  job_unavailable: 'Job unavailable',
  application_blocked: 'Blocked',
  paused: 'Paused',
  stopped: 'Stopped',
  error: 'Needs attention',
};

const TERMINAL_STAGES = new Set(['submitted', 'stopped', 'job_unavailable', 'application_blocked', 'error']);

export function createAgentTabProgressOverlay({ doc = globalThis.document, onStopTask = () => {} } = {}) {
  let hostEl = null;
  let shadow = null;
  let currentTaskId = '';
  let dismissedTaskId = '';

  const ensureHost = () => {
    if (!doc?.body) return null;
    if (hostEl && doc.contains(hostEl)) return shadow;
    const existing = doc.getElementById(HOST_ID);
    if (existing) existing.remove();

    hostEl = doc.createElement('div');
    hostEl.id = HOST_ID;
    hostEl.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483645;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;';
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
    if (!taskId) return false;
    // Never reopen after the user dismissed this exact task's overlay.
    if (dismissedTaskId === taskId) return false;

    const root = ensureHost();
    if (!root) return false;

    currentTaskId = taskId;
    const stage = String(payload.stage || 'idle');
    const stageLabel = STAGE_LABELS[stage] || stage.replace(/_/g, ' ');
    const title = String(payload.jobTitle || 'Job Application').slice(0, 80);
    const company = String(payload.company || '').slice(0, 60);
    const jobUrl = String(payload.jobUrl || '').slice(0, 200);
    const message = String(payload.message || '').slice(0, 180);
    const filledCount = Number(payload.filledCount || 0);
    const completedSteps = Array.isArray(payload.completedSteps) ? payload.completedSteps : [];
    const remainingNote = TERMINAL_STAGES.has(stage)
      ? 'Done'
      : stage === 'paused'
        ? 'Paused — Resume to continue'
        : stage === 'submitting'
          ? 'Confirming submission'
          : stage === 'ready_for_review'
            ? 'Review & submit'
            : 'Continue & submit';
    const isTerminal = TERMINAL_STAGES.has(stage);
    const isSubmitted = stage === 'submitted';

    const badgeBg = isSubmitted
      ? '#dcfce7'
      : isTerminal
        ? '#fee2e2'
        : stage === 'paused' || stage.startsWith('waiting_')
          ? '#fef3c7'
          : '#e6f4ef';
    const badgeColor = isSubmitted
      ? '#166534'
      : isTerminal
        ? '#991b1b'
        : stage === 'paused' || stage.startsWith('waiting_')
          ? '#92400e'
          : '#15453b';

    root.innerHTML = `
      <style>
        .card {
          width: 288px;
          background: #ffffff;
          border: 1px solid #d7d0c2;
          border-radius: 10px;
          box-shadow: 0 10px 28px rgba(15, 35, 30, 0.16);
          color: #18221f;
          padding: 12px;
          box-sizing: border-box;
          font-size: 12px;
          line-height: 1.4;
        }
        .row { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
        .brand { font-size: 10px; font-weight: 700; letter-spacing: 0.04em; color: #15453b; text-transform: uppercase; }
        .close { border: 0; background: transparent; color: #64706c; font-size: 16px; line-height: 1; cursor: pointer; padding: 0 2px; }
        .title { font-weight: 700; font-size: 12.5px; margin-top: 2px; color: #121c19; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .meta { font-size: 11px; color: #5c6562; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .badge { display: inline-block; margin-top: 7px; padding: 2px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 600; background: ${badgeBg}; color: ${badgeColor}; }
        .msg { margin-top: 6px; font-size: 11px; color: #394440; }
        .stats { margin-top: 8px; display: grid; grid-template-columns: 1fr 1fr; gap: 6px; background: #f8f6f1; border-radius: 6px; padding: 6px 8px; font-size: 10.5px; color: #4a5451; }
        .stats strong { display: block; font-size: 11px; color: #18221f; }
        .steps { margin-top: 6px; font-size: 10.5px; color: #5c6562; }
        .actions { margin-top: 9px; display: flex; justify-content: flex-end; gap: 6px; }
        .stop { border: 1px solid #fecaca; background: #fef2f2; color: #991b1b; border-radius: 5px; padding: 4px 10px; font-size: 11px; font-weight: 600; cursor: pointer; }
        .stop:hover { background: #fee2e2; }
      </style>
      <div class="card" role="status" aria-live="polite" data-autofy-task-id="${escapeHtml(taskId)}">
        <div class="row">
          <div style="min-width:0">
            <div class="brand">Autofy Auto Apply</div>
            <div class="title" title="${escapeHtml(title)}">${escapeHtml(title)}</div>
            <div class="meta">${escapeHtml(company)}${jobUrl ? ` · ${escapeHtml(jobUrl.replace(/^https?:\/\//, '').slice(0, 36))}` : ''}</div>
          </div>
          <button class="close" type="button" id="autofy-ov-close" aria-label="Hide progress panel">×</button>
        </div>
        <span class="badge">${escapeHtml(stageLabel)}</span>
        ${message ? `<div class="msg">${escapeHtml(message)}</div>` : ''}
        <div class="stats">
          <div>Fields filled<strong>${filledCount}</strong></div>
          <div>Steps done<strong>${completedSteps.length}</strong></div>
        </div>
        <div class="steps">Next: ${escapeHtml(remainingNote)}</div>
        ${!isTerminal ? `<div class="actions"><button class="stop" type="button" id="autofy-ov-stop">Stop</button></div>` : ''}
      </div>
    `;

    root.getElementById('autofy-ov-close')?.addEventListener('click', () => {
      dismissedTaskId = currentTaskId;
      hide();
    });

    root.getElementById('autofy-ov-stop')?.addEventListener('click', () => {
      onStopTask(currentTaskId);
    });

    return true;
  };

  return { render, hide, getTaskId: () => currentTaskId };
}
