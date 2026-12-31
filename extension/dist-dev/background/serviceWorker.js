const Ki = "Autofy", xr = "google", he = {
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
  JOB_BROWSER_INGEST: "/api/jobs/browser-ingest",
  AGENT_REASON: "/api/agent/reason",
  AGENT_TASKS: "/api/agent/tasks",
  AGENT_TASKS_STOP_ALL: "/api/agent/tasks/stop-all",
  APPLIED_JOBS: "/api/agent/applied-jobs"
}, lo = [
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
}, re = Object.freeze({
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
}), _e = Object.freeze({
  FILL_APPLICATION: "fill_application",
  AUTO_EMAIL: "auto_email",
  AUTO_APPLY: "auto_apply"
}), R = Object.freeze({
  RUNNING: "running",
  WAITING: "waiting",
  PAUSED: "paused",
  SUBMITTED: "submitted",
  FAILED: "failed",
  COMPLETED: "completed",
  STOPPED: "stopped"
}), se = Object.freeze({
  ASSISTED: "assisted",
  AUTONOMOUS: "autonomous"
}), T = {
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
  SUBMISSION_UNCONFIRMED: "submission_unconfirmed",
  SUBMITTED: "submitted",
  JOB_UNAVAILABLE: "job_unavailable",
  APPLICATION_BLOCKED: "application_blocked",
  PAUSED: "paused",
  STOPPED: "stopped",
  UNSUPPORTED: "unsupported",
  ERROR: "error"
}, qi = 3, uo = qi * 24 * 60 * 60 * 1e3, $e = {
  ASK_FIRST: "ask_first",
  AUTO_HIGH_CONFIDENCE: "auto_high_confidence",
  AUTO_WITH_AI_ANSWERS: "auto_with_ai_answers"
}, gr = {
  READY: "ready",
  SENSITIVE: "sensitive"
}, be = Object.freeze({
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
}), _t = {
  RESUME_UPLOAD: "resume_upload",
  COVER_LETTER: "cover_letter",
  EMPLOYMENT_QUESTIONS: "employment_questions",
  OPEN_ENDED_QUESTION: "open_ended_question"
}, Wi = !1, pa = "http://localhost:5000";
function Hi(e) {
  const t = e.trim();
  if (!t)
    return "";
  try {
    const n = new URL(t);
    return Wi && n.protocol, n.protocol !== "http:" && n.protocol !== "https:" ? pa : t.replace(/\/+$/, "");
  } catch {
    return pa;
  }
}
const pn = Object.freeze({
  apiBaseUrl: Hi("http://localhost:5000"),
  googleClientId: "854352469212-bvo01mdu5bhg8j902qcd32ourl8k8rld.apps.googleusercontent.com".trim()
}), Qe = "fillo_auth_session";
let Gr = null;
function Xn() {
  return typeof chrome < "u" && !!(chrome.storage && chrome.storage.local);
}
async function zi() {
  if (!(!Xn() || typeof chrome.storage.local.setAccessLevel != "function"))
    try {
      await chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
    } catch {
    }
}
async function ae() {
  if (!Xn())
    return Gr;
  const e = await chrome.storage.local.get(Qe);
  return (e == null ? void 0 : e[Qe]) || null;
}
async function fo(e) {
  const t = typeof e.accessTokenExpiresIn == "number" ? Date.now() + e.accessTokenExpiresIn * 1e3 : null, n = {
    accessToken: e.accessToken,
    refreshToken: e.refreshToken,
    accessTokenExpiresAt: t,
    refreshTokenExpiresAt: e.refreshTokenExpiresAt || null,
    user: e.user || null
  };
  return Xn() ? (await chrome.storage.local.set({ [Qe]: n }), n) : (Gr = n, n);
}
async function po() {
  Gr = null, Xn() && await chrome.storage.local.remove(Qe);
}
const Ji = 45e3, Xi = 45e3, bo = 45e3, Qi = 30 * 1e3, pr = 1500;
let In = null;
function Zi(e) {
  var i, u;
  const t = (u = (i = e == null ? void 0 : e.headers) == null ? void 0 : i.get) == null ? void 0 : u.call(i, "retry-after");
  if (!t) return;
  const n = String(t).trim(), r = Number(n);
  if (Number.isFinite(r) && r > 0)
    return Math.ceil(r);
  const o = Date.parse(n);
  if (Number.isFinite(o)) {
    const f = Math.ceil((o - Date.now()) / 1e3);
    return f > 0 ? f : void 0;
  }
}
function vn(e) {
  return new Promise((t) => setTimeout(t, e));
}
async function bn(e, {
  serviceLabel: t = "Autofy API",
  maxRetries: n = 2,
  baseDelayMs: r = 1e3,
  maxWaitMs: o = 15e3,
  sleepFn: i = vn
} = {}) {
  let u = null;
  for (let f = 0; f <= n; f += 1) {
    const s = await e();
    if (u = s, s != null && s.ok || (s == null ? void 0 : s.status) !== 429)
      return s;
    const p = Number(s.retryAfterSeconds || 0);
    if (f === n || p > 0 && p * 1e3 > o) {
      const c = p > 0 ? ` Retry in ~${p}s.` : " Please try again shortly.", l = s.error || `${t} rate limit reached.`;
      return {
        ...s,
        service: s.service || t,
        error: l.toLowerCase().includes(t.toLowerCase()) ? `${l}${c}` : `${t}: ${l}${c}`
      };
    }
    const a = p > 0 ? Math.min(o, p * 1e3) : Math.min(o, r * Math.pow(2, f));
    await i(a);
  }
  return u;
}
async function ut(e, { method: t = "GET", body: n, accessToken: r, timeoutMs: o = Ji, _retriedWakeup: i = !1 } = {}) {
  const u = String(t || "GET").toUpperCase(), f = !i && (u === "GET" || u === "HEAD"), s = new AbortController(), p = setTimeout(() => s.abort(), o), a = `${pn.apiBaseUrl}${e}`, c = {
    Accept: "application/json"
  };
  n !== void 0 && (c["Content-Type"] = "application/json"), r && (c.Authorization = `Bearer ${r}`);
  try {
    const l = await fetch(a, {
      method: u,
      headers: c,
      body: n !== void 0 ? JSON.stringify(n) : void 0,
      signal: s.signal
    }), d = l.headers.get("content-type") || "", b = l.status === 502 || l.status === 503 || l.status === 504;
    if (!d.includes("application/json"))
      return b && f ? (clearTimeout(p), await vn(pr), ut(e, {
        method: u,
        body: n,
        accessToken: r,
        timeoutMs: o,
        _retriedWakeup: !0
      })) : b ? {
        ok: !1,
        status: l.status,
        code: "SERVER_UNAVAILABLE",
        retryable: !0,
        error: `Waking up Autofy backend (HTTP ${l.status}). Free hosting may be waking up—please retry in a few seconds.`
      } : {
        ok: !1,
        status: l.status,
        code: "UNEXPECTED_RESPONSE_FORMAT",
        error: `Unexpected response format (HTTP ${l.status}).`
      };
    let m;
    try {
      m = await l.json();
    } catch {
      return b ? {
        ok: !1,
        status: l.status,
        code: "SERVER_UNAVAILABLE",
        retryable: !0,
        error: `Waking up Autofy backend (HTTP ${l.status}). Please retry in a few seconds.`
      } : {
        ok: !1,
        status: l.status,
        code: "MALFORMED_JSON_RESPONSE",
        error: `Server returned malformed JSON (HTTP ${l.status}). Please retry.`
      };
    }
    if (!l.ok) {
      if (b && f)
        return clearTimeout(p), await vn(pr), ut(e, {
          method: u,
          body: n,
          accessToken: r,
          timeoutMs: o,
          _retriedWakeup: !0
        });
      const h = l.status === 429 ? Zi(l) : void 0;
      return {
        ok: !1,
        status: l.status,
        error: (m == null ? void 0 : m.error) || `Request failed with HTTP ${l.status}.`,
        code: m == null ? void 0 : m.code,
        service: m == null ? void 0 : m.service,
        retryable: l.status === 429 || b,
        retryAfterSeconds: (m == null ? void 0 : m.retryAfterSeconds) ?? h
      };
    }
    return {
      ok: !0,
      status: l.status,
      data: m
    };
  } catch (l) {
    const d = (l == null ? void 0 : l.name) === "AbortError";
    return !d && f ? (clearTimeout(p), await vn(pr), ut(e, {
      method: u,
      body: n,
      accessToken: r,
      timeoutMs: o,
      _retriedWakeup: !0
    })) : {
      ok: !1,
      status: 0,
      code: d ? "TIMEOUT" : "NETWORK_ERROR",
      retryable: !d,
      error: d ? "Waking up Autofy backend timed out. Free hosting may be waking up—please retry in a few seconds." : "Unable to reach the Autofy backend. Check your internet connection and try again."
    };
  } finally {
    clearTimeout(p);
  }
}
async function es({ code: e, codeVerifier: t, redirectUri: n }) {
  const r = await ut(he.AUTH_GOOGLE, {
    method: "POST",
    body: { code: e, codeVerifier: t, redirectUri: n }
  });
  return r.ok && await fo(r.data), r;
}
function ts(e) {
  return ut(he.AUTH_REFRESH, {
    method: "POST",
    body: { refreshToken: e }
  });
}
async function ns() {
  const e = await ae();
  let t = !0;
  return (e != null && e.accessToken || e != null && e.refreshToken) && (t = (await ut(he.AUTH_LOGOUT, {
    method: "POST",
    accessToken: e == null ? void 0 : e.accessToken,
    body: e != null && e.refreshToken ? { refreshToken: e.refreshToken } : {}
  })).ok), await po(), { ok: !0, serverRevoked: t };
}
async function rs(e) {
  return In || (In = (async () => {
    const t = await ts(e);
    return t.ok ? (await fo(t.data), { ok: !0, accessToken: t.data.accessToken }) : t.status === 401 || t.status === 403 ? (await po(), {
      ok: !1,
      status: t.status,
      error: "Your session expired. Please sign in again."
    }) : {
      ok: !1,
      status: t.status,
      error: t.error || "Unable to refresh session."
    };
  })().finally(() => {
    In = null;
  })), In;
}
async function Bn({ forceRefresh: e = !1 } = {}) {
  const t = await ae();
  if (!(t != null && t.refreshToken))
    return { ok: !1, error: "Please sign in to continue." };
  const n = Date.now();
  return !e && !!t.accessToken && (!t.accessTokenExpiresAt || t.accessTokenExpiresAt - n > Qi) ? { ok: !0, accessToken: t.accessToken } : rs(t.refreshToken);
}
async function Le(e, t = {}) {
  const n = await Bn();
  if (!n.ok)
    return { ok: !1, status: n.status || 401, error: n.error };
  let r = await ut(e, {
    ...t,
    accessToken: n.accessToken
  });
  if (!r.ok && r.status === 401) {
    const o = await Bn({ forceRefresh: !0 });
    if (!o.ok)
      return { ok: !1, status: 401, error: o.error };
    r = await ut(e, {
      ...t,
      accessToken: o.accessToken
    });
  }
  return r;
}
function cn() {
  return Le(he.RESUME_CURRENT, { method: "GET" });
}
async function yo(e, t = "resume.pdf") {
  const n = async (i) => {
    const u = new AbortController(), f = setTimeout(() => u.abort(), Xi), s = `${pn.apiBaseUrl}${e}`;
    try {
      const p = await fetch(s, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${i}`
        },
        signal: u.signal
      });
      if (!p.ok) {
        let m = `Download failed (HTTP ${p.status}).`;
        if ((p.headers.get("content-type") || "").includes("application/json")) {
          const A = await p.json();
          m = (A == null ? void 0 : A.error) || m;
        }
        return { ok: !1, status: p.status, error: m };
      }
      const a = await p.blob(), c = p.headers.get("content-disposition") || "", l = /filename\*=UTF-8''([^;]+)/i.exec(c), d = /filename="([^"]+)"/i.exec(c);
      let b = t;
      if (l != null && l[1])
        try {
          b = decodeURIComponent(l[1]);
        } catch {
          b = l[1];
        }
      else d != null && d[1] && (b = d[1]);
      return { ok: !0, status: p.status, blob: a, fileName: b };
    } catch (p) {
      return {
        ok: !1,
        status: 0,
        error: (p == null ? void 0 : p.name) === "AbortError" ? "Download timed out. Free hosting may be waking up—please try again." : "Unable to download file. Check your internet connection and try again."
      };
    } finally {
      clearTimeout(f);
    }
  }, r = await Bn();
  if (!r.ok)
    return { ok: !1, status: r.status || 401, error: r.error };
  let o = await n(r.accessToken);
  if (!o.ok && o.status === 401) {
    const i = await Bn({ forceRefresh: !0 });
    if (!i.ok)
      return { ok: !1, status: 401, error: i.error };
    o = await n(i.accessToken);
  }
  return o;
}
function mo() {
  return yo(he.RESUME_DOWNLOAD, "resume");
}
function ln() {
  return Le(he.PROFILE, { method: "GET" });
}
function go(e) {
  return yo(
    `${he.OPTIMIZED_RESUMES}/${encodeURIComponent(e)}/download`,
    "Resume.pdf"
  );
}
function _o(e) {
  return Le(he.APPLICATION_ANSWERS_GENERATE, {
    method: "POST",
    body: e,
    timeoutMs: bo
  });
}
function ho(e = 50) {
  const t = new URLSearchParams();
  return t.set("limit", String(e)), Le(`${he.ANSWER_MEMORY}?${t.toString()}`, {
    method: "GET"
  });
}
function Nn() {
  return Le(he.APPLICATION_EMAIL_GMAIL_STATUS, {
    method: "GET"
  });
}
function as({ code: e, codeVerifier: t, redirectUri: n }) {
  return Le(he.APPLICATION_EMAIL_GMAIL_CONNECT, {
    method: "POST",
    body: { code: e, codeVerifier: t, redirectUri: n }
  });
}
function os() {
  return Le(he.APPLICATION_EMAIL_GMAIL_DISCONNECT, {
    method: "DELETE"
  });
}
function en(e) {
  return Le(he.APPLICATION_EMAIL_GMAIL_SEND, {
    method: "POST",
    body: e,
    timeoutMs: 35e3
  });
}
function is(e = []) {
  return bn(
    () => Le(he.JOB_BROWSER_INGEST, {
      method: "POST",
      body: { jobs: e },
      timeoutMs: 25e3
    }),
    { serviceLabel: "Job Discovery", maxRetries: 2, baseDelayMs: 1200 }
  );
}
function ss(e) {
  return bn(
    () => Le(he.AGENT_REASON, {
      method: "POST",
      body: e,
      timeoutMs: bo
    }),
    { serviceLabel: "Auto Apply AI Reasoning (Gemini)", maxRetries: 2, baseDelayMs: 1500 }
  );
}
function cs() {
  return Le(he.PERSONAL_LIBRARY_SNAPSHOT, {
    method: "GET",
    timeoutMs: 6e3
  });
}
function ls(e) {
  return bn(
    () => Le(he.AGENT_TASKS, {
      method: "POST",
      body: e,
      timeoutMs: 1e4
    }),
    { serviceLabel: "Auto Apply Task Sync", maxRetries: 1, baseDelayMs: 1500 }
  );
}
function _r(e, t) {
  return bn(
    () => Le(`${he.AGENT_TASKS}/${encodeURIComponent(e)}`, {
      method: "PATCH",
      body: t,
      timeoutMs: 1e4
    }),
    { serviceLabel: "Auto Apply Task Sync", maxRetries: 1, baseDelayMs: 1500 }
  );
}
function us() {
  return Le(he.AGENT_TASKS_STOP_ALL, {
    method: "POST",
    body: {},
    timeoutMs: 1e4
  });
}
function ds(e) {
  return bn(
    () => Le(he.APPLIED_JOBS, {
      method: "POST",
      body: e,
      timeoutMs: 1e4
    }),
    { serviceLabel: "Applied Jobs History", maxRetries: 2, baseDelayMs: 1200 }
  );
}
const Tt = "autofy_oauth_flow_lock_v1", fs = 15 * 1e3, ps = 120 * 1e3, bs = 10 * 1e3, ys = 350;
let vt = null, tn = "", nn = "";
function jr(e) {
  var t, n;
  return e || (typeof chrome < "u" && ((n = (t = chrome.storage) == null ? void 0 : t.session) != null && n.get) ? chrome.storage.session : null);
}
function ba(e = "") {
  return String(e || "").toLowerCase().includes("only one web auth flow is allowed at a time");
}
function ms() {
  return `owner_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
async function gs(e, t = Date.now()) {
  const n = jr(e);
  if (!n) return null;
  try {
    const r = await n.get(Tt), o = r == null ? void 0 : r[Tt];
    return !o || typeof o != "object" ? null : typeof o.expiresAt != "number" || o.expiresAt <= t ? (await n.remove(Tt), null) : o;
  } catch {
    return null;
  }
}
async function _s(e, t) {
  const n = jr(t);
  if (n)
    try {
      await n.set({ [Tt]: e });
    } catch {
    }
}
async function hs(e, t) {
  const n = jr(t);
  if (n)
    try {
      const r = await n.get(Tt), o = r == null ? void 0 : r[Tt];
      (!o || o.ownerId === e || o.expiresAt <= Date.now()) && await n.remove(Tt);
    } catch {
    }
}
function Ss(e, t) {
  let n = null;
  const r = new Promise((o, i) => {
    n = setTimeout(() => {
      const u = new Error("Authorization window timed out. Please try again.");
      u.code = "OAUTH_TIMEOUT", i(u);
    }, t);
  });
  return Promise.race([e, r]).finally(() => {
    n !== null && clearTimeout(n);
  });
}
async function Br({
  url: e,
  interactive: t = !0,
  flowKey: n = "default",
  timeoutMs: r = t ? ps : fs,
  identityApi: o = typeof chrome < "u" ? chrome.identity : null,
  storageArea: i = null,
  sleep: u = (s) => new Promise((p) => setTimeout(p, s)),
  now: f = () => Date.now()
} = {}) {
  if (!o || typeof o.launchWebAuthFlow != "function") {
    const c = new Error("Chrome Identity API is unavailable.");
    throw c.code = "IDENTITY_UNAVAILABLE", c;
  }
  if (vt && tn === n)
    return vt;
  if (vt && tn !== n) {
    const c = new Error("A Google sign-in window is already open. Complete or close it, then try again.");
    throw c.code = "OAUTH_FLOW_IN_PROGRESS", c;
  }
  const s = ms(), p = f();
  nn = s, tn = n;
  const a = (async () => {
    const c = await gs(i, p);
    if (c && c.ownerId !== s) {
      nn === s && (vt = null, tn = "", nn = "");
      const d = new Error("A Google sign-in window is already open. Complete or close it, then try again.");
      throw d.code = "OAUTH_FLOW_IN_PROGRESS", d;
    }
    await _s(
      {
        flowKey: n,
        ownerId: s,
        startedAt: p,
        expiresAt: p + r + bs
      },
      i
    );
    const l = () => Ss(
      o.launchWebAuthFlow({ url: e, interactive: t }),
      r
    );
    try {
      return await l();
    } catch (d) {
      if (ba(d == null ? void 0 : d.message)) {
        await u(ys);
        try {
          return await l();
        } catch (b) {
          if (ba(b == null ? void 0 : b.message)) {
            const m = new Error(
              "A Google sign-in window is already open. Complete or close it, then try again."
            );
            throw m.code = "OAUTH_FLOW_IN_PROGRESS", m;
          }
          throw b;
        }
      }
      throw d;
    } finally {
      await hs(s, i), nn === s && (vt = null, tn = "", nn = "");
    }
  })();
  return vt = a, a;
}
const Ts = "https://accounts.google.com/o/oauth2/v2/auth", As = "openid email profile";
function So(e) {
  let t = "";
  for (let n = 0; n < e.length; n += 1)
    t += String.fromCharCode(e[n]);
  return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function ya(e = 32) {
  const t = new Uint8Array(e);
  return crypto.getRandomValues(t), So(t);
}
async function ws(e) {
  const t = new TextEncoder().encode(e), n = await crypto.subtle.digest("SHA-256", t);
  return So(new Uint8Array(n));
}
function Es(e, t) {
  if (typeof e != "string" || typeof t != "string" || e.length !== t.length)
    return !1;
  let n = 0;
  for (let r = 0; r < e.length; r += 1)
    n |= e.charCodeAt(r) ^ t.charCodeAt(r);
  return n === 0;
}
function Is(e) {
  return String(e || "").replace(/https?:\/\/\S+/gi, "[URL]").replace(/code=[^&\s]+/gi, "code=[REDACTED]").replace(/state=[^&\s]+/gi, "state=[REDACTED]").trim();
}
async function Ns({
  clientId: e = pn.googleClientId,
  exchangeCode: t = es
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
  const n = chrome.identity.getRedirectURL(xr), r = ya(32), o = ya(32), i = await ws(o), u = new URL(Ts);
  u.searchParams.set("client_id", e), u.searchParams.set("redirect_uri", n), u.searchParams.set("response_type", "code"), u.searchParams.set("scope", As), u.searchParams.set("state", r), u.searchParams.set("code_challenge", i), u.searchParams.set("code_challenge_method", "S256"), u.searchParams.set("prompt", "select_account");
  let f;
  try {
    f = await Br({
      url: u.toString(),
      interactive: !0,
      flowKey: "google_sign_in"
    });
  } catch (d) {
    const b = Is(d == null ? void 0 : d.message), m = b.toLowerCase().includes("did not approve"), h = b.toLowerCase().includes("redirect_uri_mismatch"), A = (d == null ? void 0 : d.code) === "OAUTH_FLOW_IN_PROGRESS";
    return {
      ok: !1,
      code: d == null ? void 0 : d.code,
      error: A ? b : m ? "Google sign-in was cancelled." : h ? `Google OAuth redirect URI mismatch. Register ${n} in Google Cloud Console.` : b ? `Google sign-in could not be completed: ${b}` : "Google sign-in could not be completed."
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
      error: p === "access_denied" ? "Google sign-in was cancelled." : p === "redirect_uri_mismatch" ? `Google OAuth redirect URI mismatch. Register ${n} in Google Cloud Console.` : `Google sign-in failed (${p}). Please try again.`
    };
  const a = s.searchParams.get("state"), c = s.searchParams.get("code");
  if (!a || !Es(r, a))
    return {
      ok: !1,
      error: "Invalid OAuth state received. Sign-in aborted for security."
    };
  if (!c)
    return {
      ok: !1,
      error: "Google sign-in did not return an authorization code."
    };
  const l = await t({
    code: c,
    codeVerifier: o,
    redirectUri: n
  });
  return l.ok ? {
    ok: !0,
    user: l.data.user
  } : {
    ok: !1,
    error: l.code === "INVALID_REDIRECT_URI" ? `Google OAuth redirect URI (${n}) is not in the server allowlist.` : l.error || "Failed to verify Google sign-in with the server.",
    code: l.code
  };
}
const To = "https://accounts.google.com/o/oauth2/v2/auth", Os = "https://oauth2.googleapis.com/revoke", xt = "https://www.googleapis.com/auth/gmail.send", Cs = 60 * 1e3, ks = "__default__", ma = 200, wt = /* @__PURE__ */ new Map(), On = /* @__PURE__ */ new Map();
function Qn(e) {
  return String(e || "").trim() || ks;
}
function $r(e) {
  let t = "";
  for (let n = 0; n < e.length; n += 1)
    t += String.fromCharCode(e[n]);
  return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function Ao() {
  const e = new Uint8Array(24);
  return crypto.getRandomValues(e), $r(e);
}
function Ls(e = 32) {
  const t = new Uint8Array(e);
  return crypto.getRandomValues(t), $r(t);
}
async function Ps(e) {
  const t = new TextEncoder().encode(e), n = await crypto.subtle.digest("SHA-256", t);
  return $r(new Uint8Array(n));
}
function wo(e) {
  return String(e || "").replace(/access_token=[^&\s]+/gi, "access_token=[REDACTED]").replace(/code=[^&\s]+/gi, "code=[REDACTED]").replace(/https?:\/\/\S+/gi, "[URL]").trim();
}
function $n(e, t) {
  const n = String(e || "").toLowerCase();
  return n.includes("only one web auth flow is allowed at a time") || n.includes("already open") ? "A Google sign-in window is already open. Complete or close it, then try again." : n.includes("timed out") ? "Gmail authorization timed out. Please try connecting again." : n === "access_denied" || n.includes("did not approve") ? 'Gmail authorization was cancelled or blocked. If Google showed Error 403 ("has not completed the Google verification process"), add your Gmail address under OAuth consent screen → Test users in Google Cloud Console (or complete Google app verification).' : n.includes("redirect_uri_mismatch") ? `Gmail OAuth redirect URI mismatch. Register ${t} in Google Cloud Console.` : n === "invalid_scope" ? "Gmail API send scope (gmail.send) is not enabled on the OAuth consent screen in Google Cloud Console." : e ? `Gmail authorization failed (${e}).` : "Gmail authorization could not be completed.";
}
function Eo(e, t = Date.now()) {
  return !!(e && typeof e.accessToken == "string" && e.accessToken.length > 0 && typeof e.expiresAt == "number" && e.expiresAt - Cs > t && String(e.scope || "").split(/\s+/).includes(xt));
}
function ga(e = "", t = Date.now()) {
  const n = wt.get(Qn(e));
  return Eo(n, t) ? {
    connected: !0,
    expiresAt: n.expiresAt,
    scope: n.scope
  } : { connected: !1, expiresAt: null, scope: null };
}
function Cn(e = "") {
  if (e) {
    wt.delete(Qn(e));
    return;
  }
  wt.clear();
}
async function Us(e = "", { fetchImpl: t = globalThis.fetch } = {}) {
  const n = Qn(e), r = wt.get(n);
  if (wt.delete(n), r != null && r.accessToken && typeof t == "function")
    try {
      await t(Os, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `token=${encodeURIComponent(r.accessToken)}`
      });
    } catch {
    }
  return { ok: !0, connected: !1 };
}
function Rs(e = "") {
  const t = String(e || "").toLowerCase();
  return t.includes("interaction_required") || t.includes("consent_required") || t.includes("login_required") || t.includes("account_selection_required") || t.includes("user interaction required") || t.includes("authorization page could not be loaded") || t.includes("did not approve") || t.includes("window was closed") || t.includes("no response");
}
async function Ds({
  clientId: e = pn.googleClientId,
  exchangeCode: t = as,
  identityApi: n = typeof chrome < "u" ? chrome.identity : null,
  storageArea: r = null
} = {}) {
  var b, m, h;
  if (!n || typeof n.launchWebAuthFlow != "function")
    return {
      ok: !1,
      error: "Gmail connection requires running Autofy as an unpacked Chrome extension."
    };
  if (!e)
    return {
      ok: !1,
      error: "Google OAuth Client ID is not configured in extension/.env."
    };
  const o = n.getRedirectURL(xr), i = Ao(), u = Ls(32), f = await Ps(u), s = new URL(To);
  s.searchParams.set("client_id", e), s.searchParams.set("redirect_uri", o), s.searchParams.set("response_type", "code"), s.searchParams.set("scope", xt), s.searchParams.set("access_type", "offline"), s.searchParams.set("prompt", "consent"), s.searchParams.set("include_granted_scopes", "false"), s.searchParams.set("state", i), s.searchParams.set("code_challenge", f), s.searchParams.set("code_challenge_method", "S256");
  let p;
  try {
    p = await Br({
      url: s.toString(),
      interactive: !0,
      flowKey: "gmail_connect_pkce",
      identityApi: n,
      storageArea: r
    });
  } catch (A) {
    const k = wo(A == null ? void 0 : A.message);
    return {
      ok: !1,
      code: (A == null ? void 0 : A.code) || "GMAIL_AUTH_FAILED",
      error: $n(k, o)
    };
  }
  if (!p)
    return { ok: !1, error: "No authorization response received from Google." };
  let a;
  try {
    a = new URL(p);
  } catch {
    return { ok: !1, error: "Invalid authorization response from Google." };
  }
  const c = a.searchParams.get("error");
  if (c)
    return {
      ok: !1,
      code: c === "access_denied" ? "GMAIL_AUTH_CANCELLED" : "GMAIL_AUTH_FAILED",
      error: $n(c, o)
    };
  if (a.searchParams.get("state") !== i)
    return { ok: !1, error: "Invalid OAuth state received. Authorization aborted." };
  const l = a.searchParams.get("code");
  if (!l)
    return { ok: !1, error: "Google did not return an authorization code." };
  const d = await t({
    code: l,
    codeVerifier: u,
    redirectUri: o
  });
  return d != null && d.ok ? {
    ok: !0,
    connected: !!(((b = d.data) == null ? void 0 : b.connected) ?? !0),
    scope: ((m = d.data) == null ? void 0 : m.scope) || xt,
    connectedAt: ((h = d.data) == null ? void 0 : h.connectedAt) || (/* @__PURE__ */ new Date()).toISOString(),
    mode: "server"
  } : {
    ok: !1,
    status: d == null ? void 0 : d.status,
    code: (d == null ? void 0 : d.code) || "GMAIL_CONNECT_FAILED",
    error: (d == null ? void 0 : d.error) || "Could not save Gmail connection."
  };
}
async function _a({
  clientId: e,
  interactive: t,
  promptMode: n,
  flowKey: r,
  identityApi: o = typeof chrome < "u" ? chrome.identity : null,
  storageArea: i = null
}) {
  const u = o.getRedirectURL(xr), f = Ao(), s = new URL(To);
  s.searchParams.set("client_id", e), s.searchParams.set("redirect_uri", u), s.searchParams.set("response_type", "token"), s.searchParams.set("scope", xt), s.searchParams.set("state", f), n && s.searchParams.set("prompt", n);
  let p;
  try {
    p = await Br({
      url: s.toString(),
      interactive: t,
      flowKey: r,
      identityApi: o,
      storageArea: i
    });
  } catch (m) {
    const h = wo(m == null ? void 0 : m.message);
    return {
      ok: !1,
      code: (m == null ? void 0 : m.code) || "",
      rawError: h,
      error: $n(h, u)
    };
  }
  if (!p)
    return {
      ok: !1,
      rawError: "no response",
      error: "No authorization response received from Google."
    };
  let a;
  try {
    const m = new URL(p);
    a = new URLSearchParams(m.hash ? m.hash.slice(1) : m.search.slice(1));
  } catch {
    return { ok: !1, error: "Invalid authorization response from Google." };
  }
  const c = a.get("error");
  if (c)
    return {
      ok: !1,
      rawError: c,
      error: $n(c, u)
    };
  if (a.get("state") !== f)
    return { ok: !1, error: "Invalid OAuth state received. Authorization aborted." };
  const l = a.get("access_token");
  if (!l)
    return { ok: !1, error: "Google did not return a Gmail access token." };
  const d = String(a.get("scope") || "").trim();
  if (d && !d.split(/\s+/).includes(xt))
    return {
      ok: !1,
      code: "MISSING_GMAIL_SEND_SCOPE",
      error: "Granted Google permissions do not include Gmail send access (gmail.send). Please reauthorize and grant send permission."
    };
  const b = Math.max(60, Number(a.get("expires_in") || 3600));
  return {
    ok: !0,
    accessToken: l,
    scope: d || xt,
    expiresIn: b
  };
}
async function kn({
  userId: e = "",
  clientId: t = pn.googleClientId,
  forceConsent: n = !1,
  allowInteractive: r = !0,
  skipCache: o = !1,
  now: i = () => Date.now(),
  sleep: u = (s) => new Promise((p) => setTimeout(p, s)),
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
  const s = Qn(e), p = i();
  if (!o && !n) {
    const c = wt.get(s);
    if (Eo(c, p))
      return {
        ok: !0,
        accessToken: c.accessToken,
        scope: c.scope,
        expiresIn: Math.max(1, Math.round((c.expiresAt - p) / 1e3)),
        expiresAt: c.expiresAt,
        reused: !0,
        source: "cache"
      };
  }
  if (On.has(s))
    return On.get(s);
  const a = (async () => {
    let c = null, l = n, d = !1;
    if (!n) {
      d = !0;
      const h = await _a({
        clientId: t,
        interactive: !1,
        promptMode: "none",
        flowKey: `gmail_silent_${s}`,
        storageArea: f
      });
      if (h.ok)
        c = { ...h, reused: !0, source: "silent" };
      else {
        if (h.code === "OAUTH_FLOW_IN_PROGRESS")
          return {
            ok: !1,
            code: "OAUTH_FLOW_IN_PROGRESS",
            error: h.error
          };
        if (h.code === "MISSING_GMAIL_SEND_SCOPE") {
          if (!r)
            return {
              ok: !1,
              code: "MISSING_GMAIL_SEND_SCOPE",
              needsReauth: !0,
              error: h.error
            };
          l = !0, c = null;
        } else if (r) {
          if (!Rs(h.rawError))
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
    if (!c) {
      if (!r)
        return {
          ok: !1,
          code: "GMAIL_INTERACTION_REQUIRED",
          needsReauth: !0,
          error: "Gmail authorization is required to send emails."
        };
      d && ma > 0 && await u(ma);
      const h = await _a({
        clientId: t,
        interactive: !0,
        promptMode: l ? "consent" : null,
        flowKey: `gmail_interactive_${s}`,
        storageArea: f
      });
      if (!h.ok)
        return {
          ok: !1,
          code: h.code || "GMAIL_AUTH_FAILED",
          error: h.error
        };
      c = { ...h, reused: !1, source: "interactive" };
    }
    const b = i(), m = b + c.expiresIn * 1e3;
    return wt.set(s, {
      accessToken: c.accessToken,
      expiresAt: m,
      scope: c.scope,
      grantedAt: b
    }), {
      ok: !0,
      accessToken: c.accessToken,
      scope: c.scope,
      expiresIn: c.expiresIn,
      expiresAt: m,
      reused: c.reused,
      source: c.source
    };
  })();
  On.set(s, a);
  try {
    return await a;
  } finally {
    On.delete(s);
  }
}
function Io(e = "") {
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
function No(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
async function vs(e = No()) {
  if (!(e != null && e.sidePanel) || typeof e.sidePanel.setPanelBehavior != "function")
    return { ok: !1, supported: !1 };
  try {
    return await e.sidePanel.setPanelBehavior({ openPanelOnActionClick: !0 }), { ok: !0, supported: !0 };
  } catch {
    return { ok: !1, supported: !0 };
  }
}
async function Ms({ windowId: e = null, chromeApi: t = No() } = {}) {
  var n;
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
    let r = e;
    if (!Number.isInteger(r) && ((n = t == null ? void 0 : t.windows) != null && n.getLastFocused)) {
      const o = await t.windows.getLastFocused();
      r = (o == null ? void 0 : o.id) ?? null;
    }
    return Number.isInteger(r) ? (await t.sidePanel.open({ windowId: r }), { ok: !0, supported: !0 }) : { ok: !1, error: "Unable to determine the current browser window." };
  } catch {
    return { ok: !1, error: "Unable to open the Autofy side panel." };
  }
}
const Yn = Object.freeze({
  HIGH: 0.85,
  MEDIUM: 0.6
}), V = Object.freeze({
  READY: "ready",
  NEEDS_REVIEW: "needs_review",
  ALREADY_POPULATED: "already_populated",
  CONFLICT_EXISTING: "conflict_existing",
  MANUAL_ACTION_REQUIRED: "manual_action_required",
  SKIPPED: "skipped"
}), ha = Object.freeze({
  FILLED: "filled",
  ALREADY_POPULATED: "already_populated",
  SKIPPED: "skipped",
  MANUAL_ACTION_REQUIRED: "manual_action_required",
  FAILED_VERIFICATION: "failed_verification"
}), hr = new RegExp(
  [
    "\\bcurrent\\s*company\\b",
    "\\bcurrent\\s*employer\\b",
    "\\bexpected\\s*(?:salary|ctc|compensation|pay)\\b",
    "\\bdesired\\s*(?:salary|ctc|compensation|pay)\\b",
    "\\bsalary\\s*expectation",
    "\\bcurrent\\s*(?:salary|ctc|compensation)\\b",
    "\\bnotice\\s*period\\b",
    "\\byears?\\s*of\\s*experience\\b",
    "\\btotal\\s*experience\\b",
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
), Oo = new RegExp(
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
), Yr = new RegExp(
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
), Fs = new RegExp(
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
), xs = /\b(?:second|third|fourth|previous|prior|other|additional)\b|(?:[\s_#\-\[(]+(?:[2-9]|1\d)(?:[\s_\])]|$))/i;
function Gs(e, t = 160) {
  return String(e || "").replace(/[\x00-\x1f\x7f]/g, " ").replace(/\s+/g, " ").replace(/\s*[*✱]+\s*$/g, "").trim().slice(0, t);
}
function js(e, t = 200) {
  return Gs(e, t);
}
const Bs = /* @__PURE__ */ new Set(["step", "page", "stage", "tab", "wizardstep", "section"]);
function $s(e) {
  if (!e || typeof e != "string") return null;
  try {
    const t = new URL(e);
    if (t.protocol !== "http:" && t.protocol !== "https:")
      return null;
    const n = new URLSearchParams();
    for (const [o, i] of t.searchParams.entries())
      Bs.has(o.toLowerCase()) && n.set(o.toLowerCase(), js(i, 32));
    const r = n.toString();
    return `${t.origin}${t.pathname}${r ? `?${r}` : ""}`;
  } catch {
    return null;
  }
}
function Zn(e) {
  if (!e || typeof e != "string") return null;
  try {
    const t = new URL(e);
    return t.protocol !== "http:" && t.protocol !== "https:" ? null : t.origin;
  } catch {
    return null;
  }
}
const Sr = "autofy_tab_panel_states", Tr = "autofy_tab_ui_states", Ys = 360 * 60 * 1e3, Vs = 1440 * 60 * 1e3, Ks = 15, qs = 40;
let Co = {}, ko = {}, Sa = Promise.resolve();
function er(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function tr(e) {
  var t, n;
  return (t = e == null ? void 0 : e.storage) != null && t.session && typeof e.storage.session.get == "function" ? e.storage.session : (n = e == null ? void 0 : e.storage) != null && n.local && typeof e.storage.local.get == "function" ? e.storage.local : null;
}
function Ar(e = {}, t = Date.now()) {
  const n = Object.entries(e || {}).filter(([, o]) => {
    if (!o || typeof o != "object") return !1;
    const i = Number(o.updatedAtMs || Date.parse(o.updatedAt || ""));
    return Number.isNaN(i) ? !1 : t - i <= Ys;
  });
  n.sort(
    (o, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(o[1].updatedAtMs || Date.parse(o[1].updatedAt || 0))
  );
  const r = {};
  for (const [o, i] of n.slice(0, Ks))
    r[o] = i;
  return r;
}
async function Lo(e = er()) {
  const t = tr(e);
  if (!t)
    return Ar(Co);
  try {
    const n = await t.get(Sr);
    return Ar((n == null ? void 0 : n[Sr]) || {});
  } catch {
    return {};
  }
}
async function Po(e, t = er()) {
  const n = Ar(e);
  Co = n;
  const r = tr(t);
  if (r)
    try {
      await r.set({ [Sr]: n });
    } catch {
    }
  return n;
}
async function Vn(e, t = {}, { chromeApi: n, nowMs: r = Date.now() } = {}) {
  if (!Number.isInteger(e) || e <= 0)
    return null;
  const o = await Lo(n), i = String(e), u = o[i] || {}, f = t.url !== void 0 ? t.url : u.url || "", s = t.origin !== void 0 ? t.origin : Zn(f) || u.origin || null, c = {
    ...!!(u.origin && s && u.origin !== s) ? {} : u,
    ...t,
    tabId: e,
    url: f,
    origin: s,
    updatedAtMs: r,
    updatedAt: new Date(r).toISOString()
  };
  return o[i] = c, await Po(o, n), c;
}
async function Ws(e, { chromeApi: t } = {}) {
  if (!Number.isInteger(e) || e <= 0)
    return;
  const n = await Lo(t);
  Object.prototype.hasOwnProperty.call(n, String(e)) && (delete n[String(e)], await Po(n, t)), await Xs(e, { chromeApi: t });
}
function wr(e = {}, t = Date.now()) {
  const n = Object.entries(e || {}).filter(([, o]) => {
    if (!o || typeof o != "object") return !1;
    const i = Number(o.updatedAtMs || Date.parse(o.updatedAt || ""));
    return Number.isNaN(i) ? !1 : t - i <= Vs;
  });
  n.sort(
    (o, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(o[1].updatedAtMs || Date.parse(o[1].updatedAt || 0))
  );
  const r = {};
  for (const [o, i] of n.slice(0, qs))
    r[o] = i;
  return r;
}
async function Hs(e = er()) {
  const t = tr(e);
  if (!t)
    return wr(ko);
  try {
    const n = await t.get(Tr);
    return wr((n == null ? void 0 : n[Tr]) || {});
  } catch {
    return {};
  }
}
async function zs(e, t = er()) {
  const n = wr(e);
  ko = n;
  const r = tr(t);
  if (r)
    try {
      await r.set({ [Tr]: n });
    } catch {
    }
  return n;
}
function Js(e) {
  const t = Sa.then(e, e);
  return Sa = t.catch(() => {
  }), t;
}
async function Xs(e, { chromeApi: t } = {}) {
  !Number.isInteger(e) || e <= 0 || await Js(async () => {
    const n = await Hs(t);
    Object.prototype.hasOwnProperty.call(n, String(e)) && (delete n[String(e)], await zs(n, t));
  });
}
const Er = "autofy_fill_job_contexts_v1", Ta = 1800 * 1e3, Qs = 90 * 1e3, Zs = 12;
let Ir = { byTab: {}, openerLinks: {} };
function Uo(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Ro(e) {
  var t, n;
  return (t = e == null ? void 0 : e.storage) != null && t.session && typeof e.storage.session.get == "function" ? e.storage.session : (n = e == null ? void 0 : e.storage) != null && n.local && typeof e.storage.local.get == "function" ? e.storage.local : null;
}
function ec(e) {
  if (!e || typeof e != "string") return "";
  try {
    const t = new URL(e);
    return t.protocol === "http:" || t.protocol === "https:" ? t.origin : "";
  } catch {
    return "";
  }
}
function tc(e = "") {
  try {
    const n = new URL(e).pathname.match(/(\d{5,15})/);
    if (n) return n[1];
  } catch {
  }
  return "";
}
function Mn(e, t = Date.now()) {
  const n = {}, r = Object.entries((e == null ? void 0 : e.byTab) || {}).filter(([, i]) => {
    if (!i || typeof i != "object") return !1;
    const u = Number(i.updatedAtMs || 0);
    return u > 0 && t - u <= Ta;
  });
  r.sort((i, u) => Number(u[1].updatedAtMs || 0) - Number(i[1].updatedAtMs || 0));
  for (const [i, u] of r.slice(0, Zs))
    n[i] = u;
  const o = {};
  for (const [i, u] of Object.entries((e == null ? void 0 : e.openerLinks) || {}))
    u && t - Number(u.createdAtMs || 0) <= Ta && (o[i] = u);
  return { byTab: n, openerLinks: o };
}
async function Vr(e = Uo(), t = Date.now()) {
  const n = Ro(e);
  if (!n) return Mn(Ir, t);
  try {
    const r = await n.get(Er);
    return Mn((r == null ? void 0 : r[Er]) || { byTab: {}, openerLinks: {} }, t);
  } catch {
    return Mn(Ir, t);
  }
}
async function Kr(e, t = Uo(), n = Date.now()) {
  const r = Mn(e, n);
  Ir = r;
  const o = Ro(t);
  if (o)
    try {
      await o.set({ [Er]: r });
    } catch {
    }
  return r;
}
function nc({ url: e = "", jobTitle: t = "", companyName: n = "", jobDescription: r = "" } = {}) {
  const o = String(e || "").split("#")[0].split("?")[0].trim().toLowerCase(), i = String(t || "").trim().toLowerCase(), u = String(n || "").trim().toLowerCase(), f = Math.floor(String(r || "").length / 100);
  return `${o}::${i}::${u}::${f}`;
}
async function rc(e, t, { chromeApi: n, nowMs: r = Date.now() } = {}) {
  if (!Number.isInteger(e) || e <= 0 || !t) return null;
  const o = await Vr(n, r), i = String(e), u = o.byTab[i] || {}, f = t.sourceUrl || t.url || u.sourceUrl || "", s = {
    ...u,
    ...t,
    tabId: e,
    sourceUrl: f,
    origin: ec(f) || u.origin || "",
    jobSlugId: tc(f) || u.jobSlugId || "",
    fingerprint: nc({
      url: f,
      jobTitle: t.jobTitle ?? u.jobTitle,
      companyName: t.companyName ?? u.companyName,
      jobDescription: t.jobDescription ?? u.jobDescription
    }),
    updatedAtMs: r,
    updatedAt: new Date(r).toISOString()
  };
  return o.byTab[i] = s, await Kr(o, n, r), s;
}
async function ac(e, t, { chromeApi: n, nowMs: r = Date.now() } = {}) {
  if (!Number.isInteger(e) || !Number.isInteger(t) || e <= 0 || t <= 0)
    return null;
  const o = await Vr(n, r), i = o.byTab[String(t)] || null;
  o.openerLinks[String(e)] = { openerTabId: t, createdAtMs: r };
  const f = i && r - Number(i.updatedAtMs || 0) <= Qs && (!!i.waitingForForm || i.pageKind === "job_detail");
  return f && (o.byTab[String(e)] = {
    ...i,
    tabId: e,
    inheritedFromTabId: t,
    inheritedAtMs: r,
    updatedAtMs: r
  }), await Kr(o, n, r), f ? i : null;
}
async function oc(e, { chromeApi: t } = {}) {
  if (!Number.isInteger(e) || e <= 0) return;
  const n = await Vr(t);
  delete n.byTab[String(e)], delete n.openerLinks[String(e)], await Kr(n, t);
}
const ic = [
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
], sc = [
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
], cc = /* @__PURE__ */ new Set([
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
]), lc = [
  {
    topic: "visa_sponsorship",
    category: be.SPONSORSHIP,
    meaning: "visa_sponsorship_required",
    test: (e) => /\bsponsorship\b|\bvisa\s+sponsor|\brequire\s+(?:a\s+)?visa\b|\bneed\s+(?:a\s+)?visa\b/.test(e)
  },
  {
    topic: "work_authorization",
    category: be.WORK_AUTHORIZATION,
    meaning: "work_authorization_status",
    test: (e) => /\bwork\s*authori[sz]ation\b|\bauthori[sz]ed\s*to\s*work\b|\bright\s*to\s*work\b|\beligible\s*to\s*work\b|\bpermitted\s*to\s*work\b/.test(e)
  },
  {
    topic: "expected_salary",
    category: be.SALARY,
    meaning: "expected_compensation",
    test: (e) => /\bexpected\s*(?:salary|ctc|compensation|pay|package|stipend)\b|\bdesired\s*(?:salary|ctc|compensation|pay|package)\b|\bsalary\s*expectation/.test(e)
  },
  {
    topic: "current_salary",
    category: be.SALARY,
    meaning: "current_compensation",
    test: (e) => /\bcurrent\s*(?:salary|ctc|compensation|pay|package|stipend)\b|\bpresent\s*(?:salary|ctc|compensation)\b/.test(e)
  },
  {
    topic: "notice_period",
    category: be.AVAILABILITY,
    meaning: "notice_period_duration",
    test: (e) => /\bnotice\s*period\b|\bhow\s+soon\s+can\s+you\s+(?:join|start)\b|\bjoining\s+(?:time|timeline|date)\b/.test(e)
  },
  {
    topic: "availability",
    category: be.AVAILABILITY,
    meaning: "start_date_availability",
    test: (e) => /\bavailable\s*to\s*start\b|\bavailability\b|\bearliest\s+start\s+date\b|\bpreferred\s+start\s+date\b/.test(e)
  },
  {
    topic: "relocation",
    category: be.RELOCATION,
    meaning: "willingness_to_relocate",
    test: (e) => /\brelocat/.test(e)
  },
  {
    topic: "current_company",
    category: be.EXPERIENCE,
    meaning: "current_employer_name",
    test: (e) => /\bcurrent\s*(?:company|employer|organi[sz]ation)\b|\bpresent\s*(?:company|employer)\b/.test(e)
  },
  {
    topic: "previous_company",
    category: be.EXPERIENCE,
    meaning: "previous_employer_name",
    test: (e) => /\b(?:previous|prior|last|former)\s*(?:company|employer|organi[sz]ation)\b/.test(e)
  },
  {
    topic: "years_experience",
    category: be.EXPERIENCE,
    meaning: "years_of_experience",
    test: (e) => /\byears?\s*(?:of\s*)?(?:relevant\s*|total\s*|professional\s*|work\s*)?experience\b|\btotal\s*experience\b|\bexperience\s+in\s+years\b/.test(e)
  },
  {
    topic: "why_hire_me",
    category: be.COMMON,
    meaning: "why_should_we_hire_you",
    test: (e) => /\bwhy\s+should\s+we\s+hire\b|\bwhy\s+hire\s+you\b/.test(e)
  },
  {
    topic: "tell_me_about_yourself",
    category: be.COMMON,
    meaning: "candidate_introduction",
    test: (e) => /\btell\s+(?:me|us)\s+about\s+yourself\b|\babout\s+yourself\b/.test(e)
  },
  {
    topic: "why_company",
    category: be.EMPLOYER_SPECIFIC,
    meaning: "motivation_for_company",
    test: (e) => /\bwhy\s+(?:do\s+you\s+want\s+to\s+(?:join|work)|this\s+company|interested\s+in\s+(?:our|this)\s+company)\b|\bwhat\s+excites\s+you\s+about\b/.test(e)
  },
  {
    topic: "role_suitability",
    category: be.EMPLOYER_SPECIFIC,
    meaning: "suitability_for_role",
    test: (e) => /\bwhat\s+makes\s+you\s+(?:suitable|unique|stand\s+out|a\s+good\s+fit|a\s+great\s+candidate|the\s+best)\b|\bgood\s+fit\b|\bwhy\s+this\s+role\b/.test(e)
  },
  {
    topic: "relevant_experience",
    category: be.EXPERIENCE,
    meaning: "relevant_experience_summary",
    test: (e) => /\brelevant\s+experience\b|\bwalk\s+(?:me|us)\s+through\s+(?:your|a)\b|\bdescribe\s+(?:your\s+)?experience\b/.test(e)
  },
  {
    topic: "projects_contributions",
    category: be.EXPERIENCE,
    meaning: "projects_and_contributions",
    test: (e) => /\bprojects?\b|\bcontributions?\b|\bdescribe\s+a\s+challenge\b/.test(e)
  },
  {
    topic: "strengths",
    category: be.COMMON,
    meaning: "key_strengths",
    test: (e) => /\bstrengths?\b|\bgreatest\s+strength\b/.test(e)
  },
  {
    topic: "weaknesses",
    category: be.COMMON,
    meaning: "areas_for_improvement",
    test: (e) => /\bweaknesses?\b|\barea\s+for\s+improvement\b/.test(e)
  },
  {
    topic: "technical_skills",
    category: be.SKILLS,
    meaning: "technical_skills_summary",
    test: (e) => /\bskills?\b|\btech\s*stack\b|\btechnologies\b|\bproficienc/.test(e)
  },
  {
    topic: "education",
    category: be.EDUCATION,
    meaning: "education_details",
    test: (e) => /\buniversity\b|\bcollege\b|\bdegree\b|\beducation\b|\bgpa\b|\bcgpa\b|\bgraduation\b/.test(e)
  },
  {
    topic: "links",
    category: be.LINKS,
    meaning: "professional_links",
    test: (e) => /\blinkedin\b|\bgithub\b|\bportfolio\b|\bwebsite\b/.test(e)
  }
];
function Nr(e = "") {
  return String(e || "").toLowerCase().replace(/\s*\*+\s*$/g, "").replace(/[^a-z0-9+#.\s]/g, " ").replace(/\s+/g, " ").trim();
}
function uc(e = "") {
  const t = String(e || "").replace(/[_-]+/g, " ");
  for (const n of ic) {
    if (n.key === "india") {
      if (/\bindia\b|\bindian\b/i.test(t) || /\bIN\b/.test(t))
        return "india";
      continue;
    }
    if (n.regex.test(t))
      return n.key;
  }
  return "";
}
function dc(e = "") {
  const t = String(e || "").replace(/[_]+/g, " ");
  for (const n of sc)
    if (n.regex.test(t))
      return n.key;
  return "";
}
function Aa(e = "", t = "") {
  const n = Nr(e).replace(/[_-]+/g, " "), r = String(t || "").trim();
  let o = null;
  for (const c of lc)
    if (c.test(n)) {
      o = c;
      break;
    }
  const i = (o == null ? void 0 : o.topic) || "general_question", u = (o == null ? void 0 : o.category) || be.COMMON;
  let f = (o == null ? void 0 : o.meaning) || "general_application_question";
  const s = uc(n), p = dc(n);
  let a = "";
  if (i === "work_authorization" || i === "visa_sponsorship")
    a = s ? `country:${s}` : "country:unspecified", f = `${i}:${a}`;
  else if (i === "expected_salary")
    a = "salary:expected";
  else if (i === "current_salary")
    a = "salary:current";
  else if (i === "current_company")
    a = "employer:current";
  else if (i === "previous_company")
    a = "employer:previous";
  else if (i === "years_experience")
    a = p ? `tech:${p}` : "exp:total", f = p ? `years_experience:${p}` : "years_experience:total";
  else if (p)
    a = `tech:${p}`;
  else if (s)
    a = `country:${s}`;
  else if (r) {
    const c = /@\s*([^,\-|]+)$/i.exec(r);
    c != null && c[1] && (a = `company:${c[1].trim().toLowerCase().slice(0, 40)}`);
  }
  return {
    normalizedTopic: i,
    category: u,
    normalizedMeaning: f,
    contextKey: a,
    country: s,
    tech: p
  };
}
function wa(e = "") {
  const t = String(e || "").toLowerCase().replace(/\bc\+\+/g, "cpp").replace(/\bc#/g, "csharp").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  return new Set(
    t.split(" ").filter((n) => n.length >= 2 && !cc.has(n))
  );
}
function fc(e, t) {
  var o, i, u, f;
  if (!e || !t || e.normalizedTopic === "work_authorization" && t.normalizedTopic === "visa_sponsorship" || e.normalizedTopic === "visa_sponsorship" && t.normalizedTopic === "work_authorization" || e.normalizedTopic === "expected_salary" && t.normalizedTopic === "current_salary" || e.normalizedTopic === "current_salary" && t.normalizedTopic === "expected_salary" || e.normalizedTopic === "current_company" && t.normalizedTopic === "previous_company" || e.normalizedTopic === "previous_company" && t.normalizedTopic === "current_company")
    return !1;
  if (e.normalizedTopic === "work_authorization" || e.normalizedTopic === "visa_sponsorship" || t.normalizedTopic === "work_authorization" || t.normalizedTopic === "visa_sponsorship") {
    const s = e.country || ((o = e.contextKey) != null && o.startsWith("country:") && e.contextKey !== "country:unspecified" ? e.contextKey.slice(8) : ""), p = t.country || ((i = t.contextKey) != null && i.startsWith("country:") && t.contextKey !== "country:unspecified" ? t.contextKey.slice(8) : "");
    if (s !== p)
      return !1;
  } else if (e.country && t.country && e.country !== t.country)
    return !1;
  const n = e.tech || ((u = e.contextKey) != null && u.startsWith("tech:") ? e.contextKey.slice(5) : ""), r = t.tech || ((f = t.contextKey) != null && f.startsWith("tech:") ? t.contextKey.slice(5) : "");
  return !(n !== r && (e.normalizedTopic === "years_experience" || t.normalizedTopic === "years_experience" || n && r));
}
function pc(e = "", t = [], { minScore: n = 0.72, allowTopicMatch: r = !1, limit: o = 5, isBlockedFn: i = null } = {}) {
  const u = Nr(e);
  if (!u || u.length < 3) return [];
  if (typeof i == "function" && i(e)) return [];
  const f = Aa(e), s = wa(e), p = [];
  for (const a of Array.isArray(t) ? t : []) {
    const c = (a == null ? void 0 : a.questionText) || "", l = String((a == null ? void 0 : a.answerText) || "").trim();
    if (!c || !l || typeof i == "function" && i(c)) continue;
    const d = Nr(c);
    if (!d) continue;
    const b = Aa(c, a.jobContextHint || "");
    if (a.normalizedTopic && a.normalizedTopic !== "general_question" && b.normalizedTopic === "general_question" && (b.normalizedTopic = a.normalizedTopic), a.contextKey && !b.contextKey && (b.contextKey = a.contextKey), !fc(f, b))
      continue;
    if (d === u) {
      p.push({ entry: a, score: 1, exact: !0, semantics: b });
      continue;
    }
    if (f.normalizedTopic !== "general_question" && f.normalizedTopic === b.normalizedTopic && f.normalizedMeaning === b.normalizedMeaning && (f.contextKey || "") === (b.contextKey || "") && !(f.normalizedTopic === "projects_contributions" || f.normalizedTopic === "technical_skills" || f.normalizedTopic === "education" || f.normalizedTopic === "links")) {
      p.push({
        entry: a,
        score: r ? 0.94 : 0.92,
        exact: !1,
        semantics: b
      });
      continue;
    }
    const m = wa(c);
    if (s.size === 0 || m.size === 0) continue;
    let h = 0;
    for (const C of s)
      m.has(C) && (h += 1);
    if (h === 0) {
      r && f.normalizedTopic !== "general_question" && f.normalizedTopic === b.normalizedTopic && p.push({ entry: a, score: 0.76, exact: !1, semantics: b });
      continue;
    }
    const A = s.size + m.size - h, k = A > 0 ? h / A : 0, N = h / Math.min(s.size, m.size), _ = f.normalizedTopic !== "general_question" && f.normalizedTopic === b.normalizedTopic ? 0.12 : 0, S = Math.max(
      k + _,
      h >= 2 && N >= 0.8 ? 0.88 : 0
    ), I = Math.min(0.97, Number(S.toFixed(3)));
    I >= n && p.push({ entry: a, score: I, exact: !1, semantics: b });
  }
  return p.sort((a, c) => c.score - a.score), p.slice(0, o);
}
const bc = "autofy_local_saved_answers_v1:", yc = new RegExp(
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
function mc(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function gc(e) {
  return `${bc}${String(e || "anon").trim()}`;
}
function Kn(e = "") {
  return yc.test(String(e || ""));
}
async function Do(e, { chromeApi: t = mc() } = {}) {
  var n;
  if (!e || !((n = t == null ? void 0 : t.storage) != null && n.local)) return [];
  try {
    const r = gc(e), o = await t.storage.local.get(r);
    return (Array.isArray(o == null ? void 0 : o[r]) ? o[r] : []).filter((u) => (u == null ? void 0 : u.questionText) && (u == null ? void 0 : u.answerText) && !Kn(u.questionText));
  } catch {
    return [];
  }
}
function _c(e = "", t = []) {
  return pc(e, t, {
    minScore: 0.72,
    allowTopicMatch: !1,
    limit: 1,
    isBlockedFn: Kn
  })[0] || null;
}
const hc = [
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
function ct(e = "") {
  const t = String(e || "").trim(), n = t.replace(/\D/g, ""), r = /^\s*\+/.test(t);
  if (!n)
    return { raw: t, digits: "", dialCode: "", nationalDigits: "", hasPlus: !1 };
  for (const o of hc) {
    if (r && n.startsWith(o) && n.length >= o.length + 7)
      return {
        raw: t,
        digits: n,
        dialCode: o,
        nationalDigits: n.slice(o.length),
        hasPlus: !0
      };
    if (!r && o.length >= 2 && n.startsWith(o) && n.length === o.length + 10)
      return {
        raw: t,
        digits: n,
        dialCode: o,
        nationalDigits: n.slice(o.length),
        hasPlus: !1
      };
    if (!r && o === "1" && n.startsWith("1") && n.length === 11)
      return {
        raw: t,
        digits: n,
        dialCode: "1",
        nationalDigits: n.slice(1),
        hasPlus: !1
      };
  }
  return {
    raw: t,
    digits: n,
    dialCode: "",
    nationalDigits: n,
    hasPlus: r
  };
}
function Sc(e) {
  var r;
  const t = (r = e == null ? void 0 : e.getAttribute) == null ? void 0 : r.call(e, "maxlength"), n = t != null ? Number(t) : Number(e == null ? void 0 : e.maxLength);
  return Number.isInteger(n) && n > 0 ? n : null;
}
function Tc(e) {
  var n;
  const t = String(((n = e == null ? void 0 : e.getAttribute) == null ? void 0 : n.call(e, "pattern")) || (e == null ? void 0 : e.pattern) || "");
  return t ? /^(?:\^)?(?:\[0-9\]|\\d)(?:\{\d+(?:,\d*)?\}|\+)(?:\$)?$/.test(t.trim()) : !1;
}
function vo(e, t, { hasCountryCodeSibling: n = !1 } = {}) {
  var f;
  const r = ct(e);
  if (!r.raw) return "";
  const o = Sc(t), i = String(((f = t == null ? void 0 : t.getAttribute) == null ? void 0 : f.call(t, "inputmode")) || "").toLowerCase(), u = Tc(t) || i === "numeric";
  if (n && r.nationalDigits)
    return r.nationalDigits;
  if (o !== null && r.raw.length > o) {
    if (r.nationalDigits && r.nationalDigits.length <= o)
      return r.nationalDigits;
    if (r.digits && r.digits.length <= o)
      return r.digits;
  }
  return o === 10 && r.nationalDigits.length === 10 ? r.nationalDigits : u ? r.nationalDigits.length === 10 ? r.nationalDigits : r.digits : r.raw;
}
function Ac(e, t = null) {
  if (!(t != null && t.hasSibling))
    return { ok: !0, verifiable: !0, matchedDialCode: "" };
  const n = String(t.dialCode || "").replace(/\D/g, ""), r = ct(e).dialCode;
  return n ? r ? n !== r ? {
    ok: !1,
    verifiable: !1,
    reason: `Country-code selector is set to +${n}, which does not match your saved phone number (+${r}). Select the matching country code manually.`
  } : { ok: !0, verifiable: !0, matchedDialCode: n } : {
    ok: !1,
    verifiable: !1,
    reason: `Separate country-code selector (+${n}) is present, but your saved phone number has no country code to verify against it. Fill manually.`
  } : {
    ok: !1,
    verifiable: !1,
    reason: "Separate country-code selector is present and its selected value could not be verified. Confirm the country code and phone number manually."
  };
}
function Ea(e, t, n = null) {
  const r = String(e ?? "").trim(), o = String(t ?? "").trim();
  if (!r || !o)
    return { match: !1, normalizedMatch: !1, countryMismatch: !1 };
  if (n != null && n.hasSibling) {
    const f = Ac(o, n);
    if (!f.ok)
      return {
        match: !1,
        normalizedMatch: !1,
        countryMismatch: !0,
        reason: f.reason
      };
  }
  if (r.toLowerCase() === o.toLowerCase())
    return { match: !0, normalizedMatch: !1, countryMismatch: !1 };
  const i = ct(r), u = ct(o);
  return !i.digits || !u.digits ? { match: !1, normalizedMatch: !1, countryMismatch: !1 } : i.digits === u.digits ? { match: !0, normalizedMatch: !0, countryMismatch: !1 } : u.nationalDigits.length >= 7 && i.nationalDigits === u.nationalDigits && (!i.dialCode || !u.dialCode || i.dialCode === u.dialCode) ? { match: !0, normalizedMatch: !0, countryMismatch: !1 } : { match: !1, normalizedMatch: !1, countryMismatch: !1 };
}
const wc = /* @__PURE__ */ new Set([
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
  "an"
]), Ec = /\b(?:full\s+address|street\s+address|street|complete\s+address|permanent\s+address|current\s+address|mailing\s+address|residential\s+address|postal\s+address|home\s+address|address\s+line)\b/i, Ic = /\b(?:city|state|based|located|location|hometown|reside|live|region)\b/i, Nc = /\[(?:JOB_TITLE|COMPANY|COMPANY_NAME|RELEVANT_SKILLS|SKILLS|PROJECT|NAME|ROLE|DATE|URL)\]/i, it = [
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
], Ia = [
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
function Or(e = "") {
  return String(e || "").toLowerCase().replace(/[_/\\]+/g, " ").replace(/[^a-z0-9.+#\s-]/g, " ").replace(/\s+/g, " ").trim();
}
function Na(e = "") {
  return new Set(
    Or(e).split(" ").filter((t) => t.length >= 2 && !wc.has(t))
  );
}
function Oc(e = "", t = "") {
  const n = Or(e), r = Or(t);
  if (!n || !r) return 0;
  if (n === r) return 1;
  const o = Na(n), i = Na(r);
  if (o.size === 0 || i.size === 0) return 0;
  let u = 0;
  for (const s of o)
    i.has(s) && (u += 1);
  if (u === 0) return 0;
  const f = u / (o.size + i.size - u);
  if (f === 1) return 0.96;
  if ((n.includes(r) || r.includes(n)) && f >= 0.72) {
    const s = Math.min(n.length, r.length) / Math.max(n.length, r.length);
    if (s >= 0.55) return Math.max(0.82, s);
  }
  return f;
}
function rn(e = "") {
  return Nc.test(String(e || ""));
}
function Cc(e = "", t = 0) {
  const n = String(e || "").trim();
  if (!t || t <= 0 || n.length <= t) return n;
  const r = n.slice(0, t), o = Math.max(r.lastIndexOf(". "), r.lastIndexOf("! "), r.lastIndexOf("? "));
  if (o >= Math.floor(t * 0.55))
    return r.slice(0, o + 1).trim();
  const i = r.lastIndexOf(" ");
  return i >= Math.floor(t * 0.6) ? r.slice(0, i).trim() : r.trim();
}
function Mo(e = "") {
  const t = String(e || "").trim();
  if (!t) return null;
  const n = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (n) {
    const f = Number(n[2]) - 1;
    return {
      year: n[1],
      month: n[2],
      day: n[3],
      monthName: it[f] || ""
    };
  }
  const r = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(t);
  if (r) {
    const f = it.findIndex((s) => s.toLowerCase().startsWith(r[2].toLowerCase().slice(0, 3)));
    if (f >= 0)
      return {
        year: r[3],
        month: String(f + 1).padStart(2, "0"),
        day: String(r[1]).padStart(2, "0"),
        monthName: it[f]
      };
  }
  const o = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(t);
  if (o) {
    const f = Number(o[1]), s = Number(o[2]), p = f > 12 ? o[1] : s > 12 ? o[2] : o[1], a = f > 12 ? o[2] : s > 12 ? o[1] : o[2], c = Number(a) - 1;
    return {
      year: o[3],
      month: a,
      day: p,
      monthName: it[c] || ""
    };
  }
  const i = /^(19|20)\d{2}$/.exec(t);
  if (i)
    return { year: i[0], month: "", day: "", monthName: "" };
  const u = it.findIndex((f) => {
    const s = f.toLowerCase(), p = t.toLowerCase().replace(/\.$/, "");
    return p === s || p === s.slice(0, 3) || f === "September" && p === "sept";
  });
  return u >= 0 ? {
    year: "",
    month: String(u + 1).padStart(2, "0"),
    day: "",
    monthName: it[u]
  } : null;
}
function Fo(e = "", t = {}) {
  const n = Mo(e);
  if (!n) return String(e || "").trim();
  const r = `${t.label || ""} ${t.name || ""} ${t.placeholder || ""}`.toLowerCase();
  return t.type === "date" && n.year && n.month && n.day ? `${n.year}-${n.month}-${n.day}` : /\b(?:year|passing\s*year|grad\s*year)\b/.test(r) && !/\bdate\b/.test(r) ? n.year : /\bmonth\b/.test(r) && !/\b(?:year|date|day)\b/.test(r) ? n.monthName || n.month : /\bmm\s*\/\s*dd\s*\/\s*yyyy\b/.test(r) && n.month && n.day ? `${n.month}/${n.day}/${n.year}` : /\byyyy\s*-\s*mm\s*-\s*dd\b/.test(r) && n.month && n.day ? `${n.year}-${n.month}-${n.day}` : /\bdd\s*-\s*mm\s*-\s*yyyy\b/.test(r) && n.month && n.day ? `${n.day}-${n.month}-${n.year}` : /\bdd\s*\/\s*mm\s*\/\s*yyyy\b/.test(r) && n.month && n.day ? `${n.day}/${n.month}/${n.year}` : n.day && n.month && n.year ? `${n.day}/${n.month}/${n.year}` : n.year || String(e || "").trim();
}
function kc(e = [], t = {}) {
  const n = e.map((l) => String((l == null ? void 0 : l.answerText) || l || "").trim()).filter(Boolean);
  if (n.length === 0) return "";
  const r = Number(t.maxLength || t.maxlength || 0), o = n.map((l) => ({ raw: l, digits: l.replace(/\D/g, "") })), i = o.find((l) => l.digits.length === 10), u = n.find((l) => /^\+\d+$/.test(l)), f = n.find((l) => /^\+\d+\s+\d+$/.test(l)), s = o.find((l) => /^\d{11,15}$/.test(l.raw)), p = {
    maxLength: r > 0 ? r : -1,
    pattern: t.pattern || "",
    getAttribute(l) {
      return l === "maxlength" ? r > 0 ? String(r) : null : l === "inputmode" ? t.inputMode || "" : l === "pattern" ? t.pattern || "" : null;
    }
  };
  let a = "";
  t.hasCountryCodeSibling || r === 10 || r > 0 && r < 14 || t.inputMode === "numeric" ? a = (i == null ? void 0 : i.raw) || ct(f || n[0]).nationalDigits || "" : t.type === "tel" && f && (!r || f.length <= r) ? a = f : a = f || u || (i == null ? void 0 : i.raw) || (s == null ? void 0 : s.raw) || n[0];
  const c = vo(a, p, {
    hasCountryCodeSibling: !!t.hasCountryCodeSibling
  });
  return r > 0 && c.length > r ? "" : c;
}
const Lc = [
  ["male", "man"],
  ["female", "woman"],
  ["non-binary", "nonbinary", "non binary"],
  ["prefer not to say", "decline to answer", "decline to self-identify"]
];
function qr(e = {}) {
  return (Array.isArray(e.options) ? e.options : []).filter((n) => !(n && typeof n == "object" && n.disabled === !0)).map((n) => typeof n == "string" ? n : (n == null ? void 0 : n.label) || (n == null ? void 0 : n.text) || (n == null ? void 0 : n.value) || "").map((n) => String(n || "").trim()).filter(Boolean);
}
function Oa(e = "") {
  return String(e || "").trim().toLowerCase().replace(/[.,()]+/g, "").replace(/\s+/g, " ");
}
function Pc(e = "", t = "") {
  return e === "yes" ? /^yes(?:[,:;\s-]|$)/i.test(t) : e === "no" ? /^no(?:[,:;\s-]|$)/i.test(t) : !1;
}
function dn(e = "", t = {}) {
  const n = qr(t);
  if (n.length === 0) return e;
  const r = String(e || "").trim().toLowerCase();
  if (!r) return "";
  const o = n.find((s) => s.toLowerCase() === r);
  if (o) return o;
  const i = Oa(r);
  for (const s of Lc)
    if (s.includes(i)) {
      const p = n.filter((a) => s.includes(Oa(a)));
      if (p.length === 1) return p[0];
    }
  if (r === "yes" || r === "no") {
    const s = n.filter((p) => Pc(r, p.toLowerCase()));
    if (s.length === 1) return s[0];
  }
  const u = it.findIndex((s) => {
    const p = s.toLowerCase(), a = r.replace(/\.$/, "");
    return a === p || a === p.slice(0, 3) || s === "September" && a === "sept";
  });
  if (u >= 0) {
    const s = it[u].toLowerCase(), p = s.slice(0, 3), a = n.find((c) => {
      const l = c.toLowerCase().replace(/\.$/, "").trim();
      return l === s || l === p || s === "september" && l === "sept";
    });
    if (a) return a;
  }
  if (Ia.some((s) => r.includes(s)))
    for (const s of Ia) {
      const p = n.find((a) => a.toLowerCase() === s || a.toLowerCase().includes(s));
      if (p) return p;
    }
  const f = n.filter((s) => {
    const p = s.toLowerCase();
    return p.startsWith(`${r} `) || p.includes(`(${r})`);
  });
  return f.length === 1 ? f[0] : "";
}
function Uc(e = "", t = {}) {
  const n = qr(t);
  if (n.length === 0) return "";
  const r = String(e || "").split(/[,;\n|•]+/).map((u) => u.trim()).filter(Boolean);
  if (r.length === 0) return "";
  const o = [], i = /* @__PURE__ */ new Set();
  for (const u of r) {
    const f = dn(u, { ...t, options: n });
    f && !i.has(f.toLowerCase()) && (i.add(f.toLowerCase()), o.push(f));
  }
  return o.join(", ");
}
function Rc(e = "", t = {}) {
  const n = [], r = (i) => {
    const u = String(i || "").trim();
    u && !n.includes(u) && n.push(u);
  };
  r(Fo(e, t));
  const o = Mo(e);
  if (o) {
    const i = `${t.label || ""} ${t.name || ""} ${t.placeholder || ""}`.toLowerCase(), u = /\bmonth\b/.test(i) && !/\b(?:year|date|day)\b/.test(i);
    if (/\b(?:year|passing\s*year|grad\s*year)\b/.test(i) && !/\bdate\b/.test(i) && o.year)
      return r(o.year), n;
    if (u && o.monthName || o.monthName && !o.day && !o.year)
      return r(o.monthName), r(o.monthName.slice(0, 3)), o.month && (r(o.month), r(String(Number(o.month)))), n;
    o.day && o.month && o.year ? (r(`${o.year}-${o.month}-${o.day}`), r(`${o.day}/${o.month}/${o.year}`), r(`${o.day}-${o.month}-${o.year}`), r(`${o.month}/${o.day}/${o.year}`), r(`${Number(o.day)} ${o.monthName} ${o.year}`), r(`${Number(o.day)} ${o.monthName.slice(0, 3)} ${o.year}`)) : o.year && r(o.year);
  }
  return r(e), n;
}
function Dc(e = [], t = {}) {
  const n = qr(t);
  if (n.length === 0) return "";
  const r = /* @__PURE__ */ new Set();
  for (const i of e) {
    const u = String((i == null ? void 0 : i.answerText) || i || "").split(/[,;|•]+/);
    for (const f of u) {
      const s = f.trim().toLowerCase();
      s && s.length >= 2 && (r.add(s), s.endsWith(".js") && r.add(s.slice(0, -3)));
    }
  }
  const o = [];
  for (const i of n) {
    const u = i.trim().toLowerCase(), f = u.endsWith(".js") ? u.slice(0, -3) : u;
    (r.has(u) || r.has(f)) && o.push(i);
  }
  return o.join(", ");
}
function Ln({
  field: e,
  librarySnapshot: t = null,
  jobContext: n = {}
} = {}) {
  if (!e || !t) return null;
  const { questions: r = [], answers: o = [], links: i = [] } = t;
  if (!Array.isArray(r) || !Array.isArray(o) || !Array.isArray(i) || r.length === 0 || o.length === 0 || i.length === 0) return null;
  const u = String(e.label || "").trim();
  if (!u) return null;
  const f = `${u} ${e.name || ""}`.toLowerCase(), s = /\b(?:specialization|specialisation|major|branch|field\s+of\s+study|stream)\b/.test(f) && !/\bdegree\b/.test(f), p = /\b(?:degree|qualification|education\s+level)\b/.test(f) && !/\b(?:specialization|major|branch|field\s+of\s+study)\b/.test(f), a = /* @__PURE__ */ new Map();
  for (const g of o)
    g != null && g.id && g.active !== !1 && g.approved !== !1 && g.answerText && a.set(String(g.id), g);
  const c = /* @__PURE__ */ new Map();
  for (const g of i) {
    if (!(g != null && g.questionId) || !(g != null && g.answerId) || !a.has(String(g.answerId))) continue;
    const E = String(g.questionId);
    c.has(E) || c.set(E, []), c.get(E).push(g);
  }
  const l = e.type === "select" || e.type === "custom-select" || e.type === "radio-group" || e.type === "checkbox-group";
  if (e.type === "checkbox-group" && /\bskill|technolog|tool|language|framework|stack\b/.test(f)) {
    const g = Array.from(a.values()).filter((M) => M.category === "skills" || M.answerType === "skills"), E = Dc(g, e);
    if (E)
      return {
        value: E,
        confidence: 0.9,
        source: "personal_library",
        matchType: "verified_skills",
        reason: "Selected verified skills from your Personal Answer Library."
      };
  }
  if (/\b(?:portfolio|personal\s+website)\b/.test(f)) {
    const g = Array.from(a.values()).find(
      (E) => E.key === "portfolio_url" || E.context === "personal_portfolio"
    );
    if (g && !rn(g.answerText))
      return {
        value: g.answerText,
        confidence: 0.97,
        source: "personal_library",
        answerId: g.id,
        matchType: "exact_key",
        reason: "Matched your confirmed Personal Portfolio URL."
      };
  }
  if (/\b(?:project\s+(?:url|link)|demo\s+(?:url|link)|live\s+(?:url|link))\b/.test(f)) {
    const g = `${f} ${n.jobTitle || ""} ${n.jobDescription || ""}`.toLowerCase(), E = [
      { test: /\bsettle\s*up\b|expense|settlement/, key: "project_settleup_url", label: "SettleUp" },
      { test: /\biraya\b|e-?commerce|shopping|fashion/, key: "project_iraya_url", label: "IRAYA" },
      { test: /\breffto\b|robotics|education/, key: "project_reffto_url", label: "Reffto" }
    ];
    for (const M of E)
      if (M.test.test(f)) {
        const x = Array.from(a.values()).find((F) => F.key === M.key);
        if (x && !rn(x.answerText))
          return {
            value: x.answerText,
            confidence: 0.96,
            source: "personal_library",
            answerId: x.id,
            matchType: "project_url",
            reason: `Matched confirmed ${M.label} project URL.`
          };
      }
    for (const M of E)
      if (M.test.test(g)) {
        const x = Array.from(a.values()).find((F) => F.key === M.key);
        if (x && !rn(x.answerText))
          return {
            value: x.answerText,
            confidence: 0.88,
            source: "personal_library",
            answerId: x.id,
            matchType: "contextual_project_url",
            reason: `Selected ${M.label} project URL matching this role.`
          };
      }
  }
  const d = [];
  for (const g of r) {
    if (g.active === !1) continue;
    const E = c.get(String(g.id));
    if (!E || E.length === 0) continue;
    const M = Oc(u, g.questionText);
    M >= 0.72 && d.push({ question: g, similarity: M, links: E });
  }
  if (d.length === 0) return null;
  d.sort((g, E) => E.similarity - g.similarity);
  const b = d[0], m = b.links.map((g) => ({
    answer: a.get(String(g.answerId)),
    linkPriority: Number(g.priority || 5),
    contextOverride: g.contextOverride || ""
  })).filter((g) => g.answer && !rn(g.answer.answerText));
  if (m.length === 0) return null;
  const h = m.filter(({ answer: g }) => {
    var E;
    return !(s && ((E = g.context) != null && E.startsWith("degree")) || p && g.context === "specialization_only");
  });
  if (h.length === 0) return null;
  const A = String(n.jobTitle || "").toLowerCase(), k = Number(e.maxLength || e.maxlength || 0), N = Ec.test(f), _ = !N && Ic.test(f), S = h.some(
    ({ answer: g }) => g.key === "location_city_state" || g.context === "city_state"
  ), I = h.some(
    ({ answer: g }) => g.key === "location_full" || g.context === "full_address"
  );
  h.sort((g, E) => {
    const M = A && (g.answer.applicableRoles || []).some((G) => A.includes(String(G).toLowerCase())) ? 1 : 0, x = A && (E.answer.applicableRoles || []).some((G) => A.includes(String(G).toLowerCase())) ? 1 : 0;
    if (x !== M) return x - M;
    if (S && I) {
      if (N) {
        const G = g.answer.key === "location_full" || g.answer.context === "full_address" ? 1 : 0, P = E.answer.key === "location_full" || E.answer.context === "full_address" ? 1 : 0;
        if (P !== G) return P - G;
      } else if (_) {
        const G = g.answer.key === "location_city_state" || g.answer.context === "city_state" ? 1 : 0, P = E.answer.key === "location_city_state" || E.answer.context === "city_state" ? 1 : 0;
        if (P !== G) return P - G;
      }
    }
    if (e.type === "tel") {
      const G = g.answer.answerType === "phone" ? 1 : 0, P = E.answer.answerType === "phone" ? 1 : 0;
      if (P !== G) return P - G;
    } else if (e.type === "date") {
      const G = g.answer.answerType === "date" ? 1 : 0, P = E.answer.answerType === "date" ? 1 : 0;
      if (P !== G) return P - G;
    } else if (l) {
      const G = g.answer.answerType === "select" ? 1 : 0, P = E.answer.answerType === "select" ? 1 : 0;
      if (P !== G) return P - G;
    }
    if (e.type === "text" || k > 0 && k <= 220) {
      const G = g.answer.answerType === "short" ? 1 : 0, P = E.answer.answerType === "short" ? 1 : 0;
      if (P !== G) return P - G;
    } else if (e.type === "textarea") {
      const G = g.answer.answerType === "detailed" ? 2 : g.answer.answerType === "medium" ? 1 : 0, P = E.answer.answerType === "detailed" ? 2 : E.answer.answerType === "medium" ? 1 : 0;
      if (P !== G) return P - G;
    }
    return E.linkPriority !== g.linkPriority ? E.linkPriority - g.linkPriority : Number(E.answer.priority || 5) - Number(g.answer.priority || 5);
  });
  const C = h[0].answer;
  if (C.answerType === "phone" || e.type === "tel") {
    const g = h.filter((x) => x.answer.answerType === "phone"), E = g.length > 0 ? g : h, M = kc(E.map((x) => x.answer), e);
    if (M)
      return {
        value: M,
        confidence: Number(Math.min(0.96, b.similarity).toFixed(2)),
        source: "personal_library",
        answerId: E[0].answer.id,
        matchedQuestion: b.question.questionText,
        matchType: b.similarity === 1 ? "exact" : "semantic",
        reason: "Formatted phone number from your Personal Answer Library."
      };
    if (k > 0) return null;
  }
  if (C.answerType === "date" || e.type === "date") {
    if (l) {
      for (const E of h) {
        const M = Rc(E.answer.answerText, e);
        for (const x of M) {
          const F = dn(x, e);
          if (F)
            return {
              value: F,
              confidence: Number(Math.min(0.95, b.similarity).toFixed(2)),
              source: "personal_library",
              answerId: E.answer.id,
              matchedQuestion: b.question.questionText,
              matchType: b.similarity === 1 ? "exact" : "semantic",
              reason: "Matched date dropdown/choice option from your Personal Answer Library."
            };
        }
      }
      return null;
    }
    const g = Fo(C.answerText, e);
    if (g && (!k || g.length <= k))
      return {
        value: g,
        confidence: Number(Math.min(0.95, b.similarity).toFixed(2)),
        source: "personal_library",
        answerId: C.id,
        matchedQuestion: b.question.questionText,
        matchType: b.similarity === 1 ? "exact" : "semantic",
        reason: "Formatted date from your Personal Answer Library."
      };
    if (k > 0 && g.length > k) return null;
  }
  if (l) {
    if (e.type === "checkbox-group") {
      for (const g of h) {
        const E = Uc(g.answer.answerText, e);
        if (E)
          return {
            value: E,
            confidence: Number(Math.min(0.95, b.similarity).toFixed(2)),
            source: "personal_library",
            answerId: g.answer.id,
            matchedQuestion: b.question.questionText,
            matchType: b.similarity === 1 ? "exact" : "semantic",
            reason: "Matched checkbox options from your Personal Answer Library."
          };
      }
      return null;
    }
    for (const g of h) {
      const E = dn(g.answer.answerText, e);
      if (E)
        return {
          value: E,
          confidence: Number(Math.min(0.95, b.similarity).toFixed(2)),
          source: "personal_library",
          answerId: g.answer.id,
          matchedQuestion: b.question.questionText,
          matchType: b.similarity === 1 ? "exact" : "semantic",
          reason: "Matched dropdown/choice option from your Personal Answer Library."
        };
    }
    return null;
  }
  const v = h[0].answer, L = Cc(v.answerText, k);
  return !L || rn(L) ? null : {
    value: L,
    confidence: Number(Math.min(0.95, b.similarity).toFixed(2)),
    source: "personal_library",
    answerId: v.id,
    matchedQuestion: b.question.questionText,
    matchType: b.similarity === 1 ? "exact" : "semantic",
    reason: "Reused from your approved Personal Answer Library."
  };
}
const xo = [
  "password",
  "one-time-code",
  "cc-",
  "credit-card",
  "card-",
  "webauthn",
  "bday",
  "sex"
], Go = new RegExp(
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
), vc = /\bgender\b/i, Mc = /\b(?:date\s*of\s*birth|dob|birth\s*date|birthdate|birthday)\b/i, Fc = new RegExp(
  Go.source.replace("\\bgender\\b|", ""),
  "i"
), Ca = new RegExp(
  Go.source.replace("\\bdate\\s*of\\s*birth\\b|", "").replace("\\bdob\\b|", "").replace("\\bbirth\\s*date\\b|", "").replace("\\bbirthdate\\b|", "").replace("\\bbirthday\\b|", ""),
  "i"
);
function jo(e, t = "") {
  var n, r, o, i, u;
  return [
    ((n = e == null ? void 0 : e.getAttribute) == null ? void 0 : n.call(e, "name")) || "",
    ((r = e == null ? void 0 : e.getAttribute) == null ? void 0 : r.call(e, "id")) || "",
    (e == null ? void 0 : e.name) || "",
    (e == null ? void 0 : e.id) || "",
    ((o = e == null ? void 0 : e.getAttribute) == null ? void 0 : o.call(e, "data-testid")) || "",
    ((i = e == null ? void 0 : e.getAttribute) == null ? void 0 : i.call(e, "aria-label")) || "",
    ((u = e == null ? void 0 : e.getAttribute) == null ? void 0 : u.call(e, "placeholder")) || "",
    t || ""
  ].join(" ").replace(/[_-]+/g, " ");
}
function ka(e, t = "") {
  var o;
  const n = jo(e, t), r = String(((o = e == null ? void 0 : e.getAttribute) == null ? void 0 : o.call(e, "autocomplete")) || (e == null ? void 0 : e.autocomplete) || "").toLowerCase();
  return r && xo.some((i) => r.includes(i)) ? !1 : vc.test(n) && !Fc.test(n);
}
function xc(e, t = "") {
  var i;
  const n = jo(e, t), r = String(((i = e == null ? void 0 : e.getAttribute) == null ? void 0 : i.call(e, "autocomplete")) || (e == null ? void 0 : e.autocomplete) || "").toLowerCase();
  return r && xo.some((u) => u !== "bday" && r.includes(u)) ? !1 : (r.includes("bday") || Mc.test(n)) && !Ca.test(n);
}
function oe(e, t = 500) {
  return String(e || "").trim().slice(0, t);
}
function Gc(e) {
  const t = oe(e, 120).replace(/\s+/g, " ");
  if (!t)
    return { fullName: "", firstName: "", middleName: "", lastName: "" };
  const n = t.split(" ").filter(Boolean);
  return n.length === 1 ? { fullName: t, firstName: "", middleName: "", lastName: "" } : n.length === 2 ? {
    fullName: t,
    firstName: n[0],
    middleName: "",
    lastName: n[1]
  } : n.length === 3 ? {
    fullName: t,
    firstName: n[0],
    middleName: n[1],
    lastName: n[2]
  } : {
    fullName: t,
    firstName: n[0],
    middleName: "",
    lastName: n[n.length - 1]
  };
}
function jc(e) {
  var r;
  const t = /* @__PURE__ */ new Set(), n = [];
  for (const o of lo)
    for (const i of ((r = e == null ? void 0 : e.skills) == null ? void 0 : r[o]) || []) {
      const u = oe(i, 80);
      if (!u) continue;
      const f = u.toLowerCase();
      t.has(f) || (t.add(f), n.push(u));
    }
  return n;
}
function Bc(e = []) {
  const t = e[0];
  return t ? [t.degree, t.field, t.institution].filter(Boolean).join(", ").trim() : "";
}
function $c(e = []) {
  return e.map((t) => {
    const n = [t.degree, t.field, t.institution].filter(Boolean).join(", "), r = [t.startYear, t.endYear].filter(Boolean).join("–");
    return [n, r, t.grade].filter(Boolean).join(" | ");
  }).filter(Boolean).join(`
`);
}
function Yc(e = [], t = []) {
  return [...e || [], ...t || []].map((r) => {
    const o = [r.jobTitle, r.company].filter(Boolean).join(" at "), i = [r.startDate, r.current ? "Present" : r.endDate].filter(Boolean).join(" – "), u = Array.isArray(r.responsibilities) ? r.responsibilities.join("; ") : "";
    return [o, i, u].filter(Boolean).join(" — ");
  }).filter(Boolean).join(`
`);
}
function Vc(e = []) {
  return e.map((t) => [t.name, t.description].filter(Boolean).join(" — ")).filter(Boolean).join(`
`);
}
function Kc(e = []) {
  return e.map((t) => [t.name, t.issuer, t.date].filter(Boolean).join(" — ")).filter(Boolean).join(`
`);
}
function qc(e = []) {
  return e.map((t) => [t.title, t.description].filter(Boolean).join(" — ")).filter(Boolean).join(`
`);
}
function Wc(e = []) {
  return e.map((t) => [t.name, t.proficiency].filter(Boolean).join(" (") + (t.proficiency ? ")" : "")).filter((t) => t && t !== ")").join(", ");
}
const Hc = /* @__PURE__ */ new Set([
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
]), zc = /* @__PURE__ */ new Set([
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
]), Jc = /* @__PURE__ */ new Set(["in", "uk", "us", "au", "de", "fr", "nl"]);
function Xc(e) {
  const t = String(e || "").trim().toLowerCase().replace(/\./g, "");
  return !t || Jc.has(t) ? !1 : Hc.has(t) || zc.has(t);
}
const Qc = /* @__PURE__ */ new Set([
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
function Zc(e) {
  const t = oe(e, 160);
  if (!t)
    return { full: "", city: "", state: "", country: "" };
  const n = t.split(",").map((r) => r.trim()).filter(Boolean);
  if (n.length === 1)
    return { full: t, city: "", state: "", country: "" };
  if (n.length === 2) {
    const r = n[1].toLowerCase();
    return Qc.has(r) ? { full: t, city: n[0], state: "", country: n[1] } : Xc(n[1]) ? { full: t, city: n[0], state: n[1], country: "" } : { full: t, city: n[0], state: "", country: n[1] };
  }
  return {
    full: t,
    city: n[0],
    state: n[1],
    country: n[2]
  };
}
function el(e) {
  var c, l, d, b, m, h, A, k, N, _, S;
  const t = e || {}, n = Gc((c = t.personal) == null ? void 0 : c.fullName), r = Zc((l = t.personal) == null ? void 0 : l.location), o = jc(t), i = ((d = t.education) == null ? void 0 : d[0]) || {}, u = Array.isArray(t.experience) ? t.experience : [], f = u.find((I) => I && I.current === !0) || null, s = u.find((I) => I && I.current !== !0 && I !== f) || null, p = f || u[0] || {}, a = ((b = t.internships) == null ? void 0 : b[0]) || {};
  return {
    fullName: n.fullName,
    firstName: n.firstName,
    middleName: n.middleName,
    lastName: n.lastName,
    headline: oe(((m = t.personal) == null ? void 0 : m.headline) || t.headline, 180),
    email: oe((h = t.personal) == null ? void 0 : h.email, 254),
    phone: oe((A = t.personal) == null ? void 0 : A.phone, 40),
    location: r.full,
    city: r.city,
    state: r.state,
    country: r.country,
    linkedin: oe((k = t.links) == null ? void 0 : k.linkedin, 300),
    github: oe((N = t.links) == null ? void 0 : N.github, 300),
    portfolio: oe(
      ((_ = t.links) == null ? void 0 : _.portfolio) || ((S = t.links) == null ? void 0 : S.otherWebsite),
      300
    ),
    summary: oe(t.summary, 2500),
    skillsList: o,
    skillsText: o.join(", "),
    educationInstitution: oe(i.institution, 200),
    educationDegree: oe(i.degree, 160),
    educationField: oe(i.field, 160),
    educationStartYear: oe(i.startYear, 16),
    educationEndYear: oe(i.endYear, 16),
    educationGrade: oe(i.grade, 40),
    educationSummary: Bc(t.education),
    educationAll: $c(t.education),
    currentCompany: oe(f == null ? void 0 : f.company, 200),
    currentTitle: oe(f == null ? void 0 : f.jobTitle, 160),
    previousCompany: oe(s == null ? void 0 : s.company, 200),
    previousTitle: oe(s == null ? void 0 : s.jobTitle, 160),
    latestExperienceCompany: oe(p.company, 200),
    latestExperienceTitle: oe(p.jobTitle, 160),
    experienceAll: Yc(t.experience, t.internships),
    internshipCompany: oe(a.company, 200),
    internshipTitle: oe(a.jobTitle, 160),
    projectsAll: Vc(t.projects),
    certificationsAll: Kc(t.certifications),
    achievementsAll: qc(t.achievements),
    languagesText: Wc(t.languages)
  };
}
const an = new RegExp(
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
    "\\bnationality\\b",
    "\\bnational\\s*(?:id|identifier|insurance|number)\\b",
    "\\btax\\s*(?:id|identification|number)\\b",
    "\\btin\\b",
    "\\bein\\b",
    "\\bsin\\b",
    "\\bsocial\\s*insurance\\b",
    "\\bssn\\b",
    "\\baadhaar\\b",
    "\\bpan\\s*(?:card|number|no|id)\\b",
    "\\bpassport\\b",
    "\\bbvn\\b",
    "\\bnin\\b",
    "\\bcriminal\\b",
    "\\bfelony\\b",
    "\\bmisdemeanor\\b",
    "\\bconviction\\b",
    "\\barrest\\s*(?:history|record)\\b"
  ].join("|"),
  "i"
), tl = /^(?:bday|sex|cc-|one-time-code|current-password|new-password)/i, nl = /^(?:unlabeled\s*field|field|input|value|answer|other|details?|info|information|text|response|notes?)$/i, rl = Object.freeze({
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
function al(e = "") {
  const t = String(e || "").trim().toLowerCase().split(/\s+/).pop();
  return t ? tl.test(t) ? { sensitive: !0, token: t } : rl[t] || null : null;
}
function Bo(e) {
  return [e.label, e.name, e.id].filter(Boolean).join(" ").replace(/[_-]+/g, " ").toLowerCase();
}
const ol = /\b(?:reference|referee|emergency|manager|supervisor|mentor|parent|father|mother|guardian|spouse|partner|referrer|referral|recruiter|hr\s+contact|hiring\s+manager|employer|company|organization|organisation|school|university|college|institution|witness|contact\s*person)\b/i;
function Pn(e) {
  return !Fs.test(e);
}
function ke(e) {
  return !ol.test(e);
}
function il(e) {
  if (!e) return !1;
  if (e.category === _t.COVER_LETTER) return !0;
  const t = Bo(e);
  return /\bcover[\s_-]*letter\b|\bmotivation\s*letter\b/.test(t);
}
function gt(e, t = "") {
  const n = t ? `${e} ${t}` : e;
  return !xs.test(n);
}
const sl = [
  {
    source: "personal.firstName",
    confidence: 0.94,
    test: (e) => Pn(e) && /\bfirst\s*name\b|\bgiven\s*name\b|\bfname\b/.test(e),
    getValue: (e) => e.firstName
  },
  {
    source: "personal.middleName",
    confidence: 0.92,
    test: (e) => Pn(e) && /\bmiddle\s*name\b|\bmname\b/.test(e),
    getValue: (e) => e.middleName
  },
  {
    source: "personal.lastName",
    confidence: 0.94,
    test: (e) => Pn(e) && /\blast\s*name\b|\bsurname\b|\bfamily\s*name\b|\blname\b/.test(e),
    getValue: (e) => e.lastName
  },
  {
    source: "personal.fullName",
    confidence: 0.93,
    test: (e) => Pn(e) && !/\b(?:pronunciation|pronounce|phonetic|nickname|alias|maiden|meaning|origin|how\s+do\s+you\s+pronounce)\b/.test(
      e
    ) && /\bfull\s*name\b|\byour\s*name\b|\bcandidate\s*name\b|\bapplicant\s*name\b|^name\b|\bid\s*name\b/.test(
      e
    ),
    getValue: (e) => e.fullName
  },
  {
    source: "personal.email",
    confidence: 0.96,
    test: (e, t) => ke(e) && (t.type === "email" || /\be\s*mail\b|\bemail\s*address\b/.test(e)),
    getValue: (e) => e.email
  },
  {
    source: "personal.phone",
    confidence: 0.95,
    test: (e, t) => ke(e) && (t.type === "tel" || /\bphone\b|\bmobile\b|\btelephone\b|\bwhatsapp\b|\bcontact\s*(?:number|no\.?)\b|\bphone\s*(?:number|no\.?)\b|\bmobile\s*(?:number|no\.?)\b|\bph\.?\s*no\.?\b/.test(
      e
    )),
    getValue: (e) => e.phone
  },
  {
    source: "links.linkedin",
    confidence: 0.96,
    test: (e) => ke(e) && /\blinkedin\b/.test(e) && !/\b(?:username|handle)\b/.test(e),
    getValue: (e) => e.linkedin
  },
  {
    source: "links.github",
    confidence: 0.96,
    test: (e) => ke(e) && /\bgithub\b|\bcode\s*repository\b|\bgit\s*repo/.test(e) && !/\b(?:username|handle)\b/.test(e),
    getValue: (e) => e.github
  },
  {
    source: "links.portfolio",
    confidence: 0.88,
    test: (e) => ke(e) && /\bportfolio\b|\bpersonal\s*website\b|\bwebsite\b/.test(e),
    getValue: (e) => e.portfolio
  },
  {
    source: "personal.location.city",
    confidence: 0.86,
    test: (e) => ke(e) && /\bcity\b/.test(e),
    getValue: (e) => e.city
  },
  {
    source: "personal.location.state",
    confidence: 0.82,
    test: (e) => ke(e) && /\bstate\b|\bprovince\b/.test(e) && !/\bstatement\b/.test(e),
    getValue: (e) => e.state
  },
  {
    source: "personal.location.country",
    confidence: 0.84,
    test: (e) => ke(e) && /\bcountry\b/.test(e),
    getValue: (e) => e.country
  },
  {
    source: "personal.location",
    confidence: 0.86,
    test: (e) => ke(e) && /\blocation\b|\bcurrent\s*address\b|\baddress\b/.test(e),
    getValue: (e) => e.location
  },
  {
    source: "personal.headline",
    confidence: 0.88,
    test: (e, t) => ke(e) && (t.type === "text" || t.type === "textarea") && /\b(?:professional\s*)?headline\b|\bprofile\s*title\b/.test(e),
    getValue: (e) => e.headline
  },
  {
    source: "summary",
    confidence: 0.8,
    test: (e, t) => ke(e) && t.type === "textarea" && !Yr.test(e) && /\bsummary\b|\bprofessional\s*summary\b|\bobjective\b|\bbio\b/.test(e),
    getValue: (e) => e.summary
  },
  {
    source: "skills",
    confidence: 0.82,
    test: (e, t) => ke(e) && (t.type === "text" || t.type === "textarea") && /\bskills?\b|\btech\s*stack\b|\btechnologies\b/.test(e),
    getValue: (e) => e.skillsText
  },
  {
    source: "education.institution",
    confidence: 0.86,
    test: (e, t) => gt(e, t == null ? void 0 : t.sectionHeading) && t.type !== "url" && t.type !== "email" && t.type !== "tel" && !/\b(?:website|url|link|email|phone|contact|address|city|state|province|country|location|zip|postal)\b/.test(e) && /\buniversity\b|\bcollege\b|\bschool\b|\binstitution\b|\binstitute\b/.test(e),
    getValue: (e) => e.educationInstitution
  },
  {
    source: "education.degree",
    confidence: 0.86,
    test: (e, t) => gt(e, t == null ? void 0 : t.sectionHeading) && /\bdegree\b|\bhighest\s*qualification\b|\bqualification\b/.test(e),
    getValue: (e) => e.educationDegree
  },
  {
    source: "education.field",
    confidence: 0.86,
    test: (e, t) => gt(e, t == null ? void 0 : t.sectionHeading) && /\bfield\s*of\s*study\b|\bmajor\b|\bdiscipline\b|\bbranch\b|\bspecialization\b|\bstream\b|\bcourse\b|\bdepartment\b/.test(e),
    getValue: (e) => e.educationField
  },
  {
    source: "education.grade",
    confidence: 0.78,
    test: (e, t) => gt(e, t == null ? void 0 : t.sectionHeading) && /\bgpa\b|\bcgpa\b|\bgrade\b|\b(?:academic|college|degree|graduation|aggregate)\s*percentage\b/.test(e),
    getValue: (e) => e.educationGrade
  },
  {
    source: "education.startYear",
    confidence: 0.86,
    test: (e, t) => gt(e, t == null ? void 0 : t.sectionHeading) && (t.type === "text" || t.type === "number" || t.type === "select" || t.type === "custom-select") && ((t == null ? void 0 : t.sectionKind) === "education" || /\beducation|school|university|college|academic\b/i.test(`${e} ${(t == null ? void 0 : t.sectionHeading) || ""}`)) && /\bstart\s*year\b|\byear\s*of\s*joining\b|\badmission\s*year\b/.test(e),
    getValue: (e) => e.educationStartYear
  },
  {
    source: "education.endYear",
    confidence: 0.86,
    test: (e, t) => gt(e, t == null ? void 0 : t.sectionHeading) && (t.type === "text" || t.type === "number" || t.type === "select" || t.type === "custom-select" || t.type === "radio-group") && /\bgraduation\s*year\b|\byear\s*of\s*(?:passing|graduation|completion)\b|\bpassing\s*year\b|\bexpected\s*graduation\b|\bend\s*year\b|\bbatch\b/.test(e),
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
    test: (e, t) => gt(e, t == null ? void 0 : t.sectionHeading) && /\binternship\s*company\b/.test(e),
    getValue: (e) => e.internshipCompany
  },
  {
    source: "experience",
    confidence: 0.7,
    test: (e, t) => ke(e) && t.type === "textarea" && /\bwork\s*experience\b|\bexperience\s*summary\b/.test(e),
    getValue: (e) => e.experienceAll
  },
  {
    source: "projects",
    confidence: 0.72,
    test: (e, t) => ke(e) && t.type === "textarea" && /\bprojects?\b/.test(e),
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
function cl(e = [], t = "") {
  if (!Array.isArray(e) || e.length === 0) return !0;
  const n = String(t || "").split(/[\n,;]+/).map((r) => r.trim().toLowerCase()).filter(Boolean);
  return n.length === 0 ? !1 : n.some(
    (r) => e.some((o) => {
      const i = String((o == null ? void 0 : o.label) || "").trim().toLowerCase(), u = String((o == null ? void 0 : o.value) || "").trim().toLowerCase();
      return i === r || u === r;
    })
  );
}
function $o({
  fields: e = [],
  profile: t = null,
  answerMemories: n = [],
  personalLibrary: r = null,
  jobContext: o = {},
  hasUploadedResume: i = !1,
  deferRepeatableSections: u = !1
}) {
  const f = el(t), s = [], p = (a, c) => {
    var b;
    if (!Array.isArray(n) || n.length === 0 || Kn(a.label || c)) return null;
    const l = _c(a.label, n);
    if (!l) return null;
    const d = String(l.entry.answerText || "").trim();
    return !d || (b = a.options) != null && b.length && !cl(a.options, d) ? null : {
      value: d,
      confidence: l.exact ? 0.94 : 0.88,
      source: l.entry.source === "local_memory" ? "local_memory" : "answer_memory",
      exact: l.exact
    };
  };
  for (const a of e) {
    const c = Bo(a), l = {
      expectedType: a.type || "",
      expectedName: a.name || "",
      expectedLabel: a.label || "",
      ...a.sectionHeading ? { sectionHeading: a.sectionHeading } : {},
      ...Array.isArray(a.options) && a.options.length > 0 ? { options: a.options } : {}
    };
    if (a.locatorUnstable || String(a.id || "").startsWith("manual:") || String(a.id || "").startsWith("pos:")) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...l,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: a.currentValue || "",
        matchSource: "unstable_locator",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Field has no stable identifier and must be filled manually to avoid targeting the wrong input."
      });
      continue;
    }
    if (u && a.insideRepeatableSection) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...l,
        status: V.SKIPPED,
        proposedValue: "",
        currentValue: a.currentValue || "",
        matchSource: "repeatable_section_deferred",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Handled by repeatable section automation."
      });
      continue;
    }
    if (a.type === "file" || a.category === _t.RESUME_UPLOAD) {
      const S = a.category === _t.RESUME_UPLOAD && !a.isAutofillHelperFile, I = a.isAutofillHelperFile ? "resume_autofill_helper" : S ? "resume_upload" : "other_file_upload", C = a.isAutofillHelperFile ? "Optional resume-parser shortcut — use the required Resume upload field instead." : S ? i ? "Your resume is saved in Autofy, but browsers require selecting local files manually." : "Upload a resume in Autofy, then select the file manually on this form." : "Non-resume file upload — select the requested document manually on this form.";
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: a.currentValue || "",
        matchSource: I,
        confidence: S ? 0.96 : 0,
        approved: !1,
        allowOverwrite: !1,
        reason: C
      });
      continue;
    }
    if (a.isCombobox) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: a.currentValue || "",
        matchSource: "custom_combobox",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Autocomplete dropdown — select the matching option manually on the page so the site accepts it."
      });
      continue;
    }
    if ((a.type === "checkbox" || a.type === "checkbox-group") && Oo.test(`${c} ${a.legalContext || ""}`)) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...l,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: a.currentValue || "",
        matchSource: "legal_declaration",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Legal agreements and declarations must be reviewed and checked by you."
      });
      continue;
    }
    if (a.type === "radio" && a.groupLabel && Array.isArray(a.groupOptions) && a.groupOptions.length >= 2) {
      const S = `${a.groupLabel} ${a.name || ""}`.toLowerCase(), I = ka(a, a.groupLabel), C = !I && an.test(S), v = !I && (a.category === _t.EMPLOYMENT_QUESTIONS || hr.test(S)), L = r && !C ? Ln({
        field: { ...a, label: a.groupLabel, type: "radio-group", options: a.groupOptions },
        librarySnapshot: r,
        jobContext: o
      }) : null;
      if (L != null && L.value) {
        const g = dn(L.value, {
          options: [{ label: a.label, value: a.label }]
        }), E = !g && a.id && a.id.startsWith("nameval:") ? dn(L.value, {
          options: [{ label: a.id.split("|").slice(1).join("|") }]
        }) : "";
        if (!!(g || E) || String(a.label || "").trim().toLowerCase() === String(L.value).trim().toLowerCase()) {
          const x = !!a.currentValue;
          s.push({
            fieldId: a.id,
            label: a.label,
            type: a.type,
            category: a.category,
            required: !!a.required,
            ...l,
            status: x ? V.ALREADY_POPULATED : V.READY,
            proposedValue: L.value,
            currentValue: a.currentValue || "",
            matchSource: "personal_library",
            confidence: L.confidence,
            approved: !x,
            allowOverwrite: !1,
            reason: x ? "Matching radio option is already selected." : `Selected matching option for "${a.groupLabel}" from your Personal Answer Library.`
          });
          continue;
        }
        s.push({
          fieldId: a.id,
          label: a.label,
          type: a.type,
          category: a.category,
          required: !!a.required,
          ...l,
          status: V.SKIPPED,
          proposedValue: "",
          currentValue: a.currentValue || "",
          matchSource: "personal_library",
          confidence: 0,
          approved: !1,
          allowOverwrite: !1,
          reason: "Another option in this radio group matched your saved answer."
        });
        continue;
      }
      if (I || v) {
        s.push({
          fieldId: a.id,
          label: a.label,
          type: a.type,
          category: a.category,
          required: !!a.required,
          ...l,
          status: V.MANUAL_ACTION_REQUIRED,
          proposedValue: "",
          currentValue: a.currentValue || "",
          matchSource: "manual_only_question",
          confidence: 0,
          approved: !1,
          allowOverwrite: !1,
          reason: I ? "No approved Personal Answer Library answer matched this Gender option." : "Autofy does not guess employment, salary, work-auth, or demographic answers."
        });
        continue;
      }
    }
    if (a.type === "checkbox" && a.groupLabel && Array.isArray(a.groupOptions) && a.groupOptions.length >= 2 && !an.test(`${a.groupLabel} ${a.name || ""}`)) {
      const S = r ? Ln({
        field: { ...a, label: a.groupLabel, type: "checkbox-group", options: a.groupOptions },
        librarySnapshot: r,
        jobContext: o
      }) : null;
      if (S != null && S.value) {
        if (new Set(
          String(S.value).split(/[,;\n]+/).map((v) => v.trim().toLowerCase()).filter(Boolean)
        ).has(String(a.label || "").trim().toLowerCase())) {
          const v = !!a.currentValue;
          s.push({
            fieldId: a.id,
            label: a.label,
            type: a.type,
            category: a.category,
            required: !!a.required,
            ...l,
            status: v ? V.ALREADY_POPULATED : V.READY,
            proposedValue: a.label,
            currentValue: a.currentValue || "",
            matchSource: "personal_library",
            confidence: S.confidence,
            approved: !v,
            allowOverwrite: !1,
            reason: v ? "Matching checkbox is already selected." : `Selected matching option for "${a.groupLabel}" from your Personal Answer Library.`
          });
          continue;
        }
        s.push({
          fieldId: a.id,
          label: a.label,
          type: a.type,
          category: a.category,
          required: !!a.required,
          ...l,
          status: V.SKIPPED,
          proposedValue: "",
          currentValue: a.currentValue || "",
          matchSource: "personal_library",
          confidence: 0,
          approved: !1,
          allowOverwrite: !1,
          reason: "Option not present in your saved Personal Answer Library selection."
        });
        continue;
      }
    }
    const d = al(a.autocomplete), b = d && !d.sensitive && !ke(c) ? null : d;
    if (!(b != null && b.sensitive) && (a.type === "text" || a.type === "textarea") && /\b(?:current|present)\s*(?:company|employer|organi[sz]ation)\b/.test(c) && f.currentCompany) {
      const S = String(a.currentValue || "").trim(), I = S.toLowerCase() === f.currentCompany.toLowerCase();
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...l,
        status: I ? V.ALREADY_POPULATED : S ? V.CONFLICT_EXISTING : V.READY,
        proposedValue: f.currentCompany,
        currentValue: S,
        matchSource: "experience.currentCompany",
        confidence: 0.92,
        approved: !S,
        allowOverwrite: !1,
        reason: I ? "Already matches your current company." : S ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your current experience entry."
      });
      continue;
    }
    if (!(b != null && b.sensitive) && (a.type === "text" || a.type === "textarea") && /\b(?:previous|prior|last|former)\s*(?:company|employer|organi[sz]ation)\b/.test(c) && f.previousCompany) {
      const S = String(a.currentValue || "").trim(), I = S.toLowerCase() === f.previousCompany.toLowerCase();
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...l,
        status: I ? V.ALREADY_POPULATED : S ? V.CONFLICT_EXISTING : V.READY,
        proposedValue: f.previousCompany,
        currentValue: S,
        matchSource: "experience.previousCompany",
        confidence: 0.9,
        approved: !S,
        allowOverwrite: !1,
        reason: I ? "Already matches your previous company." : S ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your previous experience entry."
      });
      continue;
    }
    if (a.category === _t.EMPLOYMENT_QUESTIONS || hr.test(c) || b != null && b.sensitive) {
      if (!an.test(c) && (!(b != null && b.sensitive) || xc(a, c) || ka(a, c)) && r) {
        const C = Ln({
          field: a,
          librarySnapshot: r,
          jobContext: o
        });
        if (C != null && C.value) {
          const v = String(a.currentValue || "").trim(), L = v && v.toLowerCase() === C.value.toLowerCase();
          s.push({
            fieldId: a.id,
            label: a.label,
            type: a.type,
            category: a.category,
            required: !!a.required,
            ...l,
            status: L ? V.ALREADY_POPULATED : v ? V.CONFLICT_EXISTING : V.READY,
            proposedValue: C.value,
            currentValue: v,
            matchSource: "personal_library",
            confidence: C.confidence,
            approved: !v,
            allowOverwrite: !1,
            reason: L ? "Field already matches your Personal Answer Library." : v ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your approved Personal Answer Library."
          });
          continue;
        }
      }
      const I = !(b != null && b.sensitive) && !Kn(a.label || c) ? p(a, c) : null;
      if (I && I.source === "local_memory" && !a.currentValue) {
        s.push({
          fieldId: a.id,
          label: a.label,
          type: a.type,
          category: a.category,
          required: !!a.required,
          ...l,
          status: V.READY,
          proposedValue: I.value,
          currentValue: "",
          matchSource: "answer_memory",
          confidence: I.confidence,
          approved: !0,
          allowOverwrite: !1,
          reason: "Reused from your previously saved answer."
        });
        continue;
      }
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...l,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: a.currentValue || "",
        matchSource: "manual_only_question",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Autofy does not guess employment, salary, work-auth, or demographic answers."
      });
      continue;
    }
    if (r && !an.test(c)) {
      const S = Ln({
        field: a,
        librarySnapshot: r,
        jobContext: o
      });
      if (S != null && S.value) {
        const I = String(a.currentValue || "").trim(), C = I && a.type === "tel" ? Ea(
          I,
          S.value,
          a.hasCountryCodeSibling ? { hasSibling: !0, dialCode: a.detectedCountryCode || "" } : null
        ) : null;
        if (C != null && C.countryMismatch) {
          s.push({
            fieldId: a.id,
            label: a.label,
            type: a.type,
            category: a.category,
            required: !!a.required,
            ...l,
            status: V.MANUAL_ACTION_REQUIRED,
            proposedValue: "",
            currentValue: I,
            matchSource: "personal_library",
            confidence: 0,
            approved: !1,
            allowOverwrite: !1,
            reason: C.reason
          });
          continue;
        }
        const v = I && (I.toLowerCase() === S.value.toLowerCase() || !!(C != null && C.match));
        s.push({
          fieldId: a.id,
          label: a.label,
          type: a.type,
          category: a.category,
          required: !!a.required,
          ...l,
          status: v ? V.ALREADY_POPULATED : I ? V.CONFLICT_EXISTING : V.READY,
          proposedValue: S.value,
          currentValue: I,
          matchSource: "personal_library",
          confidence: S.confidence,
          approved: !I,
          allowOverwrite: !1,
          reason: v ? "Field already matches your Personal Answer Library." : I ? "Already contains a different value. Approve explicitly to overwrite." : S.reason
        });
        continue;
      }
    }
    if (an.test(c)) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...l,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: a.currentValue || "",
        matchSource: "manual_only_question",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Protected demographic, government ID, or criminal-history field must be completed manually."
      });
      continue;
    }
    if (a.category === _t.OPEN_ENDED_QUESTION || (a.type === "textarea" || a.type === "text") && Yr.test(c)) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: _t.OPEN_ENDED_QUESTION,
        required: !!a.required,
        status: V.MANUAL_ACTION_REQUIRED,
        ...l,
        proposedValue: "",
        currentValue: a.currentValue || "",
        matchSource: "open_ended_question",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Open-ended application question — answer manually (AI answers require separate opt-in)."
      });
      continue;
    }
    let m = b && !b.sensitive ? b : null;
    if (!m) {
      const S = String(a.label || "").trim();
      if (!(nl.test(S) && !a.name && a.type !== "email" && a.type !== "tel")) {
        for (const C of sl)
          if (C.test(c, a)) {
            m = C;
            break;
          }
      }
    }
    if (!m) {
      const S = p(a, c);
      if (S) {
        const I = String(a.currentValue || "").trim(), C = I && I.toLowerCase() === S.value.toLowerCase();
        s.push({
          fieldId: a.id,
          label: a.label,
          type: a.type,
          category: a.category,
          required: !!a.required,
          ...l,
          status: C ? V.ALREADY_POPULATED : I ? V.CONFLICT_EXISTING : V.READY,
          proposedValue: S.value,
          currentValue: I,
          matchSource: "answer_memory",
          confidence: S.confidence,
          approved: !I,
          allowOverwrite: !1,
          reason: C ? "Field already matches your saved answer." : I ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your saved Answer Memory."
        });
        continue;
      }
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...l,
        status: V.SKIPPED,
        proposedValue: "",
        currentValue: a.currentValue || "",
        matchSource: null,
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "No confident profile match found."
      });
      continue;
    }
    const h = m.getValue(f);
    let A = typeof h == "string" ? h.trim() : "";
    if (A && m.source === "personal.phone" && !a.hasCountryCodeSibling) {
      const S = Number(a.maxLength || a.maxlength || 0), I = {
        maxLength: S > 0 ? S : -1,
        pattern: a.pattern || "",
        getAttribute(C) {
          return C === "maxlength" ? S > 0 ? String(S) : null : C === "inputmode" ? a.inputMode || "" : C === "pattern" ? a.pattern || "" : null;
        }
      };
      if (A = vo(A, I, {
        hasCountryCodeSibling: !1
      }), S > 0 && A.length > S) {
        s.push({
          fieldId: a.id,
          label: a.label,
          type: a.type,
          category: a.category,
          required: !!a.required,
          ...l,
          status: V.MANUAL_ACTION_REQUIRED,
          proposedValue: "",
          currentValue: String(a.currentValue || "").trim(),
          matchSource: m.source,
          confidence: 0,
          approved: !1,
          allowOverwrite: !1,
          reason: `Saved phone number exceeds the field length limit (${S}).`
        });
        continue;
      }
    }
    if (!A) {
      const S = p(a, c);
      if (S) {
        A = S.value;
        const I = String(a.currentValue || "").trim();
        s.push({
          fieldId: a.id,
          label: a.label,
          type: a.type,
          category: a.category,
          required: !!a.required,
          ...l,
          status: I ? V.CONFLICT_EXISTING : V.READY,
          proposedValue: A,
          currentValue: I,
          matchSource: "answer_memory",
          confidence: S.confidence,
          approved: !I,
          allowOverwrite: !1,
          reason: "Reused from your saved Answer Memory."
        });
        continue;
      }
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...l,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: a.currentValue || "",
        matchSource: m.source,
        confidence: m.confidence,
        approved: !1,
        allowOverwrite: !1,
        reason: "Matching profile field is empty. Add it to your profile or fill manually."
      });
      continue;
    }
    if (a.type === "number" && !/^-?\d+(?:\.\d+)?$/.test(A)) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        status: V.SKIPPED,
        proposedValue: "",
        currentValue: a.currentValue || "",
        matchSource: m.source,
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Saved profile value is not an exact number."
      });
      continue;
    }
    const k = m.confidence, N = String(a.currentValue || "").trim(), _ = N && m.source === "personal.phone" ? Ea(
      N,
      A,
      a.hasCountryCodeSibling ? { hasSibling: !0, dialCode: a.detectedCountryCode || "" } : null
    ) : null;
    if (_ != null && _.countryMismatch) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...l,
        status: V.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: N,
        matchSource: m.source,
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: _.reason
      });
      continue;
    }
    if (N && (N.toLowerCase() === A.toLowerCase() || _ != null && _.match)) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        status: V.ALREADY_POPULATED,
        proposedValue: A,
        currentValue: N,
        matchSource: m.source,
        confidence: k,
        approved: !1,
        allowOverwrite: !1,
        reason: _ != null && _.normalizedMatch ? "Phone number already matches your profile (normalized format)." : "Field already matches your profile."
      });
      continue;
    }
    if (N && N.toLowerCase() !== A.toLowerCase()) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        status: V.CONFLICT_EXISTING,
        ...l,
        proposedValue: A,
        currentValue: N,
        matchSource: m.source,
        confidence: k,
        approved: !1,
        allowOverwrite: !1,
        reason: "Already contains a different value. Approve explicitly to overwrite."
      });
      continue;
    }
    if (k >= Yn.HIGH) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        status: V.READY,
        ...l,
        proposedValue: A,
        currentValue: "",
        matchSource: m.source,
        confidence: k,
        approved: !0,
        allowOverwrite: !1,
        reason: "High-confidence match from saved profile."
      });
      continue;
    }
    if (k >= Yn.MEDIUM) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        status: V.NEEDS_REVIEW,
        ...l,
        proposedValue: A,
        currentValue: "",
        matchSource: m.source,
        confidence: k,
        approved: !1,
        allowOverwrite: !1,
        reason: "Medium-confidence match — review before approving."
      });
      continue;
    }
    s.push({
      fieldId: a.id,
      label: a.label,
      type: a.type,
      category: a.category,
      required: !!a.required,
      status: V.SKIPPED,
      proposedValue: "",
      currentValue: "",
      matchSource: m.source,
      confidence: k,
      approved: !1,
      allowOverwrite: !1,
      reason: "Confidence too low for autofill."
    });
  }
  return s;
}
const La = "autofy_job_documents_v1", Pa = /* @__PURE__ */ new Map();
function ll(e) {
  var t, n;
  return e || (typeof chrome < "u" && ((n = (t = chrome.storage) == null ? void 0 : t.local) != null && n.get) ? chrome.storage.local : null);
}
function ul(e = "") {
  const t = String(e || "").trim();
  return t ? `${La}:${t}` : La;
}
function Yo({
  url: e = "",
  jobTitle: t = "",
  companyName: n = "",
  tabId: r = null
} = {}) {
  let o = "";
  try {
    const f = new URL(String(e || "")), s = f.hostname.replace(/^www\./i, "").toLowerCase(), p = f.pathname.match(/(\d{5,15}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
    p ? o = `${s}:${p[1].toLowerCase()}` : o = `${s}:${f.pathname.replace(/\/+$/, "").toLowerCase().slice(0, 90)}`;
  } catch {
    o = "";
  }
  const i = String(n || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40), u = String(t || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
  return o && (i || u) ? `job_${o}_${i || "role"}_${u || "open"}`.slice(0, 160) : o ? `job_${o}`.slice(0, 160) : i || u ? `job_${i || "org"}_${u || "role"}`.slice(0, 160) : `job_tab_${Number.isInteger(r) ? r : "current"}`;
}
async function dl(e, t) {
  const n = ul(e), r = ll(t);
  if (!r)
    return { ...Pa.get(n) || {} };
  try {
    const o = await r.get(n), i = o == null ? void 0 : o[n];
    return i && typeof i == "object" ? { ...i } : {};
  } catch {
    return { ...Pa.get(n) || {} };
  }
}
async function Vo(e = "", t = "", { storageArea: n } = {}) {
  const r = String(e || "").trim(), o = String(t || "").trim();
  if (!r || !o) return null;
  const u = (await dl(r, n))[o] || null;
  return !u || u.userId !== r || u.jobContextId !== o ? null : u;
}
async function fl(e = "", t = "", n = null, { storageArea: r } = {}) {
  const o = {
    mode: "original",
    jobContextId: t || "",
    resumeId: (n == null ? void 0 : n.id) || (n == null ? void 0 : n._id) || null,
    fileName: (n == null ? void 0 : n.originalFileName) || "Resume.pdf",
    optimizedResumeId: null,
    isJobSpecific: !1
  };
  if (!e || !t)
    return o;
  const i = await Vo(e, t, { storageArea: r });
  return !i || i.status !== "active" || !i.useJobSpecificResume || !i.jobSpecificResumeId ? o : {
    mode: "job_specific",
    jobContextId: i.jobContextId,
    resumeId: i.jobSpecificResumeId,
    optimizedResumeId: i.jobSpecificResumeId,
    originalResumeId: i.originalResumeId || o.resumeId,
    fileName: i.jobSpecificResumeFileName || o.fileName,
    isJobSpecific: !0
  };
}
async function pl(e = "", { jobContextId: t = "", optimizedResumeId: n = null } = {}, { storageArea: r } = {}) {
  if (!n)
    return { ok: !0, mode: "original" };
  const o = await Vo(e, t, { storageArea: r });
  return !o || o.userId !== String(e || "").trim() || o.jobContextId !== String(t || "").trim() || o.status !== "active" || !o.useJobSpecificResume || o.jobSpecificResumeId !== n ? {
    ok: !1,
    error: "Selected document does not match this active job context. Upload aborted to prevent cross-job leakage."
  } : { ok: !0, mode: "job_specific", binding: o };
}
async function bl(e) {
  if (!e) return "";
  if (typeof e.arrayBuffer == "function") {
    const t = await e.arrayBuffer(), n = new Uint8Array(t);
    let r = "";
    const o = 32768;
    for (let i = 0; i < n.length; i += o)
      r += String.fromCharCode(...n.subarray(i, i + o));
    return btoa(r);
  }
  return "";
}
function Ko(e = []) {
  const t = [], n = [], r = [];
  for (const o of Array.isArray(e) ? e : []) {
    if (!o || !o.id) continue;
    const i = String(o.type || "").toLowerCase();
    if (il(o)) {
      i === "file" ? r.push(o) : (i === "textarea" || i === "text" || i === "") && n.push(o);
      continue;
    }
    i === "file" && o.category === "resume_upload" && t.push(o);
  }
  return {
    resumeUploadFields: t,
    coverLetterTextFields: n,
    coverLetterFileFields: r,
    hasCoverLetterField: n.length > 0 || r.length > 0
  };
}
async function qo({
  userId: e,
  jobContextId: t,
  originalResume: n,
  targetTabId: r,
  resumeUploadFields: o = [],
  downloadOriginal: i,
  downloadJobSpecific: u,
  uploadFile: f,
  storageArea: s
}) {
  var k;
  if (!o.length || !r)
    return { attempted: !1, ok: !1, results: [] };
  const p = await fl(e, t, n, {
    storageArea: s
  });
  if (!p.resumeId && !n)
    return { attempted: !1, ok: !1, results: [], reason: "No resume uploaded yet." };
  const a = await pl(
    e,
    {
      jobContextId: t,
      optimizedResumeId: p.isJobSpecific ? p.optimizedResumeId : null
    },
    { storageArea: s }
  );
  if (!a.ok)
    return {
      attempted: !0,
      ok: !1,
      manualFallback: !0,
      reason: a.error,
      fileName: (n == null ? void 0 : n.originalFileName) || "Resume.pdf",
      isJobSpecific: !1,
      results: []
    };
  const c = p.isJobSpecific ? await u(p.optimizedResumeId) : await i();
  if (!(c != null && c.ok) || !c.blob)
    return {
      attempted: !0,
      ok: !1,
      manualFallback: !0,
      fileName: p.fileName,
      isJobSpecific: p.isJobSpecific,
      reason: (c == null ? void 0 : c.error) || "Could not retrieve resume file for upload.",
      status: c == null ? void 0 : c.status,
      results: []
    };
  const l = await bl(c.blob), d = p.isJobSpecific ? p.fileName : c.fileName || (n == null ? void 0 : n.originalFileName) || "Resume.pdf", b = ((k = c.blob) == null ? void 0 : k.type) || (/\.docx$/i.test(d) ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "application/pdf"), m = [];
  let h = !1, A = !1;
  for (const N of o.slice(0, 2)) {
    const _ = await f(r, {
      fieldId: N.id,
      fileKind: "resume",
      fileName: d,
      mimeType: b,
      base64Data: l
    });
    m.push({ fieldId: N.id, label: N.label || "Resume", fileName: d, ..._ }), _ != null && _.ok && _.verified ? h = !0 : A = !0;
  }
  return {
    attempted: !0,
    ok: h,
    verified: h,
    manualFallback: A && !h,
    fileName: d,
    isJobSpecific: p.isJobSpecific,
    results: m
  };
}
const yl = Yn.HIGH;
function ml(e = {}) {
  const t = e == null ? void 0 : e.autofillMode, n = !!(e != null && e.aiAnswersOptIn);
  return t === $e.ASK_FIRST ? $e.ASK_FIRST : t === $e.AUTO_WITH_AI_ANSWERS && n ? $e.AUTO_WITH_AI_ANSWERS : $e.AUTO_HIGH_CONFIDENCE;
}
function Fn(e = {}) {
  return !!(e != null && e.autofillConsentGranted) && !!(e != null && e.aiAnswersOptIn) && ml(e) === $e.AUTO_WITH_AI_ANSWERS;
}
const Wo = /* @__PURE__ */ new Set([
  "text",
  "textarea",
  "select",
  "custom-select",
  "radio-group",
  "checkbox-group"
]), gl = /* @__PURE__ */ new Set([
  "resume_upload",
  "resume_autofill_helper",
  "other_file_upload",
  "legal_declaration",
  "manual_only_question",
  "unstable_locator",
  "custom_combobox"
]);
function Wr(e) {
  return !e || e.alreadyCompletedInSession || !Wo.has(e.type) || gl.has(e.matchSource) || e.status === V.ALREADY_POPULATED || e.status === V.CONFLICT_EXISTING ? !1 : e.matchSource === "open_ended_question" || e.status === V.SKIPPED || e.status === V.NEEDS_REVIEW || e.status === V.MANUAL_ACTION_REQUIRED && e.matchSource !== "manual_only_question";
}
function Ho(e = []) {
  return (Array.isArray(e) ? e : []).filter((t) => Wr(t)).slice(0, 25).map((t) => ({
    fieldId: t.fieldId,
    label: t.label,
    fieldType: Wo.has(t.type) ? t.type : "textarea",
    ...Array.isArray(t.options) && t.options.length > 0 ? { options: t.options.map((n) => String((n == null ? void 0 : n.label) || (n == null ? void 0 : n.value) || "").trim()).filter(Boolean).slice(0, 60) } : {}
  }));
}
function zo(e = [], t = []) {
  const n = /* @__PURE__ */ new Map();
  for (const r of Array.isArray(t) ? t : [])
    r != null && r.fieldId && n.set(r.fieldId, r);
  return (Array.isArray(e) ? e : []).map((r) => {
    const o = n.get(r.fieldId);
    return !o || !Wr(r) ? r : o.status === gr.SENSITIVE ? {
      ...r,
      matchSource: "manual_only_question",
      aiStatus: gr.SENSITIVE,
      aiAnswer: "",
      aiConfidence: 0,
      aiEvidenceSources: [],
      aiMissingInfo: o.missingInformation || ["Sensitive or personal question — answer manually."],
      aiWarnings: [],
      reason: "Sensitive or personal question — answer manually."
    } : {
      ...r,
      aiStatus: o.status,
      aiAnswer: typeof o.answer == "string" ? o.answer : "",
      aiConfidence: Number(o.confidence || 0),
      aiEvidenceSources: Array.isArray(o.evidenceSources) ? o.evidenceSources : [],
      aiMissingInfo: Array.isArray(o.missingInformation) ? o.missingInformation : [],
      aiWarnings: Array.isArray(o.warnings) ? o.warnings : [],
      aiUsedMemoryId: o.usedMemoryId || null,
      aiMemoryReevaluated: !!o.memoryReevaluated
    };
  });
}
function Jo(e) {
  return !!(e && Wr(e) && !e.alreadyCompletedInSession && e.aiStatus === gr.READY && e.aiConfidence >= yl && typeof e.aiAnswer == "string" && e.aiAnswer.trim().length > 0 && (!Array.isArray(e.aiWarnings) || e.aiWarnings.length === 0));
}
function _l(e = [], { allowAiAnswers: t = !1 } = {}) {
  return (Array.isArray(e) ? e : []).filter((n) => !n || n.alreadyCompletedInSession ? !1 : !!(n.status === V.READY && n.confidence >= Yn.HIGH && typeof n.proposedValue == "string" && n.proposedValue.trim().length > 0 || t && Jo(n)));
}
function Xo(e = [], { allowAiAnswers: t = !1 } = {}) {
  const n = _l(e, { allowAiAnswers: t }), r = new Set(n.map((o) => o.fieldId));
  return (Array.isArray(e) ? e : []).map((o) => {
    const i = t && Jo(o);
    return {
      fieldId: o.fieldId,
      label: o.label,
      expectedType: o.expectedType || o.type || "",
      expectedName: o.expectedName || "",
      expectedLabel: o.expectedLabel || o.label || "",
      ...o.sectionHeading ? { sectionHeading: o.sectionHeading } : {},
      matchSource: o.matchSource || null,
      approved: r.has(o.fieldId),
      value: i ? o.aiAnswer : o.proposedValue || "",
      allowOverwrite: !1,
      reason: i ? `Grounded AI answer (${Math.round(o.aiConfidence * 100)}% confidence).` : o.reason || ""
    };
  });
}
const hl = "autofy_agent_session:", Sl = "autofy_agent_tab_sessions:", Tl = 20, Cr = /* @__PURE__ */ new Map();
function Qo(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Al(e) {
  const t = String(e || "").trim();
  return t ? `${hl}${t}` : null;
}
function wl(e) {
  const t = String(e || "").trim();
  return t ? `${Sl}${t}` : null;
}
function El({ userId: e, job: t = {}, tabId: n = null, taskId: r = null, mode: o = "autonomous", portalId: i = "" } = {}) {
  const u = (/* @__PURE__ */ new Date()).toISOString();
  return {
    id: r || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    taskId: r || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    workflow: "auto_apply",
    mode: o === "assisted" ? "assisted" : "autonomous",
    portalId: String(i || ""),
    userId: String(e || ""),
    tabId: Number.isInteger(n) ? n : null,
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
    stage: T.OPENING_JOB,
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
    startedAt: u,
    updatedAt: u
  };
}
async function Il(e, { chromeApi: t = Qo() } = {}) {
  var o;
  const n = Al(e == null ? void 0 : e.userId);
  if (!n || !e) return null;
  const r = { ...e, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
  if (Cr.set(n, r), (o = t == null ? void 0 : t.storage) != null && o.local)
    try {
      await t.storage.local.set({ [n]: r });
    } catch {
    }
  return await Nl(r, { chromeApi: t }), r;
}
async function Nl(e, { chromeApi: t = Qo() } = {}) {
  var p, a;
  const n = wl(e == null ? void 0 : e.userId), r = (e == null ? void 0 : e.taskId) || (e == null ? void 0 : e.id);
  if (!n || !r) return null;
  let o = Cr.get(n) || {};
  if ((p = t == null ? void 0 : t.storage) != null && p.local)
    try {
      const c = await t.storage.local.get(n);
      c != null && c[n] && typeof c[n] == "object" && (o = c[n]);
    } catch {
    }
  const i = { ...e, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, u = { ...o, [r]: i }, f = Object.entries(u).sort((c, l) => {
    var d, b;
    return Date.parse(((d = l[1]) == null ? void 0 : d.updatedAt) || 0) - Date.parse(((b = c[1]) == null ? void 0 : b.updatedAt) || 0);
  }).slice(0, Tl), s = Object.fromEntries(f);
  if (Cr.set(n, s), (a = t == null ? void 0 : t.storage) != null && a.local)
    try {
      await t.storage.local.set({ [n]: s });
    } catch {
    }
  return i;
}
const Ol = "autofy_app_history:", Cl = "autofy_auto_apply_history:", kl = 20, me = Object.freeze({
  FILL_ASSISTED: "fill_assisted",
  AUTO_APPLY: "auto_apply"
}), Zo = /* @__PURE__ */ new Map(), Ll = /* @__PURE__ */ new Set([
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
]), Pl = /\b(salary|ctc|compensation|expected pay|pay rate|hourly rate|notice period|joining date|start date|availab|relocat|work auth|authorized to work|visa|sponsor|citizenship|why (do you want|should we hire|this company|this role|join)|cover letter|tell us about yourself|describe your|relevant experience|strengths|weaknesses|agree|certify|declare|signature|acknowledge|consent|dob|birth|gender|pronoun|race|ethnic|veteran|disab|marital|criminal|background check|ssn|tax id|pan|aadhaar|passport|national id)\b/i, Ul = /* @__PURE__ */ new Set([
  "open_ended_question",
  "manual_only_question",
  "legal_declaration",
  "cover_letter",
  "resume_upload"
]);
function ei(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function ti(e, t = me.FILL_ASSISTED) {
  const n = String(e || "").trim();
  return n ? `${t === me.AUTO_APPLY ? Cl : Ol}${n}` : null;
}
function Ua(e) {
  return String(e || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function Rl({ label: e = "", matchSource: t = "" } = {}) {
  if (Ul.has(t))
    return { blocked: !0, reason: "Job-specific or manual-only field — never blindly reused." };
  const n = `${e} ${t}`;
  return hr.test(n) || Oo.test(n) || Yr.test(n) || Pl.test(n) ? {
    blocked: !0,
    reason: "Sensitive or context-dependent answer — confirm manually for each job."
  } : { blocked: !1, reason: "" };
}
function Dl(e = {}) {
  const t = String(e.label || "").trim(), n = String(e.matchSource || "").trim(), r = String(e.value ?? "").trim(), o = Rl({ label: t, matchSource: n });
  return o.blocked ? { category: "context_dependent", reason: o.reason } : !r || r.length > 240 ? { category: "skip", reason: "Empty or too long for safe reuse." } : Ll.has(n) ? { category: "reusable_personal", reason: "Reusable profile/contact field." } : n && !n.startsWith("education.") && !n.startsWith("experience.") ? { category: "skip", reason: "Not marked safe for automatic cross-job reuse." } : /^(education|experience)\./.test(n) ? { category: "reusable_personal", reason: "Verified background entry." } : { category: "skip", reason: "Context-dependent or custom field." };
}
const Ue = Object.freeze({
  IN_PROGRESS: "in_progress",
  NEEDS_ATTENTION: "needs_attention",
  READY_TO_REVIEW: "ready_to_review",
  SUBMITTED_BY_USER: "submitted_by_user",
  SUBMITTED_CONFIRMED: "submitted_confirmed",
  SUBMISSION_UNCONFIRMED: "submission_unconfirmed",
  PAUSED: "paused"
});
function vl(e = "") {
  switch (String(e || "").toLowerCase()) {
    case "submitted_confirmed":
      return Ue.SUBMITTED_CONFIRMED;
    case "submission_unconfirmed":
      return Ue.SUBMISSION_UNCONFIRMED;
    case "submitted_by_user":
      return Ue.SUBMITTED_BY_USER;
    case "paused":
      return Ue.PAUSED;
    case "ready_to_review":
    case "ready_to_submit":
    case "completed":
      return Ue.READY_TO_REVIEW;
    case "needs_attention":
    case "incomplete":
    case "failed":
      return Ue.NEEDS_ATTENTION;
    default:
      return Ue.IN_PROGRESS;
  }
}
function Mt({
  userId: e,
  workflow: t = me.FILL_ASSISTED,
  url: n = "",
  domain: r = "",
  companyName: o = "",
  jobTitle: i = "",
  location: u = "",
  status: f = Ue.IN_PROGRESS,
  coverLetterStatus: s = "none",
  pendingQuestionsCount: p = 0,
  resume: a = null,
  plan: c = [],
  fillResults: l = [],
  now: d = (/* @__PURE__ */ new Date()).toISOString()
} = {}) {
  const b = t === me.AUTO_APPLY ? me.AUTO_APPLY : me.FILL_ASSISTED, m = $s(n) || "", h = Zn(n) || "", A = /* @__PURE__ */ new Map();
  for (const L of Array.isArray(c) ? c : [])
    L != null && L.fieldId && A.set(L.fieldId, L);
  const k = [], N = [], _ = /* @__PURE__ */ new Set(), S = /* @__PURE__ */ new Set();
  let I = 0, C = 0;
  for (const L of Array.isArray(l) ? l : []) {
    if (!(L != null && L.fieldId)) continue;
    const g = A.get(L.fieldId) || {}, E = L.label || g.label || L.fieldId, M = L.matchSource || g.matchSource || "", x = L.verified === !0 && (L.outcome === ha.FILLED || L.outcome === ha.ALREADY_POPULATED);
    x ? I += 1 : C += 1;
    const F = L.filledValue ?? g.aiAnswer ?? g.proposedValue ?? g.currentValue ?? "", G = Dl({ label: E, matchSource: M, value: F });
    if (G.category === "reusable_personal" && x) {
      const P = M || Ua(E);
      P && !_.has(P) && (_.add(P), k.push({
        fieldId: L.fieldId,
        label: E,
        matchSource: M,
        value: String(F).trim(),
        category: "reusable_personal"
      }));
    } else if (G.category === "context_dependent") {
      const P = Ua(E);
      P && !S.has(P) && (S.add(P), N.push({
        label: E,
        matchSource: M,
        reason: G.reason
      }));
    }
  }
  const v = m ? `${h}:${new URL(m).pathname}` : `${r}:${o}:${i}`;
  return {
    id: `app_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    stableKey: v,
    userId: String(e || ""),
    companyName: String(o || "").trim() || null,
    jobTitle: String(i || "").trim() || null,
    location: String(u || "").trim() || null,
    url: m || null,
    origin: h || null,
    domain: String(r || "").trim() || null,
    date: d,
    lastActivity: d,
    status: vl(f),
    coverLetterStatus: s,
    pendingQuestionsCount: Math.max(0, Number(p) || 0),
    resumeRef: a != null && a.originalFileName ? {
      fileName: String(a.originalFileName).slice(0, 120),
      uploadedAt: a.uploadedAt || null
    } : null,
    filledCount: I,
    skippedCount: C,
    reusableFields: k.slice(0, 25),
    contextDependentFields: N.slice(0, 15),
    workflow: b,
    source: b === me.AUTO_APPLY ? "auto_apply_agent" : "autofill_session"
  };
}
async function Ml(e, { workflow: t = me.FILL_ASSISTED, chromeApi: n = ei() } = {}) {
  var o;
  const r = ti(e, t);
  if (!r) return [];
  if (!((o = n == null ? void 0 : n.storage) != null && o.local))
    return [...Zo.get(r) || []];
  try {
    const i = await n.storage.local.get(r);
    return (Array.isArray(i == null ? void 0 : i[r]) ? i[r] : []).filter((f) => f && typeof f == "object" && f.id).sort((f, s) => Date.parse(s.date || 0) - Date.parse(f.date || 0));
  } catch {
    return [];
  }
}
async function ni(e, t, { workflow: n = (t == null ? void 0 : t.workflow) || me.FILL_ASSISTED, chromeApi: r = ei() } = {}) {
  var p;
  const o = ti(e, n);
  if (!o || !t || typeof t != "object")
    return [];
  const i = {
    ...t,
    workflow: n === me.AUTO_APPLY ? me.AUTO_APPLY : me.FILL_ASSISTED
  }, f = (await Ml(e, { workflow: n, chromeApi: r })).filter(
    (a) => !(i.stableKey && a.stableKey === i.stableKey)
  ), s = [i, ...f].slice(0, kl);
  if (Zo.set(o, s), (p = r == null ? void 0 : r.storage) != null && p.local)
    try {
      await r.storage.local.set({ [o]: s });
    } catch {
    }
  return s;
}
const Fl = Object.freeze([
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
function xl(e = "") {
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
  let n;
  try {
    n = new URL(t);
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
  if (n.protocol !== "http:" && n.protocol !== "https:")
    return {
      id: "browser_page",
      name: "Browser page",
      hostname: "",
      category: "browser_page",
      isJobSite: !1,
      isEmailSite: !1,
      skipFormScan: !0
    };
  const r = n.hostname.replace(/^www\./i, "").toLowerCase();
  if (r === "docs.google.com" && /\/forms\//i.test(n.pathname))
    return {
      id: "google_forms",
      name: "Google Forms",
      hostname: r,
      category: "form",
      isJobSite: !0,
      isEmailSite: !1,
      skipFormScan: !1
    };
  for (const o of Fl)
    if (o.pattern.test(r))
      return {
        id: o.id,
        name: o.name,
        hostname: r,
        category: o.category,
        isJobSite: o.isJobSite,
        isEmailSite: o.isEmailSite,
        skipFormScan: o.skipFormScan
      };
  return {
    id: "web",
    name: r,
    hostname: r,
    category: "web",
    isJobSite: !1,
    isEmailSite: !1,
    skipFormScan: !1
  };
}
const Gl = "content/contentScript.js";
function ri(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function jl(e) {
  return !!(e != null && e.scripting && typeof e.scripting.executeScript == "function");
}
function Bl(e) {
  var t, n, r;
  try {
    return ((r = (n = (t = e == null ? void 0 : e.runtime) == null ? void 0 : t.getManifest) == null ? void 0 : n.call(t)) == null ? void 0 : r.permissions) || [];
  } catch {
    return [];
  }
}
async function $l(e, t, n = ri()) {
  try {
    return { ok: !0, response: await n.tabs.sendMessage(e, t) };
  } catch (r) {
    return { ok: !1, error: r };
  }
}
async function Ze(e, { chromeApi: t = ri() } = {}) {
  var f, s, p, a;
  const n = await $l(e, { type: U.DETECTION_PING }, t);
  if (n.ok && ((f = n.response) != null && f.ok))
    return { ok: !0, via: "already_injected" };
  if (jl(t))
    try {
      return await t.scripting.executeScript({
        target: { tabId: e },
        files: [Gl]
      }), { ok: !0, via: "popup_scripting" };
    } catch (c) {
      const l = Io((c == null ? void 0 : c.message) || "");
      return {
        ok: !1,
        code: l.code,
        error: l.message
      };
    }
  if (t != null && t.runtime && typeof t.runtime.sendMessage == "function")
    try {
      const c = await t.runtime.sendMessage({
        type: U.DETECTION_INJECT,
        tabId: e
      });
      if (c != null && c.ok)
        return { ok: !0, via: "service_worker_scripting" };
      if (c != null && c.error)
        return { ok: !1, error: c.error, code: c.code };
    } catch {
    }
  const o = Bl(t).includes("scripting");
  let i = "";
  try {
    i = ((a = (p = (s = t == null ? void 0 : t.runtime) == null ? void 0 : s.getManifest) == null ? void 0 : p.call(s)) == null ? void 0 : a.version) || "";
  } catch {
    i = "";
  }
  const u = i ? ` (version ${i})` : "";
  return {
    ok: !1,
    code: "SCRIPTING_UNAVAILABLE",
    error: o ? "Chrome scripting API is unavailable in this context. Close this popup, reload Autofy at chrome://extensions, and reopen it." : `The "scripting" permission is not active yet. Click Reload (↻) on Autofy at chrome://extensions${u}.`
  };
}
const Yl = 120 * 1e3, Xe = /* @__PURE__ */ new Map();
let ht = "", Ra = !1;
function Vl() {
  var e, t;
  Ra || typeof chrome > "u" || !((t = (e = chrome.storage) == null ? void 0 : e.onChanged) != null && t.addListener) || (Ra = !0, chrome.storage.onChanged.addListener((n, r) => {
    var u, f, s, p, a, c, l, d;
    if (r !== "local" || !(n != null && n[Qe])) return;
    const o = String(((f = (u = n[Qe].oldValue) == null ? void 0 : u.user) == null ? void 0 : f.id) || ((p = (s = n[Qe].oldValue) == null ? void 0 : s.user) == null ? void 0 : p._id) || "").trim(), i = String(((c = (a = n[Qe].newValue) == null ? void 0 : a.user) == null ? void 0 : c.id) || ((d = (l = n[Qe].newValue) == null ? void 0 : l.user) == null ? void 0 : d._id) || "").trim();
    (!i || o && o !== i) && (Xe.clear(), ht = i);
  }));
}
async function Kl(e = "") {
  var n, r;
  Vl();
  const t = String(e || "").trim();
  if (t) return t;
  try {
    const o = await ae();
    return String(((n = o == null ? void 0 : o.user) == null ? void 0 : n.id) || ((r = o == null ? void 0 : o.user) == null ? void 0 : r._id) || "").trim();
  } catch {
    return "";
  }
}
async function ai({ forceRefresh: e = !1, userId: t = "" } = {}) {
  var i;
  const n = await Kl(t);
  if (!n)
    return ht && (Xe.clear(), ht = ""), null;
  ht && ht !== n && Xe.delete(ht), ht = n;
  const r = Date.now(), o = Xe.get(n);
  if (!e && o && r - o.cachedAtMs < Yl)
    return o.snapshot;
  try {
    const u = await cs();
    if (u != null && u.ok && u.data && Array.isArray(u.data.questions)) {
      const f = {
        questions: u.data.questions,
        answers: Array.isArray(u.data.answers) ? u.data.answers : [],
        links: Array.isArray(u.data.links) ? u.data.links : []
      };
      return Xe.set(n, { snapshot: f, cachedAtMs: r }), f;
    }
    if ((u == null ? void 0 : u.status) === 401 || (u == null ? void 0 : u.status) === 403)
      return Xe.delete(n), null;
  } catch {
  }
  return ((i = Xe.get(n)) == null ? void 0 : i.snapshot) || null;
}
function ql(e = "") {
  const t = String(e || "").trim();
  t ? Xe.delete(t) : Xe.clear();
}
function yn() {
  return typeof globalThis.chrome < "u" ? globalThis.chrome : void 0;
}
async function Wl(e) {
  const t = yn();
  if (!(t != null && t.tabs) || !e)
    return {
      ok: !1,
      error: "Active browser tab is unavailable for scanning."
    };
  const n = await Ze(e, { chromeApi: t });
  if (!n.ok)
    return n;
  try {
    const r = await t.tabs.sendMessage(e, {
      type: U.AUTOFILL_PREPARE_SCAN
    });
    return r != null && r.ok ? {
      ok: !0,
      result: r,
      observing: !!r.observing
    } : {
      ok: !1,
      error: (r == null ? void 0 : r.error) || "Could not scan the full application form."
    };
  } catch {
    return {
      ok: !1,
      error: "Lost connection to the page while scanning."
    };
  }
}
async function oi(e, t) {
  const n = yn();
  if (!(n != null && n.tabs) || !e)
    return {
      ok: !1,
      error: "Active browser tab is unavailable for autofill."
    };
  const r = await Ze(e, { chromeApi: n });
  if (!r.ok)
    return r;
  try {
    const o = await n.tabs.sendMessage(e, {
      type: U.AUTOFILL_EXECUTE,
      items: t
    });
    return o != null && o.ok ? {
      ok: !0,
      summary: o.summary,
      results: o.results || []
    } : {
      ok: !1,
      error: (o == null ? void 0 : o.error) || "Autofill could not be completed."
    };
  } catch {
    return {
      ok: !1,
      error: "Lost connection to the page. Rescan the page and try again."
    };
  }
}
async function ii(e, { fieldId: t, fileKind: n = "resume", fileName: r, mimeType: o = "application/pdf", base64Data: i }) {
  const u = yn();
  if (!(u != null && u.tabs) || !e || !t)
    return { ok: !1, manualFallback: !0, reason: "Active browser tab is unavailable for file upload." };
  const f = await Ze(e, { chromeApi: u });
  if (!f.ok)
    return { ok: !1, manualFallback: !0, reason: f.error || "Could not access the page to upload the file." };
  try {
    const s = await u.tabs.sendMessage(e, {
      type: U.AUTOFILL_UPLOAD_FILE,
      fieldId: t,
      fileKind: n,
      fileName: r,
      mimeType: o,
      base64Data: i
    });
    return s != null && s.ok ? s : {
      ok: !1,
      manualFallback: !0,
      fileName: (s == null ? void 0 : s.fileName) || r,
      reason: (s == null ? void 0 : s.reason) || "Automatic file upload was blocked. Please upload manually."
    };
  } catch {
    return {
      ok: !1,
      manualFallback: !0,
      fileName: r,
      reason: "Lost connection to the page while uploading the file. Please upload manually."
    };
  }
}
async function si(e, t) {
  const n = yn();
  if (!(n != null && n.tabs) || !e || !t)
    return { ok: !0, summary: { sectionsProcessed: 0, entriesAdded: 0, entriesFilled: 0, entriesFailed: 0 }, sections: [] };
  const r = await Ze(e, { chromeApi: n });
  if (!r.ok)
    return r;
  try {
    const o = await n.tabs.sendMessage(e, {
      type: U.AUTOFILL_FILL_REPEATABLE,
      profile: t
    });
    return o != null && o.ok ? o : {
      ok: !1,
      error: (o == null ? void 0 : o.error) || "Could not fill repeatable sections."
    };
  } catch {
    return {
      ok: !1,
      error: "Lost connection while adding repeatable entries."
    };
  }
}
async function Hl(e) {
  const t = yn();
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
function zl(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
async function Jl(e, t, { timeoutMs: n = 3500, chromeApi: r = zl() } = {}) {
  if (!(r != null && r.tabs) || !e)
    return { ok: !1, error: "Active browser tab is unavailable." };
  const o = await Ze(e, { chromeApi: r });
  if (!o.ok)
    return o;
  try {
    const i = await r.tabs.sendMessage(e, {
      type: U.MULTIPAGE_WAIT_TRANSITION,
      previousFingerprint: t,
      timeoutMs: n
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
const nr = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9]), lt = nr.length, kr = "autofy_cta_retry:", Lr = "autofy_blocker_watch:", ci = 3e4, Xl = 12e4;
function li(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function ui(e) {
  return `${kr}${String(e || "")}`;
}
function Ql(e = "") {
  const t = String(e || "");
  return t.startsWith(kr) ? { kind: "cta_retry", taskId: t.slice(kr.length) } : t.startsWith(Lr) ? { kind: "blocker_watch", taskId: t.slice(Lr.length) } : null;
}
function di(e) {
  return `${Lr}${String(e || "")}`;
}
function Pr({
  jobKey: e = "",
  phase: t = "retrying",
  attempt: n = 0,
  nowMs: r = Date.now()
} = {}) {
  return {
    phase: t,
    // 'idle' | 'retrying' | 'monitoring' | 'found' | 'exhausted_unavailable' | 'stopped'
    attempt: Math.max(0, Number(n) || 0),
    maxAttempts: lt,
    lastStrategy: "",
    nextDelaySec: nr[0],
    nextCheckAtMs: null,
    monitorChecks: 0,
    jobKey: String(e || "").slice(0, 300),
    startedAtMs: r,
    updatedAtMs: r
  };
}
function Zl(e = null, { strategy: t = "", nowMs: n = Date.now() } = {}) {
  const r = e && typeof e == "object" ? e : Pr({ nowMs: n }), o = (Number(r.attempt) || 0) + 1;
  if (o <= lt) {
    const f = nr[o - 1];
    return {
      ...r,
      phase: "retrying",
      attempt: o,
      maxAttempts: lt,
      lastStrategy: String(t || r.lastStrategy || "").slice(0, 80),
      nextDelaySec: f,
      nextCheckAtMs: n + f * 1e3,
      updatedAtMs: n
    };
  }
  const i = (Number(r.monitorChecks) || 0) + 1, u = Math.min(
    Xl,
    ci * Math.min(4, i)
  );
  return {
    ...r,
    phase: "monitoring",
    attempt: lt,
    maxAttempts: lt,
    lastStrategy: String(t || "comprehensive_monitor").slice(0, 80),
    nextDelaySec: Math.round(u / 1e3),
    nextCheckAtMs: n + u,
    monitorChecks: i,
    updatedAtMs: n
  };
}
async function Be(e, t, { chromeApi: n = li(), kind: r = "cta_retry" } = {}) {
  var i;
  if (!e || !((i = n == null ? void 0 : n.alarms) != null && i.create))
    return { ok: !1, supported: !1 };
  const o = r === "blocker_watch" ? di(e) : ui(e);
  try {
    typeof n.alarms.clear == "function" && await n.alarms.clear(o);
    const u = Math.max(1e3, Number(t) || ci), f = Math.max(0.5, u / 6e4);
    try {
      await n.alarms.create(o, { delayInMinutes: f });
    } catch {
      await n.alarms.create(o, { delayInMinutes: Math.max(1, f) });
    }
    return { ok: !0, supported: !0, alarmName: o, delayInMinutes: f };
  } catch {
    return { ok: !1, supported: !0 };
  }
}
async function Ee(e, { chromeApi: t = li() } = {}) {
  var r;
  if (!e || !((r = t == null ? void 0 : t.alarms) != null && r.clear))
    return !1;
  let n = !1;
  for (const o of [ui(e), di(e)])
    try {
      await t.alarms.clear(o) && (n = !0);
    } catch {
    }
  return n;
}
const Ur = "autofy_tasks_v1", eu = 80, tu = 336 * 60 * 60 * 1e3, nu = 300 * 1e3;
let Rr = {}, Da = Promise.resolve();
const rr = /* @__PURE__ */ new Set(), Hr = /* @__PURE__ */ new Set(), fn = /* @__PURE__ */ new Set(), ru = 1200, Ft = /* @__PURE__ */ new Map(), sn = /* @__PURE__ */ new Map();
let va = 0;
function mn(e) {
  const t = Da.then(e, e);
  return Da = t.catch(() => {
  }), t;
}
function Ce(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function ar(e = "task") {
  return `${e}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function xn(e = {}, t = Date.now()) {
  const n = Object.entries(e || {}).filter(([, o]) => {
    if (!o || typeof o != "object" || !o.taskId) return !1;
    const i = Number(o.updatedAtMs || Date.parse(o.updatedAt || ""));
    return Number.isNaN(i) || o.status === R.RUNNING || o.status === R.WAITING || o.status === R.PAUSED ? !0 : t - i <= tu;
  });
  n.sort(
    (o, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(o[1].updatedAtMs || Date.parse(o[1].updatedAt || 0))
  );
  const r = {};
  for (const [o, i] of n.slice(0, eu))
    r[o] = i;
  return r;
}
async function et(e = Ce()) {
  var n;
  const t = (n = e == null ? void 0 : e.storage) == null ? void 0 : n.local;
  if (!t || typeof t.get != "function")
    return xn(Rr);
  try {
    const r = await t.get(Ur);
    return xn((r == null ? void 0 : r[Ur]) || {});
  } catch {
    return xn(Rr);
  }
}
async function $t(e, t = Ce()) {
  var o;
  const n = xn(e);
  Rr = n;
  const r = (o = t == null ? void 0 : t.storage) == null ? void 0 : o.local;
  if (r && typeof r.set == "function")
    try {
      await r.set({ [Ur]: n });
    } catch {
    }
  return n;
}
function gn(e, t = Ce()) {
  var n;
  if ((n = t == null ? void 0 : t.runtime) != null && n.sendMessage)
    try {
      const r = t.runtime.sendMessage({
        type: U.TASK_UPDATED,
        taskId: (e == null ? void 0 : e.taskId) || null,
        task: e
      });
      r && typeof r.catch == "function" && r.catch(() => {
      });
    } catch {
    }
}
function au(e, { syncBackend: t = !1 } = {}) {
  var s, p, a, c, l, d, b, m, h, A, k, N, _, S, I, C, v, L, g, E, M, x;
  if (!t || !(e != null && e.taskId)) return;
  const n = {
    taskId: e.taskId,
    tabId: Number.isInteger(e.tabId) && e.tabId > 0 ? e.tabId : null,
    workflow: e.workflow || _e.AUTO_APPLY,
    mode: e.mode || "",
    portalId: String(e.portalId || "").slice(0, 80),
    portalName: String(e.portalName || "").slice(0, 120),
    status: e.status || R.RUNNING,
    stage: String(e.stage || "idle").slice(0, 80),
    stageMessage: String(e.message || e.stageMessage || "").slice(0, 500),
    progress: {
      current: Math.max(0, Number((s = e.progress) == null ? void 0 : s.current) || 0),
      total: Math.max(0, Number((p = e.progress) == null ? void 0 : p.total) || 0),
      filledCount: Math.max(0, Number((a = e.progress) == null ? void 0 : a.filledCount) || 0),
      stepsCompleted: Math.max(0, Number((c = e.progress) == null ? void 0 : c.stepsCompleted) || 0),
      submittedCount: Math.max(0, Number((l = e.progress) == null ? void 0 : l.submittedCount) || 0),
      targetLimit: ((d = e.progress) == null ? void 0 : d.targetLimit) === null || ((b = e.progress) == null ? void 0 : b.targetLimit) === void 0 ? null : Math.max(1, Number(e.progress.targetLimit)),
      unlimited: !!((m = e.progress) != null && m.unlimited)
    },
    jobContext: {
      jobId: String(((h = e.jobContext) == null ? void 0 : h.jobId) || ((A = e.jobContext) == null ? void 0 : A.id) || "").slice(0, 320),
      title: String(((k = e.jobContext) == null ? void 0 : k.title) || "").slice(0, 220),
      company: String(((N = e.jobContext) == null ? void 0 : N.company) || "").slice(0, 180),
      location: String(((_ = e.jobContext) == null ? void 0 : _.location) || "").slice(0, 180),
      url: String(((S = e.jobContext) == null ? void 0 : S.url) || "").slice(0, 900)
    },
    pauseReason: String(e.pauseReason || "").slice(0, 200),
    error: String(e.error || "").slice(0, 500),
    recovery: {
      stepFingerprint: String(((I = e.recovery) == null ? void 0 : I.stepFingerprint) || "").slice(0, 180),
      entryHops: Math.max(0, Number((C = e.recovery) == null ? void 0 : C.entryHops) || 0),
      lastUrl: String(((v = e.recovery) == null ? void 0 : v.lastUrl) || "").slice(0, 900),
      actionSignatures: Array.isArray((L = e.recovery) == null ? void 0 : L.actionSignatures) ? e.recovery.actionSignatures.slice(-40) : []
    },
    ...(g = e.submissionEvidence) != null && g.confirmed ? {
      submissionEvidence: {
        confirmed: !0,
        confirmationText: String(e.submissionEvidence.confirmationText || "").slice(0, 300),
        confirmedAt: e.submissionEvidence.confirmedAt || (/* @__PURE__ */ new Date()).toISOString(),
        url: String(e.submissionEvidence.url || ((E = e.jobContext) == null ? void 0 : E.url) || "").slice(0, 900)
      }
    } : {}
  }, r = JSON.stringify({
    status: n.status,
    stage: n.stage,
    stageMessage: n.stageMessage,
    current: n.progress.current,
    filledCount: n.progress.filledCount,
    submittedCount: n.progress.submittedCount,
    confirmed: !!((M = n.submissionEvidence) != null && M.confirmed),
    url: n.jobContext.url
  }), o = !!((x = n.submissionEvidence) != null && x.confirmed) || n.status === R.SUBMITTED || n.status === R.FAILED || n.status === R.STOPPED || n.status === R.PAUSED || n.status === R.COMPLETED;
  if (!o && sn.get(n.taskId) === r)
    return;
  const i = (F) => {
    const G = Ft.get(F);
    G && (Ft.delete(F), G.timer && clearTimeout(G.timer), !(Date.now() < va) && (sn.set(F, G.signature), Promise.resolve().then(() => ls(G.payload)).then((P) => {
      if (P && !P.ok && P.status === 429) {
        const j = Math.min(60, Math.max(5, Number(P.retryAfterSeconds) || 15));
        va = Date.now() + j * 1e3, sn.delete(F);
      }
    }).catch(() => {
      sn.delete(F);
    })));
  }, u = Ft.get(n.taskId);
  u != null && u.timer && clearTimeout(u.timer);
  const f = o ? null : setTimeout(() => i(n.taskId), ru);
  Ft.set(n.taskId, { payload: n, signature: r, timer: f }), o && i(n.taskId);
}
function ou({
  taskId: e = ar("task"),
  userId: t = "",
  tabId: n = null,
  parentTaskId: r = null,
  workflow: o = _e.AUTO_APPLY,
  mode: i = "",
  portalId: u = "",
  portalName: f = "",
  status: s = R.RUNNING,
  stage: p = "idle",
  message: a = "",
  jobContext: c = null,
  progress: l = {},
  recovery: d = {},
  allowAiAnswers: b = !1,
  selectedPortalIds: m = null,
  nowMs: h = Date.now()
} = {}) {
  const A = new Date(h).toISOString();
  return {
    taskId: e,
    userId: String(t || ""),
    tabId: Number.isInteger(n) && n > 0 ? n : null,
    parentTaskId: r || null,
    workflow: o,
    mode: i || "",
    portalId: u || "",
    portalName: f || "",
    status: s,
    stage: p,
    message: a,
    allowAiAnswers: !!b,
    ...Array.isArray(m) ? { selectedPortalIds: [...m] } : {},
    jobContext: c ? {
      jobId: String(c.jobId || c.id || ""),
      title: String(c.title || c.jobTitle || ""),
      company: String(c.company || c.companyName || ""),
      location: String(c.location || ""),
      url: String(c.url || c.sourceUrl || ""),
      jobDescription: String(c.jobDescription || c.descriptionExcerpt || "").slice(0, 12e3)
    } : null,
    progress: {
      current: Number(l.current) || 0,
      total: Number(l.total) || 0,
      filledCount: Number(l.filledCount) || 0,
      stepsCompleted: Number(l.stepsCompleted) || 0,
      submittedCount: Number(l.submittedCount) || 0,
      targetLimit: l.targetLimit === null || l.targetLimit === void 0 ? null : Number(l.targetLimit),
      unlimited: !!l.unlimited
    },
    pauseReason: "",
    error: "",
    aiDecisions: [],
    manualItems: [],
    recovery: {
      stepFingerprint: String(d.stepFingerprint || ""),
      entryHops: Number(d.entryHops) || 0,
      lastUrl: String(d.lastUrl || (c == null ? void 0 : c.url) || ""),
      actionSignatures: Array.isArray(d.actionSignatures) ? d.actionSignatures.slice(-40) : [],
      clickedNextFingerprints: Array.isArray(d.clickedNextFingerprints) ? d.clickedNextFingerprints.slice(-40) : [],
      processedJobUrls: Array.isArray(d.processedJobUrls) ? d.processedJobUrls.slice(-100) : [],
      childTabIds: Array.isArray(d.childTabIds) ? d.childTabIds.filter((k) => Number.isInteger(k) && k > 0).slice(-10) : [],
      ctaRetry: d.ctaRetry && typeof d.ctaRetry == "object" ? d.ctaRetry : null
    },
    submissionEvidence: {
      confirmed: !1,
      confirmationText: "",
      confirmedAt: null,
      url: ""
    },
    createdAt: A,
    updatedAt: A,
    updatedAtMs: h
  };
}
function zr(e) {
  return !e || fn.has(e) ? !1 : (fn.add(e), !0);
}
function Jr(e) {
  fn.delete(e);
}
function iu(e) {
  return fn.has(e);
}
function su(e) {
  e && rr.add(e);
}
function fi(e) {
  e && (Hr.add(e), rr.delete(e));
}
function cu(e) {
  rr.delete(e), Hr.delete(e);
}
function dt(e) {
  return e ? Hr.has(e) ? "stopped" : rr.has(e) ? "paused" : null : null;
}
async function He(e, { userId: t = "", chromeApi: n = Ce() } = {}) {
  if (!e) return null;
  const o = (await et(n))[e] || null;
  return !o || t && o.userId && o.userId !== String(t) ? null : o;
}
function Xr(e = "") {
  return e === R.RUNNING || e === R.WAITING || e === R.PAUSED;
}
async function qn({ userId: e = "", workflow: t = "", status: n = "", tabId: r = null, activeOnly: o = !1 } = {}, { chromeApi: i = Ce() } = {}) {
  const u = await et(i);
  let f = Object.values(u);
  return e && (f = f.filter((s) => s.userId === String(e))), t && (f = f.filter((s) => s.workflow === t)), n && (f = f.filter((s) => s.status === n)), o && (f = f.filter((s) => Xr(s.status))), Number.isInteger(r) && (f = f.filter((s) => s.tabId === r)), f.sort((s, p) => Number(p.updatedAtMs || 0) - Number(s.updatedAtMs || 0)), f;
}
async function Wn(e, { userId: t = "", chromeApi: n = Ce() } = {}) {
  if (!e) return !1;
  const r = await mn(async () => {
    const o = await et(n), i = o[e];
    if (!i || t && i.userId && i.userId !== String(t))
      return !1;
    delete o[e];
    const u = Ft.get(e);
    return u != null && u.timer && clearTimeout(u.timer), Ft.delete(e), sn.delete(e), await $t(o, n), !0;
  });
  return r && (Ee(e, { chromeApi: n }).catch(() => {
  }), gn(null, n)), r;
}
async function lu({
  userId: e = "",
  workflow: t = "",
  chromeApi: n = Ce()
} = {}) {
  const r = await mn(async () => {
    const o = await et(n);
    let i = 0;
    for (const [u, f] of Object.entries(o))
      e && f.userId && f.userId !== String(e) || t && f.workflow !== t || Xr(f.status) || (delete o[u], i += 1);
    return i > 0 && await $t(o, n), i;
  });
  return r > 0 && gn(null, n), { removedCount: r };
}
async function Qr(e, { chromeApi: t = Ce() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const n = await et(t), r = Object.values(n).filter(
    (o) => {
      var i;
      return o.tabId === e || Array.isArray((i = o.recovery) == null ? void 0 : i.childTabIds) && o.recovery.childTabIds.includes(e);
    }
  ).sort((o, i) => Number(i.updatedAtMs || 0) - Number(o.updatedAtMs || 0));
  return r.find(
    (o) => o.status === R.RUNNING || o.status === R.WAITING || o.status === R.PAUSED
  ) || r[0] || null;
}
async function pi(e, t, { chromeApi: n = Ce(), nowMs: r = Date.now() } = {}) {
  return !e || !Number.isInteger(t) || t <= 0 ? null : mn(async () => {
    var p;
    const o = await et(n), i = o[e];
    if (!i) return null;
    const u = Array.isArray((p = i.recovery) == null ? void 0 : p.childTabIds) ? i.recovery.childTabIds : [], f = Array.from(/* @__PURE__ */ new Set([...u, t])).slice(-10), s = {
      ...i,
      recovery: {
        ...i.recovery || {},
        childTabIds: f
      },
      updatedAtMs: r,
      updatedAt: new Date(r).toISOString()
    };
    return o[e] = s, await $t(o, n), s;
  });
}
async function Et(e, { chromeApi: t = Ce(), nowMs: n = Date.now(), broadcast: r = !0, syncBackend: o = !1 } = {}) {
  if (!(e != null && e.taskId)) return null;
  const i = await mn(async () => {
    const u = await et(t), s = u[e.taskId] || null || ou({ ...e, nowMs: n }), p = {
      ...s.progress || {},
      ...e.progress || {}
    }, a = {
      ...s.recovery || {},
      ...e.recovery || {}
    }, c = e.jobContext === void 0 ? s.jobContext : e.jobContext ? { ...s.jobContext || {}, ...e.jobContext } : null, l = e.submissionEvidence ? { ...s.submissionEvidence || {}, ...e.submissionEvidence } : s.submissionEvidence;
    let d = e.status !== void 0 ? e.status : s.status;
    d === R.SUBMITTED && !(l != null && l.confirmed) && (d = R.WAITING);
    const b = {
      ...s,
      ...e,
      status: d,
      progress: p,
      recovery: a,
      jobContext: c,
      submissionEvidence: l,
      updatedAtMs: n,
      updatedAt: new Date(n).toISOString()
    };
    return u[b.taskId] = b, await $t(u, t), b;
  });
  return r && gn(i, t), o && au(i, { syncBackend: !0 }), i;
}
function jt(e, t, n = Ce()) {
  var o, i;
  if (!((o = n == null ? void 0 : n.tabs) != null && o.sendMessage) || !e) return;
  const r = /* @__PURE__ */ new Set();
  Number.isInteger(e.tabId) && e.tabId > 0 && r.add(e.tabId);
  for (const u of ((i = e.recovery) == null ? void 0 : i.childTabIds) || [])
    Number.isInteger(u) && u > 0 && r.add(u);
  for (const u of r)
    try {
      const f = n.tabs.sendMessage(u, t);
      f && typeof f.catch == "function" && f.catch(() => {
      });
    } catch {
    }
}
async function bi(e, { userId: t = "", reason: n = "Paused by user.", chromeApi: r = Ce(), syncBackend: o = !1 } = {}) {
  var s, p, a, c, l;
  const i = await He(e, { userId: t, chromeApi: r });
  if (!i) return null;
  if (su(e), await Ee(e, { chromeApi: r }), jt(i, { type: U.AGENT_STOP_CTA_WATCH }, r), i.status === R.SUBMITTED || i.status === R.STOPPED || i.status === R.COMPLETED)
    return i;
  const u = (s = i.recovery) != null && s.ctaRetry ? { ...i.recovery.ctaRetry, phase: "paused", nextCheckAtMs: null } : null, f = await Et(
    {
      taskId: e,
      status: R.PAUSED,
      stage: "paused",
      pauseReason: n,
      message: n,
      ...u ? { recovery: { ctaRetry: u } } : {}
    },
    { chromeApi: r, syncBackend: o }
  );
  return jt(
    f,
    {
      type: U.AGENT_TAB_PROGRESS_UPDATE,
      payload: {
        taskId: e,
        stage: "paused",
        message: n,
        jobTitle: ((p = f.jobContext) == null ? void 0 : p.title) || "",
        company: ((a = f.jobContext) == null ? void 0 : a.company) || "",
        jobUrl: ((c = f.jobContext) == null ? void 0 : c.url) || "",
        filledCount: ((l = f.progress) == null ? void 0 : l.filledCount) || 0,
        completedSteps: []
      }
    },
    r
  ), o && Promise.resolve().then(
    () => _r(e, {
      status: R.PAUSED,
      stage: "paused",
      stageMessage: n,
      pauseReason: n
    })
  ).catch(() => {
  }), f;
}
async function br(e, {
  userId: t = "",
  reason: n = "Stopped by user.",
  chromeApi: r = Ce(),
  syncBackend: o = !1,
  removeOnStop: i = !1
} = {}) {
  var p;
  const u = await He(e, { userId: t, chromeApi: r });
  if (!u) return null;
  if (fi(e), await Ee(e, { chromeApi: r }), jt(u, { type: U.AGENT_STOP_CTA_WATCH }, r), jt(
    u,
    { type: U.AGENT_TAB_PROGRESS_UPDATE, hide: !0, payload: { taskId: e, stage: "stopped" } },
    r
  ), u.status === R.SUBMITTED)
    return i && await Wn(e, { userId: t, chromeApi: r }), u;
  const f = (p = u.recovery) != null && p.ctaRetry ? { ...u.recovery.ctaRetry, phase: "stopped", nextCheckAtMs: null } : null;
  if (i)
    return await Wn(e, { userId: t, chromeApi: r }), o && Promise.resolve().then(
      () => _r(e, {
        status: R.STOPPED,
        stage: "stopped",
        stageMessage: n
      })
    ).catch(() => {
    }), {
      ...u,
      status: R.STOPPED,
      stage: "stopped",
      pauseReason: "",
      message: n,
      ...f ? { recovery: { ...u.recovery || {}, ctaRetry: f } } : {}
    };
  const s = await Et(
    {
      taskId: e,
      status: R.STOPPED,
      stage: "stopped",
      pauseReason: "",
      message: n,
      ...f ? { recovery: { ctaRetry: f } } : {}
    },
    { chromeApi: r, syncBackend: o }
  );
  return o && Promise.resolve().then(
    () => _r(e, {
      status: R.STOPPED,
      stage: "stopped",
      stageMessage: n
    })
  ).catch(() => {
  }), s;
}
async function uu({
  userId: e = "",
  workflow: t = "",
  chromeApi: n = Ce(),
  syncBackend: r = !1,
  removeOnStop: o = !1
} = {}) {
  const i = await mn(async () => {
    var a;
    const u = await et(n), f = Date.now(), s = new Date(f).toISOString();
    let p = 0;
    for (const [c, l] of Object.entries(u))
      e && l.userId !== String(e) || t && l.workflow !== t || (Xr(l.status) ? (fi(l.taskId), Ee(l.taskId, { chromeApi: n }).catch(() => {
      }), jt(l, { type: U.AGENT_STOP_CTA_WATCH }, n), jt(
        l,
        { type: U.AGENT_TAB_PROGRESS_UPDATE, hide: !0, payload: { taskId: l.taskId, stage: "stopped" } },
        n
      ), o ? delete u[c] : (l.status = R.STOPPED, l.stage = "stopped", l.message = "Stopped by user (Stop All).", l.pauseReason = "", (a = l.recovery) != null && a.ctaRetry && (l.recovery.ctaRetry = { ...l.recovery.ctaRetry, phase: "stopped", nextCheckAtMs: null }), l.updatedAtMs = f, l.updatedAt = s), p += 1) : o && delete u[c]);
    return await $t(u, n), p;
  });
  return gn(null, n), r && Promise.resolve().then(() => us()).catch(() => {
  }), { stoppedCount: i };
}
async function du({
  chromeApi: e = Ce(),
  nowMs: t = Date.now()
} = {}) {
  var o, i, u, f, s, p, a, c;
  const n = await et(e);
  let r = 0;
  for (const l of Object.values(n)) {
    const d = t - Number(l.updatedAtMs || 0) >= nu, b = l.stage === "monitoring_page" || l.stage === "searching_cta" || ((i = (o = l.recovery) == null ? void 0 : o.ctaRetry) == null ? void 0 : i.phase) === "monitoring" || ((f = (u = l.recovery) == null ? void 0 : u.ctaRetry) == null ? void 0 : f.phase) === "retrying";
    if (l.status === R.RUNNING && (!fn.has(l.taskId) || d)) {
      if (b) {
        l.message = ((p = (s = l.recovery) == null ? void 0 : s.ctaRetry) == null ? void 0 : p.phase) === "monitoring" ? "Monitoring page changes for application CTA..." : `Searching for application CTA (Attempt ${((c = (a = l.recovery) == null ? void 0 : a.ctaRetry) == null ? void 0 : c.attempt) || 1} of 9)...`, l.updatedAtMs = t, l.updatedAt = new Date(t).toISOString(), r += 1;
        continue;
      }
      l.status = R.PAUSED, l.stage = "paused", l.pauseReason = "worker_restarted", l.message = "Paused safely after background restart. Click Resume to continue.", l.updatedAtMs = t, l.updatedAt = new Date(t).toISOString(), r += 1;
    }
  }
  return r > 0 && (await $t(n, e), gn(null, e)), { recovered: r };
}
async function yi(e, { chromeApi: t = Ce(), sinceMs: n = 0, parentTaskId: r = null } = {}) {
  var u, f;
  const o = await qn({ userId: e }, { chromeApi: t }), i = /* @__PURE__ */ new Set();
  for (const s of o) {
    if (!((u = s.submissionEvidence) != null && u.confirmed) || r && s.parentTaskId !== r && s.taskId !== r) continue;
    if (n > 0) {
      const c = Date.parse(s.submissionEvidence.confirmedAt || s.updatedAt || "");
      if (Number.isFinite(c) && c < n) continue;
    }
    const p = s.submissionEvidence.url || ((f = s.jobContext) == null ? void 0 : f.url) || s.taskId, a = String(p).split("#")[0].split("?")[0].toLowerCase();
    i.add(a);
  }
  return i.size;
}
const Dr = "autofy_ats_patterns_v1", fu = 60, Ma = 10, pu = /[@]|(?:\+?\d[\d\s()-]{6,}\d)|(?:https?:\/\/)|(?:bearer\s+)|(?:password|secret|token|ssn|aadhaar|pan\b)/i;
function bu(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function yu(e = "", t = "") {
  if (e)
    try {
      const r = new URL(String(e)).hostname.toLowerCase().replace(/^www\./, "");
      if (r && r.length <= 120) return r;
    } catch {
    }
  return String(t || "").toLowerCase().replace(/[^a-z0-9_.-]+/g, "").slice(0, 60) || "";
}
function mu(e = "") {
  const t = String(e || "").replace(/\s+/g, " ").trim();
  return !t || t.length < 2 || t.length > 60 || pu.test(t) ? "" : t;
}
function Un(e = [], t = "") {
  const n = mu(t);
  if (!n) return Array.isArray(e) ? e.slice(0, Ma) : [];
  const r = [n], o = n.toLowerCase();
  for (const i of Array.isArray(e) ? e : [])
    if (String(i || "").toLowerCase() !== o && (r.push(i), r.length >= Ma))
      break;
  return r;
}
async function gu(e) {
  var t, n;
  if (!((n = (t = e == null ? void 0 : e.storage) == null ? void 0 : t.local) != null && n.get)) return {};
  try {
    const r = await e.storage.local.get(Dr), o = r == null ? void 0 : r[Dr];
    return o && typeof o == "object" ? o : {};
  } catch {
    return {};
  }
}
async function _u(e, t) {
  var n, r;
  if ((r = (n = t == null ? void 0 : t.storage) == null ? void 0 : n.local) != null && r.set)
    try {
      const o = Object.entries(e || {}).sort((i, u) => {
        var f, s;
        return Number(((f = u[1]) == null ? void 0 : f.updatedAtMs) || 0) - Number(((s = i[1]) == null ? void 0 : s.updatedAtMs) || 0);
      }).slice(0, fu);
      await t.storage.local.set({ [Dr]: Object.fromEntries(o) });
    } catch {
    }
}
async function Fa({
  url: e = "",
  adapterName: t = "",
  ctaLabel: n = "",
  nextLabel: r = "",
  submitLabel: o = "",
  confirmationPhrase: i = "",
  failedStrategy: u = "",
  fieldsFilledCount: f = 0,
  success: s = !1
} = {}, { chromeApi: p = bu(), nowMs: a = Date.now() } = {}) {
  const c = yu(e, t);
  if (!c) return null;
  const l = await gu(p), d = l[c] || {
    adapterName: String(t || "").slice(0, 40),
    successfulCtaLabels: [],
    successfulNextLabels: [],
    successfulSubmitLabels: [],
    confirmationPhrases: [],
    failedStrategies: {},
    successCount: 0,
    failCount: 0,
    avgFieldsFilled: 0
  }, b = d.successCount + (s ? 1 : 0), m = d.failCount + (s ? 0 : 1), h = Math.max(0, Number(f) || 0), A = s && h > 0 ? Math.round((d.avgFieldsFilled * d.successCount + h) / Math.max(1, b)) : d.avgFieldsFilled, k = { ...d.failedStrategies || {} };
  if (u) {
    const _ = String(u).replace(/[^a-z0-9_]+/gi, "").slice(0, 40);
    _ && (k[_] = (Number(k[_]) || 0) + 1);
  }
  const N = {
    host: c,
    adapterName: String(t || d.adapterName || "").slice(0, 40),
    successfulCtaLabels: s ? Un(d.successfulCtaLabels, n) : d.successfulCtaLabels,
    successfulNextLabels: Un(d.successfulNextLabels, r),
    successfulSubmitLabels: s ? Un(d.successfulSubmitLabels, o) : d.successfulSubmitLabels,
    confirmationPhrases: s ? Un(d.confirmationPhrases, i) : d.confirmationPhrases,
    failedStrategies: k,
    successCount: b,
    failCount: m,
    avgFieldsFilled: A,
    updatedAtMs: a
  };
  return l[c] = N, await _u(l, p), N;
}
const hu = /tabs\s+cannot\s+be\s+edited\s+right\s+now|user\s+may\s+be\s+dragging\s+a\s+tab|no\s+current\s+window|tab\s+strip\s+is\s+locked/i, Su = /\/(?:help|support|faq|faqs|career-?guide|career-?guidance|career-?advice|salary-?guide|salaries|blog|blogs|articles?|news|events?|about(?:-us)?|contact(?:-us)?|privacy(?:-policy)?|terms(?:-of-use|-and-conditions)?|cookies?|login|signin|sign-in|signup|sign-up|register|auth|account|settings|preferences|pricing|plans|for-employers|employers|recruiters|company-reviews|reviews)\b/i, Tu = /^(?:career\s+guid(?:e|ance)|career\s+advice|salary\s+guide|indeed\s+help|help\s+cent(?:er|re)|support|how\s+to\s+(?:write|build|prepare|apply)|resume\s+tips?|interview\s+tips?|blog|articles?|jobs?|careers?|openings?|apply|view\s+all|see\s+all|back|home|next|previous|login|sign\s*in|sign\s*up|register|forgot\s+password|privacy\s+policy|terms\s+(?:and|&)\s+conditions|contact\s+us|about\s+us|cookie\s+policy|employer\s+dashboard|post\s+a\s+job)$/i, Au = /\/(?:jobs\/search|jobs\?|search\b|internships\/keywords-)|[?&](?:q|query|k|keywords|searchTerm)=/i, mi = ["jk", "currentJobId", "jobId", "job_id", "gh_jid", "reqId", "id"];
function wu(e) {
  return new Promise((t) => setTimeout(t, e));
}
function Eu(e) {
  const t = String((e == null ? void 0 : e.message) || e || "");
  return hu.test(t);
}
async function gi(e, { maxAttempts: t = 5, baseDelayMs: n = 250, sleepFn: r = wu } = {}) {
  let o = null;
  for (let i = 1; i <= t; i += 1)
    try {
      return await e();
    } catch (u) {
      if (o = u, !Eu(u) || i === t)
        throw u;
      await r(n * i);
    }
  throw o;
}
async function _i(e, t, n) {
  var r;
  if (!((r = e == null ? void 0 : e.tabs) != null && r.create))
    throw new Error("Browser tab creation is unavailable.");
  return gi(() => e.tabs.create(t), n);
}
async function Rn(e, t, n, r) {
  var o;
  if (!((o = e == null ? void 0 : e.tabs) != null && o.update))
    throw new Error("Browser tab updates are unavailable.");
  return gi(() => e.tabs.update(t, n), r);
}
function Hn({ url: e = "", title: t = "", allowSearchListing: n = !1 } = {}) {
  const r = String(t || "").replace(/\s+/g, " ").trim();
  if (r && Tu.test(r) || /\b(?:career\s+guid(?:e|ance)|indeed\s+help|help\s+cent(?:er|re)|salary\s+guide|privacy\s+policy|terms\s+of\s+service|terms\s+and\s+conditions|resume\s+builder)\b/i.test(r))
    return !0;
  if (!e) return !1;
  let o;
  try {
    o = new URL(e);
  } catch {
    return !0;
  }
  if (o.protocol !== "http:" && o.protocol !== "https:") return !0;
  const i = o.pathname.toLowerCase(), u = mi.some((f) => {
    const s = o.searchParams.get(f);
    return !!(s && String(s).trim().length >= 3);
  });
  return !!(Su.test(i) && !/\/apply\b|\/viewjob\b|\/jobs\/view\//i.test(i) || (i === "/" || /^\/[a-z]{2}(?:-[a-z]{2})?\/?$/i.test(i)) && !u || !n && Au.test(o.pathname + o.search) && !u);
}
function or({ url: e = "", company: t = "", title: n = "" } = {}) {
  const r = String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(), o = String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (e)
    try {
      const i = new URL(e), u = i.hostname.toLowerCase().replace(/^www\./, ""), f = i.pathname.toLowerCase().replace(/\/+$/, "") || "/", s = [];
      for (const p of mi) {
        const a = i.searchParams.get(p);
        a && s.push(`${p}=${String(a).trim().toLowerCase()}`);
      }
      if (s.length > 0)
        return `url:${u}${f}?${s.sort().join("&")}`;
      if (f !== "/" && f.length > 2)
        return `url:${u}${f}`;
    } catch {
    }
  return r && o ? `job:${r}::${o}` : String(e || `${r}::${o}`).split("#")[0].split("?")[0].trim().toLowerCase();
}
const Iu = "autofy_applied_jobs_v1:", Nu = 200, Gn = /* @__PURE__ */ new Map();
function hi(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Si(e) {
  const t = String(e || "").trim();
  return t ? `${Iu}${t}` : null;
}
function Ti(e = [], t = Date.now()) {
  return Array.isArray(e) ? e.filter((n) => {
    if (!n || n.status !== "submitted_confirmed") return !1;
    const r = Number(n.expiresAtMs || Date.parse(n.expiresAt || ""));
    if (!Number.isFinite(r)) {
      const o = Date.parse(n.appliedAt || "");
      return Number.isFinite(o) ? o + uo > t : !1;
    }
    return r > t;
  }).sort((n, r) => (Date.parse(r.appliedAt || "") || 0) - (Date.parse(n.appliedAt || "") || 0)).slice(0, Nu) : [];
}
async function Ai(e, { chromeApi: t = hi(), nowMs: n = Date.now() } = {}) {
  var u, f, s, p;
  const r = Si(e);
  if (!r) return [];
  let o = [];
  if ((f = (u = t == null ? void 0 : t.storage) == null ? void 0 : u.local) != null && f.get)
    try {
      const a = await t.storage.local.get(r);
      o = Array.isArray(a == null ? void 0 : a[r]) ? a[r] : [];
    } catch {
      o = Gn.get(r) || [];
    }
  else
    o = Gn.get(r) || [];
  const i = Ti(o, n);
  if (i.length !== o.length && ((p = (s = t == null ? void 0 : t.storage) == null ? void 0 : s.local) != null && p.set))
    try {
      await t.storage.local.set({ [r]: i });
    } catch {
    }
  return Gn.set(r, i), i;
}
async function zn(e, { url: t = "", company: n = "", title: r = "" } = {}, o = {}) {
  const i = or({ url: t, company: n, title: r });
  return i ? (await Ai(e, o)).some((f) => f.jobKey === i) : !1;
}
async function Ou(e, {
  jobTitle: t = "",
  companyName: n = "",
  portal: r = "",
  jobUrl: o = "",
  confirmationText: i = "",
  confirmed: u = !1,
  appliedAt: f = (/* @__PURE__ */ new Date()).toISOString()
} = {}, { chromeApi: s = hi(), syncBackend: p = !1 } = {}) {
  var A, k;
  if (!u)
    return { ok: !1, error: "Only confirmed submissions can be added to Applied Jobs." };
  const a = Si(e);
  if (!a)
    return { ok: !1, error: "Missing user identifier." };
  const c = or({ url: o, company: n, title: t });
  if (!c)
    return { ok: !1, error: "Missing canonical job identifier." };
  const l = Date.parse(f) || Date.now(), d = l + uo, b = {
    id: `applied_${l}_${Math.random().toString(36).slice(2, 7)}`,
    jobKey: c,
    jobTitle: String(t || "").trim().slice(0, 220),
    companyName: String(n || "").trim().slice(0, 180),
    portal: String(r || "").trim().slice(0, 120),
    jobUrl: String(o || "").trim().slice(0, 900),
    status: "submitted_confirmed",
    confirmationText: String(i || "").trim().slice(0, 300),
    appliedAt: new Date(l).toISOString(),
    expiresAt: new Date(d).toISOString(),
    expiresAtMs: d
  }, m = await Ai(e, { chromeApi: s, nowMs: Date.now() }), h = Ti([
    b,
    ...m.filter((N) => N.jobKey !== c)
  ]);
  if (Gn.set(a, h), (k = (A = s == null ? void 0 : s.storage) == null ? void 0 : A.local) != null && k.set)
    try {
      await s.storage.local.set({ [a]: h });
    } catch {
    }
  return p && Promise.resolve().then(
    () => ds({
      jobKey: c,
      jobTitle: b.jobTitle,
      companyName: b.companyName,
      portal: b.portal,
      jobUrl: b.jobUrl,
      confirmationText: b.confirmationText,
      confirmed: !0,
      appliedAt: b.appliedAt
    })
  ).catch(() => {
  }), { ok: !0, record: b };
}
const Cu = 8, ku = 3, Lu = 18e3;
function Jn(e) {
  return new Promise((t) => setTimeout(t, e));
}
function wi(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Pu(e) {
  switch (e) {
    case T.SUBMITTED:
      return R.SUBMITTED;
    case T.PAUSED:
      return R.PAUSED;
    case T.STOPPED:
      return R.STOPPED;
    case T.ERROR:
    case T.UNSUPPORTED:
    case T.JOB_UNAVAILABLE:
    case T.APPLICATION_BLOCKED:
      return R.FAILED;
    case T.WAITING_FOR_LOGIN:
    case T.WAITING_FOR_OTP:
    case T.WAITING_FOR_CAPTCHA:
    case T.WAITING_FOR_USER_INFO:
    case T.READY_FOR_REVIEW:
    case T.AWAITING_USER_SUBMISSION:
    case T.SUBMISSION_UNCONFIRMED:
      return R.WAITING;
    case T.SUBMITTING:
    case T.SEARCHING_CTA:
    case T.MONITORING_PAGE:
    case T.WAITING_FOR_PAGE_LOAD:
    case T.LISTING_DETECTED:
    case T.SELECTING_JOB:
    case T.OPENING_JOB_DETAILS:
    case T.INSPECTING_REQUIREMENTS:
    case T.OPENING_PORTAL:
    case T.FORM_DETECTED:
    default:
      return R.RUNNING;
  }
}
async function xa(e) {
  var t;
  if (!((t = e == null ? void 0 : e.tabs) != null && t.query)) return /* @__PURE__ */ new Set();
  try {
    const n = await e.tabs.query({});
    return new Set(n.map((r) => r == null ? void 0 : r.id).filter((r) => Number.isInteger(r) && r > 0));
  } catch {
    return /* @__PURE__ */ new Set();
  }
}
async function Ga(e, t, n, { timeoutMs: r = 2500, sleepFn: o = Jn } = {}) {
  var u;
  if (!((u = n == null ? void 0 : n.tabs) != null && u.query) || e.size === 0) return null;
  const i = Date.now() + r;
  for (; Date.now() < i; ) {
    try {
      const s = (await n.tabs.query({})).find(
        (p) => Number.isInteger(p == null ? void 0 : p.id) && p.id > 0 && !e.has(p.id) && (p.openerTabId === t || !Number.isInteger(p.openerTabId))
      );
      if (s != null && s.id) return s;
    } catch {
      return null;
    }
    await o(300);
  }
  return null;
}
async function Uu(e, { chromeApi: t, timeoutMs: n = Lu } = {}) {
  var o;
  if (!((o = t == null ? void 0 : t.tabs) != null && o.get)) return;
  const r = Date.now() + n;
  for (; Date.now() < r; ) {
    try {
      const i = await t.tabs.get(e);
      if ((i == null ? void 0 : i.status) === "complete" && /^https?:\/\//i.test(i.url || ""))
        return i;
    } catch {
      return null;
    }
    await Jn(350);
  }
  return null;
}
async function Ei(e, t, { chromeApi: n }) {
  const r = await Ze(e, { chromeApi: n });
  if (!r.ok)
    return { ok: !1, error: r.error || "Could not inspect this page." };
  try {
    return await n.tabs.sendMessage(e, t) || { ok: !1, error: "No response from page." };
  } catch {
    return { ok: !1, error: "Lost connection to the page. Click Resume to continue." };
  }
}
async function Ii({ taskId: e, tabId: t, userId: n = "" }, r = {}) {
  var l, d, b, m, h, A, k;
  const o = wi(r.chromeApi), i = r.sendTabMessage || ((N, _) => Ei(N, _, { chromeApi: o })), u = r.upsertTask || ((N) => Et(N, { chromeApi: o, syncBackend: !!r.syncBackend })), f = r.getTask || ((N) => He(N, { chromeApi: o }));
  if (!e || !Number.isInteger(t) || t <= 0)
    return { ok: !1, confirmed: !1 };
  const s = await f(e);
  if (!s || s.status === R.SUBMITTED)
    return { ok: !0, confirmed: !!((l = s == null ? void 0 : s.submissionEvidence) != null && l.confirmed), task: s };
  const p = await i(t, {
    type: U.AGENT_DETECT_SUBMISSION
  });
  if (!(p != null && p.ok) || !p.confirmed)
    return { ok: !0, confirmed: !1, task: s };
  const a = (/* @__PURE__ */ new Date()).toISOString(), c = await u({
    taskId: e,
    userId: n || s.userId || "",
    tabId: t,
    workflow: s.workflow || _e.AUTO_APPLY,
    status: R.SUBMITTED,
    stage: T.SUBMITTED,
    message: p.confirmationText ? `Submission confirmed: ${p.confirmationText}` : "Submission confirmed.",
    submissionEvidence: {
      confirmed: !0,
      confirmationText: String(p.confirmationText || "Submission confirmed").slice(0, 300),
      confirmedAt: a,
      url: String(p.url || ((d = s.jobContext) == null ? void 0 : d.url) || "").slice(0, 900)
    },
    progress: {
      ...s.progress || {},
      submittedCount: Math.max(1, Number((b = s.progress) == null ? void 0 : b.submittedCount) || 0)
    }
  });
  return (s.userId || n) && await ni(
    s.userId || n,
    Mt({
      userId: s.userId || n,
      workflow: me.AUTO_APPLY,
      url: p.url || ((m = s.jobContext) == null ? void 0 : m.url) || "",
      companyName: ((h = s.jobContext) == null ? void 0 : h.company) || "",
      jobTitle: ((A = s.jobContext) == null ? void 0 : A.title) || "",
      location: ((k = s.jobContext) == null ? void 0 : k.location) || "",
      status: Ue.SUBMITTED_BY_USER,
      plan: [],
      fillResults: []
    }),
    { workflow: me.AUTO_APPLY, chromeApi: o }
  ).catch(() => {
  }), { ok: !0, confirmed: !0, task: c };
}
async function Gt({
  userId: e,
  job: t = {},
  existingSession: n = null,
  existingTabId: r = null,
  originListingTabId: o = null,
  taskId: i = null,
  parentTaskId: u = null,
  mode: f = se.AUTONOMOUS,
  portalId: s = "",
  portalName: p = "",
  profile: a = null,
  resume: c = null,
  allowAiAnswers: l = !1,
  syncBackend: d = !1,
  removeCompletedOnSubmit: b = !1,
  onProgress: m = () => {
  },
  shouldStop: h = () => !1,
  getStopReason: A = () => T.STOPPED,
  startFromMonitor: k = !1
}, N = {}) {
  var Ie, J, Ne, Q, le, Pe, q, Ve, ue, Oe, Nt, Ot, nt, Yt, hn, Vt, ft, ze, Kt, Sn, Re, Ct, Se, kt, qt, Lt, Wt, Ht, Tn, An, zt, rt, at, H, de, cr, Jt, ra, aa, oa, ia, sa, ca, la, ua, da;
  const _ = wi(N.chromeApi), S = N.sendTabMessage || ((w, ee) => Ei(w, ee, { chromeApi: _ })), I = N.executeAutofill || oi, C = N.waitForStepTransition || Jl, v = N.fetchMemories || (async () => {
    var fe;
    const [w, ee] = await Promise.all([
      Do(e),
      ho(100)
    ]), te = ee != null && ee.ok && Array.isArray((fe = ee.data) == null ? void 0 : fe.items) ? ee.data.items : [];
    return [...w, ...te];
  }), L = N.generateAiAnswers || _o, g = N.loadPersonalLibrary || ai, E = N.requestDecision || ss, M = N.saveHistory || ((w) => ni(e, w, {
    workflow: me.AUTO_APPLY
  })), x = N.waitForTabReady || ((w) => Uu(w, { chromeApi: _ })), F = N.sleepFn || (async (w) => {
    const ee = Math.max(0, Number(w) || 0);
    if (ee <= 200) {
      await Jn(ee);
      return;
    }
    let te = 0;
    for (; te < ee; ) {
      if (dt(D) || h()) return;
      const fe = Math.min(100, ee - te);
      await Jn(fe), te += fe;
    }
  }), G = N.saveSession || ((w) => Il(w, { chromeApi: _ })), P = N.uploadResume === !1 ? null : N.uploadResume || (N.downloadOriginal || typeof ((Ie = _ == null ? void 0 : _.runtime) == null ? void 0 : Ie.id) == "string" ? qo : null), j = N.upsertTask || ((w) => Et(w, { chromeApi: _, syncBackend: d })), D = i || (n == null ? void 0 : n.taskId) || (n == null ? void 0 : n.id) || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, K = f === se.ASSISTED || (n == null ? void 0 : n.mode) === se.ASSISTED ? se.ASSISTED : se.AUTONOMOUS;
  let y = n ? {
    ...n,
    taskId: D,
    id: D,
    mode: K,
    portalId: s || n.portalId || "",
    portalName: p || n.portalName || "",
    workflow: me.AUTO_APPLY,
    aiDecisions: Array.isArray(n.aiDecisions) ? n.aiDecisions : [],
    filledValues: Array.isArray(n.filledValues) ? n.filledValues : [],
    actionSignatures: Array.isArray(n.actionSignatures) ? n.actionSignatures : []
  } : El({
    userId: e,
    job: t,
    tabId: Number.isInteger(r) ? r : null,
    taskId: D,
    mode: K,
    portalId: s
  });
  p && (y.portalName = p), zr(D);
  const O = async (w = {}) => {
    var $, Te, pt, bt, ge, Je, ot, Ke, wn, Xt, Ge;
    const ee = dt(D);
    if (ee === "stopped" && w.stage !== T.STOPPED || ee === "paused" && w.stage !== T.PAUSED)
      return y;
    y = { ...y, ...w, taskId: D, mode: K }, await G(y);
    const te = Pu(y.stage);
    await j({
      taskId: D,
      parentTaskId: u || null,
      userId: String(e || y.userId || ""),
      tabId: Number.isInteger(y.tabId) ? y.tabId : null,
      workflow: _e.AUTO_APPLY,
      mode: K,
      portalId: y.portalId || "",
      portalName: y.portalName || p || y.adapterName || "",
      status: te,
      stage: y.stage,
      message: y.message || "",
      jobContext: {
        jobId: (($ = y.job) == null ? void 0 : $.id) || "",
        title: ((Te = y.job) == null ? void 0 : Te.title) || "",
        company: ((pt = y.job) == null ? void 0 : pt.company) || "",
        location: ((bt = y.job) == null ? void 0 : bt.location) || "",
        url: y.currentUrl || ((ge = y.job) == null ? void 0 : ge.url) || "",
        jobDescription: ((Je = y.job) == null ? void 0 : Je.jobDescription) || ""
      },
      progress: {
        current: y.stepCount || 0,
        total: Math.max(y.stepCount || 0, 1),
        filledCount: y.filledTotal || 0,
        stepsCompleted: ((ot = y.completedSteps) == null ? void 0 : ot.length) || 0,
        submittedCount: (Ke = y.submissionEvidence) != null && Ke.confirmed ? 1 : 0
      },
      pauseReason: y.pauseReason || "",
      error: y.stage === T.ERROR && y.message || "",
      allowAiAnswers: !!l,
      aiDecisions: (y.aiDecisions || []).slice(-10),
      manualItems: (y.manualItems || []).slice(-8),
      recovery: {
        stepFingerprint: ((wn = y.clickedNextFingerprints) == null ? void 0 : wn[y.clickedNextFingerprints.length - 1]) || "",
        entryHops: y.entryHops || 0,
        lastUrl: y.currentUrl || ((Xt = y.job) == null ? void 0 : Xt.url) || "",
        actionSignatures: (y.actionSignatures || []).slice(-40),
        clickedNextFingerprints: (y.clickedNextFingerprints || []).slice(-40),
        ...Array.isArray(y.childTabIds) ? { childTabIds: y.childTabIds.slice(-10) } : {},
        ctaRetry: y.ctaRetry || null
      },
      submissionEvidence: y.submissionEvidence
    });
    const fe = Number.isInteger(y.tabId) && y.tabId > 0 ? y.tabId : null;
    return fe && fe !== o && ((Ge = _ == null ? void 0 : _.tabs) != null && Ge.sendMessage) && Promise.resolve().then(
      () => {
        var yt, Qt, Pt;
        return _.tabs.sendMessage(fe, {
          type: U.AGENT_TAB_PROGRESS_UPDATE,
          payload: {
            taskId: D,
            stage: y.stage,
            message: y.message || "",
            jobTitle: ((yt = y.job) == null ? void 0 : yt.title) || "",
            company: ((Qt = y.job) == null ? void 0 : Qt.company) || "",
            jobUrl: y.currentUrl || ((Pt = y.job) == null ? void 0 : Pt.url) || "",
            filledCount: y.filledTotal || 0,
            completedSteps: y.completedSteps || [],
            submissionEvidence: y.submissionEvidence || null
          }
        });
      }
    ).catch(() => {
    }), m(y), y;
  }, ce = async (w) => {
    await S(w, {
      type: U.AGENT_START_CTA_WATCH,
      taskId: D
    }).catch(() => null);
  }, ie = async (w) => {
    await S(w, {
      type: U.AGENT_STOP_CTA_WATCH
    }).catch(() => null);
  }, Me = async (w) => {
    var te;
    !Number.isInteger(w) || w <= 0 || w === o || !(w === y.tabId || Array.isArray(y.childTabIds) && y.childTabIds.includes(w)) || !((te = _ == null ? void 0 : _.tabs) != null && te.update) || await Rn(_, w, { active: !0 }).catch(() => null);
  }, Fe = async (w, ee = "") => {
    var $, Te, pt, bt, ge, Je, ot, Ke;
    if (!Number.isInteger(w) || w <= 0) return;
    const te = Array.isArray(y.childTabIds) ? y.childTabIds : [], fe = Array.from(/* @__PURE__ */ new Set([...te, w])).slice(-10);
    await pi(D, w, { chromeApi: _ }).catch(() => null), await rc(
      w,
      {
        title: (($ = y.job) == null ? void 0 : $.title) || "",
        jobTitle: ((Te = y.job) == null ? void 0 : Te.title) || "",
        company: ((pt = y.job) == null ? void 0 : pt.company) || "",
        companyName: ((bt = y.job) == null ? void 0 : bt.company) || "",
        location: ((ge = y.job) == null ? void 0 : ge.location) || "",
        jobDescription: ((Je = y.job) == null ? void 0 : Je.jobDescription) || "",
        url: ee || ((ot = y.job) == null ? void 0 : ot.url) || "",
        sourceUrl: ee || ((Ke = y.job) == null ? void 0 : Ke.url) || "",
        pageKind: "job_detail"
      },
      { chromeApi: _ }
    ).catch(() => null), await O({ tabId: w, childTabIds: fe, ...ee ? { currentUrl: ee } : {} });
  }, tt = async (w, ee = "") => {
    const te = {
      step: y.stepCount + 1,
      pagePurpose: (w == null ? void 0 : w.pagePurpose) || "other",
      nextAction: (w == null ? void 0 : w.nextAction) || "",
      targetLabel: (w == null ? void 0 : w.targetLabel) || "",
      reason: String((w == null ? void 0 : w.reason) || "").slice(0, 240),
      stepFingerprint: ee,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }, fe = [...y.aiDecisions || [], te].slice(-20);
    return await O({ aiDecisions: fe }), te;
  }, z = async () => {
    var fe;
    const w = dt(D);
    if (!h() && !w) return !1;
    const ee = w === "paused" || A() === T.PAUSED ? T.PAUSED : T.STOPPED;
    await Ee(D, { chromeApi: _ }).catch(() => {
    }), Number.isInteger(y.tabId) && y.tabId > 0 && await ie(y.tabId);
    const te = y.ctaRetry ? {
      ...y.ctaRetry,
      phase: ee === T.PAUSED ? "paused" : "stopped",
      nextCheckAtMs: null
    } : null;
    if (ee === T.STOPPED) {
      const $ = await He(D, { chromeApi: _ }).catch(() => null);
      return y = {
        ...y,
        stage: T.STOPPED,
        message: "Automation stopped.",
        ...te ? { ctaRetry: te } : {}
      }, $ ? await O({
        stage: T.STOPPED,
        pauseReason: "",
        message: "Automation stopped.",
        ...te ? { ctaRetry: te } : {}
      }) : Number.isInteger(y.tabId) && y.tabId > 0 && ((fe = _ == null ? void 0 : _.tabs) != null && fe.sendMessage) && Promise.resolve().then(
        () => _.tabs.sendMessage(y.tabId, {
          type: U.AGENT_TAB_PROGRESS_UPDATE,
          hide: !0,
          payload: { taskId: D, stage: T.STOPPED }
        })
      ).catch(() => {
      }), m(y), !0;
    }
    return await O({
      stage: T.PAUSED,
      message: "Automation paused. Click Resume anytime to continue.",
      ...te ? { ctaRetry: te } : {}
    }), !0;
  };
  try {
    let w = y.tabId;
    if (!w) {
      if (!y.job.url || !/^https?:\/\//i.test(y.job.url))
        return O({
          stage: T.ERROR,
          message: "Job listing does not have a valid official application URL."
        });
      if (Hn({
        url: y.job.url,
        title: y.job.title,
        allowSearchListing: !0
      }))
        return O({
          stage: T.JOB_UNAVAILABLE,
          message: "Skipped non-job page (help, career guidance, article, or bare search URL)."
        });
      if (K === se.AUTONOMOUS && await zn(
        e,
        { url: y.job.url, company: y.job.company, title: y.job.title },
        { chromeApi: _ }
      ))
        return O({
          stage: T.SUBMITTED,
          message: "Already submitted previously (skipped duplicate application)."
        });
      if (await O({
        stage: T.OPENING_JOB,
        message: "Opening job page..."
      }), !((J = _ == null ? void 0 : _.tabs) != null && J.create))
        return O({
          stage: T.UNSUPPORTED,
          message: "Autonomous browser control requires running Autofy as a Chrome extension."
        });
      const $ = await _i(_, {
        url: y.job.url,
        active: K === se.ASSISTED
      });
      if (w = ($ == null ? void 0 : $.id) || null, !w)
        return O({
          stage: T.ERROR,
          message: "Could not open job tab in Chrome."
        });
      await O({ tabId: w }), await x(w);
    }
    if (await z()) return y;
    const ee = await v();
    let te = !!((Ne = y.job) != null && Ne.jobDescription && y.job.jobDescription.length >= 100);
    const fe = [];
    for (; y.stepCount < Cu; ) {
      if (await z()) return y;
      if (!te) {
        await O({
          stage: T.ANALYSING_JOB,
          message: "Analysing job description..."
        });
        const W = await S(w, {
          type: U.JOB_EXTRACT_DETAILS
        });
        W != null && W.ok && (te = !0, await O({
          job: {
            ...y.job,
            title: W.jobTitle || y.job.title,
            company: W.companyName || y.job.company,
            location: W.location || y.job.location,
            jobDescription: W.jobDescription || y.job.jobDescription
          }
        }));
      }
      if (await z()) return y;
      await O({
        stage: T.CHECKING_LOGIN,
        message: "Checking login status & page structure..."
      });
      const $ = await S(w, {
        type: U.AGENT_INSPECT_PAGE,
        targetJob: y.job
      });
      if (!($ != null && $.ok))
        return O({
          stage: T.WAITING_FOR_PAGE_LOAD,
          pauseReason: "access_required",
          message: ($ == null ? void 0 : $.error) || "Could not inspect this tab yet. Waiting for page access or load..."
        });
      const Te = $.url || y.currentUrl;
      if (await O({
        currentUrl: Te,
        adapterName: $.adapterName || "",
        supportTier: $.supportTier || "generic"
      }), $.isUnsupported)
        return await Ee(D, { chromeApi: _ }), await ie(w), O({
          stage: T.UNSUPPORTED,
          message: $.unsupportedNote || "This platform does not support automated applications. Complete it manually."
        });
      if ($.jobUnavailable)
        return await Ee(D, { chromeApi: _ }), await ie(w), O({
          stage: T.JOB_UNAVAILABLE,
          pauseReason: "job_unavailable",
          ctaRetry: {
            ...y.ctaRetry || Pr(),
            phase: "exhausted_unavailable",
            nextCheckAtMs: null
          },
          message: $.jobUnavailableReason ? `Job unavailable: ${$.jobUnavailableReason}` : "This job posting appears expired or no longer accepting applications."
        });
      if ($.captchaDetected)
        return await z() ? y : (await ce(w), await Me(w), await Be(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), O({
          stage: T.WAITING_FOR_CAPTCHA,
          pauseReason: "captcha",
          message: "Waiting for CAPTCHA — complete verification on the page. Autofy will resume automatically."
        }));
      if ($.otpRequired)
        return await z() ? y : (await ce(w), await Me(w), await Be(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), O({
          stage: T.WAITING_FOR_OTP,
          pauseReason: "otp_required",
          message: $.otpReason || "Waiting for OTP — enter the code on the page. Autofy will resume automatically."
        }));
      if ($.loginRequired)
        return await z() ? y : (await ce(w), await Me(w), await Be(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), O({
          stage: T.WAITING_FOR_LOGIN,
          pauseReason: $.loginReason || "login_required",
          message: $.loginReason || "Waiting for login — sign in on the page. Autofy will resume automatically."
        }));
      $.loading && !$.hasApplicationForm && !$.applyEntryLabel && (await O({
        stage: T.WAITING_FOR_PAGE_LOAD,
        message: $.loadingReason || "Waiting for page loading..."
      }), await F(1e3), await x(w));
      const pt = ((le = (Q = $.scan) == null ? void 0 : Q.stepInfo) == null ? void 0 : le.stepFingerprint) || `step_${y.stepCount + 1}`, bt = !!($.observation && E && !k);
      let ge = null;
      if (bt) {
        await O({
          stage: T.REASONING,
          message: "Understanding page structure and next step..."
        });
        try {
          const W = await E({
            observation: $.observation,
            jobContext: {
              jobTitle: y.job.title,
              companyName: y.job.company,
              location: y.job.location,
              jobDescription: String(y.job.jobDescription || "").slice(0, 3500)
            },
            history: (y.aiDecisions || []).slice(-8).map((pe) => ({
              step: pe.step,
              pagePurpose: pe.pagePurpose,
              nextAction: pe.nextAction,
              targetLabel: pe.targetLabel,
              stepFingerprint: pe.stepFingerprint || ""
            }))
          });
          W != null && W.ok && ((Pe = W.data) != null && Pe.decision) && (ge = W.data.decision, await tt(ge, pt));
        } catch {
        }
      }
      if ((ge == null ? void 0 : ge.nextAction) === "stop_unsupported")
        return await Ee(D, { chromeApi: _ }), await ie(w), O({
          stage: T.UNSUPPORTED,
          pauseReason: "unsupported",
          message: ge.reason || "This application requires manual completion."
        });
      if ((ge == null ? void 0 : ge.nextAction) === "pause_captcha")
        return await z() ? y : (await ce(w), await Be(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), O({
          stage: T.WAITING_FOR_CAPTCHA,
          pauseReason: "captcha",
          message: ge.reason || "Complete verification on the page — Autofy will resume automatically."
        }));
      if ((ge == null ? void 0 : ge.nextAction) === "pause_login")
        return await z() ? y : (await ce(w), await Be(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), O({
          stage: T.WAITING_FOR_LOGIN,
          pauseReason: "login_required",
          message: ge.reason || "Sign in on the page — Autofy will resume automatically."
        }));
      if (!$.hasApplicationForm) {
        if (y.entryHops >= ku)
          return await Ee(D, { chromeApi: _ }), await ie(w), O({
            stage: T.WAITING_FOR_USER_INFO,
            pauseReason: "form_not_found",
            message: "Could not open the application form after multiple navigation steps. Open the form manually on the page, then continue."
          });
        if (await O({
          stage: T.FINDING_FORM,
          message: "Finding application form..."
        }), $.isListingPage && !$.applyEntryLabel) {
          await O({
            stage: T.LISTING_DETECTED,
            message: "Finding job listings..."
          }), await O({
            stage: T.SELECTING_JOB,
            message: (q = y.job) != null && q.title ? `Selecting relevant job: ${y.job.title}` : "Selecting relevant job..."
          });
          const De = await xa(_);
          let B = await S(w, {
            type: U.AGENT_OPEN_JOB_CARD,
            targetJob: y.job
          });
          if (!(B != null && B.ok) && (B != null && B.ambiguous) && Array.isArray(B.candidates) && E)
            try {
              const Ae = await E({
                observation: {
                  ...$.observation,
                  visibleButtons: B.candidates.map((ne) => `${ne.title} — ${ne.company}`).slice(0, 6)
                },
                jobContext: {
                  jobTitle: y.job.title,
                  companyName: y.job.company,
                  location: y.job.location
                },
                history: []
              }), mt = String(((ue = (Ve = Ae == null ? void 0 : Ae.data) == null ? void 0 : Ve.decision) == null ? void 0 : ue.targetLabel) || "").toLowerCase(), Z = mt ? B.candidates.find((ne) => mt.includes(String(ne.title || "").toLowerCase())) : null;
              Z && (B = await S(w, {
                type: U.AGENT_OPEN_JOB_CARD,
                targetJob: y.job,
                preferredTitle: Z.title,
                preferredListingId: Z.listingId || ""
              }));
            } catch {
            }
          if (B != null && B.ok) {
            if (await O({
              stage: T.OPENING_JOB_DETAILS,
              message: `Opening job details: ${B.label || ((Oe = y.job) == null ? void 0 : Oe.title) || "listing"}`,
              entryHops: y.entryHops + 1,
              job: {
                ...y.job,
                ...(Nt = B.job) != null && Nt.title ? { title: B.job.title } : {},
                ...(Ot = B.job) != null && Ot.company ? { company: B.job.company } : {},
                ...(nt = B.job) != null && nt.location ? { location: B.job.location } : {},
                ...(Yt = B.job) != null && Yt.url ? { url: B.job.url } : {}
              }
            }), te = !1, B.action === "navigate_url" && B.targetUrl && ((hn = _ == null ? void 0 : _.tabs) != null && hn.update))
              await Rn(_, w, {
                url: B.targetUrl,
                active: K === se.ASSISTED
              }), await x(w);
            else {
              const Ae = await Ga(De, w, _, { sleepFn: F });
              Ae != null && Ae.id ? (w = Ae.id, await Fe(Ae.id, Ae.url || B.targetUrl || ""), await x(w)) : (await F(900), await x(w));
            }
            await O({
              stage: T.INSPECTING_REQUIREMENTS,
              message: "Inspecting job requirements..."
            });
            continue;
          }
          if ((B == null ? void 0 : B.reason) === "job_unavailable")
            return O({
              stage: T.JOB_UNAVAILABLE,
              pauseReason: "job_unavailable",
              message: B.message || "Job listing is unavailable."
            });
          if ((B == null ? void 0 : B.reason) === "no_reliable_match" || (B == null ? void 0 : B.reason) === "missing_target_identity" || (B == null ? void 0 : B.reason) === "ambiguous_cards")
            return await Ee(D, { chromeApi: _ }), O({
              stage: T.APPLICATION_BLOCKED,
              pauseReason: B.reason,
              message: B.message || "Could not reliably identify the intended job listing."
            });
        }
        const W = Array.isArray(y.actionSignatures) ? y.actionSignatures : [];
        let pe = k && y.ctaRetry ? { ...y.ctaRetry } : Pr({ jobKey: ((Vt = y.job) == null ? void 0 : Vt.url) || "" }), Y = null, We = null;
        const je = k ? 1 : lt;
        for (let De = 0; De < je; De += 1) {
          if (await z()) return y;
          const B = k ? Math.min(8, (pe.monitorChecks || 0) % 9) : De, Ae = Zl(pe, {
            strategy: `strategy_${B + 1}`
          });
          pe = Ae;
          const mt = Ae.phase === "monitoring";
          await O({
            stage: mt ? T.MONITORING_PAGE : T.SEARCHING_CTA,
            ctaRetry: pe,
            message: mt ? "Monitoring page changes for application CTA..." : `Searching for application CTA — Attempt ${Ae.attempt} of ${lt}...`
          }), (B === 2 || B === 5) && await S(w, {
            type: U.AGENT_SCROLL_DISCOVER,
            maxSteps: 3
          }).catch(() => null);
          const Z = await S(w, {
            type: U.AGENT_DISCOVER_CTA,
            strategyIndex: B,
            targetJob: y.job,
            inActiveWorkflow: y.stepCount > 0,
            visitedSignatures: W
          });
          if (!Z || !Z.ok && !Z.reason) {
            const ne = await S(w, {
              type: U.AGENT_CLICK_APPLY
            });
            if (ne != null && ne.ok) {
              We = ne;
              break;
            }
            if ((ne == null ? void 0 : ne.reason) === "not_found" && De === je - 1)
              break;
            if (!(ne != null && ne.ok) && (ne != null && ne.reason) && ne.reason !== "not_found")
              return O({
                stage: T.PAUSED,
                pauseReason: ne.reason,
                message: ne.message || "Open the application form manually on the page, then click Resume."
              });
          } else if (Z.ok) {
            if (Z.formAlreadyVisible) {
              Y = { formAlreadyVisible: !0 };
              break;
            } else if (Z.found && Z.best) {
              Y = Z;
              break;
            }
          } else {
            if (Z.reason === "job_unavailable")
              return await Ee(D, { chromeApi: _ }), await ie(w), O({
                stage: T.JOB_UNAVAILABLE,
                pauseReason: "job_unavailable",
                ctaRetry: { ...pe, phase: "exhausted_unavailable", nextCheckAtMs: null },
                message: Z.message || "This job is expired or no longer accepting applications."
              });
            if (Z.reason === "captcha")
              return await z() ? y : (await ce(w), await Be(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), O({
                stage: T.WAITING_FOR_CAPTCHA,
                pauseReason: "captcha",
                message: Z.message || "Complete CAPTCHA verification — Autofy will resume automatically."
              }));
            if (Z.reason === "otp")
              return await z() ? y : (await ce(w), await Be(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), O({
                stage: T.WAITING_FOR_OTP,
                pauseReason: "otp_required",
                message: Z.message || "Enter OTP verification code — Autofy will resume automatically."
              }));
            if (Z.reason === "login")
              return await z() ? y : (await ce(w), await Be(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), O({
                stage: T.WAITING_FOR_LOGIN,
                pauseReason: "login_required",
                message: Z.message || "Sign in on the page — Autofy will resume automatically."
              }));
          }
          if (De < je - 1) {
            const ne = nr[De] || 9;
            await F(ne * 1e3);
          }
        }
        if (Y != null && Y.formAlreadyVisible) {
          await Ee(D, { chromeApi: _ }), await ie(w), await O({
            stage: T.FORM_DETECTED,
            ctaRetry: { ...pe, phase: "found", nextCheckAtMs: null },
            message: "Application form detected."
          });
          continue;
        }
        if (!Y && !We)
          return await z() ? y : (await ce(w), await Be(D, 3e4, { chromeApi: _, kind: "cta_retry" }), O({
            stage: T.MONITORING_PAGE,
            ctaRetry: {
              ...pe,
              phase: "monitoring",
              attempt: lt,
              nextCheckAtMs: Date.now() + 3e4
            },
            message: "Application CTA not visible yet after 9 attempts. Monitoring page changes automatically..."
          }));
        await Ee(D, { chromeApi: _ });
        let X = We;
        if (Y != null && Y.best) {
          let De = Y.best.label, B = Y.best.signature;
          if (Y.ambiguous && E && Array.isArray(Y.candidates))
            try {
              const Z = await E({
                observation: {
                  ...$.observation,
                  visibleButtons: Y.candidates.map((fr) => fr.label).slice(0, 8)
                },
                jobContext: {
                  jobTitle: y.job.title,
                  companyName: y.job.company,
                  location: y.job.location
                },
                history: []
              }), ne = String(((ze = (ft = Z == null ? void 0 : Z.data) == null ? void 0 : ft.decision) == null ? void 0 : ze.targetLabel) || "").trim().toLowerCase(), dr = ne ? Y.candidates.find((fr) => fr.label.toLowerCase() === ne) : null;
              dr && (De = dr.label, B = dr.signature);
            } catch {
            }
          const Ae = await xa(_);
          if (X = await S(w, {
            type: U.AGENT_CLICK_CTA,
            strategyIndex: Y.strategyIndex ?? 8,
            preferredLabel: De,
            preferredSignature: B,
            targetJob: y.job,
            inActiveWorkflow: y.stepCount > 0,
            visitedSignatures: W
          }), !(X != null && X.ok))
            return await z() ? y : O({
              stage: T.MONITORING_PAGE,
              ctaRetry: { ...pe, phase: "monitoring" },
              message: (X == null ? void 0 : X.message) || "Monitoring page changes for application CTA..."
            });
          const mt = X.signature ? Array.from(/* @__PURE__ */ new Set([...W, X.signature])).slice(-40) : W;
          if (await Fa(
            {
              url: Te,
              adapterName: y.adapterName || "",
              ctaLabel: X.label || De || "",
              success: !0
            },
            { chromeApi: _ }
          ).catch(() => null), await O({
            entryHops: y.entryHops + 1,
            actionSignatures: mt,
            ctaRetry: { ...pe, phase: "found", nextCheckAtMs: null },
            stage: X.isExternal ? T.OPENING_PORTAL : T.OPENING_JOB_DETAILS,
            message: X.isExternal ? `Opening application portal (${X.label || "Apply"})...` : `Clicked ${X.label || "Apply"} — verifying application flow...`
          }), X.action === "navigate_url" && X.targetUrl && ((Kt = _ == null ? void 0 : _.tabs) != null && Kt.update))
            await Rn(_, w, {
              url: X.targetUrl,
              active: K === se.ASSISTED
            }), await x(w);
          else {
            const Z = await Ga(Ae, w, _, { sleepFn: F });
            Z != null && Z.id ? (w = Z.id, await Fe(Z.id, Z.url || X.targetUrl || ""), await x(w)) : (await F(900), await x(w));
          }
          continue;
        }
        await O({
          entryHops: y.entryHops + 1,
          ctaRetry: { ...pe, phase: "found", nextCheckAtMs: null }
        }), X.action === "navigate_url" && X.targetUrl && ((Sn = _ == null ? void 0 : _.tabs) != null && Sn.update) ? (await Rn(_, w, { url: X.targetUrl, active: K === se.ASSISTED }), await x(w)) : (await F(900), await x(w));
        continue;
      }
      await Ee(D, { chromeApi: _ }), await ie(w), await O({
        stage: T.FORM_DETECTED,
        message: "Application form detected."
      });
      const Je = Array.isArray((Re = $.scan) == null ? void 0 : Re.fields) ? $.scan.fields : [], ot = Je.some((W) => W.type === "file"), Ke = ((Se = (Ct = $.scan) == null ? void 0 : Ct.stepInfo) == null ? void 0 : Se.stepFingerprint) || `step_${y.stepCount + 1}`;
      await O({
        stage: T.FILLING_DETAILS,
        message: "Filling details from profile, Answer Memory & library...",
        requiresFileUpload: y.requiresFileUpload || ot
      });
      const wn = await Promise.resolve().then(() => g({ userId: e || y.userId || "" })).catch(() => null), Xt = (((kt = a == null ? void 0 : a.education) == null ? void 0 : kt.length) || 0) > 0 || (((qt = a == null ? void 0 : a.experience) == null ? void 0 : qt.length) || 0) + (((Lt = a == null ? void 0 : a.internships) == null ? void 0 : Lt.length) || 0) > 0 || (((Wt = a == null ? void 0 : a.projects) == null ? void 0 : Wt.length) || 0) > 0 || (((Ht = a == null ? void 0 : a.certifications) == null ? void 0 : Ht.length) || 0) > 0;
      let Ge = $o({
        fields: Je,
        profile: a,
        answerMemories: ee,
        personalLibrary: wn,
        jobContext: {
          jobTitle: ((Tn = y.job) == null ? void 0 : Tn.title) || "",
          companyName: ((An = y.job) == null ? void 0 : An.company) || "",
          jobDescription: ((zt = y.job) == null ? void 0 : zt.jobDescription) || ""
        },
        hasUploadedResume: !!c,
        deferRepeatableSections: Xt
      });
      const yt = l ? Ho(Ge) : [];
      if (l && yt.length > 0) {
        await O({
          stage: T.ANSWERING_QUESTIONS,
          message: `Completing ${yt.length} application question${yt.length === 1 ? "" : "s"}...`
        });
        const W = await L({
          questions: yt,
          jobContext: {
            jobTitle: y.job.title,
            companyName: y.job.company,
            location: y.job.location,
            jobDescription: y.job.jobDescription
          }
        });
        W != null && W.ok && Array.isArray((rt = W.data) == null ? void 0 : rt.answers) && (Ge = zo(Ge, W.data.answers));
      }
      if (await z()) return y;
      const Qt = Xo(Ge, { allowAiAnswers: l });
      let Pt = 0;
      const lr = [];
      if (Qt.length > 0) {
        const W = await I(w, Qt);
        if (W != null && W.ok) {
          const pe = W.results || [];
          fe.push(...pe);
          for (const Y of pe)
            Y.verified && Y.outcome === "filled" && (Pt += 1, lr.push({
              fieldId: Y.fieldId,
              label: Y.label || Y.fieldId,
              verified: !0
            }));
        }
      }
      const Ut = [];
      if (ot && c) {
        const W = Ko(Je);
        if (W.resumeUploadFields.length > 0 && P) {
          await O({
            stage: T.UPLOADING_RESUME,
            message: "Uploading resume..."
          });
          const pe = Yo({
            url: Te,
            jobTitle: ((at = y.job) == null ? void 0 : at.title) || "",
            companyName: ((H = y.job) == null ? void 0 : H.company) || "",
            tabId: w
          }), Y = await P({
            userId: e,
            jobContextId: pe,
            originalResume: c,
            targetTabId: w,
            resumeUploadFields: W.resumeUploadFields,
            downloadOriginal: N.downloadOriginal || mo,
            downloadJobSpecific: N.downloadJobSpecific || go,
            uploadFile: N.uploadFile || ii
          }).catch(() => null);
          Y != null && Y.verified ? lr.push({
            fieldId: "resume_upload",
            label: `Resume (${Y.fileName})`,
            verified: !0
          }) : Ut.push(
            `Attach your saved resume (${c.originalFileName || "Resume.pdf"}) manually on the page.`
          );
        } else
          Ut.push(
            "Attach your saved resume file manually on the page (if blocked by browser security)."
          );
      }
      Xt && !await z() && (N.executeRepeatableSections || typeof ((de = _ == null ? void 0 : _.runtime) == null ? void 0 : de.id) == "string") && await (N.executeRepeatableSections || si)(w, a).catch(() => null), await O({
        stage: T.VERIFYING,
        message: "Verifying application fields..."
      });
      let we = await S(w, {
        type: U.AGENT_INSPECT_PAGE
      });
      const Rt = (we == null ? void 0 : we.controls) || $.controls;
      if (!(Rt != null && Rt.hasNextControl) && !(Rt != null && Rt.hasSubmitControl)) {
        const W = await S(w, {
          type: U.AGENT_SCROLL_DISCOVER,
          maxSteps: 4
        }).catch(() => null);
        (W != null && W.scrolledWindow || W != null && W.scrolledModal || W != null && W.discoveredMore) && (we = await S(w, {
          type: U.AGENT_INSPECT_PAGE
        }) || we);
      }
      const qe = ((cr = we == null ? void 0 : we.validation) == null ? void 0 : cr.invalidFields) || [], En = ((Jt = we == null ? void 0 : we.validation) == null ? void 0 : Jt.emptyRequired) || [];
      En.length > 0 && Ut.push(`Required fields still empty: ${En.slice(0, 4).join(", ")}`), qe.length > 0 && Ut.push(`Check validation on: ${qe.slice(0, 3).join(", ")}`);
      const Zt = y.filledTotal + Pt, Yi = [
        ...y.completedSteps,
        {
          stepNumber: y.stepCount + 1,
          label: ((aa = (ra = $.scan) == null ? void 0 : ra.stepInfo) == null ? void 0 : aa.stepLabel) || `Step ${y.stepCount + 1}`,
          filledCount: Pt
        }
      ], Vi = [...y.filledValues || [], ...lr].slice(-100);
      await O({
        stepCount: y.stepCount + 1,
        filledTotal: Zt,
        filledValues: Vi,
        completedSteps: Yi,
        manualItems: Ut,
        verificationStatus: qe.length > 0 ? "validation_errors" : "verified"
      });
      const xe = (we == null ? void 0 : we.controls) || $.controls;
      if (!!(we != null && we.isFinalReviewStep) || !!(xe != null && xe.hasSubmitControl) && !(xe != null && xe.hasNextControl) || !(xe != null && xe.hasNextControl)) {
        if (K === se.AUTONOMOUS && !!(xe != null && xe.hasSubmitControl) && !Hn({ url: Te, title: ((oa = y.job) == null ? void 0 : oa.title) || "" })) {
          if (qe.length > 0 || En.length > 0)
            return O({
              stage: T.WAITING_FOR_USER_INFO,
              pauseReason: qe.length > 0 ? "validation_errors" : "missing_required",
              verificationStatus: "needs_review",
              manualItems: Ut,
              message: qe.length > 0 ? `Cannot submit yet — fix validation error(s): ${qe.slice(0, 3).join(", ")}.` : `Cannot submit yet — complete required field(s): ${En.slice(0, 4).join(", ")}.`
            });
          if (await zn(
            e,
            { url: Te, company: ((ia = y.job) == null ? void 0 : ia.company) || "", title: ((sa = y.job) == null ? void 0 : sa.title) || "" },
            { chromeApi: _ }
          ))
            return O({
              stage: T.SUBMITTED,
              message: "Already submitted previously (duplicate submission prevented)."
            });
          await O({
            stage: T.SUBMITTING,
            message: "Submitting application..."
          });
          const Y = await S(w, {
            type: U.AGENT_CLICK_SUBMIT,
            mode: se.AUTONOMOUS
          });
          if (!(Y != null && Y.ok))
            return (Y == null ? void 0 : Y.reason) === "captcha" ? O({
              stage: T.WAITING_FOR_CAPTCHA,
              pauseReason: "captcha",
              message: Y.message || "Complete CAPTCHA verification to finish submitting."
            }) : (Y == null ? void 0 : Y.reason) === "otp" ? O({
              stage: T.WAITING_FOR_OTP,
              pauseReason: "otp",
              message: Y.message || "Complete OTP verification to finish submitting."
            }) : (Y == null ? void 0 : Y.reason) === "login" ? O({
              stage: T.WAITING_FOR_LOGIN,
              pauseReason: "login",
              message: Y.message || "Sign in to finish submitting."
            }) : (await M(
              Mt({
                userId: e,
                workflow: me.AUTO_APPLY,
                url: Te,
                companyName: y.job.company,
                jobTitle: y.job.title,
                location: y.job.location,
                status: Ue.READY_TO_REVIEW,
                resume: c,
                plan: Ge,
                fillResults: fe
              })
            ), O({
              stage: T.READY_FOR_REVIEW,
              pauseReason: (Y == null ? void 0 : Y.reason) || "awaiting_user_submission",
              message: (Y == null ? void 0 : Y.message) || "Could not click final Submit automatically. Review on the page."
            }));
          let We = null;
          for (let je = 0; je < 8; je += 1) {
            await F(je === 0 ? 1200 : 1e3), je === 2 && await x(w).catch(() => null);
            const X = await S(w, {
              type: U.AGENT_DETECT_SUBMISSION
            });
            if (X != null && X.confirmed) {
              We = X;
              break;
            }
          }
          if (We != null && We.confirmed) {
            const je = (/* @__PURE__ */ new Date()).toISOString(), X = {
              confirmed: !0,
              confirmationText: String(We.confirmationText || "Application submitted").slice(0, 300),
              confirmedAt: je,
              url: String(We.url || Te).slice(0, 900)
            };
            await Fa(
              {
                url: X.url || Te,
                adapterName: y.adapterName || "",
                submitLabel: Y.label || "",
                confirmationPhrase: X.confirmationText,
                fieldsFilledCount: Zt,
                success: !0
              },
              { chromeApi: _ }
            ).catch(() => null), await (N.saveAppliedJob || ((Ae) => Ou(e, Ae, { chromeApi: _, syncBackend: d })))({
              jobTitle: y.job.title,
              companyName: y.job.company,
              portal: y.portalName || y.portalId || "",
              jobUrl: X.url || Te,
              confirmationText: X.confirmationText,
              confirmed: !0,
              appliedAt: je
            }).catch(() => {
            }), await M(
              Mt({
                userId: e,
                workflow: me.AUTO_APPLY,
                url: X.url || Te,
                companyName: y.job.company,
                jobTitle: y.job.title,
                location: y.job.location,
                status: Ue.SUBMITTED_CONFIRMED,
                resume: c,
                plan: Ge,
                fillResults: fe
              })
            );
            const B = await O({
              stage: T.SUBMITTED,
              pauseReason: "",
              submissionEvidence: X,
              verificationStatus: "verified",
              message: `Application confirmed: ${X.confirmationText}`
            });
            return b && await Wn(D, { userId: e, chromeApi: _ }).catch(() => {
            }), B;
          }
          return await M(
            Mt({
              userId: e,
              workflow: me.AUTO_APPLY,
              url: Te,
              companyName: y.job.company,
              jobTitle: y.job.title,
              location: y.job.location,
              status: Ue.SUBMISSION_UNCONFIRMED,
              resume: c,
              plan: Ge,
              fillResults: fe
            })
          ), O({
            stage: T.SUBMISSION_UNCONFIRMED,
            pauseReason: "submission_unconfirmed",
            verificationStatus: "needs_review",
            message: "Submit was clicked, but confirmation was not detected yet. Check the tab before retrying."
          });
        }
        return await M(
          Mt({
            userId: e,
            workflow: me.AUTO_APPLY,
            url: Te,
            companyName: y.job.company,
            jobTitle: y.job.title,
            location: y.job.location,
            status: Ue.READY_TO_REVIEW,
            resume: c,
            plan: Ge,
            fillResults: fe
          })
        ), O({
          stage: T.READY_FOR_REVIEW,
          pauseReason: "awaiting_user_submission",
          verificationStatus: qe.length > 0 ? "needs_review" : "verified",
          message: Zt > 0 ? `Ready for final review — ${Zt} field${Zt === 1 ? "" : "s"} verified. Review on the page and click Submit manually.` : "Ready for final review. Complete any remaining items on the page and click Submit manually."
        });
      }
      const fa = `${Te}|${Ke}|click_next`;
      if (y.clickedNextFingerprints.includes(Ke) || (y.actionSignatures || []).includes(fa))
        return O({
          stage: T.READY_FOR_REVIEW,
          pauseReason: "awaiting_user_submission",
          message: "Stopped to avoid repeating the same step. Review the page and continue manually."
        });
      if (qe.length > 0)
        return O({
          stage: T.WAITING_FOR_USER_INFO,
          pauseReason: "validation_errors",
          verificationStatus: "validation_errors",
          message: `Waiting for review — fix validation error(s) before continuing: ${qe.slice(0, 3).join(", ")}.`
        });
      await O({
        stage: T.NEXT_STEP,
        message: "Processing next step...",
        clickedNextFingerprints: [...y.clickedNextFingerprints, Ke],
        actionSignatures: [...y.actionSignatures || [], fa].slice(-40)
      });
      const Dt = await S(w, {
        type: U.AGENT_CLICK_NEXT
      });
      if (!(Dt != null && Dt.ok))
        return O({
          stage: T.READY_FOR_REVIEW,
          pauseReason: "awaiting_user_submission",
          message: (Dt == null ? void 0 : Dt.message) || "Review this step and click Next manually."
        });
      const ur = await C(w, Ke, { timeoutMs: 4500 });
      ur != null && ur.changed || await F(700);
    }
    return O({
      stage: T.READY_FOR_REVIEW,
      pauseReason: "awaiting_user_submission",
      message: `Completed ${y.stepCount} steps (${y.filledTotal} fields verified). Review and submit manually.`
    });
  } catch (w) {
    return await M(
      Mt({
        userId: e,
        workflow: me.AUTO_APPLY,
        url: y.currentUrl || ((ca = y.job) == null ? void 0 : ca.url) || "",
        companyName: ((la = y.job) == null ? void 0 : la.company) || "",
        jobTitle: ((ua = y.job) == null ? void 0 : ua.title) || "",
        location: ((da = y.job) == null ? void 0 : da.location) || "",
        status: Ue.NEEDS_ATTENTION,
        resume: c,
        plan: [],
        fillResults: []
      })
    ).catch(() => {
    }), O({
      stage: T.ERROR,
      message: (w == null ? void 0 : w.message) || "An unexpected error occurred during automation."
    });
  } finally {
    Jr(D);
  }
}
function Ru(e, { query: t = "software developer", location: n = "India" } = {}) {
  const r = String(t || "software developer").trim(), o = String(n || "India").trim(), i = r.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "software-developer", u = o.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  switch (e) {
    case "unstop":
      return `https://unstop.com/jobs?searchTerm=${encodeURIComponent(r)}`;
    case "internshala":
      return `https://internshala.com/internships/keywords-${encodeURIComponent(i)}/`;
    case "naukri":
      return u && u !== "india" ? `https://www.naukri.com/${i}-jobs-in-${u}` : `https://www.naukri.com/${i}-jobs`;
    case "indeed":
      return `https://in.indeed.com/jobs?q=${encodeURIComponent(r)}&l=${encodeURIComponent(o)}`;
    case "apna":
      return `https://apna.co/jobs?text=${encodeURIComponent(r)}`;
    case "linkedin":
      return `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(r)}&location=${encodeURIComponent(o)}`;
    default:
      return null;
  }
}
function Ni(e = null, t = null) {
  var u, f, s, p, a, c, l, d;
  const n = ((f = (u = e == null ? void 0 : e.experience) == null ? void 0 : u[0]) == null ? void 0 : f.jobTitle) || ((p = (s = e == null ? void 0 : e.internships) == null ? void 0 : s[0]) == null ? void 0 : p.jobTitle) || "", r = [];
  for (const b of lo)
    for (const m of ((a = e == null ? void 0 : e.skills) == null ? void 0 : a[b]) || []) {
      const h = String(m || "").trim();
      h && !r.includes(h) && r.push(h);
    }
  for (const b of ((c = t == null ? void 0 : t.parsedData) == null ? void 0 : c.skills) || []) {
    const m = String(b || "").trim();
    m && !r.includes(m) && r.push(m);
  }
  const o = String(n || r.slice(0, 2).join(" ") || "software developer").trim(), i = String(
    ((l = e == null ? void 0 : e.personal) == null ? void 0 : l.city) || ((d = e == null ? void 0 : e.personal) == null ? void 0 : d.location) || "India"
  ).split(",")[0].trim() || "India";
  return { query: o, location: i };
}
const Du = "autofy_custom_portals:", Oi = "autofy_portal_status:", vu = /* @__PURE__ */ new Map(), Ci = /* @__PURE__ */ new Map();
function ir(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
const vr = Object.freeze([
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
async function Mu(e, { chromeApi: t = ir() } = {}) {
  var r;
  const n = `${Du}${String(e || "default")}`;
  if (!((r = t == null ? void 0 : t.storage) != null && r.local)) return [...vu.get(n) || []];
  try {
    const o = await t.storage.local.get(n);
    return Array.isArray(o == null ? void 0 : o[n]) ? o[n] : [];
  } catch {
    return [];
  }
}
async function ki(e, { chromeApi: t = ir() } = {}) {
  const n = await Mu(e, { chromeApi: t });
  return [...vr, ...n];
}
function Li(e, t = vr) {
  return t.find((n) => n.id === e) || vr.find((n) => n.id === e) || null;
}
async function Fu(e, { chromeApi: t = ir() } = {}) {
  var r;
  const n = `${Oi}${String(e || "default")}`;
  if (!((r = t == null ? void 0 : t.storage) != null && r.local)) return { ...Ci.get(n) || {} };
  try {
    const o = await t.storage.local.get(n);
    return o != null && o[n] && typeof o[n] == "object" ? o[n] : {};
  } catch {
    return {};
  }
}
async function yr(e, t, n = {}, { chromeApi: r = ir() } = {}) {
  var f;
  if (!t) return {};
  const o = await Fu(e, { chromeApi: r }), i = {
    ...o,
    [t]: {
      ...o[t] || {},
      ...n,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    }
  }, u = `${Oi}${String(e || "default")}`;
  if (Ci.set(u, i), (f = r == null ? void 0 : r.storage) != null && f.local)
    try {
      await r.storage.local.set({ [u]: i });
    } catch {
    }
  return i;
}
const Pi = 3, xu = 18e3;
function sr(e) {
  return new Promise((t) => setTimeout(t, e));
}
function Zr(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Gu(e = "", t = "", n = "") {
  return or({ url: e, company: t, title: n });
}
async function ju(e, t, n = xu) {
  var o;
  if (!((o = t == null ? void 0 : t.tabs) != null && o.get)) return null;
  const r = Date.now() + n;
  for (; Date.now() < r; ) {
    try {
      const i = await t.tabs.get(e);
      if ((i == null ? void 0 : i.status) === "complete" && /^https?:\/\//i.test(i.url || ""))
        return i;
    } catch {
      return null;
    }
    await sr(350);
  }
  return null;
}
async function Ui({
  parentTaskId: e,
  portal: t,
  userId: n,
  query: r,
  location: o,
  applicationLimit: i,
  // number or null (Unlimited)
  unlimited: u,
  profile: f,
  resume: s,
  allowAiAnswers: p,
  seenJobUrls: a,
  sessionStartMs: c,
  syncBackend: l,
  existingPortalTask: d = null,
  slotAllocator: b = null
}, m = {}) {
  var M, x, F, G;
  const h = Zr(m.chromeApi), A = m.runApplication || Gt, k = m.waitForTabLoad || ((P) => ju(P, h)), N = m.sleepFn || sr, _ = m.upsertTask || ((P) => Et(P, { chromeApi: h, syncBackend: l })), S = m.countConfirmed || (() => yi(n, { chromeApi: h, sinceMs: c, parentTaskId: e })), I = m.ingestJobs || is, C = m.extractPortal || (async (P, j) => {
    const D = await Ze(P, { chromeApi: h });
    if (!D.ok)
      return { ok: !1, status: "manual_access_required", reason: D.error || "Grant site access first." };
    try {
      return await h.tabs.sendMessage(P, {
        type: U.DISCOVERY_EXTRACT_PORTAL,
        portalId: j
      }) || { ok: !1, status: "temporarily_unavailable", reason: "No response from portal." };
    } catch {
      return { ok: !1, status: "temporarily_unavailable", reason: "Lost connection to portal tab." };
    }
  }), v = (d == null ? void 0 : d.taskId) || ar(`portal_${t.id}`);
  if (!zr(v))
    return { portalId: t.id, status: "already_running", processed: 0 };
  const L = new Set(
    Array.isArray((M = d == null ? void 0 : d.recovery) == null ? void 0 : M.processedJobUrls) ? d.recovery.processedJobUrls : []
  ), g = () => dt(v) || dt(e), E = (P) => _({
    ...P,
    taskId: v,
    parentTaskId: e,
    userId: n,
    workflow: _e.AUTO_APPLY,
    mode: se.AUTONOMOUS,
    portalId: t.id,
    portalName: t.name,
    allowAiAnswers: !!p,
    progress: {
      targetLimit: u ? null : i,
      unlimited: !!u,
      ...P.progress || {}
    },
    recovery: {
      ...(d == null ? void 0 : d.recovery) || {},
      ...P.recovery || {},
      processedJobUrls: Array.from(L).slice(-100)
    }
  });
  try {
    const P = Ru(t.id, { query: r, location: o }) || t.homeUrl;
    if (!P || !((x = h == null ? void 0 : h.tabs) != null && x.create))
      return await E({
        status: R.FAILED,
        stage: T.UNSUPPORTED,
        message: "Portal requires Chrome extension browser control."
      }), { portalId: t.id, status: "failed", processed: 0 };
    let j = Number.isInteger(d == null ? void 0 : d.tabId) ? d.tabId : null;
    if (j && ((F = h == null ? void 0 : h.tabs) != null && F.get))
      try {
        await h.tabs.get(j);
      } catch {
        j = null;
      }
    if (!j) {
      await E({
        status: R.RUNNING,
        stage: T.SEARCHING_JOBS,
        message: `Searching jobs on ${t.name}...`,
        jobContext: { url: P, title: `${t.name} search`, company: t.name, location: o }
      });
      const J = await _i(h, { url: P, active: !1 });
      if (j = (J == null ? void 0 : J.id) || null, !j)
        return await E({
          status: R.FAILED,
          stage: T.ERROR,
          message: `Could not open ${t.name} tab.`
        }), { portalId: t.id, status: "failed", processed: 0 };
      await E({ tabId: j }), await k(j), await N(800);
    }
    const D = g();
    if (D)
      return await E({
        status: D === "paused" ? R.PAUSED : R.STOPPED,
        stage: D,
        message: D === "paused" ? "Paused by user." : "Stopped by user."
      }), { portalId: t.id, status: D, processed: 0 };
    let K = await C(j, t.id);
    if ((K == null ? void 0 : K.status) === "login_required" || (K == null ? void 0 : K.status) === "manual_access_required")
      return await yr(n, t.id, {
        connectionStatus: K.status === "login_required" ? "login_required" : "attention",
        message: K.reason || "Sign in required."
      }, { chromeApi: h }), await E({
        status: R.WAITING,
        stage: K.status === "login_required" ? T.WAITING_FOR_LOGIN : T.WAITING_FOR_CAPTCHA,
        pauseReason: K.status,
        message: K.reason || `Sign in on ${t.name}, then click Resume.`
      }), { portalId: t.id, status: "waiting", processed: 0 };
    (K == null ? void 0 : K.status) === "temporarily_unavailable" ? await yr(n, t.id, {
      connectionStatus: "attention",
      message: K.reason || "Portal did not return accessible listings."
    }, { chromeApi: h }) : await yr(n, t.id, {
      connectionStatus: "connected",
      message: "Accessible in Chrome."
    }, { chromeApi: h });
    const y = Array.isArray(K == null ? void 0 : K.jobs) ? K.jobs : [], O = [];
    for (const J of y) {
      const Ne = J.applyUrl || J.url || "";
      if (!/^https?:\/\//i.test(Ne) || Hn({ url: Ne, title: J.title || "" })) continue;
      const Q = Gu(Ne, J.company || "", J.title || "");
      a.has(Q) || L.has(Q) || await zn(
        n,
        { url: Ne, company: J.company || "", title: J.title || "" },
        { chromeApi: h }
      ) || (a.add(Q), O.push({
        id: J.externalId || Ne,
        key: Q,
        title: J.title || "",
        company: J.company || "",
        location: J.location || "",
        url: Ne,
        source: t.id,
        descriptionExcerpt: J.descriptionExcerpt || ""
      }));
    }
    if (y.length > 0 && typeof I == "function" && Promise.resolve().then(() => I(y)).catch(() => {
    }), O.length === 0)
      return await E({
        status: R.COMPLETED,
        stage: T.IDLE,
        message: `No new accessible jobs found on ${t.name} right now.`
      }), { portalId: t.id, status: "completed", processed: 0 };
    const ce = t.supportsParallel ? Math.max(1, Math.min(t.maxConcurrency || 1, Pi)) : 1;
    let ie = Number((G = d == null ? void 0 : d.progress) == null ? void 0 : G.current) || 0, Me = 0, Fe = !1;
    const tt = async () => {
      for (; Me < O.length; ) {
        const J = g();
        if (J) {
          await E({
            status: J === "paused" ? R.PAUSED : R.STOPPED,
            stage: J,
            message: J === "paused" ? "Paused by user." : "Stopped by user."
          });
          return;
        }
        if (!u && Number.isInteger(i) && i > 0 && !(b ? b.tryReserve() : ie < i)) {
          Fe = !0;
          const Pe = await S();
          await E({
            status: R.WAITING,
            stage: T.READY_FOR_REVIEW,
            pauseReason: "limit_reached",
            message: `Application limit reached (${i} started, ${Pe} confirmed).`,
            progress: { submittedCount: Pe, current: ie, total: O.length }
          });
          return;
        }
        const Ne = Me;
        Me += 1;
        const Q = O[Ne];
        L.add(Q.key), ie += 1, await E({
          status: R.RUNNING,
          stage: T.OPENING_JOB,
          message: `Preparing ${Q.title || "application"} (${Ne + 1}/${O.length}) on ${t.name}...`,
          progress: { current: ie, total: O.length }
        }), await A({
          userId: n,
          job: Q,
          parentTaskId: e,
          originListingTabId: j,
          mode: se.AUTONOMOUS,
          portalId: t.id,
          portalName: t.name,
          profile: f,
          resume: s,
          allowAiAnswers: !!p,
          syncBackend: l,
          removeCompletedOnSubmit: !0,
          shouldStop: () => !!g(),
          getStopReason: () => g() === "paused" ? T.PAUSED : T.STOPPED
        });
      }
    }, z = [];
    for (let J = 0; J < ce; J += 1)
      z.push(tt());
    await Promise.all(z);
    const Ie = await S();
    return !g() && !Fe && await E({
      status: Ie > 0 ? R.COMPLETED : R.WAITING,
      stage: Ie > 0 ? T.SUBMITTED : T.MONITORING_PAGE,
      message: `Processed ${ie} job${ie === 1 ? "" : "s"} on ${t.name} (${Ie} confirmed submission${Ie === 1 ? "" : "s"}).`,
      progress: {
        current: ie,
        total: O.length,
        submittedCount: Ie
      }
    }), { portalId: t.id, status: Fe ? "limit_reached" : "done", processed: ie };
  } catch (P) {
    return await E({
      status: R.FAILED,
      stage: T.ERROR,
      error: (P == null ? void 0 : P.message) || "Portal worker error.",
      message: (P == null ? void 0 : P.message) || `Error running ${t.name}.`
    }), { portalId: t.id, status: "failed", processed: 0 };
  } finally {
    Jr(v);
  }
}
async function ja({
  userId: e,
  selectedPortalIds: t = [],
  applicationLimit: n = null,
  // null = Unlimited
  unlimited: r = !0,
  profile: o = null,
  resume: i = null,
  allowAiAnswers: u = !1,
  syncBackend: f = !1,
  existingParentTask: s = null
}, p = {}) {
  var E, M, x;
  const a = Zr(p.chromeApi), c = p.portals || await ki(e, { chromeApi: a }), d = (t.length > 0 ? t : (s == null ? void 0 : s.selectedPortalIds) || []).map((F) => Li(F, c)).filter(Boolean);
  if (d.length === 0)
    return { ok: !1, error: "Select at least one portal to start Autonomous Apply." };
  const b = ((E = s == null ? void 0 : s.progress) == null ? void 0 : E.unlimited) !== void 0 && t.length === 0 ? !!s.progress.unlimited : !!r || n === null || n === "", m = n ?? ((M = s == null ? void 0 : s.progress) == null ? void 0 : M.targetLimit), h = b ? null : Math.max(1, Math.min(500, Math.floor(Number(m) || 10))), A = (s == null ? void 0 : s.taskId) || ar("auto_run"), k = s != null && s.createdAt && Date.parse(s.createdAt) || Date.now(), N = /* @__PURE__ */ new Set(), { query: _, location: S } = Ni(o, i), I = p.upsertTask || ((F) => Et(F, { chromeApi: a, syncBackend: f }));
  if (!zr(A))
    return { ok: !1, alreadyRunning: !0, parentTaskId: A };
  const C = s ? (await qn({ userId: e, workflow: _e.AUTO_APPLY }, { chromeApi: a })).filter(
    (F) => F.parentTaskId === A && F.portalId && F.taskId.startsWith("portal_")
  ) : [], v = new Map(C.map((F) => [F.portalId, F]));
  for (const F of C)
    for (const G of ((x = F.recovery) == null ? void 0 : x.processedJobUrls) || [])
      N.add(G);
  let L = C.reduce(
    (F, G) => {
      var P;
      return F + (Number((P = G.progress) == null ? void 0 : P.current) || 0);
    },
    0
  );
  const g = {
    tryReserve() {
      return b || !h ? !0 : L >= h ? !1 : (L += 1, !0);
    },
    getReserved() {
      return L;
    }
  };
  await I({
    taskId: A,
    userId: e,
    workflow: _e.AUTO_APPLY,
    mode: se.AUTONOMOUS,
    selectedPortalIds: d.map((F) => F.id),
    allowAiAnswers: !!u,
    portalName: d.map((F) => F.name).join(", "),
    status: R.RUNNING,
    stage: T.SEARCHING_JOBS,
    message: `Running Autonomous Apply across ${d.length} portal${d.length === 1 ? "" : "s"} (${b ? "Unlimited" : `Limit: ${h}`}).`,
    progress: {
      current: L,
      total: d.length,
      submittedCount: 0,
      targetLimit: h,
      unlimited: b
    }
  });
  try {
    const F = p.sleepFn || sr, G = d.map(
      (O, ce) => (async () => (ce > 0 && await F(ce * 250), Ui(
        {
          parentTaskId: A,
          portal: O,
          userId: e,
          query: _,
          location: S,
          applicationLimit: h,
          unlimited: b,
          profile: o,
          resume: i,
          allowAiAnswers: !!u,
          seenJobUrls: N,
          sessionStartMs: k,
          syncBackend: f,
          existingPortalTask: v.get(O.id) || null,
          slotAllocator: g
        },
        p
      )))()
    ), P = await Promise.all(G), j = P.reduce((O, ce) => O + (ce.processed || 0), 0), D = await (p.countConfirmed ? p.countConfirmed() : yi(e, { chromeApi: a, sinceMs: k, parentTaskId: A })), K = dt(A), y = K === "stopped" ? R.STOPPED : K === "paused" ? R.PAUSED : D > 0 ? R.COMPLETED : R.WAITING;
    return await I({
      taskId: A,
      userId: e,
      workflow: _e.AUTO_APPLY,
      mode: se.AUTONOMOUS,
      selectedPortalIds: d.map((O) => O.id),
      allowAiAnswers: !!u,
      status: y,
      stage: K === "stopped" ? T.STOPPED : K === "paused" ? T.PAUSED : D > 0 ? T.SUBMITTED : T.READY_FOR_REVIEW,
      message: K === "stopped" ? `Stopped (${j} processed, ${D} confirmed).` : `Processed ${j} application${j === 1 ? "" : "s"} across ${d.length} portal${d.length === 1 ? "" : "s"} (${D} confirmed).`,
      progress: {
        current: j,
        total: j,
        submittedCount: D,
        targetLimit: h,
        unlimited: b
      }
    }), { ok: !0, parentTaskId: A, totalProcessed: j, confirmed: D, results: P };
  } finally {
    Jr(A);
  }
}
async function Bu({
  userId: e,
  listingTabId: t,
  listingUrl: n = "",
  applicationLimit: r = null,
  unlimited: o = !0,
  profile: i = null,
  resume: u = null,
  allowAiAnswers: f = !1,
  syncBackend: s = !1
}, p = {}) {
  const a = Zr(p.chromeApi), c = p.runApplication || Gt, l = p.sleepFn || sr, b = await (p.discoverListing || (async (g) => {
    if (!(await Ze(g, { chromeApi: a })).ok) return { ok: !1, cards: [] };
    try {
      return await a.tabs.sendMessage(g, {
        type: U.AGENT_DISCOVER_LISTING
      }) || { ok: !1, cards: [] };
    } catch {
      return { ok: !1, cards: [] };
    }
  }))(t), m = Array.isArray(b == null ? void 0 : b.cards) ? b.cards : [], h = /* @__PURE__ */ new Set(), A = [];
  for (const g of m) {
    const E = (g == null ? void 0 : g.url) || "";
    if (!/^https?:\/\//i.test(E) || Hn({ url: E, title: g.title || "" })) continue;
    const M = or({ url: E, company: g.company || "", title: g.title || "" });
    h.has(M) || await zn(e, { url: E, company: g.company || "", title: g.title || "" }, { chromeApi: a }) || (h.add(M), A.push({
      id: g.listingId || E,
      key: M,
      title: g.title || "",
      company: g.company || "",
      location: g.location || "",
      url: E,
      descriptionExcerpt: g.descriptionExcerpt || ""
    }));
  }
  const N = !!o || r === null || r === "" ? A.length : Math.max(1, Math.min(A.length, Math.floor(Number(r) || 10))), _ = A.slice(0, N);
  if (_.length === 0)
    return { ok: !1, totalFound: m.length, started: 0, error: "No eligible job cards found on this listing page." };
  const S = ar("listing_batch"), I = [..._], C = [], v = async (g) => {
    for (g > 0 && await l(g * 250); I.length > 0 && !dt(S); ) {
      const E = I.shift();
      if (!E) break;
      try {
        const M = await c({
          userId: e,
          job: E,
          parentTaskId: S,
          originListingTabId: t,
          mode: se.AUTONOMOUS,
          profile: i,
          resume: u,
          allowAiAnswers: !!f,
          syncBackend: s,
          removeCompletedOnSubmit: !0,
          shouldStop: () => !!dt(S)
        });
        C.push(M);
      } catch (M) {
        C.push({ stage: T.ERROR, error: (M == null ? void 0 : M.message) || "Task error" });
      } finally {
      }
    }
  }, L = Math.max(1, Math.min(Pi, _.length));
  return await Promise.all(Array.from({ length: L }, (g, E) => v(E))), await Wn(S, { userId: e, chromeApi: a }).catch(() => {
  }), {
    ok: !0,
    batchTaskId: S,
    listingUrl: n,
    totalFound: m.length,
    started: _.length,
    results: C
  };
}
const St = "autofy_ui_preferences", $u = "autofy_ui_preferences:", Yu = new Set(Object.values($e)), un = Object.freeze({
  confirmBeforeOverwrite: !0,
  showCompletionHints: !0,
  autofillMode: $e.AUTO_WITH_AI_ANSWERS,
  autofillConsentGranted: !1,
  aiAnswersOptIn: !1
}), Ba = /* @__PURE__ */ new Map();
function Vu(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Ku(e) {
  return !!(e != null && e.storage && e.storage.local);
}
function qu(e = "") {
  const t = String(e || "").trim();
  return t ? `${$u}${t}` : St;
}
function $a(e = {}) {
  const t = !!e.aiAnswersOptIn, n = Yu.has(e.autofillMode) ? e.autofillMode : $e.AUTO_HIGH_CONFIDENCE, r = n === $e.AUTO_WITH_AI_ANSWERS && !t ? $e.AUTO_HIGH_CONFIDENCE : n;
  return {
    confirmBeforeOverwrite: !!(e.confirmBeforeOverwrite ?? un.confirmBeforeOverwrite),
    showCompletionHints: !!(e.showCompletionHints ?? un.showCompletionHints),
    autofillMode: r,
    autofillConsentGranted: !!e.autofillConsentGranted,
    aiAnswersOptIn: t
  };
}
async function jn({ userId: e = "", chromeApi: t = Vu() } = {}) {
  const n = qu(e);
  if (!Ku(t)) {
    const r = Ba.get(n) || (e ? Ba.get(St) : null) || un;
    return $a(r);
  }
  try {
    const r = e ? [n, St] : [St], o = await t.storage.local.get(r), i = (o == null ? void 0 : o[n]) || (e ? o == null ? void 0 : o[St] : null);
    return e && !(o != null && o[n]) && (o != null && o[St]) && t.storage.local.set({ [n]: o[St] }).catch(() => {
    }), $a({
      ...un,
      ...i || {}
    });
  } catch {
    return { ...un };
  }
}
const Wu = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, mr = 10, Hu = 25, Ri = 250, Ya = "autofy_auto_email_state_v2", ye = Object.freeze({
  PENDING: "pending",
  SENDING: "sending",
  SENT: "sent",
  FAILED: "failed",
  UNCERTAIN: "uncertain"
});
function Va(e = "") {
  return Wu.test(String(e || "").trim());
}
function zu(e = "") {
  const t = String(e || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
  return `send_${Date.now()}_${Math.random().toString(36).slice(2, 10)}_${t || "mail"}`;
}
function Ju(e = []) {
  const t = [], n = [], r = [], o = [], i = [];
  for (const u of Array.isArray(e) ? e : [])
    if (u)
      switch (u.status) {
        case ye.SENDING:
          n.push(u);
          break;
        case ye.SENT:
          r.push(u);
          break;
        case ye.FAILED:
          o.push(u);
          break;
        case ye.UNCERTAIN:
          i.push(u);
          break;
        default:
          t.push(u);
          break;
      }
  return { pending: t, sending: n, sent: r, failed: o, uncertain: i };
}
function Xu(e) {
  var n, r, o, i, u;
  if ((e == null ? void 0 : e.ok) === !0)
    return ((n = e.data) == null ? void 0 : n.sent) === !0 && ((r = e.data) != null && r.messageId) ? {
      status: ye.SENT,
      messageId: String(e.data.messageId),
      attachedResume: !!((o = e.data) != null && o.attachedResume),
      fileName: ((i = e.data) == null ? void 0 : i.fileName) || null,
      sentAt: ((u = e.data) == null ? void 0 : u.sentAt) || (/* @__PURE__ */ new Date()).toISOString(),
      error: "",
      errorCode: ""
    } : {
      status: ye.UNCERTAIN,
      error: "Delivery unconfirmed by Gmail. Check your Sent folder before retrying.",
      errorCode: "GMAIL_UNCONFIRMED_SEND"
    };
  const t = String((e == null ? void 0 : e.code) || "");
  return (e == null ? void 0 : e.status) === 0 || (e == null ? void 0 : e.status) === 504 || t === "NETWORK_ERROR" || t === "GMAIL_TIMEOUT" || t === "GMAIL_UNCONFIRMED_SEND" ? {
    status: ye.UNCERTAIN,
    error: (e == null ? void 0 : e.error) || "Delivery could not be confirmed. Check your Sent folder before retrying.",
    errorCode: t || "GMAIL_UNCONFIRMED_SEND"
  } : {
    status: ye.FAILED,
    error: (e == null ? void 0 : e.error) || "Could not send email.",
    errorCode: t
  };
}
async function Qu({
  queue: e = [],
  targetIds: t = [],
  sentKeyHistory: n = [],
  sendOne: r,
  delayMs: o = Ri,
  sleep: i = (s) => new Promise((p) => setTimeout(p, s)),
  onProgress: u = () => {
  },
  onItemUpdate: f = () => {
  }
} = {}) {
  const s = new Set(Array.isArray(n) ? n : []), p = new Set(Array.isArray(t) ? t : []);
  let a = (Array.isArray(e) ? e : []).map((I) => ({ ...I }));
  const c = a.filter(
    (I) => p.has(I.id) && I.status !== ye.SENT && !s.has(I.idempotencyKey)
  ), l = [], d = [];
  let b = !1, m = "", h = !1, A = "", k = !1, N = "", _ = 0;
  const S = (I, C) => {
    a = a.map((v) => v.id === I ? { ...v, ...C } : v), f(a, I, C);
  };
  for (let I = 0; I < c.length; I += 1) {
    const C = c[I], v = String(C.recipientEmail || "").trim().toLowerCase();
    u({
      current: I + 1,
      total: c.length,
      email: v,
      id: C.id
    }), I > 0 && o > 0 && await i(o), S(C.id, {
      status: ye.SENDING,
      error: "",
      errorCode: ""
    }), _ += 1;
    let L;
    try {
      L = await r({
        ...C,
        recipientEmail: v,
        subject: String(C.subject || "").trim(),
        body: String(C.body || "").trim()
      });
    } catch {
      S(C.id, {
        status: ye.UNCERTAIN,
        error: "Network interrupted. Check your Sent folder before retrying.",
        errorCode: "NETWORK_ERROR"
      });
      continue;
    }
    if (!(L != null && L.ok) && (L == null ? void 0 : L.status) === 401) {
      S(C.id, {
        status: ye.FAILED,
        error: L.error || "Session expired. Please sign in again.",
        errorCode: "SESSION_EXPIRED"
      }), b = !0, m = L.error || "Session expired. Please sign in again.";
      break;
    }
    const g = Xu(L);
    if (g.status === ye.SENT) {
      s.add(C.idempotencyKey), l.push(C.id), d.push(C.idempotencyKey), S(C.id, g);
      continue;
    }
    if (S(C.id, g), g.errorCode === "GMAIL_AUTH_FAILED" || g.errorCode === "GMAIL_TOKEN_EXPIRED" || g.errorCode === "MISSING_GMAIL_SEND_SCOPE" || L != null && L.needsReauth) {
      h = !0, A = g.error;
      break;
    }
    if (g.errorCode === "GMAIL_RATE_LIMITED") {
      k = !0, N = g.error;
      break;
    }
  }
  return {
    queue: a,
    newlySentIds: l,
    newlySentKeys: d,
    targetedCount: c.length,
    attemptedCount: _,
    unauthorizedHit: b,
    unauthorizedError: m,
    gmailAuthFailed: h,
    gmailAuthError: A,
    rateLimited: k,
    rateLimitError: N
  };
}
function Di(e = "") {
  const t = String(e || "").trim();
  return t ? `${Ya}:${t}` : Ya;
}
function Zu(e, { preserveSending: t = !1 } = {}) {
  if (!e || typeof e != "object" || !e.id) return null;
  const n = String(e.status || ye.PENDING), r = n === ye.SENDING && !t ? ye.UNCERTAIN : Object.values(ye).includes(n) ? n : ye.PENDING, o = r === ye.SENT && !e.messageId ? ye.UNCERTAIN : r;
  return {
    id: String(e.id).slice(0, 120),
    recipientEmail: String(e.recipientEmail || "").slice(0, 254),
    companyName: String(e.companyName || "").slice(0, 180),
    jobTitle: String(e.jobTitle || "").slice(0, 180),
    subject: String(e.subject || "").slice(0, 200),
    body: String(e.body || "").slice(0, 12e3),
    attachResume: !!e.attachResume,
    status: o,
    idempotencyKey: typeof e.idempotencyKey == "string" && e.idempotencyKey.trim() ? e.idempotencyKey.trim().slice(0, 160) : zu(e.recipientEmail),
    error: n === ye.SENDING && !t ? "Interrupted while sending. Check your Sent folder before retrying." : String(e.error || "").slice(0, 500),
    errorCode: String(e.errorCode || "").slice(0, 80),
    messageId: e.messageId ? String(e.messageId).slice(0, 160) : null,
    attachedResume: !!e.attachedResume,
    fileName: e.fileName ? String(e.fileName).slice(0, 120) : null,
    sentAt: e.sentAt ? String(e.sentAt) : null,
    warnings: Array.isArray(e.warnings) ? e.warnings.map((i) => String(i || "").slice(0, 240)).filter(Boolean).slice(0, 2) : []
  };
}
function vi(e = {}, t = {}) {
  const n = e && typeof e == "object" ? e : {}, r = Array.isArray(n.emailInputs) && n.emailInputs.length > 0 ? n.emailInputs.slice(0, mr).map((s) => String(s || "")) : [""], o = Array.isArray(n.queue) ? n.queue.map((s) => Zu(s, t)).filter(Boolean).slice(0, Hu) : [], i = Array.isArray(n.sentKeyHistory) ? Array.from(
    new Set(
      n.sentKeyHistory.filter((s) => typeof s == "string" && s.trim().length > 0).map((s) => s.trim().slice(0, 160))
    )
  ).slice(-100) : [], u = Number.isInteger(n.batchSentCount) && n.batchSentCount >= 0 ? n.batchSentCount : 0, f = n.lastBatchSuccess && typeof n.lastBatchSuccess == "object" && Number.isInteger(n.lastBatchSuccess.count) && n.lastBatchSuccess.count > 0 ? {
    count: n.lastBatchSuccess.count,
    sentAt: Number(n.lastBatchSuccess.sentAt) || Date.now()
  } : null;
  return {
    emailInputs: r,
    jobData: String(n.jobData || ""),
    extraNotes: String(n.extraNotes || ""),
    selectedDetectedEmails: Array.isArray(n.selectedDetectedEmails) ? n.selectedDetectedEmails.map((s) => String(s || "").trim().toLowerCase()).filter(Va).slice(0, mr) : [],
    serverDetectedEmails: Array.isArray(n.serverDetectedEmails) ? n.serverDetectedEmails.map((s) => String(s || "").trim().toLowerCase()).filter(Va).slice(0, mr) : [],
    defaultAttachResume: n.defaultAttachResume !== void 0 ? !!n.defaultAttachResume : void 0,
    queue: o,
    batchSentCount: u,
    sentKeyHistory: i,
    lastBatchSuccess: f,
    updatedAt: Date.now()
  };
}
function Mi() {
  return typeof chrome > "u" || !chrome.storage ? null : chrome.storage.local && typeof chrome.storage.local.get == "function" ? chrome.storage.local : chrome.storage.session && typeof chrome.storage.session.get == "function" ? chrome.storage.session : null;
}
async function Ka(e = "", t = Mi(), n = {}) {
  if (!t || typeof t.get != "function") return null;
  const r = Di(e);
  try {
    const o = await t.get(r);
    return !o || !o[r] ? null : vi(o[r], n);
  } catch {
    return null;
  }
}
async function ed(e = "", t = {}, n = Mi()) {
  if (!n || typeof n.set != "function") return !1;
  const r = Di(e);
  try {
    return await n.set({ [r]: vi(t) }), !0;
  } catch {
    return !1;
  }
}
const Mr = "autofy_fill_sessions_v1", td = 720 * 60 * 1e3, nd = 12, Fi = 12, rd = 650, At = /* @__PURE__ */ new Set(), st = /* @__PURE__ */ new Set();
let xi = {};
function Ye(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function ad(e) {
  return `fs_${e}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function Fr(e = {}, t = Date.now()) {
  const n = Object.entries(e || {}).filter(([, o]) => {
    if (!o || typeof o != "object" || !Number.isInteger(o.tabId)) return !1;
    const i = Number(o.updatedAtMs || Date.parse(o.updatedAt || ""));
    return Number.isNaN(i) ? !1 : t - i <= td;
  });
  n.sort(
    (o, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(o[1].updatedAtMs || Date.parse(o[1].updatedAt || 0))
  );
  const r = {};
  for (const [o, i] of n.slice(0, nd))
    r[o] = i;
  return r;
}
async function _n(e = Ye()) {
  var n;
  const t = (n = e == null ? void 0 : e.storage) == null ? void 0 : n.local;
  if (!t || typeof t.get != "function")
    return Fr(xi);
  try {
    const r = await t.get(Mr);
    return Fr((r == null ? void 0 : r[Mr]) || {});
  } catch {
    return {};
  }
}
async function ea(e, t = Ye()) {
  var o;
  const n = Fr(e);
  xi = n;
  const r = (o = t == null ? void 0 : t.storage) == null ? void 0 : o.local;
  if (r && typeof r.set == "function")
    try {
      await r.set({ [Mr]: n });
    } catch {
    }
  return n;
}
function od(e, t = Ye()) {
  var n;
  if (!(!e || !((n = t == null ? void 0 : t.runtime) != null && n.sendMessage)))
    try {
      const r = t.runtime.sendMessage({
        type: U.FILL_SESSION_UPDATED,
        tabId: e.tabId,
        session: e
      });
      r && typeof r.catch == "function" && r.catch(() => {
      });
    } catch {
    }
}
async function Bt(e, { expectedUrl: t = "", userId: n = "", chromeApi: r = Ye() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const i = (await _n(r))[String(e)] || null;
  if (!i || n && i.userId && i.userId !== String(n))
    return null;
  if (t) {
    const u = Zn(t);
    if (u && i.origin && i.origin !== u)
      return null;
  }
  return i;
}
async function id({ userId: e = "", chromeApi: t = Ye() } = {}) {
  const n = await _n(t);
  return Object.values(n).filter((r) => !e || !r.userId || r.userId === String(e)).sort((r, o) => Number(o.updatedAtMs || 0) - Number(r.updatedAtMs || 0));
}
async function ve(e, t = {}, { chromeApi: n = Ye(), nowMs: r = Date.now(), broadcast: o = !0 } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const i = await _n(n), u = String(e), f = i[u] || null, s = t.url !== void 0 ? t.url : (f == null ? void 0 : f.url) || "", p = t.origin !== void 0 ? t.origin : Zn(s) || (f == null ? void 0 : f.origin) || null, c = !!(f != null && f.origin && p && f.origin !== p) || !f ? {
    sessionId: ad(e),
    tabId: e,
    url: s,
    origin: p,
    lifecycleState: re.READY_TO_FILL,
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
    startedAt: new Date(r).toISOString()
  } : f, l = Array.isArray(t.processedStepFingerprints) ? Array.from(
    /* @__PURE__ */ new Set([
      ...Array.isArray(c.processedStepFingerprints) ? c.processedStepFingerprints : [],
      ...t.processedStepFingerprints
    ])
  ).slice(-30) : Array.isArray(c.processedStepFingerprints) ? c.processedStepFingerprints : [], d = {
    ...c,
    ...t,
    processedStepFingerprints: l,
    stepCount: t.stepCount !== void 0 ? Math.max(Number(c.stepCount) || 0, Number(t.stepCount) || 0, l.length) : Math.max(Number(c.stepCount) || 0, l.length),
    tabId: e,
    url: s,
    origin: p,
    updatedAtMs: r,
    updatedAt: new Date(r).toISOString()
  };
  return i[u] = d, await ea(i, n), o && od(d, n), d;
}
async function Gi(e, { chromeApi: t = Ye() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return;
  st.add(e), At.delete(e);
  const n = await _n(t);
  Object.prototype.hasOwnProperty.call(n, String(e)) && (delete n[String(e)], await ea(n, t));
}
async function sd({ chromeApi: e = Ye() } = {}) {
  const t = await _n(e), n = /* @__PURE__ */ new Set([
    re.FILLING,
    re.CONTINUING,
    re.DETECTING_NEXT
  ]);
  let r = 0;
  const o = Date.now();
  for (const i of Object.values(t))
    n.has(i.lifecycleState) && !At.has(i.tabId) && (i.lifecycleState = i.autoContinue ? re.WAITING_TRANSITION : re.PAUSED, i.updatedAtMs = o, i.updatedAt = new Date(o).toISOString(), r += 1);
  return r > 0 && await ea(t, e), { recovered: r };
}
async function cd(e, { userId: t = "", chromeApi: n = Ye() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const r = await Bt(e, { userId: t, chromeApi: n });
  return t && !r || (st.add(e), await Hl(e).catch(() => {
  }), !r) ? null : ve(
    e,
    {
      lifecycleState: re.PAUSED,
      autoContinue: !1
    },
    { chromeApi: n }
  );
}
async function ji({
  tabId: e,
  userId: t = "",
  url: n = "",
  jobContext: r = null,
  jobContextId: o = null,
  allowAiAnswers: i = !1,
  isContinuation: u = !1,
  profile: f = null,
  resume: s = null,
  savedMemories: p = null,
  aiAnswersOverride: a = null
}, c = {}) {
  var C, v, L, g, E, M, x, F, G, P, j, D, K, y, O, ce, ie, Me, Fe, tt;
  const l = Ye(c.chromeApi);
  if (!Number.isInteger(e) || e <= 0)
    return { ok: !1, error: "Invalid browser tab identifier." };
  if (At.has(e))
    return { ok: !1, busy: !0, error: "Automation is already running on this tab." };
  At.add(e), st.delete(e);
  const d = c.prepareFormScanOnTab || Wl, b = c.executeAutofillOnTab || oi, m = c.executeRepeatableSectionsOnTab || si, h = c.fetchProfile || ln, A = c.fetchCurrentResume || cn, k = c.fetchAnswerMemories || ho, N = c.loadPersonalLibrarySafe || ai, _ = c.getLocalSavedAnswers || Do, S = c.generateApplicationAnswers || _o, I = c.runContextResumeUpload || qo;
  try {
    const z = await Bt(e, { chromeApi: l }), Ie = n || (z == null ? void 0 : z.url) || "", J = t || (z == null ? void 0 : z.userId) || "", Ne = i !== void 0 ? !!i : !!(z != null && z.allowAiAnswers), Q = r || (z == null ? void 0 : z.jobContext) || null;
    let le = await ve(
      e,
      {
        userId: J,
        url: Ie,
        allowAiAnswers: Ne,
        jobContext: Q,
        lifecycleState: u ? re.CONTINUING : re.FILLING,
        autoContinue: !0,
        error: ""
      },
      { chromeApi: l }
    );
    const Pe = await d(e);
    if (!(Pe != null && Pe.ok) || !((C = Pe.result) != null && C.ok))
      return le = await ve(
        e,
        {
          lifecycleState: re.FAILED,
          autoContinue: !1,
          error: (Pe == null ? void 0 : Pe.error) || "Could not scan this application tab."
        },
        { chromeApi: l }
      ), { ok: !1, session: le, error: le.error };
    const q = Pe.result, Ve = ((v = q == null ? void 0 : q.stepInfo) == null ? void 0 : v.stepFingerprint) || null;
    if (st.has(e))
      return le = await ve(
        e,
        {
          detection: q,
          fieldsCount: ((L = q == null ? void 0 : q.fields) == null ? void 0 : L.length) || 0,
          currentStepKey: Ve,
          lifecycleState: re.PAUSED,
          autoContinue: !1
        },
        { chromeApi: l }
      ), { ok: !0, session: le, stoppedEarly: !0 };
    if ((g = q == null ? void 0 : q.stepInfo) != null && g.captchaDetected)
      return le = await ve(
        e,
        {
          detection: q,
          fieldsCount: ((E = q == null ? void 0 : q.fields) == null ? void 0 : E.length) || 0,
          currentStepKey: Ve,
          lifecycleState: re.WAITING_USER_INPUT,
          autoContinue: !0,
          error: ""
        },
        { chromeApi: l }
      ), { ok: !0, session: le, pausedForCaptcha: !0 };
    if (!((M = q == null ? void 0 : q.fields) != null && M.length))
      return le = await ve(
        e,
        {
          detection: q,
          fieldsCount: 0,
          currentStepKey: Ve,
          lifecycleState: re.WAITING_TRANSITION,
          autoContinue: !!u
        },
        { chromeApi: l }
      ), { ok: !0, session: le, noFields: !0 };
    let ue = f, Oe = s, Nt = p, Ot = null;
    const nt = [];
    nt.push(
      Promise.resolve().then(() => N({ userId: J })).then((H) => {
        Ot = H || null;
      }).catch(() => {
        Ot = null;
      })
    ), ue || nt.push(
      h().then((H) => {
        var de;
        H != null && H.ok && (ue = ((de = H.data) == null ? void 0 : de.profile) || null);
      })
    ), Oe || nt.push(
      A().then((H) => {
        var de;
        H != null && H.ok && (Oe = ((de = H.data) == null ? void 0 : de.resume) || null);
      })
    ), Nt || nt.push(
      Promise.all([
        J ? _(J, { chromeApi: l }) : Promise.resolve([]),
        k(100)
      ]).then(([H, de]) => {
        var Jt;
        Nt = [...de != null && de.ok && Array.isArray((Jt = de.data) == null ? void 0 : Jt.items) ? de.data.items : [], ...H];
      })
    ), await Promise.all(nt);
    const Yt = !!Oe, hn = (Oe == null ? void 0 : Oe.resumeVersion) || (Oe == null ? void 0 : Oe.updatedAt) || null, Vt = (((x = ue == null ? void 0 : ue.education) == null ? void 0 : x.length) || 0) > 0 || (((F = ue == null ? void 0 : ue.experience) == null ? void 0 : F.length) || 0) + (((G = ue == null ? void 0 : ue.internships) == null ? void 0 : G.length) || 0) > 0 || (((P = ue == null ? void 0 : ue.projects) == null ? void 0 : P.length) || 0) > 0 || (((j = ue == null ? void 0 : ue.certifications) == null ? void 0 : j.length) || 0) > 0;
    let ft = $o({
      fields: q.fields || [],
      profile: ue,
      answerMemories: Nt || [],
      personalLibrary: Ot,
      jobContext: Q || {},
      hasUploadedResume: Yt,
      deferRepeatableSections: Vt
    }), ze = Array.isArray(a) ? a : [];
    const Kt = Ho(ft);
    if (Ne && Kt.length > 0 && ze.length === 0)
      try {
        const H = await S({
          questions: Kt,
          jobContext: {
            jobTitle: (Q == null ? void 0 : Q.jobTitle) || (q == null ? void 0 : q.jobTitle) || "",
            companyName: (Q == null ? void 0 : Q.companyName) || (q == null ? void 0 : q.companyName) || "",
            location: (Q == null ? void 0 : Q.location) || "",
            jobDescription: (Q == null ? void 0 : Q.jobDescription) || ""
          }
        });
        H != null && H.ok && Array.isArray((D = H.data) == null ? void 0 : D.answers) && (ze = H.data.answers);
      } catch {
      }
    ze.length > 0 && (ft = zo(ft, ze));
    const Sn = Xo(ft, {
      allowAiAnswers: Ne
    });
    le = await ve(
      e,
      {
        detection: q,
        fieldsCount: q.fields.length,
        currentStepKey: Ve,
        resumeVersion: hn,
        resumeFileName: (Oe == null ? void 0 : Oe.originalFileName) || "",
        aiAnswers: ze,
        lifecycleState: re.FILLING
      },
      { chromeApi: l }
    );
    const Re = await b(e, Sn);
    if (!(Re != null && Re.ok))
      return le = await ve(
        e,
        {
          lifecycleState: re.FAILED,
          autoContinue: !1,
          error: (Re == null ? void 0 : Re.error) || "Autofill execution failed.",
          retryCount: (Number(le.retryCount) || 0) + 1
        },
        { chromeApi: l }
      ), { ok: !1, session: le, error: le.error };
    const Ct = Array.isArray(Re.results) ? Re.results : [];
    let Se = Re.summary ? { ...Re.summary } : null;
    const kt = [], qt = Ko(q.fields || []);
    if (!(Se != null && Se.stoppedEarly) && !st.has(e) && qt.resumeUploadFields.length > 0 && Yt) {
      const H = o || Yo({
        url: Ie || ((K = q == null ? void 0 : q.stepInfo) == null ? void 0 : K.sanitizedUrl) || "",
        jobTitle: (Q == null ? void 0 : Q.jobTitle) || (q == null ? void 0 : q.jobTitle) || "",
        companyName: (Q == null ? void 0 : Q.companyName) || (q == null ? void 0 : q.companyName) || "",
        tabId: e
      }), de = await I({
        userId: J,
        jobContextId: H,
        originalResume: Oe,
        targetTabId: e,
        resumeUploadFields: qt.resumeUploadFields,
        downloadOriginal: mo,
        downloadJobSpecific: go,
        uploadFile: ii
      }).catch(() => null);
      de != null && de.attempted && (de.verified ? kt.push(`Resume attached (${de.fileName}).`) : de.manualFallback && kt.push(`Resume needs manual upload (${de.fileName}).`));
    }
    let Lt = null;
    if (!(Se != null && Se.stoppedEarly) && !st.has(e) && Vt) {
      const H = await m(e, ue).catch(() => null);
      H != null && H.ok && ((y = H.sections) == null ? void 0 : y.length) > 0 && (Lt = H, Se = {
        ...Se,
        stoppedEarly: !!(Se != null && Se.stoppedEarly || (O = H.summary) != null && O.stoppedEarly),
        repeatableEntriesAdded: Number(((ce = H.summary) == null ? void 0 : ce.entriesAdded) || 0),
        repeatableEntriesFilled: Number(((ie = H.summary) == null ? void 0 : ie.entriesFilled) || 0),
        repeatableEntriesFailed: Number(((Me = H.summary) == null ? void 0 : Me.entriesFailed) || 0)
      });
    }
    const Wt = Array.from(
      /* @__PURE__ */ new Set([...le.processedStepFingerprints || [], ...Ve ? [Ve] : []])
    ).slice(-30), Ht = Wt.length, Tn = !!(Se != null && Se.stoppedEarly || st.has(e)), An = !!((Fe = q == null ? void 0 : q.stepInfo) != null && Fe.hasSubmitControl) && !((tt = q == null ? void 0 : q.stepInfo) != null && tt.hasNextControl), zt = Ct.some(
      (H) => (H == null ? void 0 : H.outcome) === "failed_verification" || (H == null ? void 0 : H.outcome) === "manual_action_required"
    );
    let rt = re.WAITING_TRANSITION, at = !0;
    return Tn ? (rt = re.PAUSED, at = !1) : An ? (rt = zt ? re.WAITING_USER_INPUT : re.COMPLETED, at = !1) : zt ? (rt = re.WAITING_USER_INPUT, at = !0) : Ht >= Fi && (rt = re.WAITING_USER_INPUT, at = !1), le = await ve(
      e,
      {
        detection: q,
        fieldsCount: q.fields.length,
        currentStepKey: Ve,
        processedStepFingerprints: Wt,
        stepCount: Ht,
        fillResults: Ct,
        aiAnswers: ze,
        lastSummary: Se,
        repeatableSummary: Lt,
        docNotices: kt,
        lifecycleState: rt,
        autoContinue: at,
        error: ""
      },
      { chromeApi: l }
    ), { ok: !0, session: le, results: Ct, summary: Se, repeatableSummary: Lt };
  } catch (z) {
    const Ie = String((z == null ? void 0 : z.message) || "Unexpected error during autofill.");
    return { ok: !1, session: await ve(
      e,
      {
        lifecycleState: re.FAILED,
        autoContinue: !1,
        error: Ie
      },
      { chromeApi: l }
    ), error: Ie };
  } finally {
    At.delete(e), st.delete(e);
  }
}
async function Bi({ tabId: e, url: t = "", detection: n = null }, r = {}) {
  var c, l, d;
  const o = Ye(r.chromeApi);
  if (!Number.isInteger(e) || e <= 0 || At.has(e))
    return { continued: !1, reason: "locked_or_invalid" };
  const i = await Bt(e, { expectedUrl: t, chromeApi: o });
  if (!i || !i.autoContinue)
    return { continued: !1, reason: "no_active_session" };
  if (!(/* @__PURE__ */ new Set([
    re.WAITING_TRANSITION,
    re.WAITING_USER_INPUT
  ])).has(i.lifecycleState))
    return { continued: !1, reason: "state_not_continuable" };
  const f = ((c = n == null ? void 0 : n.stepInfo) == null ? void 0 : c.stepFingerprint) || "";
  if (!f)
    return { continued: !1, reason: "missing_fingerprint" };
  if ((i.processedStepFingerprints || []).includes(f))
    return { continued: !1, reason: "already_processed_step" };
  if ((i.stepCount || 0) >= Fi)
    return { continued: !1, reason: "max_steps_reached" };
  if ((l = n == null ? void 0 : n.stepInfo) != null && l.captchaDetected)
    return await ve(
      e,
      {
        detection: n,
        currentStepKey: f,
        lifecycleState: re.WAITING_USER_INPUT
      },
      { chromeApi: o }
    ), { continued: !1, reason: "captcha_detected" };
  if (!((d = n == null ? void 0 : n.fields) != null && d.length))
    return { continued: !1, reason: "no_fields_yet" };
  await ve(
    e,
    {
      lifecycleState: re.DETECTING_NEXT,
      currentStepKey: f,
      detection: n,
      url: t || i.url
    },
    { chromeApi: o }
  ), await (r.waitFn || ((b) => new Promise((m) => setTimeout(m, b))))(rd);
  const p = await Bt(e, { expectedUrl: t, chromeApi: o });
  if (!p || !p.autoContinue || At.has(e))
    return { continued: !1, reason: "cancelled_during_wait" };
  const a = await ji(
    {
      tabId: e,
      userId: p.userId,
      url: t || p.url,
      jobContext: p.jobContext,
      allowAiAnswers: p.allowAiAnswers,
      isContinuation: !0
    },
    r
  );
  return { continued: !!(a != null && a.ok), result: a };
}
async function ta({ taskId: e, kind: t = "cta_retry", targetTabId: n = null } = {}) {
  var c, l, d, b, m, h, A, k, N, _, S, I, C, v, L;
  if (!e || iu(e)) return;
  const r = await He(e).catch(() => null);
  if (!r || r.workflow !== _e.AUTO_APPLY || r.status === R.STOPPED || r.status === R.PAUSED || r.status === R.SUBMITTED || r.status === R.COMPLETED || r.status === R.FAILED) {
    await Ee(e).catch(() => {
    });
    const g = Number.isInteger(n) ? n : r == null ? void 0 : r.tabId;
    Number.isInteger(g) && g > 0 && chrome.tabs.sendMessage(g, { type: U.AGENT_STOP_CTA_WATCH }).catch(() => {
    });
    return;
  }
  const o = Number.isInteger(n) && n > 0 ? n : r.tabId;
  if (!Number.isInteger(o) || o <= 0) return;
  const i = r.stage === T.WAITING_FOR_LOGIN || r.stage === T.WAITING_FOR_OTP || r.stage === T.WAITING_FOR_CAPTCHA, u = r.stage === T.MONITORING_PAGE || r.stage === T.SEARCHING_CTA || ((l = (c = r.recovery) == null ? void 0 : c.ctaRetry) == null ? void 0 : l.phase) === "monitoring" || ((b = (d = r.recovery) == null ? void 0 : d.ctaRetry) == null ? void 0 : b.phase) === "retrying";
  if (t === "blocker_watch" || i) {
    const g = await chrome.tabs.sendMessage(o, { type: U.AGENT_INSPECT_PAGE, targetJob: r.jobContext }).catch(() => null);
    if (!(g != null && g.ok)) {
      await Be(e, 3e4, { kind: "blocker_watch" }).catch(() => {
      });
      return;
    }
    if (g.captchaDetected || g.otpRequired || g.loginRequired) {
      await Be(e, 3e4, { kind: "blocker_watch" }).catch(() => {
      });
      return;
    }
  } else if (!u)
    return;
  const [f, s, p] = await Promise.all([
    ln().catch(() => null),
    cn().catch(() => null),
    jn({ userId: r.userId }).catch(() => ({}))
  ]), a = !!r.allowAiAnswers && Fn(p);
  await Ee(e).catch(() => {
  }), Gt({
    userId: r.userId,
    taskId: r.taskId,
    parentTaskId: r.parentTaskId || null,
    mode: r.mode || se.AUTONOMOUS,
    portalId: r.portalId || "",
    portalName: r.portalName || "",
    existingTabId: o,
    existingSession: {
      id: r.taskId,
      taskId: r.taskId,
      userId: r.userId,
      tabId: o,
      childTabIds: ((m = r.recovery) == null ? void 0 : m.childTabIds) || [],
      mode: r.mode || se.AUTONOMOUS,
      portalId: r.portalId || "",
      portalName: r.portalName || "",
      job: r.jobContext || {},
      currentUrl: ((h = r.recovery) == null ? void 0 : h.lastUrl) || ((A = r.jobContext) == null ? void 0 : A.url) || "",
      stepCount: ((k = r.progress) == null ? void 0 : k.stepsCompleted) || 0,
      entryHops: ((N = r.recovery) == null ? void 0 : N.entryHops) || 0,
      filledTotal: ((_ = r.progress) == null ? void 0 : _.filledCount) || 0,
      clickedNextFingerprints: ((S = r.recovery) == null ? void 0 : S.clickedNextFingerprints) || [],
      actionSignatures: ((I = r.recovery) == null ? void 0 : I.actionSignatures) || [],
      ctaRetry: ((C = r.recovery) == null ? void 0 : C.ctaRetry) || null,
      completedSteps: [],
      filledValues: [],
      aiDecisions: r.aiDecisions || [],
      manualItems: r.manualItems || []
    },
    profile: f != null && f.ok && ((v = f.data) == null ? void 0 : v.profile) || null,
    resume: s != null && s.ok && ((L = s.data) == null ? void 0 : L.resume) || null,
    allowAiAnswers: a,
    syncBackend: !0,
    startFromMonitor: u && !i
  }).catch(() => {
  });
}
var qa, Wa;
(Wa = (qa = chrome.alarms) == null ? void 0 : qa.onAlarm) != null && Wa.addListener && chrome.alarms.onAlarm.addListener((e) => {
  const t = Ql((e == null ? void 0 : e.name) || "");
  t != null && t.taskId && ta({ taskId: t.taskId, kind: t.kind }).catch(() => {
  });
});
const Dn = /* @__PURE__ */ new Map();
function na() {
  zi(), vs(), sd().catch(() => {
  }), du().catch(() => {
  });
}
async function $i(e, t) {
  var n;
  if (!(!Number.isInteger(e) || e <= 0 || !/^https?:\/\//i.test(t || "")) && !xl(t).skipFormScan)
    try {
      let r = "";
      try {
        r = `${new URL(t).origin}/*`;
      } catch {
        return;
      }
      if ((n = chrome.permissions) != null && n.contains && !await chrome.permissions.contains({ origins: [r] }))
        return;
      const o = await Ze(e);
      if (!(o != null && o.ok)) return;
      const i = await chrome.tabs.sendMessage(e, {
        type: U.DETECTION_SCAN
      });
      i != null && i.ok && (await Vn(e, {
        url: t,
        detection: i
      }).catch(() => {
      }), await Bi({ tabId: e, url: t, detection: i }).catch(() => {
      }));
    } catch {
    }
}
na();
chrome.runtime.onInstalled.addListener((e) => {
  na(), console.info(`[${Ki}] Service worker installed (reason: ${e.reason}).`);
});
var Ha;
(Ha = chrome.runtime.onStartup) != null && Ha.addListener && chrome.runtime.onStartup.addListener(() => {
  na();
});
function on(e) {
  if ((e == null ? void 0 : e.id) !== chrome.runtime.id) return !1;
  if (!(e != null && e.tab)) return !0;
  const t = chrome.runtime.getURL(""), n = String(e.url || ""), r = String(e.tab.url || n);
  return n.startsWith(t) && r.startsWith(t);
}
function It(e) {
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
var za, Ja;
(Ja = (za = chrome.tabs) == null ? void 0 : za.onActivated) != null && Ja.addListener && chrome.tabs.onActivated.addListener((e) => {
  var t;
  Number.isInteger(e == null ? void 0 : e.tabId) && ((t = chrome.tabs) != null && t.get && chrome.tabs.get(e.tabId).then((n) => {
    (n == null ? void 0 : n.status) === "complete" && /^https?:\/\//i.test(n.url || "") && $i(n.id, n.url).catch(() => {
    });
  }).catch(() => {
  }), It({
    changeKind: "activated",
    tabId: e.tabId,
    windowId: e.windowId ?? null
  }));
});
var Xa, Qa;
(Qa = (Xa = chrome.tabs) == null ? void 0 : Xa.onUpdated) != null && Qa.addListener && chrome.tabs.onUpdated.addListener((e, t, n) => {
  if (Number.isInteger(e) && (t.url || t.status === "complete")) {
    const r = t.url || (n == null ? void 0 : n.url) || "";
    t.url && Vn(e, { url: r }).catch(() => {
    }), t.status === "complete" && /^https?:\/\//i.test(r) && ($i(e, r).catch(() => {
    }), Qr(e).then((o) => {
      if (!(!o || o.workflow !== _e.AUTO_APPLY)) {
        if (o.status === R.WAITING && o.pauseReason === "awaiting_user_submission") {
          Ii({
            taskId: o.taskId,
            tabId: e,
            userId: o.userId
          }, { syncBackend: !0 }).catch(() => {
          });
          return;
        }
        o.status === R.WAITING && (o.stage === T.WAITING_FOR_LOGIN || o.stage === T.WAITING_FOR_OTP || o.stage === T.WAITING_FOR_CAPTCHA) && ta({
          taskId: o.taskId,
          kind: "blocker_watch",
          targetTabId: e
        }).catch(() => {
        });
      }
    }).catch(() => {
    })), It({
      changeKind: t.url ? "url_changed" : "reloaded",
      tabId: e,
      windowId: (n == null ? void 0 : n.windowId) ?? null,
      url: r || void 0,
      status: t.status || void 0
    });
  }
});
var Za, eo;
(eo = (Za = chrome.tabs) == null ? void 0 : Za.onCreated) != null && eo.addListener && chrome.tabs.onCreated.addListener((e) => {
  Number.isInteger(e == null ? void 0 : e.id) && Number.isInteger(e == null ? void 0 : e.openerTabId) && (ac(e.id, e.openerTabId).catch(() => {
  }), Qr(e.openerTabId).then((t) => {
    t && t.workflow === _e.AUTO_APPLY && (t.status === R.RUNNING || t.status === R.WAITING) && pi(t.taskId, e.id).catch(() => {
    });
  }).catch(() => {
  }));
});
var to, no;
(no = (to = chrome.tabs) == null ? void 0 : to.onRemoved) != null && no.addListener && chrome.tabs.onRemoved.addListener((e) => {
  Ws(e).catch(() => {
  }), oc(e).catch(() => {
  }), Gi(e).catch(() => {
  }), Qr(e).then((t) => {
    t && (t.status === R.RUNNING || t.status === R.WAITING) && (Ee(t.taskId).catch(() => {
    }), bi(t.taskId, {
      reason: "Application tab was closed. Click Open or Resume to continue this job.",
      syncBackend: !0
    }).catch(() => {
    }));
  }).catch(() => {
  }), It({
    changeKind: "removed",
    tabId: e
  });
});
var ro, ao;
(ao = (ro = chrome.windows) == null ? void 0 : ro.onFocusChanged) != null && ao.addListener && chrome.windows.onFocusChanged.addListener((e) => {
  !Number.isInteger(e) || e < 0 || It({
    changeKind: "activated",
    tabId: null,
    windowId: e
  });
});
var oo, io;
(io = (oo = chrome.permissions) == null ? void 0 : oo.onAdded) != null && io.addListener && chrome.permissions.onAdded.addListener(() => {
  It({
    changeKind: "permission_granted",
    tabId: null
  });
});
var so, co;
(co = (so = chrome.permissions) == null ? void 0 : so.onRemoved) != null && co.addListener && chrome.permissions.onRemoved.addListener(() => {
  It({
    changeKind: "permission_revoked",
    tabId: null
  });
});
chrome.runtime.onMessage.addListener((e, t, n) => {
  var r, o, i, u, f, s, p;
  if ((e == null ? void 0 : e.type) === U.GOOGLE_SIGN_IN)
    return on(t) ? (Ns().then((a) => {
      n(a);
    }).catch((a) => {
      const c = String((a == null ? void 0 : a.message) || "").trim();
      n({
        ok: !1,
        error: c ? `Unexpected error during Google sign-in: ${c}` : "An unexpected error occurred during Google sign-in."
      });
    }), !0) : (n({
      ok: !1,
      error: "Google Sign-In request was rejected (untrusted extension context)."
    }), !1);
  if ((e == null ? void 0 : e.type) === U.AGENT_DOM_SIGNAL && (t == null ? void 0 : t.id) === chrome.runtime.id && Number.isInteger((r = t == null ? void 0 : t.tab) == null ? void 0 : r.id) && (e != null && e.taskId))
    return ta({
      taskId: String(e.taskId),
      targetTabId: t.tab.id
    }).catch(() => {
    }), n({ ok: !0 }), !1;
  if ((e == null ? void 0 : e.type) === U.CONTENT_NAV_CHANGED && (t == null ? void 0 : t.id) === chrome.runtime.id && Number.isInteger((o = t == null ? void 0 : t.tab) == null ? void 0 : o.id)) {
    const a = t.tab.id, c = typeof e.url == "string" ? e.url : t.tab.url || "";
    return Vn(a, { url: c }).catch(() => {
    }), It({
      changeKind: "spa_nav",
      tabId: a,
      windowId: t.tab.windowId ?? null,
      url: c || void 0
    }), n({ ok: !0 }), !1;
  }
  if ((e == null ? void 0 : e.type) === U.DETECTION_UPDATED && (t == null ? void 0 : t.id) === chrome.runtime.id && Number.isInteger((i = t == null ? void 0 : t.tab) == null ? void 0 : i.id)) {
    const a = t.tab.id, c = typeof e.tabUrl == "string" ? e.tabUrl : t.tab.url || "";
    return (u = e.result) != null && u.ok && (Vn(a, {
      url: c,
      detection: e.result,
      ...e.transitionDetected ? { fillResults: [], aiAnswers: [], lastSummary: null } : {}
    }).catch(() => {
    }), Bi({
      tabId: a,
      url: c,
      detection: e.result
    }).catch(() => {
    })), !1;
  }
  if (!on(t))
    return !1;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_START) {
    const a = e == null ? void 0 : e.tabId;
    return !Number.isInteger(a) || a <= 0 ? (n({ ok: !1, error: "Valid tabId is required." }), !1) : (ae().then((c) => {
      var d, b;
      const l = ((d = c == null ? void 0 : c.user) == null ? void 0 : d.id) || ((b = c == null ? void 0 : c.user) == null ? void 0 : b._id) || "";
      return l ? ji({
        tabId: a,
        userId: l,
        url: e.url || "",
        jobContext: e.jobContext || null,
        jobContextId: e.jobContextId || null,
        allowAiAnswers: !!e.allowAiAnswers,
        isContinuation: !!e.isContinuation
      }) : (n({ ok: !1, status: 401, error: "Please sign in to continue." }), null);
    }).then((c) => {
      c !== null && n(c);
    }).catch(() => n({ ok: !1, error: "Background fill session failed." })), !0);
  }
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_GET)
    return ae().then((a) => {
      var l, d;
      const c = ((l = a == null ? void 0 : a.user) == null ? void 0 : l.id) || ((d = a == null ? void 0 : a.user) == null ? void 0 : d._id) || "";
      return Bt(e == null ? void 0 : e.tabId, { expectedUrl: (e == null ? void 0 : e.url) || "", userId: c });
    }).then((a) => n({ ok: !0, session: a })).catch(() => n({ ok: !1, session: null })), !0;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_LIST)
    return ae().then((a) => {
      var l, d;
      const c = ((l = a == null ? void 0 : a.user) == null ? void 0 : l.id) || ((d = a == null ? void 0 : a.user) == null ? void 0 : d._id) || "";
      return id({ userId: c });
    }).then((a) => n({ ok: !0, sessions: a })).catch(() => n({ ok: !0, sessions: [] })), !0;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_STOP)
    return ae().then((a) => {
      var l, d;
      const c = ((l = a == null ? void 0 : a.user) == null ? void 0 : l.id) || ((d = a == null ? void 0 : a.user) == null ? void 0 : d._id) || "";
      return cd(e == null ? void 0 : e.tabId, { userId: c });
    }).then((a) => n({ ok: !0, session: a })).catch(() => n({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_UPDATE)
    return ae().then((a) => {
      var l, d;
      const c = ((l = a == null ? void 0 : a.user) == null ? void 0 : l.id) || ((d = a == null ? void 0 : a.user) == null ? void 0 : d._id) || "";
      return c ? ve(e == null ? void 0 : e.tabId, { ...(e == null ? void 0 : e.patch) || {}, userId: c }) : (n({ ok: !1, status: 401 }), null);
    }).then((a) => {
      a !== null && n({ ok: !0, session: a });
    }).catch(() => n({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_CLEAR)
    return ae().then(async (a) => {
      var d, b;
      const c = ((d = a == null ? void 0 : a.user) == null ? void 0 : d.id) || ((b = a == null ? void 0 : a.user) == null ? void 0 : b._id) || "";
      if (!c) {
        n({ ok: !1, status: 401 });
        return;
      }
      await Bt(e == null ? void 0 : e.tabId, { userId: c }) && await Gi(e == null ? void 0 : e.tabId), n({ ok: !0 });
    }).catch(() => n({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_LIST)
    return ae().then(async (a) => {
      var b, m;
      const c = ((b = a == null ? void 0 : a.user) == null ? void 0 : b.id) || ((m = a == null ? void 0 : a.user) == null ? void 0 : m._id) || "";
      if (!c) {
        n({ ok: !1, status: 401, error: "Please sign in to continue.", tasks: [] });
        return;
      }
      const l = (e == null ? void 0 : e.activeOnly) !== !1;
      l && await lu({ userId: c, workflow: _e.AUTO_APPLY });
      const d = await qn({
        userId: c,
        workflow: _e.AUTO_APPLY,
        status: e.status || "",
        activeOnly: l
      });
      n({ ok: !0, tasks: d });
    }).catch(() => n({ ok: !0, tasks: [] })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_START_ASSISTED)
    return ae().then(async (a) => {
      var k, N, _, S, I;
      const c = ((k = a == null ? void 0 : a.user) == null ? void 0 : k.id) || ((N = a == null ? void 0 : a.user) == null ? void 0 : N._id) || "";
      if (!c) {
        n({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const l = Number.isInteger(e.tabId) ? e.tabId : null;
      if (!l && !((_ = e.job) != null && _.url)) {
        n({ ok: !1, error: "Open a job page tab first." });
        return;
      }
      const [d, b, m] = await Promise.all([
        e.profile ? Promise.resolve({ ok: !0, data: { profile: e.profile } }) : ln(),
        e.resume ? Promise.resolve({ ok: !0, data: { resume: e.resume } }) : cn(),
        jn({ userId: c })
      ]);
      if ((d == null ? void 0 : d.status) === 401 || (b == null ? void 0 : b.status) === 401) {
        n({ ok: !1, status: 401, error: "Your session expired. Please sign in again." });
        return;
      }
      const h = !!e.allowAiAnswers && Fn(m), A = e.taskId || `assisted_${l || "tab"}_${Date.now()}`;
      n({ ok: !0, taskId: A, started: !0 }), Gt({
        userId: c,
        taskId: A,
        mode: se.ASSISTED,
        existingTabId: l,
        job: e.job || {},
        profile: d != null && d.ok && ((S = d.data) == null ? void 0 : S.profile) || null,
        resume: b != null && b.ok && ((I = b.data) == null ? void 0 : I.resume) || null,
        allowAiAnswers: h,
        syncBackend: !0
      }).catch(() => {
      });
    }).catch(() => n({ ok: !1, error: "Could not start Assisted Apply." })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_START_AUTONOMOUS)
    return ae().then(async (a) => {
      var N, _, S, I, C, v;
      const c = ((N = a == null ? void 0 : a.user) == null ? void 0 : N.id) || ((_ = a == null ? void 0 : a.user) == null ? void 0 : _._id) || "";
      if (!c) {
        n({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const l = Array.isArray(e.selectedPortalIds) ? e.selectedPortalIds : [];
      if (l.length === 0 && !((S = e.job) != null && S.url) && !Number.isInteger(e.listingTabId)) {
        n({ ok: !1, error: "Select at least one portal." });
        return;
      }
      const [d, b, m] = await Promise.all([
        e.profile ? Promise.resolve({ ok: !0, data: { profile: e.profile } }) : ln(),
        e.resume ? Promise.resolve({ ok: !0, data: { resume: e.resume } }) : cn(),
        jn({ userId: c })
      ]);
      if ((d == null ? void 0 : d.status) === 401 || (b == null ? void 0 : b.status) === 401) {
        n({ ok: !1, status: 401, error: "Your session expired. Please sign in again." });
        return;
      }
      const h = d != null && d.ok && ((I = d.data) == null ? void 0 : I.profile) || null, A = b != null && b.ok && ((C = b.data) == null ? void 0 : C.resume) || null, k = !!e.allowAiAnswers && Fn(m);
      if (Number.isInteger(e.listingTabId) && e.listingTabId > 0) {
        n({ ok: !0, started: !0, multiJob: !0 }), Bu({
          userId: c,
          listingTabId: e.listingTabId,
          listingUrl: e.listingUrl || "",
          applicationLimit: e.unlimited ? null : e.applicationLimit,
          unlimited: !!e.unlimited,
          profile: h,
          resume: A,
          allowAiAnswers: k,
          syncBackend: !0
        }).catch(() => {
        });
        return;
      }
      if ((v = e.job) != null && v.url && l.length === 0) {
        const L = e.taskId || `auto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        n({ ok: !0, taskId: L, started: !0 }), Gt({
          userId: c,
          taskId: L,
          mode: se.AUTONOMOUS,
          job: e.job,
          profile: h,
          resume: A,
          allowAiAnswers: k,
          syncBackend: !0,
          removeCompletedOnSubmit: !0
        }).catch(() => {
        });
        return;
      }
      n({ ok: !0, started: !0 }), ja({
        userId: c,
        selectedPortalIds: l,
        applicationLimit: e.unlimited ? null : e.applicationLimit,
        unlimited: !!e.unlimited,
        profile: h,
        resume: A,
        allowAiAnswers: k,
        syncBackend: !0
      }).catch(() => {
      });
    }).catch(() => n({ ok: !1, error: "Could not start Autonomous Apply." })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_PAUSE)
    return ae().then(async (a) => {
      var b, m;
      const c = ((b = a == null ? void 0 : a.user) == null ? void 0 : b.id) || ((m = a == null ? void 0 : a.user) == null ? void 0 : m._id) || "";
      if (!c) {
        n({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const l = await He(e == null ? void 0 : e.taskId, { userId: c });
      if (!l || l.workflow !== _e.AUTO_APPLY) {
        n({ ok: !1, error: "Auto Apply task not found." });
        return;
      }
      const d = await bi(e.taskId, {
        userId: c,
        reason: (e == null ? void 0 : e.reason) || "Paused by user.",
        syncBackend: !0
      });
      n({ ok: !!d, task: d });
    }).catch(() => n({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_STOP)
    return ae().then(async (a) => {
      var m, h;
      const c = ((m = a == null ? void 0 : a.user) == null ? void 0 : m.id) || ((h = a == null ? void 0 : a.user) == null ? void 0 : h._id) || "";
      if (!c) {
        n({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const l = await He(e == null ? void 0 : e.taskId, { userId: c });
      if (!l || l.workflow !== _e.AUTO_APPLY) {
        n({ ok: !1, error: "Auto Apply task not found." });
        return;
      }
      const d = await br(e.taskId, {
        userId: c,
        reason: (e == null ? void 0 : e.reason) || "Stopped by user.",
        syncBackend: !0,
        removeOnStop: !0
      }), b = await qn({ userId: c, workflow: _e.AUTO_APPLY });
      for (const A of b)
        A.parentTaskId === e.taskId && await br(A.taskId, {
          userId: c,
          reason: "Stopped with parent task.",
          syncBackend: !0,
          removeOnStop: !0
        }).catch(() => {
        });
      n({ ok: !!d, task: d });
    }).catch(() => n({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_DELETE)
    return ae().then(async (a) => {
      var d, b;
      const c = ((d = a == null ? void 0 : a.user) == null ? void 0 : d.id) || ((b = a == null ? void 0 : a.user) == null ? void 0 : b._id) || "";
      if (!c) {
        n({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const l = await He(e == null ? void 0 : e.taskId, { userId: c });
      if (!l || l.workflow !== _e.AUTO_APPLY) {
        n({ ok: !1, error: "Auto Apply task not found." });
        return;
      }
      await br(e.taskId, {
        userId: c,
        reason: "Removed by user.",
        syncBackend: !0,
        removeOnStop: !0
      }), n({ ok: !0 });
    }).catch(() => n({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_STOP_ALL)
    return ae().then(async (a) => {
      var d, b;
      const c = ((d = a == null ? void 0 : a.user) == null ? void 0 : d.id) || ((b = a == null ? void 0 : a.user) == null ? void 0 : b._id) || "";
      if (!c) {
        n({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const l = await uu({
        userId: c,
        workflow: _e.AUTO_APPLY,
        syncBackend: !0,
        removeOnStop: !0
      });
      n({ ok: !0, stoppedCount: l.stoppedCount });
    }).catch(() => n({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_RESUME) {
    const a = e == null ? void 0 : e.taskId;
    return ae().then(async (c) => {
      var _, S, I, C, v, L, g, E, M, x, F, G, P, j, D, K, y, O, ce, ie;
      const l = ((_ = c == null ? void 0 : c.user) == null ? void 0 : _.id) || ((S = c == null ? void 0 : c.user) == null ? void 0 : S._id) || "";
      if (!l) {
        n({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const d = await He(a, { userId: l });
      if (!d || d.workflow !== _e.AUTO_APPLY) {
        n({ ok: !1, error: "Task not found." });
        return;
      }
      cu(a);
      const [b, m, h] = await Promise.all([
        ln(),
        cn(),
        jn({ userId: l })
      ]);
      if ((b == null ? void 0 : b.status) === 401 || (m == null ? void 0 : m.status) === 401) {
        n({ ok: !1, status: 401, error: "Your session expired. Please sign in again." });
        return;
      }
      const A = b != null && b.ok && ((I = b.data) == null ? void 0 : I.profile) || null, k = m != null && m.ok && ((C = m.data) == null ? void 0 : C.resume) || null, N = !!d.allowAiAnswers && Fn(h);
      if (d.taskId.startsWith("auto_run_")) {
        n({ ok: !0, resumed: !0, taskId: a, kind: "multi_portal" }), ja({
          userId: l,
          selectedPortalIds: d.selectedPortalIds || [],
          applicationLimit: (v = d.progress) != null && v.unlimited ? null : (L = d.progress) == null ? void 0 : L.targetLimit,
          unlimited: !!((g = d.progress) != null && g.unlimited),
          profile: A,
          resume: k,
          allowAiAnswers: N,
          syncBackend: !0,
          existingParentTask: d
        }).catch(() => {
        });
        return;
      }
      if (d.taskId.startsWith("portal_") && d.portalId) {
        const Me = await ki(l), Fe = Li(d.portalId, Me);
        if (!Fe) {
          n({ ok: !1, error: "Portal configuration not found." });
          return;
        }
        const { query: tt, location: z } = Ni(A, k), Ie = new Set(((E = d.recovery) == null ? void 0 : E.processedJobUrls) || []);
        n({ ok: !0, resumed: !0, taskId: a, kind: "portal_worker" }), Ui({
          parentTaskId: d.parentTaskId || d.taskId,
          portal: Fe,
          userId: l,
          query: tt,
          location: z,
          applicationLimit: (M = d.progress) != null && M.unlimited ? null : (x = d.progress) == null ? void 0 : x.targetLimit,
          unlimited: !!((F = d.progress) != null && F.unlimited),
          profile: A,
          resume: k,
          allowAiAnswers: N,
          seenJobUrls: Ie,
          sessionStartMs: Date.parse(d.createdAt || "") || Date.now(),
          syncBackend: !0,
          existingPortalTask: d
        }).catch(() => {
        });
        return;
      }
      n({ ok: !0, resumed: !0, taskId: a, kind: "single_job" }), Gt({
        userId: l,
        taskId: d.taskId,
        parentTaskId: d.parentTaskId || null,
        mode: d.mode || se.AUTONOMOUS,
        portalId: d.portalId || "",
        portalName: d.portalName || "",
        existingTabId: d.tabId,
        existingSession: {
          id: d.taskId,
          taskId: d.taskId,
          userId: l,
          tabId: d.tabId,
          mode: d.mode || se.AUTONOMOUS,
          portalId: d.portalId || "",
          portalName: d.portalName || "",
          job: d.jobContext || {},
          currentUrl: ((G = d.recovery) == null ? void 0 : G.lastUrl) || ((P = d.jobContext) == null ? void 0 : P.url) || "",
          stepCount: ((j = d.progress) == null ? void 0 : j.stepsCompleted) || 0,
          entryHops: ((D = d.recovery) == null ? void 0 : D.entryHops) || 0,
          filledTotal: ((K = d.progress) == null ? void 0 : K.filledCount) || 0,
          clickedNextFingerprints: ((y = d.recovery) == null ? void 0 : y.clickedNextFingerprints) || [],
          actionSignatures: ((O = d.recovery) == null ? void 0 : O.actionSignatures) || [],
          childTabIds: ((ce = d.recovery) == null ? void 0 : ce.childTabIds) || [],
          ctaRetry: ((ie = d.recovery) == null ? void 0 : ie.ctaRetry) || null,
          completedSteps: [],
          filledValues: [],
          aiDecisions: d.aiDecisions || [],
          manualItems: d.manualItems || []
        },
        profile: A,
        resume: k,
        allowAiAnswers: N,
        syncBackend: !0
      }).catch(() => {
      });
    }).catch(() => n({ ok: !1, error: "Could not resume task." })), !0;
  }
  if ((e == null ? void 0 : e.type) === U.TASK_CHECK_SUBMISSION)
    return ae().then(async (a) => {
      var b, m;
      const c = ((b = a == null ? void 0 : a.user) == null ? void 0 : b.id) || ((m = a == null ? void 0 : a.user) == null ? void 0 : m._id) || "";
      if (!c) {
        n({ ok: !1, status: 401, confirmed: !1 });
        return;
      }
      const l = await He(e == null ? void 0 : e.taskId, { userId: c });
      if (!l || l.workflow !== _e.AUTO_APPLY) {
        n({ ok: !1, confirmed: !1 });
        return;
      }
      const d = await Ii(
        { taskId: l.taskId, tabId: (e == null ? void 0 : e.tabId) ?? l.tabId, userId: c },
        { syncBackend: !0 }
      );
      n(d);
    }).catch(() => n({ ok: !1, confirmed: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_REGISTER || (e == null ? void 0 : e.type) === U.TASK_UPDATE)
    return ae().then(async (a) => {
      var d, b;
      const c = ((d = a == null ? void 0 : a.user) == null ? void 0 : d.id) || ((b = a == null ? void 0 : a.user) == null ? void 0 : b._id) || "";
      if (!c) {
        n({ ok: !1, status: 401 });
        return;
      }
      const l = await Et(
        { ...(e == null ? void 0 : e.task) || {}, userId: c },
        { syncBackend: !!(e != null && e.syncBackend) }
      );
      n({ ok: !!l, task: l });
    }).catch(() => n({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.PING)
    return n({ ok: !0, source: "background" }), !1;
  if ((e == null ? void 0 : e.type) === U.GMAIL_STATUS)
    return ae().then(async (a) => {
      var d, b, m, h, A, k;
      const c = ((d = a == null ? void 0 : a.user) == null ? void 0 : d.id) || ((b = a == null ? void 0 : a.user) == null ? void 0 : b._id) || "", l = await Nn();
      if (l != null && l.ok) {
        n({
          ok: !0,
          connected: !!((m = l.data) != null && m.connected),
          scope: ((h = l.data) == null ? void 0 : h.scope) || null,
          connectedAt: ((A = l.data) == null ? void 0 : A.connectedAt) || null,
          needsReconnect: !!((k = l.data) != null && k.needsReconnect),
          mode: "server"
        });
        return;
      }
      if ((l == null ? void 0 : l.status) === 404) {
        n({ ok: !0, ...ga(c), mode: "local" });
        return;
      }
      n({ ok: !0, ...ga(c), mode: "local" });
    }).catch(() => n({ ok: !0, connected: !1, expiresAt: null, scope: null })), !0;
  if ((e == null ? void 0 : e.type) === U.GMAIL_CONNECT)
    return on(t) ? (ae().then(async (a) => {
      var b, m, h;
      const c = ((b = a == null ? void 0 : a.user) == null ? void 0 : b.id) || ((m = a == null ? void 0 : a.user) == null ? void 0 : m._id) || "", l = await Nn();
      if (l != null && l.ok) {
        if ((h = l.data) != null && h.connected && !(e != null && e.forceConsent)) {
          n({
            ok: !0,
            connected: !0,
            scope: l.data.scope,
            connectedAt: l.data.connectedAt,
            reused: !0,
            mode: "server"
          });
          return;
        }
        const A = await Ds();
        if (A.ok) {
          n(A);
          return;
        }
        if (A.status !== 404) {
          n({
            ok: !1,
            code: A.code,
            error: A.error
          });
          return;
        }
      }
      const d = await kn({
        userId: c,
        forceConsent: !!(e != null && e.forceConsent),
        allowInteractive: (e == null ? void 0 : e.allowInteractive) !== !1
      });
      if (!d.ok) {
        n({
          ok: !1,
          code: d.code,
          needsReauth: !!d.needsReauth,
          error: d.error
        });
        return;
      }
      n({
        ok: !0,
        connected: !0,
        scope: d.scope,
        expiresAt: d.expiresAt,
        reused: !!d.reused,
        source: d.source,
        mode: "local"
      });
    }).catch(
      () => n({
        ok: !1,
        error: "An unexpected error occurred during Gmail authorization."
      })
    ), !0) : (n({ ok: !1, error: "Gmail authorization request was rejected." }), !1);
  if ((e == null ? void 0 : e.type) === U.GMAIL_DISCONNECT)
    return ae().then(async (a) => {
      var l, d;
      const c = ((l = a == null ? void 0 : a.user) == null ? void 0 : l.id) || ((d = a == null ? void 0 : a.user) == null ? void 0 : d._id) || "";
      return await os().catch(() => {
      }), Us(c);
    }).then((a) => n(a)).catch(() => {
      Cn(), n({ ok: !0, connected: !1 });
    }), !0;
  if ((e == null ? void 0 : e.type) === U.AUTO_EMAIL_STATUS)
    return ae().then((a) => {
      var d, b;
      const c = ((d = a == null ? void 0 : a.user) == null ? void 0 : d.id) || ((b = a == null ? void 0 : a.user) == null ? void 0 : b._id) || "", l = c && Dn.get(c) || null;
      n({ ok: !0, sending: !!l, sendProgress: (l == null ? void 0 : l.progress) || null });
    }).catch(() => n({ ok: !0, sending: !1, sendProgress: null })), !0;
  if ((e == null ? void 0 : e.type) === U.GMAIL_SEND_BATCH) {
    if (!on(t))
      return n({ ok: !1, error: "Email batch request was rejected." }), !1;
    const a = Array.isArray(e == null ? void 0 : e.targetIds) ? e.targetIds : [];
    return ae().then(async (c) => {
      var k, N;
      const l = ((k = c == null ? void 0 : c.user) == null ? void 0 : k.id) || ((N = c == null ? void 0 : c.user) == null ? void 0 : N._id) || "";
      if (!l) {
        n({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const d = await Ka(l), b = Array.isArray(e == null ? void 0 : e.queue) && e.queue.length > 0 ? e.queue : (d == null ? void 0 : d.queue) || [], m = Array.isArray(e == null ? void 0 : e.sentKeyHistory) ? e.sentKeyHistory : (d == null ? void 0 : d.sentKeyHistory) || [], h = Number.isInteger(e == null ? void 0 : e.batchSentCount) ? e.batchSentCount : (d == null ? void 0 : d.batchSentCount) || 0;
      if (!a.length || !b.length) {
        n({ ok: !1, error: "No pending emails to send." });
        return;
      }
      const A = (_) => {
        try {
          const S = chrome.runtime.sendMessage({
            type: U.AUTO_EMAIL_UPDATED,
            userId: l,
            ..._
          });
          S && typeof S.catch == "function" && S.catch(() => {
          });
        } catch {
        }
      };
      Dn.set(l, { progress: { current: 1, total: a.length, email: "", id: "" } }), n({ ok: !0, accepted: !0, total: a.length });
      try {
        const _ = await Nn(), S = async (j) => {
          var K, y;
          if (_ != null && _.ok)
            return (K = _.data) != null && K.connected ? en({
              recipientEmail: j.recipientEmail,
              subject: j.subject,
              body: j.body,
              attachResume: !!j.attachResume,
              idempotencyKey: j.idempotencyKey
            }) : {
              ok: !1,
              status: 403,
              code: (y = _.data) != null && y.needsReconnect ? "GMAIL_RECONNECT_REQUIRED" : "GMAIL_NOT_CONNECTED",
              needsReauth: !0,
              error: "Gmail is not connected yet. Click Connect Gmail once before sending."
            };
          const D = await kn({ userId: l, allowInteractive: !1 });
          return !D.ok || !D.accessToken ? {
            ok: !1,
            status: 403,
            code: D.code || "GMAIL_AUTH_FAILED",
            needsReauth: !!D.needsReauth,
            error: D.error || "Gmail authorization was not completed."
          } : en({
            recipientEmail: j.recipientEmail,
            subject: j.subject,
            body: j.body,
            gmailAccessToken: D.accessToken,
            attachResume: !!j.attachResume,
            idempotencyKey: j.idempotencyKey
          });
        };
        let I = Promise.resolve();
        const C = (j) => (I = I.then(async () => {
          const D = await Ka(l), K = j(D || d || {});
          return await ed(l, K), K;
        }).catch(() => null), I), v = await Qu({
          queue: b,
          targetIds: a,
          sentKeyHistory: m,
          delayMs: Ri,
          sendOne: S,
          onProgress: (j) => {
            Dn.set(l, { progress: j }), A({ sending: !0, sendProgress: j });
          },
          onItemUpdate: (j) => {
            C((D) => ({
              ...D,
              queue: j,
              batchSentCount: h,
              sentKeyHistory: m,
              lastBatchSuccess: null
            })), A({ sending: !0, queue: j });
          }
        }), L = new Set(v.newlySentIds), g = v.queue.filter((j) => !L.has(j.id)), E = h + v.newlySentIds.length, M = Array.from(
          /* @__PURE__ */ new Set([...m, ...v.newlySentKeys])
        ).slice(-100), x = g.length === 0 && E > 0, F = x ? { count: E, sentAt: Date.now() } : null, G = Ju(g), P = {
          queue: x ? [] : g,
          batchSentCount: x ? 0 : E,
          sentKeyHistory: M,
          lastBatchSuccess: F
        };
        await C((j) => ({
          ...j,
          ...P
        })), A({
          sending: !1,
          sendProgress: null,
          queue: P.queue,
          batchSentCount: P.batchSentCount,
          sentKeyHistory: M,
          lastBatchSuccess: F,
          unauthorizedHit: v.unauthorizedHit,
          unauthorizedError: v.unauthorizedError,
          gmailAuthFailed: v.gmailAuthFailed,
          gmailAuthError: v.gmailAuthError,
          rateLimited: v.rateLimited,
          remainingFailedCount: G.failed.length,
          remainingUncertainCount: G.uncertain.length
        });
      } finally {
        Dn.delete(l);
      }
    }).catch(() => n({ ok: !1, error: "Could not start email send batch." })), !0;
  }
  if ((e == null ? void 0 : e.type) === U.GMAIL_SEND_EMAIL) {
    if (!on(t))
      return n({ ok: !1, error: "Email send request was rejected." }), !1;
    const a = (e == null ? void 0 : e.payload) || {};
    return ae().then(async (c) => {
      var h, A, k, N, _;
      const l = ((h = c == null ? void 0 : c.user) == null ? void 0 : h.id) || ((A = c == null ? void 0 : c.user) == null ? void 0 : A._id) || "", d = await Nn();
      if (d != null && d.ok) {
        if (!((k = d.data) != null && k.connected)) {
          n({
            ok: !1,
            status: 403,
            code: (N = d.data) != null && N.needsReconnect ? "GMAIL_RECONNECT_REQUIRED" : "GMAIL_NOT_CONNECTED",
            needsReauth: !0,
            error: (_ = d.data) != null && _.needsReconnect ? "Gmail authorization expired or was revoked. Click Connect Gmail to reconnect." : "Gmail is not connected yet. Click Connect Gmail once before sending."
          });
          return;
        }
        const S = await en({
          recipientEmail: a.recipientEmail,
          subject: a.subject,
          body: a.body,
          attachResume: !!a.attachResume,
          idempotencyKey: a.idempotencyKey
        });
        n(S);
        return;
      }
      const b = await kn({
        userId: l,
        allowInteractive: (e == null ? void 0 : e.allowInteractive) !== !1
      });
      if (!b.ok || !b.accessToken) {
        n({
          ok: !1,
          status: 403,
          code: b.code || "GMAIL_AUTH_FAILED",
          needsReauth: !!b.needsReauth,
          error: b.error || "Gmail authorization was not completed."
        });
        return;
      }
      let m = await en({
        recipientEmail: a.recipientEmail,
        subject: a.subject,
        body: a.body,
        gmailAccessToken: b.accessToken,
        attachResume: !!a.attachResume,
        idempotencyKey: a.idempotencyKey
      });
      if (!m.ok && m.code === "GMAIL_TOKEN_EXPIRED") {
        Cn(l);
        const S = await kn({
          userId: l,
          skipCache: !0,
          allowInteractive: !1
        });
        if (S.ok && S.accessToken)
          m = await en({
            recipientEmail: a.recipientEmail,
            subject: a.subject,
            body: a.body,
            gmailAccessToken: S.accessToken,
            attachResume: !!a.attachResume,
            idempotencyKey: a.idempotencyKey
          });
        else {
          n({
            ok: !1,
            status: 403,
            code: "GMAIL_AUTH_FAILED",
            needsReauth: !0,
            error: "Gmail authorization expired. Click Connect Gmail to reconnect."
          });
          return;
        }
      }
      !m.ok && (m.code === "GMAIL_AUTH_FAILED" || m.code === "GMAIL_TOKEN_EXPIRED") && Cn(l), n(m);
    }).catch(
      () => n({
        ok: !1,
        status: 0,
        code: "NETWORK_ERROR",
        error: "Unable to reach Gmail right now. Check your Sent folder before retrying."
      })
    ), !0;
  }
  if ((e == null ? void 0 : e.type) === U.SIDE_PANEL_OPEN)
    return Ms({ windowId: (e == null ? void 0 : e.windowId) ?? null }).then((a) => n(a)).catch(() => n({ ok: !1, error: "Unable to open side panel." })), !0;
  if ((e == null ? void 0 : e.type) === U.SIGN_OUT)
    return Cn(), ql(), ns().then((a) => n(a)).catch(
      () => n({
        ok: !1,
        error: "Unable to complete sign-out."
      })
    ), !0;
  if ((e == null ? void 0 : e.type) === U.DETECTION_INJECT) {
    const a = e == null ? void 0 : e.tabId;
    if (!Number.isInteger(a) || a <= 0)
      return n({ ok: !1, error: "Invalid active tab identifier." }), !1;
    if (!chrome.scripting || typeof chrome.scripting.executeScript != "function") {
      const l = (((p = (s = (f = chrome.runtime).getManifest) == null ? void 0 : s.call(f)) == null ? void 0 : p.permissions) || []).includes("scripting");
      return n({
        ok: !1,
        code: "SCRIPTING_UNAVAILABLE",
        error: l ? "Chrome scripting API is unavailable in the service worker. Remove and reload Autofy at chrome://extensions." : 'The "scripting" permission is not active yet. Click Reload (↻) on Autofy at chrome://extensions.'
      }), !1;
    }
    return chrome.scripting.executeScript({
      target: { tabId: a },
      files: ["content/contentScript.js"]
    }).then(() => n({ ok: !0 })).catch((c) => {
      const l = Io((c == null ? void 0 : c.message) || "");
      n({
        ok: !1,
        code: l.code,
        error: l.message
      });
    }), !0;
  }
  return !1;
});
