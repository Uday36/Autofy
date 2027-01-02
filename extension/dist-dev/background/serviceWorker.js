const ss = "Autofy", Hn = "google", he = {
  AUTH_GOOGLE: "/api/auth/google",
  AUTH_REFRESH: "/api/auth/refresh",
  AUTH_LOGOUT: "/api/auth/logout",
  RESUME_CURRENT: "/api/resumes/current",
  RESUME_DOWNLOAD: "/api/resumes/current/download",
  PROFILE: "/api/profile",
  OPTIMIZED_RESUMES: "/api/optimized-resumes",
  APPLICATION_ANSWERS_GENERATE: "/api/application-answers/generate",
  ANSWER_MEMORY: "/api/answer-memory",
  PERSONAL_LIBRARY_SNAPSHOT: "/api/personal-library/snapshot",
  APPLICATION_EMAIL_GMAIL_SEND: "/api/application-emails/gmail-send",
  APPLICATION_EMAIL_GMAIL_CONNECT: "/api/application-emails/gmail-connect",
  APPLICATION_EMAIL_GMAIL_STATUS: "/api/application-emails/gmail-status",
  APPLICATION_EMAIL_GMAIL_DISCONNECT: "/api/application-emails/gmail-disconnect",
  APPLICATION_EMAIL_GMAIL_VERIFY: "/api/application-emails/gmail-verify",
  JOB_BROWSER_INGEST: "/api/jobs/browser-ingest",
  AGENT_REASON: "/api/agent/reason",
  AGENT_TASKS: "/api/agent/tasks",
  AGENT_TASKS_STOP_ALL: "/api/agent/tasks/stop-all",
  APPLIED_JOBS: "/api/agent/applied-jobs"
}, ko = [
  "technical",
  "programming",
  "frameworks",
  "tools",
  "databases"
], U = {
  PING: "FILLO_PING",
  GOOGLE_SIGN_IN: "FILLO_GOOGLE_SIGN_IN",
  GMAIL_CONNECT: "AUTOFY_GMAIL_CONNECT",
  GMAIL_SEND_EMAIL: "AUTOFY_GMAIL_SEND_EMAIL",
  GMAIL_STATUS: "AUTOFY_GMAIL_STATUS",
  GMAIL_DISCONNECT: "AUTOFY_GMAIL_DISCONNECT",
  GMAIL_SEND_BATCH: "AUTOFY_GMAIL_SEND_BATCH",
  AUTO_EMAIL_STATUS: "AUTOFY_AUTO_EMAIL_STATUS",
  AUTO_EMAIL_UPDATED: "AUTOFY_AUTO_EMAIL_UPDATED",
  AUTO_EMAIL_VERIFY_UNCERTAIN: "AUTOFY_AUTO_EMAIL_VERIFY_UNCERTAIN",
  GET_AUTH_STATE: "FILLO_GET_AUTH_STATE",
  AUTH_STATE_CHANGED: "FILLO_AUTH_STATE_CHANGED",
  SIGN_OUT: "FILLO_SIGN_OUT",
  DETECTION_PING: "AUTOFY_DETECTION_PING",
  DETECTION_SCAN: "AUTOFY_DETECTION_SCAN",
  DETECTION_RESCAN: "AUTOFY_DETECTION_RESCAN",
  DETECTION_GET_RESULTS: "AUTOFY_DETECTION_GET_RESULTS",
  DETECTION_STOP: "AUTOFY_DETECTION_STOP",
  DETECTION_UPDATED: "AUTOFY_DETECTION_UPDATED",
  DETECTION_INJECT: "AUTOFY_DETECTION_INJECT",
  AUTOFILL_PREPARE: "AUTOFY_AUTOFILL_PREPARE",
  AUTOFILL_PREPARE_SCAN: "AUTOFY_AUTOFILL_PREPARE_SCAN",
  AUTOFILL_EXECUTE: "AUTOFY_AUTOFILL_EXECUTE",
  AUTOFILL_UPLOAD_FILE: "AUTOFY_AUTOFILL_UPLOAD_FILE",
  AUTOFILL_FILL_REPEATABLE: "AUTOFY_AUTOFILL_FILL_REPEATABLE",
  AUTOFILL_PROGRESS: "AUTOFY_AUTOFILL_PROGRESS",
  AUTOFILL_STOP: "AUTOFY_AUTOFILL_STOP",
  AUTOFILL_FOCUS_FIELD: "AUTOFY_AUTOFILL_FOCUS_FIELD",
  AUTOFILL_HIDE_OVERLAY: "AUTOFY_AUTOFILL_HIDE_OVERLAY",
  MULTIPAGE_FOCUS_CONTROL: "AUTOFY_MULTIPAGE_FOCUS_CONTROL",
  MULTIPAGE_WAIT_TRANSITION: "AUTOFY_MULTIPAGE_WAIT_TRANSITION",
  JOB_EXTRACT_DETAILS: "AUTOFY_JOB_EXTRACT_DETAILS",
  JOB_FOCUS_APPLY_CONTROL: "AUTOFY_JOB_FOCUS_APPLY_CONTROL",
  AGENT_INSPECT_PAGE: "AUTOFY_AGENT_INSPECT_PAGE",
  AGENT_CLICK_APPLY: "AUTOFY_AGENT_CLICK_APPLY",
  AGENT_CLICK_NEXT: "AUTOFY_AGENT_CLICK_NEXT",
  AGENT_CLICK_SUBMIT: "AUTOFY_AGENT_CLICK_SUBMIT",
  AGENT_DETECT_SUBMISSION: "AUTOFY_AGENT_DETECT_SUBMISSION",
  AGENT_SCROLL_DISCOVER: "AUTOFY_AGENT_SCROLL_DISCOVER",
  AGENT_DISCOVER_LISTING: "AUTOFY_AGENT_DISCOVER_LISTING",
  AGENT_OPEN_JOB_CARD: "AUTOFY_AGENT_OPEN_JOB_CARD",
  AGENT_DISCOVER_CTA: "AUTOFY_AGENT_DISCOVER_CTA",
  AGENT_CLICK_CTA: "AUTOFY_AGENT_CLICK_CTA",
  AGENT_START_CTA_WATCH: "AUTOFY_AGENT_START_CTA_WATCH",
  AGENT_STOP_CTA_WATCH: "AUTOFY_AGENT_STOP_CTA_WATCH",
  AGENT_DOM_SIGNAL: "AUTOFY_AGENT_DOM_SIGNAL",
  AGENT_TAB_PROGRESS_UPDATE: "AUTOFY_AGENT_TAB_PROGRESS_UPDATE",
  PORTAL_SEARCH_JOBS: "AUTOFY_PORTAL_SEARCH_JOBS",
  PORTAL_CHECK_STATUS: "AUTOFY_PORTAL_CHECK_STATUS",
  DISCOVERY_EXTRACT_PORTAL: "AUTOFY_DISCOVERY_EXTRACT_PORTAL",
  TASK_LIST: "AUTOFY_TASK_LIST",
  TASK_GET: "AUTOFY_TASK_GET",
  TASK_START_ASSISTED: "AUTOFY_TASK_START_ASSISTED",
  TASK_START_AUTONOMOUS: "AUTOFY_TASK_START_AUTONOMOUS",
  TASK_PAUSE: "AUTOFY_TASK_PAUSE",
  TASK_RESUME: "AUTOFY_TASK_RESUME",
  TASK_STOP: "AUTOFY_TASK_STOP",
  TASK_STOP_ALL: "AUTOFY_TASK_STOP_ALL",
  TASK_DELETE: "AUTOFY_TASK_DELETE",
  TASK_CHECK_SUBMISSION: "AUTOFY_TASK_CHECK_SUBMISSION",
  TASK_REGISTER: "AUTOFY_TASK_REGISTER",
  TASK_UPDATE: "AUTOFY_TASK_UPDATE",
  TASK_UPDATED: "AUTOFY_TASK_UPDATED",
  SIDE_PANEL_OPEN: "AUTOFY_SIDE_PANEL_OPEN",
  TAB_CONTEXT_CHANGED: "AUTOFY_TAB_CONTEXT_CHANGED",
  CONTENT_NAV_CHANGED: "AUTOFY_CONTENT_NAV_CHANGED",
  FILL_SESSION_START: "AUTOFY_FILL_SESSION_START",
  FILL_SESSION_GET: "AUTOFY_FILL_SESSION_GET",
  FILL_SESSION_LIST: "AUTOFY_FILL_SESSION_LIST",
  FILL_SESSION_STOP: "AUTOFY_FILL_SESSION_STOP",
  FILL_SESSION_RESUME: "AUTOFY_FILL_SESSION_RESUME",
  FILL_SESSION_UPDATE: "AUTOFY_FILL_SESSION_UPDATE",
  FILL_SESSION_CLEAR: "AUTOFY_FILL_SESSION_CLEAR",
  FILL_SESSION_UPDATED: "AUTOFY_FILL_SESSION_UPDATED"
}, se = Object.freeze({
  DETECTING: "detecting",
  READY_TO_FILL: "ready_to_fill",
  FILLING: "filling",
  WAITING_TRANSITION: "waiting_transition",
  DETECTING_NEXT: "detecting_next",
  CONTINUING: "continuing",
  WAITING_USER_INPUT: "waiting_user_input",
  PAUSED: "paused",
  COMPLETED: "completed",
  FAILED: "failed"
}), Se = Object.freeze({
  FILL_APPLICATION: "fill_application",
  AUTO_EMAIL: "auto_email",
  AUTO_APPLY: "auto_apply"
}), M = Object.freeze({
  RUNNING: "running",
  WAITING: "waiting",
  PAUSED: "paused",
  SUBMITTED: "submitted",
  FAILED: "failed",
  COMPLETED: "completed",
  STOPPED: "stopped"
}), pe = Object.freeze({
  ASSISTED: "assisted",
  AUTONOMOUS: "autonomous"
}), E = {
  IDLE: "idle",
  SEARCHING_JOBS: "searching_jobs",
  LISTING_DETECTED: "listing_detected",
  SELECTING_JOB: "selecting_job",
  OPENING_JOB: "opening_job",
  OPENING_JOB_DETAILS: "opening_job_details",
  ANALYSING_JOB: "analysing_job",
  INSPECTING_REQUIREMENTS: "inspecting_requirements",
  CHECKING_LOGIN: "checking_login",
  REASONING: "reasoning",
  SEARCHING_CTA: "searching_cta",
  MONITORING_PAGE: "monitoring_page",
  OPENING_PORTAL: "opening_portal",
  FORM_DETECTED: "form_detected",
  WAITING_FOR_LOGIN: "waiting_for_login",
  WAITING_FOR_OTP: "waiting_for_otp",
  WAITING_FOR_CAPTCHA: "waiting_for_captcha",
  WAITING_FOR_PAGE_LOAD: "waiting_for_page_load",
  WAITING_FOR_USER_INFO: "waiting_for_user_info",
  FINDING_FORM: "finding_form",
  FILLING_DETAILS: "filling_details",
  UPLOADING_RESUME: "uploading_resume",
  ANSWERING_QUESTIONS: "answering_questions",
  NEXT_STEP: "next_step",
  VERIFYING: "verifying",
  READY_FOR_REVIEW: "ready_for_review",
  AWAITING_USER_SUBMISSION: "awaiting_user_submission",
  SUBMITTING: "submitting",
  SUBMISSION_PENDING_CONFIRMATION: "submission_pending_confirmation",
  SUBMISSION_UNCONFIRMED: "submission_unconfirmed",
  CONFIRMED: "confirmed",
  SUBMITTED: "submitted",
  BLOCKED: "blocked",
  NEEDS_USER_ACTION: "needs_user_action",
  FAILED: "failed",
  JOB_UNAVAILABLE: "job_unavailable",
  APPLICATION_BLOCKED: "application_blocked",
  PAUSED: "paused",
  STOPPED: "stopped",
  UNSUPPORTED: "unsupported",
  ERROR: "error"
}, ls = 3, Lo = ls * 24 * 60 * 60 * 1e3, Ye = {
  ASK_FIRST: "ask_first",
  AUTO_HIGH_CONFIDENCE: "auto_high_confidence",
  AUTO_WITH_AI_ANSWERS: "auto_with_ai_answers"
}, In = {
  READY: "ready",
  SENSITIVE: "sensitive"
}, me = Object.freeze({
  PERSONAL: "personal",
  EDUCATION: "education",
  EXPERIENCE: "experience",
  SKILLS: "skills",
  LINKS: "links",
  SALARY: "salary",
  AVAILABILITY: "availability",
  WORK_AUTHORIZATION: "work_authorization",
  SPONSORSHIP: "sponsorship",
  RELOCATION: "relocation",
  COMMON: "common",
  EMPLOYER_SPECIFIC: "employer_specific"
}), It = {
  RESUME_UPLOAD: "resume_upload",
  COVER_LETTER: "cover_letter",
  EMPLOYMENT_QUESTIONS: "employment_questions",
  OPEN_ENDED_QUESTION: "open_ended_question"
}, cs = !1, Oa = "http://localhost:5000";
function us(e) {
  const t = e.trim();
  if (!t)
    return "";
  try {
    const r = new URL(t);
    return cs && r.protocol, r.protocol !== "http:" && r.protocol !== "https:" ? Oa : t.replace(/\/+$/, "");
  } catch {
    return Oa;
  }
}
const qt = Object.freeze({
  apiBaseUrl: us("http://localhost:5000"),
  googleClientId: "854352469212-bvo01mdu5bhg8j902qcd32ourl8k8rld.apps.googleusercontent.com".trim()
}), tt = "fillo_auth_session";
let Wn = null;
function tn() {
  return typeof chrome < "u" && !!(chrome.storage && chrome.storage.local);
}
async function ds() {
  if (!(!tn() || typeof chrome.storage.local.setAccessLevel != "function"))
    try {
      await chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
    } catch {
    }
}
async function le() {
  if (!tn())
    return Wn;
  const e = await chrome.storage.local.get(tt);
  return (e == null ? void 0 : e[tt]) || null;
}
async function Co(e) {
  const t = typeof e.accessTokenExpiresIn == "number" ? Date.now() + e.accessTokenExpiresIn * 1e3 : null, r = {
    accessToken: e.accessToken,
    refreshToken: e.refreshToken,
    accessTokenExpiresAt: t,
    refreshTokenExpiresAt: e.refreshTokenExpiresAt || null,
    user: e.user || null
  };
  return tn() ? (await chrome.storage.local.set({ [tt]: r }), r) : (Wn = r, r);
}
async function Po() {
  Wn = null, tn() && await chrome.storage.local.remove(tt);
}
const fs = 45e3, ps = 45e3, vo = 45e3, bs = 30 * 1e3, An = 1500;
let Cr = null;
function ys(e) {
  var i, c;
  const t = (c = (i = e == null ? void 0 : e.headers) == null ? void 0 : i.get) == null ? void 0 : c.call(i, "retry-after");
  if (!t) return;
  const r = String(t).trim(), n = Number(r);
  if (Number.isFinite(n) && n > 0)
    return Math.ceil(n);
  const a = Date.parse(r);
  if (Number.isFinite(a)) {
    const f = Math.ceil((a - Date.now()) / 1e3);
    return f > 0 ? f : void 0;
  }
}
function Gr(e) {
  return new Promise((t) => setTimeout(t, e));
}
async function _r(e, {
  serviceLabel: t = "Autofy API",
  maxRetries: r = 2,
  baseDelayMs: n = 1e3,
  maxWaitMs: a = 15e3,
  sleepFn: i = Gr
} = {}) {
  let c = null;
  for (let f = 0; f <= r; f += 1) {
    const s = await e();
    if (c = s, s != null && s.ok || (s == null ? void 0 : s.status) !== 429)
      return s;
    const p = Number(s.retryAfterSeconds || 0);
    if (f === r || p > 0 && p * 1e3 > a) {
      const l = p > 0 ? ` Retry in ~${p}s.` : " Please try again shortly.", u = s.error || `${t} rate limit reached.`;
      return {
        ...s,
        service: s.service || t,
        error: u.toLowerCase().includes(t.toLowerCase()) ? `${u}${l}` : `${t}: ${u}${l}`
      };
    }
    const o = p > 0 ? Math.min(a, p * 1e3) : Math.min(a, n * Math.pow(2, f));
    await i(o);
  }
  return c;
}
function ms(e = "") {
  try {
    const t = new URL(String(e || "")).hostname.toLowerCase();
    return t === "localhost" || t === "127.0.0.1" || t === "::1" || t === "[::1]";
  } catch {
    return /localhost|127\.0\.0\.1/i.test(String(e || ""));
  }
}
function gs(e = "") {
  return ms(e) ? "Request to local Autofy backend timed out. Check local backend logs and retry." : "Waking up Autofy backend timed out. Free hosting may be waking up—please retry in a few seconds.";
}
async function ft(e, { method: t = "GET", body: r, accessToken: n, timeoutMs: a = fs, _retriedWakeup: i = !1 } = {}) {
  const c = String(t || "GET").toUpperCase(), f = !i && (c === "GET" || c === "HEAD"), s = new AbortController(), p = setTimeout(() => s.abort(), a), o = `${qt.apiBaseUrl}${e}`, l = {
    Accept: "application/json"
  };
  r !== void 0 && (l["Content-Type"] = "application/json"), n && (l.Authorization = `Bearer ${n}`);
  try {
    const u = await fetch(o, {
      method: c,
      headers: l,
      body: r !== void 0 ? JSON.stringify(r) : void 0,
      signal: s.signal
    }), d = u.headers.get("content-type") || "", y = u.status === 502 || u.status === 503 || u.status === 504;
    if (!d.includes("application/json"))
      return y && f ? (clearTimeout(p), await Gr(An), ft(e, {
        method: c,
        body: r,
        accessToken: n,
        timeoutMs: a,
        _retriedWakeup: !0
      })) : y ? {
        ok: !1,
        status: u.status,
        code: "SERVER_UNAVAILABLE",
        retryable: !0,
        error: `Waking up Autofy backend (HTTP ${u.status}). Free hosting may be waking up—please retry in a few seconds.`
      } : {
        ok: !1,
        status: u.status,
        code: "UNEXPECTED_RESPONSE_FORMAT",
        error: `Unexpected response format (HTTP ${u.status}).`
      };
    let g;
    try {
      g = await u.json();
    } catch {
      return y ? {
        ok: !1,
        status: u.status,
        code: "SERVER_UNAVAILABLE",
        retryable: !0,
        error: `Waking up Autofy backend (HTTP ${u.status}). Please retry in a few seconds.`
      } : {
        ok: !1,
        status: u.status,
        code: "MALFORMED_JSON_RESPONSE",
        error: `Server returned malformed JSON (HTTP ${u.status}). Please retry.`
      };
    }
    if (!u.ok) {
      if (y && f)
        return clearTimeout(p), await Gr(An), ft(e, {
          method: c,
          body: r,
          accessToken: n,
          timeoutMs: a,
          _retriedWakeup: !0
        });
      const h = u.status === 429 ? ys(u) : void 0;
      return {
        ok: !1,
        status: u.status,
        error: (g == null ? void 0 : g.error) || `Request failed with HTTP ${u.status}.`,
        code: g == null ? void 0 : g.code,
        service: g == null ? void 0 : g.service,
        retryable: u.status === 429 || y,
        retryAfterSeconds: (g == null ? void 0 : g.retryAfterSeconds) ?? h
      };
    }
    return {
      ok: !0,
      status: u.status,
      data: g
    };
  } catch (u) {
    const d = (u == null ? void 0 : u.name) === "AbortError";
    return !d && f ? (clearTimeout(p), await Gr(An), ft(e, {
      method: c,
      body: r,
      accessToken: n,
      timeoutMs: a,
      _retriedWakeup: !0
    })) : {
      ok: !1,
      status: 0,
      code: d ? "TIMEOUT" : "NETWORK_ERROR",
      retryable: !d,
      error: d ? gs(qt.apiBaseUrl) : "Unable to reach the Autofy backend. Check your internet connection and try again."
    };
  } finally {
    clearTimeout(p);
  }
}
async function hs({ code: e, codeVerifier: t, redirectUri: r }) {
  const n = await ft(he.AUTH_GOOGLE, {
    method: "POST",
    body: { code: e, codeVerifier: t, redirectUri: r }
  });
  return n.ok && await Co(n.data), n;
}
function _s(e) {
  return ft(he.AUTH_REFRESH, {
    method: "POST",
    body: { refreshToken: e }
  });
}
async function Ss() {
  const e = await le();
  let t = !0;
  return (e != null && e.accessToken || e != null && e.refreshToken) && (t = (await ft(he.AUTH_LOGOUT, {
    method: "POST",
    accessToken: e == null ? void 0 : e.accessToken,
    body: e != null && e.refreshToken ? { refreshToken: e.refreshToken } : {}
  })).ok), await Po(), { ok: !0, serverRevoked: t };
}
async function As(e) {
  return Cr || (Cr = (async () => {
    const t = await _s(e);
    return t.ok ? (await Co(t.data), { ok: !0, accessToken: t.data.accessToken }) : t.status === 401 || t.status === 403 ? (await Po(), {
      ok: !1,
      status: t.status,
      error: "Your session expired. Please sign in again."
    }) : {
      ok: !1,
      status: t.status,
      error: t.error || "Unable to refresh session."
    };
  })().finally(() => {
    Cr = null;
  })), Cr;
}
async function Kr({ forceRefresh: e = !1 } = {}) {
  const t = await le();
  if (!(t != null && t.refreshToken))
    return { ok: !1, error: "Please sign in to continue." };
  const r = Date.now();
  return !e && !!t.accessToken && (!t.accessTokenExpiresAt || t.accessTokenExpiresAt - r > bs) ? { ok: !0, accessToken: t.accessToken } : As(t.refreshToken);
}
async function Ce(e, t = {}) {
  const r = await Kr();
  if (!r.ok)
    return { ok: !1, status: r.status || 401, error: r.error };
  let n = await ft(e, {
    ...t,
    accessToken: r.accessToken
  });
  if (!n.ok && n.status === 401) {
    const a = await Kr({ forceRefresh: !0 });
    if (!a.ok)
      return { ok: !1, status: 401, error: a.error };
    n = await ft(e, {
      ...t,
      accessToken: a.accessToken
    });
  }
  return n;
}
function br() {
  return Ce(he.RESUME_CURRENT, { method: "GET" });
}
async function Ro(e, t = "resume.pdf") {
  const r = async (i) => {
    const c = new AbortController(), f = setTimeout(() => c.abort(), ps), s = `${qt.apiBaseUrl}${e}`;
    try {
      const p = await fetch(s, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${i}`
        },
        signal: c.signal
      });
      if (!p.ok) {
        let g = `Download failed (HTTP ${p.status}).`;
        if ((p.headers.get("content-type") || "").includes("application/json")) {
          const N = await p.json();
          g = (N == null ? void 0 : N.error) || g;
        }
        return { ok: !1, status: p.status, error: g };
      }
      const o = await p.blob(), l = p.headers.get("content-disposition") || "", u = /filename\*=UTF-8''([^;]+)/i.exec(l), d = /filename="([^"]+)"/i.exec(l);
      let y = t;
      if (u != null && u[1])
        try {
          y = decodeURIComponent(u[1]);
        } catch {
          y = u[1];
        }
      else d != null && d[1] && (y = d[1]);
      return { ok: !0, status: p.status, blob: o, fileName: y };
    } catch (p) {
      return {
        ok: !1,
        status: 0,
        error: (p == null ? void 0 : p.name) === "AbortError" ? "Download timed out. Free hosting may be waking up—please try again." : "Unable to download file. Check your internet connection and try again."
      };
    } finally {
      clearTimeout(f);
    }
  }, n = await Kr();
  if (!n.ok)
    return { ok: !1, status: n.status || 401, error: n.error };
  let a = await r(n.accessToken);
  if (!a.ok && a.status === 401) {
    const i = await Kr({ forceRefresh: !0 });
    if (!i.ok)
      return { ok: !1, status: 401, error: i.error };
    a = await r(i.accessToken);
  }
  return a;
}
function Uo() {
  return Ro(he.RESUME_DOWNLOAD, "resume");
}
function yr() {
  return Ce(he.PROFILE, { method: "GET" });
}
function Do(e) {
  return Ro(
    `${he.OPTIMIZED_RESUMES}/${encodeURIComponent(e)}/download`,
    "Resume.pdf"
  );
}
function Mo(e) {
  return Ce(he.APPLICATION_ANSWERS_GENERATE, {
    method: "POST",
    body: e,
    timeoutMs: vo
  });
}
function Fo(e = 50) {
  const t = new URLSearchParams();
  return t.set("limit", String(e)), Ce(`${he.ANSWER_MEMORY}?${t.toString()}`, {
    method: "GET"
  });
}
function Pr() {
  return Ce(he.APPLICATION_EMAIL_GMAIL_STATUS, {
    method: "GET"
  });
}
function Ts({ code: e, codeVerifier: t, redirectUri: r }) {
  return Ce(he.APPLICATION_EMAIL_GMAIL_CONNECT, {
    method: "POST",
    body: { code: e, codeVerifier: t, redirectUri: r }
  });
}
function Es() {
  return Ce(he.APPLICATION_EMAIL_GMAIL_DISCONNECT, {
    method: "DELETE"
  });
}
function sr(e) {
  return Ce(he.APPLICATION_EMAIL_GMAIL_SEND, {
    method: "POST",
    body: e,
    timeoutMs: 35e3
  });
}
function ka(e = []) {
  return Ce(he.APPLICATION_EMAIL_GMAIL_VERIFY, {
    method: "POST",
    body: { idempotencyKeys: e },
    timeoutMs: 2e4
  });
}
function ws(e = []) {
  return _r(
    () => Ce(he.JOB_BROWSER_INGEST, {
      method: "POST",
      body: { jobs: e },
      timeoutMs: 25e3
    }),
    { serviceLabel: "Job Discovery", maxRetries: 2, baseDelayMs: 1200 }
  );
}
function Is(e) {
  return _r(
    () => Ce(he.AGENT_REASON, {
      method: "POST",
      body: e,
      timeoutMs: vo
    }),
    { serviceLabel: "Auto Apply AI Reasoning (Gemini)", maxRetries: 2, baseDelayMs: 1500 }
  );
}
function Ns() {
  return Ce(he.PERSONAL_LIBRARY_SNAPSHOT, {
    method: "GET",
    timeoutMs: 12e3
  });
}
function Os(e) {
  return _r(
    () => Ce(he.AGENT_TASKS, {
      method: "POST",
      body: e,
      timeoutMs: 1e4
    }),
    { serviceLabel: "Auto Apply Task Sync", maxRetries: 1, baseDelayMs: 1500 }
  );
}
function Nn(e, t) {
  return _r(
    () => Ce(`${he.AGENT_TASKS}/${encodeURIComponent(e)}`, {
      method: "PATCH",
      body: t,
      timeoutMs: 1e4
    }),
    { serviceLabel: "Auto Apply Task Sync", maxRetries: 1, baseDelayMs: 1500 }
  );
}
function ks() {
  return Ce(he.AGENT_TASKS_STOP_ALL, {
    method: "POST",
    body: {},
    timeoutMs: 1e4
  });
}
function Ls(e) {
  return _r(
    () => Ce(he.APPLIED_JOBS, {
      method: "POST",
      body: e,
      timeoutMs: 1e4
    }),
    { serviceLabel: "Applied Jobs History", maxRetries: 2, baseDelayMs: 1200 }
  );
}
const kt = "autofy_oauth_flow_lock_v1", Cs = 15 * 1e3, Ps = 120 * 1e3, vs = 10 * 1e3, Rs = 350;
let jt = null, lr = "", cr = "";
function Jn(e) {
  var t, r;
  return e || (typeof chrome < "u" && ((r = (t = chrome.storage) == null ? void 0 : t.session) != null && r.get) ? chrome.storage.session : null);
}
function La(e = "") {
  return String(e || "").toLowerCase().includes("only one web auth flow is allowed at a time");
}
function Us() {
  return `owner_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
async function Ds(e, t = Date.now()) {
  const r = Jn(e);
  if (!r) return null;
  try {
    const n = await r.get(kt), a = n == null ? void 0 : n[kt];
    return !a || typeof a != "object" ? null : typeof a.expiresAt != "number" || a.expiresAt <= t ? (await r.remove(kt), null) : a;
  } catch {
    return null;
  }
}
async function Ms(e, t) {
  const r = Jn(t);
  if (r)
    try {
      await r.set({ [kt]: e });
    } catch {
    }
}
async function Fs(e, t) {
  const r = Jn(t);
  if (r)
    try {
      const n = await r.get(kt), a = n == null ? void 0 : n[kt];
      (!a || a.ownerId === e || a.expiresAt <= Date.now()) && await r.remove(kt);
    } catch {
    }
}
function xs(e, t) {
  let r = null;
  const n = new Promise((a, i) => {
    r = setTimeout(() => {
      const c = new Error("Authorization window timed out. Please try again.");
      c.code = "OAUTH_TIMEOUT", i(c);
    }, t);
  });
  return Promise.race([e, n]).finally(() => {
    r !== null && clearTimeout(r);
  });
}
async function Xn({
  url: e,
  interactive: t = !0,
  flowKey: r = "default",
  timeoutMs: n = t ? Ps : Cs,
  identityApi: a = typeof chrome < "u" ? chrome.identity : null,
  storageArea: i = null,
  sleep: c = (s) => new Promise((p) => setTimeout(p, s)),
  now: f = () => Date.now()
} = {}) {
  if (!a || typeof a.launchWebAuthFlow != "function") {
    const l = new Error("Chrome Identity API is unavailable.");
    throw l.code = "IDENTITY_UNAVAILABLE", l;
  }
  if (jt && lr === r)
    return jt;
  if (jt && lr !== r) {
    const l = new Error("A Google sign-in window is already open. Complete or close it, then try again.");
    throw l.code = "OAUTH_FLOW_IN_PROGRESS", l;
  }
  const s = Us(), p = f();
  cr = s, lr = r;
  const o = (async () => {
    const l = await Ds(i, p);
    if (l && l.ownerId !== s) {
      cr === s && (jt = null, lr = "", cr = "");
      const d = new Error("A Google sign-in window is already open. Complete or close it, then try again.");
      throw d.code = "OAUTH_FLOW_IN_PROGRESS", d;
    }
    await Ms(
      {
        flowKey: r,
        ownerId: s,
        startedAt: p,
        expiresAt: p + n + vs
      },
      i
    );
    const u = () => xs(
      a.launchWebAuthFlow({ url: e, interactive: t }),
      n
    );
    try {
      return await u();
    } catch (d) {
      if (La(d == null ? void 0 : d.message)) {
        await c(Rs);
        try {
          return await u();
        } catch (y) {
          if (La(y == null ? void 0 : y.message)) {
            const g = new Error(
              "A Google sign-in window is already open. Complete or close it, then try again."
            );
            throw g.code = "OAUTH_FLOW_IN_PROGRESS", g;
          }
          throw y;
        }
      }
      throw d;
    } finally {
      await Fs(s, i), cr === s && (jt = null, lr = "", cr = "");
    }
  })();
  return jt = o, o;
}
const Gs = "https://accounts.google.com/o/oauth2/v2/auth", js = "openid email profile";
function xo(e) {
  let t = "";
  for (let r = 0; r < e.length; r += 1)
    t += String.fromCharCode(e[r]);
  return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function Ca(e = 32) {
  const t = new Uint8Array(e);
  return crypto.getRandomValues(t), xo(t);
}
async function Bs(e) {
  const t = new TextEncoder().encode(e), r = await crypto.subtle.digest("SHA-256", t);
  return xo(new Uint8Array(r));
}
function $s(e, t) {
  if (typeof e != "string" || typeof t != "string" || e.length !== t.length)
    return !1;
  let r = 0;
  for (let n = 0; n < e.length; n += 1)
    r |= e.charCodeAt(n) ^ t.charCodeAt(n);
  return r === 0;
}
function Vs(e) {
  return String(e || "").replace(/https?:\/\/\S+/gi, "[URL]").replace(/code=[^&\s]+/gi, "code=[REDACTED]").replace(/state=[^&\s]+/gi, "state=[REDACTED]").trim();
}
async function Ys({
  clientId: e = qt.googleClientId,
  exchangeCode: t = hs
} = {}) {
  if (typeof chrome > "u" || !chrome.identity || typeof chrome.identity.launchWebAuthFlow != "function")
    return {
      ok: !1,
      error: "Google Sign-In requires running Autofy as an unpacked Chrome extension."
    };
  if (!e)
    return {
      ok: !1,
      error: "Google Sign-In is not configured. Set VITE_GOOGLE_CLIENT_ID in extension/.env and rebuild."
    };
  const r = chrome.identity.getRedirectURL(Hn), n = Ca(32), a = Ca(32), i = await Bs(a), c = new URL(Gs);
  c.searchParams.set("client_id", e), c.searchParams.set("redirect_uri", r), c.searchParams.set("response_type", "code"), c.searchParams.set("scope", js), c.searchParams.set("state", n), c.searchParams.set("code_challenge", i), c.searchParams.set("code_challenge_method", "S256"), c.searchParams.set("prompt", "select_account");
  let f;
  try {
    f = await Xn({
      url: c.toString(),
      interactive: !0,
      flowKey: "google_sign_in"
    });
  } catch (d) {
    const y = Vs(d == null ? void 0 : d.message), g = y.toLowerCase().includes("did not approve"), h = y.toLowerCase().includes("redirect_uri_mismatch"), N = (d == null ? void 0 : d.code) === "OAUTH_FLOW_IN_PROGRESS";
    return {
      ok: !1,
      code: d == null ? void 0 : d.code,
      error: N ? y : g ? "Google sign-in was cancelled." : h ? `Google OAuth redirect URI mismatch. Register ${r} in Google Cloud Console.` : y ? `Google sign-in could not be completed: ${y}` : "Google sign-in could not be completed."
    };
  }
  if (!f)
    return {
      ok: !1,
      error: "Google sign-in did not return an authorization response."
    };
  let s;
  try {
    s = new URL(f);
  } catch {
    return {
      ok: !1,
      error: "Invalid Google sign-in redirect response."
    };
  }
  const p = s.searchParams.get("error");
  if (p)
    return {
      ok: !1,
      error: p === "access_denied" ? "Google sign-in was cancelled." : p === "redirect_uri_mismatch" ? `Google OAuth redirect URI mismatch. Register ${r} in Google Cloud Console.` : `Google sign-in failed (${p}). Please try again.`
    };
  const o = s.searchParams.get("state"), l = s.searchParams.get("code");
  if (!o || !$s(n, o))
    return {
      ok: !1,
      error: "Invalid OAuth state received. Sign-in aborted for security."
    };
  if (!l)
    return {
      ok: !1,
      error: "Google sign-in did not return an authorization code."
    };
  const u = await t({
    code: l,
    codeVerifier: a,
    redirectUri: r
  });
  return u.ok ? {
    ok: !0,
    user: u.data.user
  } : {
    ok: !1,
    error: u.code === "INVALID_REDIRECT_URI" ? `Google OAuth redirect URI (${r}) is not in the server allowlist.` : u.error || "Failed to verify Google sign-in with the server.",
    code: u.code
  };
}
const Go = "https://accounts.google.com/o/oauth2/v2/auth", Ks = "https://oauth2.googleapis.com/revoke", Kt = "https://www.googleapis.com/auth/gmail.send", zs = 60 * 1e3, qs = "__default__", Pa = 200, Ct = /* @__PURE__ */ new Map(), vr = /* @__PURE__ */ new Map();
function rn(e) {
  return String(e || "").trim() || qs;
}
function Qn(e) {
  let t = "";
  for (let r = 0; r < e.length; r += 1)
    t += String.fromCharCode(e[r]);
  return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function jo() {
  const e = new Uint8Array(24);
  return crypto.getRandomValues(e), Qn(e);
}
function Hs(e = 32) {
  const t = new Uint8Array(e);
  return crypto.getRandomValues(t), Qn(t);
}
async function Ws(e) {
  const t = new TextEncoder().encode(e), r = await crypto.subtle.digest("SHA-256", t);
  return Qn(new Uint8Array(r));
}
function Bo(e) {
  return String(e || "").replace(/access_token=[^&\s]+/gi, "access_token=[REDACTED]").replace(/code=[^&\s]+/gi, "code=[REDACTED]").replace(/https?:\/\/\S+/gi, "[URL]").trim();
}
function zr(e, t) {
  const r = String(e || "").toLowerCase();
  return r.includes("only one web auth flow is allowed at a time") || r.includes("already open") ? "A Google sign-in window is already open. Complete or close it, then try again." : r.includes("timed out") ? "Gmail authorization timed out. Please try connecting again." : r === "access_denied" || r.includes("did not approve") ? 'Gmail authorization was cancelled or blocked. If Google showed Error 403 ("has not completed the Google verification process"), add your Gmail address under OAuth consent screen → Test users in Google Cloud Console (or complete Google app verification).' : r.includes("redirect_uri_mismatch") ? `Gmail OAuth redirect URI mismatch. Register ${t} in Google Cloud Console.` : r === "invalid_scope" ? "Gmail API send scope (gmail.send) is not enabled on the OAuth consent screen in Google Cloud Console." : e ? `Gmail authorization failed (${e}).` : "Gmail authorization could not be completed.";
}
function $o(e, t = Date.now()) {
  return !!(e && typeof e.accessToken == "string" && e.accessToken.length > 0 && typeof e.expiresAt == "number" && e.expiresAt - zs > t && String(e.scope || "").split(/\s+/).includes(Kt));
}
function va(e = "", t = Date.now()) {
  const r = Ct.get(rn(e));
  return $o(r, t) ? {
    connected: !0,
    expiresAt: r.expiresAt,
    scope: r.scope
  } : { connected: !1, expiresAt: null, scope: null };
}
function Rr(e = "") {
  if (e) {
    Ct.delete(rn(e));
    return;
  }
  Ct.clear();
}
async function Js(e = "", { fetchImpl: t = globalThis.fetch } = {}) {
  const r = rn(e), n = Ct.get(r);
  if (Ct.delete(r), n != null && n.accessToken && typeof t == "function")
    try {
      await t(Ks, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `token=${encodeURIComponent(n.accessToken)}`
      });
    } catch {
    }
  return { ok: !0, connected: !1 };
}
function Xs(e = "") {
  const t = String(e || "").toLowerCase();
  return t.includes("interaction_required") || t.includes("consent_required") || t.includes("login_required") || t.includes("account_selection_required") || t.includes("user interaction required") || t.includes("authorization page could not be loaded") || t.includes("did not approve") || t.includes("window was closed") || t.includes("no response");
}
async function Qs({
  clientId: e = qt.googleClientId,
  exchangeCode: t = Ts,
  identityApi: r = typeof chrome < "u" ? chrome.identity : null,
  storageArea: n = null
} = {}) {
  var y, g, h;
  if (!r || typeof r.launchWebAuthFlow != "function")
    return {
      ok: !1,
      error: "Gmail connection requires running Autofy as an unpacked Chrome extension."
    };
  if (!e)
    return {
      ok: !1,
      error: "Google OAuth Client ID is not configured in extension/.env."
    };
  const a = r.getRedirectURL(Hn), i = jo(), c = Hs(32), f = await Ws(c), s = new URL(Go);
  s.searchParams.set("client_id", e), s.searchParams.set("redirect_uri", a), s.searchParams.set("response_type", "code"), s.searchParams.set("scope", Kt), s.searchParams.set("access_type", "offline"), s.searchParams.set("prompt", "consent"), s.searchParams.set("include_granted_scopes", "false"), s.searchParams.set("state", i), s.searchParams.set("code_challenge", f), s.searchParams.set("code_challenge_method", "S256");
  let p;
  try {
    p = await Xn({
      url: s.toString(),
      interactive: !0,
      flowKey: "gmail_connect_pkce",
      identityApi: r,
      storageArea: n
    });
  } catch (N) {
    const v = Bo(N == null ? void 0 : N.message);
    return {
      ok: !1,
      code: (N == null ? void 0 : N.code) || "GMAIL_AUTH_FAILED",
      error: zr(v, a)
    };
  }
  if (!p)
    return { ok: !1, error: "No authorization response received from Google." };
  let o;
  try {
    o = new URL(p);
  } catch {
    return { ok: !1, error: "Invalid authorization response from Google." };
  }
  const l = o.searchParams.get("error");
  if (l)
    return {
      ok: !1,
      code: l === "access_denied" ? "GMAIL_AUTH_CANCELLED" : "GMAIL_AUTH_FAILED",
      error: zr(l, a)
    };
  if (o.searchParams.get("state") !== i)
    return { ok: !1, error: "Invalid OAuth state received. Authorization aborted." };
  const u = o.searchParams.get("code");
  if (!u)
    return { ok: !1, error: "Google did not return an authorization code." };
  const d = await t({
    code: u,
    codeVerifier: c,
    redirectUri: a
  });
  return d != null && d.ok ? {
    ok: !0,
    connected: !!(((y = d.data) == null ? void 0 : y.connected) ?? !0),
    scope: ((g = d.data) == null ? void 0 : g.scope) || Kt,
    connectedAt: ((h = d.data) == null ? void 0 : h.connectedAt) || (/* @__PURE__ */ new Date()).toISOString(),
    mode: "server"
  } : {
    ok: !1,
    status: d == null ? void 0 : d.status,
    code: (d == null ? void 0 : d.code) || "GMAIL_CONNECT_FAILED",
    error: (d == null ? void 0 : d.error) || "Could not save Gmail connection."
  };
}
async function Ra({
  clientId: e,
  interactive: t,
  promptMode: r,
  flowKey: n,
  identityApi: a = typeof chrome < "u" ? chrome.identity : null,
  storageArea: i = null
}) {
  const c = a.getRedirectURL(Hn), f = jo(), s = new URL(Go);
  s.searchParams.set("client_id", e), s.searchParams.set("redirect_uri", c), s.searchParams.set("response_type", "token"), s.searchParams.set("scope", Kt), s.searchParams.set("state", f), r && s.searchParams.set("prompt", r);
  let p;
  try {
    p = await Xn({
      url: s.toString(),
      interactive: t,
      flowKey: n,
      identityApi: a,
      storageArea: i
    });
  } catch (g) {
    const h = Bo(g == null ? void 0 : g.message);
    return {
      ok: !1,
      code: (g == null ? void 0 : g.code) || "",
      rawError: h,
      error: zr(h, c)
    };
  }
  if (!p)
    return {
      ok: !1,
      rawError: "no response",
      error: "No authorization response received from Google."
    };
  let o;
  try {
    const g = new URL(p);
    o = new URLSearchParams(g.hash ? g.hash.slice(1) : g.search.slice(1));
  } catch {
    return { ok: !1, error: "Invalid authorization response from Google." };
  }
  const l = o.get("error");
  if (l)
    return {
      ok: !1,
      rawError: l,
      error: zr(l, c)
    };
  if (o.get("state") !== f)
    return { ok: !1, error: "Invalid OAuth state received. Authorization aborted." };
  const u = o.get("access_token");
  if (!u)
    return { ok: !1, error: "Google did not return a Gmail access token." };
  const d = String(o.get("scope") || "").trim();
  if (d && !d.split(/\s+/).includes(Kt))
    return {
      ok: !1,
      code: "MISSING_GMAIL_SEND_SCOPE",
      error: "Granted Google permissions do not include Gmail send access (gmail.send). Please reauthorize and grant send permission."
    };
  const y = Math.max(60, Number(o.get("expires_in") || 3600));
  return {
    ok: !0,
    accessToken: u,
    scope: d || Kt,
    expiresIn: y
  };
}
async function Ur({
  userId: e = "",
  clientId: t = qt.googleClientId,
  forceConsent: r = !1,
  allowInteractive: n = !0,
  skipCache: a = !1,
  now: i = () => Date.now(),
  sleep: c = (s) => new Promise((p) => setTimeout(p, s)),
  storageArea: f = null
} = {}) {
  if (typeof chrome > "u" || !chrome.identity || typeof chrome.identity.launchWebAuthFlow != "function")
    return {
      ok: !1,
      error: "Gmail sending requires running Autofy as an unpacked Chrome extension."
    };
  if (!t)
    return {
      ok: !1,
      error: "Google OAuth Client ID is not configured in extension/.env."
    };
  const s = rn(e), p = i();
  if (!a && !r) {
    const l = Ct.get(s);
    if ($o(l, p))
      return {
        ok: !0,
        accessToken: l.accessToken,
        scope: l.scope,
        expiresIn: Math.max(1, Math.round((l.expiresAt - p) / 1e3)),
        expiresAt: l.expiresAt,
        reused: !0,
        source: "cache"
      };
  }
  if (vr.has(s))
    return vr.get(s);
  const o = (async () => {
    let l = null, u = r, d = !1;
    if (!r) {
      d = !0;
      const h = await Ra({
        clientId: t,
        interactive: !1,
        promptMode: "none",
        flowKey: `gmail_silent_${s}`,
        storageArea: f
      });
      if (h.ok)
        l = { ...h, reused: !0, source: "silent" };
      else {
        if (h.code === "OAUTH_FLOW_IN_PROGRESS")
          return {
            ok: !1,
            code: "OAUTH_FLOW_IN_PROGRESS",
            error: h.error
          };
        if (h.code === "MISSING_GMAIL_SEND_SCOPE") {
          if (!n)
            return {
              ok: !1,
              code: "MISSING_GMAIL_SEND_SCOPE",
              needsReauth: !0,
              error: h.error
            };
          u = !0, l = null;
        } else if (n) {
          if (!Xs(h.rawError))
            return {
              ok: !1,
              code: h.code || "GMAIL_AUTH_FAILED",
              error: h.error
            };
        } else return {
          ok: !1,
          code: h.code || "GMAIL_INTERACTION_REQUIRED",
          needsReauth: !0,
          error: h.error
        };
      }
    }
    if (!l) {
      if (!n)
        return {
          ok: !1,
          code: "GMAIL_INTERACTION_REQUIRED",
          needsReauth: !0,
          error: "Gmail authorization is required to send emails."
        };
      d && Pa > 0 && await c(Pa);
      const h = await Ra({
        clientId: t,
        interactive: !0,
        promptMode: u ? "consent" : null,
        flowKey: `gmail_interactive_${s}`,
        storageArea: f
      });
      if (!h.ok)
        return {
          ok: !1,
          code: h.code || "GMAIL_AUTH_FAILED",
          error: h.error
        };
      l = { ...h, reused: !1, source: "interactive" };
    }
    const y = i(), g = y + l.expiresIn * 1e3;
    return Ct.set(s, {
      accessToken: l.accessToken,
      expiresAt: g,
      scope: l.scope,
      grantedAt: y
    }), {
      ok: !0,
      accessToken: l.accessToken,
      scope: l.scope,
      expiresIn: l.expiresIn,
      expiresAt: g,
      reused: l.reused,
      source: l.source
    };
  })();
  vr.set(s, o);
  try {
    return await o;
  } finally {
    vr.delete(s);
  }
}
function Vo(e = "") {
  const t = String(e || "").toLowerCase();
  return t.includes("cannot access a chrome://") || t.includes("extensions gallery cannot be scripted") || t.includes('cannot access contents of url "chrome') || t.includes("restricted") || t.includes("chrome web store") ? {
    code: "RESTRICTED_PAGE",
    message: "Chrome restricts extensions on browser system pages and the Chrome Web Store."
  } : t.includes("cannot access contents of the page") || t.includes("cannot access contents of url") || t.includes("extension manifest must request permission") || t.includes("must request permission to access") || t.includes("permission") ? {
    code: "PERMISSION_REQUIRED",
    message: "Autofy needs one-time site access permission to inspect this page automatically."
  } : t.includes("frame") || t.includes("no tab with id") || t.includes("tab was closed") ? {
    code: "PAGE_UNAVAILABLE",
    message: "This tab changed or closed while inspecting. Please switch to an open job tab."
  } : t.includes("loading") || t.includes("receiving end does not exist") ? {
    code: "PAGE_LOADING",
    message: "Page is still loading. Wait a moment and Autofy will retry automatically."
  } : {
    code: "SCRIPT_ERROR",
    message: "Unable to inspect this webpage right now."
  };
}
function Yo(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
async function Zs(e = Yo()) {
  if (!(e != null && e.sidePanel) || typeof e.sidePanel.setPanelBehavior != "function")
    return { ok: !1, supported: !1 };
  try {
    return await e.sidePanel.setPanelBehavior({ openPanelOnActionClick: !0 }), { ok: !0, supported: !0 };
  } catch {
    return { ok: !1, supported: !0 };
  }
}
async function el({ windowId: e = null, chromeApi: t = Yo() } = {}) {
  var r;
  if (!(t != null && t.sidePanel) || typeof t.sidePanel.open != "function") {
    if (t != null && t.runtime && typeof t.runtime.sendMessage == "function")
      try {
        return await t.runtime.sendMessage({
          type: U.SIDE_PANEL_OPEN,
          windowId: e
        }) || { ok: !1, supported: !1 };
      } catch {
        return { ok: !1, supported: !1 };
      }
    return { ok: !1, supported: !1 };
  }
  try {
    let n = e;
    if (!Number.isInteger(n) && ((r = t == null ? void 0 : t.windows) != null && r.getLastFocused)) {
      const a = await t.windows.getLastFocused();
      n = (a == null ? void 0 : a.id) ?? null;
    }
    return Number.isInteger(n) ? (await t.sidePanel.open({ windowId: n }), { ok: !0, supported: !0 }) : { ok: !1, error: "Unable to determine the current browser window." };
  } catch {
    return { ok: !1, error: "Unable to open the Autofy side panel." };
  }
}
const qr = Object.freeze({
  HIGH: 0.85,
  MEDIUM: 0.6
}), V = Object.freeze({
  READY: "ready",
  NEEDS_REVIEW: "needs_review",
  ALREADY_POPULATED: "already_populated",
  CONFLICT_EXISTING: "conflict_existing",
  MANUAL_ACTION_REQUIRED: "manual_action_required",
  SKIPPED: "skipped"
}), Ua = Object.freeze({
  FILLED: "filled",
  ALREADY_POPULATED: "already_populated",
  SKIPPED: "skipped",
  MANUAL_ACTION_REQUIRED: "manual_action_required",
  FAILED_VERIFICATION: "failed_verification"
}), On = new RegExp(
  [
    "\\bcurrent\\s*company\\b",
    "\\bcurrent\\s*employer\\b",
    "\\bexpected\\s*(?:salary|ctc|compensation|pay)\\b",
    "\\bdesired\\s*(?:salary|ctc|compensation|pay)\\b",
    "\\bsalary\\s*expectation",
    "\\bcurrent\\s*(?:salary|ctc|compensation)\\b",
    "\\bnotice\\s*period\\b",
    "\\byears?\\s*of\\s*experience\\b",
    "\\bexperience\\s+in\\s+years?\\b",
    "\\brelevant\\s+experience\\b",
    "\\btotal\\s*experience\\b",
    "\\bpreferred\\s*location\\b",
    "\\bdesired\\s*location\\b",
    "\\bwilling\\s+to\\s+work\\s+abroad\\b",
    "\\bwork\\s*authori[sz]ation\\b",
    "\\bauthori[sz]ed\\s*to\\s*work\\b",
    "\\bright\\s*to\\s*work\\b",
    "\\bsponsorship\\b",
    "\\bvisa\\b",
    "\\beligible\\s*to\\s*work\\b",
    "\\bcitizenship\\b",
    "\\brelocat",
    "\\bavailable\\s*to\\s*start\\b",
    "\\bstart\\s*date\\b",
    "\\bhear\\s*about\\s*(?:us|this|the)\\b",
    "\\breferr(?:ed|al)\\b",
    "\\bgender\\b",
    "\\bsex\\b",
    "\\bsexual\\s*orientation\\b",
    "\\blgbtq\\+?\\b",
    "\\btransgender\\b",
    "\\bmarital\\s*status\\b",
    "\\bcivil\\s*status\\b",
    "\\brace\\b",
    "\\bethnicity\\b",
    "\\bhispanic\\b",
    "\\blatin[oax]\\b",
    "\\bveteran\\b",
    "\\bdisability\\b",
    "\\beeo\\b",
    "\\bdemographic\\b",
    "\\bpronouns\\b",
    "\\bdate\\s*of\\s*birth\\b",
    "\\bdob\\b",
    "\\bbirth\\s*date\\b",
    "\\bbirthdate\\b",
    "\\bbirthday\\b",
    "\\bnationality\\b",
    "\\bnational\\s*(?:id|identifier|insurance|number)\\b",
    "\\btax\\s*(?:id|identification|number)\\b",
    "\\btin\\b",
    "\\bein\\b",
    "\\bsin\\b",
    "\\bsocial\\s*insurance\\b",
    "\\bbvn\\b",
    "\\bnin\\b",
    "\\bcriminal\\b",
    "\\bfelony\\b",
    "\\bmisdemeanor\\b",
    "\\bconviction\\b",
    "\\barrest\\s*(?:history|record)\\b"
  ].join("|"),
  "i"
), Ko = new RegExp(
  [
    "\\bagree\\b",
    "\\bconsent\\b",
    "\\bterms\\b",
    "\\bprivacy\\b",
    "\\bpolicy\\b",
    "\\bcertify\\b",
    "\\bdeclare\\b",
    "\\bdeclaration\\b",
    "\\backnowledge\\b",
    "\\bauthori[sz]e\\b",
    "\\bbackground\\s*check\\b",
    "\\bcriminal\\b",
    "\\btruthful\\b",
    "\\baccurate\\b",
    "\\baffirm\\b",
    "\\bconfirm\\b",
    "\\baccept\\b",
    "\\bgdpr\\b",
    "\\bdata\\s*processing\\b",
    "\\bconfidentiality\\b",
    "\\bnon[\\s-]*disclosure\\b"
  ].join("|"),
  "i"
), Zn = new RegExp(
  [
    "\\bwhy\\s+(?:should\\s+we\\s+hire|are\\s+you\\s+(?:a\\s+good\\s+fit|interested|applying|the\\s+right)|do\\s+you\\s+want\\s+to\\s+(?:join|work)|this\\s+(?:role|company|position|job))\\b",
    "\\btell\\s+(?:me|us)\\s+about\\s+(?:yourself|your\\s+[a-z0-9\\s]{0,30}(?:background|experience|projects?|work|skills?|achievements?)|a\\s+project)\\b",
    "\\bshare\\s+(?:details\\s+about|more\\s+about)\\s+your\\s+(?:experience|projects?|background|work)\\b",
    "\\bfavorite\\s+project\\b|\\bproudest\\s+accomplishment\\b",
    "\\bwhat\\s+makes\\s+you\\s+(?:suitable|unique|stand\\s+out|a\\s+good\\s+fit|a\\s+great\\s+candidate|the\\s+best)\\b",
    "\\bdescribe\\s+(?:your\\s+)?(?:relevant\\s+experience|a\\s+project|a\\s+challenge|your\\s+contribution|a\\s+time\\s+when)\\b",
    "\\bwalk\\s+(?:me|us)\\s+through\\s+(?:your|a)\\b",
    "\\bwhat\\s+are\\s+your\\s+(?:strengths?|weaknesses?|greatest\\s+strength)\\b",
    "\\bexplain\\s+(?:your\\s+)?(?:projects?|contributions?|experience|approach)\\b",
    "\\bwhat\\s+excites\\s+you\\s+about\\b",
    "\\bwhat\\s+interests\\s+you\\s+about\\b",
    "\\badditional\\s+(?:information|comments?|notes?)\\b",
    "\\banything\\s+else\\s+(?:you(?:'d|\\s+would)\\s+like|we\\s+should\\s+know)\\b"
  ].join("|"),
  "i"
), tl = new RegExp(
  [
    "\\bcompany\\b",
    "\\bemployer\\b",
    "\\borgani[sz]ation\\b",
    "\\buniversity\\b",
    "\\bschool\\b",
    "\\bcollege\\b",
    "\\binstitution\\b",
    "\\bproject\\b",
    "\\bfile\\b",
    "\\breference\\b",
    "\\breferee\\b",
    "\\bemergency\\b",
    "\\bmanager\\b",
    "\\bsupervisor\\b",
    "\\bmentor\\b",
    "\\bparent\\b",
    "\\bfather\\b",
    "\\bmother\\b",
    "\\bguardian\\b",
    "\\bspouse\\b",
    "\\bpartner\\b",
    "\\breferr(?:er|al)\\b",
    "\\brecruiter\\b",
    "\\bwitness\\b",
    "\\bendorser\\b",
    "\\bcontact\\s*person\\b"
  ].join("|"),
  "i"
), rl = /\b(?:second|third|fourth|previous|prior|other|additional)\b|(?:[\s_#\-\[(]+(?:[2-9]|1\d)(?:[\s_\])]|$))/i;
function nl(e, t = 160) {
  return String(e || "").replace(/[\x00-\x1f\x7f]/g, " ").replace(/\s+/g, " ").replace(/\s*[*✱]+\s*$/g, "").trim().slice(0, t);
}
function al(e, t = 200) {
  return nl(e, t);
}
const ol = /* @__PURE__ */ new Set(["step", "page", "stage", "tab", "wizardstep", "section"]);
function il(e) {
  if (!e || typeof e != "string") return null;
  try {
    const t = new URL(e);
    if (t.protocol !== "http:" && t.protocol !== "https:")
      return null;
    const r = new URLSearchParams();
    for (const [a, i] of t.searchParams.entries())
      ol.has(a.toLowerCase()) && r.set(a.toLowerCase(), al(i, 32));
    const n = r.toString();
    return `${t.origin}${t.pathname}${n ? `?${n}` : ""}`;
  } catch {
    return null;
  }
}
function nn(e) {
  if (!e || typeof e != "string") return null;
  try {
    const t = new URL(e);
    return t.protocol !== "http:" && t.protocol !== "https:" ? null : t.origin;
  } catch {
    return null;
  }
}
const kn = "autofy_tab_panel_states", Ln = "autofy_tab_ui_states", sl = 360 * 60 * 1e3, ll = 1440 * 60 * 1e3, cl = 15, ul = 40;
let zo = {}, qo = {}, Da = Promise.resolve();
function an(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function on(e) {
  var t, r;
  return (t = e == null ? void 0 : e.storage) != null && t.session && typeof e.storage.session.get == "function" ? e.storage.session : (r = e == null ? void 0 : e.storage) != null && r.local && typeof e.storage.local.get == "function" ? e.storage.local : null;
}
function Cn(e = {}, t = Date.now()) {
  const r = Object.entries(e || {}).filter(([, a]) => {
    if (!a || typeof a != "object") return !1;
    const i = Number(a.updatedAtMs || Date.parse(a.updatedAt || ""));
    return Number.isNaN(i) ? !1 : t - i <= sl;
  });
  r.sort(
    (a, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(a[1].updatedAtMs || Date.parse(a[1].updatedAt || 0))
  );
  const n = {};
  for (const [a, i] of r.slice(0, cl))
    n[a] = i;
  return n;
}
async function Ho(e = an()) {
  const t = on(e);
  if (!t)
    return Cn(zo);
  try {
    const r = await t.get(kn);
    return Cn((r == null ? void 0 : r[kn]) || {});
  } catch {
    return {};
  }
}
async function Wo(e, t = an()) {
  const r = Cn(e);
  zo = r;
  const n = on(t);
  if (n)
    try {
      await n.set({ [kn]: r });
    } catch {
    }
  return r;
}
async function Hr(e, t = {}, { chromeApi: r, nowMs: n = Date.now() } = {}) {
  if (!Number.isInteger(e) || e <= 0)
    return null;
  const a = await Ho(r), i = String(e), c = a[i] || {}, f = t.url !== void 0 ? t.url : c.url || "", s = t.origin !== void 0 ? t.origin : nn(f) || c.origin || null, l = {
    ...!!(c.origin && s && c.origin !== s) ? {} : c,
    ...t,
    tabId: e,
    url: f,
    origin: s,
    updatedAtMs: n,
    updatedAt: new Date(n).toISOString()
  };
  return a[i] = l, await Wo(a, r), l;
}
async function dl(e, { chromeApi: t } = {}) {
  if (!Number.isInteger(e) || e <= 0)
    return;
  const r = await Ho(t);
  Object.prototype.hasOwnProperty.call(r, String(e)) && (delete r[String(e)], await Wo(r, t)), await yl(e, { chromeApi: t });
}
function Pn(e = {}, t = Date.now()) {
  const r = Object.entries(e || {}).filter(([, a]) => {
    if (!a || typeof a != "object") return !1;
    const i = Number(a.updatedAtMs || Date.parse(a.updatedAt || ""));
    return Number.isNaN(i) ? !1 : t - i <= ll;
  });
  r.sort(
    (a, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(a[1].updatedAtMs || Date.parse(a[1].updatedAt || 0))
  );
  const n = {};
  for (const [a, i] of r.slice(0, ul))
    n[a] = i;
  return n;
}
async function fl(e = an()) {
  const t = on(e);
  if (!t)
    return Pn(qo);
  try {
    const r = await t.get(Ln);
    return Pn((r == null ? void 0 : r[Ln]) || {});
  } catch {
    return {};
  }
}
async function pl(e, t = an()) {
  const r = Pn(e);
  qo = r;
  const n = on(t);
  if (n)
    try {
      await n.set({ [Ln]: r });
    } catch {
    }
  return r;
}
function bl(e) {
  const t = Da.then(e, e);
  return Da = t.catch(() => {
  }), t;
}
async function yl(e, { chromeApi: t } = {}) {
  !Number.isInteger(e) || e <= 0 || await bl(async () => {
    const r = await fl(t);
    Object.prototype.hasOwnProperty.call(r, String(e)) && (delete r[String(e)], await pl(r, t));
  });
}
const vn = "autofy_fill_job_contexts_v1", Ma = 1800 * 1e3, ml = 90 * 1e3, gl = 12;
let Rn = { byTab: {}, openerLinks: {} };
function Jo(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Xo(e) {
  var t, r;
  return (t = e == null ? void 0 : e.storage) != null && t.session && typeof e.storage.session.get == "function" ? e.storage.session : (r = e == null ? void 0 : e.storage) != null && r.local && typeof e.storage.local.get == "function" ? e.storage.local : null;
}
function hl(e) {
  if (!e || typeof e != "string") return "";
  try {
    const t = new URL(e);
    return t.protocol === "http:" || t.protocol === "https:" ? t.origin : "";
  } catch {
    return "";
  }
}
function _l(e = "") {
  try {
    const r = new URL(e).pathname.match(/(\d{5,15})/);
    if (r) return r[1];
  } catch {
  }
  return "";
}
function jr(e, t = Date.now()) {
  const r = {}, n = Object.entries((e == null ? void 0 : e.byTab) || {}).filter(([, i]) => {
    if (!i || typeof i != "object") return !1;
    const c = Number(i.updatedAtMs || 0);
    return c > 0 && t - c <= Ma;
  });
  n.sort((i, c) => Number(c[1].updatedAtMs || 0) - Number(i[1].updatedAtMs || 0));
  for (const [i, c] of n.slice(0, gl))
    r[i] = c;
  const a = {};
  for (const [i, c] of Object.entries((e == null ? void 0 : e.openerLinks) || {}))
    c && t - Number(c.createdAtMs || 0) <= Ma && (a[i] = c);
  return { byTab: r, openerLinks: a };
}
async function ea(e = Jo(), t = Date.now()) {
  const r = Xo(e);
  if (!r) return jr(Rn, t);
  try {
    const n = await r.get(vn);
    return jr((n == null ? void 0 : n[vn]) || { byTab: {}, openerLinks: {} }, t);
  } catch {
    return jr(Rn, t);
  }
}
async function ta(e, t = Jo(), r = Date.now()) {
  const n = jr(e, r);
  Rn = n;
  const a = Xo(t);
  if (a)
    try {
      await a.set({ [vn]: n });
    } catch {
    }
  return n;
}
function Sl({ url: e = "", jobTitle: t = "", companyName: r = "", jobDescription: n = "" } = {}) {
  const a = String(e || "").split("#")[0].split("?")[0].trim().toLowerCase(), i = String(t || "").trim().toLowerCase(), c = String(r || "").trim().toLowerCase(), f = Math.floor(String(n || "").length / 100);
  return `${a}::${i}::${c}::${f}`;
}
async function Al(e, t, { chromeApi: r, nowMs: n = Date.now() } = {}) {
  if (!Number.isInteger(e) || e <= 0 || !t) return null;
  const a = await ea(r, n), i = String(e), c = a.byTab[i] || {}, f = t.sourceUrl || t.url || c.sourceUrl || "", s = {
    ...c,
    ...t,
    tabId: e,
    sourceUrl: f,
    origin: hl(f) || c.origin || "",
    jobSlugId: _l(f) || c.jobSlugId || "",
    fingerprint: Sl({
      url: f,
      jobTitle: t.jobTitle ?? c.jobTitle,
      companyName: t.companyName ?? c.companyName,
      jobDescription: t.jobDescription ?? c.jobDescription
    }),
    updatedAtMs: n,
    updatedAt: new Date(n).toISOString()
  };
  return a.byTab[i] = s, await ta(a, r, n), s;
}
async function Tl(e, t, { chromeApi: r, nowMs: n = Date.now() } = {}) {
  if (!Number.isInteger(e) || !Number.isInteger(t) || e <= 0 || t <= 0)
    return null;
  const a = await ea(r, n), i = a.byTab[String(t)] || null;
  a.openerLinks[String(e)] = { openerTabId: t, createdAtMs: n };
  const f = i && n - Number(i.updatedAtMs || 0) <= ml && (!!i.waitingForForm || i.pageKind === "job_detail");
  return f && (a.byTab[String(e)] = {
    ...i,
    tabId: e,
    inheritedFromTabId: t,
    inheritedAtMs: n,
    updatedAtMs: n
  }), await ta(a, r, n), f ? i : null;
}
async function El(e, { chromeApi: t } = {}) {
  if (!Number.isInteger(e) || e <= 0) return;
  const r = await ea(t);
  delete r.byTab[String(e)], delete r.openerLinks[String(e)], await ta(r, t);
}
const wl = [
  { key: "india", regex: /\b(?:india|indian|in)\b/i },
  { key: "us", regex: /\b(?:united\s*states|u\.?s\.?a?\.?|america)\b/i },
  { key: "uk", regex: /\b(?:united\s*kingdom|u\.?k\.?|britain|england)\b/i },
  { key: "canada", regex: /\b(?:canada|canadian)\b/i },
  { key: "australia", regex: /\b(?:australia|australian)\b/i },
  { key: "germany", regex: /\b(?:germany|german)\b/i },
  { key: "singapore", regex: /\b(?:singapore)\b/i },
  { key: "europe", regex: /\b(?:europe|european\s*union|\beu\b)\b/i },
  { key: "uae", regex: /\b(?:uae|united\s*arab\s*emirates|dubai)\b/i },
  { key: "ireland", regex: /\b(?:ireland|irish)\b/i },
  { key: "netherlands", regex: /\b(?:netherlands|dutch|holland)\b/i }
], Il = [
  { key: "javascript", regex: /\bjavascript\b|\bjs\b/i },
  { key: "typescript", regex: /\btypescript\b|\bts\b/i },
  { key: "react_native", regex: /\breact[\s-]*native\b/i },
  { key: "nextjs", regex: /\bnext\.?js\b/i },
  { key: "nodejs", regex: /\bnode\.?js\b|\bnode\b/i },
  { key: "expressjs", regex: /\bexpress\.?js\b|\bexpress\b/i },
  { key: "springboot", regex: /\bspring[\s-]*boot\b/i },
  { key: "react", regex: /\breact(?:\.?js)?\b/i },
  { key: "angular", regex: /\bangular(?:\.?js)?\b/i },
  { key: "vue", regex: /\bvue(?:\.?js)?\b/i },
  { key: "java", regex: /\bjava\b(?!\s*script)/i },
  { key: "python", regex: /\bpython\b/i },
  { key: "golang", regex: /\bgolang\b|\bgo\s+(?:lang|programming|development|experience)\b/i },
  { key: "cpp", regex: /\bc\+\+|\bcpp\b/i },
  { key: "csharp", regex: /\bc#|\bc\s*sharp\b|\.net\b/i },
  { key: "rust", regex: /\brust\b/i },
  { key: "kotlin", regex: /\bkotlin\b/i },
  { key: "swift", regex: /\bswift\b/i },
  { key: "php", regex: /\bphp\b/i },
  { key: "ruby", regex: /\bruby\b|\brails\b/i },
  { key: "sql", regex: /\b(?:my)?sql\b|\bpostgres(?:ql)?\b/i },
  { key: "mongodb", regex: /\bmongodb\b|\bmongo\b/i },
  { key: "redis", regex: /\bredis\b/i },
  { key: "aws", regex: /\baws\b|\bamazon\s*web\s*services\b/i },
  { key: "gcp", regex: /\bgcp\b|\bgoogle\s*cloud\b/i },
  { key: "azure", regex: /\bazure\b/i },
  { key: "docker", regex: /\bdocker\b/i },
  { key: "kubernetes", regex: /\bkubernetes\b|\bk8s\b/i },
  { key: "graphql", regex: /\bgraphql\b/i }
], Nl = /* @__PURE__ */ new Set([
  "the",
  "and",
  "for",
  "with",
  "your",
  "you",
  "this",
  "that",
  "are",
  "our",
  "about",
  "what",
  "why",
  "how",
  "please",
  "enter",
  "provide",
  "share",
  "write",
  "select",
  "choose",
  "give",
  "have",
  "from",
  "into",
  "would",
  "will",
  "can",
  "does",
  "here",
  "tell",
  "describe",
  "explain",
  "more",
  "most",
  "role",
  "job",
  "position",
  "any",
  "do",
  "is",
  "in",
  "to",
  "of",
  "on",
  "at",
  "as",
  "be",
  "or",
  "if",
  "an",
  "a",
  "currently",
  "legally",
  "valid",
  "require",
  "need",
  "eligible",
  "able",
  "willing"
]), Ol = [
  {
    topic: "visa_sponsorship",
    category: me.SPONSORSHIP,
    meaning: "visa_sponsorship_required",
    test: (e) => /\bsponsorship\b|\bvisa\s+sponsor|\brequire\s+(?:a\s+)?visa\b|\bneed\s+(?:a\s+)?visa\b/.test(e)
  },
  {
    topic: "work_authorization",
    category: me.WORK_AUTHORIZATION,
    meaning: "work_authorization_status",
    test: (e) => /\bwork\s*authori[sz]ation\b|\bauthori[sz]ed\s*to\s*work\b|\bright\s*to\s*work\b|\beligible\s*to\s*work\b|\bpermitted\s*to\s*work\b/.test(e)
  },
  {
    topic: "expected_salary",
    category: me.SALARY,
    meaning: "expected_compensation",
    test: (e) => /\bexpected\s*(?:salary|ctc|compensation|pay|package|stipend)\b|\bdesired\s*(?:salary|ctc|compensation|pay|package)\b|\bsalary\s*expectation/.test(e)
  },
  {
    topic: "current_salary",
    category: me.SALARY,
    meaning: "current_compensation",
    test: (e) => /\bcurrent\s*(?:salary|ctc|compensation|pay|package|stipend)\b|\bpresent\s*(?:salary|ctc|compensation)\b/.test(e)
  },
  {
    topic: "notice_period",
    category: me.AVAILABILITY,
    meaning: "notice_period_duration",
    test: (e) => /\bnotice\s*period\b|\bhow\s+soon\s+can\s+you\s+(?:join|start)\b|\bjoining\s+(?:time|timeline|date)\b/.test(e)
  },
  {
    topic: "availability",
    category: me.AVAILABILITY,
    meaning: "start_date_availability",
    test: (e) => /\bavailable\s*to\s*start\b|\bavailability\b|\bearliest\s+start\s+date\b|\bpreferred\s+start\s+date\b/.test(e)
  },
  {
    topic: "relocation",
    category: me.RELOCATION,
    meaning: "willingness_to_relocate",
    test: (e) => /\brelocat/.test(e)
  },
  {
    topic: "current_company",
    category: me.EXPERIENCE,
    meaning: "current_employer_name",
    test: (e) => /\bcurrent\s*(?:company|employer|organi[sz]ation)\b|\bpresent\s*(?:company|employer)\b/.test(e)
  },
  {
    topic: "previous_company",
    category: me.EXPERIENCE,
    meaning: "previous_employer_name",
    test: (e) => /\b(?:previous|prior|last|former)\s*(?:company|employer|organi[sz]ation)\b/.test(e)
  },
  {
    topic: "years_experience",
    category: me.EXPERIENCE,
    meaning: "years_of_experience",
    test: (e) => /\byears?\s*(?:of\s*)?(?:relevant\s*|total\s*|professional\s*|work\s*)?experience\b|\btotal\s*experience\b|\bexperience\s+in\s+years\b/.test(e)
  },
  {
    topic: "why_hire_me",
    category: me.COMMON,
    meaning: "why_should_we_hire_you",
    test: (e) => /\bwhy\s+should\s+we\s+hire\b|\bwhy\s+hire\s+you\b/.test(e)
  },
  {
    topic: "tell_me_about_yourself",
    category: me.COMMON,
    meaning: "candidate_introduction",
    test: (e) => /\btell\s+(?:me|us)\s+about\s+yourself\b|\babout\s+yourself\b/.test(e)
  },
  {
    topic: "why_company",
    category: me.EMPLOYER_SPECIFIC,
    meaning: "motivation_for_company",
    test: (e) => /\bwhy\s+(?:do\s+you\s+want\s+to\s+(?:join|work)|this\s+company|interested\s+in\s+(?:our|this)\s+company)\b|\bwhat\s+excites\s+you\s+about\b/.test(e)
  },
  {
    topic: "role_suitability",
    category: me.EMPLOYER_SPECIFIC,
    meaning: "suitability_for_role",
    test: (e) => /\bwhat\s+makes\s+you\s+(?:suitable|unique|stand\s+out|a\s+good\s+fit|a\s+great\s+candidate|the\s+best)\b|\bgood\s+fit\b|\bwhy\s+this\s+role\b/.test(e)
  },
  {
    topic: "relevant_experience",
    category: me.EXPERIENCE,
    meaning: "relevant_experience_summary",
    test: (e) => /\brelevant\s+experience\b|\bwalk\s+(?:me|us)\s+through\s+(?:your|a)\b|\bdescribe\s+(?:your\s+)?experience\b/.test(e)
  },
  {
    topic: "projects_contributions",
    category: me.EXPERIENCE,
    meaning: "projects_and_contributions",
    test: (e) => /\bprojects?\b|\bcontributions?\b|\bdescribe\s+a\s+challenge\b/.test(e)
  },
  {
    topic: "strengths",
    category: me.COMMON,
    meaning: "key_strengths",
    test: (e) => /\bstrengths?\b|\bgreatest\s+strength\b/.test(e)
  },
  {
    topic: "weaknesses",
    category: me.COMMON,
    meaning: "areas_for_improvement",
    test: (e) => /\bweaknesses?\b|\barea\s+for\s+improvement\b/.test(e)
  },
  {
    topic: "technical_skills",
    category: me.SKILLS,
    meaning: "technical_skills_summary",
    test: (e) => /\bskills?\b|\btech\s*stack\b|\btechnologies\b|\bproficienc/.test(e)
  },
  {
    topic: "education",
    category: me.EDUCATION,
    meaning: "education_details",
    test: (e) => /\buniversity\b|\bcollege\b|\bdegree\b|\beducation\b|\bgpa\b|\bcgpa\b|\bgraduation\b/.test(e)
  },
  {
    topic: "links",
    category: me.LINKS,
    meaning: "professional_links",
    test: (e) => /\blinkedin\b|\bgithub\b|\bportfolio\b|\bwebsite\b/.test(e)
  }
];
function Un(e = "") {
  return String(e || "").toLowerCase().replace(/\s*\*+\s*$/g, "").replace(/[^a-z0-9+#.\s]/g, " ").replace(/\s+/g, " ").trim();
}
function kl(e = "") {
  const t = String(e || "").replace(/[_-]+/g, " ");
  for (const r of wl) {
    if (r.key === "india") {
      if (/\bindia\b|\bindian\b/i.test(t) || /\bIN\b/.test(t))
        return "india";
      continue;
    }
    if (r.regex.test(t))
      return r.key;
  }
  return "";
}
function Ll(e = "") {
  const t = String(e || "").replace(/[_]+/g, " ");
  for (const r of Il)
    if (r.regex.test(t))
      return r.key;
  return "";
}
function Fa(e = "", t = "") {
  const r = Un(e).replace(/[_-]+/g, " "), n = String(t || "").trim();
  let a = null;
  for (const l of Ol)
    if (l.test(r)) {
      a = l;
      break;
    }
  const i = (a == null ? void 0 : a.topic) || "general_question", c = (a == null ? void 0 : a.category) || me.COMMON;
  let f = (a == null ? void 0 : a.meaning) || "general_application_question";
  const s = kl(r), p = Ll(r);
  let o = "";
  if (i === "work_authorization" || i === "visa_sponsorship")
    o = s ? `country:${s}` : "country:unspecified", f = `${i}:${o}`;
  else if (i === "expected_salary")
    o = "salary:expected";
  else if (i === "current_salary")
    o = "salary:current";
  else if (i === "current_company")
    o = "employer:current";
  else if (i === "previous_company")
    o = "employer:previous";
  else if (i === "years_experience")
    o = p ? `tech:${p}` : "exp:total", f = p ? `years_experience:${p}` : "years_experience:total";
  else if (p)
    o = `tech:${p}`;
  else if (s)
    o = `country:${s}`;
  else if (n) {
    const l = /@\s*([^,\-|]+)$/i.exec(n);
    l != null && l[1] && (o = `company:${l[1].trim().toLowerCase().slice(0, 40)}`);
  }
  return {
    normalizedTopic: i,
    category: c,
    normalizedMeaning: f,
    contextKey: o,
    country: s,
    tech: p
  };
}
function xa(e = "") {
  const t = String(e || "").toLowerCase().replace(/\bc\+\+/g, "cpp").replace(/\bc#/g, "csharp").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  return new Set(
    t.split(" ").filter((r) => r.length >= 2 && !Nl.has(r))
  );
}
function Cl(e, t) {
  var a, i, c, f;
  if (!e || !t || e.normalizedTopic === "work_authorization" && t.normalizedTopic === "visa_sponsorship" || e.normalizedTopic === "visa_sponsorship" && t.normalizedTopic === "work_authorization" || e.normalizedTopic === "expected_salary" && t.normalizedTopic === "current_salary" || e.normalizedTopic === "current_salary" && t.normalizedTopic === "expected_salary" || e.normalizedTopic === "current_company" && t.normalizedTopic === "previous_company" || e.normalizedTopic === "previous_company" && t.normalizedTopic === "current_company")
    return !1;
  if (e.normalizedTopic === "work_authorization" || e.normalizedTopic === "visa_sponsorship" || t.normalizedTopic === "work_authorization" || t.normalizedTopic === "visa_sponsorship") {
    const s = e.country || ((a = e.contextKey) != null && a.startsWith("country:") && e.contextKey !== "country:unspecified" ? e.contextKey.slice(8) : ""), p = t.country || ((i = t.contextKey) != null && i.startsWith("country:") && t.contextKey !== "country:unspecified" ? t.contextKey.slice(8) : "");
    if (s !== p)
      return !1;
  } else if (e.country && t.country && e.country !== t.country)
    return !1;
  const r = e.tech || ((c = e.contextKey) != null && c.startsWith("tech:") ? e.contextKey.slice(5) : ""), n = t.tech || ((f = t.contextKey) != null && f.startsWith("tech:") ? t.contextKey.slice(5) : "");
  return !(r !== n && (e.normalizedTopic === "years_experience" || t.normalizedTopic === "years_experience" || r && n));
}
function Pl(e = "", t = [], { minScore: r = 0.72, allowTopicMatch: n = !1, limit: a = 5, isBlockedFn: i = null } = {}) {
  const c = Un(e);
  if (!c || c.length < 3) return [];
  if (typeof i == "function" && i(e)) return [];
  const f = Fa(e), s = xa(e), p = [];
  for (const o of Array.isArray(t) ? t : []) {
    const l = (o == null ? void 0 : o.questionText) || "", u = String((o == null ? void 0 : o.answerText) || "").trim();
    if (!l || !u || typeof i == "function" && i(l)) continue;
    const d = Un(l);
    if (!d) continue;
    const y = Fa(l, o.jobContextHint || "");
    if (o.normalizedTopic && o.normalizedTopic !== "general_question" && y.normalizedTopic === "general_question" && (y.normalizedTopic = o.normalizedTopic), o.contextKey && !y.contextKey && (y.contextKey = o.contextKey), !Cl(f, y))
      continue;
    if (d === c) {
      p.push({ entry: o, score: 1, exact: !0, semantics: y });
      continue;
    }
    if (f.normalizedTopic !== "general_question" && f.normalizedTopic === y.normalizedTopic && f.normalizedMeaning === y.normalizedMeaning && (f.contextKey || "") === (y.contextKey || "") && !(f.normalizedTopic === "projects_contributions" || f.normalizedTopic === "technical_skills" || f.normalizedTopic === "education" || f.normalizedTopic === "links")) {
      p.push({
        entry: o,
        score: n ? 0.94 : 0.92,
        exact: !1,
        semantics: y
      });
      continue;
    }
    const g = xa(l);
    if (s.size === 0 || g.size === 0) continue;
    let h = 0;
    for (const Y of s)
      g.has(Y) && (h += 1);
    if (h === 0) {
      n && f.normalizedTopic !== "general_question" && f.normalizedTopic === y.normalizedTopic && p.push({ entry: o, score: 0.76, exact: !1, semantics: y });
      continue;
    }
    const N = s.size + g.size - h, v = N > 0 ? h / N : 0, O = h / Math.min(s.size, g.size), S = f.normalizedTopic !== "general_question" && f.normalizedTopic === y.normalizedTopic ? 0.12 : 0, k = Math.max(
      v + S,
      h >= 2 && O >= 0.8 ? 0.88 : 0
    ), j = Math.min(0.97, Number(k.toFixed(3)));
    j >= r && p.push({ entry: o, score: j, exact: !1, semantics: y });
  }
  return p.sort((o, l) => l.score - o.score), p.slice(0, a);
}
const vl = "autofy_local_saved_answers_v1:", Rl = new RegExp(
  [
    "\\bpassword\\b",
    "\\bpasscode\\b",
    "\\botp\\b",
    "\\bverification\\s*code\\b",
    "\\bcvv\\b",
    "\\bcvc\\b",
    "\\bcredit\\s*card\\b",
    "\\bdebit\\s*card\\b",
    "\\bbank\\s*account\\b",
    "\\bssn\\b",
    "\\bsocial\\s*security\\b",
    "\\bsocial\\s*insurance\\b",
    "\\baadhaar\\b",
    "\\bpan\\s*(?:card|number|no|id)\\b",
    "\\bpassport\\b",
    "\\btax\\s*id\\b",
    "\\btin\\b",
    "\\bein\\b",
    "\\bsin\\b",
    "\\bbvn\\b",
    "\\bnin\\b",
    "\\bdate\\s*of\\s*birth\\b",
    "\\bdob\\b",
    "\\bgender\\b",
    "\\bsex\\b",
    "\\bsexual\\s*orientation\\b",
    "\\brace\\b",
    "\\bethnicity\\b",
    "\\bdisability\\b",
    "\\bveteran\\b",
    "\\beeo\\b",
    "\\bdemographic\\b",
    "\\bmarital\\s*status\\b",
    "\\bcriminal\\b",
    "\\bfelony\\b",
    "\\bconviction\\b",
    "\\bprivacy\\s*policy\\b",
    "\\bterms\\s*(?:and|&)\\s*conditions\\b",
    "\\bi\\s+agree\\b",
    "\\bi\\s+certify\\b"
  ].join("|"),
  "i"
);
function Ul(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Dl(e) {
  return `${vl}${String(e || "anon").trim()}`;
}
function Wr(e = "") {
  return Rl.test(String(e || ""));
}
async function Qo(e, { chromeApi: t = Ul() } = {}) {
  var r;
  if (!e || !((r = t == null ? void 0 : t.storage) != null && r.local)) return [];
  try {
    const n = Dl(e), a = await t.storage.local.get(n);
    return (Array.isArray(a == null ? void 0 : a[n]) ? a[n] : []).filter((c) => (c == null ? void 0 : c.questionText) && (c == null ? void 0 : c.answerText) && !Wr(c.questionText));
  } catch {
    return [];
  }
}
function Ml(e = "", t = []) {
  return Pl(e, t, {
    minScore: 0.72,
    allowTopicMatch: !1,
    limit: 1,
    isBlockedFn: Wr
  })[0] || null;
}
const Fl = [
  "971",
  // UAE
  "966",
  // Saudi Arabia
  "353",
  // Ireland
  "91",
  // India
  "44",
  // UK
  "61",
  // Australia
  "65",
  // Singapore
  "49",
  // Germany
  "33",
  // France
  "31",
  // Netherlands
  "81",
  // Japan
  "86",
  // China
  "55",
  // Brazil
  "52",
  // Mexico
  "1"
  // US / Canada
];
function ut(e = "") {
  const t = String(e || "").trim(), r = t.replace(/\D/g, ""), n = /^\s*\+/.test(t);
  if (!r)
    return { raw: t, digits: "", dialCode: "", nationalDigits: "", hasPlus: !1 };
  for (const a of Fl) {
    if (n && r.startsWith(a) && r.length >= a.length + 7)
      return {
        raw: t,
        digits: r,
        dialCode: a,
        nationalDigits: r.slice(a.length),
        hasPlus: !0
      };
    if (!n && a.length >= 2 && r.startsWith(a) && r.length === a.length + 10)
      return {
        raw: t,
        digits: r,
        dialCode: a,
        nationalDigits: r.slice(a.length),
        hasPlus: !1
      };
    if (!n && a === "1" && r.startsWith("1") && r.length === 11)
      return {
        raw: t,
        digits: r,
        dialCode: "1",
        nationalDigits: r.slice(1),
        hasPlus: !1
      };
  }
  return {
    raw: t,
    digits: r,
    dialCode: "",
    nationalDigits: r,
    hasPlus: n
  };
}
function xl(e) {
  var n;
  const t = (n = e == null ? void 0 : e.getAttribute) == null ? void 0 : n.call(e, "maxlength"), r = t != null ? Number(t) : Number(e == null ? void 0 : e.maxLength);
  return Number.isInteger(r) && r > 0 ? r : null;
}
function Gl(e) {
  var r;
  const t = String(((r = e == null ? void 0 : e.getAttribute) == null ? void 0 : r.call(e, "pattern")) || (e == null ? void 0 : e.pattern) || "");
  return t ? /^(?:\^)?(?:\[0-9\]|\\d)(?:\{\d+(?:,\d*)?\}|\+)(?:\$)?$/.test(t.trim()) : !1;
}
function Zo(e, t, { hasCountryCodeSibling: r = !1 } = {}) {
  var f;
  const n = ut(e);
  if (!n.raw) return "";
  const a = xl(t), i = String(((f = t == null ? void 0 : t.getAttribute) == null ? void 0 : f.call(t, "inputmode")) || "").toLowerCase(), c = Gl(t) || i === "numeric";
  if (r && n.nationalDigits)
    return n.nationalDigits;
  if (a !== null && n.raw.length > a) {
    if (n.nationalDigits && n.nationalDigits.length <= a)
      return n.nationalDigits;
    if (n.digits && n.digits.length <= a)
      return n.digits;
  }
  return a === 10 && n.nationalDigits.length === 10 ? n.nationalDigits : c ? n.nationalDigits.length === 10 ? n.nationalDigits : n.digits : n.raw;
}
function jl(e, t = null) {
  if (!(t != null && t.hasSibling))
    return { ok: !0, verifiable: !0, matchedDialCode: "" };
  const r = String(t.dialCode || "").replace(/\D/g, ""), n = ut(e).dialCode;
  return r ? n ? r !== n ? {
    ok: !1,
    verifiable: !1,
    reason: `Country-code selector is set to +${r}, which does not match your saved phone number (+${n}). Select the matching country code manually.`
  } : { ok: !0, verifiable: !0, matchedDialCode: r } : {
    ok: !1,
    verifiable: !1,
    reason: `Separate country-code selector (+${r}) is present, but your saved phone number has no country code to verify against it. Fill manually.`
  } : {
    ok: !1,
    verifiable: !1,
    reason: "Separate country-code selector is present and its selected value could not be verified. Confirm the country code and phone number manually."
  };
}
function Ga(e, t, r = null) {
  const n = String(e ?? "").trim(), a = String(t ?? "").trim();
  if (!n || !a)
    return { match: !1, normalizedMatch: !1, countryMismatch: !1 };
  if (r != null && r.hasSibling) {
    const f = jl(a, r);
    if (!f.ok)
      return {
        match: !1,
        normalizedMatch: !1,
        countryMismatch: !0,
        reason: f.reason
      };
  }
  if (n.toLowerCase() === a.toLowerCase())
    return { match: !0, normalizedMatch: !1, countryMismatch: !1 };
  const i = ut(n), c = ut(a);
  return !i.digits || !c.digits ? { match: !1, normalizedMatch: !1, countryMismatch: !1 } : i.digits === c.digits ? { match: !0, normalizedMatch: !0, countryMismatch: !1 } : c.nationalDigits.length >= 7 && i.nationalDigits === c.nationalDigits && (!i.dialCode || !c.dialCode || i.dialCode === c.dialCode) ? { match: !0, normalizedMatch: !0, countryMismatch: !1 } : { match: !1, normalizedMatch: !1, countryMismatch: !1 };
}
function de(e, t = 500) {
  return String(e || "").trim().slice(0, t);
}
function ei(e) {
  const t = de(e, 120).replace(/\s+/g, " ");
  if (!t)
    return { fullName: "", firstName: "", middleName: "", lastName: "" };
  const r = t.split(" ").filter(Boolean);
  return r.length === 1 ? { fullName: t, firstName: "", middleName: "", lastName: "" } : r.length === 2 ? {
    fullName: t,
    firstName: r[0],
    middleName: "",
    lastName: r[1]
  } : r.length === 3 ? {
    fullName: t,
    firstName: r[0],
    middleName: r[1],
    lastName: r[2]
  } : {
    fullName: t,
    firstName: r[0],
    middleName: "",
    lastName: r[r.length - 1]
  };
}
function Bl(e) {
  var n;
  const t = /* @__PURE__ */ new Set(), r = [];
  for (const a of ko)
    for (const i of ((n = e == null ? void 0 : e.skills) == null ? void 0 : n[a]) || []) {
      const c = de(i, 80);
      if (!c) continue;
      const f = c.toLowerCase();
      t.has(f) || (t.add(f), r.push(c));
    }
  return r;
}
function $l(e = []) {
  const t = e[0];
  return t ? [t.degree, t.field, t.institution].filter(Boolean).join(", ").trim() : "";
}
function Vl(e = []) {
  return e.map((t) => {
    const r = [t.degree, t.field, t.institution].filter(Boolean).join(", "), n = [t.startYear, t.endYear].filter(Boolean).join("–");
    return [r, n, t.grade].filter(Boolean).join(" | ");
  }).filter(Boolean).join(`
`);
}
function Yl(e = [], t = []) {
  return [...e || [], ...t || []].map((n) => {
    const a = [n.jobTitle, n.company].filter(Boolean).join(" at "), i = [n.startDate, n.current ? "Present" : n.endDate].filter(Boolean).join(" – "), c = Array.isArray(n.responsibilities) ? n.responsibilities.join("; ") : "";
    return [a, i, c].filter(Boolean).join(" — ");
  }).filter(Boolean).join(`
`);
}
function Kl(e = []) {
  return e.map((t) => [t.name, t.description].filter(Boolean).join(" — ")).filter(Boolean).join(`
`);
}
function zl(e = []) {
  return e.map((t) => [t.name, t.issuer, t.date].filter(Boolean).join(" — ")).filter(Boolean).join(`
`);
}
function ql(e = []) {
  return e.map((t) => [t.title, t.description].filter(Boolean).join(" — ")).filter(Boolean).join(`
`);
}
function Hl(e = []) {
  return e.map((t) => [t.name, t.proficiency].filter(Boolean).join(" (") + (t.proficiency ? ")" : "")).filter((t) => t && t !== ")").join(", ");
}
const Wl = /* @__PURE__ */ new Set([
  // US states + DC
  "al",
  "ak",
  "az",
  "ar",
  "ca",
  "co",
  "ct",
  "de",
  "dc",
  "fl",
  "ga",
  "hi",
  "id",
  "il",
  "in",
  "ia",
  "ks",
  "ky",
  "la",
  "me",
  "md",
  "ma",
  "mi",
  "mn",
  "ms",
  "mo",
  "mt",
  "ne",
  "nv",
  "nh",
  "nj",
  "nm",
  "ny",
  "nc",
  "nd",
  "oh",
  "ok",
  "or",
  "pa",
  "ri",
  "sc",
  "sd",
  "tn",
  "tx",
  "ut",
  "vt",
  "va",
  "wa",
  "wv",
  "wi",
  "wy",
  // Canadian provinces/territories
  "ab",
  "bc",
  "mb",
  "nb",
  "nl",
  "ns",
  "nt",
  "nu",
  "on",
  "pe",
  "qc",
  "sk",
  "yt",
  // Common Indian state/UT abbreviations (excluding ambiguous 'in' when country is explicit)
  "ap",
  "cg",
  "dl",
  "gj",
  "hr",
  "jh",
  "ka",
  "kl",
  "mh",
  "mp",
  "od",
  "pb",
  "rj",
  "tg",
  "ts",
  "uk",
  "up",
  "wb"
]), Jl = /* @__PURE__ */ new Set([
  // US states
  "alabama",
  "alaska",
  "arizona",
  "arkansas",
  "california",
  "colorado",
  "connecticut",
  "delaware",
  "florida",
  "georgia",
  "hawaii",
  "idaho",
  "illinois",
  "indiana",
  "iowa",
  "kansas",
  "kentucky",
  "louisiana",
  "maine",
  "maryland",
  "massachusetts",
  "michigan",
  "minnesota",
  "mississippi",
  "missouri",
  "montana",
  "nebraska",
  "nevada",
  "new hampshire",
  "new jersey",
  "new mexico",
  "new york",
  "north carolina",
  "north dakota",
  "ohio",
  "oklahoma",
  "oregon",
  "pennsylvania",
  "rhode island",
  "south carolina",
  "south dakota",
  "tennessee",
  "texas",
  "utah",
  "vermont",
  "virginia",
  "washington",
  "west virginia",
  "wisconsin",
  "wyoming",
  "district of columbia",
  // Canadian provinces
  "alberta",
  "british columbia",
  "manitoba",
  "new brunswick",
  "newfoundland and labrador",
  "nova scotia",
  "ontario",
  "prince edward island",
  "quebec",
  "saskatchewan",
  // Indian states & UTs
  "andhra pradesh",
  "arunachal pradesh",
  "assam",
  "bihar",
  "chhattisgarh",
  "delhi",
  "new delhi",
  "goa",
  "gujarat",
  "haryana",
  "himachal pradesh",
  "jharkhand",
  "karnataka",
  "kerala",
  "madhya pradesh",
  "maharashtra",
  "manipur",
  "meghalaya",
  "mizoram",
  "nagaland",
  "odisha",
  "punjab",
  "rajasthan",
  "sikkim",
  "tamil nadu",
  "telangana",
  "tripura",
  "uttar pradesh",
  "uttarakhand",
  "west bengal"
]), Xl = /* @__PURE__ */ new Set(["in", "uk", "us", "au", "de", "fr", "nl"]);
function Ql(e) {
  const t = String(e || "").trim().toLowerCase().replace(/\./g, "");
  return !t || Xl.has(t) ? !1 : Wl.has(t) || Jl.has(t);
}
const Zl = /* @__PURE__ */ new Set([
  "us",
  "usa",
  "u.s.",
  "u.s.a.",
  "united states",
  "united states of america",
  "uk",
  "gb",
  "gbr",
  "united kingdom",
  "great britain",
  "england",
  "scotland",
  "wales",
  "india",
  "ind",
  "canada",
  "can",
  "australia",
  "aus",
  "germany",
  "deu",
  "france",
  "fra",
  "singapore",
  "sg",
  "sgp",
  "ireland",
  "netherlands",
  "spain",
  "italy",
  "japan",
  "china",
  "brazil",
  "mexico",
  "uae",
  "united arab emirates",
  "remote"
]);
function ec(e) {
  const t = de(e, 160);
  if (!t)
    return { full: "", city: "", state: "", country: "" };
  const r = t.split(",").map((n) => n.trim()).filter(Boolean);
  if (r.length === 1)
    return { full: t, city: "", state: "", country: "" };
  if (r.length === 2) {
    const n = r[1].toLowerCase();
    return Zl.has(n) ? { full: t, city: r[0], state: "", country: r[1] } : Ql(r[1]) ? { full: t, city: r[0], state: r[1], country: "" } : { full: t, city: r[0], state: "", country: r[1] };
  }
  return {
    full: t,
    city: r[0],
    state: r[1],
    country: r[2]
  };
}
function tc(e) {
  var l, u, d, y, g, h, N, v, O, S, k;
  const t = e || {}, r = ei((l = t.personal) == null ? void 0 : l.fullName), n = ec((u = t.personal) == null ? void 0 : u.location), a = Bl(t), i = ((d = t.education) == null ? void 0 : d[0]) || {}, c = Array.isArray(t.experience) ? t.experience : [], f = c.find((j) => j && j.current === !0) || null, s = c.find((j) => j && j.current !== !0 && j !== f) || null, p = f || c[0] || {}, o = ((y = t.internships) == null ? void 0 : y[0]) || {};
  return {
    fullName: r.fullName,
    firstName: r.firstName,
    middleName: r.middleName,
    lastName: r.lastName,
    headline: de(((g = t.personal) == null ? void 0 : g.headline) || t.headline, 180),
    email: de((h = t.personal) == null ? void 0 : h.email, 254),
    phone: de((N = t.personal) == null ? void 0 : N.phone, 40),
    location: n.full,
    city: n.city,
    state: n.state,
    country: n.country,
    linkedin: de((v = t.links) == null ? void 0 : v.linkedin, 300),
    github: de((O = t.links) == null ? void 0 : O.github, 300),
    portfolio: de(
      ((S = t.links) == null ? void 0 : S.portfolio) || ((k = t.links) == null ? void 0 : k.otherWebsite),
      300
    ),
    summary: de(t.summary, 2500),
    skillsList: a,
    skillsText: a.join(", "),
    educationInstitution: de(i.institution, 200),
    educationDegree: de(i.degree, 160),
    educationField: de(i.field, 160),
    educationStartYear: de(i.startYear, 16),
    educationEndYear: de(i.endYear, 16),
    educationGrade: de(i.grade, 40),
    educationSummary: $l(t.education),
    educationAll: Vl(t.education),
    currentCompany: de(f == null ? void 0 : f.company, 200),
    currentTitle: de(f == null ? void 0 : f.jobTitle, 160),
    previousCompany: de(s == null ? void 0 : s.company, 200),
    previousTitle: de(s == null ? void 0 : s.jobTitle, 160),
    latestExperienceCompany: de(p.company, 200),
    latestExperienceTitle: de(p.jobTitle, 160),
    experienceAll: Yl(t.experience, t.internships),
    internshipCompany: de(o.company, 200),
    internshipTitle: de(o.jobTitle, 160),
    projectsAll: Kl(t.projects),
    certificationsAll: zl(t.certifications),
    achievementsAll: ql(t.achievements),
    languagesText: Hl(t.languages)
  };
}
const Tt = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, Bt = /^(?:https?:\/\/|www\.)[^\s]+$|^[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S*$/i, rc = /^[\d\s()+.\-xext]+$/i, ja = /^-?\d+(?:\.\d+)?$/, nc = /^\d+(?:\.\d{1,2})?(?:\s*(?:years?|yrs?|\+))?$/i, ac = /\b(?:i\s+am|i'm|my\s+name|motivated|passionate|seeking\s+(?:a|an|to)|to\s+leverage|results[- ]driven|dedicated\s+(?:and|software|developer|engineer|professional)|detail[- ]oriented|strong\s+background\s+in|looking\s+for\s+an?\s+opportunity|career\s+objective|enthusiastic\s+(?:about|graduate|developer))\b/i, oc = /^[A-Za-z][A-Za-z.'-]*(?:\s+[A-Za-z][A-Za-z.'-]*)+$/;
function ic(e = {}) {
  return [e.label, e.name, e.id].filter(Boolean).join(" ").replace(/[_-]+/g, " ").toLowerCase().trim();
}
function sc(e = {}, t = "") {
  const r = String(t || "").trim();
  if (r === "personal.email") return "email";
  if (r === "personal.phone") return "phone";
  if (r === "personal.firstName") return "firstName";
  if (r === "personal.middleName") return "middleName";
  if (r === "personal.lastName") return "lastName";
  if (r === "personal.fullName") return "fullName";
  if (r === "links.linkedin" || r === "links.github" || r === "links.portfolio") return "url";
  if (r === "skills") return "skills";
  if (r === "personal.location" || r === "personal.location.city" || r === "personal.location.state" || r === "personal.location.country" || r === "personal.preferredLocation")
    return "location";
  if (r === "experience.currentTitle" || r === "experience.previousTitle") return "designation";
  if (r === "experience.years") return "experienceYears";
  const n = String(e.type || "").trim().toLowerCase(), a = ic(e);
  if (n === "email") return "email";
  if (n === "tel") return "phone";
  if (n === "url") return "url";
  if (n === "date") return "date";
  if (n === "select" || n === "custom-select" || n === "radio" || n === "radio-group" || n === "checkbox" || n === "checkbox-group" || n === "file")
    return "general";
  if (/\be[\s-]*mail(?:\s*address|\s*id)?\b/.test(a) && !/\bconfirm\b/.test(a))
    return "email";
  if (/\b(?:phone|mobile|telephone|whatsapp|contact\s*(?:number|no\.?)|ph\.?\s*no\.?)\b/.test(a) && !/\bcountry\s*code\b|\bdial\s*code\b/.test(a))
    return "phone";
  if (!/\b(?:company|employer|organi[sz]ation|university|school|college|institution|project|file|user\s*name|username|handle|pronunciation|domain|host|bank)\b/.test(
    a
  )) {
    if (/\bfirst\s*name\b|\bgiven\s*name\b|\bfname\b/.test(a)) return "firstName";
    if (/\bmiddle\s*name\b|\bmname\b/.test(a)) return "middleName";
    if (/\blast\s*name\b|\bsurname\b|\bfamily\s*name\b|\blname\b/.test(a)) return "lastName";
    if (/\bfull\s*name\b|\bcandidate\s*name\b|\bapplicant\s*name\b|\byour\s*name\b|^name\b/.test(a))
      return "fullName";
  }
  return /\b(?:experience\s+in\s+years?|years?\s+of\s+(?:relevant\s+|total\s+|work\s+)?experience|total\s+(?:work\s+)?experience|relevant\s+experience)\b/.test(
    a
  ) && !/\b(?:describe|explain|detail|summary|tell\s+us)\b/.test(a) ? "experienceYears" : /\b(?:key\s*skills?|technical\s*skills?|skill\s*set|primary\s*skills?|core\s*skills?|skills?|tech\s*stack|technologies)\b/.test(
    a
  ) && !/\b(?:describe|explain|why|how|tell\s+us|rate|proficiency\s+level)\b/.test(a) ? "skills" : /\b(?:current\s*location|preferred\s*location|desired\s*location|location|city|state|province|country|current\s*address)\b/.test(
    a
  ) && !/\b(?:relocat|willing\s+to\s+work\s+abroad|remote)\b/.test(a) ? "location" : /\b(?:current|present|previous|prior|last|former)\s*(?:job\s*title|role|position|designation)\b/.test(
    a
  ) ? "designation" : /\b(?:linkedin|github|portfolio|website|project\s*(?:url|link)|demo\s*(?:url|link))\b/.test(a) ? "url" : n === "number" ? "number" : "general";
}
function Et(e = "") {
  const t = String(e || "").trim();
  if (!t || t.includes("@") || !rc.test(t)) return !1;
  const r = t.replace(/\D/g, "");
  return r.length >= 7 && r.length <= 15;
}
function Ba(e = "") {
  const t = String(e || "").trim();
  if (!t) return !1;
  if (t.length > 60 && ac.test(t) || t.split(/[.!?]\s+/).map((a) => a.trim()).filter((a) => a.length >= 15).length >= 2 && t.length > 100)
    return !0;
  const n = t.split(/[,;\n|•]+/).map((a) => a.trim()).filter(Boolean);
  return !!(n.length === 1 && t.length > 60 && t.split(/\s+/).length >= 8 || n.some((a) => a.length > 70 && a.split(/\s+/).length >= 9));
}
function Dn({ field: e = {}, value: t = "", matchSource: r = "" } = {}) {
  const n = String(t ?? "").trim(), a = sc(e, r), i = String(e.type || "").trim().toLowerCase();
  if (!n)
    return { valid: !1, normalizedValue: "", reason: "Value is empty.", kind: a };
  if (a === "email")
    return Tt.test(n) ? { valid: !0, normalizedValue: n, reason: "", kind: a } : {
      valid: !1,
      normalizedValue: "",
      reason: "Value is not a valid email address and was blocked from this Email field.",
      kind: a
    };
  if (a === "phone")
    return Et(n) ? { valid: !0, normalizedValue: n, reason: "", kind: a } : {
      valid: !1,
      normalizedValue: "",
      reason: "Value is not a valid phone number and was blocked from this Phone/Mobile field.",
      kind: a
    };
  if (a === "firstName" || a === "lastName" || a === "middleName") {
    if (Tt.test(n) || n.includes("@"))
      return {
        valid: !1,
        normalizedValue: "",
        reason: "Email address cannot be assigned to a Name field.",
        kind: a
      };
    if (Bt.test(n) || Et(n) || /^\d+$/.test(n))
      return {
        valid: !1,
        normalizedValue: "",
        reason: "Value is not a valid person name.",
        kind: a
      };
    if (n.length > 60)
      return {
        valid: !1,
        normalizedValue: "",
        reason: "Value is too long for a single Name part field.",
        kind: a
      };
    if (/\s/.test(n)) {
      if (oc.test(n)) {
        const c = ei(n), f = a === "firstName" ? c.firstName : a === "lastName" ? c.lastName : c.middleName;
        if (f)
          return { valid: !0, normalizedValue: f, reason: "", kind: a };
      }
      return {
        valid: !1,
        normalizedValue: "",
        reason: "Multi-word value cannot be safely assigned to a single Name part field.",
        kind: a
      };
    }
    return { valid: !0, normalizedValue: n, reason: "", kind: a };
  }
  return a === "fullName" ? Tt.test(n) || n.includes("@") || Bt.test(n) || Et(n) ? {
    valid: !1,
    normalizedValue: "",
    reason: "Value is not a valid full name.",
    kind: a
  } : n.length > 100 || /\d{4,}/.test(n) ? {
    valid: !1,
    normalizedValue: "",
    reason: "Value is not a valid full name.",
    kind: a
  } : { valid: !0, normalizedValue: n, reason: "", kind: a } : a === "url" ? Tt.test(n) || Et(n) || !Bt.test(n) ? {
    valid: !1,
    normalizedValue: "",
    reason: "Value is not a valid URL and was blocked from this link field.",
    kind: a
  } : { valid: !0, normalizedValue: n, reason: "", kind: a } : a === "experienceYears" ? (i === "number" ? ja.test(n) : nc.test(n)) ? { valid: !0, normalizedValue: n, reason: "", kind: a } : {
    valid: !1,
    normalizedValue: "",
    reason: "Experience in Years requires a numeric value.",
    kind: a
  } : a === "skills" ? Tt.test(n) || Et(n) || Bt.test(n) ? {
    valid: !1,
    normalizedValue: "",
    reason: "Value is not valid for a Skills field.",
    kind: a
  } : Ba(n) ? {
    valid: !1,
    normalizedValue: "",
    reason: "Long profile description blocked from Skills field — only individual skills are allowed.",
    kind: a
  } : { valid: !0, normalizedValue: n, reason: "", kind: a } : a === "location" ? Tt.test(n) || n.includes("@") || Bt.test(n) || Et(n) ? {
    valid: !1,
    normalizedValue: "",
    reason: "Value is not a valid location.",
    kind: a
  } : n.length > 200 ? {
    valid: !1,
    normalizedValue: "",
    reason: "Value is too long for a Location field.",
    kind: a
  } : { valid: !0, normalizedValue: n, reason: "", kind: a } : a === "designation" ? Tt.test(n) || n.includes("@") || Bt.test(n) || Et(n) || Ba(n) ? {
    valid: !1,
    normalizedValue: "",
    reason: "Value is not a valid job designation/title.",
    kind: a
  } : { valid: !0, normalizedValue: n, reason: "", kind: a } : a === "number" ? ja.test(n) ? { valid: !0, normalizedValue: n, reason: "", kind: a } : {
    valid: !1,
    normalizedValue: "",
    reason: "Value is not valid for a numeric field.",
    kind: a
  } : a === "date" && i === "date" && !/^\d{4}-\d{2}-\d{2}/.test(n) ? {
    valid: !1,
    normalizedValue: "",
    reason: "Date field requires an unambiguous YYYY-MM-DD value.",
    kind: a
  } : { valid: !0, normalizedValue: n, reason: "", kind: a };
}
const lc = /* @__PURE__ */ new Set([
  "the",
  "and",
  "for",
  "with",
  "your",
  "you",
  "this",
  "that",
  "are",
  "our",
  "about",
  "what",
  "why",
  "how",
  "please",
  "enter",
  "provide",
  "share",
  "write",
  "select",
  "choose",
  "give",
  "have",
  "from",
  "into",
  "would",
  "will",
  "can",
  "does",
  "here",
  "tell",
  "describe",
  "explain",
  "list",
  "is",
  "was",
  "were",
  "do",
  "did",
  "my",
  "in",
  "on",
  "at",
  "to",
  "of",
  "as",
  "an",
  "many"
]), cc = /\b(?:full\s+address|street\s+address|street|complete\s+address|permanent\s+address|current\s+address|mailing\s+address|residential\s+address|postal\s+address|home\s+address|address\s+line)\b/i, uc = /\b(?:city|state|based|located|location|hometown|reside|live|region)\b/i, dc = /\[(?:JOB_TITLE|COMPANY|COMPANY_NAME|RELEVANT_SKILLS|SKILLS|PROJECT|NAME|ROLE|DATE|URL)\]/i, lt = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
], $a = [
  "bachelor of technology",
  "b.tech",
  "b.tech.",
  "btech",
  "b tech",
  "bachelor's degree",
  "bachelors degree",
  "bachelor degree",
  "undergraduate"
];
function Mn(e = "") {
  return String(e || "").toLowerCase().replace(/[_/\\]+/g, " ").replace(/[^a-z0-9.+#\s-]/g, " ").replace(/\s+/g, " ").trim();
}
function Va(e = "") {
  return new Set(
    Mn(e).split(" ").filter((t) => t.length >= 2 && !lc.has(t))
  );
}
function fc(e = "", t = "") {
  const r = Mn(e), n = Mn(t);
  if (!r || !n) return 0;
  if (r === n) return 1;
  const a = Va(r), i = Va(n);
  if (a.size === 0 || i.size === 0) return 0;
  let c = 0;
  for (const s of a)
    i.has(s) && (c += 1);
  if (c === 0) return 0;
  const f = c / (a.size + i.size - c);
  if (f === 1) return 0.96;
  if ((r.includes(n) || n.includes(r)) && f >= 0.72) {
    const s = Math.min(r.length, n.length) / Math.max(r.length, n.length);
    if (s >= 0.55) return Math.max(0.82, s);
  }
  return f;
}
function ur(e = "") {
  return dc.test(String(e || ""));
}
function pc(e = "", t = 0) {
  const r = String(e || "").trim();
  if (!t || t <= 0 || r.length <= t) return r;
  const n = r.slice(0, t), a = Math.max(n.lastIndexOf(". "), n.lastIndexOf("! "), n.lastIndexOf("? "));
  if (a >= Math.floor(t * 0.55))
    return n.slice(0, a + 1).trim();
  const i = n.lastIndexOf(" ");
  return i >= Math.floor(t * 0.6) ? n.slice(0, i).trim() : n.trim();
}
function ti(e = "") {
  const t = String(e || "").trim();
  if (!t) return null;
  const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (r) {
    const f = Number(r[2]) - 1;
    return {
      year: r[1],
      month: r[2],
      day: r[3],
      monthName: lt[f] || ""
    };
  }
  const n = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(t);
  if (n) {
    const f = lt.findIndex((s) => s.toLowerCase().startsWith(n[2].toLowerCase().slice(0, 3)));
    if (f >= 0)
      return {
        year: n[3],
        month: String(f + 1).padStart(2, "0"),
        day: String(n[1]).padStart(2, "0"),
        monthName: lt[f]
      };
  }
  const a = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(t);
  if (a) {
    const f = Number(a[1]), s = Number(a[2]), p = f > 12 ? a[1] : s > 12 ? a[2] : a[1], o = f > 12 ? a[2] : s > 12 ? a[1] : a[2], l = Number(o) - 1;
    return {
      year: a[3],
      month: o,
      day: p,
      monthName: lt[l] || ""
    };
  }
  const i = /^(19|20)\d{2}$/.exec(t);
  if (i)
    return { year: i[0], month: "", day: "", monthName: "" };
  const c = lt.findIndex((f) => {
    const s = f.toLowerCase(), p = t.toLowerCase().replace(/\.$/, "");
    return p === s || p === s.slice(0, 3) || f === "September" && p === "sept";
  });
  return c >= 0 ? {
    year: "",
    month: String(c + 1).padStart(2, "0"),
    day: "",
    monthName: lt[c]
  } : null;
}
function ri(e = "", t = {}) {
  const r = ti(e);
  if (!r) return String(e || "").trim();
  const n = `${t.label || ""} ${t.name || ""} ${t.placeholder || ""}`.toLowerCase();
  return t.type === "date" && r.year && r.month && r.day ? `${r.year}-${r.month}-${r.day}` : /\b(?:year|passing\s*year|grad\s*year)\b/.test(n) && !/\bdate\b/.test(n) ? r.year : /\bmonth\b/.test(n) && !/\b(?:year|date|day)\b/.test(n) ? r.monthName || r.month : /\bmm\s*\/\s*dd\s*\/\s*yyyy\b/.test(n) && r.month && r.day ? `${r.month}/${r.day}/${r.year}` : /\byyyy\s*-\s*mm\s*-\s*dd\b/.test(n) && r.month && r.day ? `${r.year}-${r.month}-${r.day}` : /\bdd\s*-\s*mm\s*-\s*yyyy\b/.test(n) && r.month && r.day ? `${r.day}-${r.month}-${r.year}` : /\bdd\s*\/\s*mm\s*\/\s*yyyy\b/.test(n) && r.month && r.day ? `${r.day}/${r.month}/${r.year}` : r.day && r.month && r.year ? `${r.day}/${r.month}/${r.year}` : r.year || String(e || "").trim();
}
function bc(e = [], t = {}) {
  const r = e.map((u) => String((u == null ? void 0 : u.answerText) || u || "").trim()).filter(Boolean);
  if (r.length === 0) return "";
  const n = Number(t.maxLength || t.maxlength || 0), a = r.map((u) => ({ raw: u, digits: u.replace(/\D/g, "") })), i = a.find((u) => u.digits.length === 10), c = r.find((u) => /^\+\d+$/.test(u)), f = r.find((u) => /^\+\d+\s+\d+$/.test(u)), s = a.find((u) => /^\d{11,15}$/.test(u.raw)), p = {
    maxLength: n > 0 ? n : -1,
    pattern: t.pattern || "",
    getAttribute(u) {
      return u === "maxlength" ? n > 0 ? String(n) : null : u === "inputmode" ? t.inputMode || "" : u === "pattern" ? t.pattern || "" : null;
    }
  };
  let o = "";
  t.hasCountryCodeSibling || n === 10 || n > 0 && n < 14 || t.inputMode === "numeric" ? o = (i == null ? void 0 : i.raw) || ut(f || r[0]).nationalDigits || "" : t.type === "tel" && f && (!n || f.length <= n) ? o = f : o = f || c || (i == null ? void 0 : i.raw) || (s == null ? void 0 : s.raw) || r[0];
  const l = Zo(o, p, {
    hasCountryCodeSibling: !!t.hasCountryCodeSibling
  });
  return n > 0 && l.length > n ? "" : l;
}
const yc = [
  ["male", "man"],
  ["female", "woman"],
  ["non-binary", "nonbinary", "non binary"],
  ["prefer not to say", "decline to answer", "decline to self-identify"]
];
function ra(e = {}) {
  return (Array.isArray(e.options) ? e.options : []).filter((r) => !(r && typeof r == "object" && r.disabled === !0)).map((r) => typeof r == "string" ? r : (r == null ? void 0 : r.label) || (r == null ? void 0 : r.text) || (r == null ? void 0 : r.value) || "").map((r) => String(r || "").trim()).filter(Boolean);
}
function Ya(e = "") {
  return String(e || "").trim().toLowerCase().replace(/[.,()]+/g, "").replace(/\s+/g, " ");
}
function mc(e = "", t = "") {
  return e === "yes" ? /^yes(?:[,:;\s-]|$)/i.test(t) : e === "no" ? /^no(?:[,:;\s-]|$)/i.test(t) : !1;
}
function gr(e = "", t = {}) {
  const r = ra(t);
  if (r.length === 0) return e;
  const n = String(e || "").trim().toLowerCase();
  if (!n) return "";
  const a = r.find((s) => s.toLowerCase() === n);
  if (a) return a;
  const i = Ya(n);
  for (const s of yc)
    if (s.includes(i)) {
      const p = r.filter((o) => s.includes(Ya(o)));
      if (p.length === 1) return p[0];
    }
  if (n === "yes" || n === "no") {
    const s = r.filter((p) => mc(n, p.toLowerCase()));
    if (s.length === 1) return s[0];
  }
  const c = lt.findIndex((s) => {
    const p = s.toLowerCase(), o = n.replace(/\.$/, "");
    return o === p || o === p.slice(0, 3) || s === "September" && o === "sept";
  });
  if (c >= 0) {
    const s = lt[c].toLowerCase(), p = s.slice(0, 3), o = r.find((l) => {
      const u = l.toLowerCase().replace(/\.$/, "").trim();
      return u === s || u === p || s === "september" && u === "sept";
    });
    if (o) return o;
  }
  if ($a.some((s) => n.includes(s)))
    for (const s of $a) {
      const p = r.find((o) => o.toLowerCase() === s || o.toLowerCase().includes(s));
      if (p) return p;
    }
  const f = r.filter((s) => {
    const p = s.toLowerCase();
    return p.startsWith(`${n} `) || p.includes(`(${n})`);
  });
  return f.length === 1 ? f[0] : "";
}
function gc(e = "", t = {}) {
  const r = ra(t);
  if (r.length === 0) return "";
  const n = String(e || "").split(/[,;\n|•]+/).map((c) => c.trim()).filter(Boolean);
  if (n.length === 0) return "";
  const a = [], i = /* @__PURE__ */ new Set();
  for (const c of n) {
    const f = gr(c, { ...t, options: r });
    f && !i.has(f.toLowerCase()) && (i.add(f.toLowerCase()), a.push(f));
  }
  return a.join(", ");
}
function hc(e = "", t = {}) {
  const r = [], n = (i) => {
    const c = String(i || "").trim();
    c && !r.includes(c) && r.push(c);
  };
  n(ri(e, t));
  const a = ti(e);
  if (a) {
    const i = `${t.label || ""} ${t.name || ""} ${t.placeholder || ""}`.toLowerCase(), c = /\bmonth\b/.test(i) && !/\b(?:year|date|day)\b/.test(i);
    if (/\b(?:year|passing\s*year|grad\s*year)\b/.test(i) && !/\bdate\b/.test(i) && a.year)
      return n(a.year), r;
    if (c && a.monthName || a.monthName && !a.day && !a.year)
      return n(a.monthName), n(a.monthName.slice(0, 3)), a.month && (n(a.month), n(String(Number(a.month)))), r;
    a.day && a.month && a.year ? (n(`${a.year}-${a.month}-${a.day}`), n(`${a.day}/${a.month}/${a.year}`), n(`${a.day}-${a.month}-${a.year}`), n(`${a.month}/${a.day}/${a.year}`), n(`${Number(a.day)} ${a.monthName} ${a.year}`), n(`${Number(a.day)} ${a.monthName.slice(0, 3)} ${a.year}`)) : a.year && n(a.year);
  }
  return n(e), r;
}
function _c(e = [], t = {}) {
  const r = ra(t);
  if (r.length === 0) return "";
  const n = /* @__PURE__ */ new Set();
  for (const i of e) {
    const c = String((i == null ? void 0 : i.answerText) || i || "").split(/[,;|•]+/);
    for (const f of c) {
      const s = f.trim().toLowerCase();
      s && s.length >= 2 && (n.add(s), s.endsWith(".js") && n.add(s.slice(0, -3)));
    }
  }
  const a = [];
  for (const i of r) {
    const c = i.trim().toLowerCase(), f = c.endsWith(".js") ? c.slice(0, -3) : c;
    (n.has(c) || n.has(f)) && a.push(i);
  }
  return a.join(", ");
}
function Dr({
  field: e,
  librarySnapshot: t = null,
  jobContext: r = {}
} = {}) {
  if (!e || !t) return null;
  const { questions: n = [], answers: a = [], links: i = [] } = t;
  if (!Array.isArray(n) || !Array.isArray(a) || !Array.isArray(i) || n.length === 0 || a.length === 0 || i.length === 0) return null;
  const c = String(e.label || "").trim();
  if (!c) return null;
  const f = `${c} ${e.name || ""}`.toLowerCase(), s = /\b(?:specialization|specialisation|major|branch|field\s+of\s+study|stream)\b/.test(f) && !/\bdegree\b/.test(f), p = /\b(?:degree|qualification|education\s+level)\b/.test(f) && !/\b(?:specialization|major|branch|field\s+of\s+study)\b/.test(f), o = /* @__PURE__ */ new Map();
  for (const _ of a)
    _ != null && _.id && _.active !== !1 && _.approved !== !1 && _.answerText && o.set(String(_.id), _);
  const l = /* @__PURE__ */ new Map();
  for (const _ of i) {
    if (!(_ != null && _.questionId) || !(_ != null && _.answerId) || !o.has(String(_.answerId))) continue;
    const m = String(_.questionId);
    l.has(m) || l.set(m, []), l.get(m).push(_);
  }
  const u = e.type === "select" || e.type === "custom-select" || e.type === "radio-group" || e.type === "checkbox-group";
  if (e.type === "checkbox-group" && /\bskill|technolog|tool|language|framework|stack\b/.test(f)) {
    const _ = Array.from(o.values()).filter((A) => A.category === "skills" || A.answerType === "skills"), m = _c(_, e);
    if (m)
      return {
        value: m,
        confidence: 0.9,
        source: "personal_library",
        matchType: "verified_skills",
        reason: "Selected verified skills from your Personal Answer Library."
      };
  }
  if (/\b(?:portfolio|personal\s+website)\b/.test(f)) {
    const _ = Array.from(o.values()).find(
      (m) => m.key === "portfolio_url" || m.context === "personal_portfolio"
    );
    if (_ && !ur(_.answerText))
      return {
        value: _.answerText,
        confidence: 0.97,
        source: "personal_library",
        answerId: _.id,
        matchType: "exact_key",
        reason: "Matched your confirmed Personal Portfolio URL."
      };
  }
  if (/\b(?:project\s+(?:url|link)|demo\s+(?:url|link)|live\s+(?:url|link))\b/.test(f)) {
    const _ = `${f} ${r.jobTitle || ""} ${r.jobDescription || ""}`.toLowerCase(), m = [
      { test: /\bsettle\s*up\b|expense|settlement/, key: "project_settleup_url", label: "SettleUp" },
      { test: /\biraya\b|e-?commerce|shopping|fashion/, key: "project_iraya_url", label: "IRAYA" },
      { test: /\breffto\b|robotics|education/, key: "project_reffto_url", label: "Reffto" }
    ];
    for (const A of m)
      if (A.test.test(f)) {
        const T = Array.from(o.values()).find((C) => C.key === A.key);
        if (T && !ur(T.answerText))
          return {
            value: T.answerText,
            confidence: 0.96,
            source: "personal_library",
            answerId: T.id,
            matchType: "project_url",
            reason: `Matched confirmed ${A.label} project URL.`
          };
      }
    for (const A of m)
      if (A.test.test(_)) {
        const T = Array.from(o.values()).find((C) => C.key === A.key);
        if (T && !ur(T.answerText))
          return {
            value: T.answerText,
            confidence: 0.88,
            source: "personal_library",
            answerId: T.id,
            matchType: "contextual_project_url",
            reason: `Selected ${A.label} project URL matching this role.`
          };
      }
  }
  const d = [];
  for (const _ of n) {
    if (_.active === !1) continue;
    const m = l.get(String(_.id));
    if (!m || m.length === 0) continue;
    const A = fc(c, _.questionText);
    A >= 0.72 && d.push({ question: _, similarity: A, links: m });
  }
  if (d.length === 0) return null;
  d.sort((_, m) => m.similarity - _.similarity);
  const y = d[0], g = y.links.map((_) => ({
    answer: o.get(String(_.answerId)),
    linkPriority: Number(_.priority || 5),
    contextOverride: _.contextOverride || ""
  })).filter((_) => _.answer && !ur(_.answer.answerText));
  if (g.length === 0) return null;
  const h = g.filter(({ answer: _ }) => {
    var m;
    return !(s && ((m = _.context) != null && m.startsWith("degree")) || p && _.context === "specialization_only");
  });
  if (h.length === 0) return null;
  const N = String(r.jobTitle || "").toLowerCase(), v = Number(e.maxLength || e.maxlength || 0), O = cc.test(f), S = !O && uc.test(f), k = h.some(
    ({ answer: _ }) => _.key === "location_city_state" || _.context === "city_state"
  ), j = h.some(
    ({ answer: _ }) => _.key === "location_full" || _.context === "full_address"
  );
  h.sort((_, m) => {
    const A = N && (_.answer.applicableRoles || []).some((I) => N.includes(String(I).toLowerCase())) ? 1 : 0, T = N && (m.answer.applicableRoles || []).some((I) => N.includes(String(I).toLowerCase())) ? 1 : 0;
    if (T !== A) return T - A;
    if (k && j) {
      if (O) {
        const I = _.answer.key === "location_full" || _.answer.context === "full_address" ? 1 : 0, G = m.answer.key === "location_full" || m.answer.context === "full_address" ? 1 : 0;
        if (G !== I) return G - I;
      } else if (S) {
        const I = _.answer.key === "location_city_state" || _.answer.context === "city_state" ? 1 : 0, G = m.answer.key === "location_city_state" || m.answer.context === "city_state" ? 1 : 0;
        if (G !== I) return G - I;
      }
    }
    if (e.type === "tel") {
      const I = _.answer.answerType === "phone" ? 1 : 0, G = m.answer.answerType === "phone" ? 1 : 0;
      if (G !== I) return G - I;
    } else if (e.type === "date") {
      const I = _.answer.answerType === "date" ? 1 : 0, G = m.answer.answerType === "date" ? 1 : 0;
      if (G !== I) return G - I;
    } else if (u) {
      const I = _.answer.answerType === "select" ? 1 : 0, G = m.answer.answerType === "select" ? 1 : 0;
      if (G !== I) return G - I;
    }
    const C = /\b(?:key\s*skills?|technical\s*skills?|skill\s*set|primary\s*skills?|core\s*skills?|skills?|tech\s*stack|technologies)\b/.test(
      f
    ) && !/\b(?:describe|explain|why|how|tell\s+us)\b/.test(f), D = e.type === "text" || C || v > 0 && v <= 220;
    if (C) {
      const I = _.answer.answerType === "skills" ? 2 : _.answer.answerType === "short" ? 1 : 0, G = m.answer.answerType === "skills" ? 2 : m.answer.answerType === "short" ? 1 : 0;
      if (G !== I) return G - I;
    } else if (D) {
      const I = _.answer.answerType === "short" ? 1 : 0, G = m.answer.answerType === "short" ? 1 : 0;
      if (G !== I) return G - I;
    } else if (e.type === "textarea") {
      const I = _.answer.answerType === "detailed" ? 2 : _.answer.answerType === "medium" ? 1 : 0, G = m.answer.answerType === "detailed" ? 2 : m.answer.answerType === "medium" ? 1 : 0;
      if (G !== I) return G - I;
    }
    return m.linkPriority !== _.linkPriority ? m.linkPriority - _.linkPriority : Number(m.answer.priority || 5) - Number(_.answer.priority || 5);
  });
  const Y = h[0].answer;
  if (Y.answerType === "phone" || e.type === "tel") {
    const _ = h.filter((T) => T.answer.answerType === "phone"), m = _.length > 0 ? _ : h, A = bc(m.map((T) => T.answer), e);
    if (A)
      return {
        value: A,
        confidence: Number(Math.min(0.96, y.similarity).toFixed(2)),
        source: "personal_library",
        answerId: m[0].answer.id,
        matchedQuestion: y.question.questionText,
        matchType: y.similarity === 1 ? "exact" : "semantic",
        reason: "Formatted phone number from your Personal Answer Library."
      };
    if (v > 0) return null;
  }
  if (Y.answerType === "date" || e.type === "date") {
    if (u) {
      for (const m of h) {
        const A = hc(m.answer.answerText, e);
        for (const T of A) {
          const C = gr(T, e);
          if (C)
            return {
              value: C,
              confidence: Number(Math.min(0.95, y.similarity).toFixed(2)),
              source: "personal_library",
              answerId: m.answer.id,
              matchedQuestion: y.question.questionText,
              matchType: y.similarity === 1 ? "exact" : "semantic",
              reason: "Matched date dropdown/choice option from your Personal Answer Library."
            };
        }
      }
      return null;
    }
    const _ = ri(Y.answerText, e);
    if (_ && (!v || _.length <= v))
      return {
        value: _,
        confidence: Number(Math.min(0.95, y.similarity).toFixed(2)),
        source: "personal_library",
        answerId: Y.id,
        matchedQuestion: y.question.questionText,
        matchType: y.similarity === 1 ? "exact" : "semantic",
        reason: "Formatted date from your Personal Answer Library."
      };
    if (v > 0 && _.length > v) return null;
  }
  if (u) {
    if (e.type === "checkbox-group") {
      for (const _ of h) {
        const m = gc(_.answer.answerText, e);
        if (m)
          return {
            value: m,
            confidence: Number(Math.min(0.95, y.similarity).toFixed(2)),
            source: "personal_library",
            answerId: _.answer.id,
            matchedQuestion: y.question.questionText,
            matchType: y.similarity === 1 ? "exact" : "semantic",
            reason: "Matched checkbox options from your Personal Answer Library."
          };
      }
      return null;
    }
    for (const _ of h) {
      const m = gr(_.answer.answerText, e);
      if (m)
        return {
          value: m,
          confidence: Number(Math.min(0.95, y.similarity).toFixed(2)),
          source: "personal_library",
          answerId: _.answer.id,
          matchedQuestion: y.question.questionText,
          matchType: y.similarity === 1 ? "exact" : "semantic",
          reason: "Matched dropdown/choice option from your Personal Answer Library."
        };
    }
    return null;
  }
  for (const _ of h) {
    const m = _.answer, A = pc(m.answerText, v);
    if (!A || ur(A)) continue;
    const T = Dn({ field: e, value: A, matchSource: "personal_library" });
    if (T.valid)
      return {
        value: T.normalizedValue,
        confidence: Number(Math.min(0.95, y.similarity).toFixed(2)),
        source: "personal_library",
        answerId: m.id,
        matchedQuestion: y.question.questionText,
        matchType: y.similarity === 1 ? "exact" : "semantic",
        reason: "Reused from your approved Personal Answer Library."
      };
  }
  return null;
}
const ni = [
  "password",
  "one-time-code",
  "cc-",
  "credit-card",
  "card-",
  "webauthn",
  "bday",
  "sex"
], sn = new RegExp(
  [
    "\\bpassword\\b",
    "\\bpasscode\\b",
    "\\bpassphrase\\b",
    "\\bpin\\b",
    "\\botp\\b",
    "\\bverification\\s*code\\b",
    "\\bone[\\s-]*time[\\s-]*code\\b",
    "\\b2fa\\b",
    "\\bmfa\\b",
    "\\bsecurity\\s*code\\b",
    "\\bauth(?:entication)?\\s*code\\b",
    "\\bcvv\\b",
    "\\bcvc\\b",
    "\\bcard\\s*number\\b",
    "\\bcredit\\s*card\\b",
    "\\bdebit\\s*card\\b",
    "\\bcardholder\\b",
    "\\bexpir(?:y|ation)\\s*date\\b",
    // Government / international identifiers
    "\\bssn\\b",
    "\\bsocial\\s*security\\b",
    "\\bsocial\\s*insurance\\b",
    "\\bsin\\b",
    "\\bnational\\s*(?:id|identifier|insurance|number)\\b",
    "\\bnin\\b",
    "\\bbvn\\b",
    "\\btax\\s*(?:id|identification|number)\\b",
    "\\btin\\b",
    "\\bein\\b",
    "\\baadhaar\\b",
    "\\bpan\\s*(?:card|number|no|id)\\b",
    "\\bpassport\\s*(?:number|no|id)\\b",
    "\\bdriver['s\\s]*license\\b",
    "\\bbank\\s*account\\b",
    "\\brouting\\s*number\\b",
    "\\biban\\b",
    "\\bswift\\s*code\\b",
    // Secrets & tokens
    "\\bapi[\\s_-]*key\\b",
    "\\bsecret[\\s_-]*key\\b",
    "\\baccess[\\s_-]*token\\b",
    "\\brefresh[\\s_-]*token\\b",
    // Protected personal, demographic & legal history attributes
    "\\bdate\\s*of\\s*birth\\b",
    "\\bdob\\b",
    "\\bbirth\\s*date\\b",
    "\\bbirthdate\\b",
    "\\bbirthday\\b",
    "\\bgender\\b",
    "\\bsex\\b",
    "\\bnationality\\b",
    "\\bethnicity\\b",
    "\\brace\\b",
    "\\bhispanic\\b",
    "\\blatin[oax]\\b",
    "\\bsexual\\s*orientation\\b",
    "\\blgbtq\\+?\\b",
    "\\btransgender\\b",
    "\\bmarital\\s*status\\b",
    "\\bcivil\\s*status\\b",
    "\\bcriminal\\s*(?:history|record|background|conviction|offense)\\b",
    "\\bcriminal\\b",
    "\\bfelony\\b",
    "\\bmisdemeanor\\b",
    "\\bconviction\\b",
    "\\barrest\\s*(?:history|record)\\b"
  ].join("|"),
  "i"
), Sc = /\bgender\b/i, Ac = /\b(?:date\s*of\s*birth|dob|birth\s*date|birthdate|birthday)\b/i, Tc = /\b(?:nationality|citizenship)\b/i, Ec = /\bpassport\s*status\b|\bdo\s+you\s+(?:have|hold)\s+a?\s*(?:valid\s+)?passport\b|\bvalid\s+passport\b/i, wc = /\bpassport\s*(?:number|no\.?|id|expir(?:y|ation)|issue|copy|scan|file|upload)\b/i, Ic = new RegExp(
  sn.source.replace("\\bgender\\b|", ""),
  "i"
), Ka = new RegExp(
  sn.source.replace("\\bdate\\s*of\\s*birth\\b|", "").replace("\\bdob\\b|", "").replace("\\bbirth\\s*date\\b|", "").replace("\\bbirthdate\\b|", "").replace("\\bbirthday\\b|", ""),
  "i"
), Nc = new RegExp(
  sn.source.replace("\\bnationality\\b|", ""),
  "i"
);
function ln(e, t = "") {
  var r, n, a, i, c;
  return [
    ((r = e == null ? void 0 : e.getAttribute) == null ? void 0 : r.call(e, "name")) || "",
    ((n = e == null ? void 0 : e.getAttribute) == null ? void 0 : n.call(e, "id")) || "",
    (e == null ? void 0 : e.name) || "",
    (e == null ? void 0 : e.id) || "",
    ((a = e == null ? void 0 : e.getAttribute) == null ? void 0 : a.call(e, "data-testid")) || "",
    ((i = e == null ? void 0 : e.getAttribute) == null ? void 0 : i.call(e, "aria-label")) || "",
    ((c = e == null ? void 0 : e.getAttribute) == null ? void 0 : c.call(e, "placeholder")) || "",
    t || ""
  ].join(" ").replace(/[_-]+/g, " ");
}
function za(e, t = "") {
  var a;
  const r = ln(e, t), n = String(((a = e == null ? void 0 : e.getAttribute) == null ? void 0 : a.call(e, "autocomplete")) || (e == null ? void 0 : e.autocomplete) || "").toLowerCase();
  return n && ni.some((i) => n.includes(i)) ? !1 : Sc.test(r) && !Ic.test(r);
}
function Oc(e, t = "") {
  var i;
  const r = ln(e, t), n = String(((i = e == null ? void 0 : e.getAttribute) == null ? void 0 : i.call(e, "autocomplete")) || (e == null ? void 0 : e.autocomplete) || "").toLowerCase();
  return n && ni.some((c) => c !== "bday" && n.includes(c)) ? !1 : (n.includes("bday") || Ac.test(r)) && !Ka.test(r);
}
function kc(e, t = "") {
  const r = ln(e, t);
  return Tc.test(r) && !Nc.test(r);
}
function qa(e, t = "") {
  const r = ln(e, t);
  return wc.test(r) ? !1 : Ec.test(r) && !sn.test(r);
}
const dr = new RegExp(
  [
    "\\bsex\\b",
    "\\bsexual\\s*orientation\\b",
    "\\blgbtq\\+?\\b",
    "\\btransgender\\b",
    "\\bmarital\\s*status\\b",
    "\\bcivil\\s*status\\b",
    "\\brace\\b",
    "\\bethnicity\\b",
    "\\bhispanic\\b",
    "\\blatin[oax]\\b",
    "\\bveteran\\b",
    "\\bdisability\\b",
    "\\beeo\\b",
    "\\bdemographic\\b",
    "\\bnational\\s*(?:id|identifier|insurance|number)\\b",
    "\\btax\\s*(?:id|identification|number)\\b",
    "\\btin\\b",
    "\\bein\\b",
    "\\bsin\\b",
    "\\bsocial\\s*insurance\\b",
    "\\bssn\\b",
    "\\baadhaar\\b",
    "\\bpan\\s*(?:card|number|no|id)\\b",
    "\\bpassport\\s*(?:number|no\\.?|id|expir(?:y|ation)|issue|copy|scan|file|upload)\\b",
    "\\bbvn\\b",
    "\\bnin\\b",
    "\\bcriminal\\b",
    "\\bfelony\\b",
    "\\bmisdemeanor\\b",
    "\\bconviction\\b",
    "\\barrest\\s*(?:history|record)\\b"
  ].join("|"),
  "i"
), Lc = [
  ["javascript", "js", "ecmascript"],
  ["typescript", "ts"],
  ["react.js", "reactjs", "react"],
  ["next.js", "nextjs"],
  ["node.js", "nodejs", "node"],
  ["express.js", "expressjs", "express"],
  ["tailwind css", "tailwindcss", "tailwind"],
  ["restful api development", "rest api", "rest apis", "restful api", "restful apis", "api development"],
  ["jwt authentication", "jwt", "json web token"],
  ["data structures and algorithms", "dsa", "data structures"],
  ["spring boot", "springboot"],
  ["react native", "reactnative"],
  ["socket.io", "socketio"],
  ["mongodb", "mongo"],
  ["mysql", "my sql"],
  ["sql", "structured query language"],
  ["responsive web design", "responsive design"],
  ["reusable components", "component architecture"],
  ["crud operations", "crud"],
  ["agile workflows", "agile", "scrum"]
];
function Cc(e, t) {
  const r = String(e || "").trim().toLowerCase();
  if (!r || !t) return !1;
  const n = /* @__PURE__ */ new Set([r]);
  for (const a of Lc)
    if (a.includes(r))
      for (const i of a) n.add(i);
  for (const a of n) {
    const i = a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(?:^|[^a-z0-9.])${i}(?:$|[^a-z0-9])`, "i").test(t)) return !0;
  }
  return !1;
}
function Pc({
  verifiedSkills: e = [],
  jobDescription: t = "",
  maxCount: r = 25
} = {}) {
  const n = [], a = /* @__PURE__ */ new Set();
  for (const s of e) {
    const p = String(s || "").trim();
    if (!p) continue;
    const o = p.toLowerCase();
    a.has(o) || (a.add(o), n.push(p));
  }
  if (n.length === 0) return "";
  const i = String(t || "").trim().toLowerCase();
  if (!i)
    return n.slice(0, r).join(", ");
  const c = [], f = [];
  for (const s of n)
    Cc(s, i) ? c.push(s) : f.push(s);
  return [...c, ...f].slice(0, r).join(", ");
}
const vc = /^(?:bday|sex|cc-|one-time-code|current-password|new-password)/i, Rc = /^(?:unlabeled\s*field|field|input|value|answer|other|details?|info|information|text|response|notes?)$/i, Uc = Object.freeze({
  "given-name": { source: "personal.firstName", confidence: 0.96, getValue: (e) => e.firstName },
  "additional-name": { source: "personal.middleName", confidence: 0.94, getValue: (e) => e.middleName },
  "family-name": { source: "personal.lastName", confidence: 0.96, getValue: (e) => e.lastName },
  name: { source: "personal.fullName", confidence: 0.95, getValue: (e) => e.fullName },
  email: { source: "personal.email", confidence: 0.98, getValue: (e) => e.email },
  tel: { source: "personal.phone", confidence: 0.96, getValue: (e) => e.phone },
  "tel-national": { source: "personal.phone", confidence: 0.95, getValue: (e) => e.phone },
  "address-level2": { source: "personal.location.city", confidence: 0.9, getValue: (e) => e.city },
  "address-level1": { source: "personal.location.state", confidence: 0.88, getValue: (e) => e.state },
  "country-name": { source: "personal.location.country", confidence: 0.9, getValue: (e) => e.country },
  "street-address": { source: "personal.location", confidence: 0.88, getValue: (e) => e.location }
});
function Dc(e = "") {
  const t = String(e || "").trim().toLowerCase().split(/\s+/).pop();
  return t ? vc.test(t) ? { sensitive: !0, token: t } : Uc[t] || null : null;
}
function ai(e) {
  return [e.label, e.name, e.id].filter(Boolean).join(" ").replace(/[_-]+/g, " ").toLowerCase();
}
const Mc = /\b(?:reference|referee|emergency|manager|supervisor|mentor|parent|father|mother|guardian|spouse|partner|referrer|referral|recruiter|hr\s+contact|hiring\s+manager|employer|company|organization|organisation|school|university|college|institution|witness|contact\s*person)\b/i;
function Mr(e) {
  return !tl.test(e);
}
function Le(e) {
  return !Mc.test(e);
}
function Fc(e) {
  if (!e) return !1;
  if (e.category === It.COVER_LETTER) return !0;
  const t = ai(e);
  return /\bcover[\s_-]*letter\b|\bmotivation\s*letter\b/.test(t);
}
function wt(e, t = "") {
  const r = t ? `${e} ${t}` : e;
  return !rl.test(r);
}
const xc = [
  {
    source: "personal.firstName",
    confidence: 0.94,
    test: (e) => Mr(e) && /\bfirst\s*name\b|\bgiven\s*name\b|\bfname\b/.test(e),
    getValue: (e) => e.firstName
  },
  {
    source: "personal.middleName",
    confidence: 0.92,
    test: (e) => Mr(e) && /\bmiddle\s*name\b|\bmname\b/.test(e),
    getValue: (e) => e.middleName
  },
  {
    source: "personal.lastName",
    confidence: 0.94,
    test: (e) => Mr(e) && /\blast\s*name\b|\bsurname\b|\bfamily\s*name\b|\blname\b/.test(e),
    getValue: (e) => e.lastName
  },
  {
    source: "personal.fullName",
    confidence: 0.93,
    test: (e) => Mr(e) && !/\b(?:pronunciation|pronounce|phonetic|nickname|alias|maiden|meaning|origin|how\s+do\s+you\s+pronounce)\b/.test(
      e
    ) && /\bfull\s*name\b|\byour\s*name\b|\bcandidate\s*name\b|\bapplicant\s*name\b|^name\b|\bid\s*name\b/.test(
      e
    ),
    getValue: (e) => e.fullName
  },
  {
    source: "personal.email",
    confidence: 0.96,
    test: (e, t) => Le(e) && (t.type === "email" || /\be\s*mail\b|\bemail\s*address\b/.test(e)),
    getValue: (e) => e.email
  },
  {
    source: "personal.phone",
    confidence: 0.95,
    test: (e, t) => Le(e) && (t.type === "tel" || /\bphone\b|\bmobile\b|\btelephone\b|\bwhatsapp\b|\bcontact\s*(?:number|no\.?)\b|\bphone\s*(?:number|no\.?)\b|\bmobile\s*(?:number|no\.?)\b|\bph\.?\s*no\.?\b/.test(
      e
    )),
    getValue: (e) => e.phone
  },
  {
    source: "links.linkedin",
    confidence: 0.96,
    test: (e) => Le(e) && /\blinkedin\b/.test(e) && !/\b(?:username|handle)\b/.test(e),
    getValue: (e) => e.linkedin
  },
  {
    source: "links.github",
    confidence: 0.96,
    test: (e) => Le(e) && /\bgithub\b|\bcode\s*repository\b|\bgit\s*repo/.test(e) && !/\b(?:username|handle)\b/.test(e),
    getValue: (e) => e.github
  },
  {
    source: "links.portfolio",
    confidence: 0.88,
    test: (e) => Le(e) && /\bportfolio\b|\bpersonal\s*website\b|\bwebsite\b/.test(e),
    getValue: (e) => e.portfolio
  },
  {
    source: "personal.location.city",
    confidence: 0.86,
    test: (e) => Le(e) && /\bcity\b/.test(e),
    getValue: (e) => e.city
  },
  {
    source: "personal.location.state",
    confidence: 0.82,
    test: (e) => Le(e) && /\bstate\b|\bprovince\b/.test(e) && !/\bstatement\b/.test(e),
    getValue: (e) => e.state
  },
  {
    source: "personal.location.country",
    confidence: 0.84,
    test: (e) => Le(e) && /\bcountry\b/.test(e),
    getValue: (e) => e.country
  },
  {
    source: "personal.location",
    confidence: 0.86,
    test: (e) => Le(e) && !/\b(?:preferred|desired)\s*location\b/.test(e) && /\blocation\b|\bcurrent\s*address\b|\baddress\b/.test(e),
    getValue: (e) => e.location
  },
  {
    source: "personal.headline",
    confidence: 0.88,
    test: (e, t) => Le(e) && (t.type === "text" || t.type === "textarea") && /\b(?:professional\s*)?headline\b|\bprofile\s*title\b/.test(e),
    getValue: (e) => e.headline
  },
  {
    source: "summary",
    confidence: 0.8,
    test: (e, t) => Le(e) && t.type === "textarea" && !Zn.test(e) && /\bsummary\b|\bprofessional\s*summary\b|\bobjective\b|\bbio\b/.test(e),
    getValue: (e) => e.summary
  },
  {
    source: "skills",
    confidence: 0.82,
    test: (e, t) => Le(e) && (t.type === "text" || t.type === "textarea") && /\bskills?\b|\btech\s*stack\b|\btechnologies\b/.test(e),
    getValue: (e) => e.skillsText
  },
  {
    source: "education.institution",
    confidence: 0.86,
    test: (e, t) => wt(e, t == null ? void 0 : t.sectionHeading) && t.type !== "url" && t.type !== "email" && t.type !== "tel" && !/\b(?:website|url|link|email|phone|contact|address|city|state|province|country|location|zip|postal)\b/.test(e) && /\buniversity\b|\bcollege\b|\bschool\b|\binstitution\b|\binstitute\b/.test(e),
    getValue: (e) => e.educationInstitution
  },
  {
    source: "education.degree",
    confidence: 0.86,
    test: (e, t) => wt(e, t == null ? void 0 : t.sectionHeading) && !/\b(?:pg|p\.g\.|post\s*grad(?:uate|uation)?|masters?)\b/.test(e) && /\bdegree\b|\bhighest\s*qualification\b|\bqualification\b|\bug\b|\bunder\s*grad(?:uate|uation)?\b/.test(e),
    getValue: (e) => e.educationDegree
  },
  {
    source: "education.field",
    confidence: 0.86,
    test: (e, t) => wt(e, t == null ? void 0 : t.sectionHeading) && /\bfield\s*of\s*study\b|\bmajor\b|\bdiscipline\b|\bbranch\b|\bspecialization\b|\bstream\b|\bcourse\b|\bdepartment\b/.test(e),
    getValue: (e) => e.educationField
  },
  {
    source: "education.grade",
    confidence: 0.78,
    test: (e, t) => wt(e, t == null ? void 0 : t.sectionHeading) && /\bgpa\b|\bcgpa\b|\bgrade\b|\b(?:academic|college|degree|graduation|aggregate)\s*percentage\b/.test(e),
    getValue: (e) => e.educationGrade
  },
  {
    source: "education.startYear",
    confidence: 0.86,
    test: (e, t) => wt(e, t == null ? void 0 : t.sectionHeading) && (t.type === "text" || t.type === "number" || t.type === "select" || t.type === "custom-select") && ((t == null ? void 0 : t.sectionKind) === "education" || /\beducation|school|university|college|academic\b/i.test(`${e} ${(t == null ? void 0 : t.sectionHeading) || ""}`)) && /\bstart\s*year\b|\byear\s*of\s*joining\b|\badmission\s*year\b/.test(e),
    getValue: (e) => e.educationStartYear
  },
  {
    source: "education.endYear",
    confidence: 0.86,
    test: (e, t) => wt(e, t == null ? void 0 : t.sectionHeading) && (t.type === "text" || t.type === "number" || t.type === "select" || t.type === "custom-select" || t.type === "radio-group") && /\bgraduation\s*year\b|\byear\s*of\s*(?:passing|graduation|completion)\b|\bpassing\s*year\b|\bexpected\s*graduation\b|\bend\s*year\b|\bbatch\b/.test(e),
    getValue: (e) => e.educationEndYear
  },
  {
    source: "experience.currentCompany",
    confidence: 0.9,
    test: (e, t) => (t.type === "text" || t.type === "textarea") && /\b(?:current|present)\s*(?:company|employer|organi[sz]ation)\b/.test(e),
    getValue: (e) => e.currentCompany
  },
  {
    source: "experience.previousCompany",
    confidence: 0.88,
    test: (e, t) => (t.type === "text" || t.type === "textarea") && /\b(?:previous|prior|last|former)\s*(?:company|employer|organi[sz]ation)\b/.test(e),
    getValue: (e) => e.previousCompany
  },
  {
    source: "experience.currentTitle",
    confidence: 0.88,
    test: (e, t) => (t.type === "text" || t.type === "textarea") && /\b(?:current|present)\s*(?:job\s*title|role|position|designation)\b/.test(e),
    getValue: (e) => e.currentTitle
  },
  {
    source: "education",
    confidence: 0.72,
    test: (e, t) => t.type === "textarea" && /\beducation\b/.test(e),
    getValue: (e) => e.educationAll
  },
  {
    source: "internships.company",
    confidence: 0.74,
    test: (e, t) => wt(e, t == null ? void 0 : t.sectionHeading) && /\binternship\s*company\b/.test(e),
    getValue: (e) => e.internshipCompany
  },
  {
    source: "experience",
    confidence: 0.7,
    test: (e, t) => Le(e) && t.type === "textarea" && /\bwork\s*experience\b|\bexperience\s*summary\b/.test(e),
    getValue: (e) => e.experienceAll
  },
  {
    source: "projects",
    confidence: 0.72,
    test: (e, t) => Le(e) && t.type === "textarea" && /\bprojects?\b/.test(e),
    getValue: (e) => e.projectsAll
  },
  {
    source: "certifications",
    confidence: 0.72,
    test: (e, t) => t.type === "textarea" && /\bcertificat(?:e|ion|ions)\b/.test(e),
    getValue: (e) => e.certificationsAll
  },
  {
    source: "achievements",
    confidence: 0.72,
    test: (e, t) => t.type === "textarea" && /\bachievements?\b|\bawards?\b/.test(e),
    getValue: (e) => e.achievementsAll
  },
  {
    source: "languages",
    confidence: 0.78,
    test: (e, t) => (t.type === "text" || t.type === "textarea") && /\blanguages?\b/.test(e),
    getValue: (e) => e.languagesText
  }
];
function Gc(e = [], t = "") {
  if (!Array.isArray(e) || e.length === 0) return !0;
  const r = String(t || "").split(/[\n,;]+/).map((n) => n.trim().toLowerCase()).filter(Boolean);
  return r.length === 0 ? !1 : r.some(
    (n) => e.some((a) => {
      const i = String((a == null ? void 0 : a.label) || "").trim().toLowerCase(), c = String((a == null ? void 0 : a.value) || "").trim().toLowerCase();
      return i === n || c === n;
    })
  );
}
function oi({
  fields: e = [],
  profile: t = null,
  answerMemories: r = [],
  personalLibrary: n = null,
  jobContext: a = {},
  hasUploadedResume: i = !1,
  deferRepeatableSections: c = !1
}) {
  const f = tc(t), s = [], p = (o, l) => {
    var g;
    if (!Array.isArray(r) || r.length === 0 || Wr(o.label || l)) return null;
    const u = Ml(o.label, r);
    if (!u) return null;
    const d = String(u.entry.answerText || "").trim();
    if (!d || (g = o.options) != null && g.length && !Gc(o.options, d))
      return null;
    const y = Dn({ field: o, value: d, matchSource: u.entry.source || "answer_memory" });
    return y.valid ? {
      value: y.normalizedValue,
      confidence: u.exact ? 0.94 : 0.88,
      source: u.entry.source === "local_memory" ? "local_memory" : "answer_memory",
      exact: u.exact
    } : null;
  };
  for (const o of e) {
    const l = ai(o), u = {
      expectedType: o.type || "",
      expectedName: o.name || "",
      expectedLabel: o.label || "",
      ...o.sectionHeading ? { sectionHeading: o.sectionHeading } : {},
      ...Array.isArray(o.options) && o.options.length > 0 ? { options: o.options } : {}
    };
    if (o.locatorUnstable || String(o.id || "").startsWith("manual:") || String(o.id || "").startsWith("pos:")) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: "unstable_locator",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Field has no stable identifier and must be filled manually to avoid targeting the wrong input."
      });
      continue;
    }
    if (c && o.insideRepeatableSection) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: V.SKIPPED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: "repeatable_section_deferred",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Handled by repeatable section automation."
      });
      continue;
    }
    if (o.type === "file" || o.category === It.RESUME_UPLOAD) {
      const m = o.category === It.RESUME_UPLOAD && !o.isAutofillHelperFile, A = o.isAutofillHelperFile ? "resume_autofill_helper" : m ? "resume_upload" : "other_file_upload", T = o.isAutofillHelperFile ? "Optional resume-parser shortcut — use the required Resume upload field instead." : m ? i ? "Your resume is saved in Autofy, but browsers require selecting local files manually." : "Upload a resume in Autofy, then select the file manually on this form." : "Non-resume file upload — select the requested document manually on this form.";
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: A,
        confidence: m ? 0.96 : 0,
        approved: !1,
        allowOverwrite: !1,
        reason: T
      });
      continue;
    }
    if (o.isCombobox) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: "custom_combobox",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Autocomplete dropdown — select the matching option manually on the page so the site accepts it."
      });
      continue;
    }
    if ((o.type === "checkbox" || o.type === "checkbox-group") && Ko.test(`${l} ${o.legalContext || ""}`)) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: "legal_declaration",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Legal agreements and declarations must be reviewed and checked by you."
      });
      continue;
    }
    if (o.type === "radio" && o.groupLabel && Array.isArray(o.groupOptions) && o.groupOptions.length >= 2) {
      const m = `${o.groupLabel} ${o.name || ""}`.toLowerCase(), A = za(o, o.groupLabel), T = !A && dr.test(m), C = !A && (o.category === It.EMPLOYMENT_QUESTIONS || On.test(m)), D = n && !T ? Dr({
        field: { ...o, label: o.groupLabel, type: "radio-group", options: o.groupOptions },
        librarySnapshot: n,
        jobContext: a
      }) : null;
      if (D != null && D.value) {
        const I = gr(D.value, {
          options: [{ label: o.label, value: o.label }]
        }), G = !I && o.id && o.id.startsWith("nameval:") ? gr(D.value, {
          options: [{ label: o.id.split("|").slice(1).join("|") }]
        }) : "";
        if (!!(I || G) || String(o.label || "").trim().toLowerCase() === String(D.value).trim().toLowerCase()) {
          const F = !!o.currentValue;
          s.push({
            fieldId: o.id,
            label: o.label,
            type: o.type,
            category: o.category,
            required: !!o.required,
            ...u,
            status: F ? V.ALREADY_POPULATED : V.READY,
            proposedValue: D.value,
            currentValue: o.currentValue || "",
            matchSource: "personal_library",
            confidence: D.confidence,
            approved: !F,
            allowOverwrite: !1,
            reason: F ? "Matching radio option is already selected." : `Selected matching option for "${o.groupLabel}" from your Personal Answer Library.`
          });
          continue;
        }
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: V.SKIPPED,
          proposedValue: "",
          currentValue: o.currentValue || "",
          matchSource: "personal_library",
          confidence: 0,
          approved: !1,
          allowOverwrite: !1,
          reason: "Another option in this radio group matched your saved answer."
        });
        continue;
      }
      if (A || C) {
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: V.MANUAL_ACTION_REQUIRED,
          proposedValue: "",
          currentValue: o.currentValue || "",
          matchSource: "manual_only_question",
          confidence: 0,
          approved: !1,
          allowOverwrite: !1,
          reason: A ? "No approved Personal Answer Library answer matched this Gender option." : "Autofy does not guess employment, salary, work-auth, or demographic answers."
        });
        continue;
      }
    }
    if (o.type === "checkbox" && o.groupLabel && Array.isArray(o.groupOptions) && o.groupOptions.length >= 2 && !dr.test(`${o.groupLabel} ${o.name || ""}`)) {
      const m = n ? Dr({
        field: { ...o, label: o.groupLabel, type: "checkbox-group", options: o.groupOptions },
        librarySnapshot: n,
        jobContext: a
      }) : null;
      if (m != null && m.value) {
        if (new Set(
          String(m.value).split(/[,;\n]+/).map((C) => C.trim().toLowerCase()).filter(Boolean)
        ).has(String(o.label || "").trim().toLowerCase())) {
          const C = !!o.currentValue;
          s.push({
            fieldId: o.id,
            label: o.label,
            type: o.type,
            category: o.category,
            required: !!o.required,
            ...u,
            status: C ? V.ALREADY_POPULATED : V.READY,
            proposedValue: o.label,
            currentValue: o.currentValue || "",
            matchSource: "personal_library",
            confidence: m.confidence,
            approved: !C,
            allowOverwrite: !1,
            reason: C ? "Matching checkbox is already selected." : `Selected matching option for "${o.groupLabel}" from your Personal Answer Library.`
          });
          continue;
        }
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: V.SKIPPED,
          proposedValue: "",
          currentValue: o.currentValue || "",
          matchSource: "personal_library",
          confidence: 0,
          approved: !1,
          allowOverwrite: !1,
          reason: "Option not present in your saved Personal Answer Library selection."
        });
        continue;
      }
    }
    const d = Dc(o.autocomplete), y = d && !d.sensitive && !Le(l) ? null : d;
    if (!(y != null && y.sensitive) && (o.type === "text" || o.type === "textarea") && /\b(?:current|present)\s*(?:company|employer|organi[sz]ation)\b/.test(l) && f.currentCompany) {
      const m = String(o.currentValue || "").trim(), A = m.toLowerCase() === f.currentCompany.toLowerCase();
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: A ? V.ALREADY_POPULATED : m ? V.CONFLICT_EXISTING : V.READY,
        proposedValue: f.currentCompany,
        currentValue: m,
        matchSource: "experience.currentCompany",
        confidence: 0.92,
        approved: !m,
        allowOverwrite: !1,
        reason: A ? "Already matches your current company." : m ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your current experience entry."
      });
      continue;
    }
    if (!(y != null && y.sensitive) && (o.type === "text" || o.type === "textarea") && /\b(?:previous|prior|last|former)\s*(?:company|employer|organi[sz]ation)\b/.test(l) && f.previousCompany) {
      const m = String(o.currentValue || "").trim(), A = m.toLowerCase() === f.previousCompany.toLowerCase();
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: A ? V.ALREADY_POPULATED : m ? V.CONFLICT_EXISTING : V.READY,
        proposedValue: f.previousCompany,
        currentValue: m,
        matchSource: "experience.previousCompany",
        confidence: 0.9,
        approved: !m,
        allowOverwrite: !1,
        reason: A ? "Already matches your previous company." : m ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your previous experience entry."
      });
      continue;
    }
    if (o.category === It.EMPLOYMENT_QUESTIONS || On.test(l) || y != null && y.sensitive) {
      if (!dr.test(l) && (!(y != null && y.sensitive) || Oc(o, l) || za(o, l) || kc(o, l) || qa(o, l)) && n) {
        const T = Dr({
          field: o,
          librarySnapshot: n,
          jobContext: a
        });
        if (T != null && T.value) {
          const C = String(o.currentValue || "").trim(), D = C && C.toLowerCase() === T.value.toLowerCase();
          s.push({
            fieldId: o.id,
            label: o.label,
            type: o.type,
            category: o.category,
            required: !!o.required,
            ...u,
            status: D ? V.ALREADY_POPULATED : C ? V.CONFLICT_EXISTING : V.READY,
            proposedValue: T.value,
            currentValue: C,
            matchSource: "personal_library",
            confidence: T.confidence,
            approved: !C,
            allowOverwrite: !1,
            reason: D ? "Field already matches your Personal Answer Library." : C ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your approved Personal Answer Library."
          });
          continue;
        }
      }
      const A = !(y != null && y.sensitive) && !Wr(o.label || l) ? p(o, l) : null;
      if (A && A.source === "local_memory" && !o.currentValue) {
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: V.READY,
          proposedValue: A.value,
          currentValue: "",
          matchSource: "answer_memory",
          confidence: A.confidence,
          approved: !0,
          allowOverwrite: !1,
          reason: "Reused from your previously saved answer."
        });
        continue;
      }
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: "manual_only_question",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: /\b(?:experience\s+in\s+years?|years?\s+of\s+(?:relevant\s+|total\s+)?experience|total\s+experience)\b/.test(l) ? "No verified years-of-experience value found. Add it to your Personal Answer Library or fill manually — Autofy does not invent experience duration." : /\b(?:preferred|desired)\s*location\b/.test(l) ? "No preferred location saved. Add it to your Personal Answer Library or fill manually." : "Autofy does not guess employment, salary, work-auth, or demographic answers."
      });
      continue;
    }
    const g = /\b(?:nationality|citizenship)\b/.test(l) && !dr.test(l), h = qa(o, l), N = dr.test(l);
    if ((o.type === "text" || o.type === "textarea") && /\b(?:key\s*skills?|technical\s*skills?|skill\s*set|primary\s*skills?|core\s*skills?|skills?|tech\s*stack|technologies)\b/.test(
      l
    ) && !/\b(?:describe|explain|why|how|tell\s+us)\b/.test(l) && Le(l) && (a != null && a.jobDescription)) {
      const m = [];
      if (n != null && n.answers) {
        for (const C of n.answers)
          if ((C == null ? void 0 : C.active) !== !1 && (C == null ? void 0 : C.approved) !== !1 && (C.answerType === "skills" || C.category === "skills") && C.answerText)
            for (const D of String(C.answerText).split(/[,;\n|•]+/)) {
              const I = D.trim();
              I && I.length <= 45 && m.push(I);
            }
      }
      const A = [...m, ...f.skillsList || []], T = Pc({
        verifiedSkills: A,
        jobDescription: a.jobDescription
      });
      if (T) {
        const C = String(o.currentValue || "").trim(), D = C && C.toLowerCase() === T.toLowerCase();
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: D ? V.ALREADY_POPULATED : C ? V.CONFLICT_EXISTING : V.READY,
          proposedValue: T,
          currentValue: C,
          matchSource: m.length > 0 ? "personal_library" : "skills",
          confidence: 0.94,
          approved: !C,
          allowOverwrite: !1,
          reason: D ? "Field already contains your JD-prioritized verified skills." : C ? "Already contains a different value. Approve explicitly to overwrite." : "Prioritized verified skills matching this Job Description first."
        });
        continue;
      }
    }
    if (n && !N) {
      const m = Dr({
        field: o,
        librarySnapshot: n,
        jobContext: a
      });
      if (m != null && m.value) {
        const A = String(o.currentValue || "").trim(), T = A && o.type === "tel" ? Ga(
          A,
          m.value,
          o.hasCountryCodeSibling ? { hasSibling: !0, dialCode: o.detectedCountryCode || "" } : null
        ) : null;
        if (T != null && T.countryMismatch) {
          s.push({
            fieldId: o.id,
            label: o.label,
            type: o.type,
            category: o.category,
            required: !!o.required,
            ...u,
            status: V.MANUAL_ACTION_REQUIRED,
            proposedValue: "",
            currentValue: A,
            matchSource: "personal_library",
            confidence: 0,
            approved: !1,
            allowOverwrite: !1,
            reason: T.reason
          });
          continue;
        }
        const C = A && (A.toLowerCase() === m.value.toLowerCase() || !!(T != null && T.match));
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: C ? V.ALREADY_POPULATED : A ? V.CONFLICT_EXISTING : V.READY,
          proposedValue: m.value,
          currentValue: A,
          matchSource: "personal_library",
          confidence: m.confidence,
          approved: !A,
          allowOverwrite: !1,
          reason: C ? "Field already matches your Personal Answer Library." : A ? "Already contains a different value. Approve explicitly to overwrite." : m.reason
        });
        continue;
      }
    }
    if (N || g || /\bpassport\b/.test(l)) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: "manual_only_question",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: g || h ? "No approved Personal Answer Library answer found for this field. Fill manually or save an answer in your Personal Answer Library." : "Protected demographic, government ID, passport, or criminal-history field must be completed manually."
      });
      continue;
    }
    if (o.category === It.OPEN_ENDED_QUESTION || (o.type === "textarea" || o.type === "text") && Zn.test(l)) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: It.OPEN_ENDED_QUESTION,
        required: !!o.required,
        status: V.MANUAL_ACTION_REQUIRED,
        ...u,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: "open_ended_question",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Open-ended application question — answer manually (AI answers require separate opt-in)."
      });
      continue;
    }
    let O = y && !y.sensitive ? y : null;
    if (!O) {
      const m = String(o.label || "").trim();
      if (!(Rc.test(m) && !o.name && o.type !== "email" && o.type !== "tel")) {
        for (const T of xc)
          if (T.test(l, o)) {
            O = T;
            break;
          }
      }
    }
    if (!O) {
      const m = p(o, l);
      if (m) {
        const A = String(o.currentValue || "").trim(), T = A && A.toLowerCase() === m.value.toLowerCase();
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: T ? V.ALREADY_POPULATED : A ? V.CONFLICT_EXISTING : V.READY,
          proposedValue: m.value,
          currentValue: A,
          matchSource: "answer_memory",
          confidence: m.confidence,
          approved: !A,
          allowOverwrite: !1,
          reason: T ? "Field already matches your saved answer." : A ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your saved Answer Memory."
        });
        continue;
      }
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: V.SKIPPED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: null,
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "No confident profile match found."
      });
      continue;
    }
    const S = O.getValue(f);
    let k = typeof S == "string" ? S.trim() : "";
    if (k && O.source === "personal.location" && (o.type === "select" || o.type === "custom-select") && Array.isArray(o.options) && o.options.length > 0 && f.city) {
      const m = k.toLowerCase();
      if (!o.options.some((T) => {
        const C = String((T == null ? void 0 : T.label) || "").trim().toLowerCase(), D = String((T == null ? void 0 : T.value) || "").trim().toLowerCase();
        return C === m || D === m;
      })) {
        const T = f.city.toLowerCase();
        o.options.some((D) => {
          const I = String((D == null ? void 0 : D.label) || "").trim().toLowerCase(), G = String((D == null ? void 0 : D.value) || "").trim().toLowerCase();
          return I === T || G === T;
        }) && (k = f.city);
      }
    }
    if (k) {
      const m = Dn({
        field: o,
        value: k,
        matchSource: O.source
      });
      if (!m.valid) {
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: V.MANUAL_ACTION_REQUIRED,
          proposedValue: "",
          currentValue: String(o.currentValue || "").trim(),
          matchSource: O.source,
          confidence: 0,
          approved: !1,
          allowOverwrite: !1,
          reason: m.reason
        });
        continue;
      }
      k = m.normalizedValue;
    }
    if (k && O.source === "personal.phone" && !o.hasCountryCodeSibling) {
      const m = Number(o.maxLength || o.maxlength || 0), A = {
        maxLength: m > 0 ? m : -1,
        pattern: o.pattern || "",
        getAttribute(T) {
          return T === "maxlength" ? m > 0 ? String(m) : null : T === "inputmode" ? o.inputMode || "" : T === "pattern" ? o.pattern || "" : null;
        }
      };
      if (k = Zo(k, A, {
        hasCountryCodeSibling: !1
      }), m > 0 && k.length > m) {
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: V.MANUAL_ACTION_REQUIRED,
          proposedValue: "",
          currentValue: String(o.currentValue || "").trim(),
          matchSource: O.source,
          confidence: 0,
          approved: !1,
          allowOverwrite: !1,
          reason: `Saved phone number exceeds the field length limit (${m}).`
        });
        continue;
      }
    }
    if (!k) {
      const m = p(o, l);
      if (m) {
        k = m.value;
        const A = String(o.currentValue || "").trim();
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: A ? V.CONFLICT_EXISTING : V.READY,
          proposedValue: k,
          currentValue: A,
          matchSource: "answer_memory",
          confidence: m.confidence,
          approved: !A,
          allowOverwrite: !1,
          reason: "Reused from your saved Answer Memory."
        });
        continue;
      }
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: O.source,
        confidence: O.confidence,
        approved: !1,
        allowOverwrite: !1,
        reason: "Matching profile field is empty. Add it to your profile or fill manually."
      });
      continue;
    }
    if (o.type === "number" && !/^-?\d+(?:\.\d+)?$/.test(k)) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        status: V.SKIPPED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: O.source,
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Saved profile value is not an exact number."
      });
      continue;
    }
    const j = O.confidence, Y = String(o.currentValue || "").trim(), _ = Y && O.source === "personal.phone" ? Ga(
      Y,
      k,
      o.hasCountryCodeSibling ? { hasSibling: !0, dialCode: o.detectedCountryCode || "" } : null
    ) : null;
    if (_ != null && _.countryMismatch) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: Y,
        matchSource: O.source,
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: _.reason
      });
      continue;
    }
    if (Y && (Y.toLowerCase() === k.toLowerCase() || _ != null && _.match)) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        status: V.ALREADY_POPULATED,
        proposedValue: k,
        currentValue: Y,
        matchSource: O.source,
        confidence: j,
        approved: !1,
        allowOverwrite: !1,
        reason: _ != null && _.normalizedMatch ? "Phone number already matches your profile (normalized format)." : "Field already matches your profile."
      });
      continue;
    }
    if (Y && Y.toLowerCase() !== k.toLowerCase()) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        status: V.CONFLICT_EXISTING,
        ...u,
        proposedValue: k,
        currentValue: Y,
        matchSource: O.source,
        confidence: j,
        approved: !1,
        allowOverwrite: !1,
        reason: "Already contains a different value. Approve explicitly to overwrite."
      });
      continue;
    }
    if (j >= qr.HIGH) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        status: V.READY,
        ...u,
        proposedValue: k,
        currentValue: "",
        matchSource: O.source,
        confidence: j,
        approved: !0,
        allowOverwrite: !1,
        reason: "High-confidence match from saved profile."
      });
      continue;
    }
    if (j >= qr.MEDIUM) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        status: V.NEEDS_REVIEW,
        ...u,
        proposedValue: k,
        currentValue: "",
        matchSource: O.source,
        confidence: j,
        approved: !1,
        allowOverwrite: !1,
        reason: "Medium-confidence match — review before approving."
      });
      continue;
    }
    s.push({
      fieldId: o.id,
      label: o.label,
      type: o.type,
      category: o.category,
      required: !!o.required,
      status: V.SKIPPED,
      proposedValue: "",
      currentValue: "",
      matchSource: O.source,
      confidence: j,
      approved: !1,
      allowOverwrite: !1,
      reason: "Confidence too low for autofill."
    });
  }
  return s;
}
const Ha = "autofy_job_documents_v1", Wa = /* @__PURE__ */ new Map();
function jc(e) {
  var t, r;
  return e || (typeof chrome < "u" && ((r = (t = chrome.storage) == null ? void 0 : t.local) != null && r.get) ? chrome.storage.local : null);
}
function Bc(e = "") {
  const t = String(e || "").trim();
  return t ? `${Ha}:${t}` : Ha;
}
function ii({
  url: e = "",
  jobTitle: t = "",
  companyName: r = "",
  tabId: n = null
} = {}) {
  let a = "";
  try {
    const f = new URL(String(e || "")), s = f.hostname.replace(/^www\./i, "").toLowerCase(), p = f.pathname.match(/(\d{5,15}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
    p ? a = `${s}:${p[1].toLowerCase()}` : a = `${s}:${f.pathname.replace(/\/+$/, "").toLowerCase().slice(0, 90)}`;
  } catch {
    a = "";
  }
  const i = String(r || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40), c = String(t || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
  return a && (i || c) ? `job_${a}_${i || "role"}_${c || "open"}`.slice(0, 160) : a ? `job_${a}`.slice(0, 160) : i || c ? `job_${i || "org"}_${c || "role"}`.slice(0, 160) : `job_tab_${Number.isInteger(n) ? n : "current"}`;
}
async function $c(e, t) {
  const r = Bc(e), n = jc(t);
  if (!n)
    return { ...Wa.get(r) || {} };
  try {
    const a = await n.get(r), i = a == null ? void 0 : a[r];
    return i && typeof i == "object" ? { ...i } : {};
  } catch {
    return { ...Wa.get(r) || {} };
  }
}
async function si(e = "", t = "", { storageArea: r } = {}) {
  const n = String(e || "").trim(), a = String(t || "").trim();
  if (!n || !a) return null;
  const c = (await $c(n, r))[a] || null;
  return !c || c.userId !== n || c.jobContextId !== a ? null : c;
}
async function Vc(e = "", t = "", r = null, { storageArea: n } = {}) {
  const a = {
    mode: "original",
    jobContextId: t || "",
    resumeId: (r == null ? void 0 : r.id) || (r == null ? void 0 : r._id) || null,
    fileName: (r == null ? void 0 : r.originalFileName) || "Resume.pdf",
    optimizedResumeId: null,
    isJobSpecific: !1
  };
  if (!e || !t)
    return a;
  const i = await si(e, t, { storageArea: n });
  return !i || i.status !== "active" || !i.useJobSpecificResume || !i.jobSpecificResumeId ? a : {
    mode: "job_specific",
    jobContextId: i.jobContextId,
    resumeId: i.jobSpecificResumeId,
    optimizedResumeId: i.jobSpecificResumeId,
    originalResumeId: i.originalResumeId || a.resumeId,
    fileName: i.jobSpecificResumeFileName || a.fileName,
    isJobSpecific: !0
  };
}
async function Yc(e = "", { jobContextId: t = "", optimizedResumeId: r = null } = {}, { storageArea: n } = {}) {
  if (!r)
    return { ok: !0, mode: "original" };
  const a = await si(e, t, { storageArea: n });
  return !a || a.userId !== String(e || "").trim() || a.jobContextId !== String(t || "").trim() || a.status !== "active" || !a.useJobSpecificResume || a.jobSpecificResumeId !== r ? {
    ok: !1,
    error: "Selected document does not match this active job context. Upload aborted to prevent cross-job leakage."
  } : { ok: !0, mode: "job_specific", binding: a };
}
async function Kc(e) {
  if (!e) return "";
  if (typeof e.arrayBuffer == "function") {
    const t = await e.arrayBuffer(), r = new Uint8Array(t);
    let n = "";
    const a = 32768;
    for (let i = 0; i < r.length; i += a)
      n += String.fromCharCode(...r.subarray(i, i + a));
    return btoa(n);
  }
  return "";
}
function li(e = []) {
  const t = [], r = [], n = [];
  for (const a of Array.isArray(e) ? e : []) {
    if (!a || !a.id) continue;
    const i = String(a.type || "").toLowerCase();
    if (Fc(a)) {
      i === "file" ? n.push(a) : (i === "textarea" || i === "text" || i === "") && r.push(a);
      continue;
    }
    i === "file" && a.category === "resume_upload" && t.push(a);
  }
  return {
    resumeUploadFields: t,
    coverLetterTextFields: r,
    coverLetterFileFields: n,
    hasCoverLetterField: r.length > 0 || n.length > 0
  };
}
async function ci({
  userId: e,
  jobContextId: t,
  originalResume: r,
  targetTabId: n,
  resumeUploadFields: a = [],
  downloadOriginal: i,
  downloadJobSpecific: c,
  uploadFile: f,
  storageArea: s
}) {
  var v;
  if (!a.length || !n)
    return { attempted: !1, ok: !1, results: [] };
  const p = await Vc(e, t, r, {
    storageArea: s
  });
  if (!p.resumeId && !r)
    return { attempted: !1, ok: !1, results: [], reason: "No resume uploaded yet." };
  const o = await Yc(
    e,
    {
      jobContextId: t,
      optimizedResumeId: p.isJobSpecific ? p.optimizedResumeId : null
    },
    { storageArea: s }
  );
  if (!o.ok)
    return {
      attempted: !0,
      ok: !1,
      manualFallback: !0,
      reason: o.error,
      fileName: (r == null ? void 0 : r.originalFileName) || "Resume.pdf",
      isJobSpecific: !1,
      results: []
    };
  const l = p.isJobSpecific ? await c(p.optimizedResumeId) : await i();
  if (!(l != null && l.ok) || !l.blob)
    return {
      attempted: !0,
      ok: !1,
      manualFallback: !0,
      fileName: p.fileName,
      isJobSpecific: p.isJobSpecific,
      reason: (l == null ? void 0 : l.error) || "Could not retrieve resume file for upload.",
      status: l == null ? void 0 : l.status,
      results: []
    };
  const u = await Kc(l.blob), d = p.isJobSpecific ? p.fileName : l.fileName || (r == null ? void 0 : r.originalFileName) || "Resume.pdf", y = ((v = l.blob) == null ? void 0 : v.type) || (/\.docx$/i.test(d) ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "application/pdf"), g = [];
  let h = !1, N = !1;
  for (const O of a.slice(0, 2)) {
    const S = await f(n, {
      fieldId: O.id,
      fileKind: "resume",
      fileName: d,
      mimeType: y,
      base64Data: u
    });
    g.push({ fieldId: O.id, label: O.label || "Resume", fileName: d, ...S }), S != null && S.ok && S.verified ? h = !0 : N = !0;
  }
  return {
    attempted: !0,
    ok: h,
    verified: h,
    manualFallback: N && !h,
    fileName: d,
    isJobSpecific: p.isJobSpecific,
    results: g
  };
}
const zc = qr.HIGH;
function qc(e = {}) {
  const t = e == null ? void 0 : e.autofillMode, r = !!(e != null && e.aiAnswersOptIn);
  return t === Ye.ASK_FIRST ? Ye.ASK_FIRST : t === Ye.AUTO_WITH_AI_ANSWERS && r ? Ye.AUTO_WITH_AI_ANSWERS : Ye.AUTO_HIGH_CONFIDENCE;
}
function Br(e = {}) {
  return !!(e != null && e.autofillConsentGranted) && !!(e != null && e.aiAnswersOptIn) && qc(e) === Ye.AUTO_WITH_AI_ANSWERS;
}
const ui = /* @__PURE__ */ new Set([
  "text",
  "textarea",
  "select",
  "custom-select",
  "radio-group",
  "checkbox-group"
]), Hc = /* @__PURE__ */ new Set([
  "resume_upload",
  "resume_autofill_helper",
  "other_file_upload",
  "legal_declaration",
  "manual_only_question",
  "unstable_locator",
  "custom_combobox"
]);
function na(e) {
  return !e || e.alreadyCompletedInSession || !ui.has(e.type) || Hc.has(e.matchSource) || e.status === V.ALREADY_POPULATED || e.status === V.CONFLICT_EXISTING ? !1 : e.matchSource === "open_ended_question" || e.status === V.SKIPPED || e.status === V.NEEDS_REVIEW || e.status === V.MANUAL_ACTION_REQUIRED && e.matchSource !== "manual_only_question";
}
function di(e = []) {
  return (Array.isArray(e) ? e : []).filter((t) => na(t)).slice(0, 25).map((t) => ({
    fieldId: t.fieldId,
    label: t.label,
    fieldType: ui.has(t.type) ? t.type : "textarea",
    ...Array.isArray(t.options) && t.options.length > 0 ? { options: t.options.map((r) => String((r == null ? void 0 : r.label) || (r == null ? void 0 : r.value) || "").trim()).filter(Boolean).slice(0, 60) } : {}
  }));
}
function fi(e = [], t = []) {
  const r = /* @__PURE__ */ new Map();
  for (const n of Array.isArray(t) ? t : [])
    n != null && n.fieldId && r.set(n.fieldId, n);
  return (Array.isArray(e) ? e : []).map((n) => {
    const a = r.get(n.fieldId);
    return !a || !na(n) ? n : a.status === In.SENSITIVE ? {
      ...n,
      matchSource: "manual_only_question",
      aiStatus: In.SENSITIVE,
      aiAnswer: "",
      aiConfidence: 0,
      aiEvidenceSources: [],
      aiMissingInfo: a.missingInformation || ["Sensitive or personal question — answer manually."],
      aiWarnings: [],
      reason: "Sensitive or personal question — answer manually."
    } : {
      ...n,
      aiStatus: a.status,
      aiAnswer: typeof a.answer == "string" ? a.answer : "",
      aiConfidence: Number(a.confidence || 0),
      aiEvidenceSources: Array.isArray(a.evidenceSources) ? a.evidenceSources : [],
      aiMissingInfo: Array.isArray(a.missingInformation) ? a.missingInformation : [],
      aiWarnings: Array.isArray(a.warnings) ? a.warnings : [],
      aiUsedMemoryId: a.usedMemoryId || null,
      aiMemoryReevaluated: !!a.memoryReevaluated
    };
  });
}
function pi(e) {
  return !!(e && na(e) && !e.alreadyCompletedInSession && e.aiStatus === In.READY && e.aiConfidence >= zc && typeof e.aiAnswer == "string" && e.aiAnswer.trim().length > 0 && (!Array.isArray(e.aiWarnings) || e.aiWarnings.length === 0));
}
function Wc(e = [], { allowAiAnswers: t = !1 } = {}) {
  return (Array.isArray(e) ? e : []).filter((r) => !r || r.alreadyCompletedInSession ? !1 : !!(r.status === V.READY && r.confidence >= qr.HIGH && typeof r.proposedValue == "string" && r.proposedValue.trim().length > 0 || t && pi(r)));
}
function bi(e = [], { allowAiAnswers: t = !1 } = {}) {
  const r = Wc(e, { allowAiAnswers: t }), n = new Set(r.map((a) => a.fieldId));
  return (Array.isArray(e) ? e : []).map((a) => {
    const i = t && pi(a);
    return {
      fieldId: a.fieldId,
      label: a.label,
      expectedType: a.expectedType || a.type || "",
      expectedName: a.expectedName || "",
      expectedLabel: a.expectedLabel || a.label || "",
      ...a.sectionHeading ? { sectionHeading: a.sectionHeading } : {},
      matchSource: a.matchSource || null,
      approved: n.has(a.fieldId),
      value: i ? a.aiAnswer : a.proposedValue || "",
      allowOverwrite: !1,
      reason: i ? `Grounded AI answer (${Math.round(a.aiConfidence * 100)}% confidence).` : a.reason || ""
    };
  });
}
const Jc = "autofy_agent_session:", Xc = "autofy_agent_tab_sessions:", Qc = 20, Fn = /* @__PURE__ */ new Map();
function yi(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Zc(e) {
  const t = String(e || "").trim();
  return t ? `${Jc}${t}` : null;
}
function eu(e) {
  const t = String(e || "").trim();
  return t ? `${Xc}${t}` : null;
}
function tu({ userId: e, job: t = {}, tabId: r = null, taskId: n = null, mode: a = "autonomous", portalId: i = "" } = {}) {
  const c = (/* @__PURE__ */ new Date()).toISOString();
  return {
    id: n || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    taskId: n || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    workflow: "auto_apply",
    mode: a === "assisted" ? "assisted" : "autonomous",
    portalId: String(i || ""),
    userId: String(e || ""),
    tabId: Number.isInteger(r) ? r : null,
    job: {
      id: t.id || "",
      title: String(t.title || "").trim(),
      company: String(t.company || "").trim(),
      location: String(t.location || "").trim(),
      url: String(t.url || "").trim(),
      source: String(t.source || "").trim(),
      jobDescription: String(t.descriptionExcerpt || t.jobDescription || "").slice(0, 12e3)
    },
    currentUrl: String(t.url || "").trim(),
    stage: E.OPENING_JOB,
    message: "Opening job page...",
    adapterName: "",
    supportTier: "generic",
    stepCount: 0,
    entryHops: 0,
    filledTotal: 0,
    clickedNextFingerprints: [],
    actionSignatures: [],
    completedSteps: [],
    filledValues: [],
    aiDecisions: [],
    manualItems: [],
    pauseReason: "",
    verificationStatus: "pending",
    requiresFileUpload: !1,
    submissionEvidence: {
      confirmed: !1,
      confirmationText: "",
      confirmedAt: null,
      url: ""
    },
    startedAt: c,
    updatedAt: c
  };
}
async function ru(e, { chromeApi: t = yi() } = {}) {
  var a;
  const r = Zc(e == null ? void 0 : e.userId);
  if (!r || !e) return null;
  const n = { ...e, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
  if (Fn.set(r, n), (a = t == null ? void 0 : t.storage) != null && a.local)
    try {
      await t.storage.local.set({ [r]: n });
    } catch {
    }
  return await nu(n, { chromeApi: t }), n;
}
async function nu(e, { chromeApi: t = yi() } = {}) {
  var p, o;
  const r = eu(e == null ? void 0 : e.userId), n = (e == null ? void 0 : e.taskId) || (e == null ? void 0 : e.id);
  if (!r || !n) return null;
  let a = Fn.get(r) || {};
  if ((p = t == null ? void 0 : t.storage) != null && p.local)
    try {
      const l = await t.storage.local.get(r);
      l != null && l[r] && typeof l[r] == "object" && (a = l[r]);
    } catch {
    }
  const i = { ...e, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, c = { ...a, [n]: i }, f = Object.entries(c).sort((l, u) => {
    var d, y;
    return Date.parse(((d = u[1]) == null ? void 0 : d.updatedAt) || 0) - Date.parse(((y = l[1]) == null ? void 0 : y.updatedAt) || 0);
  }).slice(0, Qc), s = Object.fromEntries(f);
  if (Fn.set(r, s), (o = t == null ? void 0 : t.storage) != null && o.local)
    try {
      await t.storage.local.set({ [r]: s });
    } catch {
    }
  return i;
}
const au = "autofy_app_history:", ou = "autofy_auto_apply_history:", iu = 20, ge = Object.freeze({
  FILL_ASSISTED: "fill_assisted",
  AUTO_APPLY: "auto_apply"
}), mi = /* @__PURE__ */ new Map(), su = /* @__PURE__ */ new Set([
  "personal.firstName",
  "personal.lastName",
  "personal.fullName",
  "personal.email",
  "personal.phone",
  "personal.city",
  "personal.state",
  "personal.country",
  "personal.location",
  "personal.postalCode",
  "personal.address",
  "personal.linkedin",
  "personal.github",
  "personal.portfolio",
  "personal.website",
  "links.linkedin",
  "links.github",
  "links.portfolio",
  "links.website",
  "headline",
  "professional.headline",
  "professional.currentTitle"
]), lu = /\b(salary|ctc|compensation|expected pay|pay rate|hourly rate|notice period|joining date|start date|availab|relocat|work auth|authorized to work|visa|sponsor|citizenship|why (do you want|should we hire|this company|this role|join)|cover letter|tell us about yourself|describe your|relevant experience|strengths|weaknesses|agree|certify|declare|signature|acknowledge|consent|dob|birth|gender|pronoun|race|ethnic|veteran|disab|marital|criminal|background check|ssn|tax id|pan|aadhaar|passport|national id)\b/i, cu = /* @__PURE__ */ new Set([
  "open_ended_question",
  "manual_only_question",
  "legal_declaration",
  "cover_letter",
  "resume_upload"
]);
function gi(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function hi(e, t = ge.FILL_ASSISTED) {
  const r = String(e || "").trim();
  return r ? `${t === ge.AUTO_APPLY ? ou : au}${r}` : null;
}
function Ja(e) {
  return String(e || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function uu({ label: e = "", matchSource: t = "" } = {}) {
  if (cu.has(t))
    return { blocked: !0, reason: "Job-specific or manual-only field — never blindly reused." };
  const r = `${e} ${t}`;
  return On.test(r) || Ko.test(r) || Zn.test(r) || lu.test(r) ? {
    blocked: !0,
    reason: "Sensitive or context-dependent answer — confirm manually for each job."
  } : { blocked: !1, reason: "" };
}
function du(e = {}) {
  const t = String(e.label || "").trim(), r = String(e.matchSource || "").trim(), n = String(e.value ?? "").trim(), a = uu({ label: t, matchSource: r });
  return a.blocked ? { category: "context_dependent", reason: a.reason } : !n || n.length > 240 ? { category: "skip", reason: "Empty or too long for safe reuse." } : su.has(r) ? { category: "reusable_personal", reason: "Reusable profile/contact field." } : r && !r.startsWith("education.") && !r.startsWith("experience.") ? { category: "skip", reason: "Not marked safe for automatic cross-job reuse." } : /^(education|experience)\./.test(r) ? { category: "reusable_personal", reason: "Verified background entry." } : { category: "skip", reason: "Context-dependent or custom field." };
}
const De = Object.freeze({
  IN_PROGRESS: "in_progress",
  NEEDS_ATTENTION: "needs_attention",
  READY_TO_REVIEW: "ready_to_review",
  SUBMITTED_BY_USER: "submitted_by_user",
  SUBMITTED_CONFIRMED: "submitted_confirmed",
  SUBMISSION_UNCONFIRMED: "submission_unconfirmed",
  PAUSED: "paused"
});
function fu(e = "") {
  switch (String(e || "").toLowerCase()) {
    case "submitted_confirmed":
      return De.SUBMITTED_CONFIRMED;
    case "submission_unconfirmed":
      return De.SUBMISSION_UNCONFIRMED;
    case "submitted_by_user":
      return De.SUBMITTED_BY_USER;
    case "paused":
      return De.PAUSED;
    case "ready_to_review":
    case "ready_to_submit":
    case "completed":
      return De.READY_TO_REVIEW;
    case "needs_attention":
    case "incomplete":
    case "failed":
      return De.NEEDS_ATTENTION;
    default:
      return De.IN_PROGRESS;
  }
}
function Vt({
  userId: e,
  workflow: t = ge.FILL_ASSISTED,
  url: r = "",
  domain: n = "",
  companyName: a = "",
  jobTitle: i = "",
  location: c = "",
  status: f = De.IN_PROGRESS,
  coverLetterStatus: s = "none",
  pendingQuestionsCount: p = 0,
  resume: o = null,
  plan: l = [],
  fillResults: u = [],
  now: d = (/* @__PURE__ */ new Date()).toISOString()
} = {}) {
  const y = t === ge.AUTO_APPLY ? ge.AUTO_APPLY : ge.FILL_ASSISTED, g = il(r) || "", h = nn(r) || "", N = /* @__PURE__ */ new Map();
  for (const m of Array.isArray(l) ? l : [])
    m != null && m.fieldId && N.set(m.fieldId, m);
  const v = [], O = [], S = /* @__PURE__ */ new Set(), k = /* @__PURE__ */ new Set();
  let j = 0, Y = 0;
  for (const m of Array.isArray(u) ? u : []) {
    if (!(m != null && m.fieldId)) continue;
    const A = N.get(m.fieldId) || {}, T = m.label || A.label || m.fieldId, C = m.matchSource || A.matchSource || "", D = m.verified === !0 && (m.outcome === Ua.FILLED || m.outcome === Ua.ALREADY_POPULATED);
    D ? j += 1 : Y += 1;
    const I = m.filledValue ?? A.aiAnswer ?? A.proposedValue ?? A.currentValue ?? "", G = du({ label: T, matchSource: C, value: I });
    if (G.category === "reusable_personal" && D) {
      const P = C || Ja(T);
      P && !S.has(P) && (S.add(P), v.push({
        fieldId: m.fieldId,
        label: T,
        matchSource: C,
        value: String(I).trim(),
        category: "reusable_personal"
      }));
    } else if (G.category === "context_dependent") {
      const P = Ja(T);
      P && !k.has(P) && (k.add(P), O.push({
        label: T,
        matchSource: C,
        reason: G.reason
      }));
    }
  }
  const _ = g ? `${h}:${new URL(g).pathname}` : `${n}:${a}:${i}`;
  return {
    id: `app_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    stableKey: _,
    userId: String(e || ""),
    companyName: String(a || "").trim() || null,
    jobTitle: String(i || "").trim() || null,
    location: String(c || "").trim() || null,
    url: g || null,
    origin: h || null,
    domain: String(n || "").trim() || null,
    date: d,
    lastActivity: d,
    status: fu(f),
    coverLetterStatus: s,
    pendingQuestionsCount: Math.max(0, Number(p) || 0),
    resumeRef: o != null && o.originalFileName ? {
      fileName: String(o.originalFileName).slice(0, 120),
      uploadedAt: o.uploadedAt || null
    } : null,
    filledCount: j,
    skippedCount: Y,
    reusableFields: v.slice(0, 25),
    contextDependentFields: O.slice(0, 15),
    workflow: y,
    source: y === ge.AUTO_APPLY ? "auto_apply_agent" : "autofill_session"
  };
}
async function pu(e, { workflow: t = ge.FILL_ASSISTED, chromeApi: r = gi() } = {}) {
  var a;
  const n = hi(e, t);
  if (!n) return [];
  if (!((a = r == null ? void 0 : r.storage) != null && a.local))
    return [...mi.get(n) || []];
  try {
    const i = await r.storage.local.get(n);
    return (Array.isArray(i == null ? void 0 : i[n]) ? i[n] : []).filter((f) => f && typeof f == "object" && f.id).sort((f, s) => Date.parse(s.date || 0) - Date.parse(f.date || 0));
  } catch {
    return [];
  }
}
async function _i(e, t, { workflow: r = (t == null ? void 0 : t.workflow) || ge.FILL_ASSISTED, chromeApi: n = gi() } = {}) {
  var p;
  const a = hi(e, r);
  if (!a || !t || typeof t != "object")
    return [];
  const i = {
    ...t,
    workflow: r === ge.AUTO_APPLY ? ge.AUTO_APPLY : ge.FILL_ASSISTED
  }, f = (await pu(e, { workflow: r, chromeApi: n })).filter(
    (o) => !(i.stableKey && o.stableKey === i.stableKey)
  ), s = [i, ...f].slice(0, iu);
  if (mi.set(a, s), (p = n == null ? void 0 : n.storage) != null && p.local)
    try {
      await n.storage.local.set({ [a]: s });
    } catch {
    }
  return s;
}
const bu = Object.freeze([
  { id: "gmail", name: "Gmail", category: "email", pattern: /^mail\.google\.com$/i, isJobSite: !1, isEmailSite: !0, skipFormScan: !0 },
  { id: "linkedin", name: "LinkedIn", category: "job_portal", pattern: /(?:^|\.)linkedin\.com$/i, isJobSite: !0, isEmailSite: !1, skipFormScan: !1 },
  { id: "naukri", name: "Naukri", category: "job_portal", pattern: /(?:^|\.)naukri\.com$/i, isJobSite: !0, isEmailSite: !1, skipFormScan: !1 },
  { id: "unstop", name: "Unstop", category: "job_portal", pattern: /(?:^|\.)unstop\.com$/i, isJobSite: !0, isEmailSite: !1, skipFormScan: !1 },
  { id: "internshala", name: "Internshala", category: "job_portal", pattern: /(?:^|\.)internshala\.com$/i, isJobSite: !0, isEmailSite: !1, skipFormScan: !1 },
  { id: "indeed", name: "Indeed", category: "job_portal", pattern: /(?:^|\.)indeed\.(?:com|co\.in|co\.uk|ca)$/i, isJobSite: !0, isEmailSite: !1, skipFormScan: !1 },
  { id: "apna", name: "Apna", category: "job_portal", pattern: /(?:^|\.)apna\.co$/i, isJobSite: !0, isEmailSite: !1, skipFormScan: !1 },
  { id: "greenhouse", name: "Greenhouse", category: "ats", pattern: /(?:^|\.)greenhouse\.io$/i, isJobSite: !0, isEmailSite: !1, skipFormScan: !1 },
  { id: "lever", name: "Lever", category: "ats", pattern: /(?:^|\.)lever\.co$/i, isJobSite: !0, isEmailSite: !1, skipFormScan: !1 },
  { id: "workday", name: "Workday", category: "ats", pattern: /(?:myworkdayjobs|workday)\.com$/i, isJobSite: !0, isEmailSite: !1, skipFormScan: !1 },
  { id: "ashby", name: "Ashby", category: "ats", pattern: /(?:^|\.)ashbyhq\.com$/i, isJobSite: !0, isEmailSite: !1, skipFormScan: !1 },
  { id: "smartrecruiters", name: "SmartRecruiters", category: "ats", pattern: /(?:^|\.)smartrecruiters\.com$/i, isJobSite: !0, isEmailSite: !1, skipFormScan: !1 },
  { id: "workable", name: "Workable", category: "ats", pattern: /(?:^|\.)workable\.com$/i, isJobSite: !0, isEmailSite: !1, skipFormScan: !1 },
  { id: "icims", name: "iCIMS", category: "ats", pattern: /(?:^|\.)icims\.com$/i, isJobSite: !0, isEmailSite: !1, skipFormScan: !1 }
]);
function yu(e = "") {
  const t = String(e || "").trim();
  if (!t)
    return {
      id: "unknown",
      name: "",
      hostname: "",
      category: "unknown",
      isJobSite: !1,
      isEmailSite: !1,
      skipFormScan: !1
    };
  let r;
  try {
    r = new URL(t);
  } catch {
    return {
      id: "unknown",
      name: "",
      hostname: "",
      category: "unknown",
      isJobSite: !1,
      isEmailSite: !1,
      skipFormScan: !1
    };
  }
  if (r.protocol !== "http:" && r.protocol !== "https:")
    return {
      id: "browser_page",
      name: "Browser page",
      hostname: "",
      category: "browser_page",
      isJobSite: !1,
      isEmailSite: !1,
      skipFormScan: !0
    };
  const n = r.hostname.replace(/^www\./i, "").toLowerCase();
  if (n === "docs.google.com" && /\/forms\//i.test(r.pathname))
    return {
      id: "google_forms",
      name: "Google Forms",
      hostname: n,
      category: "form",
      isJobSite: !0,
      isEmailSite: !1,
      skipFormScan: !1
    };
  for (const a of bu)
    if (a.pattern.test(n))
      return {
        id: a.id,
        name: a.name,
        hostname: n,
        category: a.category,
        isJobSite: a.isJobSite,
        isEmailSite: a.isEmailSite,
        skipFormScan: a.skipFormScan
      };
  return {
    id: "web",
    name: n,
    hostname: n,
    category: "web",
    isJobSite: !1,
    isEmailSite: !1,
    skipFormScan: !1
  };
}
const mu = "content/contentScript.js";
function Si(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function gu(e) {
  return !!(e != null && e.scripting && typeof e.scripting.executeScript == "function");
}
function hu(e) {
  var t, r, n;
  try {
    return ((n = (r = (t = e == null ? void 0 : e.runtime) == null ? void 0 : t.getManifest) == null ? void 0 : r.call(t)) == null ? void 0 : n.permissions) || [];
  } catch {
    return [];
  }
}
async function _u(e, t, r = Si()) {
  try {
    return { ok: !0, response: await r.tabs.sendMessage(e, t) };
  } catch (n) {
    return { ok: !1, error: n };
  }
}
async function rt(e, { chromeApi: t = Si() } = {}) {
  var f, s, p, o;
  const r = await _u(e, { type: U.DETECTION_PING }, t);
  if (r.ok && ((f = r.response) != null && f.ok))
    return { ok: !0, via: "already_injected" };
  if (gu(t))
    try {
      return await t.scripting.executeScript({
        target: { tabId: e },
        files: [mu]
      }), { ok: !0, via: "popup_scripting" };
    } catch (l) {
      const u = Vo((l == null ? void 0 : l.message) || "");
      return {
        ok: !1,
        code: u.code,
        error: u.message
      };
    }
  if (t != null && t.runtime && typeof t.runtime.sendMessage == "function")
    try {
      const l = await t.runtime.sendMessage({
        type: U.DETECTION_INJECT,
        tabId: e
      });
      if (l != null && l.ok)
        return { ok: !0, via: "service_worker_scripting" };
      if (l != null && l.error)
        return { ok: !1, error: l.error, code: l.code };
    } catch {
    }
  const a = hu(t).includes("scripting");
  let i = "";
  try {
    i = ((o = (p = (s = t == null ? void 0 : t.runtime) == null ? void 0 : s.getManifest) == null ? void 0 : p.call(s)) == null ? void 0 : o.version) || "";
  } catch {
    i = "";
  }
  const c = i ? ` (version ${i})` : "";
  return {
    ok: !1,
    code: "SCRIPTING_UNAVAILABLE",
    error: a ? "Chrome scripting API is unavailable in this context. Close this popup, reload Autofy at chrome://extensions, and reopen it." : `The "scripting" permission is not active yet. Click Reload (↻) on Autofy at chrome://extensions${c}.`
  };
}
const Su = 120 * 1e3, et = /* @__PURE__ */ new Map();
let Nt = "", Xa = !1;
function Au() {
  var e, t;
  Xa || typeof chrome > "u" || !((t = (e = chrome.storage) == null ? void 0 : e.onChanged) != null && t.addListener) || (Xa = !0, chrome.storage.onChanged.addListener((r, n) => {
    var c, f, s, p, o, l, u, d;
    if (n !== "local" || !(r != null && r[tt])) return;
    const a = String(((f = (c = r[tt].oldValue) == null ? void 0 : c.user) == null ? void 0 : f.id) || ((p = (s = r[tt].oldValue) == null ? void 0 : s.user) == null ? void 0 : p._id) || "").trim(), i = String(((l = (o = r[tt].newValue) == null ? void 0 : o.user) == null ? void 0 : l.id) || ((d = (u = r[tt].newValue) == null ? void 0 : u.user) == null ? void 0 : d._id) || "").trim();
    (!i || a && a !== i) && (et.clear(), Nt = i);
  }));
}
async function Tu(e = "") {
  var r, n;
  Au();
  const t = String(e || "").trim();
  if (t) return t;
  try {
    const a = await le();
    return String(((r = a == null ? void 0 : a.user) == null ? void 0 : r.id) || ((n = a == null ? void 0 : a.user) == null ? void 0 : n._id) || "").trim();
  } catch {
    return "";
  }
}
async function Ai({ forceRefresh: e = !1, userId: t = "" } = {}) {
  var i;
  const r = await Tu(t);
  if (!r)
    return Nt && (et.clear(), Nt = ""), null;
  Nt && Nt !== r && et.delete(Nt), Nt = r;
  const n = Date.now(), a = et.get(r);
  if (!e && a && n - a.cachedAtMs < Su)
    return a.snapshot;
  try {
    const c = await Ns();
    if (c != null && c.ok && c.data && Array.isArray(c.data.questions)) {
      const f = {
        questions: c.data.questions,
        answers: Array.isArray(c.data.answers) ? c.data.answers : [],
        links: Array.isArray(c.data.links) ? c.data.links : []
      };
      return et.set(r, { snapshot: f, cachedAtMs: n }), f;
    }
    if ((c == null ? void 0 : c.status) === 401 || (c == null ? void 0 : c.status) === 403)
      return et.delete(r), null;
  } catch {
  }
  return ((i = et.get(r)) == null ? void 0 : i.snapshot) || null;
}
function Eu(e = "") {
  const t = String(e || "").trim();
  t ? et.delete(t) : et.clear();
}
function Sr() {
  return typeof globalThis.chrome < "u" ? globalThis.chrome : void 0;
}
async function wu(e) {
  const t = Sr();
  if (!(t != null && t.tabs) || !e)
    return {
      ok: !1,
      error: "Active browser tab is unavailable for scanning."
    };
  const r = await rt(e, { chromeApi: t });
  if (!r.ok)
    return r;
  try {
    const n = await t.tabs.sendMessage(e, {
      type: U.AUTOFILL_PREPARE_SCAN
    });
    return n != null && n.ok ? {
      ok: !0,
      result: n,
      observing: !!n.observing
    } : {
      ok: !1,
      error: (n == null ? void 0 : n.error) || "Could not scan the full application form."
    };
  } catch {
    return {
      ok: !1,
      error: "Lost connection to the page while scanning."
    };
  }
}
async function Ti(e, t, { monitorContext: r = null } = {}) {
  const n = Sr();
  if (!(n != null && n.tabs) || !e)
    return {
      ok: !1,
      error: "Active browser tab is unavailable for autofill."
    };
  const a = await rt(e, { chromeApi: n });
  if (!a.ok)
    return a;
  try {
    const i = await n.tabs.sendMessage(e, {
      type: U.AUTOFILL_EXECUTE,
      items: t,
      ...r ? { monitorContext: r } : {}
    });
    return i != null && i.ok ? {
      ok: !0,
      summary: i.summary,
      results: i.results || [],
      monitoring: !!i.monitoring
    } : {
      ok: !1,
      error: (i == null ? void 0 : i.error) || "Autofill could not be completed."
    };
  } catch {
    return {
      ok: !1,
      error: "Lost connection to the page. Rescan the page and try again."
    };
  }
}
async function Ei(e, { fieldId: t, fileKind: r = "resume", fileName: n, mimeType: a = "application/pdf", base64Data: i }) {
  const c = Sr();
  if (!(c != null && c.tabs) || !e || !t)
    return { ok: !1, manualFallback: !0, reason: "Active browser tab is unavailable for file upload." };
  const f = await rt(e, { chromeApi: c });
  if (!f.ok)
    return { ok: !1, manualFallback: !0, reason: f.error || "Could not access the page to upload the file." };
  try {
    const s = await c.tabs.sendMessage(e, {
      type: U.AUTOFILL_UPLOAD_FILE,
      fieldId: t,
      fileKind: r,
      fileName: n,
      mimeType: a,
      base64Data: i
    });
    return s != null && s.ok ? s : {
      ok: !1,
      manualFallback: !0,
      fileName: (s == null ? void 0 : s.fileName) || n,
      reason: (s == null ? void 0 : s.reason) || "Automatic file upload was blocked. Please upload manually."
    };
  } catch {
    return {
      ok: !1,
      manualFallback: !0,
      fileName: n,
      reason: "Lost connection to the page while uploading the file. Please upload manually."
    };
  }
}
async function wi(e, t) {
  const r = Sr();
  if (!(r != null && r.tabs) || !e || !t)
    return { ok: !0, summary: { sectionsProcessed: 0, entriesAdded: 0, entriesFilled: 0, entriesFailed: 0 }, sections: [] };
  const n = await rt(e, { chromeApi: r });
  if (!n.ok)
    return n;
  try {
    const a = await r.tabs.sendMessage(e, {
      type: U.AUTOFILL_FILL_REPEATABLE,
      profile: t
    });
    return a != null && a.ok ? a : {
      ok: !1,
      error: (a == null ? void 0 : a.error) || "Could not fill repeatable sections."
    };
  } catch {
    return {
      ok: !1,
      error: "Lost connection while adding repeatable entries."
    };
  }
}
async function Iu(e) {
  const t = Sr();
  if (!(t != null && t.tabs) || !e)
    return { ok: !0 };
  try {
    await t.tabs.sendMessage(e, {
      type: U.AUTOFILL_STOP
    });
  } catch {
  }
  return { ok: !0 };
}
function Nu(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
async function Ou(e, t, { timeoutMs: r = 3500, chromeApi: n = Nu() } = {}) {
  if (!(n != null && n.tabs) || !e)
    return { ok: !1, error: "Active browser tab is unavailable." };
  const a = await rt(e, { chromeApi: n });
  if (!a.ok)
    return a;
  try {
    const i = await n.tabs.sendMessage(e, {
      type: U.MULTIPAGE_WAIT_TRANSITION,
      previousFingerprint: t,
      timeoutMs: r
    });
    return i != null && i.ok ? i : {
      ok: !1,
      error: (i == null ? void 0 : i.error) || "Unable to detect a new step yet."
    };
  } catch {
    return {
      ok: !1,
      error: "Lost connection to the page. Click Rescan page to inspect the new step."
    };
  }
}
const cn = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9]), dt = cn.length, xn = "autofy_cta_retry:", Gn = "autofy_blocker_watch:", Ii = 3e4, ku = 12e4;
function Ni(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Oi(e) {
  return `${xn}${String(e || "")}`;
}
function Lu(e = "") {
  const t = String(e || "");
  return t.startsWith(xn) ? { kind: "cta_retry", taskId: t.slice(xn.length) } : t.startsWith(Gn) ? { kind: "blocker_watch", taskId: t.slice(Gn.length) } : null;
}
function ki(e) {
  return `${Gn}${String(e || "")}`;
}
function jn({
  jobKey: e = "",
  phase: t = "retrying",
  attempt: r = 0,
  nowMs: n = Date.now()
} = {}) {
  return {
    phase: t,
    // 'idle' | 'retrying' | 'monitoring' | 'found' | 'exhausted_unavailable' | 'stopped'
    attempt: Math.max(0, Number(r) || 0),
    maxAttempts: dt,
    lastStrategy: "",
    nextDelaySec: cn[0],
    nextCheckAtMs: null,
    monitorChecks: 0,
    jobKey: String(e || "").slice(0, 300),
    startedAtMs: n,
    updatedAtMs: n
  };
}
function Cu(e = null, { strategy: t = "", nowMs: r = Date.now() } = {}) {
  const n = e && typeof e == "object" ? e : jn({ nowMs: r }), a = (Number(n.attempt) || 0) + 1;
  if (a <= dt) {
    const f = cn[a - 1];
    return {
      ...n,
      phase: "retrying",
      attempt: a,
      maxAttempts: dt,
      lastStrategy: String(t || n.lastStrategy || "").slice(0, 80),
      nextDelaySec: f,
      nextCheckAtMs: r + f * 1e3,
      updatedAtMs: r
    };
  }
  const i = (Number(n.monitorChecks) || 0) + 1, c = Math.min(
    ku,
    Ii * Math.min(4, i)
  );
  return {
    ...n,
    phase: "monitoring",
    attempt: dt,
    maxAttempts: dt,
    lastStrategy: String(t || "comprehensive_monitor").slice(0, 80),
    nextDelaySec: Math.round(c / 1e3),
    nextCheckAtMs: r + c,
    monitorChecks: i,
    updatedAtMs: r
  };
}
async function Ve(e, t, { chromeApi: r = Ni(), kind: n = "cta_retry" } = {}) {
  var i;
  if (!e || !((i = r == null ? void 0 : r.alarms) != null && i.create))
    return { ok: !1, supported: !1 };
  const a = n === "blocker_watch" ? ki(e) : Oi(e);
  try {
    typeof r.alarms.clear == "function" && await r.alarms.clear(a);
    const c = Math.max(1e3, Number(t) || Ii), f = Math.max(0.5, c / 6e4);
    try {
      await r.alarms.create(a, { delayInMinutes: f });
    } catch {
      await r.alarms.create(a, { delayInMinutes: Math.max(1, f) });
    }
    return { ok: !0, supported: !0, alarmName: a, delayInMinutes: f };
  } catch {
    return { ok: !1, supported: !0 };
  }
}
async function Ne(e, { chromeApi: t = Ni() } = {}) {
  var n;
  if (!e || !((n = t == null ? void 0 : t.alarms) != null && n.clear))
    return !1;
  let r = !1;
  for (const a of [Oi(e), ki(e)])
    try {
      await t.alarms.clear(a) && (r = !0);
    } catch {
    }
  return r;
}
const Bn = "autofy_tasks_v1", Pu = 80, vu = 336 * 60 * 60 * 1e3, Ru = 300 * 1e3;
let $n = {}, Qa = Promise.resolve();
const un = /* @__PURE__ */ new Set(), aa = /* @__PURE__ */ new Set(), hr = /* @__PURE__ */ new Set(), Uu = 1200, Yt = /* @__PURE__ */ new Map(), pr = /* @__PURE__ */ new Map();
let Za = 0;
function Ar(e) {
  const t = Qa.then(e, e);
  return Qa = t.catch(() => {
  }), t;
}
function Pe(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function dn(e = "task") {
  return `${e}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function $r(e = {}, t = Date.now()) {
  const r = Object.entries(e || {}).filter(([, a]) => {
    if (!a || typeof a != "object" || !a.taskId) return !1;
    const i = Number(a.updatedAtMs || Date.parse(a.updatedAt || ""));
    return Number.isNaN(i) || a.status === M.RUNNING || a.status === M.WAITING || a.status === M.PAUSED ? !0 : t - i <= vu;
  });
  r.sort(
    (a, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(a[1].updatedAtMs || Date.parse(a[1].updatedAt || 0))
  );
  const n = {};
  for (const [a, i] of r.slice(0, Pu))
    n[a] = i;
  return n;
}
async function nt(e = Pe()) {
  var r;
  const t = (r = e == null ? void 0 : e.storage) == null ? void 0 : r.local;
  if (!t || typeof t.get != "function")
    return $r($n);
  try {
    const n = await t.get(Bn);
    return $r((n == null ? void 0 : n[Bn]) || {});
  } catch {
    return $r($n);
  }
}
async function Jt(e, t = Pe()) {
  var a;
  const r = $r(e);
  $n = r;
  const n = (a = t == null ? void 0 : t.storage) == null ? void 0 : a.local;
  if (n && typeof n.set == "function")
    try {
      await n.set({ [Bn]: r });
    } catch {
    }
  return r;
}
function Tr(e, t = Pe()) {
  var r;
  if ((r = t == null ? void 0 : t.runtime) != null && r.sendMessage)
    try {
      const n = t.runtime.sendMessage({
        type: U.TASK_UPDATED,
        taskId: (e == null ? void 0 : e.taskId) || null,
        task: e
      });
      n && typeof n.catch == "function" && n.catch(() => {
      });
    } catch {
    }
}
function Du(e, { syncBackend: t = !1 } = {}) {
  var s, p, o, l, u, d, y, g, h, N, v, O, S, k, j, Y, _, m, A, T, C, D;
  if (!t || !(e != null && e.taskId)) return;
  const r = {
    taskId: e.taskId,
    tabId: Number.isInteger(e.tabId) && e.tabId > 0 ? e.tabId : null,
    workflow: e.workflow || Se.AUTO_APPLY,
    mode: e.mode || "",
    portalId: String(e.portalId || "").slice(0, 80),
    portalName: String(e.portalName || "").slice(0, 120),
    status: e.status || M.RUNNING,
    stage: String(e.stage || "idle").slice(0, 80),
    stageMessage: String(e.message || e.stageMessage || "").slice(0, 500),
    progress: {
      current: Math.max(0, Number((s = e.progress) == null ? void 0 : s.current) || 0),
      total: Math.max(0, Number((p = e.progress) == null ? void 0 : p.total) || 0),
      filledCount: Math.max(0, Number((o = e.progress) == null ? void 0 : o.filledCount) || 0),
      stepsCompleted: Math.max(0, Number((l = e.progress) == null ? void 0 : l.stepsCompleted) || 0),
      submittedCount: Math.max(0, Number((u = e.progress) == null ? void 0 : u.submittedCount) || 0),
      targetLimit: ((d = e.progress) == null ? void 0 : d.targetLimit) === null || ((y = e.progress) == null ? void 0 : y.targetLimit) === void 0 ? null : Math.max(1, Number(e.progress.targetLimit)),
      unlimited: !!((g = e.progress) != null && g.unlimited)
    },
    jobContext: {
      jobId: String(((h = e.jobContext) == null ? void 0 : h.jobId) || ((N = e.jobContext) == null ? void 0 : N.id) || "").slice(0, 320),
      title: String(((v = e.jobContext) == null ? void 0 : v.title) || "").slice(0, 220),
      company: String(((O = e.jobContext) == null ? void 0 : O.company) || "").slice(0, 180),
      location: String(((S = e.jobContext) == null ? void 0 : S.location) || "").slice(0, 180),
      url: String(((k = e.jobContext) == null ? void 0 : k.url) || "").slice(0, 900)
    },
    pauseReason: String(e.pauseReason || "").slice(0, 200),
    error: String(e.error || "").slice(0, 500),
    recovery: {
      stepFingerprint: String(((j = e.recovery) == null ? void 0 : j.stepFingerprint) || "").slice(0, 180),
      entryHops: Math.max(0, Number((Y = e.recovery) == null ? void 0 : Y.entryHops) || 0),
      lastUrl: String(((_ = e.recovery) == null ? void 0 : _.lastUrl) || "").slice(0, 900),
      actionSignatures: Array.isArray((m = e.recovery) == null ? void 0 : m.actionSignatures) ? e.recovery.actionSignatures.slice(-40) : []
    },
    ...(A = e.submissionEvidence) != null && A.confirmed ? {
      submissionEvidence: {
        confirmed: !0,
        confirmationText: String(e.submissionEvidence.confirmationText || "").slice(0, 300),
        confirmedAt: e.submissionEvidence.confirmedAt || (/* @__PURE__ */ new Date()).toISOString(),
        url: String(e.submissionEvidence.url || ((T = e.jobContext) == null ? void 0 : T.url) || "").slice(0, 900)
      }
    } : {}
  }, n = JSON.stringify({
    status: r.status,
    stage: r.stage,
    stageMessage: r.stageMessage,
    current: r.progress.current,
    filledCount: r.progress.filledCount,
    submittedCount: r.progress.submittedCount,
    confirmed: !!((C = r.submissionEvidence) != null && C.confirmed),
    url: r.jobContext.url
  }), a = !!((D = r.submissionEvidence) != null && D.confirmed) || r.status === M.SUBMITTED || r.status === M.FAILED || r.status === M.STOPPED || r.status === M.PAUSED || r.status === M.COMPLETED;
  if (!a && pr.get(r.taskId) === n)
    return;
  const i = (I) => {
    const G = Yt.get(I);
    G && (Yt.delete(I), G.timer && clearTimeout(G.timer), !(Date.now() < Za) && (pr.set(I, G.signature), Promise.resolve().then(() => Os(G.payload)).then((P) => {
      if (P && !P.ok && P.status === 429) {
        const F = Math.min(60, Math.max(5, Number(P.retryAfterSeconds) || 15));
        Za = Date.now() + F * 1e3, pr.delete(I);
      }
    }).catch(() => {
      pr.delete(I);
    })));
  }, c = Yt.get(r.taskId);
  c != null && c.timer && clearTimeout(c.timer);
  const f = a ? null : setTimeout(() => i(r.taskId), Uu);
  Yt.set(r.taskId, { payload: r, signature: n, timer: f }), a && i(r.taskId);
}
function Mu({
  taskId: e = dn("task"),
  userId: t = "",
  tabId: r = null,
  parentTaskId: n = null,
  workflow: a = Se.AUTO_APPLY,
  mode: i = "",
  portalId: c = "",
  portalName: f = "",
  status: s = M.RUNNING,
  stage: p = "idle",
  message: o = "",
  jobContext: l = null,
  progress: u = {},
  recovery: d = {},
  allowAiAnswers: y = !1,
  selectedPortalIds: g = null,
  nowMs: h = Date.now()
} = {}) {
  const N = new Date(h).toISOString();
  return {
    taskId: e,
    userId: String(t || ""),
    tabId: Number.isInteger(r) && r > 0 ? r : null,
    parentTaskId: n || null,
    workflow: a,
    mode: i || "",
    portalId: c || "",
    portalName: f || "",
    status: s,
    stage: p,
    message: o,
    allowAiAnswers: !!y,
    ...Array.isArray(g) ? { selectedPortalIds: [...g] } : {},
    jobContext: l ? {
      jobId: String(l.jobId || l.id || ""),
      title: String(l.title || l.jobTitle || ""),
      company: String(l.company || l.companyName || ""),
      location: String(l.location || ""),
      url: String(l.url || l.sourceUrl || ""),
      jobDescription: String(l.jobDescription || l.descriptionExcerpt || "").slice(0, 12e3)
    } : null,
    progress: {
      current: Number(u.current) || 0,
      total: Number(u.total) || 0,
      filledCount: Number(u.filledCount) || 0,
      stepsCompleted: Number(u.stepsCompleted) || 0,
      submittedCount: Number(u.submittedCount) || 0,
      targetLimit: u.targetLimit === null || u.targetLimit === void 0 ? null : Number(u.targetLimit),
      unlimited: !!u.unlimited
    },
    pauseReason: "",
    error: "",
    aiDecisions: [],
    manualItems: [],
    recovery: {
      stepFingerprint: String(d.stepFingerprint || ""),
      entryHops: Number(d.entryHops) || 0,
      lastUrl: String(d.lastUrl || (l == null ? void 0 : l.url) || ""),
      actionSignatures: Array.isArray(d.actionSignatures) ? d.actionSignatures.slice(-40) : [],
      clickedNextFingerprints: Array.isArray(d.clickedNextFingerprints) ? d.clickedNextFingerprints.slice(-40) : [],
      processedJobUrls: Array.isArray(d.processedJobUrls) ? d.processedJobUrls.slice(-100) : [],
      childTabIds: Array.isArray(d.childTabIds) ? d.childTabIds.filter((v) => Number.isInteger(v) && v > 0).slice(-10) : [],
      ctaRetry: d.ctaRetry && typeof d.ctaRetry == "object" ? d.ctaRetry : null
    },
    submissionEvidence: {
      confirmed: !1,
      confirmationText: "",
      confirmedAt: null,
      url: ""
    },
    createdAt: N,
    updatedAt: N,
    updatedAtMs: h
  };
}
function oa(e) {
  return !e || hr.has(e) ? !1 : (hr.add(e), !0);
}
function ia(e) {
  hr.delete(e);
}
function Fu(e) {
  return hr.has(e);
}
function xu(e) {
  e && un.add(e);
}
function Li(e) {
  e && (aa.add(e), un.delete(e));
}
function Gu(e) {
  un.delete(e), aa.delete(e);
}
function pt(e) {
  return e ? aa.has(e) ? "stopped" : un.has(e) ? "paused" : null : null;
}
async function Je(e, { userId: t = "", chromeApi: r = Pe() } = {}) {
  if (!e) return null;
  const a = (await nt(r))[e] || null;
  return !a || t && a.userId && a.userId !== String(t) ? null : a;
}
function sa(e = "") {
  return e === M.RUNNING || e === M.WAITING || e === M.PAUSED;
}
async function Jr({ userId: e = "", workflow: t = "", status: r = "", tabId: n = null, activeOnly: a = !1 } = {}, { chromeApi: i = Pe() } = {}) {
  const c = await nt(i);
  let f = Object.values(c);
  return e && (f = f.filter((s) => s.userId === String(e))), t && (f = f.filter((s) => s.workflow === t)), r && (f = f.filter((s) => s.status === r)), a && (f = f.filter((s) => sa(s.status))), Number.isInteger(n) && (f = f.filter((s) => s.tabId === n)), f.sort((s, p) => Number(p.updatedAtMs || 0) - Number(s.updatedAtMs || 0)), f;
}
async function Xr(e, { userId: t = "", chromeApi: r = Pe() } = {}) {
  if (!e) return !1;
  const n = await Ar(async () => {
    const a = await nt(r), i = a[e];
    if (!i || t && i.userId && i.userId !== String(t))
      return !1;
    delete a[e];
    const c = Yt.get(e);
    return c != null && c.timer && clearTimeout(c.timer), Yt.delete(e), pr.delete(e), await Jt(a, r), !0;
  });
  return n && (Ne(e, { chromeApi: r }).catch(() => {
  }), Tr(null, r)), n;
}
async function ju({
  userId: e = "",
  workflow: t = "",
  chromeApi: r = Pe()
} = {}) {
  const n = await Ar(async () => {
    const a = await nt(r);
    let i = 0;
    for (const [c, f] of Object.entries(a))
      e && f.userId && f.userId !== String(e) || t && f.workflow !== t || sa(f.status) || (delete a[c], i += 1);
    return i > 0 && await Jt(a, r), i;
  });
  return n > 0 && Tr(null, r), { removedCount: n };
}
async function la(e, { chromeApi: t = Pe() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const r = await nt(t), n = Object.values(r).filter(
    (a) => {
      var i;
      return a.tabId === e || Array.isArray((i = a.recovery) == null ? void 0 : i.childTabIds) && a.recovery.childTabIds.includes(e);
    }
  ).sort((a, i) => Number(i.updatedAtMs || 0) - Number(a.updatedAtMs || 0));
  return n.find(
    (a) => a.status === M.RUNNING || a.status === M.WAITING || a.status === M.PAUSED
  ) || n[0] || null;
}
async function Ci(e, t, { chromeApi: r = Pe(), nowMs: n = Date.now() } = {}) {
  return !e || !Number.isInteger(t) || t <= 0 ? null : Ar(async () => {
    var p;
    const a = await nt(r), i = a[e];
    if (!i) return null;
    const c = Array.isArray((p = i.recovery) == null ? void 0 : p.childTabIds) ? i.recovery.childTabIds : [], f = Array.from(/* @__PURE__ */ new Set([...c, t])).slice(-10), s = {
      ...i,
      recovery: {
        ...i.recovery || {},
        childTabIds: f
      },
      updatedAtMs: n,
      updatedAt: new Date(n).toISOString()
    };
    return a[e] = s, await Jt(a, r), s;
  });
}
async function Pt(e, { chromeApi: t = Pe(), nowMs: r = Date.now(), broadcast: n = !0, syncBackend: a = !1 } = {}) {
  if (!(e != null && e.taskId)) return null;
  const i = await Ar(async () => {
    const c = await nt(t), s = c[e.taskId] || null || Mu({ ...e, nowMs: r }), p = {
      ...s.progress || {},
      ...e.progress || {}
    }, o = {
      ...s.recovery || {},
      ...e.recovery || {}
    }, l = e.jobContext === void 0 ? s.jobContext : e.jobContext ? { ...s.jobContext || {}, ...e.jobContext } : null, u = e.submissionEvidence ? { ...s.submissionEvidence || {}, ...e.submissionEvidence } : s.submissionEvidence;
    let d = e.status !== void 0 ? e.status : s.status;
    d === M.SUBMITTED && !(u != null && u.confirmed) && (d = M.WAITING);
    const y = {
      ...s,
      ...e,
      status: d,
      progress: p,
      recovery: o,
      jobContext: l,
      submissionEvidence: u,
      updatedAtMs: r,
      updatedAt: new Date(r).toISOString()
    };
    return c[y.taskId] = y, await Jt(c, t), y;
  });
  return n && Tr(i, t), a && Du(i, { syncBackend: !0 }), i;
}
function Ht(e, t, r = Pe()) {
  var a, i;
  if (!((a = r == null ? void 0 : r.tabs) != null && a.sendMessage) || !e) return;
  const n = /* @__PURE__ */ new Set();
  Number.isInteger(e.tabId) && e.tabId > 0 && n.add(e.tabId);
  for (const c of ((i = e.recovery) == null ? void 0 : i.childTabIds) || [])
    Number.isInteger(c) && c > 0 && n.add(c);
  for (const c of n)
    try {
      const f = r.tabs.sendMessage(c, t);
      f && typeof f.catch == "function" && f.catch(() => {
      });
    } catch {
    }
}
async function Pi(e, { userId: t = "", reason: r = "Paused by user.", chromeApi: n = Pe(), syncBackend: a = !1 } = {}) {
  var s, p, o, l, u;
  const i = await Je(e, { userId: t, chromeApi: n });
  if (!i) return null;
  if (xu(e), await Ne(e, { chromeApi: n }), Ht(i, { type: U.AGENT_STOP_CTA_WATCH }, n), i.status === M.SUBMITTED || i.status === M.STOPPED || i.status === M.COMPLETED)
    return i;
  const c = (s = i.recovery) != null && s.ctaRetry ? { ...i.recovery.ctaRetry, phase: "paused", nextCheckAtMs: null } : null, f = await Pt(
    {
      taskId: e,
      status: M.PAUSED,
      stage: "paused",
      pauseReason: r,
      message: r,
      ...c ? { recovery: { ctaRetry: c } } : {}
    },
    { chromeApi: n, syncBackend: a }
  );
  return Ht(
    f,
    {
      type: U.AGENT_TAB_PROGRESS_UPDATE,
      payload: {
        taskId: e,
        stage: "paused",
        message: r,
        jobTitle: ((p = f.jobContext) == null ? void 0 : p.title) || "",
        company: ((o = f.jobContext) == null ? void 0 : o.company) || "",
        jobUrl: ((l = f.jobContext) == null ? void 0 : l.url) || "",
        filledCount: ((u = f.progress) == null ? void 0 : u.filledCount) || 0,
        completedSteps: []
      }
    },
    n
  ), a && Promise.resolve().then(
    () => Nn(e, {
      status: M.PAUSED,
      stage: "paused",
      stageMessage: r,
      pauseReason: r
    })
  ).catch(() => {
  }), f;
}
async function Tn(e, {
  userId: t = "",
  reason: r = "Stopped by user.",
  chromeApi: n = Pe(),
  syncBackend: a = !1,
  removeOnStop: i = !1
} = {}) {
  var p;
  const c = await Je(e, { userId: t, chromeApi: n });
  if (!c) return null;
  if (Li(e), await Ne(e, { chromeApi: n }), Ht(c, { type: U.AGENT_STOP_CTA_WATCH }, n), Ht(
    c,
    { type: U.AGENT_TAB_PROGRESS_UPDATE, hide: !0, payload: { taskId: e, stage: "stopped" } },
    n
  ), c.status === M.SUBMITTED)
    return i && await Xr(e, { userId: t, chromeApi: n }), c;
  const f = (p = c.recovery) != null && p.ctaRetry ? { ...c.recovery.ctaRetry, phase: "stopped", nextCheckAtMs: null } : null;
  if (i)
    return await Xr(e, { userId: t, chromeApi: n }), a && Promise.resolve().then(
      () => Nn(e, {
        status: M.STOPPED,
        stage: "stopped",
        stageMessage: r
      })
    ).catch(() => {
    }), {
      ...c,
      status: M.STOPPED,
      stage: "stopped",
      pauseReason: "",
      message: r,
      ...f ? { recovery: { ...c.recovery || {}, ctaRetry: f } } : {}
    };
  const s = await Pt(
    {
      taskId: e,
      status: M.STOPPED,
      stage: "stopped",
      pauseReason: "",
      message: r,
      ...f ? { recovery: { ctaRetry: f } } : {}
    },
    { chromeApi: n, syncBackend: a }
  );
  return a && Promise.resolve().then(
    () => Nn(e, {
      status: M.STOPPED,
      stage: "stopped",
      stageMessage: r
    })
  ).catch(() => {
  }), s;
}
async function Bu({
  userId: e = "",
  workflow: t = "",
  chromeApi: r = Pe(),
  syncBackend: n = !1,
  removeOnStop: a = !1
} = {}) {
  const i = await Ar(async () => {
    var o;
    const c = await nt(r), f = Date.now(), s = new Date(f).toISOString();
    let p = 0;
    for (const [l, u] of Object.entries(c))
      e && u.userId !== String(e) || t && u.workflow !== t || (sa(u.status) ? (Li(u.taskId), Ne(u.taskId, { chromeApi: r }).catch(() => {
      }), Ht(u, { type: U.AGENT_STOP_CTA_WATCH }, r), Ht(
        u,
        { type: U.AGENT_TAB_PROGRESS_UPDATE, hide: !0, payload: { taskId: u.taskId, stage: "stopped" } },
        r
      ), a ? delete c[l] : (u.status = M.STOPPED, u.stage = "stopped", u.message = "Stopped by user (Stop All).", u.pauseReason = "", (o = u.recovery) != null && o.ctaRetry && (u.recovery.ctaRetry = { ...u.recovery.ctaRetry, phase: "stopped", nextCheckAtMs: null }), u.updatedAtMs = f, u.updatedAt = s), p += 1) : a && delete c[l]);
    return await Jt(c, r), p;
  });
  return Tr(null, r), n && Promise.resolve().then(() => ks()).catch(() => {
  }), { stoppedCount: i };
}
async function $u({
  chromeApi: e = Pe(),
  nowMs: t = Date.now()
} = {}) {
  var a, i, c, f, s, p, o, l;
  const r = await nt(e);
  let n = 0;
  for (const u of Object.values(r)) {
    const d = t - Number(u.updatedAtMs || 0) >= Ru, y = u.stage === "monitoring_page" || u.stage === "searching_cta" || ((i = (a = u.recovery) == null ? void 0 : a.ctaRetry) == null ? void 0 : i.phase) === "monitoring" || ((f = (c = u.recovery) == null ? void 0 : c.ctaRetry) == null ? void 0 : f.phase) === "retrying";
    if (u.status === M.RUNNING && (!hr.has(u.taskId) || d)) {
      if (y) {
        u.message = ((p = (s = u.recovery) == null ? void 0 : s.ctaRetry) == null ? void 0 : p.phase) === "monitoring" ? "Monitoring page changes for application CTA..." : `Searching for application CTA (Attempt ${((l = (o = u.recovery) == null ? void 0 : o.ctaRetry) == null ? void 0 : l.attempt) || 1} of 9)...`, u.updatedAtMs = t, u.updatedAt = new Date(t).toISOString(), n += 1;
        continue;
      }
      u.status = M.PAUSED, u.stage = "paused", u.pauseReason = "worker_restarted", u.message = "Paused safely after background restart. Click Resume to continue.", u.updatedAtMs = t, u.updatedAt = new Date(t).toISOString(), n += 1;
    }
  }
  return n > 0 && (await Jt(r, e), Tr(null, e)), { recovered: n };
}
async function vi(e, { chromeApi: t = Pe(), sinceMs: r = 0, parentTaskId: n = null } = {}) {
  var c, f;
  const a = await Jr({ userId: e }, { chromeApi: t }), i = /* @__PURE__ */ new Set();
  for (const s of a) {
    if (!((c = s.submissionEvidence) != null && c.confirmed) || n && s.parentTaskId !== n && s.taskId !== n) continue;
    if (r > 0) {
      const l = Date.parse(s.submissionEvidence.confirmedAt || s.updatedAt || "");
      if (Number.isFinite(l) && l < r) continue;
    }
    const p = s.submissionEvidence.url || ((f = s.jobContext) == null ? void 0 : f.url) || s.taskId, o = String(p).split("#")[0].split("?")[0].toLowerCase();
    i.add(o);
  }
  return i.size;
}
const Vn = "autofy_ats_patterns_v1", Vu = 60, eo = 10, Yu = /[@]|(?:\+?\d[\d\s()-]{6,}\d)|(?:https?:\/\/)|(?:bearer\s+)|(?:password|secret|token|ssn|aadhaar|pan\b)/i;
function Ku(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function zu(e = "", t = "") {
  if (e)
    try {
      const n = new URL(String(e)).hostname.toLowerCase().replace(/^www\./, "");
      if (n && n.length <= 120) return n;
    } catch {
    }
  return String(t || "").toLowerCase().replace(/[^a-z0-9_.-]+/g, "").slice(0, 60) || "";
}
function qu(e = "") {
  const t = String(e || "").replace(/\s+/g, " ").trim();
  return !t || t.length < 2 || t.length > 60 || Yu.test(t) ? "" : t;
}
function Fr(e = [], t = "") {
  const r = qu(t);
  if (!r) return Array.isArray(e) ? e.slice(0, eo) : [];
  const n = [r], a = r.toLowerCase();
  for (const i of Array.isArray(e) ? e : [])
    if (String(i || "").toLowerCase() !== a && (n.push(i), n.length >= eo))
      break;
  return n;
}
async function Hu(e) {
  var t, r;
  if (!((r = (t = e == null ? void 0 : e.storage) == null ? void 0 : t.local) != null && r.get)) return {};
  try {
    const n = await e.storage.local.get(Vn), a = n == null ? void 0 : n[Vn];
    return a && typeof a == "object" ? a : {};
  } catch {
    return {};
  }
}
async function Wu(e, t) {
  var r, n;
  if ((n = (r = t == null ? void 0 : t.storage) == null ? void 0 : r.local) != null && n.set)
    try {
      const a = Object.entries(e || {}).sort((i, c) => {
        var f, s;
        return Number(((f = c[1]) == null ? void 0 : f.updatedAtMs) || 0) - Number(((s = i[1]) == null ? void 0 : s.updatedAtMs) || 0);
      }).slice(0, Vu);
      await t.storage.local.set({ [Vn]: Object.fromEntries(a) });
    } catch {
    }
}
async function to({
  url: e = "",
  adapterName: t = "",
  ctaLabel: r = "",
  nextLabel: n = "",
  submitLabel: a = "",
  confirmationPhrase: i = "",
  failedStrategy: c = "",
  fieldsFilledCount: f = 0,
  success: s = !1
} = {}, { chromeApi: p = Ku(), nowMs: o = Date.now() } = {}) {
  const l = zu(e, t);
  if (!l) return null;
  const u = await Hu(p), d = u[l] || {
    adapterName: String(t || "").slice(0, 40),
    successfulCtaLabels: [],
    successfulNextLabels: [],
    successfulSubmitLabels: [],
    confirmationPhrases: [],
    failedStrategies: {},
    successCount: 0,
    failCount: 0,
    avgFieldsFilled: 0
  }, y = d.successCount + (s ? 1 : 0), g = d.failCount + (s ? 0 : 1), h = Math.max(0, Number(f) || 0), N = s && h > 0 ? Math.round((d.avgFieldsFilled * d.successCount + h) / Math.max(1, y)) : d.avgFieldsFilled, v = { ...d.failedStrategies || {} };
  if (c) {
    const S = String(c).replace(/[^a-z0-9_]+/gi, "").slice(0, 40);
    S && (v[S] = (Number(v[S]) || 0) + 1);
  }
  const O = {
    host: l,
    adapterName: String(t || d.adapterName || "").slice(0, 40),
    successfulCtaLabels: s ? Fr(d.successfulCtaLabels, r) : d.successfulCtaLabels,
    successfulNextLabels: Fr(d.successfulNextLabels, n),
    successfulSubmitLabels: s ? Fr(d.successfulSubmitLabels, a) : d.successfulSubmitLabels,
    confirmationPhrases: s ? Fr(d.confirmationPhrases, i) : d.confirmationPhrases,
    failedStrategies: v,
    successCount: y,
    failCount: g,
    avgFieldsFilled: N,
    updatedAtMs: o
  };
  return u[l] = O, await Wu(u, p), O;
}
const Ju = /tabs\s+cannot\s+be\s+edited\s+right\s+now|user\s+may\s+be\s+dragging\s+a\s+tab|no\s+current\s+window|tab\s+strip\s+is\s+locked/i, Xu = /\/(?:help|support|faq|faqs|career-?guide|career-?guidance|career-?advice|salary-?guide|salaries|blog|blogs|articles?|news|events?|about(?:-us)?|contact(?:-us)?|privacy(?:-policy)?|terms(?:-of-use|-and-conditions)?|cookies?|login|signin|sign-in|signup|sign-up|register|auth|account|settings|preferences|pricing|plans|for-employers|employers|recruiters|company-reviews|reviews)\b/i, Qu = /^(?:career\s+guid(?:e|ance)|career\s+advice|salary\s+guide|indeed\s+help|help\s+cent(?:er|re)|support|how\s+to\s+(?:write|build|prepare|apply)|resume\s+tips?|interview\s+tips?|blog|articles?|jobs?|careers?|openings?|apply|view\s+all|see\s+all|back|home|next|previous|login|sign\s*in|sign\s*up|register|forgot\s+password|privacy\s+policy|terms\s+(?:and|&)\s+conditions|contact\s+us|about\s+us|cookie\s+policy|employer\s+dashboard|post\s+a\s+job)$/i, Zu = /\/(?:jobs\/search|jobs\?|search\b|internships\/keywords-)|[?&](?:q|query|k|keywords|searchTerm)=/i, Ri = ["jk", "currentJobId", "jobId", "job_id", "gh_jid", "reqId", "id"];
function ed(e) {
  return new Promise((t) => setTimeout(t, e));
}
function td(e) {
  const t = String((e == null ? void 0 : e.message) || e || "");
  return Ju.test(t);
}
async function Ui(e, { maxAttempts: t = 5, baseDelayMs: r = 250, sleepFn: n = ed } = {}) {
  let a = null;
  for (let i = 1; i <= t; i += 1)
    try {
      return await e();
    } catch (c) {
      if (a = c, !td(c) || i === t)
        throw c;
      await n(r * i);
    }
  throw a;
}
async function Di(e, t, r) {
  var n;
  if (!((n = e == null ? void 0 : e.tabs) != null && n.create))
    throw new Error("Browser tab creation is unavailable.");
  return Ui(() => e.tabs.create(t), r);
}
async function xr(e, t, r, n) {
  var a;
  if (!((a = e == null ? void 0 : e.tabs) != null && a.update))
    throw new Error("Browser tab updates are unavailable.");
  return Ui(() => e.tabs.update(t, r), n);
}
function Qr({ url: e = "", title: t = "", allowSearchListing: r = !1 } = {}) {
  const n = String(t || "").replace(/\s+/g, " ").trim();
  if (n && Qu.test(n) || /\b(?:career\s+guid(?:e|ance)|indeed\s+help|help\s+cent(?:er|re)|salary\s+guide|privacy\s+policy|terms\s+of\s+service|terms\s+and\s+conditions|resume\s+builder)\b/i.test(n))
    return !0;
  if (!e) return !1;
  let a;
  try {
    a = new URL(e);
  } catch {
    return !0;
  }
  if (a.protocol !== "http:" && a.protocol !== "https:") return !0;
  const i = a.pathname.toLowerCase(), c = Ri.some((f) => {
    const s = a.searchParams.get(f);
    return !!(s && String(s).trim().length >= 3);
  });
  return !!(Xu.test(i) && !/\/apply\b|\/viewjob\b|\/jobs\/view\//i.test(i) || (i === "/" || /^\/[a-z]{2}(?:-[a-z]{2})?\/?$/i.test(i)) && !c || !r && Zu.test(a.pathname + a.search) && !c);
}
function fn({ url: e = "", company: t = "", title: r = "", location: n = "" } = {}) {
  const a = String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(), i = String(r || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(), c = String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (e)
    try {
      const f = new URL(e), s = f.hostname.toLowerCase().replace(/^www\./, ""), p = f.pathname.toLowerCase().replace(/\/+$/, "") || "/", o = [];
      for (const l of Ri) {
        const u = f.searchParams.get(l);
        u && o.push(`${l}=${String(u).trim().toLowerCase()}`);
      }
      if (o.length > 0)
        return `url:${s}${p}?${o.sort().join("&")}`;
      if (p !== "/" && p.length > 2)
        return i && /\/(?:careers?|jobs|openings|apply)\/?$/i.test(p) ? `url:${s}${p}::${a}::${i}${c ? `::${c}` : ""}` : `url:${s}${p}`;
    } catch {
    }
  return a && i ? `job:${a}::${i}${c ? `::${c}` : ""}` : String(e || `${a}::${i}`).split("#")[0].split("?")[0].trim().toLowerCase();
}
const rd = "autofy_applied_jobs_v1:", nd = 200, Vr = /* @__PURE__ */ new Map();
function Mi(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Fi(e) {
  const t = String(e || "").trim();
  return t ? `${rd}${t}` : null;
}
function xi(e = [], t = Date.now()) {
  return Array.isArray(e) ? e.filter((r) => {
    if (!r || r.status !== "submitted_confirmed") return !1;
    const n = Number(r.expiresAtMs || Date.parse(r.expiresAt || ""));
    if (!Number.isFinite(n)) {
      const a = Date.parse(r.appliedAt || "");
      return Number.isFinite(a) ? a + Lo > t : !1;
    }
    return n > t;
  }).sort((r, n) => (Date.parse(n.appliedAt || "") || 0) - (Date.parse(r.appliedAt || "") || 0)).slice(0, nd) : [];
}
async function Gi(e, { chromeApi: t = Mi(), nowMs: r = Date.now() } = {}) {
  var c, f, s, p;
  const n = Fi(e);
  if (!n) return [];
  let a = [];
  if ((f = (c = t == null ? void 0 : t.storage) == null ? void 0 : c.local) != null && f.get)
    try {
      const o = await t.storage.local.get(n);
      a = Array.isArray(o == null ? void 0 : o[n]) ? o[n] : [];
    } catch {
      a = Vr.get(n) || [];
    }
  else
    a = Vr.get(n) || [];
  const i = xi(a, r);
  if (i.length !== a.length && ((p = (s = t == null ? void 0 : t.storage) == null ? void 0 : s.local) != null && p.set))
    try {
      await t.storage.local.set({ [n]: i });
    } catch {
    }
  return Vr.set(n, i), i;
}
async function Zr(e, { url: t = "", company: r = "", title: n = "" } = {}, a = {}) {
  const i = fn({ url: t, company: r, title: n });
  return i ? (await Gi(e, a)).some((f) => f.jobKey === i) : !1;
}
async function ad(e, {
  jobTitle: t = "",
  companyName: r = "",
  portal: n = "",
  jobUrl: a = "",
  confirmationText: i = "",
  confirmed: c = !1,
  appliedAt: f = (/* @__PURE__ */ new Date()).toISOString()
} = {}, { chromeApi: s = Mi(), syncBackend: p = !1 } = {}) {
  var N, v;
  if (!c)
    return { ok: !1, error: "Only confirmed submissions can be added to Applied Jobs." };
  const o = Fi(e);
  if (!o)
    return { ok: !1, error: "Missing user identifier." };
  const l = fn({ url: a, company: r, title: t });
  if (!l)
    return { ok: !1, error: "Missing canonical job identifier." };
  const u = Date.parse(f) || Date.now(), d = u + Lo, y = {
    id: `applied_${u}_${Math.random().toString(36).slice(2, 7)}`,
    jobKey: l,
    jobTitle: String(t || "").trim().slice(0, 220),
    companyName: String(r || "").trim().slice(0, 180),
    portal: String(n || "").trim().slice(0, 120),
    jobUrl: String(a || "").trim().slice(0, 900),
    status: "submitted_confirmed",
    confirmationText: String(i || "").trim().slice(0, 300),
    appliedAt: new Date(u).toISOString(),
    expiresAt: new Date(d).toISOString(),
    expiresAtMs: d
  }, g = await Gi(e, { chromeApi: s, nowMs: Date.now() }), h = xi([
    y,
    ...g.filter((O) => O.jobKey !== l)
  ]);
  if (Vr.set(o, h), (v = (N = s == null ? void 0 : s.storage) == null ? void 0 : N.local) != null && v.set)
    try {
      await s.storage.local.set({ [o]: h });
    } catch {
    }
  return p && Promise.resolve().then(
    () => Ls({
      jobKey: l,
      jobTitle: y.jobTitle,
      companyName: y.companyName,
      portal: y.portal,
      jobUrl: y.jobUrl,
      confirmationText: y.confirmationText,
      confirmed: !0,
      appliedAt: y.appliedAt
    })
  ).catch(() => {
  }), { ok: !0, record: y };
}
const od = 8, id = 3, sd = 18e3;
function en(e) {
  return new Promise((t) => setTimeout(t, e));
}
function ji(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function ld(e) {
  switch (e) {
    case E.SUBMITTED:
      return M.SUBMITTED;
    case E.PAUSED:
      return M.PAUSED;
    case E.STOPPED:
      return M.STOPPED;
    case E.ERROR:
    case E.UNSUPPORTED:
    case E.JOB_UNAVAILABLE:
    case E.APPLICATION_BLOCKED:
      return M.FAILED;
    case E.WAITING_FOR_LOGIN:
    case E.WAITING_FOR_OTP:
    case E.WAITING_FOR_CAPTCHA:
    case E.WAITING_FOR_USER_INFO:
    case E.READY_FOR_REVIEW:
    case E.AWAITING_USER_SUBMISSION:
    case E.SUBMISSION_UNCONFIRMED:
      return M.WAITING;
    case E.SUBMITTING:
    case E.SEARCHING_CTA:
    case E.MONITORING_PAGE:
    case E.WAITING_FOR_PAGE_LOAD:
    case E.LISTING_DETECTED:
    case E.SELECTING_JOB:
    case E.OPENING_JOB_DETAILS:
    case E.INSPECTING_REQUIREMENTS:
    case E.OPENING_PORTAL:
    case E.FORM_DETECTED:
    default:
      return M.RUNNING;
  }
}
async function ro(e) {
  var t;
  if (!((t = e == null ? void 0 : e.tabs) != null && t.query)) return /* @__PURE__ */ new Set();
  try {
    const r = await e.tabs.query({});
    return new Set(r.map((n) => n == null ? void 0 : n.id).filter((n) => Number.isInteger(n) && n > 0));
  } catch {
    return /* @__PURE__ */ new Set();
  }
}
async function no(e, t, r, { timeoutMs: n = 2500, sleepFn: a = en } = {}) {
  var c;
  if (!((c = r == null ? void 0 : r.tabs) != null && c.query) || e.size === 0) return null;
  const i = Date.now() + n;
  for (; Date.now() < i; ) {
    try {
      const s = (await r.tabs.query({})).find(
        (p) => Number.isInteger(p == null ? void 0 : p.id) && p.id > 0 && !e.has(p.id) && (p.openerTabId === t || !Number.isInteger(p.openerTabId))
      );
      if (s != null && s.id) return s;
    } catch {
      return null;
    }
    await a(300);
  }
  return null;
}
async function cd(e, { chromeApi: t, timeoutMs: r = sd } = {}) {
  var a;
  if (!((a = t == null ? void 0 : t.tabs) != null && a.get)) return;
  const n = Date.now() + r;
  for (; Date.now() < n; ) {
    try {
      const i = await t.tabs.get(e);
      if ((i == null ? void 0 : i.status) === "complete" && /^https?:\/\//i.test(i.url || ""))
        return i;
    } catch {
      return null;
    }
    await en(350);
  }
  return null;
}
async function Bi(e, t, { chromeApi: r }) {
  const n = await rt(e, { chromeApi: r });
  if (!n.ok)
    return { ok: !1, error: n.error || "Could not inspect this page." };
  try {
    return await r.tabs.sendMessage(e, t) || { ok: !1, error: "No response from page." };
  } catch {
    return { ok: !1, error: "Lost connection to the page. Click Resume to continue." };
  }
}
async function $i({ taskId: e, tabId: t, userId: r = "" }, n = {}) {
  var u, d, y, g, h, N, v;
  const a = ji(n.chromeApi), i = n.sendTabMessage || ((O, S) => Bi(O, S, { chromeApi: a })), c = n.upsertTask || ((O) => Pt(O, { chromeApi: a, syncBackend: !!n.syncBackend })), f = n.getTask || ((O) => Je(O, { chromeApi: a }));
  if (!e || !Number.isInteger(t) || t <= 0)
    return { ok: !1, confirmed: !1 };
  const s = await f(e);
  if (!s || s.status === M.SUBMITTED)
    return { ok: !0, confirmed: !!((u = s == null ? void 0 : s.submissionEvidence) != null && u.confirmed), task: s };
  const p = await i(t, {
    type: U.AGENT_DETECT_SUBMISSION
  });
  if (!(p != null && p.ok) || !p.confirmed)
    return { ok: !0, confirmed: !1, task: s };
  const o = (/* @__PURE__ */ new Date()).toISOString(), l = await c({
    taskId: e,
    userId: r || s.userId || "",
    tabId: t,
    workflow: s.workflow || Se.AUTO_APPLY,
    status: M.SUBMITTED,
    stage: E.SUBMITTED,
    message: p.confirmationText ? `Submission confirmed: ${p.confirmationText}` : "Submission confirmed.",
    submissionEvidence: {
      confirmed: !0,
      confirmationText: String(p.confirmationText || "Submission confirmed").slice(0, 300),
      confirmedAt: o,
      url: String(p.url || ((d = s.jobContext) == null ? void 0 : d.url) || "").slice(0, 900)
    },
    progress: {
      ...s.progress || {},
      submittedCount: Math.max(1, Number((y = s.progress) == null ? void 0 : y.submittedCount) || 0)
    }
  });
  return (s.userId || r) && await _i(
    s.userId || r,
    Vt({
      userId: s.userId || r,
      workflow: ge.AUTO_APPLY,
      url: p.url || ((g = s.jobContext) == null ? void 0 : g.url) || "",
      companyName: ((h = s.jobContext) == null ? void 0 : h.company) || "",
      jobTitle: ((N = s.jobContext) == null ? void 0 : N.title) || "",
      location: ((v = s.jobContext) == null ? void 0 : v.location) || "",
      status: De.SUBMITTED_BY_USER,
      plan: [],
      fillResults: []
    }),
    { workflow: ge.AUTO_APPLY, chromeApi: a }
  ).catch(() => {
  }), { ok: !0, confirmed: !0, task: l };
}
async function zt({
  userId: e,
  job: t = {},
  existingSession: r = null,
  existingTabId: n = null,
  originListingTabId: a = null,
  taskId: i = null,
  parentTaskId: c = null,
  mode: f = pe.AUTONOMOUS,
  portalId: s = "",
  portalName: p = "",
  profile: o = null,
  resume: l = null,
  allowAiAnswers: u = !1,
  syncBackend: d = !1,
  removeCompletedOnSubmit: y = !1,
  onProgress: g = () => {
  },
  shouldStop: h = () => !1,
  getStopReason: N = () => E.STOPPED,
  startFromMonitor: v = !1
}, O = {}) {
  var ne, Z, Ae, ve, J, fe, je, B, ze, ae, Oe, bt, yt, ot, Rt, wr, Xt, mt, Qe, Qt, Ir, Me, Ut, Te, Dt, Zt, Mt, er, tr, Nr, Or, rr, it, st, H, be, yn, nr, ba, ya, ma, ga, ha, _a, Sa, Aa, Ta, Ea, wa;
  const S = ji(O.chromeApi), k = O.sendTabMessage || ((w, re) => Bi(w, re, { chromeApi: S })), j = O.executeAutofill || Ti, Y = O.waitForStepTransition || Ou, _ = O.fetchMemories || (async () => {
    var ye;
    const [w, re] = await Promise.all([
      Qo(e),
      Fo(100)
    ]), oe = re != null && re.ok && Array.isArray((ye = re.data) == null ? void 0 : ye.items) ? re.data.items : [];
    return [...w, ...oe];
  }), m = O.generateAiAnswers || Mo, A = O.loadPersonalLibrary || Ai, T = O.requestDecision || Is, C = O.saveHistory || ((w) => _i(e, w, {
    workflow: ge.AUTO_APPLY
  })), D = O.waitForTabReady || ((w) => cd(w, { chromeApi: S })), I = O.sleepFn || (async (w) => {
    const re = Math.max(0, Number(w) || 0);
    if (re <= 200) {
      await en(re);
      return;
    }
    let oe = 0;
    for (; oe < re; ) {
      if (pt(R) || h()) return;
      const ye = Math.min(100, re - oe);
      await en(ye), oe += ye;
    }
  }), G = O.saveSession || ((w) => ru(w, { chromeApi: S })), P = O.uploadResume === !1 ? null : O.uploadResume || (O.downloadOriginal || typeof ((ne = S == null ? void 0 : S.runtime) == null ? void 0 : ne.id) == "string" ? ci : null), F = O.upsertTask || ((w) => Pt(w, { chromeApi: S, syncBackend: d })), R = i || (r == null ? void 0 : r.taskId) || (r == null ? void 0 : r.id) || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, x = f === pe.ASSISTED || (r == null ? void 0 : r.mode) === pe.ASSISTED ? pe.ASSISTED : pe.AUTONOMOUS;
  let b = r ? {
    ...r,
    taskId: R,
    id: R,
    mode: x,
    portalId: s || r.portalId || "",
    portalName: p || r.portalName || "",
    workflow: ge.AUTO_APPLY,
    aiDecisions: Array.isArray(r.aiDecisions) ? r.aiDecisions : [],
    filledValues: Array.isArray(r.filledValues) ? r.filledValues : [],
    actionSignatures: Array.isArray(r.actionSignatures) ? r.actionSignatures : []
  } : tu({
    userId: e,
    job: t,
    tabId: Number.isInteger(n) ? n : null,
    taskId: R,
    mode: x,
    portalId: s
  });
  p && (b.portalName = p), oa(R);
  const L = async (w = {}) => {
    var K, Ee, gt, ht, _e, qe, Re, Ze, ar, _t, kr;
    const re = pt(R);
    if (re === "stopped" && w.stage !== E.STOPPED || re === "paused" && w.stage !== E.PAUSED)
      return b;
    b = { ...b, ...w, taskId: R, mode: x }, await G(b);
    const oe = ld(b.stage);
    await F({
      taskId: R,
      parentTaskId: c || null,
      userId: String(e || b.userId || ""),
      tabId: Number.isInteger(b.tabId) ? b.tabId : null,
      workflow: Se.AUTO_APPLY,
      mode: x,
      portalId: b.portalId || "",
      portalName: b.portalName || p || b.adapterName || "",
      status: oe,
      stage: b.stage,
      message: b.message || "",
      jobContext: {
        jobId: ((K = b.job) == null ? void 0 : K.id) || "",
        title: ((Ee = b.job) == null ? void 0 : Ee.title) || "",
        company: ((gt = b.job) == null ? void 0 : gt.company) || "",
        location: ((ht = b.job) == null ? void 0 : ht.location) || "",
        url: b.currentUrl || ((_e = b.job) == null ? void 0 : _e.url) || "",
        jobDescription: ((qe = b.job) == null ? void 0 : qe.jobDescription) || ""
      },
      progress: {
        current: b.stepCount || 0,
        total: Math.max(b.stepCount || 0, 1),
        filledCount: b.filledTotal || 0,
        stepsCompleted: ((Re = b.completedSteps) == null ? void 0 : Re.length) || 0,
        submittedCount: (Ze = b.submissionEvidence) != null && Ze.confirmed ? 1 : 0
      },
      pauseReason: b.pauseReason || "",
      error: b.stage === E.ERROR && b.message || "",
      allowAiAnswers: !!u,
      aiDecisions: (b.aiDecisions || []).slice(-10),
      manualItems: (b.manualItems || []).slice(-8),
      recovery: {
        stepFingerprint: ((ar = b.clickedNextFingerprints) == null ? void 0 : ar[b.clickedNextFingerprints.length - 1]) || "",
        entryHops: b.entryHops || 0,
        lastUrl: b.currentUrl || ((_t = b.job) == null ? void 0 : _t.url) || "",
        actionSignatures: (b.actionSignatures || []).slice(-40),
        clickedNextFingerprints: (b.clickedNextFingerprints || []).slice(-40),
        ...Array.isArray(b.childTabIds) ? { childTabIds: b.childTabIds.slice(-10) } : {},
        ctaRetry: b.ctaRetry || null
      },
      submissionEvidence: b.submissionEvidence
    });
    const ye = Number.isInteger(b.tabId) && b.tabId > 0 ? b.tabId : null;
    return ye && ye !== a && ((kr = S == null ? void 0 : S.tabs) != null && kr.sendMessage) && Promise.resolve().then(
      () => {
        var or, Be, St;
        return S.tabs.sendMessage(ye, {
          type: U.AGENT_TAB_PROGRESS_UPDATE,
          payload: {
            taskId: R,
            stage: b.stage,
            message: b.message || "",
            jobTitle: ((or = b.job) == null ? void 0 : or.title) || "",
            company: ((Be = b.job) == null ? void 0 : Be.company) || "",
            jobUrl: b.currentUrl || ((St = b.job) == null ? void 0 : St.url) || "",
            filledCount: b.filledTotal || 0,
            completedSteps: b.completedSteps || [],
            submissionEvidence: b.submissionEvidence || null
          }
        });
      }
    ).catch(() => {
    }), g(b), b;
  }, ee = async (w) => {
    await k(w, {
      type: U.AGENT_START_CTA_WATCH,
      taskId: R
    }).catch(() => null);
  }, W = async (w) => {
    await k(w, {
      type: U.AGENT_STOP_CTA_WATCH
    }).catch(() => null);
  }, Ue = async (w) => {
    var oe;
    !Number.isInteger(w) || w <= 0 || w === a || !(w === b.tabId || Array.isArray(b.childTabIds) && b.childTabIds.includes(w)) || !((oe = S == null ? void 0 : S.tabs) != null && oe.update) || await xr(S, w, { active: !0 }).catch(() => null);
  }, xe = async (w, re = "") => {
    var K, Ee, gt, ht, _e, qe, Re, Ze;
    if (!Number.isInteger(w) || w <= 0) return;
    const oe = Array.isArray(b.childTabIds) ? b.childTabIds : [], ye = Array.from(/* @__PURE__ */ new Set([...oe, w])).slice(-10);
    await Ci(R, w, { chromeApi: S }).catch(() => null), await Al(
      w,
      {
        title: ((K = b.job) == null ? void 0 : K.title) || "",
        jobTitle: ((Ee = b.job) == null ? void 0 : Ee.title) || "",
        company: ((gt = b.job) == null ? void 0 : gt.company) || "",
        companyName: ((ht = b.job) == null ? void 0 : ht.company) || "",
        location: ((_e = b.job) == null ? void 0 : _e.location) || "",
        jobDescription: ((qe = b.job) == null ? void 0 : qe.jobDescription) || "",
        url: re || ((Re = b.job) == null ? void 0 : Re.url) || "",
        sourceUrl: re || ((Ze = b.job) == null ? void 0 : Ze.url) || "",
        pageKind: "job_detail"
      },
      { chromeApi: S }
    ).catch(() => null), await L({ tabId: w, childTabIds: ye, ...re ? { currentUrl: re } : {} });
  }, at = async (w, re = "") => {
    const oe = {
      step: b.stepCount + 1,
      pagePurpose: (w == null ? void 0 : w.pagePurpose) || "other",
      nextAction: (w == null ? void 0 : w.nextAction) || "",
      targetLabel: (w == null ? void 0 : w.targetLabel) || "",
      reason: String((w == null ? void 0 : w.reason) || "").slice(0, 240),
      stepFingerprint: re,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }, ye = [...b.aiDecisions || [], oe].slice(-20);
    return await L({ aiDecisions: ye }), oe;
  }, ce = async () => {
    var ye;
    const w = pt(R);
    if (!h() && !w) return !1;
    const re = w === "paused" || N() === E.PAUSED ? E.PAUSED : E.STOPPED;
    await Ne(R, { chromeApi: S }).catch(() => {
    }), Number.isInteger(b.tabId) && b.tabId > 0 && await W(b.tabId);
    const oe = b.ctaRetry ? {
      ...b.ctaRetry,
      phase: re === E.PAUSED ? "paused" : "stopped",
      nextCheckAtMs: null
    } : null;
    if (re === E.STOPPED) {
      const K = await Je(R, { chromeApi: S }).catch(() => null);
      return b = {
        ...b,
        stage: E.STOPPED,
        message: "Automation stopped.",
        ...oe ? { ctaRetry: oe } : {}
      }, K ? await L({
        stage: E.STOPPED,
        pauseReason: "",
        message: "Automation stopped.",
        ...oe ? { ctaRetry: oe } : {}
      }) : Number.isInteger(b.tabId) && b.tabId > 0 && ((ye = S == null ? void 0 : S.tabs) != null && ye.sendMessage) && Promise.resolve().then(
        () => S.tabs.sendMessage(b.tabId, {
          type: U.AGENT_TAB_PROGRESS_UPDATE,
          hide: !0,
          payload: { taskId: R, stage: E.STOPPED }
        })
      ).catch(() => {
      }), g(b), !0;
    }
    return await L({
      stage: E.PAUSED,
      message: "Automation paused. Click Resume anytime to continue.",
      ...oe ? { ctaRetry: oe } : {}
    }), !0;
  };
  try {
    let w = b.tabId;
    if (!w) {
      if (!b.job.url || !/^https?:\/\//i.test(b.job.url))
        return L({
          stage: E.ERROR,
          message: "Job listing does not have a valid official application URL."
        });
      if (Qr({
        url: b.job.url,
        title: b.job.title,
        allowSearchListing: !0
      }))
        return L({
          stage: E.JOB_UNAVAILABLE,
          message: "Skipped non-job page (help, career guidance, article, or bare search URL)."
        });
      if (x === pe.AUTONOMOUS && await Zr(
        e,
        { url: b.job.url, company: b.job.company, title: b.job.title },
        { chromeApi: S }
      ))
        return L({
          stage: E.SUBMITTED,
          message: "Already submitted previously (skipped duplicate application)."
        });
      if (await L({
        stage: E.OPENING_JOB,
        message: "Opening job page..."
      }), !((Z = S == null ? void 0 : S.tabs) != null && Z.create))
        return L({
          stage: E.UNSUPPORTED,
          message: "Autonomous browser control requires running Autofy as a Chrome extension."
        });
      const K = await Di(S, {
        url: b.job.url,
        active: x === pe.ASSISTED
      });
      if (w = (K == null ? void 0 : K.id) || null, !w)
        return L({
          stage: E.ERROR,
          message: "Could not open job tab in Chrome."
        });
      await L({ tabId: w }), await D(w);
    }
    if (await ce()) return b;
    const re = await _();
    let oe = !!((Ae = b.job) != null && Ae.jobDescription && b.job.jobDescription.length >= 100);
    const ye = [];
    for (; b.stepCount < od; ) {
      if (await ce()) return b;
      if (!oe) {
        await L({
          stage: E.ANALYSING_JOB,
          message: "Analysing job description..."
        });
        const q = await k(w, {
          type: U.JOB_EXTRACT_DETAILS
        });
        q != null && q.ok && (oe = !0, await L({
          job: {
            ...b.job,
            title: q.jobTitle || b.job.title,
            company: q.companyName || b.job.company,
            location: q.location || b.job.location,
            jobDescription: q.jobDescription || b.job.jobDescription
          }
        }));
      }
      if (await ce()) return b;
      await L({
        stage: E.CHECKING_LOGIN,
        message: "Checking login status & page structure..."
      });
      const K = await k(w, {
        type: U.AGENT_INSPECT_PAGE,
        targetJob: b.job
      });
      if (!(K != null && K.ok))
        return L({
          stage: E.WAITING_FOR_PAGE_LOAD,
          pauseReason: "access_required",
          message: (K == null ? void 0 : K.error) || "Could not inspect this tab yet. Waiting for page access or load..."
        });
      const Ee = K.url || b.currentUrl;
      if (await L({
        currentUrl: Ee,
        adapterName: K.adapterName || "",
        supportTier: K.supportTier || "generic"
      }), K.isUnsupported)
        return await Ne(R, { chromeApi: S }), await W(w), L({
          stage: E.UNSUPPORTED,
          message: K.unsupportedNote || "This platform does not support automated applications. Complete it manually."
        });
      if (K.jobUnavailable)
        return await Ne(R, { chromeApi: S }), await W(w), L({
          stage: E.JOB_UNAVAILABLE,
          pauseReason: "job_unavailable",
          ctaRetry: {
            ...b.ctaRetry || jn(),
            phase: "exhausted_unavailable",
            nextCheckAtMs: null
          },
          message: K.jobUnavailableReason ? `Job unavailable: ${K.jobUnavailableReason}` : "This job posting appears expired or no longer accepting applications."
        });
      if (K.captchaDetected)
        return await ce() ? b : (await ee(w), await Ue(w), await Ve(R, 3e4, { chromeApi: S, kind: "blocker_watch" }), L({
          stage: E.WAITING_FOR_CAPTCHA,
          pauseReason: "captcha",
          message: "Waiting for CAPTCHA — complete verification on the page. Autofy will resume automatically."
        }));
      if (K.otpRequired)
        return await ce() ? b : (await ee(w), await Ue(w), await Ve(R, 3e4, { chromeApi: S, kind: "blocker_watch" }), L({
          stage: E.WAITING_FOR_OTP,
          pauseReason: "otp_required",
          message: K.otpReason || "Waiting for OTP — enter the code on the page. Autofy will resume automatically."
        }));
      if (K.loginRequired)
        return await ce() ? b : (await ee(w), await Ue(w), await Ve(R, 3e4, { chromeApi: S, kind: "blocker_watch" }), L({
          stage: E.WAITING_FOR_LOGIN,
          pauseReason: K.loginReason || "login_required",
          message: K.loginReason || "Waiting for login — sign in on the page. Autofy will resume automatically."
        }));
      K.loading && !K.hasApplicationForm && !K.applyEntryLabel && (await L({
        stage: E.WAITING_FOR_PAGE_LOAD,
        message: K.loadingReason || "Waiting for page loading..."
      }), await I(1e3), await D(w));
      const gt = ((J = (ve = K.scan) == null ? void 0 : ve.stepInfo) == null ? void 0 : J.stepFingerprint) || `step_${b.stepCount + 1}`, ht = !!(K.observation && T && !v);
      let _e = null;
      if (ht) {
        await L({
          stage: E.REASONING,
          message: "Understanding page structure and next step..."
        });
        try {
          const q = await T({
            observation: K.observation,
            jobContext: {
              jobTitle: b.job.title,
              companyName: b.job.company,
              location: b.job.location,
              jobDescription: String(b.job.jobDescription || "").slice(0, 3500)
            },
            history: (b.aiDecisions || []).slice(-8).map((ue) => ({
              step: ue.step,
              pagePurpose: ue.pagePurpose,
              nextAction: ue.nextAction,
              targetLabel: ue.targetLabel,
              stepFingerprint: ue.stepFingerprint || ""
            }))
          });
          q != null && q.ok && ((fe = q.data) != null && fe.decision) && (_e = q.data.decision, await at(_e, gt));
        } catch {
        }
      }
      if ((_e == null ? void 0 : _e.nextAction) === "stop_unsupported")
        return await Ne(R, { chromeApi: S }), await W(w), L({
          stage: E.UNSUPPORTED,
          pauseReason: "unsupported",
          message: _e.reason || "This application requires manual completion."
        });
      if ((_e == null ? void 0 : _e.nextAction) === "pause_captcha")
        return await ce() ? b : (await ee(w), await Ve(R, 3e4, { chromeApi: S, kind: "blocker_watch" }), L({
          stage: E.WAITING_FOR_CAPTCHA,
          pauseReason: "captcha",
          message: _e.reason || "Complete verification on the page — Autofy will resume automatically."
        }));
      if ((_e == null ? void 0 : _e.nextAction) === "pause_login")
        return await ce() ? b : (await ee(w), await Ve(R, 3e4, { chromeApi: S, kind: "blocker_watch" }), L({
          stage: E.WAITING_FOR_LOGIN,
          pauseReason: "login_required",
          message: _e.reason || "Sign in on the page — Autofy will resume automatically."
        }));
      if (!K.hasApplicationForm) {
        if (b.entryHops >= id)
          return await Ne(R, { chromeApi: S }), await W(w), L({
            stage: E.WAITING_FOR_USER_INFO,
            pauseReason: "form_not_found",
            message: "Could not open the application form after multiple navigation steps. Open the form manually on the page, then continue."
          });
        if (await L({
          stage: E.FINDING_FORM,
          message: "Finding application form..."
        }), K.isListingPage && !K.applyEntryLabel) {
          await L({
            stage: E.LISTING_DETECTED,
            message: "Finding job listings..."
          }), await L({
            stage: E.SELECTING_JOB,
            message: (je = b.job) != null && je.title ? `Selecting relevant job: ${b.job.title}` : "Selecting relevant job..."
          });
          const ke = await ro(S);
          let $ = await k(w, {
            type: U.AGENT_OPEN_JOB_CARD,
            targetJob: b.job
          });
          if (!($ != null && $.ok) && ($ != null && $.ambiguous) && Array.isArray($.candidates) && T)
            try {
              const we = await T({
                observation: {
                  ...K.observation,
                  visibleButtons: $.candidates.map((ie) => `${ie.title} — ${ie.company}`).slice(0, 6)
                },
                jobContext: {
                  jobTitle: b.job.title,
                  companyName: b.job.company,
                  location: b.job.location
                },
                history: []
              }), At = String(((ze = (B = we == null ? void 0 : we.data) == null ? void 0 : B.decision) == null ? void 0 : ze.targetLabel) || "").toLowerCase(), te = At ? $.candidates.find((ie) => At.includes(String(ie.title || "").toLowerCase())) : null;
              te && ($ = await k(w, {
                type: U.AGENT_OPEN_JOB_CARD,
                targetJob: b.job,
                preferredTitle: te.title,
                preferredListingId: te.listingId || ""
              }));
            } catch {
            }
          if ($ != null && $.ok) {
            if (await L({
              stage: E.OPENING_JOB_DETAILS,
              message: `Opening job details: ${$.label || ((ae = b.job) == null ? void 0 : ae.title) || "listing"}`,
              entryHops: b.entryHops + 1,
              job: {
                ...b.job,
                ...(Oe = $.job) != null && Oe.title ? { title: $.job.title } : {},
                ...(bt = $.job) != null && bt.company ? { company: $.job.company } : {},
                ...(yt = $.job) != null && yt.location ? { location: $.job.location } : {},
                ...(ot = $.job) != null && ot.url ? { url: $.job.url } : {}
              }
            }), oe = !1, $.action === "navigate_url" && $.targetUrl && ((Rt = S == null ? void 0 : S.tabs) != null && Rt.update))
              await xr(S, w, {
                url: $.targetUrl,
                active: x === pe.ASSISTED
              }), await D(w);
            else {
              const we = await no(ke, w, S, { sleepFn: I });
              we != null && we.id ? (w = we.id, await xe(we.id, we.url || $.targetUrl || ""), await D(w)) : (await I(900), await D(w));
            }
            await L({
              stage: E.INSPECTING_REQUIREMENTS,
              message: "Inspecting job requirements..."
            });
            continue;
          }
          if (($ == null ? void 0 : $.reason) === "job_unavailable")
            return L({
              stage: E.JOB_UNAVAILABLE,
              pauseReason: "job_unavailable",
              message: $.message || "Job listing is unavailable."
            });
          if (($ == null ? void 0 : $.reason) === "no_reliable_match" || ($ == null ? void 0 : $.reason) === "missing_target_identity" || ($ == null ? void 0 : $.reason) === "ambiguous_cards")
            return await Ne(R, { chromeApi: S }), L({
              stage: E.APPLICATION_BLOCKED,
              pauseReason: $.reason,
              message: $.message || "Could not reliably identify the intended job listing."
            });
        }
        const q = Array.isArray(b.actionSignatures) ? b.actionSignatures : [];
        let ue = v && b.ctaRetry ? { ...b.ctaRetry } : jn({ jobKey: ((wr = b.job) == null ? void 0 : wr.url) || "" }), z = null, We = null;
        const $e = v ? 1 : dt;
        for (let ke = 0; ke < $e; ke += 1) {
          if (await ce()) return b;
          const $ = v ? Math.min(8, (ue.monitorChecks || 0) % 9) : ke, we = Cu(ue, {
            strategy: `strategy_${$ + 1}`
          });
          ue = we;
          const At = we.phase === "monitoring";
          await L({
            stage: At ? E.MONITORING_PAGE : E.SEARCHING_CTA,
            ctaRetry: ue,
            message: At ? "Monitoring page changes for application CTA..." : `Searching for application CTA — Attempt ${we.attempt} of ${dt}...`
          }), ($ === 2 || $ === 5) && await k(w, {
            type: U.AGENT_SCROLL_DISCOVER,
            maxSteps: 3
          }).catch(() => null);
          const te = await k(w, {
            type: U.AGENT_DISCOVER_CTA,
            strategyIndex: $,
            targetJob: b.job,
            inActiveWorkflow: b.stepCount > 0,
            visitedSignatures: q
          });
          if (!te || !te.ok && !te.reason) {
            const ie = await k(w, {
              type: U.AGENT_CLICK_APPLY
            });
            if (ie != null && ie.ok) {
              We = ie;
              break;
            }
            if ((ie == null ? void 0 : ie.reason) === "not_found" && ke === $e - 1)
              break;
            if (!(ie != null && ie.ok) && (ie != null && ie.reason) && ie.reason !== "not_found")
              return L({
                stage: E.PAUSED,
                pauseReason: ie.reason,
                message: ie.message || "Open the application form manually on the page, then click Resume."
              });
          } else if (te.ok) {
            if (te.formAlreadyVisible) {
              z = { formAlreadyVisible: !0 };
              break;
            } else if (te.found && te.best) {
              z = te;
              break;
            }
          } else {
            if (te.reason === "job_unavailable")
              return await Ne(R, { chromeApi: S }), await W(w), L({
                stage: E.JOB_UNAVAILABLE,
                pauseReason: "job_unavailable",
                ctaRetry: { ...ue, phase: "exhausted_unavailable", nextCheckAtMs: null },
                message: te.message || "This job is expired or no longer accepting applications."
              });
            if (te.reason === "captcha")
              return await ce() ? b : (await ee(w), await Ve(R, 3e4, { chromeApi: S, kind: "blocker_watch" }), L({
                stage: E.WAITING_FOR_CAPTCHA,
                pauseReason: "captcha",
                message: te.message || "Complete CAPTCHA verification — Autofy will resume automatically."
              }));
            if (te.reason === "otp")
              return await ce() ? b : (await ee(w), await Ve(R, 3e4, { chromeApi: S, kind: "blocker_watch" }), L({
                stage: E.WAITING_FOR_OTP,
                pauseReason: "otp_required",
                message: te.message || "Enter OTP verification code — Autofy will resume automatically."
              }));
            if (te.reason === "login")
              return await ce() ? b : (await ee(w), await Ve(R, 3e4, { chromeApi: S, kind: "blocker_watch" }), L({
                stage: E.WAITING_FOR_LOGIN,
                pauseReason: "login_required",
                message: te.message || "Sign in on the page — Autofy will resume automatically."
              }));
          }
          if (ke < $e - 1) {
            const ie = cn[ke] || 9;
            await I(ie * 1e3);
          }
        }
        if (z != null && z.formAlreadyVisible) {
          await Ne(R, { chromeApi: S }), await W(w), await L({
            stage: E.FORM_DETECTED,
            ctaRetry: { ...ue, phase: "found", nextCheckAtMs: null },
            message: "Application form detected."
          });
          continue;
        }
        if (!z && !We) {
          if (await ce()) return b;
          await ee(w);
          const ke = (ue.monitorChecks || 0) + 1, $ = Math.min(45e3, 15e3 + Math.min(ke, 6) * 5e3);
          return await Ve(R, $, { chromeApi: S, kind: "cta_retry" }), L({
            stage: E.MONITORING_PAGE,
            ctaRetry: {
              ...ue,
              phase: "monitoring",
              attempt: ue.attempt || dt,
              monitorChecks: ke,
              nextCheckAtMs: Date.now() + $
            },
            message: "Looking for application form"
          });
        }
        await Ne(R, { chromeApi: S });
        let X = We;
        if (z != null && z.best) {
          let ke = z.best.label, $ = z.best.signature;
          if (z.ambiguous && T && Array.isArray(z.candidates))
            try {
              const te = await T({
                observation: {
                  ...K.observation,
                  visibleButtons: z.candidates.map((Sn) => Sn.label).slice(0, 8)
                },
                jobContext: {
                  jobTitle: b.job.title,
                  companyName: b.job.company,
                  location: b.job.location
                },
                history: []
              }), ie = String(((mt = (Xt = te == null ? void 0 : te.data) == null ? void 0 : Xt.decision) == null ? void 0 : mt.targetLabel) || "").trim().toLowerCase(), _n = ie ? z.candidates.find((Sn) => Sn.label.toLowerCase() === ie) : null;
              _n && (ke = _n.label, $ = _n.signature);
            } catch {
            }
          const we = await ro(S);
          if (X = await k(w, {
            type: U.AGENT_CLICK_CTA,
            strategyIndex: z.strategyIndex ?? 8,
            preferredLabel: ke,
            preferredSignature: $,
            targetJob: b.job,
            inActiveWorkflow: b.stepCount > 0,
            visitedSignatures: q
          }), !(X != null && X.ok))
            return await ce() ? b : L({
              stage: E.MONITORING_PAGE,
              ctaRetry: { ...ue, phase: "monitoring" },
              message: (X == null ? void 0 : X.message) || "Monitoring page changes for application CTA..."
            });
          const At = X.signature ? Array.from(/* @__PURE__ */ new Set([...q, X.signature])).slice(-40) : q;
          if (await to(
            {
              url: Ee,
              adapterName: b.adapterName || "",
              ctaLabel: X.label || ke || "",
              success: !0
            },
            { chromeApi: S }
          ).catch(() => null), await L({
            entryHops: b.entryHops + 1,
            actionSignatures: At,
            ctaRetry: { ...ue, phase: "found", nextCheckAtMs: null },
            stage: X.isExternal ? E.OPENING_PORTAL : E.OPENING_JOB_DETAILS,
            message: X.isExternal ? `Opening application portal (${X.label || "Apply"})...` : `Clicked ${X.label || "Apply"} — verifying application flow...`
          }), X.action === "navigate_url" && X.targetUrl && ((Qe = S == null ? void 0 : S.tabs) != null && Qe.update))
            await xr(S, w, {
              url: X.targetUrl,
              active: x === pe.ASSISTED
            }), await D(w);
          else {
            const te = await no(we, w, S, { sleepFn: I });
            te != null && te.id ? (w = te.id, await xe(te.id, te.url || X.targetUrl || ""), await D(w)) : (await I(900), await D(w));
          }
          continue;
        }
        await L({
          entryHops: b.entryHops + 1,
          ctaRetry: { ...ue, phase: "found", nextCheckAtMs: null }
        }), X.action === "navigate_url" && X.targetUrl && ((Qt = S == null ? void 0 : S.tabs) != null && Qt.update) ? (await xr(S, w, { url: X.targetUrl, active: x === pe.ASSISTED }), await D(w)) : (await I(900), await D(w));
        continue;
      }
      await Ne(R, { chromeApi: S }), await W(w), await L({
        stage: E.FORM_DETECTED,
        message: "Application form detected."
      });
      let qe = K;
      const Re = await k(w, {
        type: U.AGENT_SCROLL_DISCOVER,
        maxSteps: 3
      }).catch(() => null);
      (Re != null && Re.scrolledWindow || Re != null && Re.scrolledModal || Re != null && Re.discoveredMore) && (qe = await k(w, {
        type: U.AGENT_INSPECT_PAGE
      }) || K);
      const Ze = Array.isArray((Ir = qe.scan) == null ? void 0 : Ir.fields) ? qe.scan.fields : Array.isArray((Me = K.scan) == null ? void 0 : Me.fields) ? K.scan.fields : [], ar = Ze.some((q) => q.type === "file"), _t = ((Te = (Ut = qe.scan) == null ? void 0 : Ut.stepInfo) == null ? void 0 : Te.stepFingerprint) || ((Zt = (Dt = K.scan) == null ? void 0 : Dt.stepInfo) == null ? void 0 : Zt.stepFingerprint) || `step_${b.stepCount + 1}`;
      await L({
        stage: E.FILLING_DETAILS,
        message: "Filling details from profile, Answer Memory & library...",
        requiresFileUpload: b.requiresFileUpload || ar
      });
      const kr = await Promise.resolve().then(() => A({ userId: e || b.userId || "" })).catch(() => null), or = (((Mt = o == null ? void 0 : o.education) == null ? void 0 : Mt.length) || 0) > 0 || (((er = o == null ? void 0 : o.experience) == null ? void 0 : er.length) || 0) + (((tr = o == null ? void 0 : o.internships) == null ? void 0 : tr.length) || 0) > 0 || (((Nr = o == null ? void 0 : o.projects) == null ? void 0 : Nr.length) || 0) > 0 || (((Or = o == null ? void 0 : o.certifications) == null ? void 0 : Or.length) || 0) > 0;
      let Be = oi({
        fields: Ze,
        profile: o,
        answerMemories: re,
        personalLibrary: kr,
        jobContext: {
          jobTitle: ((rr = b.job) == null ? void 0 : rr.title) || "",
          companyName: ((it = b.job) == null ? void 0 : it.company) || "",
          jobDescription: ((st = b.job) == null ? void 0 : st.jobDescription) || ""
        },
        hasUploadedResume: !!l,
        deferRepeatableSections: or
      });
      const St = u ? di(Be) : [];
      if (u && St.length > 0) {
        await L({
          stage: E.ANSWERING_QUESTIONS,
          message: `Completing ${St.length} application question${St.length === 1 ? "" : "s"}...`
        });
        const q = await m({
          questions: St,
          jobContext: {
            jobTitle: b.job.title,
            companyName: b.job.company,
            location: b.job.location,
            jobDescription: b.job.jobDescription
          }
        });
        q != null && q.ok && Array.isArray((H = q.data) == null ? void 0 : H.answers) && (Be = fi(Be, q.data.answers));
      }
      if (await ce()) return b;
      const Ia = bi(Be, { allowAiAnswers: u });
      let mn = 0;
      const gn = [];
      if (Ia.length > 0) {
        const q = await j(w, Ia);
        if (q != null && q.ok) {
          const ue = q.results || [];
          ye.push(...ue);
          for (const z of ue)
            z.verified && z.outcome === "filled" && (mn += 1, gn.push({
              fieldId: z.fieldId,
              label: z.label || z.fieldId,
              verified: !0
            }));
        }
      }
      const Ft = [];
      if (ar && l) {
        const q = li(Ze);
        if (q.resumeUploadFields.length > 0 && P) {
          await L({
            stage: E.UPLOADING_RESUME,
            message: "Uploading resume..."
          });
          const ue = ii({
            url: Ee,
            jobTitle: ((be = b.job) == null ? void 0 : be.title) || "",
            companyName: ((yn = b.job) == null ? void 0 : yn.company) || "",
            tabId: w
          }), z = await P({
            userId: e,
            jobContextId: ue,
            originalResume: l,
            targetTabId: w,
            resumeUploadFields: q.resumeUploadFields,
            downloadOriginal: O.downloadOriginal || Uo,
            downloadJobSpecific: O.downloadJobSpecific || Do,
            uploadFile: O.uploadFile || Ei
          }).catch(() => null);
          z != null && z.verified ? gn.push({
            fieldId: "resume_upload",
            label: `Resume (${z.fileName})`,
            verified: !0
          }) : Ft.push(
            `Attach your saved resume (${l.originalFileName || "Resume.pdf"}) manually on the page.`
          );
        } else
          Ft.push(
            "Attach your saved resume file manually on the page (if blocked by browser security)."
          );
      }
      or && !await ce() && (O.executeRepeatableSections || typeof ((nr = S == null ? void 0 : S.runtime) == null ? void 0 : nr.id) == "string") && await (O.executeRepeatableSections || wi)(w, o).catch(() => null), await L({
        stage: E.VERIFYING,
        message: "Verifying application fields..."
      });
      let Ie = await k(w, {
        type: U.AGENT_INSPECT_PAGE
      });
      const xt = (Ie == null ? void 0 : Ie.controls) || K.controls;
      if (!(xt != null && xt.hasNextControl) && !(xt != null && xt.hasSubmitControl)) {
        const q = await k(w, {
          type: U.AGENT_SCROLL_DISCOVER,
          maxSteps: 4
        }).catch(() => null);
        (q != null && q.scrolledWindow || q != null && q.scrolledModal || q != null && q.discoveredMore) && (Ie = await k(w, {
          type: U.AGENT_INSPECT_PAGE
        }) || Ie);
      }
      const He = ((ba = Ie == null ? void 0 : Ie.validation) == null ? void 0 : ba.invalidFields) || [], Lr = ((ya = Ie == null ? void 0 : Ie.validation) == null ? void 0 : ya.emptyRequired) || [];
      Lr.length > 0 && Ft.push(`Required fields still empty: ${Lr.slice(0, 4).join(", ")}`), He.length > 0 && Ft.push(`Check validation on: ${He.slice(0, 3).join(", ")}`);
      const ir = b.filledTotal + mn, os = [
        ...b.completedSteps,
        {
          stepNumber: b.stepCount + 1,
          label: ((ga = (ma = K.scan) == null ? void 0 : ma.stepInfo) == null ? void 0 : ga.stepLabel) || `Step ${b.stepCount + 1}`,
          filledCount: mn
        }
      ], is = [...b.filledValues || [], ...gn].slice(-100);
      await L({
        stepCount: b.stepCount + 1,
        filledTotal: ir,
        filledValues: is,
        completedSteps: os,
        manualItems: Ft,
        verificationStatus: He.length > 0 ? "validation_errors" : "verified"
      });
      const Ge = (Ie == null ? void 0 : Ie.controls) || K.controls;
      if (!!(Ie != null && Ie.isFinalReviewStep) || !!(Ge != null && Ge.hasSubmitControl) && !(Ge != null && Ge.hasNextControl) || !(Ge != null && Ge.hasNextControl)) {
        if (x === pe.AUTONOMOUS && !!(Ge != null && Ge.hasSubmitControl) && !Qr({ url: Ee, title: ((ha = b.job) == null ? void 0 : ha.title) || "" })) {
          if (He.length > 0 || Lr.length > 0)
            return L({
              stage: E.WAITING_FOR_USER_INFO,
              pauseReason: He.length > 0 ? "validation_errors" : "missing_required",
              verificationStatus: "needs_review",
              manualItems: Ft,
              message: He.length > 0 ? `Cannot submit yet — fix validation error(s): ${He.slice(0, 3).join(", ")}.` : `Cannot submit yet — complete required field(s): ${Lr.slice(0, 4).join(", ")}.`
            });
          if (await Zr(
            e,
            { url: Ee, company: ((_a = b.job) == null ? void 0 : _a.company) || "", title: ((Sa = b.job) == null ? void 0 : Sa.title) || "" },
            { chromeApi: S }
          ))
            return L({
              stage: E.SUBMITTED,
              message: "Already submitted previously (duplicate submission prevented)."
            });
          await L({
            stage: E.SUBMITTING,
            message: "Submitting application..."
          });
          const z = await k(w, {
            type: U.AGENT_CLICK_SUBMIT,
            mode: pe.AUTONOMOUS
          });
          if (!(z != null && z.ok))
            return (z == null ? void 0 : z.reason) === "captcha" ? L({
              stage: E.WAITING_FOR_CAPTCHA,
              pauseReason: "captcha",
              message: z.message || "Complete CAPTCHA verification to finish submitting."
            }) : (z == null ? void 0 : z.reason) === "otp" ? L({
              stage: E.WAITING_FOR_OTP,
              pauseReason: "otp",
              message: z.message || "Complete OTP verification to finish submitting."
            }) : (z == null ? void 0 : z.reason) === "login" ? L({
              stage: E.WAITING_FOR_LOGIN,
              pauseReason: "login",
              message: z.message || "Sign in to finish submitting."
            }) : (await C(
              Vt({
                userId: e,
                workflow: ge.AUTO_APPLY,
                url: Ee,
                companyName: b.job.company,
                jobTitle: b.job.title,
                location: b.job.location,
                status: De.READY_TO_REVIEW,
                resume: l,
                plan: Be,
                fillResults: ye
              })
            ), L({
              stage: E.READY_FOR_REVIEW,
              pauseReason: (z == null ? void 0 : z.reason) || "awaiting_user_submission",
              message: (z == null ? void 0 : z.message) || "Could not click final Submit automatically. Review on the page."
            }));
          let We = null;
          for (let $e = 0; $e < 8; $e += 1) {
            await I($e === 0 ? 1200 : 1e3), $e === 2 && await D(w).catch(() => null);
            const X = await k(w, {
              type: U.AGENT_DETECT_SUBMISSION
            });
            if (X != null && X.confirmed) {
              We = X;
              break;
            }
          }
          if (We != null && We.confirmed) {
            const $e = (/* @__PURE__ */ new Date()).toISOString(), X = {
              confirmed: !0,
              confirmationText: String(We.confirmationText || "Application submitted").slice(0, 300),
              confirmedAt: $e,
              url: String(We.url || Ee).slice(0, 900)
            };
            await to(
              {
                url: X.url || Ee,
                adapterName: b.adapterName || "",
                submitLabel: z.label || "",
                confirmationPhrase: X.confirmationText,
                fieldsFilledCount: ir,
                success: !0
              },
              { chromeApi: S }
            ).catch(() => null), await (O.saveAppliedJob || ((we) => ad(e, we, { chromeApi: S, syncBackend: d })))({
              jobTitle: b.job.title,
              companyName: b.job.company,
              portal: b.portalName || b.portalId || "",
              jobUrl: X.url || Ee,
              confirmationText: X.confirmationText,
              confirmed: !0,
              appliedAt: $e
            }).catch(() => {
            }), await C(
              Vt({
                userId: e,
                workflow: ge.AUTO_APPLY,
                url: X.url || Ee,
                companyName: b.job.company,
                jobTitle: b.job.title,
                location: b.job.location,
                status: De.SUBMITTED_CONFIRMED,
                resume: l,
                plan: Be,
                fillResults: ye
              })
            );
            const $ = await L({
              stage: E.SUBMITTED,
              pauseReason: "",
              submissionEvidence: X,
              verificationStatus: "verified",
              message: `Application confirmed: ${X.confirmationText}`
            });
            return y && await Xr(R, { userId: e, chromeApi: S }).catch(() => {
            }), $;
          }
          return await C(
            Vt({
              userId: e,
              workflow: ge.AUTO_APPLY,
              url: Ee,
              companyName: b.job.company,
              jobTitle: b.job.title,
              location: b.job.location,
              status: De.SUBMISSION_UNCONFIRMED,
              resume: l,
              plan: Be,
              fillResults: ye
            })
          ), L({
            stage: E.SUBMISSION_UNCONFIRMED,
            pauseReason: "submission_pending_confirmation",
            verificationStatus: "submission_pending_confirmation",
            message: "Awaiting submission confirmation."
          });
        }
        return await C(
          Vt({
            userId: e,
            workflow: ge.AUTO_APPLY,
            url: Ee,
            companyName: b.job.company,
            jobTitle: b.job.title,
            location: b.job.location,
            status: De.READY_TO_REVIEW,
            resume: l,
            plan: Be,
            fillResults: ye
          })
        ), L({
          stage: E.READY_FOR_REVIEW,
          pauseReason: "awaiting_user_submission",
          verificationStatus: He.length > 0 ? "needs_review" : "verified",
          message: ir > 0 ? `Ready for final review — ${ir} field${ir === 1 ? "" : "s"} verified. Review on the page and click Submit manually.` : "Ready for final review. Complete any remaining items on the page and click Submit manually."
        });
      }
      const Na = `${Ee}|${_t}|click_next`;
      if (b.clickedNextFingerprints.includes(_t) || (b.actionSignatures || []).includes(Na))
        return L({
          stage: E.READY_FOR_REVIEW,
          pauseReason: "awaiting_user_submission",
          message: "Stopped to avoid repeating the same step. Review the page and continue manually."
        });
      if (He.length > 0)
        return L({
          stage: E.WAITING_FOR_USER_INFO,
          pauseReason: "validation_errors",
          verificationStatus: "validation_errors",
          message: `Waiting for review — fix validation error(s) before continuing: ${He.slice(0, 3).join(", ")}.`
        });
      await L({
        stage: E.NEXT_STEP,
        message: "Processing next step...",
        clickedNextFingerprints: [...b.clickedNextFingerprints, _t],
        actionSignatures: [...b.actionSignatures || [], Na].slice(-40)
      });
      const Gt = await k(w, {
        type: U.AGENT_CLICK_NEXT
      });
      if (!(Gt != null && Gt.ok))
        return L({
          stage: E.READY_FOR_REVIEW,
          pauseReason: "awaiting_user_submission",
          message: (Gt == null ? void 0 : Gt.message) || "Review this step and click Next manually."
        });
      const hn = await Y(w, _t, { timeoutMs: 4500 });
      hn != null && hn.changed || await I(700);
    }
    return L({
      stage: E.READY_FOR_REVIEW,
      pauseReason: "awaiting_user_submission",
      message: `Completed ${b.stepCount} steps (${b.filledTotal} fields verified). Review and submit manually.`
    });
  } catch (w) {
    return await C(
      Vt({
        userId: e,
        workflow: ge.AUTO_APPLY,
        url: b.currentUrl || ((Aa = b.job) == null ? void 0 : Aa.url) || "",
        companyName: ((Ta = b.job) == null ? void 0 : Ta.company) || "",
        jobTitle: ((Ea = b.job) == null ? void 0 : Ea.title) || "",
        location: ((wa = b.job) == null ? void 0 : wa.location) || "",
        status: De.NEEDS_ATTENTION,
        resume: l,
        plan: [],
        fillResults: []
      })
    ).catch(() => {
    }), L({
      stage: E.ERROR,
      message: (w == null ? void 0 : w.message) || "An unexpected error occurred during automation."
    });
  } finally {
    ia(R);
  }
}
function ud(e, { query: t = "software developer", location: r = "India" } = {}) {
  const n = String(t || "software developer").trim(), a = String(r || "India").trim(), i = n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "software-developer", c = a.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  switch (e) {
    case "unstop":
      return `https://unstop.com/jobs?searchTerm=${encodeURIComponent(n)}`;
    case "internshala":
      return `https://internshala.com/internships/keywords-${encodeURIComponent(i)}/`;
    case "naukri":
      return c && c !== "india" ? `https://www.naukri.com/${i}-jobs-in-${c}` : `https://www.naukri.com/${i}-jobs`;
    case "indeed":
      return `https://in.indeed.com/jobs?q=${encodeURIComponent(n)}&l=${encodeURIComponent(a)}`;
    case "apna":
      return `https://apna.co/jobs?text=${encodeURIComponent(n)}`;
    case "linkedin":
      return `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(n)}&location=${encodeURIComponent(a)}`;
    default:
      return null;
  }
}
const dd = Object.freeze([
  {
    re: /\b(?:react(?:\.?js)?|front[\s-]?end|ui)\b/i,
    titles: [
      "React Developer",
      "Junior React Developer",
      "Jr. React Developer",
      "React.js Developer",
      "Frontend Developer",
      "Junior Frontend Developer",
      "UI Developer",
      "React Developer Intern",
      "React Trainee",
      "Associate Frontend Engineer",
      "Senior React Developer"
    ]
  },
  {
    re: /\b(?:node(?:\.?js)?|express(?:\.?js)?|back[\s-]?end)\b/i,
    titles: [
      "Node.js Developer",
      "Junior Node.js Developer",
      "Backend Developer",
      "Backend Engineer",
      "Node.js Trainee",
      "Associate Backend Developer",
      "Express.js Developer"
    ]
  },
  {
    re: /\bjava\b(?!script)/i,
    titles: [
      "Java Developer",
      "Junior Java Developer",
      "Java Backend Developer",
      "Java Software Engineer",
      "Java Trainee",
      "Associate Java Developer"
    ]
  },
  {
    re: /\b(?:full[\s-]?stack|mern|mean|software\s+(?:developer|engineer))\b/i,
    titles: [
      "Full Stack Developer",
      "MERN Stack Developer",
      "Software Developer",
      "Software Engineer",
      "Associate Software Engineer",
      "Junior Software Developer",
      "Software Engineer Intern"
    ]
  }
]);
function fd({ skills: e = [], roles: t = [], customKeywords: r = [] } = {}) {
  const n = [...t, ...e, ...r].join(" "), a = /* @__PURE__ */ new Set();
  for (const i of r || []) {
    const c = String(i || "").trim();
    c && a.add(c);
  }
  for (const i of dd)
    if (i.re.test(n))
      for (const c of i.titles) a.add(c);
  if (a.size === 0)
    for (const i of ["Software Developer", "Software Engineer", "Full Stack Developer", "Junior Software Developer"])
      a.add(i);
  return Array.from(a).slice(0, 40);
}
function Vi(e = null, t = null, { globalSearch: r = !0, customKeywords: n = [] } = {}) {
  var p, o, l, u, d, y, g, h;
  const a = [
    ((o = (p = e == null ? void 0 : e.experience) == null ? void 0 : p[0]) == null ? void 0 : o.jobTitle) || "",
    ((u = (l = e == null ? void 0 : e.internships) == null ? void 0 : l[0]) == null ? void 0 : u.jobTitle) || ""
  ].filter(Boolean), i = [];
  for (const N of ko)
    for (const v of ((d = e == null ? void 0 : e.skills) == null ? void 0 : d[N]) || []) {
      const O = String(v || "").trim();
      O && !i.includes(O) && i.push(O);
    }
  for (const N of ((y = t == null ? void 0 : t.parsedData) == null ? void 0 : y.skills) || []) {
    const v = String(N || "").trim();
    v && !i.includes(v) && i.push(v);
  }
  const c = fd({ skills: i, roles: a, customKeywords: n }), f = String(a[0] || i.slice(0, 2).join(" ") || c[0] || "software developer").trim(), s = r ? "Worldwide" : String(((g = e == null ? void 0 : e.personal) == null ? void 0 : g.city) || ((h = e == null ? void 0 : e.personal) == null ? void 0 : h.location) || "Worldwide").split(",")[0].trim() || "Worldwide";
  return { query: f, location: s, roleVariations: c };
}
const pd = "autofy_custom_portals:", Yi = "autofy_portal_status:", bd = /* @__PURE__ */ new Map(), Ki = /* @__PURE__ */ new Map();
function pn(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
const Yn = Object.freeze([
  {
    id: "naukri",
    name: "Naukri",
    shortCode: "NK",
    iconColor: "#275DF5",
    category: "portal",
    homeUrl: "https://www.naukri.com/mnjuser/homepage",
    loginUrl: "https://www.naukri.com/nlogin/login",
    hostPattern: /(?:^|\.)naukri\.com$/i,
    supportTier: "browser_assisted",
    supportsSearch: !0,
    supportsParallel: !1,
    // Serialize to reduce rate-limit/OTP prompts
    maxConcurrency: 1,
    requiresLoginLikely: !0,
    note: "Uses your signed-in browser session. Serialized safely to avoid OTP interruptions."
  },
  {
    id: "unstop",
    name: "Unstop",
    shortCode: "UN",
    iconColor: "#1C4980",
    category: "portal",
    homeUrl: "https://unstop.com/jobs",
    loginUrl: "https://unstop.com/auth/login",
    hostPattern: /(?:^|\.)unstop\.com$/i,
    supportTier: "browser_assisted",
    supportsSearch: !0,
    supportsParallel: !0,
    maxConcurrency: 2,
    requiresLoginLikely: !1,
    note: "Public job search works directly; pauses cleanly if registration needs login."
  },
  {
    id: "internshala",
    name: "Internshala",
    shortCode: "IS",
    iconColor: "#008BDC",
    category: "portal",
    homeUrl: "https://internshala.com/internships/",
    loginUrl: "https://internshala.com/login/user",
    hostPattern: /(?:^|\.)internshala\.com$/i,
    supportTier: "browser_assisted",
    supportsSearch: !0,
    supportsParallel: !0,
    maxConcurrency: 2,
    requiresLoginLikely: !0,
    note: "Searches internships/jobs in your session; pauses if sign-in is required."
  },
  {
    id: "indeed",
    name: "Indeed",
    shortCode: "IN",
    iconColor: "#2164F3",
    category: "portal",
    homeUrl: "https://in.indeed.com/",
    loginUrl: "https://secure.indeed.com/auth",
    hostPattern: /(?:^|\.)indeed\.(?:com|co\.in|co\.uk|ca)$/i,
    supportTier: "manual_access_required",
    supportsSearch: !0,
    supportsParallel: !1,
    // Frequent anti-bot checks — never spam tabs
    maxConcurrency: 1,
    requiresLoginLikely: !0,
    note: "Often triggers verification checks; Autofy pauses cleanly for manual completion."
  },
  {
    id: "apna",
    name: "Apna",
    shortCode: "AP",
    iconColor: "#0E7C66",
    category: "portal",
    homeUrl: "https://apna.co/jobs",
    loginUrl: "https://apna.co/",
    hostPattern: /(?:^|\.)apna\.co$/i,
    supportTier: "browser_assisted",
    supportsSearch: !0,
    supportsParallel: !1,
    maxConcurrency: 1,
    requiresLoginLikely: !0,
    note: "Uses OTP/account login in Chrome; pauses cleanly whenever sign-in is required."
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    shortCode: "LI",
    iconColor: "#0A66C2",
    category: "portal",
    homeUrl: "https://www.linkedin.com/jobs/",
    loginUrl: "https://www.linkedin.com/login",
    hostPattern: /(?:^|\.)linkedin\.com$/i,
    supportTier: "browser_assisted",
    supportsSearch: !0,
    supportsParallel: !1,
    // Strict session limits — always serialize
    maxConcurrency: 1,
    requiresLoginLikely: !0,
    note: "Reads visible jobs strictly inside your signed-in session; serialized conservatively."
  },
  {
    id: "greenhouse",
    name: "Greenhouse ATS",
    shortCode: "GH",
    iconColor: "#24A47F",
    category: "ats",
    homeUrl: "https://boards.greenhouse.io/",
    loginUrl: "https://boards.greenhouse.io/",
    hostPattern: /(?:^|\.)greenhouse\.io$/i,
    supportTier: "supported_generic",
    supportsSearch: !1,
    supportsParallel: !0,
    maxConcurrency: 2,
    requiresLoginLikely: !1,
    note: "Direct ATS forms supported with verified multi-step filling."
  },
  {
    id: "lever",
    name: "Lever ATS",
    shortCode: "LV",
    iconColor: "#374151",
    category: "ats",
    homeUrl: "https://jobs.lever.co/",
    loginUrl: "https://jobs.lever.co/",
    hostPattern: /(?:^|\.)lever\.co$/i,
    supportTier: "supported_generic",
    supportsSearch: !1,
    supportsParallel: !0,
    maxConcurrency: 2,
    requiresLoginLikely: !1,
    note: "Direct ATS forms supported with verified autofill."
  },
  {
    id: "workday",
    name: "Workday ATS",
    shortCode: "WD",
    iconColor: "#0875E1",
    category: "ats",
    homeUrl: "https://www.myworkdayjobs.com/",
    loginUrl: "https://www.myworkdayjobs.com/",
    hostPattern: /myworkdayjobs\.com$|workday\.com$/i,
    supportTier: "supported_generic",
    supportsSearch: !1,
    supportsParallel: !1,
    maxConcurrency: 1,
    requiresLoginLikely: !0,
    note: "Multi-step ATS supported; pauses when account login or custom widget needs you."
  },
  {
    id: "ashby",
    name: "Ashby ATS",
    shortCode: "AS",
    iconColor: "#4F46E5",
    category: "ats",
    homeUrl: "https://jobs.ashbyhq.com/",
    loginUrl: "https://jobs.ashbyhq.com/",
    hostPattern: /ashbyhq\.com$/i,
    supportTier: "supported_generic",
    supportsSearch: !1,
    supportsParallel: !0,
    maxConcurrency: 2,
    requiresLoginLikely: !1,
    note: "Direct ATS forms supported with verified autofill."
  }
]);
async function yd(e, { chromeApi: t = pn() } = {}) {
  var n;
  const r = `${pd}${String(e || "default")}`;
  if (!((n = t == null ? void 0 : t.storage) != null && n.local)) return [...bd.get(r) || []];
  try {
    const a = await t.storage.local.get(r);
    return Array.isArray(a == null ? void 0 : a[r]) ? a[r] : [];
  } catch {
    return [];
  }
}
async function zi(e, { chromeApi: t = pn() } = {}) {
  const r = await yd(e, { chromeApi: t });
  return [...Yn, ...r];
}
function qi(e, t = Yn) {
  return t.find((r) => r.id === e) || Yn.find((r) => r.id === e) || null;
}
async function md(e, { chromeApi: t = pn() } = {}) {
  var n;
  const r = `${Yi}${String(e || "default")}`;
  if (!((n = t == null ? void 0 : t.storage) != null && n.local)) return { ...Ki.get(r) || {} };
  try {
    const a = await t.storage.local.get(r);
    return a != null && a[r] && typeof a[r] == "object" ? a[r] : {};
  } catch {
    return {};
  }
}
async function En(e, t, r = {}, { chromeApi: n = pn() } = {}) {
  var f;
  if (!t) return {};
  const a = await md(e, { chromeApi: n }), i = {
    ...a,
    [t]: {
      ...a[t] || {},
      ...r,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    }
  }, c = `${Yi}${String(e || "default")}`;
  if (Ki.set(c, i), (f = n == null ? void 0 : n.storage) != null && f.local)
    try {
      await n.storage.local.set({ [c]: i });
    } catch {
    }
  return i;
}
const Hi = 3, gd = 18e3;
function bn(e) {
  return new Promise((t) => setTimeout(t, e));
}
function ca(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function hd(e = "", t = "", r = "") {
  return fn({ url: e, company: t, title: r });
}
async function _d(e, t, r = gd) {
  var a;
  if (!((a = t == null ? void 0 : t.tabs) != null && a.get)) return null;
  const n = Date.now() + r;
  for (; Date.now() < n; ) {
    try {
      const i = await t.tabs.get(e);
      if ((i == null ? void 0 : i.status) === "complete" && /^https?:\/\//i.test(i.url || ""))
        return i;
    } catch {
      return null;
    }
    await bn(350);
  }
  return null;
}
async function Wi({
  parentTaskId: e,
  portal: t,
  userId: r,
  query: n,
  location: a,
  applicationLimit: i,
  // number or null (Unlimited)
  unlimited: c,
  profile: f,
  resume: s,
  allowAiAnswers: p,
  seenJobUrls: o,
  sessionStartMs: l,
  syncBackend: u,
  existingPortalTask: d = null,
  slotAllocator: y = null
}, g = {}) {
  var C, D, I, G;
  const h = ca(g.chromeApi), N = g.runApplication || zt, v = g.waitForTabLoad || ((P) => _d(P, h)), O = g.sleepFn || bn, S = g.upsertTask || ((P) => Pt(P, { chromeApi: h, syncBackend: u })), k = g.countConfirmed || (() => vi(r, { chromeApi: h, sinceMs: l, parentTaskId: e })), j = g.ingestJobs || ws, Y = g.extractPortal || (async (P, F) => {
    const R = await rt(P, { chromeApi: h });
    if (!R.ok)
      return { ok: !1, status: "manual_access_required", reason: R.error || "Grant site access first." };
    try {
      return await h.tabs.sendMessage(P, {
        type: U.DISCOVERY_EXTRACT_PORTAL,
        portalId: F
      }) || { ok: !1, status: "temporarily_unavailable", reason: "No response from portal." };
    } catch {
      return { ok: !1, status: "temporarily_unavailable", reason: "Lost connection to portal tab." };
    }
  }), _ = (d == null ? void 0 : d.taskId) || dn(`portal_${t.id}`);
  if (!oa(_))
    return { portalId: t.id, status: "already_running", processed: 0 };
  const m = new Set(
    Array.isArray((C = d == null ? void 0 : d.recovery) == null ? void 0 : C.processedJobUrls) ? d.recovery.processedJobUrls : []
  ), A = () => pt(_) || pt(e), T = (P) => S({
    ...P,
    taskId: _,
    parentTaskId: e,
    userId: r,
    workflow: Se.AUTO_APPLY,
    mode: pe.AUTONOMOUS,
    portalId: t.id,
    portalName: t.name,
    allowAiAnswers: !!p,
    progress: {
      targetLimit: c ? null : i,
      unlimited: !!c,
      ...P.progress || {}
    },
    recovery: {
      ...(d == null ? void 0 : d.recovery) || {},
      ...P.recovery || {},
      processedJobUrls: Array.from(m).slice(-100)
    }
  });
  try {
    const P = ud(t.id, { query: n, location: a }) || t.homeUrl;
    if (!P || !((D = h == null ? void 0 : h.tabs) != null && D.create))
      return await T({
        status: M.FAILED,
        stage: E.UNSUPPORTED,
        message: "Portal requires Chrome extension browser control."
      }), { portalId: t.id, status: "failed", processed: 0 };
    let F = Number.isInteger(d == null ? void 0 : d.tabId) ? d.tabId : null;
    if (F && ((I = h == null ? void 0 : h.tabs) != null && I.get))
      try {
        await h.tabs.get(F);
      } catch {
        F = null;
      }
    if (!F) {
      await T({
        status: M.RUNNING,
        stage: E.SEARCHING_JOBS,
        message: `Searching jobs on ${t.name}...`,
        jobContext: { url: P, title: `${t.name} search`, company: t.name, location: a }
      });
      const Z = await Di(h, { url: P, active: !1 });
      if (F = (Z == null ? void 0 : Z.id) || null, !F)
        return await T({
          status: M.FAILED,
          stage: E.ERROR,
          message: `Could not open ${t.name} tab.`
        }), { portalId: t.id, status: "failed", processed: 0 };
      await T({ tabId: F }), await v(F), await O(800);
    }
    const R = A();
    if (R)
      return await T({
        status: R === "paused" ? M.PAUSED : M.STOPPED,
        stage: R,
        message: R === "paused" ? "Paused by user." : "Stopped by user."
      }), { portalId: t.id, status: R, processed: 0 };
    let x = await Y(F, t.id);
    if ((x == null ? void 0 : x.status) === "login_required" || (x == null ? void 0 : x.status) === "manual_access_required")
      return await En(r, t.id, {
        connectionStatus: x.status === "login_required" ? "login_required" : "attention",
        message: x.reason || "Sign in required."
      }, { chromeApi: h }), await T({
        status: M.WAITING,
        stage: x.status === "login_required" ? E.WAITING_FOR_LOGIN : E.WAITING_FOR_CAPTCHA,
        pauseReason: x.status,
        message: x.reason || `Sign in on ${t.name}, then click Resume.`
      }), { portalId: t.id, status: "waiting", processed: 0 };
    (x == null ? void 0 : x.status) === "temporarily_unavailable" ? await En(r, t.id, {
      connectionStatus: "attention",
      message: x.reason || "Portal did not return accessible listings."
    }, { chromeApi: h }) : await En(r, t.id, {
      connectionStatus: "connected",
      message: "Accessible in Chrome."
    }, { chromeApi: h });
    const b = Array.isArray(x == null ? void 0 : x.jobs) ? x.jobs : [], L = [];
    for (const Z of b) {
      const Ae = Z.applyUrl || Z.url || "";
      if (!/^https?:\/\//i.test(Ae) || Qr({ url: Ae, title: Z.title || "" })) continue;
      const ve = hd(Ae, Z.company || "", Z.title || "");
      o.has(ve) || m.has(ve) || await Zr(
        r,
        { url: Ae, company: Z.company || "", title: Z.title || "" },
        { chromeApi: h }
      ) || (o.add(ve), L.push({
        id: Z.externalId || Ae,
        key: ve,
        title: Z.title || "",
        company: Z.company || "",
        location: Z.location || "",
        url: Ae,
        source: t.id,
        descriptionExcerpt: Z.descriptionExcerpt || ""
      }));
    }
    if (b.length > 0 && typeof j == "function" && Promise.resolve().then(() => j(b)).catch(() => {
    }), L.length === 0)
      return await T({
        status: M.COMPLETED,
        stage: E.IDLE,
        message: `No new accessible jobs found on ${t.name} right now.`
      }), { portalId: t.id, status: "completed", processed: 0 };
    const ee = t.supportsParallel ? Math.max(1, Math.min(t.maxConcurrency || 1, Hi)) : 1;
    let W = Number((G = d == null ? void 0 : d.progress) == null ? void 0 : G.current) || 0, Ue = 0, xe = !1;
    const at = async () => {
      for (; Ue < L.length; ) {
        const Z = A();
        if (Z) {
          await T({
            status: Z === "paused" ? M.PAUSED : M.STOPPED,
            stage: Z,
            message: Z === "paused" ? "Paused by user." : "Stopped by user."
          });
          return;
        }
        if (!c && Number.isInteger(i) && i > 0 && !(y ? y.tryReserve() : W < i)) {
          xe = !0;
          const fe = await k();
          await T({
            status: M.WAITING,
            stage: E.READY_FOR_REVIEW,
            pauseReason: "limit_reached",
            message: `Application limit reached (${i} started, ${fe} confirmed).`,
            progress: { submittedCount: fe, current: W, total: L.length }
          });
          return;
        }
        const Ae = Ue;
        Ue += 1;
        const ve = L[Ae];
        m.add(ve.key), W += 1, await T({
          status: M.RUNNING,
          stage: E.OPENING_JOB,
          message: `Preparing ${ve.title || "application"} (${Ae + 1}/${L.length}) on ${t.name}...`,
          progress: { current: W, total: L.length }
        }), await N({
          userId: r,
          job: ve,
          parentTaskId: e,
          originListingTabId: F,
          mode: pe.AUTONOMOUS,
          portalId: t.id,
          portalName: t.name,
          profile: f,
          resume: s,
          allowAiAnswers: !!p,
          syncBackend: u,
          removeCompletedOnSubmit: !0,
          shouldStop: () => !!A(),
          getStopReason: () => A() === "paused" ? E.PAUSED : E.STOPPED
        });
      }
    }, ce = [];
    for (let Z = 0; Z < ee; Z += 1)
      ce.push(at());
    await Promise.all(ce);
    const ne = await k();
    return !A() && !xe && await T({
      status: ne > 0 ? M.COMPLETED : M.WAITING,
      stage: ne > 0 ? E.SUBMITTED : E.MONITORING_PAGE,
      message: `Processed ${W} job${W === 1 ? "" : "s"} on ${t.name} (${ne} confirmed submission${ne === 1 ? "" : "s"}).`,
      progress: {
        current: W,
        total: L.length,
        submittedCount: ne
      }
    }), { portalId: t.id, status: xe ? "limit_reached" : "done", processed: W };
  } catch (P) {
    return await T({
      status: M.FAILED,
      stage: E.ERROR,
      error: (P == null ? void 0 : P.message) || "Portal worker error.",
      message: (P == null ? void 0 : P.message) || `Error running ${t.name}.`
    }), { portalId: t.id, status: "failed", processed: 0 };
  } finally {
    ia(_);
  }
}
async function ao({
  userId: e,
  selectedPortalIds: t = [],
  applicationLimit: r = null,
  // null = Unlimited
  unlimited: n = !0,
  profile: a = null,
  resume: i = null,
  allowAiAnswers: c = !1,
  syncBackend: f = !1,
  existingParentTask: s = null
}, p = {}) {
  var T, C, D;
  const o = ca(p.chromeApi), l = p.portals || await zi(e, { chromeApi: o }), d = (t.length > 0 ? t : (s == null ? void 0 : s.selectedPortalIds) || []).map((I) => qi(I, l)).filter(Boolean);
  if (d.length === 0)
    return { ok: !1, error: "Select at least one portal to start Autonomous Apply." };
  const y = ((T = s == null ? void 0 : s.progress) == null ? void 0 : T.unlimited) !== void 0 && t.length === 0 ? !!s.progress.unlimited : !!n || r === null || r === "", g = r ?? ((C = s == null ? void 0 : s.progress) == null ? void 0 : C.targetLimit), h = y ? null : Math.max(1, Math.min(500, Math.floor(Number(g) || 10))), N = (s == null ? void 0 : s.taskId) || dn("auto_run"), v = s != null && s.createdAt && Date.parse(s.createdAt) || Date.now(), O = /* @__PURE__ */ new Set(), { query: S, location: k } = Vi(a, i), j = p.upsertTask || ((I) => Pt(I, { chromeApi: o, syncBackend: f }));
  if (!oa(N))
    return { ok: !1, alreadyRunning: !0, parentTaskId: N };
  const Y = s ? (await Jr({ userId: e, workflow: Se.AUTO_APPLY }, { chromeApi: o })).filter(
    (I) => I.parentTaskId === N && I.portalId && I.taskId.startsWith("portal_")
  ) : [], _ = new Map(Y.map((I) => [I.portalId, I]));
  for (const I of Y)
    for (const G of ((D = I.recovery) == null ? void 0 : D.processedJobUrls) || [])
      O.add(G);
  let m = Y.reduce(
    (I, G) => {
      var P;
      return I + (Number((P = G.progress) == null ? void 0 : P.current) || 0);
    },
    0
  );
  const A = {
    tryReserve() {
      return y || !h ? !0 : m >= h ? !1 : (m += 1, !0);
    },
    getReserved() {
      return m;
    }
  };
  await j({
    taskId: N,
    userId: e,
    workflow: Se.AUTO_APPLY,
    mode: pe.AUTONOMOUS,
    selectedPortalIds: d.map((I) => I.id),
    allowAiAnswers: !!c,
    portalName: d.map((I) => I.name).join(", "),
    status: M.RUNNING,
    stage: E.SEARCHING_JOBS,
    message: `Running Autonomous Apply across ${d.length} portal${d.length === 1 ? "" : "s"} (${y ? "Unlimited" : `Limit: ${h}`}).`,
    progress: {
      current: m,
      total: d.length,
      submittedCount: 0,
      targetLimit: h,
      unlimited: y
    }
  });
  try {
    const I = p.sleepFn || bn, G = d.map(
      (L, ee) => (async () => (ee > 0 && await I(ee * 250), Wi(
        {
          parentTaskId: N,
          portal: L,
          userId: e,
          query: S,
          location: k,
          applicationLimit: h,
          unlimited: y,
          profile: a,
          resume: i,
          allowAiAnswers: !!c,
          seenJobUrls: O,
          sessionStartMs: v,
          syncBackend: f,
          existingPortalTask: _.get(L.id) || null,
          slotAllocator: A
        },
        p
      )))()
    ), P = await Promise.all(G), F = P.reduce((L, ee) => L + (ee.processed || 0), 0), R = await (p.countConfirmed ? p.countConfirmed() : vi(e, { chromeApi: o, sinceMs: v, parentTaskId: N })), x = pt(N), b = x === "stopped" ? M.STOPPED : x === "paused" ? M.PAUSED : R > 0 ? M.COMPLETED : M.WAITING;
    return await j({
      taskId: N,
      userId: e,
      workflow: Se.AUTO_APPLY,
      mode: pe.AUTONOMOUS,
      selectedPortalIds: d.map((L) => L.id),
      allowAiAnswers: !!c,
      status: b,
      stage: x === "stopped" ? E.STOPPED : x === "paused" ? E.PAUSED : R > 0 ? E.SUBMITTED : E.READY_FOR_REVIEW,
      message: x === "stopped" ? `Stopped (${F} processed, ${R} confirmed).` : `Processed ${F} application${F === 1 ? "" : "s"} across ${d.length} portal${d.length === 1 ? "" : "s"} (${R} confirmed).`,
      progress: {
        current: F,
        total: F,
        submittedCount: R,
        targetLimit: h,
        unlimited: y
      }
    }), { ok: !0, parentTaskId: N, totalProcessed: F, confirmed: R, results: P };
  } finally {
    ia(N);
  }
}
async function Sd({
  userId: e,
  listingTabId: t,
  listingUrl: r = "",
  applicationLimit: n = null,
  unlimited: a = !0,
  profile: i = null,
  resume: c = null,
  allowAiAnswers: f = !1,
  syncBackend: s = !1
}, p = {}) {
  const o = ca(p.chromeApi), l = p.runApplication || zt, u = p.sleepFn || bn, y = await (p.discoverListing || (async (A) => {
    if (!(await rt(A, { chromeApi: o })).ok) return { ok: !1, cards: [] };
    try {
      return await o.tabs.sendMessage(A, {
        type: U.AGENT_DISCOVER_LISTING
      }) || { ok: !1, cards: [] };
    } catch {
      return { ok: !1, cards: [] };
    }
  }))(t), g = Array.isArray(y == null ? void 0 : y.cards) ? y.cards : [], h = /* @__PURE__ */ new Set(), N = [];
  for (const A of g) {
    const T = (A == null ? void 0 : A.url) || "";
    if (!/^https?:\/\//i.test(T) || Qr({ url: T, title: A.title || "" })) continue;
    const C = fn({ url: T, company: A.company || "", title: A.title || "" });
    h.has(C) || await Zr(e, { url: T, company: A.company || "", title: A.title || "" }, { chromeApi: o }) || (h.add(C), N.push({
      id: A.listingId || T,
      key: C,
      title: A.title || "",
      company: A.company || "",
      location: A.location || "",
      url: T,
      descriptionExcerpt: A.descriptionExcerpt || ""
    }));
  }
  const O = !!a || n === null || n === "" ? N.length : Math.max(1, Math.min(N.length, Math.floor(Number(n) || 10))), S = N.slice(0, O);
  if (S.length === 0)
    return { ok: !1, totalFound: g.length, started: 0, error: "No eligible job cards found on this listing page." };
  const k = dn("listing_batch"), j = [...S], Y = [], _ = async (A) => {
    for (A > 0 && await u(A * 250); j.length > 0 && !pt(k); ) {
      const T = j.shift();
      if (!T) break;
      try {
        const C = await l({
          userId: e,
          job: T,
          parentTaskId: k,
          originListingTabId: t,
          mode: pe.AUTONOMOUS,
          profile: i,
          resume: c,
          allowAiAnswers: !!f,
          syncBackend: s,
          removeCompletedOnSubmit: !0,
          shouldStop: () => !!pt(k)
        });
        Y.push(C);
      } catch (C) {
        Y.push({ stage: E.ERROR, error: (C == null ? void 0 : C.message) || "Task error" });
      } finally {
      }
    }
  }, m = Math.max(1, Math.min(Hi, S.length));
  return await Promise.all(Array.from({ length: m }, (A, T) => _(T))), await Xr(k, { userId: e, chromeApi: o }).catch(() => {
  }), {
    ok: !0,
    batchTaskId: k,
    listingUrl: r,
    totalFound: g.length,
    started: S.length,
    results: Y
  };
}
const Ot = "autofy_ui_preferences", Ad = "autofy_ui_preferences:", Td = new Set(Object.values(Ye)), Kn = Object.freeze({
  globalSearch: !0,
  availability: "Immediate",
  noticePeriodDays: 0,
  willingToRelocate: !0,
  flexibleExperience: !0,
  roleKeywords: []
}), mr = Object.freeze({
  confirmBeforeOverwrite: !0,
  showCompletionHints: !0,
  autofillMode: Ye.AUTO_WITH_AI_ANSWERS,
  autofillConsentGranted: !1,
  aiAnswersOptIn: !1,
  autoApplyPrefs: Kn
}), oo = /* @__PURE__ */ new Map();
function Ed(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function wd(e) {
  return !!(e != null && e.storage && e.storage.local);
}
function Id(e = "") {
  const t = String(e || "").trim();
  return t ? `${Ad}${t}` : Ot;
}
function io(e = {}) {
  const t = !!e.aiAnswersOptIn, r = Td.has(e.autofillMode) ? e.autofillMode : Ye.AUTO_HIGH_CONFIDENCE, n = r === Ye.AUTO_WITH_AI_ANSWERS && !t ? Ye.AUTO_HIGH_CONFIDENCE : r, a = e.autoApplyPrefs && typeof e.autoApplyPrefs == "object" ? e.autoApplyPrefs : {}, i = {
    globalSearch: a.globalSearch !== void 0 ? !!a.globalSearch : Kn.globalSearch,
    availability: String(a.availability || Kn.availability).trim().slice(0, 60) || "Immediate",
    noticePeriodDays: Number.isFinite(Number(a.noticePeriodDays)) ? Math.max(0, Math.min(180, Math.floor(Number(a.noticePeriodDays)))) : 0,
    willingToRelocate: a.willingToRelocate !== void 0 ? !!a.willingToRelocate : !0,
    flexibleExperience: a.flexibleExperience !== void 0 ? !!a.flexibleExperience : !0,
    roleKeywords: Array.isArray(a.roleKeywords) ? Array.from(new Set(a.roleKeywords.map((c) => String(c || "").trim()).filter(Boolean))).slice(0, 40) : []
  };
  return {
    confirmBeforeOverwrite: !!(e.confirmBeforeOverwrite ?? mr.confirmBeforeOverwrite),
    showCompletionHints: !!(e.showCompletionHints ?? mr.showCompletionHints),
    autofillMode: n,
    autofillConsentGranted: !!e.autofillConsentGranted,
    aiAnswersOptIn: t,
    autoApplyPrefs: i
  };
}
async function Yr({ userId: e = "", chromeApi: t = Ed() } = {}) {
  const r = Id(e);
  if (!wd(t)) {
    const n = oo.get(r) || (e ? oo.get(Ot) : null) || mr;
    return io(n);
  }
  try {
    const n = e ? [r, Ot] : [Ot], a = await t.storage.local.get(n), i = (a == null ? void 0 : a[r]) || (e ? a == null ? void 0 : a[Ot] : null);
    return e && !(a != null && a[r]) && (a != null && a[Ot]) && t.storage.local.set({ [r]: a[Ot] }).catch(() => {
    }), io({
      ...mr,
      ...i || {}
    });
  } catch {
    return { ...mr };
  }
}
const Nd = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, wn = 200, Od = 200, ua = 250, so = "autofy_auto_email_state_v2", Xe = Object.freeze({
  generateConcurrency: 2,
  generateSpacingMs: 350,
  sendSpacingMs: ua,
  maxRateLimitRetries: 3,
  baseBackoffMs: 1200,
  maxBackoffMs: 15e3,
  jitterRatio: 0.25
}), Q = Object.freeze({
  PENDING: "pending",
  GENERATING: "generating",
  READY: "ready",
  SENDING: "sending",
  SENT: "sent",
  AI_FAILED: "ai_failed",
  FAILED: "failed",
  UNCERTAIN: "uncertain"
});
function lo(e = "") {
  return Nd.test(String(e || "").trim());
}
function kd({
  attempt: e = 1,
  retryAfterSeconds: t = 0,
  baseBackoffMs: r = Xe.baseBackoffMs,
  maxBackoffMs: n = Xe.maxBackoffMs,
  jitterRatio: a = Xe.jitterRatio,
  randomFn: i = Math.random
} = {}) {
  const c = Math.max(0, Number(n) || 0), f = Math.max(0, Number(r) || 0), s = Number(t) > 0 ? Math.ceil(Number(t) * 1e3) : 0;
  if (s > 0) {
    const l = Math.round(Math.min(1e3, s * Math.max(0, a)) * i());
    return Math.min(c, s + l);
  }
  const p = Math.min(c, f * Math.pow(2, Math.max(0, e - 1))), o = Math.round(p * Math.max(0, a) * i());
  return Math.min(c, p + o);
}
function Ld(e = {}) {
  const t = String((e == null ? void 0 : e.code) || ""), r = String((e == null ? void 0 : e.service) || "").toLowerCase();
  return t === "GMAIL_RATE_LIMITED" || r === "gmail" ? "Gmail API rate limit" : t === "GMAIL_SEND_RATE_LIMITED" || r === "auto_email_send" ? "Autofy send rate limit" : t === "EMAIL_GENERATE_RATE_LIMITED" || r === "auto_email_ai" ? "Auto Email AI rate limit" : t === "AI_RATE_LIMITED" || t === "AI_OVERLOADED" || r === "gemini" ? "AI provider rate limit" : "Rate limit";
}
function Cd(e = "") {
  const t = String(e || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
  return `send_${Date.now()}_${Math.random().toString(36).slice(2, 10)}_${t || "mail"}`;
}
function Pd(e = []) {
  const t = [], r = [], n = [], a = [], i = [], c = [], f = [], s = [];
  for (const p of Array.isArray(e) ? e : [])
    if (p)
      switch (p.status) {
        case Q.GENERATING:
          r.push(p);
          break;
        case Q.READY:
          n.push(p);
          break;
        case Q.SENDING:
          a.push(p);
          break;
        case Q.SENT:
          i.push(p);
          break;
        case Q.AI_FAILED:
          c.push(p);
          break;
        case Q.FAILED:
          f.push(p);
          break;
        case Q.UNCERTAIN:
          s.push(p);
          break;
        default:
          t.push(p);
          break;
      }
  return { pending: t, generating: r, ready: n, sending: a, sent: i, aiFailed: c, failed: f, uncertain: s };
}
function vd(e) {
  var r, n, a, i, c;
  if ((e == null ? void 0 : e.ok) === !0)
    return ((r = e.data) == null ? void 0 : r.sent) === !0 && ((n = e.data) != null && n.messageId) ? {
      status: Q.SENT,
      messageId: String(e.data.messageId),
      attachedResume: !!((a = e.data) != null && a.attachedResume),
      fileName: ((i = e.data) == null ? void 0 : i.fileName) || null,
      sentAt: ((c = e.data) == null ? void 0 : c.sentAt) || (/* @__PURE__ */ new Date()).toISOString(),
      error: "",
      errorCode: ""
    } : {
      status: Q.UNCERTAIN,
      error: "Delivery unconfirmed by Gmail. Check your Sent folder before retrying.",
      errorCode: "GMAIL_UNCONFIRMED_SEND"
    };
  const t = String((e == null ? void 0 : e.code) || "");
  return (e == null ? void 0 : e.status) === 0 || (e == null ? void 0 : e.status) === 504 || t === "NETWORK_ERROR" || t === "GMAIL_TIMEOUT" || t === "GMAIL_UNCONFIRMED_SEND" ? {
    status: Q.UNCERTAIN,
    error: (e == null ? void 0 : e.error) || "Delivery could not be confirmed. Check your Sent folder before retrying.",
    errorCode: t || "GMAIL_UNCONFIRMED_SEND"
  } : {
    status: Q.FAILED,
    error: (e == null ? void 0 : e.error) || "Could not send email.",
    errorCode: t
  };
}
async function Rd({
  queue: e = [],
  targetIds: t = [],
  sentKeyHistory: r = [],
  sendOne: n,
  verifyBeforeRetry: a = null,
  delayMs: i = ua,
  maxRateLimitRetries: c = 0,
  baseBackoffMs: f = Xe.baseBackoffMs,
  maxBackoffMs: s = Xe.maxBackoffMs,
  jitterRatio: p = Xe.jitterRatio,
  randomFn: o = Math.random,
  sleep: l = (y) => new Promise((g) => setTimeout(g, y)),
  onProgress: u = () => {
  },
  onItemUpdate: d = () => {
  }
} = {}) {
  var C;
  const y = new Set(Array.isArray(r) ? r : []), g = new Set(Array.isArray(t) ? t : []);
  let h = (Array.isArray(e) ? e : []).map((D) => ({ ...D }));
  const N = h.filter(
    (D) => g.has(D.id) && D.status !== Q.SENT && D.status !== Q.SENDING && !y.has(D.idempotencyKey)
  ), v = [], O = [];
  let S = !1, k = "", j = !1, Y = "", _ = !1, m = "", A = 0;
  const T = (D, I) => {
    h = h.map((G) => G.id === D ? { ...G, ...I } : G), d(h, D, I);
  };
  for (let D = 0; D < N.length; D += 1) {
    const I = N[D], G = String(I.recipientEmail || "").trim().toLowerCase();
    if (u({
      current: D + 1,
      total: N.length,
      email: G,
      id: I.id,
      phase: "send"
    }), I.status === Q.UNCERTAIN && typeof a == "function")
      try {
        const ee = await a([I.idempotencyKey]), W = (C = ee == null ? void 0 : ee.statuses) == null ? void 0 : C[I.idempotencyKey];
        if ((W == null ? void 0 : W.status) === "sent" && W.messageId) {
          y.add(I.idempotencyKey), v.push(I.id), O.push(I.idempotencyKey), T(I.id, {
            status: Q.SENT,
            messageId: W.messageId,
            attachedResume: !!W.attachedResume,
            fileName: W.fileName || I.fileName || null,
            sentAt: W.sentAt || (/* @__PURE__ */ new Date()).toISOString(),
            error: "",
            errorCode: "",
            errorSource: ""
          });
          continue;
        }
        if ((W == null ? void 0 : W.status) !== "not_found") {
          T(I.id, {
            status: Q.UNCERTAIN,
            error: (W == null ? void 0 : W.status) === "in_flight" ? "Previous send is still in flight or unconfirmed. Do not resend yet." : "Delivery could not be verified automatically (Gmail send-only scope). Check your Sent folder before retrying.",
            errorCode: "GMAIL_UNCONFIRMED_SEND"
          });
          continue;
        }
      } catch {
        T(I.id, {
          status: Q.UNCERTAIN,
          error: "Could not verify delivery status right now. Check your Sent folder before retrying.",
          errorCode: "GMAIL_UNCONFIRMED_SEND"
        });
        continue;
      }
    D > 0 && i > 0 && await l(i), T(I.id, {
      status: Q.SENDING,
      error: "",
      errorCode: "",
      errorSource: ""
    }), A += 1;
    let P, F = 0, R = !1;
    for (let ee = 0; ee <= Math.max(0, c); ee += 1) {
      F = ee + 1;
      try {
        P = await n({
          ...I,
          recipientEmail: G,
          subject: String(I.subject || "").trim(),
          body: String(I.body || "").trim()
        });
      } catch {
        R = !0;
        break;
      }
      if (P != null && P.ok || (P == null ? void 0 : P.status) === 401) break;
      if (((P == null ? void 0 : P.status) === 429 || (P == null ? void 0 : P.code) === "GMAIL_RATE_LIMITED" || (P == null ? void 0 : P.code) === "GMAIL_SEND_RATE_LIMITED") && ee < c) {
        const Ue = kd({
          attempt: ee + 1,
          retryAfterSeconds: P.retryAfterSeconds,
          baseBackoffMs: f,
          maxBackoffMs: s,
          jitterRatio: p,
          randomFn: o
        });
        await l(Ue);
        continue;
      }
      break;
    }
    if (R) {
      T(I.id, {
        status: Q.UNCERTAIN,
        attempts: F,
        error: "Network interrupted. Check your Sent folder before retrying.",
        errorCode: "NETWORK_ERROR"
      });
      continue;
    }
    if (!(P != null && P.ok) && (P == null ? void 0 : P.status) === 401) {
      T(I.id, {
        status: Q.FAILED,
        attempts: F,
        error: P.error || "Session expired. Please sign in again.",
        errorCode: "SESSION_EXPIRED"
      }), S = !0, k = P.error || "Session expired. Please sign in again.";
      break;
    }
    const x = vd(P);
    if (x.status === Q.SENT) {
      y.add(I.idempotencyKey), v.push(I.id), O.push(I.idempotencyKey), T(I.id, { ...x, attempts: F, errorSource: "" });
      continue;
    }
    const b = (P == null ? void 0 : P.status) === 429 ? Ld(P) : "", L = b && !x.error.toLowerCase().includes(b.toLowerCase()) ? `${b}: ${x.error}` : x.error;
    if (T(I.id, {
      ...x,
      error: L,
      attempts: F,
      errorSource: b || (x.status === Q.FAILED ? "gmail" : "")
    }), x.errorCode === "GMAIL_AUTH_FAILED" || x.errorCode === "GMAIL_TOKEN_EXPIRED" || x.errorCode === "MISSING_GMAIL_SEND_SCOPE" || P != null && P.needsReauth) {
      j = !0, Y = L;
      break;
    }
    if (x.errorCode === "GMAIL_RATE_LIMITED" || x.errorCode === "GMAIL_SEND_RATE_LIMITED" || (P == null ? void 0 : P.status) === 429) {
      _ = !0, m = L;
      break;
    }
  }
  return {
    queue: h,
    newlySentIds: v,
    newlySentKeys: O,
    targetedCount: N.length,
    attemptedCount: A,
    unauthorizedHit: S,
    unauthorizedError: k,
    gmailAuthFailed: j,
    gmailAuthError: Y,
    rateLimited: _,
    rateLimitError: m
  };
}
function Ji(e = "") {
  const t = String(e || "").trim();
  return t ? `${so}:${t}` : so;
}
function Ud(e, { preserveSending: t = !1 } = {}) {
  if (!e || typeof e != "object" || !e.id) return null;
  const r = String(e.status || Q.PENDING), n = r === Q.SENDING && !t ? Q.UNCERTAIN : r === Q.GENERATING && !t ? Q.PENDING : Object.values(Q).includes(r) ? r : Q.PENDING, a = n === Q.SENT && !e.messageId ? Q.UNCERTAIN : n;
  return {
    id: String(e.id).slice(0, 120),
    recipientEmail: String(e.recipientEmail || "").slice(0, 254),
    companyName: String(e.companyName || "").slice(0, 180),
    jobTitle: String(e.jobTitle || "").slice(0, 180),
    subject: String(e.subject || "").slice(0, 200),
    body: String(e.body || "").slice(0, 12e3),
    attachResume: !!e.attachResume,
    status: a,
    idempotencyKey: typeof e.idempotencyKey == "string" && e.idempotencyKey.trim() ? e.idempotencyKey.trim().slice(0, 160) : Cd(e.recipientEmail),
    error: r === Q.SENDING && !t ? "Interrupted while sending. Check your Sent folder before retrying." : String(e.error || "").slice(0, 500),
    errorCode: String(e.errorCode || "").slice(0, 80),
    errorSource: String(e.errorSource || "").slice(0, 80),
    attempts: Number.isInteger(e.attempts) && e.attempts >= 0 ? e.attempts : 0,
    messageId: e.messageId ? String(e.messageId).slice(0, 160) : null,
    attachedResume: !!e.attachedResume,
    fileName: e.fileName ? String(e.fileName).slice(0, 120) : null,
    sentAt: e.sentAt ? String(e.sentAt) : null,
    warnings: Array.isArray(e.warnings) ? e.warnings.map((i) => String(i || "").slice(0, 240)).filter(Boolean).slice(0, 2) : []
  };
}
function Xi(e = {}, t = {}) {
  const r = e && typeof e == "object" ? e : {}, n = Array.isArray(r.emailInputs) && r.emailInputs.length > 0 ? r.emailInputs.slice(0, wn).map((s) => String(s || "")) : [""], a = Array.isArray(r.queue) ? r.queue.map((s) => Ud(s, t)).filter(Boolean).slice(0, Od) : [], i = Array.isArray(r.sentKeyHistory) ? Array.from(
    new Set(
      r.sentKeyHistory.filter((s) => typeof s == "string" && s.trim().length > 0).map((s) => s.trim().slice(0, 160))
    )
  ).slice(-500) : [], c = Number.isInteger(r.batchSentCount) && r.batchSentCount >= 0 ? r.batchSentCount : 0, f = r.lastBatchSuccess && typeof r.lastBatchSuccess == "object" && Number.isInteger(r.lastBatchSuccess.count) && r.lastBatchSuccess.count > 0 ? {
    count: r.lastBatchSuccess.count,
    sentAt: Number(r.lastBatchSuccess.sentAt) || Date.now()
  } : null;
  return {
    emailInputs: n,
    jobData: String(r.jobData || ""),
    extraNotes: String(r.extraNotes || ""),
    selectedDetectedEmails: Array.isArray(r.selectedDetectedEmails) ? r.selectedDetectedEmails.map((s) => String(s || "").trim().toLowerCase()).filter(lo).slice(0, wn) : [],
    serverDetectedEmails: Array.isArray(r.serverDetectedEmails) ? r.serverDetectedEmails.map((s) => String(s || "").trim().toLowerCase()).filter(lo).slice(0, wn) : [],
    defaultAttachResume: r.defaultAttachResume !== void 0 ? !!r.defaultAttachResume : void 0,
    activeOperationId: typeof r.activeOperationId == "string" && /^[A-Za-z0-9_-]{8,120}$/.test(r.activeOperationId.trim()) ? r.activeOperationId.trim() : "",
    queue: a,
    batchSentCount: c,
    sentKeyHistory: i,
    lastBatchSuccess: f,
    updatedAt: Date.now()
  };
}
function Qi() {
  return typeof chrome > "u" || !chrome.storage ? null : chrome.storage.local && typeof chrome.storage.local.get == "function" ? chrome.storage.local : chrome.storage.session && typeof chrome.storage.session.get == "function" ? chrome.storage.session : null;
}
async function co(e = "", t = Qi(), r = {}) {
  if (!t || typeof t.get != "function") return null;
  const n = Ji(e);
  try {
    const a = await t.get(n);
    return !a || !a[n] ? null : Xi(a[n], r);
  } catch {
    return null;
  }
}
async function Dd(e = "", t = {}, r = Qi()) {
  if (!r || typeof r.set != "function") return !1;
  const n = Ji(e);
  try {
    return await r.set({ [n]: Xi(t) }), !0;
  } catch {
    return !1;
  }
}
const zn = "autofy_fill_sessions_v1", Md = 720 * 60 * 1e3, Fd = 12, Zi = 12, xd = 650, Lt = /* @__PURE__ */ new Set(), ct = /* @__PURE__ */ new Set();
let es = {};
function Ke(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Gd(e) {
  return `fs_${e}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function qn(e = {}, t = Date.now()) {
  const r = Object.entries(e || {}).filter(([, a]) => {
    if (!a || typeof a != "object" || !Number.isInteger(a.tabId)) return !1;
    const i = Number(a.updatedAtMs || Date.parse(a.updatedAt || ""));
    return Number.isNaN(i) ? !1 : t - i <= Md;
  });
  r.sort(
    (a, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(a[1].updatedAtMs || Date.parse(a[1].updatedAt || 0))
  );
  const n = {};
  for (const [a, i] of r.slice(0, Fd))
    n[a] = i;
  return n;
}
async function Er(e = Ke()) {
  var r;
  const t = (r = e == null ? void 0 : e.storage) == null ? void 0 : r.local;
  if (!t || typeof t.get != "function")
    return qn(es);
  try {
    const n = await t.get(zn);
    return qn((n == null ? void 0 : n[zn]) || {});
  } catch {
    return {};
  }
}
async function da(e, t = Ke()) {
  var a;
  const r = qn(e);
  es = r;
  const n = (a = t == null ? void 0 : t.storage) == null ? void 0 : a.local;
  if (n && typeof n.set == "function")
    try {
      await n.set({ [zn]: r });
    } catch {
    }
  return r;
}
function jd(e, t = Ke()) {
  var r;
  if (!(!e || !((r = t == null ? void 0 : t.runtime) != null && r.sendMessage)))
    try {
      const n = t.runtime.sendMessage({
        type: U.FILL_SESSION_UPDATED,
        tabId: e.tabId,
        session: e
      });
      n && typeof n.catch == "function" && n.catch(() => {
      });
    } catch {
    }
}
async function Wt(e, { expectedUrl: t = "", userId: r = "", chromeApi: n = Ke() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const i = (await Er(n))[String(e)] || null;
  if (!i || r && i.userId && i.userId !== String(r))
    return null;
  if (t) {
    const c = nn(t);
    if (c && i.origin && i.origin !== c)
      return null;
  }
  return i;
}
async function Bd({ userId: e = "", chromeApi: t = Ke() } = {}) {
  const r = await Er(t);
  return Object.values(r).filter((n) => !e || !n.userId || n.userId === String(e)).sort((n, a) => Number(a.updatedAtMs || 0) - Number(n.updatedAtMs || 0));
}
async function Fe(e, t = {}, { chromeApi: r = Ke(), nowMs: n = Date.now(), broadcast: a = !0 } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const i = await Er(r), c = String(e), f = i[c] || null, s = t.url !== void 0 ? t.url : (f == null ? void 0 : f.url) || "", p = t.origin !== void 0 ? t.origin : nn(s) || (f == null ? void 0 : f.origin) || null, l = !!(f != null && f.origin && p && f.origin !== p) || !f ? {
    sessionId: Gd(e),
    tabId: e,
    url: s,
    origin: p,
    lifecycleState: se.READY_TO_FILL,
    autoContinue: !1,
    userId: t.userId || "",
    allowAiAnswers: !1,
    jobContext: null,
    resumeVersion: null,
    resumeFileName: "",
    currentStepKey: null,
    processedStepFingerprints: [],
    stepCount: 0,
    fieldsCount: 0,
    detection: null,
    fillResults: [],
    aiAnswers: [],
    lastSummary: null,
    repeatableSummary: null,
    docNotices: [],
    error: "",
    retryCount: 0,
    startedAt: new Date(n).toISOString()
  } : f, u = Array.isArray(t.processedStepFingerprints) ? Array.from(
    /* @__PURE__ */ new Set([
      ...Array.isArray(l.processedStepFingerprints) ? l.processedStepFingerprints : [],
      ...t.processedStepFingerprints
    ])
  ).slice(-30) : Array.isArray(l.processedStepFingerprints) ? l.processedStepFingerprints : [], d = {
    ...l,
    ...t,
    processedStepFingerprints: u,
    stepCount: t.stepCount !== void 0 ? Math.max(Number(l.stepCount) || 0, Number(t.stepCount) || 0, u.length) : Math.max(Number(l.stepCount) || 0, u.length),
    tabId: e,
    url: s,
    origin: p,
    updatedAtMs: n,
    updatedAt: new Date(n).toISOString()
  };
  return i[c] = d, await da(i, r), a && jd(d, r), d;
}
async function ts(e, { chromeApi: t = Ke() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return;
  ct.add(e), Lt.delete(e);
  const r = await Er(t);
  Object.prototype.hasOwnProperty.call(r, String(e)) && (delete r[String(e)], await da(r, t));
}
async function $d({ chromeApi: e = Ke() } = {}) {
  const t = await Er(e), r = /* @__PURE__ */ new Set([
    se.FILLING,
    se.CONTINUING,
    se.DETECTING_NEXT
  ]);
  let n = 0;
  const a = Date.now();
  for (const i of Object.values(t))
    r.has(i.lifecycleState) && !Lt.has(i.tabId) && (i.lifecycleState = i.autoContinue ? se.WAITING_TRANSITION : se.PAUSED, i.updatedAtMs = a, i.updatedAt = new Date(a).toISOString(), n += 1);
  return n > 0 && await da(t, e), { recovered: n };
}
async function Vd(e, { userId: t = "", chromeApi: r = Ke() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const n = await Wt(e, { userId: t, chromeApi: r });
  return t && !n || (ct.add(e), await Iu(e).catch(() => {
  }), !n) ? null : Fe(
    e,
    {
      lifecycleState: se.PAUSED,
      autoContinue: !1
    },
    { chromeApi: r }
  );
}
async function rs({
  tabId: e,
  userId: t = "",
  url: r = "",
  jobContext: n = null,
  jobContextId: a = null,
  allowAiAnswers: i = !1,
  isContinuation: c = !1,
  profile: f = null,
  resume: s = null,
  savedMemories: p = null,
  aiAnswersOverride: o = null
}, l = {}) {
  var Y, _, m, A, T, C, D, I, G, P, F, R, x, b, L, ee, W, Ue, xe, at, ce;
  const u = Ke(l.chromeApi);
  if (!Number.isInteger(e) || e <= 0)
    return { ok: !1, error: "Invalid browser tab identifier." };
  if (Lt.has(e))
    return { ok: !1, busy: !0, error: "Automation is already running on this tab." };
  Lt.add(e), ct.delete(e);
  const d = l.prepareFormScanOnTab || wu, y = l.executeAutofillOnTab || Ti, g = l.executeRepeatableSectionsOnTab || wi, h = l.fetchProfile || yr, N = l.fetchCurrentResume || br, v = l.fetchAnswerMemories || Fo, O = l.loadPersonalLibrarySafe || Ai, S = l.getLocalSavedAnswers || Qo, k = l.generateApplicationAnswers || Mo, j = l.runContextResumeUpload || ci;
  try {
    const ne = await Wt(e, { chromeApi: u }), Z = r || (ne == null ? void 0 : ne.url) || "", Ae = t || (ne == null ? void 0 : ne.userId) || "", ve = i !== void 0 ? !!i : !!(ne != null && ne.allowAiAnswers), J = n || (ne == null ? void 0 : ne.jobContext) || null;
    let fe = await Fe(
      e,
      {
        userId: Ae,
        url: Z,
        allowAiAnswers: ve,
        jobContext: J,
        lifecycleState: c ? se.CONTINUING : se.FILLING,
        autoContinue: !0,
        error: ""
      },
      { chromeApi: u }
    );
    const je = await d(e);
    if (!(je != null && je.ok) || !((Y = je.result) != null && Y.ok))
      return fe = await Fe(
        e,
        {
          lifecycleState: se.FAILED,
          autoContinue: !1,
          error: (je == null ? void 0 : je.error) || "Could not scan this application tab."
        },
        { chromeApi: u }
      ), { ok: !1, session: fe, error: fe.error };
    const B = je.result, ze = ((_ = B == null ? void 0 : B.stepInfo) == null ? void 0 : _.stepFingerprint) || null;
    if (ct.has(e))
      return fe = await Fe(
        e,
        {
          detection: B,
          fieldsCount: ((m = B == null ? void 0 : B.fields) == null ? void 0 : m.length) || 0,
          currentStepKey: ze,
          lifecycleState: se.PAUSED,
          autoContinue: !1
        },
        { chromeApi: u }
      ), { ok: !0, session: fe, stoppedEarly: !0 };
    if ((A = B == null ? void 0 : B.stepInfo) != null && A.captchaDetected)
      return fe = await Fe(
        e,
        {
          detection: B,
          fieldsCount: ((T = B == null ? void 0 : B.fields) == null ? void 0 : T.length) || 0,
          currentStepKey: ze,
          lifecycleState: se.WAITING_USER_INPUT,
          autoContinue: !0,
          error: ""
        },
        { chromeApi: u }
      ), { ok: !0, session: fe, pausedForCaptcha: !0 };
    if (!((C = B == null ? void 0 : B.fields) != null && C.length))
      return fe = await Fe(
        e,
        {
          detection: B,
          fieldsCount: 0,
          currentStepKey: ze,
          lifecycleState: se.WAITING_TRANSITION,
          autoContinue: !!c
        },
        { chromeApi: u }
      ), { ok: !0, session: fe, noFields: !0 };
    let ae = f, Oe = s, bt = p, yt = null;
    const ot = [];
    ot.push(
      Promise.resolve().then(() => O({ userId: Ae })).then((H) => {
        yt = H || null;
      }).catch(() => {
        yt = null;
      })
    ), ae || ot.push(
      h().then((H) => {
        var be;
        H != null && H.ok && (ae = ((be = H.data) == null ? void 0 : be.profile) || null);
      })
    ), Oe || ot.push(
      N().then((H) => {
        var be;
        H != null && H.ok && (Oe = ((be = H.data) == null ? void 0 : be.resume) || null);
      })
    ), bt || ot.push(
      Promise.all([
        Ae ? S(Ae, { chromeApi: u }) : Promise.resolve([]),
        v(100)
      ]).then(([H, be]) => {
        var nr;
        bt = [...be != null && be.ok && Array.isArray((nr = be.data) == null ? void 0 : nr.items) ? be.data.items : [], ...H];
      })
    ), await Promise.all(ot);
    const Rt = !!Oe, wr = (Oe == null ? void 0 : Oe.resumeVersion) || (Oe == null ? void 0 : Oe.updatedAt) || null, Xt = (((D = ae == null ? void 0 : ae.education) == null ? void 0 : D.length) || 0) > 0 || (((I = ae == null ? void 0 : ae.experience) == null ? void 0 : I.length) || 0) + (((G = ae == null ? void 0 : ae.internships) == null ? void 0 : G.length) || 0) > 0 || (((P = ae == null ? void 0 : ae.projects) == null ? void 0 : P.length) || 0) > 0 || (((F = ae == null ? void 0 : ae.certifications) == null ? void 0 : F.length) || 0) > 0 || (((R = ae == null ? void 0 : ae.languages) == null ? void 0 : R.length) || 0) > 0;
    let mt = oi({
      fields: B.fields || [],
      profile: ae,
      answerMemories: bt || [],
      personalLibrary: yt,
      jobContext: J || {},
      hasUploadedResume: Rt,
      deferRepeatableSections: Xt
    }), Qe = Array.isArray(o) ? o : [];
    const Qt = di(mt);
    if (ve && Qt.length > 0 && Qe.length === 0)
      try {
        const H = await k({
          questions: Qt,
          jobContext: {
            jobTitle: (J == null ? void 0 : J.jobTitle) || (B == null ? void 0 : B.jobTitle) || "",
            companyName: (J == null ? void 0 : J.companyName) || (B == null ? void 0 : B.companyName) || "",
            location: (J == null ? void 0 : J.location) || "",
            jobDescription: (J == null ? void 0 : J.jobDescription) || ""
          }
        });
        H != null && H.ok && Array.isArray((x = H.data) == null ? void 0 : x.answers) && (Qe = H.data.answers);
      } catch {
      }
    Qe.length > 0 && (mt = fi(mt, Qe));
    const Ir = bi(mt, {
      allowAiAnswers: ve
    });
    fe = await Fe(
      e,
      {
        detection: B,
        fieldsCount: B.fields.length,
        currentStepKey: ze,
        resumeVersion: wr,
        resumeFileName: (Oe == null ? void 0 : Oe.originalFileName) || "",
        aiAnswers: Qe,
        lifecycleState: se.FILLING
      },
      { chromeApi: u }
    );
    const Me = await y(e, Ir, {
      monitorContext: {
        profile: ae,
        answerMemories: bt || [],
        personalLibrary: yt || null,
        jobContext: {
          jobTitle: (J == null ? void 0 : J.jobTitle) || (B == null ? void 0 : B.jobTitle) || "",
          companyName: (J == null ? void 0 : J.companyName) || (B == null ? void 0 : B.companyName) || "",
          jobDescription: (J == null ? void 0 : J.jobDescription) || ""
        },
        hasUploadedResume: Rt
      }
    });
    if (!(Me != null && Me.ok))
      return fe = await Fe(
        e,
        {
          lifecycleState: se.FAILED,
          autoContinue: !1,
          error: (Me == null ? void 0 : Me.error) || "Autofill execution failed.",
          retryCount: (Number(fe.retryCount) || 0) + 1
        },
        { chromeApi: u }
      ), { ok: !1, session: fe, error: fe.error };
    const Ut = Array.isArray(Me.results) ? Me.results : [];
    let Te = Me.summary ? { ...Me.summary } : null;
    const Dt = [], Zt = li(B.fields || []);
    if (!(Te != null && Te.stoppedEarly) && !ct.has(e) && Zt.resumeUploadFields.length > 0 && Rt) {
      const H = a || ii({
        url: Z || ((b = B == null ? void 0 : B.stepInfo) == null ? void 0 : b.sanitizedUrl) || "",
        jobTitle: (J == null ? void 0 : J.jobTitle) || (B == null ? void 0 : B.jobTitle) || "",
        companyName: (J == null ? void 0 : J.companyName) || (B == null ? void 0 : B.companyName) || "",
        tabId: e
      }), be = await j({
        userId: Ae,
        jobContextId: H,
        originalResume: Oe,
        targetTabId: e,
        resumeUploadFields: Zt.resumeUploadFields,
        downloadOriginal: Uo,
        downloadJobSpecific: Do,
        uploadFile: Ei
      }).catch(() => null);
      be != null && be.attempted && (be.verified ? Dt.push(`Resume attached (${be.fileName}).`) : be.manualFallback && Dt.push(`Resume needs manual upload (${be.fileName}).`));
    }
    let Mt = null;
    if (!(Te != null && Te.stoppedEarly) && !ct.has(e) && Xt) {
      const H = await g(e, ae).catch(() => null);
      H != null && H.ok && ((L = H.sections) == null ? void 0 : L.length) > 0 && (Mt = H, Te = {
        ...Te,
        stoppedEarly: !!(Te != null && Te.stoppedEarly || (ee = H.summary) != null && ee.stoppedEarly),
        repeatableEntriesAdded: Number(((W = H.summary) == null ? void 0 : W.entriesAdded) || 0),
        repeatableEntriesFilled: Number(((Ue = H.summary) == null ? void 0 : Ue.entriesFilled) || 0),
        repeatableEntriesFailed: Number(((xe = H.summary) == null ? void 0 : xe.entriesFailed) || 0)
      });
    }
    const er = Array.from(
      /* @__PURE__ */ new Set([...fe.processedStepFingerprints || [], ...ze ? [ze] : []])
    ).slice(-30), tr = er.length, Nr = !!(Te != null && Te.stoppedEarly || ct.has(e)), Or = !!((at = B == null ? void 0 : B.stepInfo) != null && at.hasSubmitControl) && !((ce = B == null ? void 0 : B.stepInfo) != null && ce.hasNextControl), rr = Ut.some(
      (H) => (H == null ? void 0 : H.outcome) === "failed_verification" || (H == null ? void 0 : H.outcome) === "manual_action_required"
    );
    let it = se.WAITING_TRANSITION, st = !0;
    return Nr ? (it = se.PAUSED, st = !1) : Or ? (it = rr ? se.WAITING_USER_INPUT : se.COMPLETED, st = !1) : rr ? (it = se.WAITING_USER_INPUT, st = !0) : tr >= Zi && (it = se.WAITING_USER_INPUT, st = !1), fe = await Fe(
      e,
      {
        detection: B,
        fieldsCount: B.fields.length,
        currentStepKey: ze,
        processedStepFingerprints: er,
        stepCount: tr,
        fillResults: Ut,
        aiAnswers: Qe,
        lastSummary: Te,
        repeatableSummary: Mt,
        docNotices: Dt,
        lifecycleState: it,
        autoContinue: st,
        error: ""
      },
      { chromeApi: u }
    ), { ok: !0, session: fe, results: Ut, summary: Te, repeatableSummary: Mt };
  } catch (ne) {
    const Z = String((ne == null ? void 0 : ne.message) || "Unexpected error during autofill.");
    return { ok: !1, session: await Fe(
      e,
      {
        lifecycleState: se.FAILED,
        autoContinue: !1,
        error: Z
      },
      { chromeApi: u }
    ), error: Z };
  } finally {
    Lt.delete(e), ct.delete(e);
  }
}
async function ns({ tabId: e, url: t = "", detection: r = null }, n = {}) {
  var l, u, d;
  const a = Ke(n.chromeApi);
  if (!Number.isInteger(e) || e <= 0 || Lt.has(e))
    return { continued: !1, reason: "locked_or_invalid" };
  const i = await Wt(e, { expectedUrl: t, chromeApi: a });
  if (!i || !i.autoContinue)
    return { continued: !1, reason: "no_active_session" };
  if (!(/* @__PURE__ */ new Set([
    se.WAITING_TRANSITION,
    se.WAITING_USER_INPUT
  ])).has(i.lifecycleState))
    return { continued: !1, reason: "state_not_continuable" };
  const f = ((l = r == null ? void 0 : r.stepInfo) == null ? void 0 : l.stepFingerprint) || "";
  if (!f)
    return { continued: !1, reason: "missing_fingerprint" };
  if ((i.processedStepFingerprints || []).includes(f))
    return { continued: !1, reason: "already_processed_step" };
  if ((i.stepCount || 0) >= Zi)
    return { continued: !1, reason: "max_steps_reached" };
  if ((u = r == null ? void 0 : r.stepInfo) != null && u.captchaDetected)
    return await Fe(
      e,
      {
        detection: r,
        currentStepKey: f,
        lifecycleState: se.WAITING_USER_INPUT
      },
      { chromeApi: a }
    ), { continued: !1, reason: "captcha_detected" };
  if (!((d = r == null ? void 0 : r.fields) != null && d.length))
    return { continued: !1, reason: "no_fields_yet" };
  await Fe(
    e,
    {
      lifecycleState: se.DETECTING_NEXT,
      currentStepKey: f,
      detection: r,
      url: t || i.url
    },
    { chromeApi: a }
  ), await (n.waitFn || ((y) => new Promise((g) => setTimeout(g, y))))(xd);
  const p = await Wt(e, { expectedUrl: t, chromeApi: a });
  if (!p || !p.autoContinue || Lt.has(e))
    return { continued: !1, reason: "cancelled_during_wait" };
  const o = await rs(
    {
      tabId: e,
      userId: p.userId,
      url: t || p.url,
      jobContext: p.jobContext,
      allowAiAnswers: p.allowAiAnswers,
      isContinuation: !0
    },
    n
  );
  return { continued: !!(o != null && o.ok), result: o };
}
async function fa({ taskId: e, kind: t = "cta_retry", targetTabId: r = null } = {}) {
  var l, u, d, y, g, h, N, v, O, S, k, j, Y, _, m;
  if (!e || Fu(e)) return;
  const n = await Je(e).catch(() => null);
  if (!n || n.workflow !== Se.AUTO_APPLY || n.status === M.STOPPED || n.status === M.PAUSED || n.status === M.SUBMITTED || n.status === M.COMPLETED || n.status === M.FAILED) {
    await Ne(e).catch(() => {
    });
    const A = Number.isInteger(r) ? r : n == null ? void 0 : n.tabId;
    Number.isInteger(A) && A > 0 && chrome.tabs.sendMessage(A, { type: U.AGENT_STOP_CTA_WATCH }).catch(() => {
    });
    return;
  }
  const a = Number.isInteger(r) && r > 0 ? r : n.tabId;
  if (!Number.isInteger(a) || a <= 0) return;
  const i = n.stage === E.WAITING_FOR_LOGIN || n.stage === E.WAITING_FOR_OTP || n.stage === E.WAITING_FOR_CAPTCHA, c = n.stage === E.MONITORING_PAGE || n.stage === E.SEARCHING_CTA || ((u = (l = n.recovery) == null ? void 0 : l.ctaRetry) == null ? void 0 : u.phase) === "monitoring" || ((y = (d = n.recovery) == null ? void 0 : d.ctaRetry) == null ? void 0 : y.phase) === "retrying";
  if (t === "blocker_watch" || i) {
    const A = await chrome.tabs.sendMessage(a, { type: U.AGENT_INSPECT_PAGE, targetJob: n.jobContext }).catch(() => null);
    if (!(A != null && A.ok)) {
      await Ve(e, 3e4, { kind: "blocker_watch" }).catch(() => {
      });
      return;
    }
    if (A.captchaDetected || A.otpRequired || A.loginRequired) {
      await Ve(e, 3e4, { kind: "blocker_watch" }).catch(() => {
      });
      return;
    }
  } else if (!c)
    return;
  const [f, s, p] = await Promise.all([
    yr().catch(() => null),
    br().catch(() => null),
    Yr({ userId: n.userId }).catch(() => ({}))
  ]), o = !!n.allowAiAnswers && Br(p);
  await Ne(e).catch(() => {
  }), zt({
    userId: n.userId,
    taskId: n.taskId,
    parentTaskId: n.parentTaskId || null,
    mode: n.mode || pe.AUTONOMOUS,
    portalId: n.portalId || "",
    portalName: n.portalName || "",
    existingTabId: a,
    existingSession: {
      id: n.taskId,
      taskId: n.taskId,
      userId: n.userId,
      tabId: a,
      childTabIds: ((g = n.recovery) == null ? void 0 : g.childTabIds) || [],
      mode: n.mode || pe.AUTONOMOUS,
      portalId: n.portalId || "",
      portalName: n.portalName || "",
      job: n.jobContext || {},
      currentUrl: ((h = n.recovery) == null ? void 0 : h.lastUrl) || ((N = n.jobContext) == null ? void 0 : N.url) || "",
      stepCount: ((v = n.progress) == null ? void 0 : v.stepsCompleted) || 0,
      entryHops: ((O = n.recovery) == null ? void 0 : O.entryHops) || 0,
      filledTotal: ((S = n.progress) == null ? void 0 : S.filledCount) || 0,
      clickedNextFingerprints: ((k = n.recovery) == null ? void 0 : k.clickedNextFingerprints) || [],
      actionSignatures: ((j = n.recovery) == null ? void 0 : j.actionSignatures) || [],
      ctaRetry: ((Y = n.recovery) == null ? void 0 : Y.ctaRetry) || null,
      completedSteps: [],
      filledValues: [],
      aiDecisions: n.aiDecisions || [],
      manualItems: n.manualItems || []
    },
    profile: f != null && f.ok && ((_ = f.data) == null ? void 0 : _.profile) || null,
    resume: s != null && s.ok && ((m = s.data) == null ? void 0 : m.resume) || null,
    allowAiAnswers: o,
    syncBackend: !0,
    startFromMonitor: c && !i
  }).catch(() => {
  });
}
var uo, fo;
(fo = (uo = chrome.alarms) == null ? void 0 : uo.onAlarm) != null && fo.addListener && chrome.alarms.onAlarm.addListener((e) => {
  const t = Lu((e == null ? void 0 : e.name) || "");
  t != null && t.taskId && fa({ taskId: t.taskId, kind: t.kind }).catch(() => {
  });
});
const fr = /* @__PURE__ */ new Map();
function pa() {
  ds(), Zs(), $d().catch(() => {
  }), $u().catch(() => {
  });
}
async function as(e, t) {
  var r;
  if (!(!Number.isInteger(e) || e <= 0 || !/^https?:\/\//i.test(t || "")) && !yu(t).skipFormScan)
    try {
      let n = "";
      try {
        n = `${new URL(t).origin}/*`;
      } catch {
        return;
      }
      if ((r = chrome.permissions) != null && r.contains && !await chrome.permissions.contains({ origins: [n] }))
        return;
      const a = await rt(e);
      if (!(a != null && a.ok)) return;
      const i = await chrome.tabs.sendMessage(e, {
        type: U.DETECTION_SCAN
      });
      i != null && i.ok && (await Hr(e, {
        url: t,
        detection: i
      }).catch(() => {
      }), await ns({ tabId: e, url: t, detection: i }).catch(() => {
      }));
    } catch {
    }
}
pa();
chrome.runtime.onInstalled.addListener((e) => {
  pa(), console.info(`[${ss}] Service worker installed (reason: ${e.reason}).`);
});
var po;
(po = chrome.runtime.onStartup) != null && po.addListener && chrome.runtime.onStartup.addListener(() => {
  pa();
});
function $t(e) {
  if ((e == null ? void 0 : e.id) !== chrome.runtime.id) return !1;
  if (!(e != null && e.tab)) return !0;
  const t = chrome.runtime.getURL(""), r = String(e.url || ""), n = String(e.tab.url || r);
  return r.startsWith(t) && n.startsWith(t);
}
function vt(e) {
  try {
    const t = chrome.runtime.sendMessage({
      type: U.TAB_CONTEXT_CHANGED,
      ...e
    });
    t && typeof t.catch == "function" && t.catch(() => {
    });
  } catch {
  }
}
var bo, yo;
(yo = (bo = chrome.tabs) == null ? void 0 : bo.onActivated) != null && yo.addListener && chrome.tabs.onActivated.addListener((e) => {
  var t;
  Number.isInteger(e == null ? void 0 : e.tabId) && ((t = chrome.tabs) != null && t.get && chrome.tabs.get(e.tabId).then((r) => {
    (r == null ? void 0 : r.status) === "complete" && /^https?:\/\//i.test(r.url || "") && as(r.id, r.url).catch(() => {
    });
  }).catch(() => {
  }), vt({
    changeKind: "activated",
    tabId: e.tabId,
    windowId: e.windowId ?? null
  }));
});
var mo, go;
(go = (mo = chrome.tabs) == null ? void 0 : mo.onUpdated) != null && go.addListener && chrome.tabs.onUpdated.addListener((e, t, r) => {
  if (Number.isInteger(e) && (t.url || t.status === "complete")) {
    const n = t.url || (r == null ? void 0 : r.url) || "";
    t.url && Hr(e, { url: n }).catch(() => {
    }), t.status === "complete" && /^https?:\/\//i.test(n) && (as(e, n).catch(() => {
    }), la(e).then((a) => {
      if (!(!a || a.workflow !== Se.AUTO_APPLY)) {
        if (a.status === M.WAITING && a.pauseReason === "awaiting_user_submission") {
          $i({
            taskId: a.taskId,
            tabId: e,
            userId: a.userId
          }, { syncBackend: !0 }).catch(() => {
          });
          return;
        }
        a.status === M.WAITING && (a.stage === E.WAITING_FOR_LOGIN || a.stage === E.WAITING_FOR_OTP || a.stage === E.WAITING_FOR_CAPTCHA) && fa({
          taskId: a.taskId,
          kind: "blocker_watch",
          targetTabId: e
        }).catch(() => {
        });
      }
    }).catch(() => {
    })), vt({
      changeKind: t.url ? "url_changed" : "reloaded",
      tabId: e,
      windowId: (r == null ? void 0 : r.windowId) ?? null,
      url: n || void 0,
      status: t.status || void 0
    });
  }
});
var ho, _o;
(_o = (ho = chrome.tabs) == null ? void 0 : ho.onCreated) != null && _o.addListener && chrome.tabs.onCreated.addListener((e) => {
  Number.isInteger(e == null ? void 0 : e.id) && Number.isInteger(e == null ? void 0 : e.openerTabId) && (Tl(e.id, e.openerTabId).catch(() => {
  }), la(e.openerTabId).then((t) => {
    t && t.workflow === Se.AUTO_APPLY && (t.status === M.RUNNING || t.status === M.WAITING) && Ci(t.taskId, e.id).catch(() => {
    });
  }).catch(() => {
  }));
});
var So, Ao;
(Ao = (So = chrome.tabs) == null ? void 0 : So.onRemoved) != null && Ao.addListener && chrome.tabs.onRemoved.addListener((e) => {
  dl(e).catch(() => {
  }), El(e).catch(() => {
  }), ts(e).catch(() => {
  }), la(e).then((t) => {
    t && (t.status === M.RUNNING || t.status === M.WAITING) && (Ne(t.taskId).catch(() => {
    }), Pi(t.taskId, {
      reason: "Application tab was closed. Click Open or Resume to continue this job.",
      syncBackend: !0
    }).catch(() => {
    }));
  }).catch(() => {
  }), vt({
    changeKind: "removed",
    tabId: e
  });
});
var To, Eo;
(Eo = (To = chrome.windows) == null ? void 0 : To.onFocusChanged) != null && Eo.addListener && chrome.windows.onFocusChanged.addListener((e) => {
  !Number.isInteger(e) || e < 0 || vt({
    changeKind: "activated",
    tabId: null,
    windowId: e
  });
});
var wo, Io;
(Io = (wo = chrome.permissions) == null ? void 0 : wo.onAdded) != null && Io.addListener && chrome.permissions.onAdded.addListener(() => {
  vt({
    changeKind: "permission_granted",
    tabId: null
  });
});
var No, Oo;
(Oo = (No = chrome.permissions) == null ? void 0 : No.onRemoved) != null && Oo.addListener && chrome.permissions.onRemoved.addListener(() => {
  vt({
    changeKind: "permission_revoked",
    tabId: null
  });
});
chrome.runtime.onMessage.addListener((e, t, r) => {
  var n, a, i, c, f, s, p;
  if ((e == null ? void 0 : e.type) === U.GOOGLE_SIGN_IN)
    return $t(t) ? (Ys().then((o) => {
      r(o);
    }).catch((o) => {
      const l = String((o == null ? void 0 : o.message) || "").trim();
      r({
        ok: !1,
        error: l ? `Unexpected error during Google sign-in: ${l}` : "An unexpected error occurred during Google sign-in."
      });
    }), !0) : (r({
      ok: !1,
      error: "Google Sign-In request was rejected (untrusted extension context)."
    }), !1);
  if ((e == null ? void 0 : e.type) === U.AGENT_DOM_SIGNAL && (t == null ? void 0 : t.id) === chrome.runtime.id && Number.isInteger((n = t == null ? void 0 : t.tab) == null ? void 0 : n.id) && (e != null && e.taskId))
    return fa({
      taskId: String(e.taskId),
      targetTabId: t.tab.id
    }).catch(() => {
    }), r({ ok: !0 }), !1;
  if ((e == null ? void 0 : e.type) === U.CONTENT_NAV_CHANGED && (t == null ? void 0 : t.id) === chrome.runtime.id && Number.isInteger((a = t == null ? void 0 : t.tab) == null ? void 0 : a.id)) {
    const o = t.tab.id, l = typeof e.url == "string" ? e.url : t.tab.url || "";
    return Hr(o, { url: l }).catch(() => {
    }), vt({
      changeKind: "spa_nav",
      tabId: o,
      windowId: t.tab.windowId ?? null,
      url: l || void 0
    }), r({ ok: !0 }), !1;
  }
  if ((e == null ? void 0 : e.type) === U.DETECTION_UPDATED && (t == null ? void 0 : t.id) === chrome.runtime.id && Number.isInteger((i = t == null ? void 0 : t.tab) == null ? void 0 : i.id)) {
    const o = t.tab.id, l = typeof e.tabUrl == "string" ? e.tabUrl : t.tab.url || "";
    return (c = e.result) != null && c.ok && (Hr(o, {
      url: l,
      detection: e.result,
      ...e.transitionDetected ? { fillResults: [], aiAnswers: [], lastSummary: null } : {}
    }).catch(() => {
    }), ns({
      tabId: o,
      url: l,
      detection: e.result
    }).catch(() => {
    })), !1;
  }
  if (!$t(t))
    return !1;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_START) {
    const o = e == null ? void 0 : e.tabId;
    return !Number.isInteger(o) || o <= 0 ? (r({ ok: !1, error: "Valid tabId is required." }), !1) : (le().then((l) => {
      var d, y;
      const u = ((d = l == null ? void 0 : l.user) == null ? void 0 : d.id) || ((y = l == null ? void 0 : l.user) == null ? void 0 : y._id) || "";
      return u ? rs({
        tabId: o,
        userId: u,
        url: e.url || "",
        jobContext: e.jobContext || null,
        jobContextId: e.jobContextId || null,
        allowAiAnswers: !!e.allowAiAnswers,
        isContinuation: !!e.isContinuation
      }) : (r({ ok: !1, status: 401, error: "Please sign in to continue." }), null);
    }).then((l) => {
      l !== null && r(l);
    }).catch(() => r({ ok: !1, error: "Background fill session failed." })), !0);
  }
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_GET)
    return le().then((o) => {
      var u, d;
      const l = ((u = o == null ? void 0 : o.user) == null ? void 0 : u.id) || ((d = o == null ? void 0 : o.user) == null ? void 0 : d._id) || "";
      return Wt(e == null ? void 0 : e.tabId, { expectedUrl: (e == null ? void 0 : e.url) || "", userId: l });
    }).then((o) => r({ ok: !0, session: o })).catch(() => r({ ok: !1, session: null })), !0;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_LIST)
    return le().then((o) => {
      var u, d;
      const l = ((u = o == null ? void 0 : o.user) == null ? void 0 : u.id) || ((d = o == null ? void 0 : o.user) == null ? void 0 : d._id) || "";
      return Bd({ userId: l });
    }).then((o) => r({ ok: !0, sessions: o })).catch(() => r({ ok: !0, sessions: [] })), !0;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_STOP)
    return le().then((o) => {
      var u, d;
      const l = ((u = o == null ? void 0 : o.user) == null ? void 0 : u.id) || ((d = o == null ? void 0 : o.user) == null ? void 0 : d._id) || "";
      return Vd(e == null ? void 0 : e.tabId, { userId: l });
    }).then((o) => r({ ok: !0, session: o })).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_UPDATE)
    return le().then((o) => {
      var u, d;
      const l = ((u = o == null ? void 0 : o.user) == null ? void 0 : u.id) || ((d = o == null ? void 0 : o.user) == null ? void 0 : d._id) || "";
      return l ? Fe(e == null ? void 0 : e.tabId, { ...(e == null ? void 0 : e.patch) || {}, userId: l }) : (r({ ok: !1, status: 401 }), null);
    }).then((o) => {
      o !== null && r({ ok: !0, session: o });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_CLEAR)
    return le().then(async (o) => {
      var d, y;
      const l = ((d = o == null ? void 0 : o.user) == null ? void 0 : d.id) || ((y = o == null ? void 0 : o.user) == null ? void 0 : y._id) || "";
      if (!l) {
        r({ ok: !1, status: 401 });
        return;
      }
      await Wt(e == null ? void 0 : e.tabId, { userId: l }) && await ts(e == null ? void 0 : e.tabId), r({ ok: !0 });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_LIST)
    return le().then(async (o) => {
      var y, g;
      const l = ((y = o == null ? void 0 : o.user) == null ? void 0 : y.id) || ((g = o == null ? void 0 : o.user) == null ? void 0 : g._id) || "";
      if (!l) {
        r({ ok: !1, status: 401, error: "Please sign in to continue.", tasks: [] });
        return;
      }
      const u = (e == null ? void 0 : e.activeOnly) !== !1;
      u && await ju({ userId: l, workflow: Se.AUTO_APPLY });
      const d = await Jr({
        userId: l,
        workflow: Se.AUTO_APPLY,
        status: e.status || "",
        activeOnly: u
      });
      r({ ok: !0, tasks: d });
    }).catch(() => r({ ok: !0, tasks: [] })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_START_ASSISTED)
    return le().then(async (o) => {
      var v, O, S, k, j;
      const l = ((v = o == null ? void 0 : o.user) == null ? void 0 : v.id) || ((O = o == null ? void 0 : o.user) == null ? void 0 : O._id) || "";
      if (!l) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = Number.isInteger(e.tabId) ? e.tabId : null;
      if (!u && !((S = e.job) != null && S.url)) {
        r({ ok: !1, error: "Open a job page tab first." });
        return;
      }
      const [d, y, g] = await Promise.all([
        e.profile ? Promise.resolve({ ok: !0, data: { profile: e.profile } }) : yr(),
        e.resume ? Promise.resolve({ ok: !0, data: { resume: e.resume } }) : br(),
        Yr({ userId: l })
      ]);
      if ((d == null ? void 0 : d.status) === 401 || (y == null ? void 0 : y.status) === 401) {
        r({ ok: !1, status: 401, error: "Your session expired. Please sign in again." });
        return;
      }
      const h = !!e.allowAiAnswers && Br(g), N = e.taskId || `assisted_${u || "tab"}_${Date.now()}`;
      r({ ok: !0, taskId: N, started: !0 }), zt({
        userId: l,
        taskId: N,
        mode: pe.ASSISTED,
        existingTabId: u,
        job: e.job || {},
        profile: d != null && d.ok && ((k = d.data) == null ? void 0 : k.profile) || null,
        resume: y != null && y.ok && ((j = y.data) == null ? void 0 : j.resume) || null,
        allowAiAnswers: h,
        syncBackend: !0
      }).catch(() => {
      });
    }).catch(() => r({ ok: !1, error: "Could not start Assisted Apply." })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_START_AUTONOMOUS)
    return le().then(async (o) => {
      var O, S, k, j, Y, _;
      const l = ((O = o == null ? void 0 : o.user) == null ? void 0 : O.id) || ((S = o == null ? void 0 : o.user) == null ? void 0 : S._id) || "";
      if (!l) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = Array.isArray(e.selectedPortalIds) ? e.selectedPortalIds : [];
      if (u.length === 0 && !((k = e.job) != null && k.url) && !Number.isInteger(e.listingTabId)) {
        r({ ok: !1, error: "Select at least one portal." });
        return;
      }
      const [d, y, g] = await Promise.all([
        e.profile ? Promise.resolve({ ok: !0, data: { profile: e.profile } }) : yr(),
        e.resume ? Promise.resolve({ ok: !0, data: { resume: e.resume } }) : br(),
        Yr({ userId: l })
      ]);
      if ((d == null ? void 0 : d.status) === 401 || (y == null ? void 0 : y.status) === 401) {
        r({ ok: !1, status: 401, error: "Your session expired. Please sign in again." });
        return;
      }
      const h = d != null && d.ok && ((j = d.data) == null ? void 0 : j.profile) || null, N = y != null && y.ok && ((Y = y.data) == null ? void 0 : Y.resume) || null, v = !!e.allowAiAnswers && Br(g);
      if (Number.isInteger(e.listingTabId) && e.listingTabId > 0) {
        r({ ok: !0, started: !0, multiJob: !0 }), Sd({
          userId: l,
          listingTabId: e.listingTabId,
          listingUrl: e.listingUrl || "",
          applicationLimit: e.unlimited ? null : e.applicationLimit,
          unlimited: !!e.unlimited,
          profile: h,
          resume: N,
          allowAiAnswers: v,
          syncBackend: !0
        }).catch(() => {
        });
        return;
      }
      if ((_ = e.job) != null && _.url && u.length === 0) {
        const m = e.taskId || `auto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        r({ ok: !0, taskId: m, started: !0 }), zt({
          userId: l,
          taskId: m,
          mode: pe.AUTONOMOUS,
          job: e.job,
          profile: h,
          resume: N,
          allowAiAnswers: v,
          syncBackend: !0,
          removeCompletedOnSubmit: !0
        }).catch(() => {
        });
        return;
      }
      r({ ok: !0, started: !0 }), ao({
        userId: l,
        selectedPortalIds: u,
        applicationLimit: e.unlimited ? null : e.applicationLimit,
        unlimited: !!e.unlimited,
        profile: h,
        resume: N,
        allowAiAnswers: v,
        syncBackend: !0
      }).catch(() => {
      });
    }).catch(() => r({ ok: !1, error: "Could not start Autonomous Apply." })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_PAUSE)
    return le().then(async (o) => {
      var y, g;
      const l = ((y = o == null ? void 0 : o.user) == null ? void 0 : y.id) || ((g = o == null ? void 0 : o.user) == null ? void 0 : g._id) || "";
      if (!l) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = await Je(e == null ? void 0 : e.taskId, { userId: l });
      if (!u || u.workflow !== Se.AUTO_APPLY) {
        r({ ok: !1, error: "Auto Apply task not found." });
        return;
      }
      const d = await Pi(e.taskId, {
        userId: l,
        reason: (e == null ? void 0 : e.reason) || "Paused by user.",
        syncBackend: !0
      });
      r({ ok: !!d, task: d });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_STOP)
    return le().then(async (o) => {
      var g, h;
      const l = ((g = o == null ? void 0 : o.user) == null ? void 0 : g.id) || ((h = o == null ? void 0 : o.user) == null ? void 0 : h._id) || "";
      if (!l) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = await Je(e == null ? void 0 : e.taskId, { userId: l });
      if (!u || u.workflow !== Se.AUTO_APPLY) {
        r({ ok: !1, error: "Auto Apply task not found." });
        return;
      }
      const d = await Tn(e.taskId, {
        userId: l,
        reason: (e == null ? void 0 : e.reason) || "Stopped by user.",
        syncBackend: !0,
        removeOnStop: !0
      }), y = await Jr({ userId: l, workflow: Se.AUTO_APPLY });
      for (const N of y)
        N.parentTaskId === e.taskId && await Tn(N.taskId, {
          userId: l,
          reason: "Stopped with parent task.",
          syncBackend: !0,
          removeOnStop: !0
        }).catch(() => {
        });
      r({ ok: !!d, task: d });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_DELETE)
    return le().then(async (o) => {
      var d, y;
      const l = ((d = o == null ? void 0 : o.user) == null ? void 0 : d.id) || ((y = o == null ? void 0 : o.user) == null ? void 0 : y._id) || "";
      if (!l) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = await Je(e == null ? void 0 : e.taskId, { userId: l });
      if (!u || u.workflow !== Se.AUTO_APPLY) {
        r({ ok: !1, error: "Auto Apply task not found." });
        return;
      }
      await Tn(e.taskId, {
        userId: l,
        reason: "Removed by user.",
        syncBackend: !0,
        removeOnStop: !0
      }), r({ ok: !0 });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_STOP_ALL)
    return le().then(async (o) => {
      var d, y;
      const l = ((d = o == null ? void 0 : o.user) == null ? void 0 : d.id) || ((y = o == null ? void 0 : o.user) == null ? void 0 : y._id) || "";
      if (!l) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = await Bu({
        userId: l,
        workflow: Se.AUTO_APPLY,
        syncBackend: !0,
        removeOnStop: !0
      });
      r({ ok: !0, stoppedCount: u.stoppedCount });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_RESUME) {
    const o = e == null ? void 0 : e.taskId;
    return le().then(async (l) => {
      var S, k, j, Y, _, m, A, T, C, D, I, G, P, F, R, x, b, L, ee, W;
      const u = ((S = l == null ? void 0 : l.user) == null ? void 0 : S.id) || ((k = l == null ? void 0 : l.user) == null ? void 0 : k._id) || "";
      if (!u) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const d = await Je(o, { userId: u });
      if (!d || d.workflow !== Se.AUTO_APPLY) {
        r({ ok: !1, error: "Task not found." });
        return;
      }
      Gu(o);
      const [y, g, h] = await Promise.all([
        yr(),
        br(),
        Yr({ userId: u })
      ]);
      if ((y == null ? void 0 : y.status) === 401 || (g == null ? void 0 : g.status) === 401) {
        r({ ok: !1, status: 401, error: "Your session expired. Please sign in again." });
        return;
      }
      const N = y != null && y.ok && ((j = y.data) == null ? void 0 : j.profile) || null, v = g != null && g.ok && ((Y = g.data) == null ? void 0 : Y.resume) || null, O = !!d.allowAiAnswers && Br(h);
      if (d.taskId.startsWith("auto_run_")) {
        r({ ok: !0, resumed: !0, taskId: o, kind: "multi_portal" }), ao({
          userId: u,
          selectedPortalIds: d.selectedPortalIds || [],
          applicationLimit: (_ = d.progress) != null && _.unlimited ? null : (m = d.progress) == null ? void 0 : m.targetLimit,
          unlimited: !!((A = d.progress) != null && A.unlimited),
          profile: N,
          resume: v,
          allowAiAnswers: O,
          syncBackend: !0,
          existingParentTask: d
        }).catch(() => {
        });
        return;
      }
      if (d.taskId.startsWith("portal_") && d.portalId) {
        const Ue = await zi(u), xe = qi(d.portalId, Ue);
        if (!xe) {
          r({ ok: !1, error: "Portal configuration not found." });
          return;
        }
        const { query: at, location: ce } = Vi(N, v), ne = new Set(((T = d.recovery) == null ? void 0 : T.processedJobUrls) || []);
        r({ ok: !0, resumed: !0, taskId: o, kind: "portal_worker" }), Wi({
          parentTaskId: d.parentTaskId || d.taskId,
          portal: xe,
          userId: u,
          query: at,
          location: ce,
          applicationLimit: (C = d.progress) != null && C.unlimited ? null : (D = d.progress) == null ? void 0 : D.targetLimit,
          unlimited: !!((I = d.progress) != null && I.unlimited),
          profile: N,
          resume: v,
          allowAiAnswers: O,
          seenJobUrls: ne,
          sessionStartMs: Date.parse(d.createdAt || "") || Date.now(),
          syncBackend: !0,
          existingPortalTask: d
        }).catch(() => {
        });
        return;
      }
      r({ ok: !0, resumed: !0, taskId: o, kind: "single_job" }), zt({
        userId: u,
        taskId: d.taskId,
        parentTaskId: d.parentTaskId || null,
        mode: d.mode || pe.AUTONOMOUS,
        portalId: d.portalId || "",
        portalName: d.portalName || "",
        existingTabId: d.tabId,
        existingSession: {
          id: d.taskId,
          taskId: d.taskId,
          userId: u,
          tabId: d.tabId,
          mode: d.mode || pe.AUTONOMOUS,
          portalId: d.portalId || "",
          portalName: d.portalName || "",
          job: d.jobContext || {},
          currentUrl: ((G = d.recovery) == null ? void 0 : G.lastUrl) || ((P = d.jobContext) == null ? void 0 : P.url) || "",
          stepCount: ((F = d.progress) == null ? void 0 : F.stepsCompleted) || 0,
          entryHops: ((R = d.recovery) == null ? void 0 : R.entryHops) || 0,
          filledTotal: ((x = d.progress) == null ? void 0 : x.filledCount) || 0,
          clickedNextFingerprints: ((b = d.recovery) == null ? void 0 : b.clickedNextFingerprints) || [],
          actionSignatures: ((L = d.recovery) == null ? void 0 : L.actionSignatures) || [],
          childTabIds: ((ee = d.recovery) == null ? void 0 : ee.childTabIds) || [],
          ctaRetry: ((W = d.recovery) == null ? void 0 : W.ctaRetry) || null,
          completedSteps: [],
          filledValues: [],
          aiDecisions: d.aiDecisions || [],
          manualItems: d.manualItems || []
        },
        profile: N,
        resume: v,
        allowAiAnswers: O,
        syncBackend: !0
      }).catch(() => {
      });
    }).catch(() => r({ ok: !1, error: "Could not resume task." })), !0;
  }
  if ((e == null ? void 0 : e.type) === U.TASK_CHECK_SUBMISSION)
    return le().then(async (o) => {
      var y, g;
      const l = ((y = o == null ? void 0 : o.user) == null ? void 0 : y.id) || ((g = o == null ? void 0 : o.user) == null ? void 0 : g._id) || "";
      if (!l) {
        r({ ok: !1, status: 401, confirmed: !1 });
        return;
      }
      const u = await Je(e == null ? void 0 : e.taskId, { userId: l });
      if (!u || u.workflow !== Se.AUTO_APPLY) {
        r({ ok: !1, confirmed: !1 });
        return;
      }
      const d = await $i(
        { taskId: u.taskId, tabId: (e == null ? void 0 : e.tabId) ?? u.tabId, userId: l },
        { syncBackend: !0 }
      );
      r(d);
    }).catch(() => r({ ok: !1, confirmed: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_REGISTER || (e == null ? void 0 : e.type) === U.TASK_UPDATE)
    return le().then(async (o) => {
      var d, y;
      const l = ((d = o == null ? void 0 : o.user) == null ? void 0 : d.id) || ((y = o == null ? void 0 : o.user) == null ? void 0 : y._id) || "";
      if (!l) {
        r({ ok: !1, status: 401 });
        return;
      }
      const u = await Pt(
        { ...(e == null ? void 0 : e.task) || {}, userId: l },
        { syncBackend: !!(e != null && e.syncBackend) }
      );
      r({ ok: !!u, task: u });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.PING)
    return r({ ok: !0, source: "background" }), !1;
  if ((e == null ? void 0 : e.type) === U.GMAIL_STATUS)
    return le().then(async (o) => {
      var d, y, g, h, N, v;
      const l = ((d = o == null ? void 0 : o.user) == null ? void 0 : d.id) || ((y = o == null ? void 0 : o.user) == null ? void 0 : y._id) || "", u = await Pr();
      if (u != null && u.ok) {
        r({
          ok: !0,
          connected: !!((g = u.data) != null && g.connected),
          scope: ((h = u.data) == null ? void 0 : h.scope) || null,
          connectedAt: ((N = u.data) == null ? void 0 : N.connectedAt) || null,
          needsReconnect: !!((v = u.data) != null && v.needsReconnect),
          mode: "server"
        });
        return;
      }
      if ((u == null ? void 0 : u.status) === 404) {
        r({ ok: !0, ...va(l), mode: "local" });
        return;
      }
      r({ ok: !0, ...va(l), mode: "local" });
    }).catch(() => r({ ok: !0, connected: !1, expiresAt: null, scope: null })), !0;
  if ((e == null ? void 0 : e.type) === U.GMAIL_CONNECT)
    return $t(t) ? (le().then(async (o) => {
      var y, g, h;
      const l = ((y = o == null ? void 0 : o.user) == null ? void 0 : y.id) || ((g = o == null ? void 0 : o.user) == null ? void 0 : g._id) || "", u = await Pr();
      if (u != null && u.ok) {
        if ((h = u.data) != null && h.connected && !(e != null && e.forceConsent)) {
          r({
            ok: !0,
            connected: !0,
            scope: u.data.scope,
            connectedAt: u.data.connectedAt,
            reused: !0,
            mode: "server"
          });
          return;
        }
        const N = await Qs();
        if (N.ok) {
          r(N);
          return;
        }
        if (N.status !== 404) {
          r({
            ok: !1,
            code: N.code,
            error: N.error
          });
          return;
        }
      }
      const d = await Ur({
        userId: l,
        forceConsent: !!(e != null && e.forceConsent),
        allowInteractive: (e == null ? void 0 : e.allowInteractive) !== !1
      });
      if (!d.ok) {
        r({
          ok: !1,
          code: d.code,
          needsReauth: !!d.needsReauth,
          error: d.error
        });
        return;
      }
      r({
        ok: !0,
        connected: !0,
        scope: d.scope,
        expiresAt: d.expiresAt,
        reused: !!d.reused,
        source: d.source,
        mode: "local"
      });
    }).catch(
      () => r({
        ok: !1,
        error: "An unexpected error occurred during Gmail authorization."
      })
    ), !0) : (r({ ok: !1, error: "Gmail authorization request was rejected." }), !1);
  if ((e == null ? void 0 : e.type) === U.GMAIL_DISCONNECT)
    return le().then(async (o) => {
      var u, d;
      const l = ((u = o == null ? void 0 : o.user) == null ? void 0 : u.id) || ((d = o == null ? void 0 : o.user) == null ? void 0 : d._id) || "";
      return await Es().catch(() => {
      }), Js(l);
    }).then((o) => r(o)).catch(() => {
      Rr(), r({ ok: !0, connected: !1 });
    }), !0;
  if ((e == null ? void 0 : e.type) === U.AUTO_EMAIL_STATUS)
    return le().then((o) => {
      var d, y;
      const l = ((d = o == null ? void 0 : o.user) == null ? void 0 : d.id) || ((y = o == null ? void 0 : o.user) == null ? void 0 : y._id) || "", u = l && fr.get(l) || null;
      r({ ok: !0, sending: !!u, sendProgress: (u == null ? void 0 : u.progress) || null });
    }).catch(() => r({ ok: !0, sending: !1, sendProgress: null })), !0;
  if ((e == null ? void 0 : e.type) === U.GMAIL_SEND_BATCH) {
    if (!$t(t))
      return r({ ok: !1, error: "Email batch request was rejected." }), !1;
    const o = Array.isArray(e == null ? void 0 : e.targetIds) ? e.targetIds : [];
    return le().then(async (l) => {
      var v, O;
      const u = ((v = l == null ? void 0 : l.user) == null ? void 0 : v.id) || ((O = l == null ? void 0 : l.user) == null ? void 0 : O._id) || "";
      if (!u) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const d = await co(u), y = Array.isArray(e == null ? void 0 : e.queue) && e.queue.length > 0 ? e.queue : (d == null ? void 0 : d.queue) || [], g = Array.isArray(e == null ? void 0 : e.sentKeyHistory) ? e.sentKeyHistory : (d == null ? void 0 : d.sentKeyHistory) || [], h = Number.isInteger(e == null ? void 0 : e.batchSentCount) ? e.batchSentCount : (d == null ? void 0 : d.batchSentCount) || 0;
      if (!o.length || !y.length) {
        r({ ok: !1, error: "No pending emails to send." });
        return;
      }
      if (fr.has(u)) {
        r({
          ok: !1,
          status: 409,
          code: "BATCH_ALREADY_RUNNING",
          error: "A bulk email batch is already running."
        });
        return;
      }
      const N = (S) => {
        try {
          const k = chrome.runtime.sendMessage({
            type: U.AUTO_EMAIL_UPDATED,
            userId: u,
            ...S
          });
          k && typeof k.catch == "function" && k.catch(() => {
          });
        } catch {
        }
      };
      fr.set(u, { progress: { current: 1, total: o.length, email: "", id: "" } }), r({ ok: !0, accepted: !0, total: o.length });
      try {
        const S = await Pr(), k = async (F) => {
          var x, b;
          if (S != null && S.ok)
            return (x = S.data) != null && x.connected ? sr({
              recipientEmail: F.recipientEmail,
              subject: F.subject,
              body: F.body,
              attachResume: !!F.attachResume,
              idempotencyKey: F.idempotencyKey
            }) : {
              ok: !1,
              status: 403,
              code: (b = S.data) != null && b.needsReconnect ? "GMAIL_RECONNECT_REQUIRED" : "GMAIL_NOT_CONNECTED",
              needsReauth: !0,
              error: "Gmail is not connected yet. Click Connect Gmail once before sending."
            };
          const R = await Ur({ userId: u, allowInteractive: !1 });
          return !R.ok || !R.accessToken ? {
            ok: !1,
            status: 403,
            code: R.code || "GMAIL_AUTH_FAILED",
            needsReauth: !!R.needsReauth,
            error: R.error || "Gmail authorization was not completed."
          } : sr({
            recipientEmail: F.recipientEmail,
            subject: F.subject,
            body: F.body,
            gmailAccessToken: R.accessToken,
            attachResume: !!F.attachResume,
            idempotencyKey: F.idempotencyKey
          });
        };
        let j = Promise.resolve();
        const Y = (F) => (j = j.then(async () => {
          const R = await co(u), x = F(R || d || {});
          return await Dd(u, x), x;
        }).catch(() => null), j), _ = await Rd({
          queue: y,
          targetIds: o,
          sentKeyHistory: g,
          delayMs: o.length <= 2 ? 0 : ua,
          maxRateLimitRetries: Xe.maxRateLimitRetries,
          baseBackoffMs: Xe.baseBackoffMs,
          maxBackoffMs: Xe.maxBackoffMs,
          jitterRatio: Xe.jitterRatio,
          verifyBeforeRetry: async (F) => {
            const R = await ka(F);
            return R != null && R.ok ? R.data : null;
          },
          sendOne: k,
          onProgress: (F) => {
            fr.set(u, { progress: F }), N({ sending: !0, sendProgress: F });
          },
          onItemUpdate: (F) => {
            const R = F.filter((b) => b.status === Q.SENT && b.idempotencyKey).map((b) => b.idempotencyKey), x = Array.from(/* @__PURE__ */ new Set([...g, ...R])).slice(-250);
            Y((b) => ({
              ...b,
              queue: F,
              batchSentCount: Math.max(h, R.length),
              sentKeyHistory: x,
              lastBatchSuccess: null
            })), N({ sending: !0, queue: F, sentKeyHistory: x });
          }
        }), m = Pd(_.queue), A = _.queue.filter((F) => F.status === Q.SENT), T = Array.from(
          /* @__PURE__ */ new Set([
            ...g,
            ..._.newlySentKeys,
            ...A.map((F) => F.idempotencyKey).filter(Boolean)
          ])
        ).slice(-250), C = Math.max(
          A.length,
          h + _.newlySentIds.length
        ), I = m.pending.length + m.ready.length + m.generating.length + m.sending.length + m.aiFailed.length + m.failed.length + m.uncertain.length === 0 && C > 0, G = I ? { count: C, sentAt: Date.now() } : null, P = {
          queue: I ? [] : _.queue,
          batchSentCount: I ? 0 : C,
          sentKeyHistory: T,
          lastBatchSuccess: G
        };
        await Y((F) => ({
          ...F,
          ...P
        })), N({
          sending: !1,
          sendProgress: null,
          queue: P.queue,
          batchSentCount: P.batchSentCount,
          sentKeyHistory: T,
          lastBatchSuccess: G,
          unauthorizedHit: _.unauthorizedHit,
          unauthorizedError: _.unauthorizedError,
          gmailAuthFailed: _.gmailAuthFailed,
          gmailAuthError: _.gmailAuthError,
          rateLimited: _.rateLimited,
          rateLimitError: _.rateLimitError,
          remainingFailedCount: m.failed.length + m.aiFailed.length,
          remainingUncertainCount: m.uncertain.length
        });
      } finally {
        fr.delete(u);
      }
    }).catch(() => r({ ok: !1, error: "Could not start email send batch." })), !0;
  }
  if ((e == null ? void 0 : e.type) === U.AUTO_EMAIL_VERIFY_UNCERTAIN) {
    if (!$t(t))
      return r({ ok: !1, error: "Verification request was rejected." }), !1;
    const o = Array.isArray(e == null ? void 0 : e.idempotencyKeys) ? e.idempotencyKeys : [];
    return ka(o).then((l) => r(l)).catch(() => r({ ok: !1, error: "Unable to verify delivery status right now." })), !0;
  }
  if ((e == null ? void 0 : e.type) === U.GMAIL_SEND_EMAIL) {
    if (!$t(t))
      return r({ ok: !1, error: "Email send request was rejected." }), !1;
    const o = (e == null ? void 0 : e.payload) || {};
    return le().then(async (l) => {
      var h, N, v, O, S;
      const u = ((h = l == null ? void 0 : l.user) == null ? void 0 : h.id) || ((N = l == null ? void 0 : l.user) == null ? void 0 : N._id) || "", d = await Pr();
      if (d != null && d.ok) {
        if (!((v = d.data) != null && v.connected)) {
          r({
            ok: !1,
            status: 403,
            code: (O = d.data) != null && O.needsReconnect ? "GMAIL_RECONNECT_REQUIRED" : "GMAIL_NOT_CONNECTED",
            needsReauth: !0,
            error: (S = d.data) != null && S.needsReconnect ? "Gmail authorization expired or was revoked. Click Connect Gmail to reconnect." : "Gmail is not connected yet. Click Connect Gmail once before sending."
          });
          return;
        }
        const k = await sr({
          recipientEmail: o.recipientEmail,
          subject: o.subject,
          body: o.body,
          attachResume: !!o.attachResume,
          idempotencyKey: o.idempotencyKey
        });
        r(k);
        return;
      }
      const y = await Ur({
        userId: u,
        allowInteractive: (e == null ? void 0 : e.allowInteractive) !== !1
      });
      if (!y.ok || !y.accessToken) {
        r({
          ok: !1,
          status: 403,
          code: y.code || "GMAIL_AUTH_FAILED",
          needsReauth: !!y.needsReauth,
          error: y.error || "Gmail authorization was not completed."
        });
        return;
      }
      let g = await sr({
        recipientEmail: o.recipientEmail,
        subject: o.subject,
        body: o.body,
        gmailAccessToken: y.accessToken,
        attachResume: !!o.attachResume,
        idempotencyKey: o.idempotencyKey
      });
      if (!g.ok && g.code === "GMAIL_TOKEN_EXPIRED") {
        Rr(u);
        const k = await Ur({
          userId: u,
          skipCache: !0,
          allowInteractive: !1
        });
        if (k.ok && k.accessToken)
          g = await sr({
            recipientEmail: o.recipientEmail,
            subject: o.subject,
            body: o.body,
            gmailAccessToken: k.accessToken,
            attachResume: !!o.attachResume,
            idempotencyKey: o.idempotencyKey
          });
        else {
          r({
            ok: !1,
            status: 403,
            code: "GMAIL_AUTH_FAILED",
            needsReauth: !0,
            error: "Gmail authorization expired. Click Connect Gmail to reconnect."
          });
          return;
        }
      }
      !g.ok && (g.code === "GMAIL_AUTH_FAILED" || g.code === "GMAIL_TOKEN_EXPIRED") && Rr(u), r(g);
    }).catch(
      () => r({
        ok: !1,
        status: 0,
        code: "NETWORK_ERROR",
        error: "Unable to reach Gmail right now. Check your Sent folder before retrying."
      })
    ), !0;
  }
  if ((e == null ? void 0 : e.type) === U.SIDE_PANEL_OPEN)
    return el({ windowId: (e == null ? void 0 : e.windowId) ?? null }).then((o) => r(o)).catch(() => r({ ok: !1, error: "Unable to open side panel." })), !0;
  if ((e == null ? void 0 : e.type) === U.SIGN_OUT)
    return Rr(), Eu(), Ss().then((o) => r(o)).catch(
      () => r({
        ok: !1,
        error: "Unable to complete sign-out."
      })
    ), !0;
  if ((e == null ? void 0 : e.type) === U.DETECTION_INJECT) {
    const o = e == null ? void 0 : e.tabId;
    if (!Number.isInteger(o) || o <= 0)
      return r({ ok: !1, error: "Invalid active tab identifier." }), !1;
    if (!chrome.scripting || typeof chrome.scripting.executeScript != "function") {
      const u = (((p = (s = (f = chrome.runtime).getManifest) == null ? void 0 : s.call(f)) == null ? void 0 : p.permissions) || []).includes("scripting");
      return r({
        ok: !1,
        code: "SCRIPTING_UNAVAILABLE",
        error: u ? "Chrome scripting API is unavailable in the service worker. Remove and reload Autofy at chrome://extensions." : 'The "scripting" permission is not active yet. Click Reload (↻) on Autofy at chrome://extensions.'
      }), !1;
    }
    return chrome.scripting.executeScript({
      target: { tabId: o },
      files: ["content/contentScript.js"]
    }).then(() => r({ ok: !0 })).catch((l) => {
      const u = Vo((l == null ? void 0 : l.message) || "");
      r({
        ok: !1,
        code: u.code,
        error: u.message
      });
    }), !0;
  }
  return !1;
});
