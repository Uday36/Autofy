const Zi = "Autofy", Bn = "google", ge = {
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
}, ho = [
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
}, ie = Object.freeze({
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
}), he = Object.freeze({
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
}), ue = Object.freeze({
  ASSISTED: "assisted",
  AUTONOMOUS: "autonomous"
}), S = {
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
}, es = 3, So = es * 24 * 60 * 60 * 1e3, Ye = {
  ASK_FIRST: "ask_first",
  AUTO_HIGH_CONFIDENCE: "auto_high_confidence",
  AUTO_WITH_AI_ANSWERS: "auto_with_ai_answers"
}, hn = {
  READY: "ready",
  SENSITIVE: "sensitive"
}, ye = Object.freeze({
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
}), St = {
  RESUME_UPLOAD: "resume_upload",
  COVER_LETTER: "cover_letter",
  EMPLOYMENT_QUESTIONS: "employment_questions",
  OPEN_ENDED_QUESTION: "open_ended_question"
}, ts = !1, Aa = "http://localhost:5000";
function rs(e) {
  const t = e.trim();
  if (!t)
    return "";
  try {
    const r = new URL(t);
    return ts && r.protocol, r.protocol !== "http:" && r.protocol !== "https:" ? Aa : t.replace(/\/+$/, "");
  } catch {
    return Aa;
  }
}
const br = Object.freeze({
  apiBaseUrl: rs("http://localhost:5000"),
  googleClientId: "854352469212-bvo01mdu5bhg8j902qcd32ourl8k8rld.apps.googleusercontent.com".trim()
}), et = "fillo_auth_session";
let $n = null;
function Xr() {
  return typeof chrome < "u" && !!(chrome.storage && chrome.storage.local);
}
async function ns() {
  if (!(!Xr() || typeof chrome.storage.local.setAccessLevel != "function"))
    try {
      await chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
    } catch {
    }
}
async function se() {
  if (!Xr())
    return $n;
  const e = await chrome.storage.local.get(et);
  return (e == null ? void 0 : e[et]) || null;
}
async function Ao(e) {
  const t = typeof e.accessTokenExpiresIn == "number" ? Date.now() + e.accessTokenExpiresIn * 1e3 : null, r = {
    accessToken: e.accessToken,
    refreshToken: e.refreshToken,
    accessTokenExpiresAt: t,
    refreshTokenExpiresAt: e.refreshTokenExpiresAt || null,
    user: e.user || null
  };
  return Xr() ? (await chrome.storage.local.set({ [et]: r }), r) : ($n = r, r);
}
async function To() {
  $n = null, Xr() && await chrome.storage.local.remove(et);
}
const as = 45e3, os = 45e3, Eo = 45e3, is = 30 * 1e3, yn = 1500;
let Nr = null;
function ss(e) {
  var i, l;
  const t = (l = (i = e == null ? void 0 : e.headers) == null ? void 0 : i.get) == null ? void 0 : l.call(i, "retry-after");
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
function vr(e) {
  return new Promise((t) => setTimeout(t, e));
}
async function yr(e, {
  serviceLabel: t = "Autofy API",
  maxRetries: r = 2,
  baseDelayMs: n = 1e3,
  maxWaitMs: a = 15e3,
  sleepFn: i = vr
} = {}) {
  let l = null;
  for (let f = 0; f <= r; f += 1) {
    const s = await e();
    if (l = s, s != null && s.ok || (s == null ? void 0 : s.status) !== 429)
      return s;
    const p = Number(s.retryAfterSeconds || 0);
    if (f === r || p > 0 && p * 1e3 > a) {
      const c = p > 0 ? ` Retry in ~${p}s.` : " Please try again shortly.", u = s.error || `${t} rate limit reached.`;
      return {
        ...s,
        service: s.service || t,
        error: u.toLowerCase().includes(t.toLowerCase()) ? `${u}${c}` : `${t}: ${u}${c}`
      };
    }
    const o = p > 0 ? Math.min(a, p * 1e3) : Math.min(a, n * Math.pow(2, f));
    await i(o);
  }
  return l;
}
async function dt(e, { method: t = "GET", body: r, accessToken: n, timeoutMs: a = as, _retriedWakeup: i = !1 } = {}) {
  const l = String(t || "GET").toUpperCase(), f = !i && (l === "GET" || l === "HEAD"), s = new AbortController(), p = setTimeout(() => s.abort(), a), o = `${br.apiBaseUrl}${e}`, c = {
    Accept: "application/json"
  };
  r !== void 0 && (c["Content-Type"] = "application/json"), n && (c.Authorization = `Bearer ${n}`);
  try {
    const u = await fetch(o, {
      method: l,
      headers: c,
      body: r !== void 0 ? JSON.stringify(r) : void 0,
      signal: s.signal
    }), d = u.headers.get("content-type") || "", y = u.status === 502 || u.status === 503 || u.status === 504;
    if (!d.includes("application/json"))
      return y && f ? (clearTimeout(p), await vr(yn), dt(e, {
        method: l,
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
    let m;
    try {
      m = await u.json();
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
        return clearTimeout(p), await vr(yn), dt(e, {
          method: l,
          body: r,
          accessToken: n,
          timeoutMs: a,
          _retriedWakeup: !0
        });
      const _ = u.status === 429 ? ss(u) : void 0;
      return {
        ok: !1,
        status: u.status,
        error: (m == null ? void 0 : m.error) || `Request failed with HTTP ${u.status}.`,
        code: m == null ? void 0 : m.code,
        service: m == null ? void 0 : m.service,
        retryable: u.status === 429 || y,
        retryAfterSeconds: (m == null ? void 0 : m.retryAfterSeconds) ?? _
      };
    }
    return {
      ok: !0,
      status: u.status,
      data: m
    };
  } catch (u) {
    const d = (u == null ? void 0 : u.name) === "AbortError";
    return !d && f ? (clearTimeout(p), await vr(yn), dt(e, {
      method: l,
      body: r,
      accessToken: n,
      timeoutMs: a,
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
async function cs({ code: e, codeVerifier: t, redirectUri: r }) {
  const n = await dt(ge.AUTH_GOOGLE, {
    method: "POST",
    body: { code: e, codeVerifier: t, redirectUri: r }
  });
  return n.ok && await Ao(n.data), n;
}
function ls(e) {
  return dt(ge.AUTH_REFRESH, {
    method: "POST",
    body: { refreshToken: e }
  });
}
async function us() {
  const e = await se();
  let t = !0;
  return (e != null && e.accessToken || e != null && e.refreshToken) && (t = (await dt(ge.AUTH_LOGOUT, {
    method: "POST",
    accessToken: e == null ? void 0 : e.accessToken,
    body: e != null && e.refreshToken ? { refreshToken: e.refreshToken } : {}
  })).ok), await To(), { ok: !0, serverRevoked: t };
}
async function ds(e) {
  return Nr || (Nr = (async () => {
    const t = await ls(e);
    return t.ok ? (await Ao(t.data), { ok: !0, accessToken: t.data.accessToken }) : t.status === 401 || t.status === 403 ? (await To(), {
      ok: !1,
      status: t.status,
      error: "Your session expired. Please sign in again."
    }) : {
      ok: !1,
      status: t.status,
      error: t.error || "Unable to refresh session."
    };
  })().finally(() => {
    Nr = null;
  })), Nr;
}
async function Br({ forceRefresh: e = !1 } = {}) {
  const t = await se();
  if (!(t != null && t.refreshToken))
    return { ok: !1, error: "Please sign in to continue." };
  const r = Date.now();
  return !e && !!t.accessToken && (!t.accessTokenExpiresAt || t.accessTokenExpiresAt - r > is) ? { ok: !0, accessToken: t.accessToken } : ds(t.refreshToken);
}
async function ke(e, t = {}) {
  const r = await Br();
  if (!r.ok)
    return { ok: !1, status: r.status || 401, error: r.error };
  let n = await dt(e, {
    ...t,
    accessToken: r.accessToken
  });
  if (!n.ok && n.status === 401) {
    const a = await Br({ forceRefresh: !0 });
    if (!a.ok)
      return { ok: !1, status: 401, error: a.error };
    n = await dt(e, {
      ...t,
      accessToken: a.accessToken
    });
  }
  return n;
}
function lr() {
  return ke(ge.RESUME_CURRENT, { method: "GET" });
}
async function wo(e, t = "resume.pdf") {
  const r = async (i) => {
    const l = new AbortController(), f = setTimeout(() => l.abort(), os), s = `${br.apiBaseUrl}${e}`;
    try {
      const p = await fetch(s, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${i}`
        },
        signal: l.signal
      });
      if (!p.ok) {
        let m = `Download failed (HTTP ${p.status}).`;
        if ((p.headers.get("content-type") || "").includes("application/json")) {
          const T = await p.json();
          m = (T == null ? void 0 : T.error) || m;
        }
        return { ok: !1, status: p.status, error: m };
      }
      const o = await p.blob(), c = p.headers.get("content-disposition") || "", u = /filename\*=UTF-8''([^;]+)/i.exec(c), d = /filename="([^"]+)"/i.exec(c);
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
  }, n = await Br();
  if (!n.ok)
    return { ok: !1, status: n.status || 401, error: n.error };
  let a = await r(n.accessToken);
  if (!a.ok && a.status === 401) {
    const i = await Br({ forceRefresh: !0 });
    if (!i.ok)
      return { ok: !1, status: 401, error: i.error };
    a = await r(i.accessToken);
  }
  return a;
}
function Io() {
  return wo(ge.RESUME_DOWNLOAD, "resume");
}
function ur() {
  return ke(ge.PROFILE, { method: "GET" });
}
function No(e) {
  return wo(
    `${ge.OPTIMIZED_RESUMES}/${encodeURIComponent(e)}/download`,
    "Resume.pdf"
  );
}
function Oo(e) {
  return ke(ge.APPLICATION_ANSWERS_GENERATE, {
    method: "POST",
    body: e,
    timeoutMs: Eo
  });
}
function Co(e = 50) {
  const t = new URLSearchParams();
  return t.set("limit", String(e)), ke(`${ge.ANSWER_MEMORY}?${t.toString()}`, {
    method: "GET"
  });
}
function Or() {
  return ke(ge.APPLICATION_EMAIL_GMAIL_STATUS, {
    method: "GET"
  });
}
function fs({ code: e, codeVerifier: t, redirectUri: r }) {
  return ke(ge.APPLICATION_EMAIL_GMAIL_CONNECT, {
    method: "POST",
    body: { code: e, codeVerifier: t, redirectUri: r }
  });
}
function ps() {
  return ke(ge.APPLICATION_EMAIL_GMAIL_DISCONNECT, {
    method: "DELETE"
  });
}
function rr(e) {
  return ke(ge.APPLICATION_EMAIL_GMAIL_SEND, {
    method: "POST",
    body: e,
    timeoutMs: 35e3
  });
}
function Ta(e = []) {
  return ke(ge.APPLICATION_EMAIL_GMAIL_VERIFY, {
    method: "POST",
    body: { idempotencyKeys: e },
    timeoutMs: 2e4
  });
}
function bs(e = []) {
  return yr(
    () => ke(ge.JOB_BROWSER_INGEST, {
      method: "POST",
      body: { jobs: e },
      timeoutMs: 25e3
    }),
    { serviceLabel: "Job Discovery", maxRetries: 2, baseDelayMs: 1200 }
  );
}
function ys(e) {
  return yr(
    () => ke(ge.AGENT_REASON, {
      method: "POST",
      body: e,
      timeoutMs: Eo
    }),
    { serviceLabel: "Auto Apply AI Reasoning (Gemini)", maxRetries: 2, baseDelayMs: 1500 }
  );
}
function ms() {
  return ke(ge.PERSONAL_LIBRARY_SNAPSHOT, {
    method: "GET",
    timeoutMs: 6e3
  });
}
function gs(e) {
  return yr(
    () => ke(ge.AGENT_TASKS, {
      method: "POST",
      body: e,
      timeoutMs: 1e4
    }),
    { serviceLabel: "Auto Apply Task Sync", maxRetries: 1, baseDelayMs: 1500 }
  );
}
function Sn(e, t) {
  return yr(
    () => ke(`${ge.AGENT_TASKS}/${encodeURIComponent(e)}`, {
      method: "PATCH",
      body: t,
      timeoutMs: 1e4
    }),
    { serviceLabel: "Auto Apply Task Sync", maxRetries: 1, baseDelayMs: 1500 }
  );
}
function _s() {
  return ke(ge.AGENT_TASKS_STOP_ALL, {
    method: "POST",
    body: {},
    timeoutMs: 1e4
  });
}
function hs(e) {
  return yr(
    () => ke(ge.APPLIED_JOBS, {
      method: "POST",
      body: e,
      timeoutMs: 1e4
    }),
    { serviceLabel: "Applied Jobs History", maxRetries: 2, baseDelayMs: 1200 }
  );
}
const Et = "autofy_oauth_flow_lock_v1", Ss = 15 * 1e3, As = 120 * 1e3, Ts = 10 * 1e3, Es = 350;
let Mt = null, nr = "", ar = "";
function Yn(e) {
  var t, r;
  return e || (typeof chrome < "u" && ((r = (t = chrome.storage) == null ? void 0 : t.session) != null && r.get) ? chrome.storage.session : null);
}
function Ea(e = "") {
  return String(e || "").toLowerCase().includes("only one web auth flow is allowed at a time");
}
function ws() {
  return `owner_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
async function Is(e, t = Date.now()) {
  const r = Yn(e);
  if (!r) return null;
  try {
    const n = await r.get(Et), a = n == null ? void 0 : n[Et];
    return !a || typeof a != "object" ? null : typeof a.expiresAt != "number" || a.expiresAt <= t ? (await r.remove(Et), null) : a;
  } catch {
    return null;
  }
}
async function Ns(e, t) {
  const r = Yn(t);
  if (r)
    try {
      await r.set({ [Et]: e });
    } catch {
    }
}
async function Os(e, t) {
  const r = Yn(t);
  if (r)
    try {
      const n = await r.get(Et), a = n == null ? void 0 : n[Et];
      (!a || a.ownerId === e || a.expiresAt <= Date.now()) && await r.remove(Et);
    } catch {
    }
}
function Cs(e, t) {
  let r = null;
  const n = new Promise((a, i) => {
    r = setTimeout(() => {
      const l = new Error("Authorization window timed out. Please try again.");
      l.code = "OAUTH_TIMEOUT", i(l);
    }, t);
  });
  return Promise.race([e, n]).finally(() => {
    r !== null && clearTimeout(r);
  });
}
async function Vn({
  url: e,
  interactive: t = !0,
  flowKey: r = "default",
  timeoutMs: n = t ? As : Ss,
  identityApi: a = typeof chrome < "u" ? chrome.identity : null,
  storageArea: i = null,
  sleep: l = (s) => new Promise((p) => setTimeout(p, s)),
  now: f = () => Date.now()
} = {}) {
  if (!a || typeof a.launchWebAuthFlow != "function") {
    const c = new Error("Chrome Identity API is unavailable.");
    throw c.code = "IDENTITY_UNAVAILABLE", c;
  }
  if (Mt && nr === r)
    return Mt;
  if (Mt && nr !== r) {
    const c = new Error("A Google sign-in window is already open. Complete or close it, then try again.");
    throw c.code = "OAUTH_FLOW_IN_PROGRESS", c;
  }
  const s = ws(), p = f();
  ar = s, nr = r;
  const o = (async () => {
    const c = await Is(i, p);
    if (c && c.ownerId !== s) {
      ar === s && (Mt = null, nr = "", ar = "");
      const d = new Error("A Google sign-in window is already open. Complete or close it, then try again.");
      throw d.code = "OAUTH_FLOW_IN_PROGRESS", d;
    }
    await Ns(
      {
        flowKey: r,
        ownerId: s,
        startedAt: p,
        expiresAt: p + n + Ts
      },
      i
    );
    const u = () => Cs(
      a.launchWebAuthFlow({ url: e, interactive: t }),
      n
    );
    try {
      return await u();
    } catch (d) {
      if (Ea(d == null ? void 0 : d.message)) {
        await l(Es);
        try {
          return await u();
        } catch (y) {
          if (Ea(y == null ? void 0 : y.message)) {
            const m = new Error(
              "A Google sign-in window is already open. Complete or close it, then try again."
            );
            throw m.code = "OAUTH_FLOW_IN_PROGRESS", m;
          }
          throw y;
        }
      }
      throw d;
    } finally {
      await Os(s, i), ar === s && (Mt = null, nr = "", ar = "");
    }
  })();
  return Mt = o, o;
}
const ks = "https://accounts.google.com/o/oauth2/v2/auth", Ls = "openid email profile";
function ko(e) {
  let t = "";
  for (let r = 0; r < e.length; r += 1)
    t += String.fromCharCode(e[r]);
  return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function wa(e = 32) {
  const t = new Uint8Array(e);
  return crypto.getRandomValues(t), ko(t);
}
async function Ps(e) {
  const t = new TextEncoder().encode(e), r = await crypto.subtle.digest("SHA-256", t);
  return ko(new Uint8Array(r));
}
function Us(e, t) {
  if (typeof e != "string" || typeof t != "string" || e.length !== t.length)
    return !1;
  let r = 0;
  for (let n = 0; n < e.length; n += 1)
    r |= e.charCodeAt(n) ^ t.charCodeAt(n);
  return r === 0;
}
function Rs(e) {
  return String(e || "").replace(/https?:\/\/\S+/gi, "[URL]").replace(/code=[^&\s]+/gi, "code=[REDACTED]").replace(/state=[^&\s]+/gi, "state=[REDACTED]").trim();
}
async function Ds({
  clientId: e = br.googleClientId,
  exchangeCode: t = cs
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
  const r = chrome.identity.getRedirectURL(Bn), n = wa(32), a = wa(32), i = await Ps(a), l = new URL(ks);
  l.searchParams.set("client_id", e), l.searchParams.set("redirect_uri", r), l.searchParams.set("response_type", "code"), l.searchParams.set("scope", Ls), l.searchParams.set("state", n), l.searchParams.set("code_challenge", i), l.searchParams.set("code_challenge_method", "S256"), l.searchParams.set("prompt", "select_account");
  let f;
  try {
    f = await Vn({
      url: l.toString(),
      interactive: !0,
      flowKey: "google_sign_in"
    });
  } catch (d) {
    const y = Rs(d == null ? void 0 : d.message), m = y.toLowerCase().includes("did not approve"), _ = y.toLowerCase().includes("redirect_uri_mismatch"), T = (d == null ? void 0 : d.code) === "OAUTH_FLOW_IN_PROGRESS";
    return {
      ok: !1,
      code: d == null ? void 0 : d.code,
      error: T ? y : m ? "Google sign-in was cancelled." : _ ? `Google OAuth redirect URI mismatch. Register ${r} in Google Cloud Console.` : y ? `Google sign-in could not be completed: ${y}` : "Google sign-in could not be completed."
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
  const o = s.searchParams.get("state"), c = s.searchParams.get("code");
  if (!o || !Us(n, o))
    return {
      ok: !1,
      error: "Invalid OAuth state received. Sign-in aborted for security."
    };
  if (!c)
    return {
      ok: !1,
      error: "Google sign-in did not return an authorization code."
    };
  const u = await t({
    code: c,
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
const Lo = "https://accounts.google.com/o/oauth2/v2/auth", vs = "https://oauth2.googleapis.com/revoke", jt = "https://www.googleapis.com/auth/gmail.send", Ms = 60 * 1e3, Fs = "__default__", Ia = 200, It = /* @__PURE__ */ new Map(), Cr = /* @__PURE__ */ new Map();
function Qr(e) {
  return String(e || "").trim() || Fs;
}
function Kn(e) {
  let t = "";
  for (let r = 0; r < e.length; r += 1)
    t += String.fromCharCode(e[r]);
  return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function Po() {
  const e = new Uint8Array(24);
  return crypto.getRandomValues(e), Kn(e);
}
function xs(e = 32) {
  const t = new Uint8Array(e);
  return crypto.getRandomValues(t), Kn(t);
}
async function Gs(e) {
  const t = new TextEncoder().encode(e), r = await crypto.subtle.digest("SHA-256", t);
  return Kn(new Uint8Array(r));
}
function Uo(e) {
  return String(e || "").replace(/access_token=[^&\s]+/gi, "access_token=[REDACTED]").replace(/code=[^&\s]+/gi, "code=[REDACTED]").replace(/https?:\/\/\S+/gi, "[URL]").trim();
}
function $r(e, t) {
  const r = String(e || "").toLowerCase();
  return r.includes("only one web auth flow is allowed at a time") || r.includes("already open") ? "A Google sign-in window is already open. Complete or close it, then try again." : r.includes("timed out") ? "Gmail authorization timed out. Please try connecting again." : r === "access_denied" || r.includes("did not approve") ? 'Gmail authorization was cancelled or blocked. If Google showed Error 403 ("has not completed the Google verification process"), add your Gmail address under OAuth consent screen → Test users in Google Cloud Console (or complete Google app verification).' : r.includes("redirect_uri_mismatch") ? `Gmail OAuth redirect URI mismatch. Register ${t} in Google Cloud Console.` : r === "invalid_scope" ? "Gmail API send scope (gmail.send) is not enabled on the OAuth consent screen in Google Cloud Console." : e ? `Gmail authorization failed (${e}).` : "Gmail authorization could not be completed.";
}
function Ro(e, t = Date.now()) {
  return !!(e && typeof e.accessToken == "string" && e.accessToken.length > 0 && typeof e.expiresAt == "number" && e.expiresAt - Ms > t && String(e.scope || "").split(/\s+/).includes(jt));
}
function Na(e = "", t = Date.now()) {
  const r = It.get(Qr(e));
  return Ro(r, t) ? {
    connected: !0,
    expiresAt: r.expiresAt,
    scope: r.scope
  } : { connected: !1, expiresAt: null, scope: null };
}
function kr(e = "") {
  if (e) {
    It.delete(Qr(e));
    return;
  }
  It.clear();
}
async function js(e = "", { fetchImpl: t = globalThis.fetch } = {}) {
  const r = Qr(e), n = It.get(r);
  if (It.delete(r), n != null && n.accessToken && typeof t == "function")
    try {
      await t(vs, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `token=${encodeURIComponent(n.accessToken)}`
      });
    } catch {
    }
  return { ok: !0, connected: !1 };
}
function Bs(e = "") {
  const t = String(e || "").toLowerCase();
  return t.includes("interaction_required") || t.includes("consent_required") || t.includes("login_required") || t.includes("account_selection_required") || t.includes("user interaction required") || t.includes("authorization page could not be loaded") || t.includes("did not approve") || t.includes("window was closed") || t.includes("no response");
}
async function $s({
  clientId: e = br.googleClientId,
  exchangeCode: t = fs,
  identityApi: r = typeof chrome < "u" ? chrome.identity : null,
  storageArea: n = null
} = {}) {
  var y, m, _;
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
  const a = r.getRedirectURL(Bn), i = Po(), l = xs(32), f = await Gs(l), s = new URL(Lo);
  s.searchParams.set("client_id", e), s.searchParams.set("redirect_uri", a), s.searchParams.set("response_type", "code"), s.searchParams.set("scope", jt), s.searchParams.set("access_type", "offline"), s.searchParams.set("prompt", "consent"), s.searchParams.set("include_granted_scopes", "false"), s.searchParams.set("state", i), s.searchParams.set("code_challenge", f), s.searchParams.set("code_challenge_method", "S256");
  let p;
  try {
    p = await Vn({
      url: s.toString(),
      interactive: !0,
      flowKey: "gmail_connect_pkce",
      identityApi: r,
      storageArea: n
    });
  } catch (T) {
    const C = Uo(T == null ? void 0 : T.message);
    return {
      ok: !1,
      code: (T == null ? void 0 : T.code) || "GMAIL_AUTH_FAILED",
      error: $r(C, a)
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
  const c = o.searchParams.get("error");
  if (c)
    return {
      ok: !1,
      code: c === "access_denied" ? "GMAIL_AUTH_CANCELLED" : "GMAIL_AUTH_FAILED",
      error: $r(c, a)
    };
  if (o.searchParams.get("state") !== i)
    return { ok: !1, error: "Invalid OAuth state received. Authorization aborted." };
  const u = o.searchParams.get("code");
  if (!u)
    return { ok: !1, error: "Google did not return an authorization code." };
  const d = await t({
    code: u,
    codeVerifier: l,
    redirectUri: a
  });
  return d != null && d.ok ? {
    ok: !0,
    connected: !!(((y = d.data) == null ? void 0 : y.connected) ?? !0),
    scope: ((m = d.data) == null ? void 0 : m.scope) || jt,
    connectedAt: ((_ = d.data) == null ? void 0 : _.connectedAt) || (/* @__PURE__ */ new Date()).toISOString(),
    mode: "server"
  } : {
    ok: !1,
    status: d == null ? void 0 : d.status,
    code: (d == null ? void 0 : d.code) || "GMAIL_CONNECT_FAILED",
    error: (d == null ? void 0 : d.error) || "Could not save Gmail connection."
  };
}
async function Oa({
  clientId: e,
  interactive: t,
  promptMode: r,
  flowKey: n,
  identityApi: a = typeof chrome < "u" ? chrome.identity : null,
  storageArea: i = null
}) {
  const l = a.getRedirectURL(Bn), f = Po(), s = new URL(Lo);
  s.searchParams.set("client_id", e), s.searchParams.set("redirect_uri", l), s.searchParams.set("response_type", "token"), s.searchParams.set("scope", jt), s.searchParams.set("state", f), r && s.searchParams.set("prompt", r);
  let p;
  try {
    p = await Vn({
      url: s.toString(),
      interactive: t,
      flowKey: n,
      identityApi: a,
      storageArea: i
    });
  } catch (m) {
    const _ = Uo(m == null ? void 0 : m.message);
    return {
      ok: !1,
      code: (m == null ? void 0 : m.code) || "",
      rawError: _,
      error: $r(_, l)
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
    const m = new URL(p);
    o = new URLSearchParams(m.hash ? m.hash.slice(1) : m.search.slice(1));
  } catch {
    return { ok: !1, error: "Invalid authorization response from Google." };
  }
  const c = o.get("error");
  if (c)
    return {
      ok: !1,
      rawError: c,
      error: $r(c, l)
    };
  if (o.get("state") !== f)
    return { ok: !1, error: "Invalid OAuth state received. Authorization aborted." };
  const u = o.get("access_token");
  if (!u)
    return { ok: !1, error: "Google did not return a Gmail access token." };
  const d = String(o.get("scope") || "").trim();
  if (d && !d.split(/\s+/).includes(jt))
    return {
      ok: !1,
      code: "MISSING_GMAIL_SEND_SCOPE",
      error: "Granted Google permissions do not include Gmail send access (gmail.send). Please reauthorize and grant send permission."
    };
  const y = Math.max(60, Number(o.get("expires_in") || 3600));
  return {
    ok: !0,
    accessToken: u,
    scope: d || jt,
    expiresIn: y
  };
}
async function Lr({
  userId: e = "",
  clientId: t = br.googleClientId,
  forceConsent: r = !1,
  allowInteractive: n = !0,
  skipCache: a = !1,
  now: i = () => Date.now(),
  sleep: l = (s) => new Promise((p) => setTimeout(p, s)),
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
  const s = Qr(e), p = i();
  if (!a && !r) {
    const c = It.get(s);
    if (Ro(c, p))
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
  if (Cr.has(s))
    return Cr.get(s);
  const o = (async () => {
    let c = null, u = r, d = !1;
    if (!r) {
      d = !0;
      const _ = await Oa({
        clientId: t,
        interactive: !1,
        promptMode: "none",
        flowKey: `gmail_silent_${s}`,
        storageArea: f
      });
      if (_.ok)
        c = { ..._, reused: !0, source: "silent" };
      else {
        if (_.code === "OAUTH_FLOW_IN_PROGRESS")
          return {
            ok: !1,
            code: "OAUTH_FLOW_IN_PROGRESS",
            error: _.error
          };
        if (_.code === "MISSING_GMAIL_SEND_SCOPE") {
          if (!n)
            return {
              ok: !1,
              code: "MISSING_GMAIL_SEND_SCOPE",
              needsReauth: !0,
              error: _.error
            };
          u = !0, c = null;
        } else if (n) {
          if (!Bs(_.rawError))
            return {
              ok: !1,
              code: _.code || "GMAIL_AUTH_FAILED",
              error: _.error
            };
        } else return {
          ok: !1,
          code: _.code || "GMAIL_INTERACTION_REQUIRED",
          needsReauth: !0,
          error: _.error
        };
      }
    }
    if (!c) {
      if (!n)
        return {
          ok: !1,
          code: "GMAIL_INTERACTION_REQUIRED",
          needsReauth: !0,
          error: "Gmail authorization is required to send emails."
        };
      d && Ia > 0 && await l(Ia);
      const _ = await Oa({
        clientId: t,
        interactive: !0,
        promptMode: u ? "consent" : null,
        flowKey: `gmail_interactive_${s}`,
        storageArea: f
      });
      if (!_.ok)
        return {
          ok: !1,
          code: _.code || "GMAIL_AUTH_FAILED",
          error: _.error
        };
      c = { ..._, reused: !1, source: "interactive" };
    }
    const y = i(), m = y + c.expiresIn * 1e3;
    return It.set(s, {
      accessToken: c.accessToken,
      expiresAt: m,
      scope: c.scope,
      grantedAt: y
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
  Cr.set(s, o);
  try {
    return await o;
  } finally {
    Cr.delete(s);
  }
}
function Do(e = "") {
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
function vo(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
async function Ys(e = vo()) {
  if (!(e != null && e.sidePanel) || typeof e.sidePanel.setPanelBehavior != "function")
    return { ok: !1, supported: !1 };
  try {
    return await e.sidePanel.setPanelBehavior({ openPanelOnActionClick: !0 }), { ok: !0, supported: !0 };
  } catch {
    return { ok: !1, supported: !0 };
  }
}
async function Vs({ windowId: e = null, chromeApi: t = vo() } = {}) {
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
const Yr = Object.freeze({
  HIGH: 0.85,
  MEDIUM: 0.6
}), K = Object.freeze({
  READY: "ready",
  NEEDS_REVIEW: "needs_review",
  ALREADY_POPULATED: "already_populated",
  CONFLICT_EXISTING: "conflict_existing",
  MANUAL_ACTION_REQUIRED: "manual_action_required",
  SKIPPED: "skipped"
}), Ca = Object.freeze({
  FILLED: "filled",
  ALREADY_POPULATED: "already_populated",
  SKIPPED: "skipped",
  MANUAL_ACTION_REQUIRED: "manual_action_required",
  FAILED_VERIFICATION: "failed_verification"
}), An = new RegExp(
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
), Mo = new RegExp(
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
), qn = new RegExp(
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
), Ks = new RegExp(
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
), qs = /\b(?:second|third|fourth|previous|prior|other|additional)\b|(?:[\s_#\-\[(]+(?:[2-9]|1\d)(?:[\s_\])]|$))/i;
function Ws(e, t = 160) {
  return String(e || "").replace(/[\x00-\x1f\x7f]/g, " ").replace(/\s+/g, " ").replace(/\s*[*✱]+\s*$/g, "").trim().slice(0, t);
}
function Hs(e, t = 200) {
  return Ws(e, t);
}
const zs = /* @__PURE__ */ new Set(["step", "page", "stage", "tab", "wizardstep", "section"]);
function Js(e) {
  if (!e || typeof e != "string") return null;
  try {
    const t = new URL(e);
    if (t.protocol !== "http:" && t.protocol !== "https:")
      return null;
    const r = new URLSearchParams();
    for (const [a, i] of t.searchParams.entries())
      zs.has(a.toLowerCase()) && r.set(a.toLowerCase(), Hs(i, 32));
    const n = r.toString();
    return `${t.origin}${t.pathname}${n ? `?${n}` : ""}`;
  } catch {
    return null;
  }
}
function Zr(e) {
  if (!e || typeof e != "string") return null;
  try {
    const t = new URL(e);
    return t.protocol !== "http:" && t.protocol !== "https:" ? null : t.origin;
  } catch {
    return null;
  }
}
const Tn = "autofy_tab_panel_states", En = "autofy_tab_ui_states", Xs = 360 * 60 * 1e3, Qs = 1440 * 60 * 1e3, Zs = 15, ec = 40;
let Fo = {}, xo = {}, ka = Promise.resolve();
function en(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function tn(e) {
  var t, r;
  return (t = e == null ? void 0 : e.storage) != null && t.session && typeof e.storage.session.get == "function" ? e.storage.session : (r = e == null ? void 0 : e.storage) != null && r.local && typeof e.storage.local.get == "function" ? e.storage.local : null;
}
function wn(e = {}, t = Date.now()) {
  const r = Object.entries(e || {}).filter(([, a]) => {
    if (!a || typeof a != "object") return !1;
    const i = Number(a.updatedAtMs || Date.parse(a.updatedAt || ""));
    return Number.isNaN(i) ? !1 : t - i <= Xs;
  });
  r.sort(
    (a, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(a[1].updatedAtMs || Date.parse(a[1].updatedAt || 0))
  );
  const n = {};
  for (const [a, i] of r.slice(0, Zs))
    n[a] = i;
  return n;
}
async function Go(e = en()) {
  const t = tn(e);
  if (!t)
    return wn(Fo);
  try {
    const r = await t.get(Tn);
    return wn((r == null ? void 0 : r[Tn]) || {});
  } catch {
    return {};
  }
}
async function jo(e, t = en()) {
  const r = wn(e);
  Fo = r;
  const n = tn(t);
  if (n)
    try {
      await n.set({ [Tn]: r });
    } catch {
    }
  return r;
}
async function Vr(e, t = {}, { chromeApi: r, nowMs: n = Date.now() } = {}) {
  if (!Number.isInteger(e) || e <= 0)
    return null;
  const a = await Go(r), i = String(e), l = a[i] || {}, f = t.url !== void 0 ? t.url : l.url || "", s = t.origin !== void 0 ? t.origin : Zr(f) || l.origin || null, c = {
    ...!!(l.origin && s && l.origin !== s) ? {} : l,
    ...t,
    tabId: e,
    url: f,
    origin: s,
    updatedAtMs: n,
    updatedAt: new Date(n).toISOString()
  };
  return a[i] = c, await jo(a, r), c;
}
async function tc(e, { chromeApi: t } = {}) {
  if (!Number.isInteger(e) || e <= 0)
    return;
  const r = await Go(t);
  Object.prototype.hasOwnProperty.call(r, String(e)) && (delete r[String(e)], await jo(r, t)), await oc(e, { chromeApi: t });
}
function In(e = {}, t = Date.now()) {
  const r = Object.entries(e || {}).filter(([, a]) => {
    if (!a || typeof a != "object") return !1;
    const i = Number(a.updatedAtMs || Date.parse(a.updatedAt || ""));
    return Number.isNaN(i) ? !1 : t - i <= Qs;
  });
  r.sort(
    (a, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(a[1].updatedAtMs || Date.parse(a[1].updatedAt || 0))
  );
  const n = {};
  for (const [a, i] of r.slice(0, ec))
    n[a] = i;
  return n;
}
async function rc(e = en()) {
  const t = tn(e);
  if (!t)
    return In(xo);
  try {
    const r = await t.get(En);
    return In((r == null ? void 0 : r[En]) || {});
  } catch {
    return {};
  }
}
async function nc(e, t = en()) {
  const r = In(e);
  xo = r;
  const n = tn(t);
  if (n)
    try {
      await n.set({ [En]: r });
    } catch {
    }
  return r;
}
function ac(e) {
  const t = ka.then(e, e);
  return ka = t.catch(() => {
  }), t;
}
async function oc(e, { chromeApi: t } = {}) {
  !Number.isInteger(e) || e <= 0 || await ac(async () => {
    const r = await rc(t);
    Object.prototype.hasOwnProperty.call(r, String(e)) && (delete r[String(e)], await nc(r, t));
  });
}
const Nn = "autofy_fill_job_contexts_v1", La = 1800 * 1e3, ic = 90 * 1e3, sc = 12;
let On = { byTab: {}, openerLinks: {} };
function Bo(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function $o(e) {
  var t, r;
  return (t = e == null ? void 0 : e.storage) != null && t.session && typeof e.storage.session.get == "function" ? e.storage.session : (r = e == null ? void 0 : e.storage) != null && r.local && typeof e.storage.local.get == "function" ? e.storage.local : null;
}
function cc(e) {
  if (!e || typeof e != "string") return "";
  try {
    const t = new URL(e);
    return t.protocol === "http:" || t.protocol === "https:" ? t.origin : "";
  } catch {
    return "";
  }
}
function lc(e = "") {
  try {
    const r = new URL(e).pathname.match(/(\d{5,15})/);
    if (r) return r[1];
  } catch {
  }
  return "";
}
function Mr(e, t = Date.now()) {
  const r = {}, n = Object.entries((e == null ? void 0 : e.byTab) || {}).filter(([, i]) => {
    if (!i || typeof i != "object") return !1;
    const l = Number(i.updatedAtMs || 0);
    return l > 0 && t - l <= La;
  });
  n.sort((i, l) => Number(l[1].updatedAtMs || 0) - Number(i[1].updatedAtMs || 0));
  for (const [i, l] of n.slice(0, sc))
    r[i] = l;
  const a = {};
  for (const [i, l] of Object.entries((e == null ? void 0 : e.openerLinks) || {}))
    l && t - Number(l.createdAtMs || 0) <= La && (a[i] = l);
  return { byTab: r, openerLinks: a };
}
async function Wn(e = Bo(), t = Date.now()) {
  const r = $o(e);
  if (!r) return Mr(On, t);
  try {
    const n = await r.get(Nn);
    return Mr((n == null ? void 0 : n[Nn]) || { byTab: {}, openerLinks: {} }, t);
  } catch {
    return Mr(On, t);
  }
}
async function Hn(e, t = Bo(), r = Date.now()) {
  const n = Mr(e, r);
  On = n;
  const a = $o(t);
  if (a)
    try {
      await a.set({ [Nn]: n });
    } catch {
    }
  return n;
}
function uc({ url: e = "", jobTitle: t = "", companyName: r = "", jobDescription: n = "" } = {}) {
  const a = String(e || "").split("#")[0].split("?")[0].trim().toLowerCase(), i = String(t || "").trim().toLowerCase(), l = String(r || "").trim().toLowerCase(), f = Math.floor(String(n || "").length / 100);
  return `${a}::${i}::${l}::${f}`;
}
async function dc(e, t, { chromeApi: r, nowMs: n = Date.now() } = {}) {
  if (!Number.isInteger(e) || e <= 0 || !t) return null;
  const a = await Wn(r, n), i = String(e), l = a.byTab[i] || {}, f = t.sourceUrl || t.url || l.sourceUrl || "", s = {
    ...l,
    ...t,
    tabId: e,
    sourceUrl: f,
    origin: cc(f) || l.origin || "",
    jobSlugId: lc(f) || l.jobSlugId || "",
    fingerprint: uc({
      url: f,
      jobTitle: t.jobTitle ?? l.jobTitle,
      companyName: t.companyName ?? l.companyName,
      jobDescription: t.jobDescription ?? l.jobDescription
    }),
    updatedAtMs: n,
    updatedAt: new Date(n).toISOString()
  };
  return a.byTab[i] = s, await Hn(a, r, n), s;
}
async function fc(e, t, { chromeApi: r, nowMs: n = Date.now() } = {}) {
  if (!Number.isInteger(e) || !Number.isInteger(t) || e <= 0 || t <= 0)
    return null;
  const a = await Wn(r, n), i = a.byTab[String(t)] || null;
  a.openerLinks[String(e)] = { openerTabId: t, createdAtMs: n };
  const f = i && n - Number(i.updatedAtMs || 0) <= ic && (!!i.waitingForForm || i.pageKind === "job_detail");
  return f && (a.byTab[String(e)] = {
    ...i,
    tabId: e,
    inheritedFromTabId: t,
    inheritedAtMs: n,
    updatedAtMs: n
  }), await Hn(a, r, n), f ? i : null;
}
async function pc(e, { chromeApi: t } = {}) {
  if (!Number.isInteger(e) || e <= 0) return;
  const r = await Wn(t);
  delete r.byTab[String(e)], delete r.openerLinks[String(e)], await Hn(r, t);
}
const bc = [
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
], yc = [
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
], mc = /* @__PURE__ */ new Set([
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
]), gc = [
  {
    topic: "visa_sponsorship",
    category: ye.SPONSORSHIP,
    meaning: "visa_sponsorship_required",
    test: (e) => /\bsponsorship\b|\bvisa\s+sponsor|\brequire\s+(?:a\s+)?visa\b|\bneed\s+(?:a\s+)?visa\b/.test(e)
  },
  {
    topic: "work_authorization",
    category: ye.WORK_AUTHORIZATION,
    meaning: "work_authorization_status",
    test: (e) => /\bwork\s*authori[sz]ation\b|\bauthori[sz]ed\s*to\s*work\b|\bright\s*to\s*work\b|\beligible\s*to\s*work\b|\bpermitted\s*to\s*work\b/.test(e)
  },
  {
    topic: "expected_salary",
    category: ye.SALARY,
    meaning: "expected_compensation",
    test: (e) => /\bexpected\s*(?:salary|ctc|compensation|pay|package|stipend)\b|\bdesired\s*(?:salary|ctc|compensation|pay|package)\b|\bsalary\s*expectation/.test(e)
  },
  {
    topic: "current_salary",
    category: ye.SALARY,
    meaning: "current_compensation",
    test: (e) => /\bcurrent\s*(?:salary|ctc|compensation|pay|package|stipend)\b|\bpresent\s*(?:salary|ctc|compensation)\b/.test(e)
  },
  {
    topic: "notice_period",
    category: ye.AVAILABILITY,
    meaning: "notice_period_duration",
    test: (e) => /\bnotice\s*period\b|\bhow\s+soon\s+can\s+you\s+(?:join|start)\b|\bjoining\s+(?:time|timeline|date)\b/.test(e)
  },
  {
    topic: "availability",
    category: ye.AVAILABILITY,
    meaning: "start_date_availability",
    test: (e) => /\bavailable\s*to\s*start\b|\bavailability\b|\bearliest\s+start\s+date\b|\bpreferred\s+start\s+date\b/.test(e)
  },
  {
    topic: "relocation",
    category: ye.RELOCATION,
    meaning: "willingness_to_relocate",
    test: (e) => /\brelocat/.test(e)
  },
  {
    topic: "current_company",
    category: ye.EXPERIENCE,
    meaning: "current_employer_name",
    test: (e) => /\bcurrent\s*(?:company|employer|organi[sz]ation)\b|\bpresent\s*(?:company|employer)\b/.test(e)
  },
  {
    topic: "previous_company",
    category: ye.EXPERIENCE,
    meaning: "previous_employer_name",
    test: (e) => /\b(?:previous|prior|last|former)\s*(?:company|employer|organi[sz]ation)\b/.test(e)
  },
  {
    topic: "years_experience",
    category: ye.EXPERIENCE,
    meaning: "years_of_experience",
    test: (e) => /\byears?\s*(?:of\s*)?(?:relevant\s*|total\s*|professional\s*|work\s*)?experience\b|\btotal\s*experience\b|\bexperience\s+in\s+years\b/.test(e)
  },
  {
    topic: "why_hire_me",
    category: ye.COMMON,
    meaning: "why_should_we_hire_you",
    test: (e) => /\bwhy\s+should\s+we\s+hire\b|\bwhy\s+hire\s+you\b/.test(e)
  },
  {
    topic: "tell_me_about_yourself",
    category: ye.COMMON,
    meaning: "candidate_introduction",
    test: (e) => /\btell\s+(?:me|us)\s+about\s+yourself\b|\babout\s+yourself\b/.test(e)
  },
  {
    topic: "why_company",
    category: ye.EMPLOYER_SPECIFIC,
    meaning: "motivation_for_company",
    test: (e) => /\bwhy\s+(?:do\s+you\s+want\s+to\s+(?:join|work)|this\s+company|interested\s+in\s+(?:our|this)\s+company)\b|\bwhat\s+excites\s+you\s+about\b/.test(e)
  },
  {
    topic: "role_suitability",
    category: ye.EMPLOYER_SPECIFIC,
    meaning: "suitability_for_role",
    test: (e) => /\bwhat\s+makes\s+you\s+(?:suitable|unique|stand\s+out|a\s+good\s+fit|a\s+great\s+candidate|the\s+best)\b|\bgood\s+fit\b|\bwhy\s+this\s+role\b/.test(e)
  },
  {
    topic: "relevant_experience",
    category: ye.EXPERIENCE,
    meaning: "relevant_experience_summary",
    test: (e) => /\brelevant\s+experience\b|\bwalk\s+(?:me|us)\s+through\s+(?:your|a)\b|\bdescribe\s+(?:your\s+)?experience\b/.test(e)
  },
  {
    topic: "projects_contributions",
    category: ye.EXPERIENCE,
    meaning: "projects_and_contributions",
    test: (e) => /\bprojects?\b|\bcontributions?\b|\bdescribe\s+a\s+challenge\b/.test(e)
  },
  {
    topic: "strengths",
    category: ye.COMMON,
    meaning: "key_strengths",
    test: (e) => /\bstrengths?\b|\bgreatest\s+strength\b/.test(e)
  },
  {
    topic: "weaknesses",
    category: ye.COMMON,
    meaning: "areas_for_improvement",
    test: (e) => /\bweaknesses?\b|\barea\s+for\s+improvement\b/.test(e)
  },
  {
    topic: "technical_skills",
    category: ye.SKILLS,
    meaning: "technical_skills_summary",
    test: (e) => /\bskills?\b|\btech\s*stack\b|\btechnologies\b|\bproficienc/.test(e)
  },
  {
    topic: "education",
    category: ye.EDUCATION,
    meaning: "education_details",
    test: (e) => /\buniversity\b|\bcollege\b|\bdegree\b|\beducation\b|\bgpa\b|\bcgpa\b|\bgraduation\b/.test(e)
  },
  {
    topic: "links",
    category: ye.LINKS,
    meaning: "professional_links",
    test: (e) => /\blinkedin\b|\bgithub\b|\bportfolio\b|\bwebsite\b/.test(e)
  }
];
function Cn(e = "") {
  return String(e || "").toLowerCase().replace(/\s*\*+\s*$/g, "").replace(/[^a-z0-9+#.\s]/g, " ").replace(/\s+/g, " ").trim();
}
function _c(e = "") {
  const t = String(e || "").replace(/[_-]+/g, " ");
  for (const r of bc) {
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
function hc(e = "") {
  const t = String(e || "").replace(/[_]+/g, " ");
  for (const r of yc)
    if (r.regex.test(t))
      return r.key;
  return "";
}
function Pa(e = "", t = "") {
  const r = Cn(e).replace(/[_-]+/g, " "), n = String(t || "").trim();
  let a = null;
  for (const c of gc)
    if (c.test(r)) {
      a = c;
      break;
    }
  const i = (a == null ? void 0 : a.topic) || "general_question", l = (a == null ? void 0 : a.category) || ye.COMMON;
  let f = (a == null ? void 0 : a.meaning) || "general_application_question";
  const s = _c(r), p = hc(r);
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
    const c = /@\s*([^,\-|]+)$/i.exec(n);
    c != null && c[1] && (o = `company:${c[1].trim().toLowerCase().slice(0, 40)}`);
  }
  return {
    normalizedTopic: i,
    category: l,
    normalizedMeaning: f,
    contextKey: o,
    country: s,
    tech: p
  };
}
function Ua(e = "") {
  const t = String(e || "").toLowerCase().replace(/\bc\+\+/g, "cpp").replace(/\bc#/g, "csharp").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  return new Set(
    t.split(" ").filter((r) => r.length >= 2 && !mc.has(r))
  );
}
function Sc(e, t) {
  var a, i, l, f;
  if (!e || !t || e.normalizedTopic === "work_authorization" && t.normalizedTopic === "visa_sponsorship" || e.normalizedTopic === "visa_sponsorship" && t.normalizedTopic === "work_authorization" || e.normalizedTopic === "expected_salary" && t.normalizedTopic === "current_salary" || e.normalizedTopic === "current_salary" && t.normalizedTopic === "expected_salary" || e.normalizedTopic === "current_company" && t.normalizedTopic === "previous_company" || e.normalizedTopic === "previous_company" && t.normalizedTopic === "current_company")
    return !1;
  if (e.normalizedTopic === "work_authorization" || e.normalizedTopic === "visa_sponsorship" || t.normalizedTopic === "work_authorization" || t.normalizedTopic === "visa_sponsorship") {
    const s = e.country || ((a = e.contextKey) != null && a.startsWith("country:") && e.contextKey !== "country:unspecified" ? e.contextKey.slice(8) : ""), p = t.country || ((i = t.contextKey) != null && i.startsWith("country:") && t.contextKey !== "country:unspecified" ? t.contextKey.slice(8) : "");
    if (s !== p)
      return !1;
  } else if (e.country && t.country && e.country !== t.country)
    return !1;
  const r = e.tech || ((l = e.contextKey) != null && l.startsWith("tech:") ? e.contextKey.slice(5) : ""), n = t.tech || ((f = t.contextKey) != null && f.startsWith("tech:") ? t.contextKey.slice(5) : "");
  return !(r !== n && (e.normalizedTopic === "years_experience" || t.normalizedTopic === "years_experience" || r && n));
}
function Ac(e = "", t = [], { minScore: r = 0.72, allowTopicMatch: n = !1, limit: a = 5, isBlockedFn: i = null } = {}) {
  const l = Cn(e);
  if (!l || l.length < 3) return [];
  if (typeof i == "function" && i(e)) return [];
  const f = Pa(e), s = Ua(e), p = [];
  for (const o of Array.isArray(t) ? t : []) {
    const c = (o == null ? void 0 : o.questionText) || "", u = String((o == null ? void 0 : o.answerText) || "").trim();
    if (!c || !u || typeof i == "function" && i(c)) continue;
    const d = Cn(c);
    if (!d) continue;
    const y = Pa(c, o.jobContextHint || "");
    if (o.normalizedTopic && o.normalizedTopic !== "general_question" && y.normalizedTopic === "general_question" && (y.normalizedTopic = o.normalizedTopic), o.contextKey && !y.contextKey && (y.contextKey = o.contextKey), !Sc(f, y))
      continue;
    if (d === l) {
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
    const m = Ua(c);
    if (s.size === 0 || m.size === 0) continue;
    let _ = 0;
    for (const D of s)
      m.has(D) && (_ += 1);
    if (_ === 0) {
      n && f.normalizedTopic !== "general_question" && f.normalizedTopic === y.normalizedTopic && p.push({ entry: o, score: 0.76, exact: !1, semantics: y });
      continue;
    }
    const T = s.size + m.size - _, C = T > 0 ? _ / T : 0, N = _ / Math.min(s.size, m.size), h = f.normalizedTopic !== "general_question" && f.normalizedTopic === y.normalizedTopic ? 0.12 : 0, A = Math.max(
      C + h,
      _ >= 2 && N >= 0.8 ? 0.88 : 0
    ), k = Math.min(0.97, Number(A.toFixed(3)));
    k >= r && p.push({ entry: o, score: k, exact: !1, semantics: y });
  }
  return p.sort((o, c) => c.score - o.score), p.slice(0, a);
}
const Tc = "autofy_local_saved_answers_v1:", Ec = new RegExp(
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
function wc(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Ic(e) {
  return `${Tc}${String(e || "anon").trim()}`;
}
function Kr(e = "") {
  return Ec.test(String(e || ""));
}
async function Yo(e, { chromeApi: t = wc() } = {}) {
  var r;
  if (!e || !((r = t == null ? void 0 : t.storage) != null && r.local)) return [];
  try {
    const n = Ic(e), a = await t.storage.local.get(n);
    return (Array.isArray(a == null ? void 0 : a[n]) ? a[n] : []).filter((l) => (l == null ? void 0 : l.questionText) && (l == null ? void 0 : l.answerText) && !Kr(l.questionText));
  } catch {
    return [];
  }
}
function Nc(e = "", t = []) {
  return Ac(e, t, {
    minScore: 0.72,
    allowTopicMatch: !1,
    limit: 1,
    isBlockedFn: Kr
  })[0] || null;
}
const Oc = [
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
function lt(e = "") {
  const t = String(e || "").trim(), r = t.replace(/\D/g, ""), n = /^\s*\+/.test(t);
  if (!r)
    return { raw: t, digits: "", dialCode: "", nationalDigits: "", hasPlus: !1 };
  for (const a of Oc) {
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
function Cc(e) {
  var n;
  const t = (n = e == null ? void 0 : e.getAttribute) == null ? void 0 : n.call(e, "maxlength"), r = t != null ? Number(t) : Number(e == null ? void 0 : e.maxLength);
  return Number.isInteger(r) && r > 0 ? r : null;
}
function kc(e) {
  var r;
  const t = String(((r = e == null ? void 0 : e.getAttribute) == null ? void 0 : r.call(e, "pattern")) || (e == null ? void 0 : e.pattern) || "");
  return t ? /^(?:\^)?(?:\[0-9\]|\\d)(?:\{\d+(?:,\d*)?\}|\+)(?:\$)?$/.test(t.trim()) : !1;
}
function Vo(e, t, { hasCountryCodeSibling: r = !1 } = {}) {
  var f;
  const n = lt(e);
  if (!n.raw) return "";
  const a = Cc(t), i = String(((f = t == null ? void 0 : t.getAttribute) == null ? void 0 : f.call(t, "inputmode")) || "").toLowerCase(), l = kc(t) || i === "numeric";
  if (r && n.nationalDigits)
    return n.nationalDigits;
  if (a !== null && n.raw.length > a) {
    if (n.nationalDigits && n.nationalDigits.length <= a)
      return n.nationalDigits;
    if (n.digits && n.digits.length <= a)
      return n.digits;
  }
  return a === 10 && n.nationalDigits.length === 10 ? n.nationalDigits : l ? n.nationalDigits.length === 10 ? n.nationalDigits : n.digits : n.raw;
}
function Lc(e, t = null) {
  if (!(t != null && t.hasSibling))
    return { ok: !0, verifiable: !0, matchedDialCode: "" };
  const r = String(t.dialCode || "").replace(/\D/g, ""), n = lt(e).dialCode;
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
function Ra(e, t, r = null) {
  const n = String(e ?? "").trim(), a = String(t ?? "").trim();
  if (!n || !a)
    return { match: !1, normalizedMatch: !1, countryMismatch: !1 };
  if (r != null && r.hasSibling) {
    const f = Lc(a, r);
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
  const i = lt(n), l = lt(a);
  return !i.digits || !l.digits ? { match: !1, normalizedMatch: !1, countryMismatch: !1 } : i.digits === l.digits ? { match: !0, normalizedMatch: !0, countryMismatch: !1 } : l.nationalDigits.length >= 7 && i.nationalDigits === l.nationalDigits && (!i.dialCode || !l.dialCode || i.dialCode === l.dialCode) ? { match: !0, normalizedMatch: !0, countryMismatch: !1 } : { match: !1, normalizedMatch: !1, countryMismatch: !1 };
}
const Pc = /* @__PURE__ */ new Set([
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
]), Uc = /\b(?:full\s+address|street\s+address|street|complete\s+address|permanent\s+address|current\s+address|mailing\s+address|residential\s+address|postal\s+address|home\s+address|address\s+line)\b/i, Rc = /\b(?:city|state|based|located|location|hometown|reside|live|region)\b/i, Dc = /\[(?:JOB_TITLE|COMPANY|COMPANY_NAME|RELEVANT_SKILLS|SKILLS|PROJECT|NAME|ROLE|DATE|URL)\]/i, st = [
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
], Da = [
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
function kn(e = "") {
  return String(e || "").toLowerCase().replace(/[_/\\]+/g, " ").replace(/[^a-z0-9.+#\s-]/g, " ").replace(/\s+/g, " ").trim();
}
function va(e = "") {
  return new Set(
    kn(e).split(" ").filter((t) => t.length >= 2 && !Pc.has(t))
  );
}
function vc(e = "", t = "") {
  const r = kn(e), n = kn(t);
  if (!r || !n) return 0;
  if (r === n) return 1;
  const a = va(r), i = va(n);
  if (a.size === 0 || i.size === 0) return 0;
  let l = 0;
  for (const s of a)
    i.has(s) && (l += 1);
  if (l === 0) return 0;
  const f = l / (a.size + i.size - l);
  if (f === 1) return 0.96;
  if ((r.includes(n) || n.includes(r)) && f >= 0.72) {
    const s = Math.min(r.length, n.length) / Math.max(r.length, n.length);
    if (s >= 0.55) return Math.max(0.82, s);
  }
  return f;
}
function or(e = "") {
  return Dc.test(String(e || ""));
}
function Mc(e = "", t = 0) {
  const r = String(e || "").trim();
  if (!t || t <= 0 || r.length <= t) return r;
  const n = r.slice(0, t), a = Math.max(n.lastIndexOf(". "), n.lastIndexOf("! "), n.lastIndexOf("? "));
  if (a >= Math.floor(t * 0.55))
    return n.slice(0, a + 1).trim();
  const i = n.lastIndexOf(" ");
  return i >= Math.floor(t * 0.6) ? n.slice(0, i).trim() : n.trim();
}
function Ko(e = "") {
  const t = String(e || "").trim();
  if (!t) return null;
  const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (r) {
    const f = Number(r[2]) - 1;
    return {
      year: r[1],
      month: r[2],
      day: r[3],
      monthName: st[f] || ""
    };
  }
  const n = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(t);
  if (n) {
    const f = st.findIndex((s) => s.toLowerCase().startsWith(n[2].toLowerCase().slice(0, 3)));
    if (f >= 0)
      return {
        year: n[3],
        month: String(f + 1).padStart(2, "0"),
        day: String(n[1]).padStart(2, "0"),
        monthName: st[f]
      };
  }
  const a = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(t);
  if (a) {
    const f = Number(a[1]), s = Number(a[2]), p = f > 12 ? a[1] : s > 12 ? a[2] : a[1], o = f > 12 ? a[2] : s > 12 ? a[1] : a[2], c = Number(o) - 1;
    return {
      year: a[3],
      month: o,
      day: p,
      monthName: st[c] || ""
    };
  }
  const i = /^(19|20)\d{2}$/.exec(t);
  if (i)
    return { year: i[0], month: "", day: "", monthName: "" };
  const l = st.findIndex((f) => {
    const s = f.toLowerCase(), p = t.toLowerCase().replace(/\.$/, "");
    return p === s || p === s.slice(0, 3) || f === "September" && p === "sept";
  });
  return l >= 0 ? {
    year: "",
    month: String(l + 1).padStart(2, "0"),
    day: "",
    monthName: st[l]
  } : null;
}
function qo(e = "", t = {}) {
  const r = Ko(e);
  if (!r) return String(e || "").trim();
  const n = `${t.label || ""} ${t.name || ""} ${t.placeholder || ""}`.toLowerCase();
  return t.type === "date" && r.year && r.month && r.day ? `${r.year}-${r.month}-${r.day}` : /\b(?:year|passing\s*year|grad\s*year)\b/.test(n) && !/\bdate\b/.test(n) ? r.year : /\bmonth\b/.test(n) && !/\b(?:year|date|day)\b/.test(n) ? r.monthName || r.month : /\bmm\s*\/\s*dd\s*\/\s*yyyy\b/.test(n) && r.month && r.day ? `${r.month}/${r.day}/${r.year}` : /\byyyy\s*-\s*mm\s*-\s*dd\b/.test(n) && r.month && r.day ? `${r.year}-${r.month}-${r.day}` : /\bdd\s*-\s*mm\s*-\s*yyyy\b/.test(n) && r.month && r.day ? `${r.day}-${r.month}-${r.year}` : /\bdd\s*\/\s*mm\s*\/\s*yyyy\b/.test(n) && r.month && r.day ? `${r.day}/${r.month}/${r.year}` : r.day && r.month && r.year ? `${r.day}/${r.month}/${r.year}` : r.year || String(e || "").trim();
}
function Fc(e = [], t = {}) {
  const r = e.map((u) => String((u == null ? void 0 : u.answerText) || u || "").trim()).filter(Boolean);
  if (r.length === 0) return "";
  const n = Number(t.maxLength || t.maxlength || 0), a = r.map((u) => ({ raw: u, digits: u.replace(/\D/g, "") })), i = a.find((u) => u.digits.length === 10), l = r.find((u) => /^\+\d+$/.test(u)), f = r.find((u) => /^\+\d+\s+\d+$/.test(u)), s = a.find((u) => /^\d{11,15}$/.test(u.raw)), p = {
    maxLength: n > 0 ? n : -1,
    pattern: t.pattern || "",
    getAttribute(u) {
      return u === "maxlength" ? n > 0 ? String(n) : null : u === "inputmode" ? t.inputMode || "" : u === "pattern" ? t.pattern || "" : null;
    }
  };
  let o = "";
  t.hasCountryCodeSibling || n === 10 || n > 0 && n < 14 || t.inputMode === "numeric" ? o = (i == null ? void 0 : i.raw) || lt(f || r[0]).nationalDigits || "" : t.type === "tel" && f && (!n || f.length <= n) ? o = f : o = f || l || (i == null ? void 0 : i.raw) || (s == null ? void 0 : s.raw) || r[0];
  const c = Vo(o, p, {
    hasCountryCodeSibling: !!t.hasCountryCodeSibling
  });
  return n > 0 && c.length > n ? "" : c;
}
const xc = [
  ["male", "man"],
  ["female", "woman"],
  ["non-binary", "nonbinary", "non binary"],
  ["prefer not to say", "decline to answer", "decline to self-identify"]
];
function zn(e = {}) {
  return (Array.isArray(e.options) ? e.options : []).filter((r) => !(r && typeof r == "object" && r.disabled === !0)).map((r) => typeof r == "string" ? r : (r == null ? void 0 : r.label) || (r == null ? void 0 : r.text) || (r == null ? void 0 : r.value) || "").map((r) => String(r || "").trim()).filter(Boolean);
}
function Ma(e = "") {
  return String(e || "").trim().toLowerCase().replace(/[.,()]+/g, "").replace(/\s+/g, " ");
}
function Gc(e = "", t = "") {
  return e === "yes" ? /^yes(?:[,:;\s-]|$)/i.test(t) : e === "no" ? /^no(?:[,:;\s-]|$)/i.test(t) : !1;
}
function fr(e = "", t = {}) {
  const r = zn(t);
  if (r.length === 0) return e;
  const n = String(e || "").trim().toLowerCase();
  if (!n) return "";
  const a = r.find((s) => s.toLowerCase() === n);
  if (a) return a;
  const i = Ma(n);
  for (const s of xc)
    if (s.includes(i)) {
      const p = r.filter((o) => s.includes(Ma(o)));
      if (p.length === 1) return p[0];
    }
  if (n === "yes" || n === "no") {
    const s = r.filter((p) => Gc(n, p.toLowerCase()));
    if (s.length === 1) return s[0];
  }
  const l = st.findIndex((s) => {
    const p = s.toLowerCase(), o = n.replace(/\.$/, "");
    return o === p || o === p.slice(0, 3) || s === "September" && o === "sept";
  });
  if (l >= 0) {
    const s = st[l].toLowerCase(), p = s.slice(0, 3), o = r.find((c) => {
      const u = c.toLowerCase().replace(/\.$/, "").trim();
      return u === s || u === p || s === "september" && u === "sept";
    });
    if (o) return o;
  }
  if (Da.some((s) => n.includes(s)))
    for (const s of Da) {
      const p = r.find((o) => o.toLowerCase() === s || o.toLowerCase().includes(s));
      if (p) return p;
    }
  const f = r.filter((s) => {
    const p = s.toLowerCase();
    return p.startsWith(`${n} `) || p.includes(`(${n})`);
  });
  return f.length === 1 ? f[0] : "";
}
function jc(e = "", t = {}) {
  const r = zn(t);
  if (r.length === 0) return "";
  const n = String(e || "").split(/[,;\n|•]+/).map((l) => l.trim()).filter(Boolean);
  if (n.length === 0) return "";
  const a = [], i = /* @__PURE__ */ new Set();
  for (const l of n) {
    const f = fr(l, { ...t, options: r });
    f && !i.has(f.toLowerCase()) && (i.add(f.toLowerCase()), a.push(f));
  }
  return a.join(", ");
}
function Bc(e = "", t = {}) {
  const r = [], n = (i) => {
    const l = String(i || "").trim();
    l && !r.includes(l) && r.push(l);
  };
  n(qo(e, t));
  const a = Ko(e);
  if (a) {
    const i = `${t.label || ""} ${t.name || ""} ${t.placeholder || ""}`.toLowerCase(), l = /\bmonth\b/.test(i) && !/\b(?:year|date|day)\b/.test(i);
    if (/\b(?:year|passing\s*year|grad\s*year)\b/.test(i) && !/\bdate\b/.test(i) && a.year)
      return n(a.year), r;
    if (l && a.monthName || a.monthName && !a.day && !a.year)
      return n(a.monthName), n(a.monthName.slice(0, 3)), a.month && (n(a.month), n(String(Number(a.month)))), r;
    a.day && a.month && a.year ? (n(`${a.year}-${a.month}-${a.day}`), n(`${a.day}/${a.month}/${a.year}`), n(`${a.day}-${a.month}-${a.year}`), n(`${a.month}/${a.day}/${a.year}`), n(`${Number(a.day)} ${a.monthName} ${a.year}`), n(`${Number(a.day)} ${a.monthName.slice(0, 3)} ${a.year}`)) : a.year && n(a.year);
  }
  return n(e), r;
}
function $c(e = [], t = {}) {
  const r = zn(t);
  if (r.length === 0) return "";
  const n = /* @__PURE__ */ new Set();
  for (const i of e) {
    const l = String((i == null ? void 0 : i.answerText) || i || "").split(/[,;|•]+/);
    for (const f of l) {
      const s = f.trim().toLowerCase();
      s && s.length >= 2 && (n.add(s), s.endsWith(".js") && n.add(s.slice(0, -3)));
    }
  }
  const a = [];
  for (const i of r) {
    const l = i.trim().toLowerCase(), f = l.endsWith(".js") ? l.slice(0, -3) : l;
    (n.has(l) || n.has(f)) && a.push(i);
  }
  return a.join(", ");
}
function Pr({
  field: e,
  librarySnapshot: t = null,
  jobContext: r = {}
} = {}) {
  if (!e || !t) return null;
  const { questions: n = [], answers: a = [], links: i = [] } = t;
  if (!Array.isArray(n) || !Array.isArray(a) || !Array.isArray(i) || n.length === 0 || a.length === 0 || i.length === 0) return null;
  const l = String(e.label || "").trim();
  if (!l) return null;
  const f = `${l} ${e.name || ""}`.toLowerCase(), s = /\b(?:specialization|specialisation|major|branch|field\s+of\s+study|stream)\b/.test(f) && !/\bdegree\b/.test(f), p = /\b(?:degree|qualification|education\s+level)\b/.test(f) && !/\b(?:specialization|major|branch|field\s+of\s+study)\b/.test(f), o = /* @__PURE__ */ new Map();
  for (const g of a)
    g != null && g.id && g.active !== !1 && g.approved !== !1 && g.answerText && o.set(String(g.id), g);
  const c = /* @__PURE__ */ new Map();
  for (const g of i) {
    if (!(g != null && g.questionId) || !(g != null && g.answerId) || !o.has(String(g.answerId))) continue;
    const w = String(g.questionId);
    c.has(w) || c.set(w, []), c.get(w).push(g);
  }
  const u = e.type === "select" || e.type === "custom-select" || e.type === "radio-group" || e.type === "checkbox-group";
  if (e.type === "checkbox-group" && /\bskill|technolog|tool|language|framework|stack\b/.test(f)) {
    const g = Array.from(o.values()).filter((F) => F.category === "skills" || F.answerType === "skills"), w = $c(g, e);
    if (w)
      return {
        value: w,
        confidence: 0.9,
        source: "personal_library",
        matchType: "verified_skills",
        reason: "Selected verified skills from your Personal Answer Library."
      };
  }
  if (/\b(?:portfolio|personal\s+website)\b/.test(f)) {
    const g = Array.from(o.values()).find(
      (w) => w.key === "portfolio_url" || w.context === "personal_portfolio"
    );
    if (g && !or(g.answerText))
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
    const g = `${f} ${r.jobTitle || ""} ${r.jobDescription || ""}`.toLowerCase(), w = [
      { test: /\bsettle\s*up\b|expense|settlement/, key: "project_settleup_url", label: "SettleUp" },
      { test: /\biraya\b|e-?commerce|shopping|fashion/, key: "project_iraya_url", label: "IRAYA" },
      { test: /\breffto\b|robotics|education/, key: "project_reffto_url", label: "Reffto" }
    ];
    for (const F of w)
      if (F.test.test(f)) {
        const v = Array.from(o.values()).find((L) => L.key === F.key);
        if (v && !or(v.answerText))
          return {
            value: v.answerText,
            confidence: 0.96,
            source: "personal_library",
            answerId: v.id,
            matchType: "project_url",
            reason: `Matched confirmed ${F.label} project URL.`
          };
      }
    for (const F of w)
      if (F.test.test(g)) {
        const v = Array.from(o.values()).find((L) => L.key === F.key);
        if (v && !or(v.answerText))
          return {
            value: v.answerText,
            confidence: 0.88,
            source: "personal_library",
            answerId: v.id,
            matchType: "contextual_project_url",
            reason: `Selected ${F.label} project URL matching this role.`
          };
      }
  }
  const d = [];
  for (const g of n) {
    if (g.active === !1) continue;
    const w = c.get(String(g.id));
    if (!w || w.length === 0) continue;
    const F = vc(l, g.questionText);
    F >= 0.72 && d.push({ question: g, similarity: F, links: w });
  }
  if (d.length === 0) return null;
  d.sort((g, w) => w.similarity - g.similarity);
  const y = d[0], m = y.links.map((g) => ({
    answer: o.get(String(g.answerId)),
    linkPriority: Number(g.priority || 5),
    contextOverride: g.contextOverride || ""
  })).filter((g) => g.answer && !or(g.answer.answerText));
  if (m.length === 0) return null;
  const _ = m.filter(({ answer: g }) => {
    var w;
    return !(s && ((w = g.context) != null && w.startsWith("degree")) || p && g.context === "specialization_only");
  });
  if (_.length === 0) return null;
  const T = String(r.jobTitle || "").toLowerCase(), C = Number(e.maxLength || e.maxlength || 0), N = Uc.test(f), h = !N && Rc.test(f), A = _.some(
    ({ answer: g }) => g.key === "location_city_state" || g.context === "city_state"
  ), k = _.some(
    ({ answer: g }) => g.key === "location_full" || g.context === "full_address"
  );
  _.sort((g, w) => {
    const F = T && (g.answer.applicableRoles || []).some((B) => T.includes(String(B).toLowerCase())) ? 1 : 0, v = T && (w.answer.applicableRoles || []).some((B) => T.includes(String(B).toLowerCase())) ? 1 : 0;
    if (v !== F) return v - F;
    if (A && k) {
      if (N) {
        const B = g.answer.key === "location_full" || g.answer.context === "full_address" ? 1 : 0, I = w.answer.key === "location_full" || w.answer.context === "full_address" ? 1 : 0;
        if (I !== B) return I - B;
      } else if (h) {
        const B = g.answer.key === "location_city_state" || g.answer.context === "city_state" ? 1 : 0, I = w.answer.key === "location_city_state" || w.answer.context === "city_state" ? 1 : 0;
        if (I !== B) return I - B;
      }
    }
    if (e.type === "tel") {
      const B = g.answer.answerType === "phone" ? 1 : 0, I = w.answer.answerType === "phone" ? 1 : 0;
      if (I !== B) return I - B;
    } else if (e.type === "date") {
      const B = g.answer.answerType === "date" ? 1 : 0, I = w.answer.answerType === "date" ? 1 : 0;
      if (I !== B) return I - B;
    } else if (u) {
      const B = g.answer.answerType === "select" ? 1 : 0, I = w.answer.answerType === "select" ? 1 : 0;
      if (I !== B) return I - B;
    }
    if (e.type === "text" || C > 0 && C <= 220) {
      const B = g.answer.answerType === "short" ? 1 : 0, I = w.answer.answerType === "short" ? 1 : 0;
      if (I !== B) return I - B;
    } else if (e.type === "textarea") {
      const B = g.answer.answerType === "detailed" ? 2 : g.answer.answerType === "medium" ? 1 : 0, I = w.answer.answerType === "detailed" ? 2 : w.answer.answerType === "medium" ? 1 : 0;
      if (I !== B) return I - B;
    }
    return w.linkPriority !== g.linkPriority ? w.linkPriority - g.linkPriority : Number(w.answer.priority || 5) - Number(g.answer.priority || 5);
  });
  const D = _[0].answer;
  if (D.answerType === "phone" || e.type === "tel") {
    const g = _.filter((v) => v.answer.answerType === "phone"), w = g.length > 0 ? g : _, F = Fc(w.map((v) => v.answer), e);
    if (F)
      return {
        value: F,
        confidence: Number(Math.min(0.96, y.similarity).toFixed(2)),
        source: "personal_library",
        answerId: w[0].answer.id,
        matchedQuestion: y.question.questionText,
        matchType: y.similarity === 1 ? "exact" : "semantic",
        reason: "Formatted phone number from your Personal Answer Library."
      };
    if (C > 0) return null;
  }
  if (D.answerType === "date" || e.type === "date") {
    if (u) {
      for (const w of _) {
        const F = Bc(w.answer.answerText, e);
        for (const v of F) {
          const L = fr(v, e);
          if (L)
            return {
              value: L,
              confidence: Number(Math.min(0.95, y.similarity).toFixed(2)),
              source: "personal_library",
              answerId: w.answer.id,
              matchedQuestion: y.question.questionText,
              matchType: y.similarity === 1 ? "exact" : "semantic",
              reason: "Matched date dropdown/choice option from your Personal Answer Library."
            };
        }
      }
      return null;
    }
    const g = qo(D.answerText, e);
    if (g && (!C || g.length <= C))
      return {
        value: g,
        confidence: Number(Math.min(0.95, y.similarity).toFixed(2)),
        source: "personal_library",
        answerId: D.id,
        matchedQuestion: y.question.questionText,
        matchType: y.similarity === 1 ? "exact" : "semantic",
        reason: "Formatted date from your Personal Answer Library."
      };
    if (C > 0 && g.length > C) return null;
  }
  if (u) {
    if (e.type === "checkbox-group") {
      for (const g of _) {
        const w = jc(g.answer.answerText, e);
        if (w)
          return {
            value: w,
            confidence: Number(Math.min(0.95, y.similarity).toFixed(2)),
            source: "personal_library",
            answerId: g.answer.id,
            matchedQuestion: y.question.questionText,
            matchType: y.similarity === 1 ? "exact" : "semantic",
            reason: "Matched checkbox options from your Personal Answer Library."
          };
      }
      return null;
    }
    for (const g of _) {
      const w = fr(g.answer.answerText, e);
      if (w)
        return {
          value: w,
          confidence: Number(Math.min(0.95, y.similarity).toFixed(2)),
          source: "personal_library",
          answerId: g.answer.id,
          matchedQuestion: y.question.questionText,
          matchType: y.similarity === 1 ? "exact" : "semantic",
          reason: "Matched dropdown/choice option from your Personal Answer Library."
        };
    }
    return null;
  }
  const G = _[0].answer, R = Mc(G.answerText, C);
  return !R || or(R) ? null : {
    value: R,
    confidence: Number(Math.min(0.95, y.similarity).toFixed(2)),
    source: "personal_library",
    answerId: G.id,
    matchedQuestion: y.question.questionText,
    matchType: y.similarity === 1 ? "exact" : "semantic",
    reason: "Reused from your approved Personal Answer Library."
  };
}
const Wo = [
  "password",
  "one-time-code",
  "cc-",
  "credit-card",
  "card-",
  "webauthn",
  "bday",
  "sex"
], Ho = new RegExp(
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
), Yc = /\bgender\b/i, Vc = /\b(?:date\s*of\s*birth|dob|birth\s*date|birthdate|birthday)\b/i, Kc = new RegExp(
  Ho.source.replace("\\bgender\\b|", ""),
  "i"
), Fa = new RegExp(
  Ho.source.replace("\\bdate\\s*of\\s*birth\\b|", "").replace("\\bdob\\b|", "").replace("\\bbirth\\s*date\\b|", "").replace("\\bbirthdate\\b|", "").replace("\\bbirthday\\b|", ""),
  "i"
);
function zo(e, t = "") {
  var r, n, a, i, l;
  return [
    ((r = e == null ? void 0 : e.getAttribute) == null ? void 0 : r.call(e, "name")) || "",
    ((n = e == null ? void 0 : e.getAttribute) == null ? void 0 : n.call(e, "id")) || "",
    (e == null ? void 0 : e.name) || "",
    (e == null ? void 0 : e.id) || "",
    ((a = e == null ? void 0 : e.getAttribute) == null ? void 0 : a.call(e, "data-testid")) || "",
    ((i = e == null ? void 0 : e.getAttribute) == null ? void 0 : i.call(e, "aria-label")) || "",
    ((l = e == null ? void 0 : e.getAttribute) == null ? void 0 : l.call(e, "placeholder")) || "",
    t || ""
  ].join(" ").replace(/[_-]+/g, " ");
}
function xa(e, t = "") {
  var a;
  const r = zo(e, t), n = String(((a = e == null ? void 0 : e.getAttribute) == null ? void 0 : a.call(e, "autocomplete")) || (e == null ? void 0 : e.autocomplete) || "").toLowerCase();
  return n && Wo.some((i) => n.includes(i)) ? !1 : Yc.test(r) && !Kc.test(r);
}
function qc(e, t = "") {
  var i;
  const r = zo(e, t), n = String(((i = e == null ? void 0 : e.getAttribute) == null ? void 0 : i.call(e, "autocomplete")) || (e == null ? void 0 : e.autocomplete) || "").toLowerCase();
  return n && Wo.some((l) => l !== "bday" && n.includes(l)) ? !1 : (n.includes("bday") || Vc.test(r)) && !Fa.test(r);
}
function le(e, t = 500) {
  return String(e || "").trim().slice(0, t);
}
function Wc(e) {
  const t = le(e, 120).replace(/\s+/g, " ");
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
function Hc(e) {
  var n;
  const t = /* @__PURE__ */ new Set(), r = [];
  for (const a of ho)
    for (const i of ((n = e == null ? void 0 : e.skills) == null ? void 0 : n[a]) || []) {
      const l = le(i, 80);
      if (!l) continue;
      const f = l.toLowerCase();
      t.has(f) || (t.add(f), r.push(l));
    }
  return r;
}
function zc(e = []) {
  const t = e[0];
  return t ? [t.degree, t.field, t.institution].filter(Boolean).join(", ").trim() : "";
}
function Jc(e = []) {
  return e.map((t) => {
    const r = [t.degree, t.field, t.institution].filter(Boolean).join(", "), n = [t.startYear, t.endYear].filter(Boolean).join("–");
    return [r, n, t.grade].filter(Boolean).join(" | ");
  }).filter(Boolean).join(`
`);
}
function Xc(e = [], t = []) {
  return [...e || [], ...t || []].map((n) => {
    const a = [n.jobTitle, n.company].filter(Boolean).join(" at "), i = [n.startDate, n.current ? "Present" : n.endDate].filter(Boolean).join(" – "), l = Array.isArray(n.responsibilities) ? n.responsibilities.join("; ") : "";
    return [a, i, l].filter(Boolean).join(" — ");
  }).filter(Boolean).join(`
`);
}
function Qc(e = []) {
  return e.map((t) => [t.name, t.description].filter(Boolean).join(" — ")).filter(Boolean).join(`
`);
}
function Zc(e = []) {
  return e.map((t) => [t.name, t.issuer, t.date].filter(Boolean).join(" — ")).filter(Boolean).join(`
`);
}
function el(e = []) {
  return e.map((t) => [t.title, t.description].filter(Boolean).join(" — ")).filter(Boolean).join(`
`);
}
function tl(e = []) {
  return e.map((t) => [t.name, t.proficiency].filter(Boolean).join(" (") + (t.proficiency ? ")" : "")).filter((t) => t && t !== ")").join(", ");
}
const rl = /* @__PURE__ */ new Set([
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
]), nl = /* @__PURE__ */ new Set([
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
]), al = /* @__PURE__ */ new Set(["in", "uk", "us", "au", "de", "fr", "nl"]);
function ol(e) {
  const t = String(e || "").trim().toLowerCase().replace(/\./g, "");
  return !t || al.has(t) ? !1 : rl.has(t) || nl.has(t);
}
const il = /* @__PURE__ */ new Set([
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
function sl(e) {
  const t = le(e, 160);
  if (!t)
    return { full: "", city: "", state: "", country: "" };
  const r = t.split(",").map((n) => n.trim()).filter(Boolean);
  if (r.length === 1)
    return { full: t, city: "", state: "", country: "" };
  if (r.length === 2) {
    const n = r[1].toLowerCase();
    return il.has(n) ? { full: t, city: r[0], state: "", country: r[1] } : ol(r[1]) ? { full: t, city: r[0], state: r[1], country: "" } : { full: t, city: r[0], state: "", country: r[1] };
  }
  return {
    full: t,
    city: r[0],
    state: r[1],
    country: r[2]
  };
}
function cl(e) {
  var c, u, d, y, m, _, T, C, N, h, A;
  const t = e || {}, r = Wc((c = t.personal) == null ? void 0 : c.fullName), n = sl((u = t.personal) == null ? void 0 : u.location), a = Hc(t), i = ((d = t.education) == null ? void 0 : d[0]) || {}, l = Array.isArray(t.experience) ? t.experience : [], f = l.find((k) => k && k.current === !0) || null, s = l.find((k) => k && k.current !== !0 && k !== f) || null, p = f || l[0] || {}, o = ((y = t.internships) == null ? void 0 : y[0]) || {};
  return {
    fullName: r.fullName,
    firstName: r.firstName,
    middleName: r.middleName,
    lastName: r.lastName,
    headline: le(((m = t.personal) == null ? void 0 : m.headline) || t.headline, 180),
    email: le((_ = t.personal) == null ? void 0 : _.email, 254),
    phone: le((T = t.personal) == null ? void 0 : T.phone, 40),
    location: n.full,
    city: n.city,
    state: n.state,
    country: n.country,
    linkedin: le((C = t.links) == null ? void 0 : C.linkedin, 300),
    github: le((N = t.links) == null ? void 0 : N.github, 300),
    portfolio: le(
      ((h = t.links) == null ? void 0 : h.portfolio) || ((A = t.links) == null ? void 0 : A.otherWebsite),
      300
    ),
    summary: le(t.summary, 2500),
    skillsList: a,
    skillsText: a.join(", "),
    educationInstitution: le(i.institution, 200),
    educationDegree: le(i.degree, 160),
    educationField: le(i.field, 160),
    educationStartYear: le(i.startYear, 16),
    educationEndYear: le(i.endYear, 16),
    educationGrade: le(i.grade, 40),
    educationSummary: zc(t.education),
    educationAll: Jc(t.education),
    currentCompany: le(f == null ? void 0 : f.company, 200),
    currentTitle: le(f == null ? void 0 : f.jobTitle, 160),
    previousCompany: le(s == null ? void 0 : s.company, 200),
    previousTitle: le(s == null ? void 0 : s.jobTitle, 160),
    latestExperienceCompany: le(p.company, 200),
    latestExperienceTitle: le(p.jobTitle, 160),
    experienceAll: Xc(t.experience, t.internships),
    internshipCompany: le(o.company, 200),
    internshipTitle: le(o.jobTitle, 160),
    projectsAll: Qc(t.projects),
    certificationsAll: Zc(t.certifications),
    achievementsAll: el(t.achievements),
    languagesText: tl(t.languages)
  };
}
const ir = new RegExp(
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
), ll = /^(?:bday|sex|cc-|one-time-code|current-password|new-password)/i, ul = /^(?:unlabeled\s*field|field|input|value|answer|other|details?|info|information|text|response|notes?)$/i, dl = Object.freeze({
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
function fl(e = "") {
  const t = String(e || "").trim().toLowerCase().split(/\s+/).pop();
  return t ? ll.test(t) ? { sensitive: !0, token: t } : dl[t] || null : null;
}
function Jo(e) {
  return [e.label, e.name, e.id].filter(Boolean).join(" ").replace(/[_-]+/g, " ").toLowerCase();
}
const pl = /\b(?:reference|referee|emergency|manager|supervisor|mentor|parent|father|mother|guardian|spouse|partner|referrer|referral|recruiter|hr\s+contact|hiring\s+manager|employer|company|organization|organisation|school|university|college|institution|witness|contact\s*person)\b/i;
function Ur(e) {
  return !Ks.test(e);
}
function Ue(e) {
  return !pl.test(e);
}
function bl(e) {
  if (!e) return !1;
  if (e.category === St.COVER_LETTER) return !0;
  const t = Jo(e);
  return /\bcover[\s_-]*letter\b|\bmotivation\s*letter\b/.test(t);
}
function ht(e, t = "") {
  const r = t ? `${e} ${t}` : e;
  return !qs.test(r);
}
const yl = [
  {
    source: "personal.firstName",
    confidence: 0.94,
    test: (e) => Ur(e) && /\bfirst\s*name\b|\bgiven\s*name\b|\bfname\b/.test(e),
    getValue: (e) => e.firstName
  },
  {
    source: "personal.middleName",
    confidence: 0.92,
    test: (e) => Ur(e) && /\bmiddle\s*name\b|\bmname\b/.test(e),
    getValue: (e) => e.middleName
  },
  {
    source: "personal.lastName",
    confidence: 0.94,
    test: (e) => Ur(e) && /\blast\s*name\b|\bsurname\b|\bfamily\s*name\b|\blname\b/.test(e),
    getValue: (e) => e.lastName
  },
  {
    source: "personal.fullName",
    confidence: 0.93,
    test: (e) => Ur(e) && !/\b(?:pronunciation|pronounce|phonetic|nickname|alias|maiden|meaning|origin|how\s+do\s+you\s+pronounce)\b/.test(
      e
    ) && /\bfull\s*name\b|\byour\s*name\b|\bcandidate\s*name\b|\bapplicant\s*name\b|^name\b|\bid\s*name\b/.test(
      e
    ),
    getValue: (e) => e.fullName
  },
  {
    source: "personal.email",
    confidence: 0.96,
    test: (e, t) => Ue(e) && (t.type === "email" || /\be\s*mail\b|\bemail\s*address\b/.test(e)),
    getValue: (e) => e.email
  },
  {
    source: "personal.phone",
    confidence: 0.95,
    test: (e, t) => Ue(e) && (t.type === "tel" || /\bphone\b|\bmobile\b|\btelephone\b|\bwhatsapp\b|\bcontact\s*(?:number|no\.?)\b|\bphone\s*(?:number|no\.?)\b|\bmobile\s*(?:number|no\.?)\b|\bph\.?\s*no\.?\b/.test(
      e
    )),
    getValue: (e) => e.phone
  },
  {
    source: "links.linkedin",
    confidence: 0.96,
    test: (e) => Ue(e) && /\blinkedin\b/.test(e) && !/\b(?:username|handle)\b/.test(e),
    getValue: (e) => e.linkedin
  },
  {
    source: "links.github",
    confidence: 0.96,
    test: (e) => Ue(e) && /\bgithub\b|\bcode\s*repository\b|\bgit\s*repo/.test(e) && !/\b(?:username|handle)\b/.test(e),
    getValue: (e) => e.github
  },
  {
    source: "links.portfolio",
    confidence: 0.88,
    test: (e) => Ue(e) && /\bportfolio\b|\bpersonal\s*website\b|\bwebsite\b/.test(e),
    getValue: (e) => e.portfolio
  },
  {
    source: "personal.location.city",
    confidence: 0.86,
    test: (e) => Ue(e) && /\bcity\b/.test(e),
    getValue: (e) => e.city
  },
  {
    source: "personal.location.state",
    confidence: 0.82,
    test: (e) => Ue(e) && /\bstate\b|\bprovince\b/.test(e) && !/\bstatement\b/.test(e),
    getValue: (e) => e.state
  },
  {
    source: "personal.location.country",
    confidence: 0.84,
    test: (e) => Ue(e) && /\bcountry\b/.test(e),
    getValue: (e) => e.country
  },
  {
    source: "personal.location",
    confidence: 0.86,
    test: (e) => Ue(e) && /\blocation\b|\bcurrent\s*address\b|\baddress\b/.test(e),
    getValue: (e) => e.location
  },
  {
    source: "personal.headline",
    confidence: 0.88,
    test: (e, t) => Ue(e) && (t.type === "text" || t.type === "textarea") && /\b(?:professional\s*)?headline\b|\bprofile\s*title\b/.test(e),
    getValue: (e) => e.headline
  },
  {
    source: "summary",
    confidence: 0.8,
    test: (e, t) => Ue(e) && t.type === "textarea" && !qn.test(e) && /\bsummary\b|\bprofessional\s*summary\b|\bobjective\b|\bbio\b/.test(e),
    getValue: (e) => e.summary
  },
  {
    source: "skills",
    confidence: 0.82,
    test: (e, t) => Ue(e) && (t.type === "text" || t.type === "textarea") && /\bskills?\b|\btech\s*stack\b|\btechnologies\b/.test(e),
    getValue: (e) => e.skillsText
  },
  {
    source: "education.institution",
    confidence: 0.86,
    test: (e, t) => ht(e, t == null ? void 0 : t.sectionHeading) && t.type !== "url" && t.type !== "email" && t.type !== "tel" && !/\b(?:website|url|link|email|phone|contact|address|city|state|province|country|location|zip|postal)\b/.test(e) && /\buniversity\b|\bcollege\b|\bschool\b|\binstitution\b|\binstitute\b/.test(e),
    getValue: (e) => e.educationInstitution
  },
  {
    source: "education.degree",
    confidence: 0.86,
    test: (e, t) => ht(e, t == null ? void 0 : t.sectionHeading) && /\bdegree\b|\bhighest\s*qualification\b|\bqualification\b/.test(e),
    getValue: (e) => e.educationDegree
  },
  {
    source: "education.field",
    confidence: 0.86,
    test: (e, t) => ht(e, t == null ? void 0 : t.sectionHeading) && /\bfield\s*of\s*study\b|\bmajor\b|\bdiscipline\b|\bbranch\b|\bspecialization\b|\bstream\b|\bcourse\b|\bdepartment\b/.test(e),
    getValue: (e) => e.educationField
  },
  {
    source: "education.grade",
    confidence: 0.78,
    test: (e, t) => ht(e, t == null ? void 0 : t.sectionHeading) && /\bgpa\b|\bcgpa\b|\bgrade\b|\b(?:academic|college|degree|graduation|aggregate)\s*percentage\b/.test(e),
    getValue: (e) => e.educationGrade
  },
  {
    source: "education.startYear",
    confidence: 0.86,
    test: (e, t) => ht(e, t == null ? void 0 : t.sectionHeading) && (t.type === "text" || t.type === "number" || t.type === "select" || t.type === "custom-select") && ((t == null ? void 0 : t.sectionKind) === "education" || /\beducation|school|university|college|academic\b/i.test(`${e} ${(t == null ? void 0 : t.sectionHeading) || ""}`)) && /\bstart\s*year\b|\byear\s*of\s*joining\b|\badmission\s*year\b/.test(e),
    getValue: (e) => e.educationStartYear
  },
  {
    source: "education.endYear",
    confidence: 0.86,
    test: (e, t) => ht(e, t == null ? void 0 : t.sectionHeading) && (t.type === "text" || t.type === "number" || t.type === "select" || t.type === "custom-select" || t.type === "radio-group") && /\bgraduation\s*year\b|\byear\s*of\s*(?:passing|graduation|completion)\b|\bpassing\s*year\b|\bexpected\s*graduation\b|\bend\s*year\b|\bbatch\b/.test(e),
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
    test: (e, t) => ht(e, t == null ? void 0 : t.sectionHeading) && /\binternship\s*company\b/.test(e),
    getValue: (e) => e.internshipCompany
  },
  {
    source: "experience",
    confidence: 0.7,
    test: (e, t) => Ue(e) && t.type === "textarea" && /\bwork\s*experience\b|\bexperience\s*summary\b/.test(e),
    getValue: (e) => e.experienceAll
  },
  {
    source: "projects",
    confidence: 0.72,
    test: (e, t) => Ue(e) && t.type === "textarea" && /\bprojects?\b/.test(e),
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
function ml(e = [], t = "") {
  if (!Array.isArray(e) || e.length === 0) return !0;
  const r = String(t || "").split(/[\n,;]+/).map((n) => n.trim().toLowerCase()).filter(Boolean);
  return r.length === 0 ? !1 : r.some(
    (n) => e.some((a) => {
      const i = String((a == null ? void 0 : a.label) || "").trim().toLowerCase(), l = String((a == null ? void 0 : a.value) || "").trim().toLowerCase();
      return i === n || l === n;
    })
  );
}
function Xo({
  fields: e = [],
  profile: t = null,
  answerMemories: r = [],
  personalLibrary: n = null,
  jobContext: a = {},
  hasUploadedResume: i = !1,
  deferRepeatableSections: l = !1
}) {
  const f = cl(t), s = [], p = (o, c) => {
    var y;
    if (!Array.isArray(r) || r.length === 0 || Kr(o.label || c)) return null;
    const u = Nc(o.label, r);
    if (!u) return null;
    const d = String(u.entry.answerText || "").trim();
    return !d || (y = o.options) != null && y.length && !ml(o.options, d) ? null : {
      value: d,
      confidence: u.exact ? 0.94 : 0.88,
      source: u.entry.source === "local_memory" ? "local_memory" : "answer_memory",
      exact: u.exact
    };
  };
  for (const o of e) {
    const c = Jo(o), u = {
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
        status: K.MANUAL_ACTION_REQUIRED,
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
    if (l && o.insideRepeatableSection) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: K.SKIPPED,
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
    if (o.type === "file" || o.category === St.RESUME_UPLOAD) {
      const A = o.category === St.RESUME_UPLOAD && !o.isAutofillHelperFile, k = o.isAutofillHelperFile ? "resume_autofill_helper" : A ? "resume_upload" : "other_file_upload", D = o.isAutofillHelperFile ? "Optional resume-parser shortcut — use the required Resume upload field instead." : A ? i ? "Your resume is saved in Autofy, but browsers require selecting local files manually." : "Upload a resume in Autofy, then select the file manually on this form." : "Non-resume file upload — select the requested document manually on this form.";
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        status: K.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: k,
        confidence: A ? 0.96 : 0,
        approved: !1,
        allowOverwrite: !1,
        reason: D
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
        status: K.MANUAL_ACTION_REQUIRED,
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
    if ((o.type === "checkbox" || o.type === "checkbox-group") && Mo.test(`${c} ${o.legalContext || ""}`)) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: K.MANUAL_ACTION_REQUIRED,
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
      const A = `${o.groupLabel} ${o.name || ""}`.toLowerCase(), k = xa(o, o.groupLabel), D = !k && ir.test(A), G = !k && (o.category === St.EMPLOYMENT_QUESTIONS || An.test(A)), R = n && !D ? Pr({
        field: { ...o, label: o.groupLabel, type: "radio-group", options: o.groupOptions },
        librarySnapshot: n,
        jobContext: a
      }) : null;
      if (R != null && R.value) {
        const g = fr(R.value, {
          options: [{ label: o.label, value: o.label }]
        }), w = !g && o.id && o.id.startsWith("nameval:") ? fr(R.value, {
          options: [{ label: o.id.split("|").slice(1).join("|") }]
        }) : "";
        if (!!(g || w) || String(o.label || "").trim().toLowerCase() === String(R.value).trim().toLowerCase()) {
          const v = !!o.currentValue;
          s.push({
            fieldId: o.id,
            label: o.label,
            type: o.type,
            category: o.category,
            required: !!o.required,
            ...u,
            status: v ? K.ALREADY_POPULATED : K.READY,
            proposedValue: R.value,
            currentValue: o.currentValue || "",
            matchSource: "personal_library",
            confidence: R.confidence,
            approved: !v,
            allowOverwrite: !1,
            reason: v ? "Matching radio option is already selected." : `Selected matching option for "${o.groupLabel}" from your Personal Answer Library.`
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
          status: K.SKIPPED,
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
      if (k || G) {
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: K.MANUAL_ACTION_REQUIRED,
          proposedValue: "",
          currentValue: o.currentValue || "",
          matchSource: "manual_only_question",
          confidence: 0,
          approved: !1,
          allowOverwrite: !1,
          reason: k ? "No approved Personal Answer Library answer matched this Gender option." : "Autofy does not guess employment, salary, work-auth, or demographic answers."
        });
        continue;
      }
    }
    if (o.type === "checkbox" && o.groupLabel && Array.isArray(o.groupOptions) && o.groupOptions.length >= 2 && !ir.test(`${o.groupLabel} ${o.name || ""}`)) {
      const A = n ? Pr({
        field: { ...o, label: o.groupLabel, type: "checkbox-group", options: o.groupOptions },
        librarySnapshot: n,
        jobContext: a
      }) : null;
      if (A != null && A.value) {
        if (new Set(
          String(A.value).split(/[,;\n]+/).map((G) => G.trim().toLowerCase()).filter(Boolean)
        ).has(String(o.label || "").trim().toLowerCase())) {
          const G = !!o.currentValue;
          s.push({
            fieldId: o.id,
            label: o.label,
            type: o.type,
            category: o.category,
            required: !!o.required,
            ...u,
            status: G ? K.ALREADY_POPULATED : K.READY,
            proposedValue: o.label,
            currentValue: o.currentValue || "",
            matchSource: "personal_library",
            confidence: A.confidence,
            approved: !G,
            allowOverwrite: !1,
            reason: G ? "Matching checkbox is already selected." : `Selected matching option for "${o.groupLabel}" from your Personal Answer Library.`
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
          status: K.SKIPPED,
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
    const d = fl(o.autocomplete), y = d && !d.sensitive && !Ue(c) ? null : d;
    if (!(y != null && y.sensitive) && (o.type === "text" || o.type === "textarea") && /\b(?:current|present)\s*(?:company|employer|organi[sz]ation)\b/.test(c) && f.currentCompany) {
      const A = String(o.currentValue || "").trim(), k = A.toLowerCase() === f.currentCompany.toLowerCase();
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: k ? K.ALREADY_POPULATED : A ? K.CONFLICT_EXISTING : K.READY,
        proposedValue: f.currentCompany,
        currentValue: A,
        matchSource: "experience.currentCompany",
        confidence: 0.92,
        approved: !A,
        allowOverwrite: !1,
        reason: k ? "Already matches your current company." : A ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your current experience entry."
      });
      continue;
    }
    if (!(y != null && y.sensitive) && (o.type === "text" || o.type === "textarea") && /\b(?:previous|prior|last|former)\s*(?:company|employer|organi[sz]ation)\b/.test(c) && f.previousCompany) {
      const A = String(o.currentValue || "").trim(), k = A.toLowerCase() === f.previousCompany.toLowerCase();
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: k ? K.ALREADY_POPULATED : A ? K.CONFLICT_EXISTING : K.READY,
        proposedValue: f.previousCompany,
        currentValue: A,
        matchSource: "experience.previousCompany",
        confidence: 0.9,
        approved: !A,
        allowOverwrite: !1,
        reason: k ? "Already matches your previous company." : A ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your previous experience entry."
      });
      continue;
    }
    if (o.category === St.EMPLOYMENT_QUESTIONS || An.test(c) || y != null && y.sensitive) {
      if (!ir.test(c) && (!(y != null && y.sensitive) || qc(o, c) || xa(o, c)) && n) {
        const D = Pr({
          field: o,
          librarySnapshot: n,
          jobContext: a
        });
        if (D != null && D.value) {
          const G = String(o.currentValue || "").trim(), R = G && G.toLowerCase() === D.value.toLowerCase();
          s.push({
            fieldId: o.id,
            label: o.label,
            type: o.type,
            category: o.category,
            required: !!o.required,
            ...u,
            status: R ? K.ALREADY_POPULATED : G ? K.CONFLICT_EXISTING : K.READY,
            proposedValue: D.value,
            currentValue: G,
            matchSource: "personal_library",
            confidence: D.confidence,
            approved: !G,
            allowOverwrite: !1,
            reason: R ? "Field already matches your Personal Answer Library." : G ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your approved Personal Answer Library."
          });
          continue;
        }
      }
      const k = !(y != null && y.sensitive) && !Kr(o.label || c) ? p(o, c) : null;
      if (k && k.source === "local_memory" && !o.currentValue) {
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: K.READY,
          proposedValue: k.value,
          currentValue: "",
          matchSource: "answer_memory",
          confidence: k.confidence,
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
        status: K.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: "manual_only_question",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Autofy does not guess employment, salary, work-auth, or demographic answers."
      });
      continue;
    }
    if (n && !ir.test(c)) {
      const A = Pr({
        field: o,
        librarySnapshot: n,
        jobContext: a
      });
      if (A != null && A.value) {
        const k = String(o.currentValue || "").trim(), D = k && o.type === "tel" ? Ra(
          k,
          A.value,
          o.hasCountryCodeSibling ? { hasSibling: !0, dialCode: o.detectedCountryCode || "" } : null
        ) : null;
        if (D != null && D.countryMismatch) {
          s.push({
            fieldId: o.id,
            label: o.label,
            type: o.type,
            category: o.category,
            required: !!o.required,
            ...u,
            status: K.MANUAL_ACTION_REQUIRED,
            proposedValue: "",
            currentValue: k,
            matchSource: "personal_library",
            confidence: 0,
            approved: !1,
            allowOverwrite: !1,
            reason: D.reason
          });
          continue;
        }
        const G = k && (k.toLowerCase() === A.value.toLowerCase() || !!(D != null && D.match));
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: G ? K.ALREADY_POPULATED : k ? K.CONFLICT_EXISTING : K.READY,
          proposedValue: A.value,
          currentValue: k,
          matchSource: "personal_library",
          confidence: A.confidence,
          approved: !k,
          allowOverwrite: !1,
          reason: G ? "Field already matches your Personal Answer Library." : k ? "Already contains a different value. Approve explicitly to overwrite." : A.reason
        });
        continue;
      }
    }
    if (ir.test(c)) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: K.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: "manual_only_question",
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Protected demographic, government ID, or criminal-history field must be completed manually."
      });
      continue;
    }
    if (o.category === St.OPEN_ENDED_QUESTION || (o.type === "textarea" || o.type === "text") && qn.test(c)) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: St.OPEN_ENDED_QUESTION,
        required: !!o.required,
        status: K.MANUAL_ACTION_REQUIRED,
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
    let m = y && !y.sensitive ? y : null;
    if (!m) {
      const A = String(o.label || "").trim();
      if (!(ul.test(A) && !o.name && o.type !== "email" && o.type !== "tel")) {
        for (const D of yl)
          if (D.test(c, o)) {
            m = D;
            break;
          }
      }
    }
    if (!m) {
      const A = p(o, c);
      if (A) {
        const k = String(o.currentValue || "").trim(), D = k && k.toLowerCase() === A.value.toLowerCase();
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: D ? K.ALREADY_POPULATED : k ? K.CONFLICT_EXISTING : K.READY,
          proposedValue: A.value,
          currentValue: k,
          matchSource: "answer_memory",
          confidence: A.confidence,
          approved: !k,
          allowOverwrite: !1,
          reason: D ? "Field already matches your saved answer." : k ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your saved Answer Memory."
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
        status: K.SKIPPED,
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
    const _ = m.getValue(f);
    let T = typeof _ == "string" ? _.trim() : "";
    if (T && m.source === "personal.phone" && !o.hasCountryCodeSibling) {
      const A = Number(o.maxLength || o.maxlength || 0), k = {
        maxLength: A > 0 ? A : -1,
        pattern: o.pattern || "",
        getAttribute(D) {
          return D === "maxlength" ? A > 0 ? String(A) : null : D === "inputmode" ? o.inputMode || "" : D === "pattern" ? o.pattern || "" : null;
        }
      };
      if (T = Vo(T, k, {
        hasCountryCodeSibling: !1
      }), A > 0 && T.length > A) {
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: K.MANUAL_ACTION_REQUIRED,
          proposedValue: "",
          currentValue: String(o.currentValue || "").trim(),
          matchSource: m.source,
          confidence: 0,
          approved: !1,
          allowOverwrite: !1,
          reason: `Saved phone number exceeds the field length limit (${A}).`
        });
        continue;
      }
    }
    if (!T) {
      const A = p(o, c);
      if (A) {
        T = A.value;
        const k = String(o.currentValue || "").trim();
        s.push({
          fieldId: o.id,
          label: o.label,
          type: o.type,
          category: o.category,
          required: !!o.required,
          ...u,
          status: k ? K.CONFLICT_EXISTING : K.READY,
          proposedValue: T,
          currentValue: k,
          matchSource: "answer_memory",
          confidence: A.confidence,
          approved: !k,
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
        status: K.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: m.source,
        confidence: m.confidence,
        approved: !1,
        allowOverwrite: !1,
        reason: "Matching profile field is empty. Add it to your profile or fill manually."
      });
      continue;
    }
    if (o.type === "number" && !/^-?\d+(?:\.\d+)?$/.test(T)) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        status: K.SKIPPED,
        proposedValue: "",
        currentValue: o.currentValue || "",
        matchSource: m.source,
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: "Saved profile value is not an exact number."
      });
      continue;
    }
    const C = m.confidence, N = String(o.currentValue || "").trim(), h = N && m.source === "personal.phone" ? Ra(
      N,
      T,
      o.hasCountryCodeSibling ? { hasSibling: !0, dialCode: o.detectedCountryCode || "" } : null
    ) : null;
    if (h != null && h.countryMismatch) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        ...u,
        status: K.MANUAL_ACTION_REQUIRED,
        proposedValue: "",
        currentValue: N,
        matchSource: m.source,
        confidence: 0,
        approved: !1,
        allowOverwrite: !1,
        reason: h.reason
      });
      continue;
    }
    if (N && (N.toLowerCase() === T.toLowerCase() || h != null && h.match)) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        status: K.ALREADY_POPULATED,
        proposedValue: T,
        currentValue: N,
        matchSource: m.source,
        confidence: C,
        approved: !1,
        allowOverwrite: !1,
        reason: h != null && h.normalizedMatch ? "Phone number already matches your profile (normalized format)." : "Field already matches your profile."
      });
      continue;
    }
    if (N && N.toLowerCase() !== T.toLowerCase()) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        status: K.CONFLICT_EXISTING,
        ...u,
        proposedValue: T,
        currentValue: N,
        matchSource: m.source,
        confidence: C,
        approved: !1,
        allowOverwrite: !1,
        reason: "Already contains a different value. Approve explicitly to overwrite."
      });
      continue;
    }
    if (C >= Yr.HIGH) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        status: K.READY,
        ...u,
        proposedValue: T,
        currentValue: "",
        matchSource: m.source,
        confidence: C,
        approved: !0,
        allowOverwrite: !1,
        reason: "High-confidence match from saved profile."
      });
      continue;
    }
    if (C >= Yr.MEDIUM) {
      s.push({
        fieldId: o.id,
        label: o.label,
        type: o.type,
        category: o.category,
        required: !!o.required,
        status: K.NEEDS_REVIEW,
        ...u,
        proposedValue: T,
        currentValue: "",
        matchSource: m.source,
        confidence: C,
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
      status: K.SKIPPED,
      proposedValue: "",
      currentValue: "",
      matchSource: m.source,
      confidence: C,
      approved: !1,
      allowOverwrite: !1,
      reason: "Confidence too low for autofill."
    });
  }
  return s;
}
const Ga = "autofy_job_documents_v1", ja = /* @__PURE__ */ new Map();
function gl(e) {
  var t, r;
  return e || (typeof chrome < "u" && ((r = (t = chrome.storage) == null ? void 0 : t.local) != null && r.get) ? chrome.storage.local : null);
}
function _l(e = "") {
  const t = String(e || "").trim();
  return t ? `${Ga}:${t}` : Ga;
}
function Qo({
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
  const i = String(r || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40), l = String(t || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
  return a && (i || l) ? `job_${a}_${i || "role"}_${l || "open"}`.slice(0, 160) : a ? `job_${a}`.slice(0, 160) : i || l ? `job_${i || "org"}_${l || "role"}`.slice(0, 160) : `job_tab_${Number.isInteger(n) ? n : "current"}`;
}
async function hl(e, t) {
  const r = _l(e), n = gl(t);
  if (!n)
    return { ...ja.get(r) || {} };
  try {
    const a = await n.get(r), i = a == null ? void 0 : a[r];
    return i && typeof i == "object" ? { ...i } : {};
  } catch {
    return { ...ja.get(r) || {} };
  }
}
async function Zo(e = "", t = "", { storageArea: r } = {}) {
  const n = String(e || "").trim(), a = String(t || "").trim();
  if (!n || !a) return null;
  const l = (await hl(n, r))[a] || null;
  return !l || l.userId !== n || l.jobContextId !== a ? null : l;
}
async function Sl(e = "", t = "", r = null, { storageArea: n } = {}) {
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
  const i = await Zo(e, t, { storageArea: n });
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
async function Al(e = "", { jobContextId: t = "", optimizedResumeId: r = null } = {}, { storageArea: n } = {}) {
  if (!r)
    return { ok: !0, mode: "original" };
  const a = await Zo(e, t, { storageArea: n });
  return !a || a.userId !== String(e || "").trim() || a.jobContextId !== String(t || "").trim() || a.status !== "active" || !a.useJobSpecificResume || a.jobSpecificResumeId !== r ? {
    ok: !1,
    error: "Selected document does not match this active job context. Upload aborted to prevent cross-job leakage."
  } : { ok: !0, mode: "job_specific", binding: a };
}
async function Tl(e) {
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
function ei(e = []) {
  const t = [], r = [], n = [];
  for (const a of Array.isArray(e) ? e : []) {
    if (!a || !a.id) continue;
    const i = String(a.type || "").toLowerCase();
    if (bl(a)) {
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
async function ti({
  userId: e,
  jobContextId: t,
  originalResume: r,
  targetTabId: n,
  resumeUploadFields: a = [],
  downloadOriginal: i,
  downloadJobSpecific: l,
  uploadFile: f,
  storageArea: s
}) {
  var C;
  if (!a.length || !n)
    return { attempted: !1, ok: !1, results: [] };
  const p = await Sl(e, t, r, {
    storageArea: s
  });
  if (!p.resumeId && !r)
    return { attempted: !1, ok: !1, results: [], reason: "No resume uploaded yet." };
  const o = await Al(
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
  const c = p.isJobSpecific ? await l(p.optimizedResumeId) : await i();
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
  const u = await Tl(c.blob), d = p.isJobSpecific ? p.fileName : c.fileName || (r == null ? void 0 : r.originalFileName) || "Resume.pdf", y = ((C = c.blob) == null ? void 0 : C.type) || (/\.docx$/i.test(d) ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "application/pdf"), m = [];
  let _ = !1, T = !1;
  for (const N of a.slice(0, 2)) {
    const h = await f(n, {
      fieldId: N.id,
      fileKind: "resume",
      fileName: d,
      mimeType: y,
      base64Data: u
    });
    m.push({ fieldId: N.id, label: N.label || "Resume", fileName: d, ...h }), h != null && h.ok && h.verified ? _ = !0 : T = !0;
  }
  return {
    attempted: !0,
    ok: _,
    verified: _,
    manualFallback: T && !_,
    fileName: d,
    isJobSpecific: p.isJobSpecific,
    results: m
  };
}
const El = Yr.HIGH;
function wl(e = {}) {
  const t = e == null ? void 0 : e.autofillMode, r = !!(e != null && e.aiAnswersOptIn);
  return t === Ye.ASK_FIRST ? Ye.ASK_FIRST : t === Ye.AUTO_WITH_AI_ANSWERS && r ? Ye.AUTO_WITH_AI_ANSWERS : Ye.AUTO_HIGH_CONFIDENCE;
}
function Fr(e = {}) {
  return !!(e != null && e.autofillConsentGranted) && !!(e != null && e.aiAnswersOptIn) && wl(e) === Ye.AUTO_WITH_AI_ANSWERS;
}
const ri = /* @__PURE__ */ new Set([
  "text",
  "textarea",
  "select",
  "custom-select",
  "radio-group",
  "checkbox-group"
]), Il = /* @__PURE__ */ new Set([
  "resume_upload",
  "resume_autofill_helper",
  "other_file_upload",
  "legal_declaration",
  "manual_only_question",
  "unstable_locator",
  "custom_combobox"
]);
function Jn(e) {
  return !e || e.alreadyCompletedInSession || !ri.has(e.type) || Il.has(e.matchSource) || e.status === K.ALREADY_POPULATED || e.status === K.CONFLICT_EXISTING ? !1 : e.matchSource === "open_ended_question" || e.status === K.SKIPPED || e.status === K.NEEDS_REVIEW || e.status === K.MANUAL_ACTION_REQUIRED && e.matchSource !== "manual_only_question";
}
function ni(e = []) {
  return (Array.isArray(e) ? e : []).filter((t) => Jn(t)).slice(0, 25).map((t) => ({
    fieldId: t.fieldId,
    label: t.label,
    fieldType: ri.has(t.type) ? t.type : "textarea",
    ...Array.isArray(t.options) && t.options.length > 0 ? { options: t.options.map((r) => String((r == null ? void 0 : r.label) || (r == null ? void 0 : r.value) || "").trim()).filter(Boolean).slice(0, 60) } : {}
  }));
}
function ai(e = [], t = []) {
  const r = /* @__PURE__ */ new Map();
  for (const n of Array.isArray(t) ? t : [])
    n != null && n.fieldId && r.set(n.fieldId, n);
  return (Array.isArray(e) ? e : []).map((n) => {
    const a = r.get(n.fieldId);
    return !a || !Jn(n) ? n : a.status === hn.SENSITIVE ? {
      ...n,
      matchSource: "manual_only_question",
      aiStatus: hn.SENSITIVE,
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
function oi(e) {
  return !!(e && Jn(e) && !e.alreadyCompletedInSession && e.aiStatus === hn.READY && e.aiConfidence >= El && typeof e.aiAnswer == "string" && e.aiAnswer.trim().length > 0 && (!Array.isArray(e.aiWarnings) || e.aiWarnings.length === 0));
}
function Nl(e = [], { allowAiAnswers: t = !1 } = {}) {
  return (Array.isArray(e) ? e : []).filter((r) => !r || r.alreadyCompletedInSession ? !1 : !!(r.status === K.READY && r.confidence >= Yr.HIGH && typeof r.proposedValue == "string" && r.proposedValue.trim().length > 0 || t && oi(r)));
}
function ii(e = [], { allowAiAnswers: t = !1 } = {}) {
  const r = Nl(e, { allowAiAnswers: t }), n = new Set(r.map((a) => a.fieldId));
  return (Array.isArray(e) ? e : []).map((a) => {
    const i = t && oi(a);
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
const Ol = "autofy_agent_session:", Cl = "autofy_agent_tab_sessions:", kl = 20, Ln = /* @__PURE__ */ new Map();
function si(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Ll(e) {
  const t = String(e || "").trim();
  return t ? `${Ol}${t}` : null;
}
function Pl(e) {
  const t = String(e || "").trim();
  return t ? `${Cl}${t}` : null;
}
function Ul({ userId: e, job: t = {}, tabId: r = null, taskId: n = null, mode: a = "autonomous", portalId: i = "" } = {}) {
  const l = (/* @__PURE__ */ new Date()).toISOString();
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
    stage: S.OPENING_JOB,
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
    startedAt: l,
    updatedAt: l
  };
}
async function Rl(e, { chromeApi: t = si() } = {}) {
  var a;
  const r = Ll(e == null ? void 0 : e.userId);
  if (!r || !e) return null;
  const n = { ...e, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
  if (Ln.set(r, n), (a = t == null ? void 0 : t.storage) != null && a.local)
    try {
      await t.storage.local.set({ [r]: n });
    } catch {
    }
  return await Dl(n, { chromeApi: t }), n;
}
async function Dl(e, { chromeApi: t = si() } = {}) {
  var p, o;
  const r = Pl(e == null ? void 0 : e.userId), n = (e == null ? void 0 : e.taskId) || (e == null ? void 0 : e.id);
  if (!r || !n) return null;
  let a = Ln.get(r) || {};
  if ((p = t == null ? void 0 : t.storage) != null && p.local)
    try {
      const c = await t.storage.local.get(r);
      c != null && c[r] && typeof c[r] == "object" && (a = c[r]);
    } catch {
    }
  const i = { ...e, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, l = { ...a, [n]: i }, f = Object.entries(l).sort((c, u) => {
    var d, y;
    return Date.parse(((d = u[1]) == null ? void 0 : d.updatedAt) || 0) - Date.parse(((y = c[1]) == null ? void 0 : y.updatedAt) || 0);
  }).slice(0, kl), s = Object.fromEntries(f);
  if (Ln.set(r, s), (o = t == null ? void 0 : t.storage) != null && o.local)
    try {
      await t.storage.local.set({ [r]: s });
    } catch {
    }
  return i;
}
const vl = "autofy_app_history:", Ml = "autofy_auto_apply_history:", Fl = 20, me = Object.freeze({
  FILL_ASSISTED: "fill_assisted",
  AUTO_APPLY: "auto_apply"
}), ci = /* @__PURE__ */ new Map(), xl = /* @__PURE__ */ new Set([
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
]), Gl = /\b(salary|ctc|compensation|expected pay|pay rate|hourly rate|notice period|joining date|start date|availab|relocat|work auth|authorized to work|visa|sponsor|citizenship|why (do you want|should we hire|this company|this role|join)|cover letter|tell us about yourself|describe your|relevant experience|strengths|weaknesses|agree|certify|declare|signature|acknowledge|consent|dob|birth|gender|pronoun|race|ethnic|veteran|disab|marital|criminal|background check|ssn|tax id|pan|aadhaar|passport|national id)\b/i, jl = /* @__PURE__ */ new Set([
  "open_ended_question",
  "manual_only_question",
  "legal_declaration",
  "cover_letter",
  "resume_upload"
]);
function li(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function ui(e, t = me.FILL_ASSISTED) {
  const r = String(e || "").trim();
  return r ? `${t === me.AUTO_APPLY ? Ml : vl}${r}` : null;
}
function Ba(e) {
  return String(e || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function Bl({ label: e = "", matchSource: t = "" } = {}) {
  if (jl.has(t))
    return { blocked: !0, reason: "Job-specific or manual-only field — never blindly reused." };
  const r = `${e} ${t}`;
  return An.test(r) || Mo.test(r) || qn.test(r) || Gl.test(r) ? {
    blocked: !0,
    reason: "Sensitive or context-dependent answer — confirm manually for each job."
  } : { blocked: !1, reason: "" };
}
function $l(e = {}) {
  const t = String(e.label || "").trim(), r = String(e.matchSource || "").trim(), n = String(e.value ?? "").trim(), a = Bl({ label: t, matchSource: r });
  return a.blocked ? { category: "context_dependent", reason: a.reason } : !n || n.length > 240 ? { category: "skip", reason: "Empty or too long for safe reuse." } : xl.has(r) ? { category: "reusable_personal", reason: "Reusable profile/contact field." } : r && !r.startsWith("education.") && !r.startsWith("experience.") ? { category: "skip", reason: "Not marked safe for automatic cross-job reuse." } : /^(education|experience)\./.test(r) ? { category: "reusable_personal", reason: "Verified background entry." } : { category: "skip", reason: "Context-dependent or custom field." };
}
const ve = Object.freeze({
  IN_PROGRESS: "in_progress",
  NEEDS_ATTENTION: "needs_attention",
  READY_TO_REVIEW: "ready_to_review",
  SUBMITTED_BY_USER: "submitted_by_user",
  SUBMITTED_CONFIRMED: "submitted_confirmed",
  SUBMISSION_UNCONFIRMED: "submission_unconfirmed",
  PAUSED: "paused"
});
function Yl(e = "") {
  switch (String(e || "").toLowerCase()) {
    case "submitted_confirmed":
      return ve.SUBMITTED_CONFIRMED;
    case "submission_unconfirmed":
      return ve.SUBMISSION_UNCONFIRMED;
    case "submitted_by_user":
      return ve.SUBMITTED_BY_USER;
    case "paused":
      return ve.PAUSED;
    case "ready_to_review":
    case "ready_to_submit":
    case "completed":
      return ve.READY_TO_REVIEW;
    case "needs_attention":
    case "incomplete":
    case "failed":
      return ve.NEEDS_ATTENTION;
    default:
      return ve.IN_PROGRESS;
  }
}
function xt({
  userId: e,
  workflow: t = me.FILL_ASSISTED,
  url: r = "",
  domain: n = "",
  companyName: a = "",
  jobTitle: i = "",
  location: l = "",
  status: f = ve.IN_PROGRESS,
  coverLetterStatus: s = "none",
  pendingQuestionsCount: p = 0,
  resume: o = null,
  plan: c = [],
  fillResults: u = [],
  now: d = (/* @__PURE__ */ new Date()).toISOString()
} = {}) {
  const y = t === me.AUTO_APPLY ? me.AUTO_APPLY : me.FILL_ASSISTED, m = Js(r) || "", _ = Zr(r) || "", T = /* @__PURE__ */ new Map();
  for (const R of Array.isArray(c) ? c : [])
    R != null && R.fieldId && T.set(R.fieldId, R);
  const C = [], N = [], h = /* @__PURE__ */ new Set(), A = /* @__PURE__ */ new Set();
  let k = 0, D = 0;
  for (const R of Array.isArray(u) ? u : []) {
    if (!(R != null && R.fieldId)) continue;
    const g = T.get(R.fieldId) || {}, w = R.label || g.label || R.fieldId, F = R.matchSource || g.matchSource || "", v = R.verified === !0 && (R.outcome === Ca.FILLED || R.outcome === Ca.ALREADY_POPULATED);
    v ? k += 1 : D += 1;
    const L = R.filledValue ?? g.aiAnswer ?? g.proposedValue ?? g.currentValue ?? "", B = $l({ label: w, matchSource: F, value: L });
    if (B.category === "reusable_personal" && v) {
      const I = F || Ba(w);
      I && !h.has(I) && (h.add(I), C.push({
        fieldId: R.fieldId,
        label: w,
        matchSource: F,
        value: String(L).trim(),
        category: "reusable_personal"
      }));
    } else if (B.category === "context_dependent") {
      const I = Ba(w);
      I && !A.has(I) && (A.add(I), N.push({
        label: w,
        matchSource: F,
        reason: B.reason
      }));
    }
  }
  const G = m ? `${_}:${new URL(m).pathname}` : `${n}:${a}:${i}`;
  return {
    id: `app_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    stableKey: G,
    userId: String(e || ""),
    companyName: String(a || "").trim() || null,
    jobTitle: String(i || "").trim() || null,
    location: String(l || "").trim() || null,
    url: m || null,
    origin: _ || null,
    domain: String(n || "").trim() || null,
    date: d,
    lastActivity: d,
    status: Yl(f),
    coverLetterStatus: s,
    pendingQuestionsCount: Math.max(0, Number(p) || 0),
    resumeRef: o != null && o.originalFileName ? {
      fileName: String(o.originalFileName).slice(0, 120),
      uploadedAt: o.uploadedAt || null
    } : null,
    filledCount: k,
    skippedCount: D,
    reusableFields: C.slice(0, 25),
    contextDependentFields: N.slice(0, 15),
    workflow: y,
    source: y === me.AUTO_APPLY ? "auto_apply_agent" : "autofill_session"
  };
}
async function Vl(e, { workflow: t = me.FILL_ASSISTED, chromeApi: r = li() } = {}) {
  var a;
  const n = ui(e, t);
  if (!n) return [];
  if (!((a = r == null ? void 0 : r.storage) != null && a.local))
    return [...ci.get(n) || []];
  try {
    const i = await r.storage.local.get(n);
    return (Array.isArray(i == null ? void 0 : i[n]) ? i[n] : []).filter((f) => f && typeof f == "object" && f.id).sort((f, s) => Date.parse(s.date || 0) - Date.parse(f.date || 0));
  } catch {
    return [];
  }
}
async function di(e, t, { workflow: r = (t == null ? void 0 : t.workflow) || me.FILL_ASSISTED, chromeApi: n = li() } = {}) {
  var p;
  const a = ui(e, r);
  if (!a || !t || typeof t != "object")
    return [];
  const i = {
    ...t,
    workflow: r === me.AUTO_APPLY ? me.AUTO_APPLY : me.FILL_ASSISTED
  }, f = (await Vl(e, { workflow: r, chromeApi: n })).filter(
    (o) => !(i.stableKey && o.stableKey === i.stableKey)
  ), s = [i, ...f].slice(0, Fl);
  if (ci.set(a, s), (p = n == null ? void 0 : n.storage) != null && p.local)
    try {
      await n.storage.local.set({ [a]: s });
    } catch {
    }
  return s;
}
const Kl = Object.freeze([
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
function ql(e = "") {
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
  for (const a of Kl)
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
const Wl = "content/contentScript.js";
function fi(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Hl(e) {
  return !!(e != null && e.scripting && typeof e.scripting.executeScript == "function");
}
function zl(e) {
  var t, r, n;
  try {
    return ((n = (r = (t = e == null ? void 0 : e.runtime) == null ? void 0 : t.getManifest) == null ? void 0 : r.call(t)) == null ? void 0 : n.permissions) || [];
  } catch {
    return [];
  }
}
async function Jl(e, t, r = fi()) {
  try {
    return { ok: !0, response: await r.tabs.sendMessage(e, t) };
  } catch (n) {
    return { ok: !1, error: n };
  }
}
async function tt(e, { chromeApi: t = fi() } = {}) {
  var f, s, p, o;
  const r = await Jl(e, { type: U.DETECTION_PING }, t);
  if (r.ok && ((f = r.response) != null && f.ok))
    return { ok: !0, via: "already_injected" };
  if (Hl(t))
    try {
      return await t.scripting.executeScript({
        target: { tabId: e },
        files: [Wl]
      }), { ok: !0, via: "popup_scripting" };
    } catch (c) {
      const u = Do((c == null ? void 0 : c.message) || "");
      return {
        ok: !1,
        code: u.code,
        error: u.message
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
  const a = zl(t).includes("scripting");
  let i = "";
  try {
    i = ((o = (p = (s = t == null ? void 0 : t.runtime) == null ? void 0 : s.getManifest) == null ? void 0 : p.call(s)) == null ? void 0 : o.version) || "";
  } catch {
    i = "";
  }
  const l = i ? ` (version ${i})` : "";
  return {
    ok: !1,
    code: "SCRIPTING_UNAVAILABLE",
    error: a ? "Chrome scripting API is unavailable in this context. Close this popup, reload Autofy at chrome://extensions, and reopen it." : `The "scripting" permission is not active yet. Click Reload (↻) on Autofy at chrome://extensions${l}.`
  };
}
const Xl = 120 * 1e3, Ze = /* @__PURE__ */ new Map();
let At = "", $a = !1;
function Ql() {
  var e, t;
  $a || typeof chrome > "u" || !((t = (e = chrome.storage) == null ? void 0 : e.onChanged) != null && t.addListener) || ($a = !0, chrome.storage.onChanged.addListener((r, n) => {
    var l, f, s, p, o, c, u, d;
    if (n !== "local" || !(r != null && r[et])) return;
    const a = String(((f = (l = r[et].oldValue) == null ? void 0 : l.user) == null ? void 0 : f.id) || ((p = (s = r[et].oldValue) == null ? void 0 : s.user) == null ? void 0 : p._id) || "").trim(), i = String(((c = (o = r[et].newValue) == null ? void 0 : o.user) == null ? void 0 : c.id) || ((d = (u = r[et].newValue) == null ? void 0 : u.user) == null ? void 0 : d._id) || "").trim();
    (!i || a && a !== i) && (Ze.clear(), At = i);
  }));
}
async function Zl(e = "") {
  var r, n;
  Ql();
  const t = String(e || "").trim();
  if (t) return t;
  try {
    const a = await se();
    return String(((r = a == null ? void 0 : a.user) == null ? void 0 : r.id) || ((n = a == null ? void 0 : a.user) == null ? void 0 : n._id) || "").trim();
  } catch {
    return "";
  }
}
async function pi({ forceRefresh: e = !1, userId: t = "" } = {}) {
  var i;
  const r = await Zl(t);
  if (!r)
    return At && (Ze.clear(), At = ""), null;
  At && At !== r && Ze.delete(At), At = r;
  const n = Date.now(), a = Ze.get(r);
  if (!e && a && n - a.cachedAtMs < Xl)
    return a.snapshot;
  try {
    const l = await ms();
    if (l != null && l.ok && l.data && Array.isArray(l.data.questions)) {
      const f = {
        questions: l.data.questions,
        answers: Array.isArray(l.data.answers) ? l.data.answers : [],
        links: Array.isArray(l.data.links) ? l.data.links : []
      };
      return Ze.set(r, { snapshot: f, cachedAtMs: n }), f;
    }
    if ((l == null ? void 0 : l.status) === 401 || (l == null ? void 0 : l.status) === 403)
      return Ze.delete(r), null;
  } catch {
  }
  return ((i = Ze.get(r)) == null ? void 0 : i.snapshot) || null;
}
function eu(e = "") {
  const t = String(e || "").trim();
  t ? Ze.delete(t) : Ze.clear();
}
function mr() {
  return typeof globalThis.chrome < "u" ? globalThis.chrome : void 0;
}
async function tu(e) {
  const t = mr();
  if (!(t != null && t.tabs) || !e)
    return {
      ok: !1,
      error: "Active browser tab is unavailable for scanning."
    };
  const r = await tt(e, { chromeApi: t });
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
async function bi(e, t) {
  const r = mr();
  if (!(r != null && r.tabs) || !e)
    return {
      ok: !1,
      error: "Active browser tab is unavailable for autofill."
    };
  const n = await tt(e, { chromeApi: r });
  if (!n.ok)
    return n;
  try {
    const a = await r.tabs.sendMessage(e, {
      type: U.AUTOFILL_EXECUTE,
      items: t
    });
    return a != null && a.ok ? {
      ok: !0,
      summary: a.summary,
      results: a.results || []
    } : {
      ok: !1,
      error: (a == null ? void 0 : a.error) || "Autofill could not be completed."
    };
  } catch {
    return {
      ok: !1,
      error: "Lost connection to the page. Rescan the page and try again."
    };
  }
}
async function yi(e, { fieldId: t, fileKind: r = "resume", fileName: n, mimeType: a = "application/pdf", base64Data: i }) {
  const l = mr();
  if (!(l != null && l.tabs) || !e || !t)
    return { ok: !1, manualFallback: !0, reason: "Active browser tab is unavailable for file upload." };
  const f = await tt(e, { chromeApi: l });
  if (!f.ok)
    return { ok: !1, manualFallback: !0, reason: f.error || "Could not access the page to upload the file." };
  try {
    const s = await l.tabs.sendMessage(e, {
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
async function mi(e, t) {
  const r = mr();
  if (!(r != null && r.tabs) || !e || !t)
    return { ok: !0, summary: { sectionsProcessed: 0, entriesAdded: 0, entriesFilled: 0, entriesFailed: 0 }, sections: [] };
  const n = await tt(e, { chromeApi: r });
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
async function ru(e) {
  const t = mr();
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
function nu(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
async function au(e, t, { timeoutMs: r = 3500, chromeApi: n = nu() } = {}) {
  if (!(n != null && n.tabs) || !e)
    return { ok: !1, error: "Active browser tab is unavailable." };
  const a = await tt(e, { chromeApi: n });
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
const rn = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9]), ut = rn.length, Pn = "autofy_cta_retry:", Un = "autofy_blocker_watch:", gi = 3e4, ou = 12e4;
function _i(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function hi(e) {
  return `${Pn}${String(e || "")}`;
}
function iu(e = "") {
  const t = String(e || "");
  return t.startsWith(Pn) ? { kind: "cta_retry", taskId: t.slice(Pn.length) } : t.startsWith(Un) ? { kind: "blocker_watch", taskId: t.slice(Un.length) } : null;
}
function Si(e) {
  return `${Un}${String(e || "")}`;
}
function Rn({
  jobKey: e = "",
  phase: t = "retrying",
  attempt: r = 0,
  nowMs: n = Date.now()
} = {}) {
  return {
    phase: t,
    // 'idle' | 'retrying' | 'monitoring' | 'found' | 'exhausted_unavailable' | 'stopped'
    attempt: Math.max(0, Number(r) || 0),
    maxAttempts: ut,
    lastStrategy: "",
    nextDelaySec: rn[0],
    nextCheckAtMs: null,
    monitorChecks: 0,
    jobKey: String(e || "").slice(0, 300),
    startedAtMs: n,
    updatedAtMs: n
  };
}
function su(e = null, { strategy: t = "", nowMs: r = Date.now() } = {}) {
  const n = e && typeof e == "object" ? e : Rn({ nowMs: r }), a = (Number(n.attempt) || 0) + 1;
  if (a <= ut) {
    const f = rn[a - 1];
    return {
      ...n,
      phase: "retrying",
      attempt: a,
      maxAttempts: ut,
      lastStrategy: String(t || n.lastStrategy || "").slice(0, 80),
      nextDelaySec: f,
      nextCheckAtMs: r + f * 1e3,
      updatedAtMs: r
    };
  }
  const i = (Number(n.monitorChecks) || 0) + 1, l = Math.min(
    ou,
    gi * Math.min(4, i)
  );
  return {
    ...n,
    phase: "monitoring",
    attempt: ut,
    maxAttempts: ut,
    lastStrategy: String(t || "comprehensive_monitor").slice(0, 80),
    nextDelaySec: Math.round(l / 1e3),
    nextCheckAtMs: r + l,
    monitorChecks: i,
    updatedAtMs: r
  };
}
async function $e(e, t, { chromeApi: r = _i(), kind: n = "cta_retry" } = {}) {
  var i;
  if (!e || !((i = r == null ? void 0 : r.alarms) != null && i.create))
    return { ok: !1, supported: !1 };
  const a = n === "blocker_watch" ? Si(e) : hi(e);
  try {
    typeof r.alarms.clear == "function" && await r.alarms.clear(a);
    const l = Math.max(1e3, Number(t) || gi), f = Math.max(0.5, l / 6e4);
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
async function we(e, { chromeApi: t = _i() } = {}) {
  var n;
  if (!e || !((n = t == null ? void 0 : t.alarms) != null && n.clear))
    return !1;
  let r = !1;
  for (const a of [hi(e), Si(e)])
    try {
      await t.alarms.clear(a) && (r = !0);
    } catch {
    }
  return r;
}
const Dn = "autofy_tasks_v1", cu = 80, lu = 336 * 60 * 60 * 1e3, uu = 300 * 1e3;
let vn = {}, Ya = Promise.resolve();
const nn = /* @__PURE__ */ new Set(), Xn = /* @__PURE__ */ new Set(), pr = /* @__PURE__ */ new Set(), du = 1200, Gt = /* @__PURE__ */ new Map(), cr = /* @__PURE__ */ new Map();
let Va = 0;
function gr(e) {
  const t = Ya.then(e, e);
  return Ya = t.catch(() => {
  }), t;
}
function Le(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function an(e = "task") {
  return `${e}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function xr(e = {}, t = Date.now()) {
  const r = Object.entries(e || {}).filter(([, a]) => {
    if (!a || typeof a != "object" || !a.taskId) return !1;
    const i = Number(a.updatedAtMs || Date.parse(a.updatedAt || ""));
    return Number.isNaN(i) || a.status === M.RUNNING || a.status === M.WAITING || a.status === M.PAUSED ? !0 : t - i <= lu;
  });
  r.sort(
    (a, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(a[1].updatedAtMs || Date.parse(a[1].updatedAt || 0))
  );
  const n = {};
  for (const [a, i] of r.slice(0, cu))
    n[a] = i;
  return n;
}
async function rt(e = Le()) {
  var r;
  const t = (r = e == null ? void 0 : e.storage) == null ? void 0 : r.local;
  if (!t || typeof t.get != "function")
    return xr(vn);
  try {
    const n = await t.get(Dn);
    return xr((n == null ? void 0 : n[Dn]) || {});
  } catch {
    return xr(vn);
  }
}
async function Vt(e, t = Le()) {
  var a;
  const r = xr(e);
  vn = r;
  const n = (a = t == null ? void 0 : t.storage) == null ? void 0 : a.local;
  if (n && typeof n.set == "function")
    try {
      await n.set({ [Dn]: r });
    } catch {
    }
  return r;
}
function _r(e, t = Le()) {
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
function fu(e, { syncBackend: t = !1 } = {}) {
  var s, p, o, c, u, d, y, m, _, T, C, N, h, A, k, D, G, R, g, w, F, v;
  if (!t || !(e != null && e.taskId)) return;
  const r = {
    taskId: e.taskId,
    tabId: Number.isInteger(e.tabId) && e.tabId > 0 ? e.tabId : null,
    workflow: e.workflow || he.AUTO_APPLY,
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
      stepsCompleted: Math.max(0, Number((c = e.progress) == null ? void 0 : c.stepsCompleted) || 0),
      submittedCount: Math.max(0, Number((u = e.progress) == null ? void 0 : u.submittedCount) || 0),
      targetLimit: ((d = e.progress) == null ? void 0 : d.targetLimit) === null || ((y = e.progress) == null ? void 0 : y.targetLimit) === void 0 ? null : Math.max(1, Number(e.progress.targetLimit)),
      unlimited: !!((m = e.progress) != null && m.unlimited)
    },
    jobContext: {
      jobId: String(((_ = e.jobContext) == null ? void 0 : _.jobId) || ((T = e.jobContext) == null ? void 0 : T.id) || "").slice(0, 320),
      title: String(((C = e.jobContext) == null ? void 0 : C.title) || "").slice(0, 220),
      company: String(((N = e.jobContext) == null ? void 0 : N.company) || "").slice(0, 180),
      location: String(((h = e.jobContext) == null ? void 0 : h.location) || "").slice(0, 180),
      url: String(((A = e.jobContext) == null ? void 0 : A.url) || "").slice(0, 900)
    },
    pauseReason: String(e.pauseReason || "").slice(0, 200),
    error: String(e.error || "").slice(0, 500),
    recovery: {
      stepFingerprint: String(((k = e.recovery) == null ? void 0 : k.stepFingerprint) || "").slice(0, 180),
      entryHops: Math.max(0, Number((D = e.recovery) == null ? void 0 : D.entryHops) || 0),
      lastUrl: String(((G = e.recovery) == null ? void 0 : G.lastUrl) || "").slice(0, 900),
      actionSignatures: Array.isArray((R = e.recovery) == null ? void 0 : R.actionSignatures) ? e.recovery.actionSignatures.slice(-40) : []
    },
    ...(g = e.submissionEvidence) != null && g.confirmed ? {
      submissionEvidence: {
        confirmed: !0,
        confirmationText: String(e.submissionEvidence.confirmationText || "").slice(0, 300),
        confirmedAt: e.submissionEvidence.confirmedAt || (/* @__PURE__ */ new Date()).toISOString(),
        url: String(e.submissionEvidence.url || ((w = e.jobContext) == null ? void 0 : w.url) || "").slice(0, 900)
      }
    } : {}
  }, n = JSON.stringify({
    status: r.status,
    stage: r.stage,
    stageMessage: r.stageMessage,
    current: r.progress.current,
    filledCount: r.progress.filledCount,
    submittedCount: r.progress.submittedCount,
    confirmed: !!((F = r.submissionEvidence) != null && F.confirmed),
    url: r.jobContext.url
  }), a = !!((v = r.submissionEvidence) != null && v.confirmed) || r.status === M.SUBMITTED || r.status === M.FAILED || r.status === M.STOPPED || r.status === M.PAUSED || r.status === M.COMPLETED;
  if (!a && cr.get(r.taskId) === n)
    return;
  const i = (L) => {
    const B = Gt.get(L);
    B && (Gt.delete(L), B.timer && clearTimeout(B.timer), !(Date.now() < Va) && (cr.set(L, B.signature), Promise.resolve().then(() => gs(B.payload)).then((I) => {
      if (I && !I.ok && I.status === 429) {
        const j = Math.min(60, Math.max(5, Number(I.retryAfterSeconds) || 15));
        Va = Date.now() + j * 1e3, cr.delete(L);
      }
    }).catch(() => {
      cr.delete(L);
    })));
  }, l = Gt.get(r.taskId);
  l != null && l.timer && clearTimeout(l.timer);
  const f = a ? null : setTimeout(() => i(r.taskId), du);
  Gt.set(r.taskId, { payload: r, signature: n, timer: f }), a && i(r.taskId);
}
function pu({
  taskId: e = an("task"),
  userId: t = "",
  tabId: r = null,
  parentTaskId: n = null,
  workflow: a = he.AUTO_APPLY,
  mode: i = "",
  portalId: l = "",
  portalName: f = "",
  status: s = M.RUNNING,
  stage: p = "idle",
  message: o = "",
  jobContext: c = null,
  progress: u = {},
  recovery: d = {},
  allowAiAnswers: y = !1,
  selectedPortalIds: m = null,
  nowMs: _ = Date.now()
} = {}) {
  const T = new Date(_).toISOString();
  return {
    taskId: e,
    userId: String(t || ""),
    tabId: Number.isInteger(r) && r > 0 ? r : null,
    parentTaskId: n || null,
    workflow: a,
    mode: i || "",
    portalId: l || "",
    portalName: f || "",
    status: s,
    stage: p,
    message: o,
    allowAiAnswers: !!y,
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
      lastUrl: String(d.lastUrl || (c == null ? void 0 : c.url) || ""),
      actionSignatures: Array.isArray(d.actionSignatures) ? d.actionSignatures.slice(-40) : [],
      clickedNextFingerprints: Array.isArray(d.clickedNextFingerprints) ? d.clickedNextFingerprints.slice(-40) : [],
      processedJobUrls: Array.isArray(d.processedJobUrls) ? d.processedJobUrls.slice(-100) : [],
      childTabIds: Array.isArray(d.childTabIds) ? d.childTabIds.filter((C) => Number.isInteger(C) && C > 0).slice(-10) : [],
      ctaRetry: d.ctaRetry && typeof d.ctaRetry == "object" ? d.ctaRetry : null
    },
    submissionEvidence: {
      confirmed: !1,
      confirmationText: "",
      confirmedAt: null,
      url: ""
    },
    createdAt: T,
    updatedAt: T,
    updatedAtMs: _
  };
}
function Qn(e) {
  return !e || pr.has(e) ? !1 : (pr.add(e), !0);
}
function Zn(e) {
  pr.delete(e);
}
function bu(e) {
  return pr.has(e);
}
function yu(e) {
  e && nn.add(e);
}
function Ai(e) {
  e && (Xn.add(e), nn.delete(e));
}
function mu(e) {
  nn.delete(e), Xn.delete(e);
}
function ft(e) {
  return e ? Xn.has(e) ? "stopped" : nn.has(e) ? "paused" : null : null;
}
async function ze(e, { userId: t = "", chromeApi: r = Le() } = {}) {
  if (!e) return null;
  const a = (await rt(r))[e] || null;
  return !a || t && a.userId && a.userId !== String(t) ? null : a;
}
function ea(e = "") {
  return e === M.RUNNING || e === M.WAITING || e === M.PAUSED;
}
async function qr({ userId: e = "", workflow: t = "", status: r = "", tabId: n = null, activeOnly: a = !1 } = {}, { chromeApi: i = Le() } = {}) {
  const l = await rt(i);
  let f = Object.values(l);
  return e && (f = f.filter((s) => s.userId === String(e))), t && (f = f.filter((s) => s.workflow === t)), r && (f = f.filter((s) => s.status === r)), a && (f = f.filter((s) => ea(s.status))), Number.isInteger(n) && (f = f.filter((s) => s.tabId === n)), f.sort((s, p) => Number(p.updatedAtMs || 0) - Number(s.updatedAtMs || 0)), f;
}
async function Wr(e, { userId: t = "", chromeApi: r = Le() } = {}) {
  if (!e) return !1;
  const n = await gr(async () => {
    const a = await rt(r), i = a[e];
    if (!i || t && i.userId && i.userId !== String(t))
      return !1;
    delete a[e];
    const l = Gt.get(e);
    return l != null && l.timer && clearTimeout(l.timer), Gt.delete(e), cr.delete(e), await Vt(a, r), !0;
  });
  return n && (we(e, { chromeApi: r }).catch(() => {
  }), _r(null, r)), n;
}
async function gu({
  userId: e = "",
  workflow: t = "",
  chromeApi: r = Le()
} = {}) {
  const n = await gr(async () => {
    const a = await rt(r);
    let i = 0;
    for (const [l, f] of Object.entries(a))
      e && f.userId && f.userId !== String(e) || t && f.workflow !== t || ea(f.status) || (delete a[l], i += 1);
    return i > 0 && await Vt(a, r), i;
  });
  return n > 0 && _r(null, r), { removedCount: n };
}
async function ta(e, { chromeApi: t = Le() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const r = await rt(t), n = Object.values(r).filter(
    (a) => {
      var i;
      return a.tabId === e || Array.isArray((i = a.recovery) == null ? void 0 : i.childTabIds) && a.recovery.childTabIds.includes(e);
    }
  ).sort((a, i) => Number(i.updatedAtMs || 0) - Number(a.updatedAtMs || 0));
  return n.find(
    (a) => a.status === M.RUNNING || a.status === M.WAITING || a.status === M.PAUSED
  ) || n[0] || null;
}
async function Ti(e, t, { chromeApi: r = Le(), nowMs: n = Date.now() } = {}) {
  return !e || !Number.isInteger(t) || t <= 0 ? null : gr(async () => {
    var p;
    const a = await rt(r), i = a[e];
    if (!i) return null;
    const l = Array.isArray((p = i.recovery) == null ? void 0 : p.childTabIds) ? i.recovery.childTabIds : [], f = Array.from(/* @__PURE__ */ new Set([...l, t])).slice(-10), s = {
      ...i,
      recovery: {
        ...i.recovery || {},
        childTabIds: f
      },
      updatedAtMs: n,
      updatedAt: new Date(n).toISOString()
    };
    return a[e] = s, await Vt(a, r), s;
  });
}
async function Nt(e, { chromeApi: t = Le(), nowMs: r = Date.now(), broadcast: n = !0, syncBackend: a = !1 } = {}) {
  if (!(e != null && e.taskId)) return null;
  const i = await gr(async () => {
    const l = await rt(t), s = l[e.taskId] || null || pu({ ...e, nowMs: r }), p = {
      ...s.progress || {},
      ...e.progress || {}
    }, o = {
      ...s.recovery || {},
      ...e.recovery || {}
    }, c = e.jobContext === void 0 ? s.jobContext : e.jobContext ? { ...s.jobContext || {}, ...e.jobContext } : null, u = e.submissionEvidence ? { ...s.submissionEvidence || {}, ...e.submissionEvidence } : s.submissionEvidence;
    let d = e.status !== void 0 ? e.status : s.status;
    d === M.SUBMITTED && !(u != null && u.confirmed) && (d = M.WAITING);
    const y = {
      ...s,
      ...e,
      status: d,
      progress: p,
      recovery: o,
      jobContext: c,
      submissionEvidence: u,
      updatedAtMs: r,
      updatedAt: new Date(r).toISOString()
    };
    return l[y.taskId] = y, await Vt(l, t), y;
  });
  return n && _r(i, t), a && fu(i, { syncBackend: !0 }), i;
}
function $t(e, t, r = Le()) {
  var a, i;
  if (!((a = r == null ? void 0 : r.tabs) != null && a.sendMessage) || !e) return;
  const n = /* @__PURE__ */ new Set();
  Number.isInteger(e.tabId) && e.tabId > 0 && n.add(e.tabId);
  for (const l of ((i = e.recovery) == null ? void 0 : i.childTabIds) || [])
    Number.isInteger(l) && l > 0 && n.add(l);
  for (const l of n)
    try {
      const f = r.tabs.sendMessage(l, t);
      f && typeof f.catch == "function" && f.catch(() => {
      });
    } catch {
    }
}
async function Ei(e, { userId: t = "", reason: r = "Paused by user.", chromeApi: n = Le(), syncBackend: a = !1 } = {}) {
  var s, p, o, c, u;
  const i = await ze(e, { userId: t, chromeApi: n });
  if (!i) return null;
  if (yu(e), await we(e, { chromeApi: n }), $t(i, { type: U.AGENT_STOP_CTA_WATCH }, n), i.status === M.SUBMITTED || i.status === M.STOPPED || i.status === M.COMPLETED)
    return i;
  const l = (s = i.recovery) != null && s.ctaRetry ? { ...i.recovery.ctaRetry, phase: "paused", nextCheckAtMs: null } : null, f = await Nt(
    {
      taskId: e,
      status: M.PAUSED,
      stage: "paused",
      pauseReason: r,
      message: r,
      ...l ? { recovery: { ctaRetry: l } } : {}
    },
    { chromeApi: n, syncBackend: a }
  );
  return $t(
    f,
    {
      type: U.AGENT_TAB_PROGRESS_UPDATE,
      payload: {
        taskId: e,
        stage: "paused",
        message: r,
        jobTitle: ((p = f.jobContext) == null ? void 0 : p.title) || "",
        company: ((o = f.jobContext) == null ? void 0 : o.company) || "",
        jobUrl: ((c = f.jobContext) == null ? void 0 : c.url) || "",
        filledCount: ((u = f.progress) == null ? void 0 : u.filledCount) || 0,
        completedSteps: []
      }
    },
    n
  ), a && Promise.resolve().then(
    () => Sn(e, {
      status: M.PAUSED,
      stage: "paused",
      stageMessage: r,
      pauseReason: r
    })
  ).catch(() => {
  }), f;
}
async function mn(e, {
  userId: t = "",
  reason: r = "Stopped by user.",
  chromeApi: n = Le(),
  syncBackend: a = !1,
  removeOnStop: i = !1
} = {}) {
  var p;
  const l = await ze(e, { userId: t, chromeApi: n });
  if (!l) return null;
  if (Ai(e), await we(e, { chromeApi: n }), $t(l, { type: U.AGENT_STOP_CTA_WATCH }, n), $t(
    l,
    { type: U.AGENT_TAB_PROGRESS_UPDATE, hide: !0, payload: { taskId: e, stage: "stopped" } },
    n
  ), l.status === M.SUBMITTED)
    return i && await Wr(e, { userId: t, chromeApi: n }), l;
  const f = (p = l.recovery) != null && p.ctaRetry ? { ...l.recovery.ctaRetry, phase: "stopped", nextCheckAtMs: null } : null;
  if (i)
    return await Wr(e, { userId: t, chromeApi: n }), a && Promise.resolve().then(
      () => Sn(e, {
        status: M.STOPPED,
        stage: "stopped",
        stageMessage: r
      })
    ).catch(() => {
    }), {
      ...l,
      status: M.STOPPED,
      stage: "stopped",
      pauseReason: "",
      message: r,
      ...f ? { recovery: { ...l.recovery || {}, ctaRetry: f } } : {}
    };
  const s = await Nt(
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
    () => Sn(e, {
      status: M.STOPPED,
      stage: "stopped",
      stageMessage: r
    })
  ).catch(() => {
  }), s;
}
async function _u({
  userId: e = "",
  workflow: t = "",
  chromeApi: r = Le(),
  syncBackend: n = !1,
  removeOnStop: a = !1
} = {}) {
  const i = await gr(async () => {
    var o;
    const l = await rt(r), f = Date.now(), s = new Date(f).toISOString();
    let p = 0;
    for (const [c, u] of Object.entries(l))
      e && u.userId !== String(e) || t && u.workflow !== t || (ea(u.status) ? (Ai(u.taskId), we(u.taskId, { chromeApi: r }).catch(() => {
      }), $t(u, { type: U.AGENT_STOP_CTA_WATCH }, r), $t(
        u,
        { type: U.AGENT_TAB_PROGRESS_UPDATE, hide: !0, payload: { taskId: u.taskId, stage: "stopped" } },
        r
      ), a ? delete l[c] : (u.status = M.STOPPED, u.stage = "stopped", u.message = "Stopped by user (Stop All).", u.pauseReason = "", (o = u.recovery) != null && o.ctaRetry && (u.recovery.ctaRetry = { ...u.recovery.ctaRetry, phase: "stopped", nextCheckAtMs: null }), u.updatedAtMs = f, u.updatedAt = s), p += 1) : a && delete l[c]);
    return await Vt(l, r), p;
  });
  return _r(null, r), n && Promise.resolve().then(() => _s()).catch(() => {
  }), { stoppedCount: i };
}
async function hu({
  chromeApi: e = Le(),
  nowMs: t = Date.now()
} = {}) {
  var a, i, l, f, s, p, o, c;
  const r = await rt(e);
  let n = 0;
  for (const u of Object.values(r)) {
    const d = t - Number(u.updatedAtMs || 0) >= uu, y = u.stage === "monitoring_page" || u.stage === "searching_cta" || ((i = (a = u.recovery) == null ? void 0 : a.ctaRetry) == null ? void 0 : i.phase) === "monitoring" || ((f = (l = u.recovery) == null ? void 0 : l.ctaRetry) == null ? void 0 : f.phase) === "retrying";
    if (u.status === M.RUNNING && (!pr.has(u.taskId) || d)) {
      if (y) {
        u.message = ((p = (s = u.recovery) == null ? void 0 : s.ctaRetry) == null ? void 0 : p.phase) === "monitoring" ? "Monitoring page changes for application CTA..." : `Searching for application CTA (Attempt ${((c = (o = u.recovery) == null ? void 0 : o.ctaRetry) == null ? void 0 : c.attempt) || 1} of 9)...`, u.updatedAtMs = t, u.updatedAt = new Date(t).toISOString(), n += 1;
        continue;
      }
      u.status = M.PAUSED, u.stage = "paused", u.pauseReason = "worker_restarted", u.message = "Paused safely after background restart. Click Resume to continue.", u.updatedAtMs = t, u.updatedAt = new Date(t).toISOString(), n += 1;
    }
  }
  return n > 0 && (await Vt(r, e), _r(null, e)), { recovered: n };
}
async function wi(e, { chromeApi: t = Le(), sinceMs: r = 0, parentTaskId: n = null } = {}) {
  var l, f;
  const a = await qr({ userId: e }, { chromeApi: t }), i = /* @__PURE__ */ new Set();
  for (const s of a) {
    if (!((l = s.submissionEvidence) != null && l.confirmed) || n && s.parentTaskId !== n && s.taskId !== n) continue;
    if (r > 0) {
      const c = Date.parse(s.submissionEvidence.confirmedAt || s.updatedAt || "");
      if (Number.isFinite(c) && c < r) continue;
    }
    const p = s.submissionEvidence.url || ((f = s.jobContext) == null ? void 0 : f.url) || s.taskId, o = String(p).split("#")[0].split("?")[0].toLowerCase();
    i.add(o);
  }
  return i.size;
}
const Mn = "autofy_ats_patterns_v1", Su = 60, Ka = 10, Au = /[@]|(?:\+?\d[\d\s()-]{6,}\d)|(?:https?:\/\/)|(?:bearer\s+)|(?:password|secret|token|ssn|aadhaar|pan\b)/i;
function Tu(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Eu(e = "", t = "") {
  if (e)
    try {
      const n = new URL(String(e)).hostname.toLowerCase().replace(/^www\./, "");
      if (n && n.length <= 120) return n;
    } catch {
    }
  return String(t || "").toLowerCase().replace(/[^a-z0-9_.-]+/g, "").slice(0, 60) || "";
}
function wu(e = "") {
  const t = String(e || "").replace(/\s+/g, " ").trim();
  return !t || t.length < 2 || t.length > 60 || Au.test(t) ? "" : t;
}
function Rr(e = [], t = "") {
  const r = wu(t);
  if (!r) return Array.isArray(e) ? e.slice(0, Ka) : [];
  const n = [r], a = r.toLowerCase();
  for (const i of Array.isArray(e) ? e : [])
    if (String(i || "").toLowerCase() !== a && (n.push(i), n.length >= Ka))
      break;
  return n;
}
async function Iu(e) {
  var t, r;
  if (!((r = (t = e == null ? void 0 : e.storage) == null ? void 0 : t.local) != null && r.get)) return {};
  try {
    const n = await e.storage.local.get(Mn), a = n == null ? void 0 : n[Mn];
    return a && typeof a == "object" ? a : {};
  } catch {
    return {};
  }
}
async function Nu(e, t) {
  var r, n;
  if ((n = (r = t == null ? void 0 : t.storage) == null ? void 0 : r.local) != null && n.set)
    try {
      const a = Object.entries(e || {}).sort((i, l) => {
        var f, s;
        return Number(((f = l[1]) == null ? void 0 : f.updatedAtMs) || 0) - Number(((s = i[1]) == null ? void 0 : s.updatedAtMs) || 0);
      }).slice(0, Su);
      await t.storage.local.set({ [Mn]: Object.fromEntries(a) });
    } catch {
    }
}
async function qa({
  url: e = "",
  adapterName: t = "",
  ctaLabel: r = "",
  nextLabel: n = "",
  submitLabel: a = "",
  confirmationPhrase: i = "",
  failedStrategy: l = "",
  fieldsFilledCount: f = 0,
  success: s = !1
} = {}, { chromeApi: p = Tu(), nowMs: o = Date.now() } = {}) {
  const c = Eu(e, t);
  if (!c) return null;
  const u = await Iu(p), d = u[c] || {
    adapterName: String(t || "").slice(0, 40),
    successfulCtaLabels: [],
    successfulNextLabels: [],
    successfulSubmitLabels: [],
    confirmationPhrases: [],
    failedStrategies: {},
    successCount: 0,
    failCount: 0,
    avgFieldsFilled: 0
  }, y = d.successCount + (s ? 1 : 0), m = d.failCount + (s ? 0 : 1), _ = Math.max(0, Number(f) || 0), T = s && _ > 0 ? Math.round((d.avgFieldsFilled * d.successCount + _) / Math.max(1, y)) : d.avgFieldsFilled, C = { ...d.failedStrategies || {} };
  if (l) {
    const h = String(l).replace(/[^a-z0-9_]+/gi, "").slice(0, 40);
    h && (C[h] = (Number(C[h]) || 0) + 1);
  }
  const N = {
    host: c,
    adapterName: String(t || d.adapterName || "").slice(0, 40),
    successfulCtaLabels: s ? Rr(d.successfulCtaLabels, r) : d.successfulCtaLabels,
    successfulNextLabels: Rr(d.successfulNextLabels, n),
    successfulSubmitLabels: s ? Rr(d.successfulSubmitLabels, a) : d.successfulSubmitLabels,
    confirmationPhrases: s ? Rr(d.confirmationPhrases, i) : d.confirmationPhrases,
    failedStrategies: C,
    successCount: y,
    failCount: m,
    avgFieldsFilled: T,
    updatedAtMs: o
  };
  return u[c] = N, await Nu(u, p), N;
}
const Ou = /tabs\s+cannot\s+be\s+edited\s+right\s+now|user\s+may\s+be\s+dragging\s+a\s+tab|no\s+current\s+window|tab\s+strip\s+is\s+locked/i, Cu = /\/(?:help|support|faq|faqs|career-?guide|career-?guidance|career-?advice|salary-?guide|salaries|blog|blogs|articles?|news|events?|about(?:-us)?|contact(?:-us)?|privacy(?:-policy)?|terms(?:-of-use|-and-conditions)?|cookies?|login|signin|sign-in|signup|sign-up|register|auth|account|settings|preferences|pricing|plans|for-employers|employers|recruiters|company-reviews|reviews)\b/i, ku = /^(?:career\s+guid(?:e|ance)|career\s+advice|salary\s+guide|indeed\s+help|help\s+cent(?:er|re)|support|how\s+to\s+(?:write|build|prepare|apply)|resume\s+tips?|interview\s+tips?|blog|articles?|jobs?|careers?|openings?|apply|view\s+all|see\s+all|back|home|next|previous|login|sign\s*in|sign\s*up|register|forgot\s+password|privacy\s+policy|terms\s+(?:and|&)\s+conditions|contact\s+us|about\s+us|cookie\s+policy|employer\s+dashboard|post\s+a\s+job)$/i, Lu = /\/(?:jobs\/search|jobs\?|search\b|internships\/keywords-)|[?&](?:q|query|k|keywords|searchTerm)=/i, Ii = ["jk", "currentJobId", "jobId", "job_id", "gh_jid", "reqId", "id"];
function Pu(e) {
  return new Promise((t) => setTimeout(t, e));
}
function Uu(e) {
  const t = String((e == null ? void 0 : e.message) || e || "");
  return Ou.test(t);
}
async function Ni(e, { maxAttempts: t = 5, baseDelayMs: r = 250, sleepFn: n = Pu } = {}) {
  let a = null;
  for (let i = 1; i <= t; i += 1)
    try {
      return await e();
    } catch (l) {
      if (a = l, !Uu(l) || i === t)
        throw l;
      await n(r * i);
    }
  throw a;
}
async function Oi(e, t, r) {
  var n;
  if (!((n = e == null ? void 0 : e.tabs) != null && n.create))
    throw new Error("Browser tab creation is unavailable.");
  return Ni(() => e.tabs.create(t), r);
}
async function Dr(e, t, r, n) {
  var a;
  if (!((a = e == null ? void 0 : e.tabs) != null && a.update))
    throw new Error("Browser tab updates are unavailable.");
  return Ni(() => e.tabs.update(t, r), n);
}
function Hr({ url: e = "", title: t = "", allowSearchListing: r = !1 } = {}) {
  const n = String(t || "").replace(/\s+/g, " ").trim();
  if (n && ku.test(n) || /\b(?:career\s+guid(?:e|ance)|indeed\s+help|help\s+cent(?:er|re)|salary\s+guide|privacy\s+policy|terms\s+of\s+service|terms\s+and\s+conditions|resume\s+builder)\b/i.test(n))
    return !0;
  if (!e) return !1;
  let a;
  try {
    a = new URL(e);
  } catch {
    return !0;
  }
  if (a.protocol !== "http:" && a.protocol !== "https:") return !0;
  const i = a.pathname.toLowerCase(), l = Ii.some((f) => {
    const s = a.searchParams.get(f);
    return !!(s && String(s).trim().length >= 3);
  });
  return !!(Cu.test(i) && !/\/apply\b|\/viewjob\b|\/jobs\/view\//i.test(i) || (i === "/" || /^\/[a-z]{2}(?:-[a-z]{2})?\/?$/i.test(i)) && !l || !r && Lu.test(a.pathname + a.search) && !l);
}
function on({ url: e = "", company: t = "", title: r = "", location: n = "" } = {}) {
  const a = String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(), i = String(r || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(), l = String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (e)
    try {
      const f = new URL(e), s = f.hostname.toLowerCase().replace(/^www\./, ""), p = f.pathname.toLowerCase().replace(/\/+$/, "") || "/", o = [];
      for (const c of Ii) {
        const u = f.searchParams.get(c);
        u && o.push(`${c}=${String(u).trim().toLowerCase()}`);
      }
      if (o.length > 0)
        return `url:${s}${p}?${o.sort().join("&")}`;
      if (p !== "/" && p.length > 2)
        return i && /\/(?:careers?|jobs|openings|apply)\/?$/i.test(p) ? `url:${s}${p}::${a}::${i}${l ? `::${l}` : ""}` : `url:${s}${p}`;
    } catch {
    }
  return a && i ? `job:${a}::${i}${l ? `::${l}` : ""}` : String(e || `${a}::${i}`).split("#")[0].split("?")[0].trim().toLowerCase();
}
const Ru = "autofy_applied_jobs_v1:", Du = 200, Gr = /* @__PURE__ */ new Map();
function Ci(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function ki(e) {
  const t = String(e || "").trim();
  return t ? `${Ru}${t}` : null;
}
function Li(e = [], t = Date.now()) {
  return Array.isArray(e) ? e.filter((r) => {
    if (!r || r.status !== "submitted_confirmed") return !1;
    const n = Number(r.expiresAtMs || Date.parse(r.expiresAt || ""));
    if (!Number.isFinite(n)) {
      const a = Date.parse(r.appliedAt || "");
      return Number.isFinite(a) ? a + So > t : !1;
    }
    return n > t;
  }).sort((r, n) => (Date.parse(n.appliedAt || "") || 0) - (Date.parse(r.appliedAt || "") || 0)).slice(0, Du) : [];
}
async function Pi(e, { chromeApi: t = Ci(), nowMs: r = Date.now() } = {}) {
  var l, f, s, p;
  const n = ki(e);
  if (!n) return [];
  let a = [];
  if ((f = (l = t == null ? void 0 : t.storage) == null ? void 0 : l.local) != null && f.get)
    try {
      const o = await t.storage.local.get(n);
      a = Array.isArray(o == null ? void 0 : o[n]) ? o[n] : [];
    } catch {
      a = Gr.get(n) || [];
    }
  else
    a = Gr.get(n) || [];
  const i = Li(a, r);
  if (i.length !== a.length && ((p = (s = t == null ? void 0 : t.storage) == null ? void 0 : s.local) != null && p.set))
    try {
      await t.storage.local.set({ [n]: i });
    } catch {
    }
  return Gr.set(n, i), i;
}
async function zr(e, { url: t = "", company: r = "", title: n = "" } = {}, a = {}) {
  const i = on({ url: t, company: r, title: n });
  return i ? (await Pi(e, a)).some((f) => f.jobKey === i) : !1;
}
async function vu(e, {
  jobTitle: t = "",
  companyName: r = "",
  portal: n = "",
  jobUrl: a = "",
  confirmationText: i = "",
  confirmed: l = !1,
  appliedAt: f = (/* @__PURE__ */ new Date()).toISOString()
} = {}, { chromeApi: s = Ci(), syncBackend: p = !1 } = {}) {
  var T, C;
  if (!l)
    return { ok: !1, error: "Only confirmed submissions can be added to Applied Jobs." };
  const o = ki(e);
  if (!o)
    return { ok: !1, error: "Missing user identifier." };
  const c = on({ url: a, company: r, title: t });
  if (!c)
    return { ok: !1, error: "Missing canonical job identifier." };
  const u = Date.parse(f) || Date.now(), d = u + So, y = {
    id: `applied_${u}_${Math.random().toString(36).slice(2, 7)}`,
    jobKey: c,
    jobTitle: String(t || "").trim().slice(0, 220),
    companyName: String(r || "").trim().slice(0, 180),
    portal: String(n || "").trim().slice(0, 120),
    jobUrl: String(a || "").trim().slice(0, 900),
    status: "submitted_confirmed",
    confirmationText: String(i || "").trim().slice(0, 300),
    appliedAt: new Date(u).toISOString(),
    expiresAt: new Date(d).toISOString(),
    expiresAtMs: d
  }, m = await Pi(e, { chromeApi: s, nowMs: Date.now() }), _ = Li([
    y,
    ...m.filter((N) => N.jobKey !== c)
  ]);
  if (Gr.set(o, _), (C = (T = s == null ? void 0 : s.storage) == null ? void 0 : T.local) != null && C.set)
    try {
      await s.storage.local.set({ [o]: _ });
    } catch {
    }
  return p && Promise.resolve().then(
    () => hs({
      jobKey: c,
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
const Mu = 8, Fu = 3, xu = 18e3;
function Jr(e) {
  return new Promise((t) => setTimeout(t, e));
}
function Ui(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Gu(e) {
  switch (e) {
    case S.SUBMITTED:
      return M.SUBMITTED;
    case S.PAUSED:
      return M.PAUSED;
    case S.STOPPED:
      return M.STOPPED;
    case S.ERROR:
    case S.UNSUPPORTED:
    case S.JOB_UNAVAILABLE:
    case S.APPLICATION_BLOCKED:
      return M.FAILED;
    case S.WAITING_FOR_LOGIN:
    case S.WAITING_FOR_OTP:
    case S.WAITING_FOR_CAPTCHA:
    case S.WAITING_FOR_USER_INFO:
    case S.READY_FOR_REVIEW:
    case S.AWAITING_USER_SUBMISSION:
    case S.SUBMISSION_UNCONFIRMED:
      return M.WAITING;
    case S.SUBMITTING:
    case S.SEARCHING_CTA:
    case S.MONITORING_PAGE:
    case S.WAITING_FOR_PAGE_LOAD:
    case S.LISTING_DETECTED:
    case S.SELECTING_JOB:
    case S.OPENING_JOB_DETAILS:
    case S.INSPECTING_REQUIREMENTS:
    case S.OPENING_PORTAL:
    case S.FORM_DETECTED:
    default:
      return M.RUNNING;
  }
}
async function Wa(e) {
  var t;
  if (!((t = e == null ? void 0 : e.tabs) != null && t.query)) return /* @__PURE__ */ new Set();
  try {
    const r = await e.tabs.query({});
    return new Set(r.map((n) => n == null ? void 0 : n.id).filter((n) => Number.isInteger(n) && n > 0));
  } catch {
    return /* @__PURE__ */ new Set();
  }
}
async function Ha(e, t, r, { timeoutMs: n = 2500, sleepFn: a = Jr } = {}) {
  var l;
  if (!((l = r == null ? void 0 : r.tabs) != null && l.query) || e.size === 0) return null;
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
async function ju(e, { chromeApi: t, timeoutMs: r = xu } = {}) {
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
    await Jr(350);
  }
  return null;
}
async function Ri(e, t, { chromeApi: r }) {
  const n = await tt(e, { chromeApi: r });
  if (!n.ok)
    return { ok: !1, error: n.error || "Could not inspect this page." };
  try {
    return await r.tabs.sendMessage(e, t) || { ok: !1, error: "No response from page." };
  } catch {
    return { ok: !1, error: "Lost connection to the page. Click Resume to continue." };
  }
}
async function Di({ taskId: e, tabId: t, userId: r = "" }, n = {}) {
  var u, d, y, m, _, T, C;
  const a = Ui(n.chromeApi), i = n.sendTabMessage || ((N, h) => Ri(N, h, { chromeApi: a })), l = n.upsertTask || ((N) => Nt(N, { chromeApi: a, syncBackend: !!n.syncBackend })), f = n.getTask || ((N) => ze(N, { chromeApi: a }));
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
  const o = (/* @__PURE__ */ new Date()).toISOString(), c = await l({
    taskId: e,
    userId: r || s.userId || "",
    tabId: t,
    workflow: s.workflow || he.AUTO_APPLY,
    status: M.SUBMITTED,
    stage: S.SUBMITTED,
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
  return (s.userId || r) && await di(
    s.userId || r,
    xt({
      userId: s.userId || r,
      workflow: me.AUTO_APPLY,
      url: p.url || ((m = s.jobContext) == null ? void 0 : m.url) || "",
      companyName: ((_ = s.jobContext) == null ? void 0 : _.company) || "",
      jobTitle: ((T = s.jobContext) == null ? void 0 : T.title) || "",
      location: ((C = s.jobContext) == null ? void 0 : C.location) || "",
      status: ve.SUBMITTED_BY_USER,
      plan: [],
      fillResults: []
    }),
    { workflow: me.AUTO_APPLY, chromeApi: a }
  ).catch(() => {
  }), { ok: !0, confirmed: !0, task: c };
}
async function Bt({
  userId: e,
  job: t = {},
  existingSession: r = null,
  existingTabId: n = null,
  originListingTabId: a = null,
  taskId: i = null,
  parentTaskId: l = null,
  mode: f = ue.AUTONOMOUS,
  portalId: s = "",
  portalName: p = "",
  profile: o = null,
  resume: c = null,
  allowAiAnswers: u = !1,
  syncBackend: d = !1,
  removeCompletedOnSubmit: y = !1,
  onProgress: m = () => {
  },
  shouldStop: _ = () => !1,
  getStopReason: T = () => S.STOPPED,
  startFromMonitor: C = !1
}, N = {}) {
  var Ie, X, Ne, te, de, De, q, Ke, fe, Oe, Ct, kt, at, Kt, Sr, qt, pt, Xe, Wt, Ar, Me, Lt, Se, Pt, Ht, Ut, zt, Jt, Tr, Er, Xt, ot, it, H, pe, ln, Qt, sa, ca, la, ua, da, fa, pa, ba, ya, ma, ga, _a;
  const h = Ui(N.chromeApi), A = N.sendTabMessage || ((E, ne) => Ri(E, ne, { chromeApi: h })), k = N.executeAutofill || bi, D = N.waitForStepTransition || au, G = N.fetchMemories || (async () => {
    var be;
    const [E, ne] = await Promise.all([
      Yo(e),
      Co(100)
    ]), ae = ne != null && ne.ok && Array.isArray((be = ne.data) == null ? void 0 : be.items) ? ne.data.items : [];
    return [...E, ...ae];
  }), R = N.generateAiAnswers || Oo, g = N.loadPersonalLibrary || pi, w = N.requestDecision || ys, F = N.saveHistory || ((E) => di(e, E, {
    workflow: me.AUTO_APPLY
  })), v = N.waitForTabReady || ((E) => ju(E, { chromeApi: h })), L = N.sleepFn || (async (E) => {
    const ne = Math.max(0, Number(E) || 0);
    if (ne <= 200) {
      await Jr(ne);
      return;
    }
    let ae = 0;
    for (; ae < ne; ) {
      if (ft(P) || _()) return;
      const be = Math.min(100, ne - ae);
      await Jr(be), ae += be;
    }
  }), B = N.saveSession || ((E) => Rl(E, { chromeApi: h })), I = N.uploadResume === !1 ? null : N.uploadResume || (N.downloadOriginal || typeof ((Ie = h == null ? void 0 : h.runtime) == null ? void 0 : Ie.id) == "string" ? ti : null), j = N.upsertTask || ((E) => Nt(E, { chromeApi: h, syncBackend: d })), P = i || (r == null ? void 0 : r.taskId) || (r == null ? void 0 : r.id) || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, x = f === ue.ASSISTED || (r == null ? void 0 : r.mode) === ue.ASSISTED ? ue.ASSISTED : ue.AUTONOMOUS;
  let b = r ? {
    ...r,
    taskId: P,
    id: P,
    mode: x,
    portalId: s || r.portalId || "",
    portalName: p || r.portalName || "",
    workflow: me.AUTO_APPLY,
    aiDecisions: Array.isArray(r.aiDecisions) ? r.aiDecisions : [],
    filledValues: Array.isArray(r.filledValues) ? r.filledValues : [],
    actionSignatures: Array.isArray(r.actionSignatures) ? r.actionSignatures : []
  } : Ul({
    userId: e,
    job: t,
    tabId: Number.isInteger(n) ? n : null,
    taskId: P,
    mode: x,
    portalId: s
  });
  p && (b.portalName = p), Qn(P);
  const O = async (E = {}) => {
    var Y, Ae, bt, yt, _e, qe, Pe, Qe, Zt, mt, wr;
    const ne = ft(P);
    if (ne === "stopped" && E.stage !== S.STOPPED || ne === "paused" && E.stage !== S.PAUSED)
      return b;
    b = { ...b, ...E, taskId: P, mode: x }, await B(b);
    const ae = Gu(b.stage);
    await j({
      taskId: P,
      parentTaskId: l || null,
      userId: String(e || b.userId || ""),
      tabId: Number.isInteger(b.tabId) ? b.tabId : null,
      workflow: he.AUTO_APPLY,
      mode: x,
      portalId: b.portalId || "",
      portalName: b.portalName || p || b.adapterName || "",
      status: ae,
      stage: b.stage,
      message: b.message || "",
      jobContext: {
        jobId: ((Y = b.job) == null ? void 0 : Y.id) || "",
        title: ((Ae = b.job) == null ? void 0 : Ae.title) || "",
        company: ((bt = b.job) == null ? void 0 : bt.company) || "",
        location: ((yt = b.job) == null ? void 0 : yt.location) || "",
        url: b.currentUrl || ((_e = b.job) == null ? void 0 : _e.url) || "",
        jobDescription: ((qe = b.job) == null ? void 0 : qe.jobDescription) || ""
      },
      progress: {
        current: b.stepCount || 0,
        total: Math.max(b.stepCount || 0, 1),
        filledCount: b.filledTotal || 0,
        stepsCompleted: ((Pe = b.completedSteps) == null ? void 0 : Pe.length) || 0,
        submittedCount: (Qe = b.submissionEvidence) != null && Qe.confirmed ? 1 : 0
      },
      pauseReason: b.pauseReason || "",
      error: b.stage === S.ERROR && b.message || "",
      allowAiAnswers: !!u,
      aiDecisions: (b.aiDecisions || []).slice(-10),
      manualItems: (b.manualItems || []).slice(-8),
      recovery: {
        stepFingerprint: ((Zt = b.clickedNextFingerprints) == null ? void 0 : Zt[b.clickedNextFingerprints.length - 1]) || "",
        entryHops: b.entryHops || 0,
        lastUrl: b.currentUrl || ((mt = b.job) == null ? void 0 : mt.url) || "",
        actionSignatures: (b.actionSignatures || []).slice(-40),
        clickedNextFingerprints: (b.clickedNextFingerprints || []).slice(-40),
        ...Array.isArray(b.childTabIds) ? { childTabIds: b.childTabIds.slice(-10) } : {},
        ctaRetry: b.ctaRetry || null
      },
      submissionEvidence: b.submissionEvidence
    });
    const be = Number.isInteger(b.tabId) && b.tabId > 0 ? b.tabId : null;
    return be && be !== a && ((wr = h == null ? void 0 : h.tabs) != null && wr.sendMessage) && Promise.resolve().then(
      () => {
        var er, je, gt;
        return h.tabs.sendMessage(be, {
          type: U.AGENT_TAB_PROGRESS_UPDATE,
          payload: {
            taskId: P,
            stage: b.stage,
            message: b.message || "",
            jobTitle: ((er = b.job) == null ? void 0 : er.title) || "",
            company: ((je = b.job) == null ? void 0 : je.company) || "",
            jobUrl: b.currentUrl || ((gt = b.job) == null ? void 0 : gt.url) || "",
            filledCount: b.filledTotal || 0,
            completedSteps: b.completedSteps || [],
            submissionEvidence: b.submissionEvidence || null
          }
        });
      }
    ).catch(() => {
    }), m(b), b;
  }, ee = async (E) => {
    await A(E, {
      type: U.AGENT_START_CTA_WATCH,
      taskId: P
    }).catch(() => null);
  }, z = async (E) => {
    await A(E, {
      type: U.AGENT_STOP_CTA_WATCH
    }).catch(() => null);
  }, Re = async (E) => {
    var ae;
    !Number.isInteger(E) || E <= 0 || E === a || !(E === b.tabId || Array.isArray(b.childTabIds) && b.childTabIds.includes(E)) || !((ae = h == null ? void 0 : h.tabs) != null && ae.update) || await Dr(h, E, { active: !0 }).catch(() => null);
  }, xe = async (E, ne = "") => {
    var Y, Ae, bt, yt, _e, qe, Pe, Qe;
    if (!Number.isInteger(E) || E <= 0) return;
    const ae = Array.isArray(b.childTabIds) ? b.childTabIds : [], be = Array.from(/* @__PURE__ */ new Set([...ae, E])).slice(-10);
    await Ti(P, E, { chromeApi: h }).catch(() => null), await dc(
      E,
      {
        title: ((Y = b.job) == null ? void 0 : Y.title) || "",
        jobTitle: ((Ae = b.job) == null ? void 0 : Ae.title) || "",
        company: ((bt = b.job) == null ? void 0 : bt.company) || "",
        companyName: ((yt = b.job) == null ? void 0 : yt.company) || "",
        location: ((_e = b.job) == null ? void 0 : _e.location) || "",
        jobDescription: ((qe = b.job) == null ? void 0 : qe.jobDescription) || "",
        url: ne || ((Pe = b.job) == null ? void 0 : Pe.url) || "",
        sourceUrl: ne || ((Qe = b.job) == null ? void 0 : Qe.url) || "",
        pageKind: "job_detail"
      },
      { chromeApi: h }
    ).catch(() => null), await O({ tabId: E, childTabIds: be, ...ne ? { currentUrl: ne } : {} });
  }, nt = async (E, ne = "") => {
    const ae = {
      step: b.stepCount + 1,
      pagePurpose: (E == null ? void 0 : E.pagePurpose) || "other",
      nextAction: (E == null ? void 0 : E.nextAction) || "",
      targetLabel: (E == null ? void 0 : E.targetLabel) || "",
      reason: String((E == null ? void 0 : E.reason) || "").slice(0, 240),
      stepFingerprint: ne,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }, be = [...b.aiDecisions || [], ae].slice(-20);
    return await O({ aiDecisions: be }), ae;
  }, J = async () => {
    var be;
    const E = ft(P);
    if (!_() && !E) return !1;
    const ne = E === "paused" || T() === S.PAUSED ? S.PAUSED : S.STOPPED;
    await we(P, { chromeApi: h }).catch(() => {
    }), Number.isInteger(b.tabId) && b.tabId > 0 && await z(b.tabId);
    const ae = b.ctaRetry ? {
      ...b.ctaRetry,
      phase: ne === S.PAUSED ? "paused" : "stopped",
      nextCheckAtMs: null
    } : null;
    if (ne === S.STOPPED) {
      const Y = await ze(P, { chromeApi: h }).catch(() => null);
      return b = {
        ...b,
        stage: S.STOPPED,
        message: "Automation stopped.",
        ...ae ? { ctaRetry: ae } : {}
      }, Y ? await O({
        stage: S.STOPPED,
        pauseReason: "",
        message: "Automation stopped.",
        ...ae ? { ctaRetry: ae } : {}
      }) : Number.isInteger(b.tabId) && b.tabId > 0 && ((be = h == null ? void 0 : h.tabs) != null && be.sendMessage) && Promise.resolve().then(
        () => h.tabs.sendMessage(b.tabId, {
          type: U.AGENT_TAB_PROGRESS_UPDATE,
          hide: !0,
          payload: { taskId: P, stage: S.STOPPED }
        })
      ).catch(() => {
      }), m(b), !0;
    }
    return await O({
      stage: S.PAUSED,
      message: "Automation paused. Click Resume anytime to continue.",
      ...ae ? { ctaRetry: ae } : {}
    }), !0;
  };
  try {
    let E = b.tabId;
    if (!E) {
      if (!b.job.url || !/^https?:\/\//i.test(b.job.url))
        return O({
          stage: S.ERROR,
          message: "Job listing does not have a valid official application URL."
        });
      if (Hr({
        url: b.job.url,
        title: b.job.title,
        allowSearchListing: !0
      }))
        return O({
          stage: S.JOB_UNAVAILABLE,
          message: "Skipped non-job page (help, career guidance, article, or bare search URL)."
        });
      if (x === ue.AUTONOMOUS && await zr(
        e,
        { url: b.job.url, company: b.job.company, title: b.job.title },
        { chromeApi: h }
      ))
        return O({
          stage: S.SUBMITTED,
          message: "Already submitted previously (skipped duplicate application)."
        });
      if (await O({
        stage: S.OPENING_JOB,
        message: "Opening job page..."
      }), !((X = h == null ? void 0 : h.tabs) != null && X.create))
        return O({
          stage: S.UNSUPPORTED,
          message: "Autonomous browser control requires running Autofy as a Chrome extension."
        });
      const Y = await Oi(h, {
        url: b.job.url,
        active: x === ue.ASSISTED
      });
      if (E = (Y == null ? void 0 : Y.id) || null, !E)
        return O({
          stage: S.ERROR,
          message: "Could not open job tab in Chrome."
        });
      await O({ tabId: E }), await v(E);
    }
    if (await J()) return b;
    const ne = await G();
    let ae = !!((Ne = b.job) != null && Ne.jobDescription && b.job.jobDescription.length >= 100);
    const be = [];
    for (; b.stepCount < Mu; ) {
      if (await J()) return b;
      if (!ae) {
        await O({
          stage: S.ANALYSING_JOB,
          message: "Analysing job description..."
        });
        const W = await A(E, {
          type: U.JOB_EXTRACT_DETAILS
        });
        W != null && W.ok && (ae = !0, await O({
          job: {
            ...b.job,
            title: W.jobTitle || b.job.title,
            company: W.companyName || b.job.company,
            location: W.location || b.job.location,
            jobDescription: W.jobDescription || b.job.jobDescription
          }
        }));
      }
      if (await J()) return b;
      await O({
        stage: S.CHECKING_LOGIN,
        message: "Checking login status & page structure..."
      });
      const Y = await A(E, {
        type: U.AGENT_INSPECT_PAGE,
        targetJob: b.job
      });
      if (!(Y != null && Y.ok))
        return O({
          stage: S.WAITING_FOR_PAGE_LOAD,
          pauseReason: "access_required",
          message: (Y == null ? void 0 : Y.error) || "Could not inspect this tab yet. Waiting for page access or load..."
        });
      const Ae = Y.url || b.currentUrl;
      if (await O({
        currentUrl: Ae,
        adapterName: Y.adapterName || "",
        supportTier: Y.supportTier || "generic"
      }), Y.isUnsupported)
        return await we(P, { chromeApi: h }), await z(E), O({
          stage: S.UNSUPPORTED,
          message: Y.unsupportedNote || "This platform does not support automated applications. Complete it manually."
        });
      if (Y.jobUnavailable)
        return await we(P, { chromeApi: h }), await z(E), O({
          stage: S.JOB_UNAVAILABLE,
          pauseReason: "job_unavailable",
          ctaRetry: {
            ...b.ctaRetry || Rn(),
            phase: "exhausted_unavailable",
            nextCheckAtMs: null
          },
          message: Y.jobUnavailableReason ? `Job unavailable: ${Y.jobUnavailableReason}` : "This job posting appears expired or no longer accepting applications."
        });
      if (Y.captchaDetected)
        return await J() ? b : (await ee(E), await Re(E), await $e(P, 3e4, { chromeApi: h, kind: "blocker_watch" }), O({
          stage: S.WAITING_FOR_CAPTCHA,
          pauseReason: "captcha",
          message: "Waiting for CAPTCHA — complete verification on the page. Autofy will resume automatically."
        }));
      if (Y.otpRequired)
        return await J() ? b : (await ee(E), await Re(E), await $e(P, 3e4, { chromeApi: h, kind: "blocker_watch" }), O({
          stage: S.WAITING_FOR_OTP,
          pauseReason: "otp_required",
          message: Y.otpReason || "Waiting for OTP — enter the code on the page. Autofy will resume automatically."
        }));
      if (Y.loginRequired)
        return await J() ? b : (await ee(E), await Re(E), await $e(P, 3e4, { chromeApi: h, kind: "blocker_watch" }), O({
          stage: S.WAITING_FOR_LOGIN,
          pauseReason: Y.loginReason || "login_required",
          message: Y.loginReason || "Waiting for login — sign in on the page. Autofy will resume automatically."
        }));
      Y.loading && !Y.hasApplicationForm && !Y.applyEntryLabel && (await O({
        stage: S.WAITING_FOR_PAGE_LOAD,
        message: Y.loadingReason || "Waiting for page loading..."
      }), await L(1e3), await v(E));
      const bt = ((de = (te = Y.scan) == null ? void 0 : te.stepInfo) == null ? void 0 : de.stepFingerprint) || `step_${b.stepCount + 1}`, yt = !!(Y.observation && w && !C);
      let _e = null;
      if (yt) {
        await O({
          stage: S.REASONING,
          message: "Understanding page structure and next step..."
        });
        try {
          const W = await w({
            observation: Y.observation,
            jobContext: {
              jobTitle: b.job.title,
              companyName: b.job.company,
              location: b.job.location,
              jobDescription: String(b.job.jobDescription || "").slice(0, 3500)
            },
            history: (b.aiDecisions || []).slice(-8).map((ce) => ({
              step: ce.step,
              pagePurpose: ce.pagePurpose,
              nextAction: ce.nextAction,
              targetLabel: ce.targetLabel,
              stepFingerprint: ce.stepFingerprint || ""
            }))
          });
          W != null && W.ok && ((De = W.data) != null && De.decision) && (_e = W.data.decision, await nt(_e, bt));
        } catch {
        }
      }
      if ((_e == null ? void 0 : _e.nextAction) === "stop_unsupported")
        return await we(P, { chromeApi: h }), await z(E), O({
          stage: S.UNSUPPORTED,
          pauseReason: "unsupported",
          message: _e.reason || "This application requires manual completion."
        });
      if ((_e == null ? void 0 : _e.nextAction) === "pause_captcha")
        return await J() ? b : (await ee(E), await $e(P, 3e4, { chromeApi: h, kind: "blocker_watch" }), O({
          stage: S.WAITING_FOR_CAPTCHA,
          pauseReason: "captcha",
          message: _e.reason || "Complete verification on the page — Autofy will resume automatically."
        }));
      if ((_e == null ? void 0 : _e.nextAction) === "pause_login")
        return await J() ? b : (await ee(E), await $e(P, 3e4, { chromeApi: h, kind: "blocker_watch" }), O({
          stage: S.WAITING_FOR_LOGIN,
          pauseReason: "login_required",
          message: _e.reason || "Sign in on the page — Autofy will resume automatically."
        }));
      if (!Y.hasApplicationForm) {
        if (b.entryHops >= Fu)
          return await we(P, { chromeApi: h }), await z(E), O({
            stage: S.WAITING_FOR_USER_INFO,
            pauseReason: "form_not_found",
            message: "Could not open the application form after multiple navigation steps. Open the form manually on the page, then continue."
          });
        if (await O({
          stage: S.FINDING_FORM,
          message: "Finding application form..."
        }), Y.isListingPage && !Y.applyEntryLabel) {
          await O({
            stage: S.LISTING_DETECTED,
            message: "Finding job listings..."
          }), await O({
            stage: S.SELECTING_JOB,
            message: (q = b.job) != null && q.title ? `Selecting relevant job: ${b.job.title}` : "Selecting relevant job..."
          });
          const Ce = await Wa(h);
          let $ = await A(E, {
            type: U.AGENT_OPEN_JOB_CARD,
            targetJob: b.job
          });
          if (!($ != null && $.ok) && ($ != null && $.ambiguous) && Array.isArray($.candidates) && w)
            try {
              const Te = await w({
                observation: {
                  ...Y.observation,
                  visibleButtons: $.candidates.map((oe) => `${oe.title} — ${oe.company}`).slice(0, 6)
                },
                jobContext: {
                  jobTitle: b.job.title,
                  companyName: b.job.company,
                  location: b.job.location
                },
                history: []
              }), _t = String(((fe = (Ke = Te == null ? void 0 : Te.data) == null ? void 0 : Ke.decision) == null ? void 0 : fe.targetLabel) || "").toLowerCase(), re = _t ? $.candidates.find((oe) => _t.includes(String(oe.title || "").toLowerCase())) : null;
              re && ($ = await A(E, {
                type: U.AGENT_OPEN_JOB_CARD,
                targetJob: b.job,
                preferredTitle: re.title,
                preferredListingId: re.listingId || ""
              }));
            } catch {
            }
          if ($ != null && $.ok) {
            if (await O({
              stage: S.OPENING_JOB_DETAILS,
              message: `Opening job details: ${$.label || ((Oe = b.job) == null ? void 0 : Oe.title) || "listing"}`,
              entryHops: b.entryHops + 1,
              job: {
                ...b.job,
                ...(Ct = $.job) != null && Ct.title ? { title: $.job.title } : {},
                ...(kt = $.job) != null && kt.company ? { company: $.job.company } : {},
                ...(at = $.job) != null && at.location ? { location: $.job.location } : {},
                ...(Kt = $.job) != null && Kt.url ? { url: $.job.url } : {}
              }
            }), ae = !1, $.action === "navigate_url" && $.targetUrl && ((Sr = h == null ? void 0 : h.tabs) != null && Sr.update))
              await Dr(h, E, {
                url: $.targetUrl,
                active: x === ue.ASSISTED
              }), await v(E);
            else {
              const Te = await Ha(Ce, E, h, { sleepFn: L });
              Te != null && Te.id ? (E = Te.id, await xe(Te.id, Te.url || $.targetUrl || ""), await v(E)) : (await L(900), await v(E));
            }
            await O({
              stage: S.INSPECTING_REQUIREMENTS,
              message: "Inspecting job requirements..."
            });
            continue;
          }
          if (($ == null ? void 0 : $.reason) === "job_unavailable")
            return O({
              stage: S.JOB_UNAVAILABLE,
              pauseReason: "job_unavailable",
              message: $.message || "Job listing is unavailable."
            });
          if (($ == null ? void 0 : $.reason) === "no_reliable_match" || ($ == null ? void 0 : $.reason) === "missing_target_identity" || ($ == null ? void 0 : $.reason) === "ambiguous_cards")
            return await we(P, { chromeApi: h }), O({
              stage: S.APPLICATION_BLOCKED,
              pauseReason: $.reason,
              message: $.message || "Could not reliably identify the intended job listing."
            });
        }
        const W = Array.isArray(b.actionSignatures) ? b.actionSignatures : [];
        let ce = C && b.ctaRetry ? { ...b.ctaRetry } : Rn({ jobKey: ((qt = b.job) == null ? void 0 : qt.url) || "" }), V = null, He = null;
        const Be = C ? 1 : ut;
        for (let Ce = 0; Ce < Be; Ce += 1) {
          if (await J()) return b;
          const $ = C ? Math.min(8, (ce.monitorChecks || 0) % 9) : Ce, Te = su(ce, {
            strategy: `strategy_${$ + 1}`
          });
          ce = Te;
          const _t = Te.phase === "monitoring";
          await O({
            stage: _t ? S.MONITORING_PAGE : S.SEARCHING_CTA,
            ctaRetry: ce,
            message: _t ? "Monitoring page changes for application CTA..." : `Searching for application CTA — Attempt ${Te.attempt} of ${ut}...`
          }), ($ === 2 || $ === 5) && await A(E, {
            type: U.AGENT_SCROLL_DISCOVER,
            maxSteps: 3
          }).catch(() => null);
          const re = await A(E, {
            type: U.AGENT_DISCOVER_CTA,
            strategyIndex: $,
            targetJob: b.job,
            inActiveWorkflow: b.stepCount > 0,
            visitedSignatures: W
          });
          if (!re || !re.ok && !re.reason) {
            const oe = await A(E, {
              type: U.AGENT_CLICK_APPLY
            });
            if (oe != null && oe.ok) {
              He = oe;
              break;
            }
            if ((oe == null ? void 0 : oe.reason) === "not_found" && Ce === Be - 1)
              break;
            if (!(oe != null && oe.ok) && (oe != null && oe.reason) && oe.reason !== "not_found")
              return O({
                stage: S.PAUSED,
                pauseReason: oe.reason,
                message: oe.message || "Open the application form manually on the page, then click Resume."
              });
          } else if (re.ok) {
            if (re.formAlreadyVisible) {
              V = { formAlreadyVisible: !0 };
              break;
            } else if (re.found && re.best) {
              V = re;
              break;
            }
          } else {
            if (re.reason === "job_unavailable")
              return await we(P, { chromeApi: h }), await z(E), O({
                stage: S.JOB_UNAVAILABLE,
                pauseReason: "job_unavailable",
                ctaRetry: { ...ce, phase: "exhausted_unavailable", nextCheckAtMs: null },
                message: re.message || "This job is expired or no longer accepting applications."
              });
            if (re.reason === "captcha")
              return await J() ? b : (await ee(E), await $e(P, 3e4, { chromeApi: h, kind: "blocker_watch" }), O({
                stage: S.WAITING_FOR_CAPTCHA,
                pauseReason: "captcha",
                message: re.message || "Complete CAPTCHA verification — Autofy will resume automatically."
              }));
            if (re.reason === "otp")
              return await J() ? b : (await ee(E), await $e(P, 3e4, { chromeApi: h, kind: "blocker_watch" }), O({
                stage: S.WAITING_FOR_OTP,
                pauseReason: "otp_required",
                message: re.message || "Enter OTP verification code — Autofy will resume automatically."
              }));
            if (re.reason === "login")
              return await J() ? b : (await ee(E), await $e(P, 3e4, { chromeApi: h, kind: "blocker_watch" }), O({
                stage: S.WAITING_FOR_LOGIN,
                pauseReason: "login_required",
                message: re.message || "Sign in on the page — Autofy will resume automatically."
              }));
          }
          if (Ce < Be - 1) {
            const oe = rn[Ce] || 9;
            await L(oe * 1e3);
          }
        }
        if (V != null && V.formAlreadyVisible) {
          await we(P, { chromeApi: h }), await z(E), await O({
            stage: S.FORM_DETECTED,
            ctaRetry: { ...ce, phase: "found", nextCheckAtMs: null },
            message: "Application form detected."
          });
          continue;
        }
        if (!V && !He) {
          if (await J()) return b;
          await ee(E);
          const Ce = (ce.monitorChecks || 0) + 1, $ = Math.min(45e3, 15e3 + Math.min(Ce, 6) * 5e3);
          return await $e(P, $, { chromeApi: h, kind: "cta_retry" }), O({
            stage: S.MONITORING_PAGE,
            ctaRetry: {
              ...ce,
              phase: "monitoring",
              attempt: ce.attempt || ut,
              monitorChecks: Ce,
              nextCheckAtMs: Date.now() + $
            },
            message: "Looking for application form"
          });
        }
        await we(P, { chromeApi: h });
        let Q = He;
        if (V != null && V.best) {
          let Ce = V.best.label, $ = V.best.signature;
          if (V.ambiguous && w && Array.isArray(V.candidates))
            try {
              const re = await w({
                observation: {
                  ...Y.observation,
                  visibleButtons: V.candidates.map((bn) => bn.label).slice(0, 8)
                },
                jobContext: {
                  jobTitle: b.job.title,
                  companyName: b.job.company,
                  location: b.job.location
                },
                history: []
              }), oe = String(((Xe = (pt = re == null ? void 0 : re.data) == null ? void 0 : pt.decision) == null ? void 0 : Xe.targetLabel) || "").trim().toLowerCase(), pn = oe ? V.candidates.find((bn) => bn.label.toLowerCase() === oe) : null;
              pn && (Ce = pn.label, $ = pn.signature);
            } catch {
            }
          const Te = await Wa(h);
          if (Q = await A(E, {
            type: U.AGENT_CLICK_CTA,
            strategyIndex: V.strategyIndex ?? 8,
            preferredLabel: Ce,
            preferredSignature: $,
            targetJob: b.job,
            inActiveWorkflow: b.stepCount > 0,
            visitedSignatures: W
          }), !(Q != null && Q.ok))
            return await J() ? b : O({
              stage: S.MONITORING_PAGE,
              ctaRetry: { ...ce, phase: "monitoring" },
              message: (Q == null ? void 0 : Q.message) || "Monitoring page changes for application CTA..."
            });
          const _t = Q.signature ? Array.from(/* @__PURE__ */ new Set([...W, Q.signature])).slice(-40) : W;
          if (await qa(
            {
              url: Ae,
              adapterName: b.adapterName || "",
              ctaLabel: Q.label || Ce || "",
              success: !0
            },
            { chromeApi: h }
          ).catch(() => null), await O({
            entryHops: b.entryHops + 1,
            actionSignatures: _t,
            ctaRetry: { ...ce, phase: "found", nextCheckAtMs: null },
            stage: Q.isExternal ? S.OPENING_PORTAL : S.OPENING_JOB_DETAILS,
            message: Q.isExternal ? `Opening application portal (${Q.label || "Apply"})...` : `Clicked ${Q.label || "Apply"} — verifying application flow...`
          }), Q.action === "navigate_url" && Q.targetUrl && ((Wt = h == null ? void 0 : h.tabs) != null && Wt.update))
            await Dr(h, E, {
              url: Q.targetUrl,
              active: x === ue.ASSISTED
            }), await v(E);
          else {
            const re = await Ha(Te, E, h, { sleepFn: L });
            re != null && re.id ? (E = re.id, await xe(re.id, re.url || Q.targetUrl || ""), await v(E)) : (await L(900), await v(E));
          }
          continue;
        }
        await O({
          entryHops: b.entryHops + 1,
          ctaRetry: { ...ce, phase: "found", nextCheckAtMs: null }
        }), Q.action === "navigate_url" && Q.targetUrl && ((Ar = h == null ? void 0 : h.tabs) != null && Ar.update) ? (await Dr(h, E, { url: Q.targetUrl, active: x === ue.ASSISTED }), await v(E)) : (await L(900), await v(E));
        continue;
      }
      await we(P, { chromeApi: h }), await z(E), await O({
        stage: S.FORM_DETECTED,
        message: "Application form detected."
      });
      let qe = Y;
      const Pe = await A(E, {
        type: U.AGENT_SCROLL_DISCOVER,
        maxSteps: 3
      }).catch(() => null);
      (Pe != null && Pe.scrolledWindow || Pe != null && Pe.scrolledModal || Pe != null && Pe.discoveredMore) && (qe = await A(E, {
        type: U.AGENT_INSPECT_PAGE
      }) || Y);
      const Qe = Array.isArray((Me = qe.scan) == null ? void 0 : Me.fields) ? qe.scan.fields : Array.isArray((Lt = Y.scan) == null ? void 0 : Lt.fields) ? Y.scan.fields : [], Zt = Qe.some((W) => W.type === "file"), mt = ((Pt = (Se = qe.scan) == null ? void 0 : Se.stepInfo) == null ? void 0 : Pt.stepFingerprint) || ((Ut = (Ht = Y.scan) == null ? void 0 : Ht.stepInfo) == null ? void 0 : Ut.stepFingerprint) || `step_${b.stepCount + 1}`;
      await O({
        stage: S.FILLING_DETAILS,
        message: "Filling details from profile, Answer Memory & library...",
        requiresFileUpload: b.requiresFileUpload || Zt
      });
      const wr = await Promise.resolve().then(() => g({ userId: e || b.userId || "" })).catch(() => null), er = (((zt = o == null ? void 0 : o.education) == null ? void 0 : zt.length) || 0) > 0 || (((Jt = o == null ? void 0 : o.experience) == null ? void 0 : Jt.length) || 0) + (((Tr = o == null ? void 0 : o.internships) == null ? void 0 : Tr.length) || 0) > 0 || (((Er = o == null ? void 0 : o.projects) == null ? void 0 : Er.length) || 0) > 0 || (((Xt = o == null ? void 0 : o.certifications) == null ? void 0 : Xt.length) || 0) > 0;
      let je = Xo({
        fields: Qe,
        profile: o,
        answerMemories: ne,
        personalLibrary: wr,
        jobContext: {
          jobTitle: ((ot = b.job) == null ? void 0 : ot.title) || "",
          companyName: ((it = b.job) == null ? void 0 : it.company) || "",
          jobDescription: ((H = b.job) == null ? void 0 : H.jobDescription) || ""
        },
        hasUploadedResume: !!c,
        deferRepeatableSections: er
      });
      const gt = u ? ni(je) : [];
      if (u && gt.length > 0) {
        await O({
          stage: S.ANSWERING_QUESTIONS,
          message: `Completing ${gt.length} application question${gt.length === 1 ? "" : "s"}...`
        });
        const W = await R({
          questions: gt,
          jobContext: {
            jobTitle: b.job.title,
            companyName: b.job.company,
            location: b.job.location,
            jobDescription: b.job.jobDescription
          }
        });
        W != null && W.ok && Array.isArray((pe = W.data) == null ? void 0 : pe.answers) && (je = ai(je, W.data.answers));
      }
      if (await J()) return b;
      const ha = ii(je, { allowAiAnswers: u });
      let un = 0;
      const dn = [];
      if (ha.length > 0) {
        const W = await k(E, ha);
        if (W != null && W.ok) {
          const ce = W.results || [];
          be.push(...ce);
          for (const V of ce)
            V.verified && V.outcome === "filled" && (un += 1, dn.push({
              fieldId: V.fieldId,
              label: V.label || V.fieldId,
              verified: !0
            }));
        }
      }
      const Rt = [];
      if (Zt && c) {
        const W = ei(Qe);
        if (W.resumeUploadFields.length > 0 && I) {
          await O({
            stage: S.UPLOADING_RESUME,
            message: "Uploading resume..."
          });
          const ce = Qo({
            url: Ae,
            jobTitle: ((ln = b.job) == null ? void 0 : ln.title) || "",
            companyName: ((Qt = b.job) == null ? void 0 : Qt.company) || "",
            tabId: E
          }), V = await I({
            userId: e,
            jobContextId: ce,
            originalResume: c,
            targetTabId: E,
            resumeUploadFields: W.resumeUploadFields,
            downloadOriginal: N.downloadOriginal || Io,
            downloadJobSpecific: N.downloadJobSpecific || No,
            uploadFile: N.uploadFile || yi
          }).catch(() => null);
          V != null && V.verified ? dn.push({
            fieldId: "resume_upload",
            label: `Resume (${V.fileName})`,
            verified: !0
          }) : Rt.push(
            `Attach your saved resume (${c.originalFileName || "Resume.pdf"}) manually on the page.`
          );
        } else
          Rt.push(
            "Attach your saved resume file manually on the page (if blocked by browser security)."
          );
      }
      er && !await J() && (N.executeRepeatableSections || typeof ((sa = h == null ? void 0 : h.runtime) == null ? void 0 : sa.id) == "string") && await (N.executeRepeatableSections || mi)(E, o).catch(() => null), await O({
        stage: S.VERIFYING,
        message: "Verifying application fields..."
      });
      let Ee = await A(E, {
        type: U.AGENT_INSPECT_PAGE
      });
      const Dt = (Ee == null ? void 0 : Ee.controls) || Y.controls;
      if (!(Dt != null && Dt.hasNextControl) && !(Dt != null && Dt.hasSubmitControl)) {
        const W = await A(E, {
          type: U.AGENT_SCROLL_DISCOVER,
          maxSteps: 4
        }).catch(() => null);
        (W != null && W.scrolledWindow || W != null && W.scrolledModal || W != null && W.discoveredMore) && (Ee = await A(E, {
          type: U.AGENT_INSPECT_PAGE
        }) || Ee);
      }
      const We = ((ca = Ee == null ? void 0 : Ee.validation) == null ? void 0 : ca.invalidFields) || [], Ir = ((la = Ee == null ? void 0 : Ee.validation) == null ? void 0 : la.emptyRequired) || [];
      Ir.length > 0 && Rt.push(`Required fields still empty: ${Ir.slice(0, 4).join(", ")}`), We.length > 0 && Rt.push(`Check validation on: ${We.slice(0, 3).join(", ")}`);
      const tr = b.filledTotal + un, Xi = [
        ...b.completedSteps,
        {
          stepNumber: b.stepCount + 1,
          label: ((da = (ua = Y.scan) == null ? void 0 : ua.stepInfo) == null ? void 0 : da.stepLabel) || `Step ${b.stepCount + 1}`,
          filledCount: un
        }
      ], Qi = [...b.filledValues || [], ...dn].slice(-100);
      await O({
        stepCount: b.stepCount + 1,
        filledTotal: tr,
        filledValues: Qi,
        completedSteps: Xi,
        manualItems: Rt,
        verificationStatus: We.length > 0 ? "validation_errors" : "verified"
      });
      const Ge = (Ee == null ? void 0 : Ee.controls) || Y.controls;
      if (!!(Ee != null && Ee.isFinalReviewStep) || !!(Ge != null && Ge.hasSubmitControl) && !(Ge != null && Ge.hasNextControl) || !(Ge != null && Ge.hasNextControl)) {
        if (x === ue.AUTONOMOUS && !!(Ge != null && Ge.hasSubmitControl) && !Hr({ url: Ae, title: ((fa = b.job) == null ? void 0 : fa.title) || "" })) {
          if (We.length > 0 || Ir.length > 0)
            return O({
              stage: S.WAITING_FOR_USER_INFO,
              pauseReason: We.length > 0 ? "validation_errors" : "missing_required",
              verificationStatus: "needs_review",
              manualItems: Rt,
              message: We.length > 0 ? `Cannot submit yet — fix validation error(s): ${We.slice(0, 3).join(", ")}.` : `Cannot submit yet — complete required field(s): ${Ir.slice(0, 4).join(", ")}.`
            });
          if (await zr(
            e,
            { url: Ae, company: ((pa = b.job) == null ? void 0 : pa.company) || "", title: ((ba = b.job) == null ? void 0 : ba.title) || "" },
            { chromeApi: h }
          ))
            return O({
              stage: S.SUBMITTED,
              message: "Already submitted previously (duplicate submission prevented)."
            });
          await O({
            stage: S.SUBMITTING,
            message: "Submitting application..."
          });
          const V = await A(E, {
            type: U.AGENT_CLICK_SUBMIT,
            mode: ue.AUTONOMOUS
          });
          if (!(V != null && V.ok))
            return (V == null ? void 0 : V.reason) === "captcha" ? O({
              stage: S.WAITING_FOR_CAPTCHA,
              pauseReason: "captcha",
              message: V.message || "Complete CAPTCHA verification to finish submitting."
            }) : (V == null ? void 0 : V.reason) === "otp" ? O({
              stage: S.WAITING_FOR_OTP,
              pauseReason: "otp",
              message: V.message || "Complete OTP verification to finish submitting."
            }) : (V == null ? void 0 : V.reason) === "login" ? O({
              stage: S.WAITING_FOR_LOGIN,
              pauseReason: "login",
              message: V.message || "Sign in to finish submitting."
            }) : (await F(
              xt({
                userId: e,
                workflow: me.AUTO_APPLY,
                url: Ae,
                companyName: b.job.company,
                jobTitle: b.job.title,
                location: b.job.location,
                status: ve.READY_TO_REVIEW,
                resume: c,
                plan: je,
                fillResults: be
              })
            ), O({
              stage: S.READY_FOR_REVIEW,
              pauseReason: (V == null ? void 0 : V.reason) || "awaiting_user_submission",
              message: (V == null ? void 0 : V.message) || "Could not click final Submit automatically. Review on the page."
            }));
          let He = null;
          for (let Be = 0; Be < 8; Be += 1) {
            await L(Be === 0 ? 1200 : 1e3), Be === 2 && await v(E).catch(() => null);
            const Q = await A(E, {
              type: U.AGENT_DETECT_SUBMISSION
            });
            if (Q != null && Q.confirmed) {
              He = Q;
              break;
            }
          }
          if (He != null && He.confirmed) {
            const Be = (/* @__PURE__ */ new Date()).toISOString(), Q = {
              confirmed: !0,
              confirmationText: String(He.confirmationText || "Application submitted").slice(0, 300),
              confirmedAt: Be,
              url: String(He.url || Ae).slice(0, 900)
            };
            await qa(
              {
                url: Q.url || Ae,
                adapterName: b.adapterName || "",
                submitLabel: V.label || "",
                confirmationPhrase: Q.confirmationText,
                fieldsFilledCount: tr,
                success: !0
              },
              { chromeApi: h }
            ).catch(() => null), await (N.saveAppliedJob || ((Te) => vu(e, Te, { chromeApi: h, syncBackend: d })))({
              jobTitle: b.job.title,
              companyName: b.job.company,
              portal: b.portalName || b.portalId || "",
              jobUrl: Q.url || Ae,
              confirmationText: Q.confirmationText,
              confirmed: !0,
              appliedAt: Be
            }).catch(() => {
            }), await F(
              xt({
                userId: e,
                workflow: me.AUTO_APPLY,
                url: Q.url || Ae,
                companyName: b.job.company,
                jobTitle: b.job.title,
                location: b.job.location,
                status: ve.SUBMITTED_CONFIRMED,
                resume: c,
                plan: je,
                fillResults: be
              })
            );
            const $ = await O({
              stage: S.SUBMITTED,
              pauseReason: "",
              submissionEvidence: Q,
              verificationStatus: "verified",
              message: `Application confirmed: ${Q.confirmationText}`
            });
            return y && await Wr(P, { userId: e, chromeApi: h }).catch(() => {
            }), $;
          }
          return await F(
            xt({
              userId: e,
              workflow: me.AUTO_APPLY,
              url: Ae,
              companyName: b.job.company,
              jobTitle: b.job.title,
              location: b.job.location,
              status: ve.SUBMISSION_UNCONFIRMED,
              resume: c,
              plan: je,
              fillResults: be
            })
          ), O({
            stage: S.SUBMISSION_UNCONFIRMED,
            pauseReason: "submission_pending_confirmation",
            verificationStatus: "submission_pending_confirmation",
            message: "Awaiting submission confirmation."
          });
        }
        return await F(
          xt({
            userId: e,
            workflow: me.AUTO_APPLY,
            url: Ae,
            companyName: b.job.company,
            jobTitle: b.job.title,
            location: b.job.location,
            status: ve.READY_TO_REVIEW,
            resume: c,
            plan: je,
            fillResults: be
          })
        ), O({
          stage: S.READY_FOR_REVIEW,
          pauseReason: "awaiting_user_submission",
          verificationStatus: We.length > 0 ? "needs_review" : "verified",
          message: tr > 0 ? `Ready for final review — ${tr} field${tr === 1 ? "" : "s"} verified. Review on the page and click Submit manually.` : "Ready for final review. Complete any remaining items on the page and click Submit manually."
        });
      }
      const Sa = `${Ae}|${mt}|click_next`;
      if (b.clickedNextFingerprints.includes(mt) || (b.actionSignatures || []).includes(Sa))
        return O({
          stage: S.READY_FOR_REVIEW,
          pauseReason: "awaiting_user_submission",
          message: "Stopped to avoid repeating the same step. Review the page and continue manually."
        });
      if (We.length > 0)
        return O({
          stage: S.WAITING_FOR_USER_INFO,
          pauseReason: "validation_errors",
          verificationStatus: "validation_errors",
          message: `Waiting for review — fix validation error(s) before continuing: ${We.slice(0, 3).join(", ")}.`
        });
      await O({
        stage: S.NEXT_STEP,
        message: "Processing next step...",
        clickedNextFingerprints: [...b.clickedNextFingerprints, mt],
        actionSignatures: [...b.actionSignatures || [], Sa].slice(-40)
      });
      const vt = await A(E, {
        type: U.AGENT_CLICK_NEXT
      });
      if (!(vt != null && vt.ok))
        return O({
          stage: S.READY_FOR_REVIEW,
          pauseReason: "awaiting_user_submission",
          message: (vt == null ? void 0 : vt.message) || "Review this step and click Next manually."
        });
      const fn = await D(E, mt, { timeoutMs: 4500 });
      fn != null && fn.changed || await L(700);
    }
    return O({
      stage: S.READY_FOR_REVIEW,
      pauseReason: "awaiting_user_submission",
      message: `Completed ${b.stepCount} steps (${b.filledTotal} fields verified). Review and submit manually.`
    });
  } catch (E) {
    return await F(
      xt({
        userId: e,
        workflow: me.AUTO_APPLY,
        url: b.currentUrl || ((ya = b.job) == null ? void 0 : ya.url) || "",
        companyName: ((ma = b.job) == null ? void 0 : ma.company) || "",
        jobTitle: ((ga = b.job) == null ? void 0 : ga.title) || "",
        location: ((_a = b.job) == null ? void 0 : _a.location) || "",
        status: ve.NEEDS_ATTENTION,
        resume: c,
        plan: [],
        fillResults: []
      })
    ).catch(() => {
    }), O({
      stage: S.ERROR,
      message: (E == null ? void 0 : E.message) || "An unexpected error occurred during automation."
    });
  } finally {
    Zn(P);
  }
}
function Bu(e, { query: t = "software developer", location: r = "India" } = {}) {
  const n = String(t || "software developer").trim(), a = String(r || "India").trim(), i = n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "software-developer", l = a.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  switch (e) {
    case "unstop":
      return `https://unstop.com/jobs?searchTerm=${encodeURIComponent(n)}`;
    case "internshala":
      return `https://internshala.com/internships/keywords-${encodeURIComponent(i)}/`;
    case "naukri":
      return l && l !== "india" ? `https://www.naukri.com/${i}-jobs-in-${l}` : `https://www.naukri.com/${i}-jobs`;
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
const $u = Object.freeze([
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
function Yu({ skills: e = [], roles: t = [], customKeywords: r = [] } = {}) {
  const n = [...t, ...e, ...r].join(" "), a = /* @__PURE__ */ new Set();
  for (const i of r || []) {
    const l = String(i || "").trim();
    l && a.add(l);
  }
  for (const i of $u)
    if (i.re.test(n))
      for (const l of i.titles) a.add(l);
  if (a.size === 0)
    for (const i of ["Software Developer", "Software Engineer", "Full Stack Developer", "Junior Software Developer"])
      a.add(i);
  return Array.from(a).slice(0, 40);
}
function vi(e = null, t = null, { globalSearch: r = !0, customKeywords: n = [] } = {}) {
  var p, o, c, u, d, y, m, _;
  const a = [
    ((o = (p = e == null ? void 0 : e.experience) == null ? void 0 : p[0]) == null ? void 0 : o.jobTitle) || "",
    ((u = (c = e == null ? void 0 : e.internships) == null ? void 0 : c[0]) == null ? void 0 : u.jobTitle) || ""
  ].filter(Boolean), i = [];
  for (const T of ho)
    for (const C of ((d = e == null ? void 0 : e.skills) == null ? void 0 : d[T]) || []) {
      const N = String(C || "").trim();
      N && !i.includes(N) && i.push(N);
    }
  for (const T of ((y = t == null ? void 0 : t.parsedData) == null ? void 0 : y.skills) || []) {
    const C = String(T || "").trim();
    C && !i.includes(C) && i.push(C);
  }
  const l = Yu({ skills: i, roles: a, customKeywords: n }), f = String(a[0] || i.slice(0, 2).join(" ") || l[0] || "software developer").trim(), s = r ? "Worldwide" : String(((m = e == null ? void 0 : e.personal) == null ? void 0 : m.city) || ((_ = e == null ? void 0 : e.personal) == null ? void 0 : _.location) || "Worldwide").split(",")[0].trim() || "Worldwide";
  return { query: f, location: s, roleVariations: l };
}
const Vu = "autofy_custom_portals:", Mi = "autofy_portal_status:", Ku = /* @__PURE__ */ new Map(), Fi = /* @__PURE__ */ new Map();
function sn(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
const Fn = Object.freeze([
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
async function qu(e, { chromeApi: t = sn() } = {}) {
  var n;
  const r = `${Vu}${String(e || "default")}`;
  if (!((n = t == null ? void 0 : t.storage) != null && n.local)) return [...Ku.get(r) || []];
  try {
    const a = await t.storage.local.get(r);
    return Array.isArray(a == null ? void 0 : a[r]) ? a[r] : [];
  } catch {
    return [];
  }
}
async function xi(e, { chromeApi: t = sn() } = {}) {
  const r = await qu(e, { chromeApi: t });
  return [...Fn, ...r];
}
function Gi(e, t = Fn) {
  return t.find((r) => r.id === e) || Fn.find((r) => r.id === e) || null;
}
async function Wu(e, { chromeApi: t = sn() } = {}) {
  var n;
  const r = `${Mi}${String(e || "default")}`;
  if (!((n = t == null ? void 0 : t.storage) != null && n.local)) return { ...Fi.get(r) || {} };
  try {
    const a = await t.storage.local.get(r);
    return a != null && a[r] && typeof a[r] == "object" ? a[r] : {};
  } catch {
    return {};
  }
}
async function gn(e, t, r = {}, { chromeApi: n = sn() } = {}) {
  var f;
  if (!t) return {};
  const a = await Wu(e, { chromeApi: n }), i = {
    ...a,
    [t]: {
      ...a[t] || {},
      ...r,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    }
  }, l = `${Mi}${String(e || "default")}`;
  if (Fi.set(l, i), (f = n == null ? void 0 : n.storage) != null && f.local)
    try {
      await n.storage.local.set({ [l]: i });
    } catch {
    }
  return i;
}
const ji = 3, Hu = 18e3;
function cn(e) {
  return new Promise((t) => setTimeout(t, e));
}
function ra(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function zu(e = "", t = "", r = "") {
  return on({ url: e, company: t, title: r });
}
async function Ju(e, t, r = Hu) {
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
    await cn(350);
  }
  return null;
}
async function Bi({
  parentTaskId: e,
  portal: t,
  userId: r,
  query: n,
  location: a,
  applicationLimit: i,
  // number or null (Unlimited)
  unlimited: l,
  profile: f,
  resume: s,
  allowAiAnswers: p,
  seenJobUrls: o,
  sessionStartMs: c,
  syncBackend: u,
  existingPortalTask: d = null,
  slotAllocator: y = null
}, m = {}) {
  var F, v, L, B;
  const _ = ra(m.chromeApi), T = m.runApplication || Bt, C = m.waitForTabLoad || ((I) => Ju(I, _)), N = m.sleepFn || cn, h = m.upsertTask || ((I) => Nt(I, { chromeApi: _, syncBackend: u })), A = m.countConfirmed || (() => wi(r, { chromeApi: _, sinceMs: c, parentTaskId: e })), k = m.ingestJobs || bs, D = m.extractPortal || (async (I, j) => {
    const P = await tt(I, { chromeApi: _ });
    if (!P.ok)
      return { ok: !1, status: "manual_access_required", reason: P.error || "Grant site access first." };
    try {
      return await _.tabs.sendMessage(I, {
        type: U.DISCOVERY_EXTRACT_PORTAL,
        portalId: j
      }) || { ok: !1, status: "temporarily_unavailable", reason: "No response from portal." };
    } catch {
      return { ok: !1, status: "temporarily_unavailable", reason: "Lost connection to portal tab." };
    }
  }), G = (d == null ? void 0 : d.taskId) || an(`portal_${t.id}`);
  if (!Qn(G))
    return { portalId: t.id, status: "already_running", processed: 0 };
  const R = new Set(
    Array.isArray((F = d == null ? void 0 : d.recovery) == null ? void 0 : F.processedJobUrls) ? d.recovery.processedJobUrls : []
  ), g = () => ft(G) || ft(e), w = (I) => h({
    ...I,
    taskId: G,
    parentTaskId: e,
    userId: r,
    workflow: he.AUTO_APPLY,
    mode: ue.AUTONOMOUS,
    portalId: t.id,
    portalName: t.name,
    allowAiAnswers: !!p,
    progress: {
      targetLimit: l ? null : i,
      unlimited: !!l,
      ...I.progress || {}
    },
    recovery: {
      ...(d == null ? void 0 : d.recovery) || {},
      ...I.recovery || {},
      processedJobUrls: Array.from(R).slice(-100)
    }
  });
  try {
    const I = Bu(t.id, { query: n, location: a }) || t.homeUrl;
    if (!I || !((v = _ == null ? void 0 : _.tabs) != null && v.create))
      return await w({
        status: M.FAILED,
        stage: S.UNSUPPORTED,
        message: "Portal requires Chrome extension browser control."
      }), { portalId: t.id, status: "failed", processed: 0 };
    let j = Number.isInteger(d == null ? void 0 : d.tabId) ? d.tabId : null;
    if (j && ((L = _ == null ? void 0 : _.tabs) != null && L.get))
      try {
        await _.tabs.get(j);
      } catch {
        j = null;
      }
    if (!j) {
      await w({
        status: M.RUNNING,
        stage: S.SEARCHING_JOBS,
        message: `Searching jobs on ${t.name}...`,
        jobContext: { url: I, title: `${t.name} search`, company: t.name, location: a }
      });
      const X = await Oi(_, { url: I, active: !1 });
      if (j = (X == null ? void 0 : X.id) || null, !j)
        return await w({
          status: M.FAILED,
          stage: S.ERROR,
          message: `Could not open ${t.name} tab.`
        }), { portalId: t.id, status: "failed", processed: 0 };
      await w({ tabId: j }), await C(j), await N(800);
    }
    const P = g();
    if (P)
      return await w({
        status: P === "paused" ? M.PAUSED : M.STOPPED,
        stage: P,
        message: P === "paused" ? "Paused by user." : "Stopped by user."
      }), { portalId: t.id, status: P, processed: 0 };
    let x = await D(j, t.id);
    if ((x == null ? void 0 : x.status) === "login_required" || (x == null ? void 0 : x.status) === "manual_access_required")
      return await gn(r, t.id, {
        connectionStatus: x.status === "login_required" ? "login_required" : "attention",
        message: x.reason || "Sign in required."
      }, { chromeApi: _ }), await w({
        status: M.WAITING,
        stage: x.status === "login_required" ? S.WAITING_FOR_LOGIN : S.WAITING_FOR_CAPTCHA,
        pauseReason: x.status,
        message: x.reason || `Sign in on ${t.name}, then click Resume.`
      }), { portalId: t.id, status: "waiting", processed: 0 };
    (x == null ? void 0 : x.status) === "temporarily_unavailable" ? await gn(r, t.id, {
      connectionStatus: "attention",
      message: x.reason || "Portal did not return accessible listings."
    }, { chromeApi: _ }) : await gn(r, t.id, {
      connectionStatus: "connected",
      message: "Accessible in Chrome."
    }, { chromeApi: _ });
    const b = Array.isArray(x == null ? void 0 : x.jobs) ? x.jobs : [], O = [];
    for (const X of b) {
      const Ne = X.applyUrl || X.url || "";
      if (!/^https?:\/\//i.test(Ne) || Hr({ url: Ne, title: X.title || "" })) continue;
      const te = zu(Ne, X.company || "", X.title || "");
      o.has(te) || R.has(te) || await zr(
        r,
        { url: Ne, company: X.company || "", title: X.title || "" },
        { chromeApi: _ }
      ) || (o.add(te), O.push({
        id: X.externalId || Ne,
        key: te,
        title: X.title || "",
        company: X.company || "",
        location: X.location || "",
        url: Ne,
        source: t.id,
        descriptionExcerpt: X.descriptionExcerpt || ""
      }));
    }
    if (b.length > 0 && typeof k == "function" && Promise.resolve().then(() => k(b)).catch(() => {
    }), O.length === 0)
      return await w({
        status: M.COMPLETED,
        stage: S.IDLE,
        message: `No new accessible jobs found on ${t.name} right now.`
      }), { portalId: t.id, status: "completed", processed: 0 };
    const ee = t.supportsParallel ? Math.max(1, Math.min(t.maxConcurrency || 1, ji)) : 1;
    let z = Number((B = d == null ? void 0 : d.progress) == null ? void 0 : B.current) || 0, Re = 0, xe = !1;
    const nt = async () => {
      for (; Re < O.length; ) {
        const X = g();
        if (X) {
          await w({
            status: X === "paused" ? M.PAUSED : M.STOPPED,
            stage: X,
            message: X === "paused" ? "Paused by user." : "Stopped by user."
          });
          return;
        }
        if (!l && Number.isInteger(i) && i > 0 && !(y ? y.tryReserve() : z < i)) {
          xe = !0;
          const De = await A();
          await w({
            status: M.WAITING,
            stage: S.READY_FOR_REVIEW,
            pauseReason: "limit_reached",
            message: `Application limit reached (${i} started, ${De} confirmed).`,
            progress: { submittedCount: De, current: z, total: O.length }
          });
          return;
        }
        const Ne = Re;
        Re += 1;
        const te = O[Ne];
        R.add(te.key), z += 1, await w({
          status: M.RUNNING,
          stage: S.OPENING_JOB,
          message: `Preparing ${te.title || "application"} (${Ne + 1}/${O.length}) on ${t.name}...`,
          progress: { current: z, total: O.length }
        }), await T({
          userId: r,
          job: te,
          parentTaskId: e,
          originListingTabId: j,
          mode: ue.AUTONOMOUS,
          portalId: t.id,
          portalName: t.name,
          profile: f,
          resume: s,
          allowAiAnswers: !!p,
          syncBackend: u,
          removeCompletedOnSubmit: !0,
          shouldStop: () => !!g(),
          getStopReason: () => g() === "paused" ? S.PAUSED : S.STOPPED
        });
      }
    }, J = [];
    for (let X = 0; X < ee; X += 1)
      J.push(nt());
    await Promise.all(J);
    const Ie = await A();
    return !g() && !xe && await w({
      status: Ie > 0 ? M.COMPLETED : M.WAITING,
      stage: Ie > 0 ? S.SUBMITTED : S.MONITORING_PAGE,
      message: `Processed ${z} job${z === 1 ? "" : "s"} on ${t.name} (${Ie} confirmed submission${Ie === 1 ? "" : "s"}).`,
      progress: {
        current: z,
        total: O.length,
        submittedCount: Ie
      }
    }), { portalId: t.id, status: xe ? "limit_reached" : "done", processed: z };
  } catch (I) {
    return await w({
      status: M.FAILED,
      stage: S.ERROR,
      error: (I == null ? void 0 : I.message) || "Portal worker error.",
      message: (I == null ? void 0 : I.message) || `Error running ${t.name}.`
    }), { portalId: t.id, status: "failed", processed: 0 };
  } finally {
    Zn(G);
  }
}
async function za({
  userId: e,
  selectedPortalIds: t = [],
  applicationLimit: r = null,
  // null = Unlimited
  unlimited: n = !0,
  profile: a = null,
  resume: i = null,
  allowAiAnswers: l = !1,
  syncBackend: f = !1,
  existingParentTask: s = null
}, p = {}) {
  var w, F, v;
  const o = ra(p.chromeApi), c = p.portals || await xi(e, { chromeApi: o }), d = (t.length > 0 ? t : (s == null ? void 0 : s.selectedPortalIds) || []).map((L) => Gi(L, c)).filter(Boolean);
  if (d.length === 0)
    return { ok: !1, error: "Select at least one portal to start Autonomous Apply." };
  const y = ((w = s == null ? void 0 : s.progress) == null ? void 0 : w.unlimited) !== void 0 && t.length === 0 ? !!s.progress.unlimited : !!n || r === null || r === "", m = r ?? ((F = s == null ? void 0 : s.progress) == null ? void 0 : F.targetLimit), _ = y ? null : Math.max(1, Math.min(500, Math.floor(Number(m) || 10))), T = (s == null ? void 0 : s.taskId) || an("auto_run"), C = s != null && s.createdAt && Date.parse(s.createdAt) || Date.now(), N = /* @__PURE__ */ new Set(), { query: h, location: A } = vi(a, i), k = p.upsertTask || ((L) => Nt(L, { chromeApi: o, syncBackend: f }));
  if (!Qn(T))
    return { ok: !1, alreadyRunning: !0, parentTaskId: T };
  const D = s ? (await qr({ userId: e, workflow: he.AUTO_APPLY }, { chromeApi: o })).filter(
    (L) => L.parentTaskId === T && L.portalId && L.taskId.startsWith("portal_")
  ) : [], G = new Map(D.map((L) => [L.portalId, L]));
  for (const L of D)
    for (const B of ((v = L.recovery) == null ? void 0 : v.processedJobUrls) || [])
      N.add(B);
  let R = D.reduce(
    (L, B) => {
      var I;
      return L + (Number((I = B.progress) == null ? void 0 : I.current) || 0);
    },
    0
  );
  const g = {
    tryReserve() {
      return y || !_ ? !0 : R >= _ ? !1 : (R += 1, !0);
    },
    getReserved() {
      return R;
    }
  };
  await k({
    taskId: T,
    userId: e,
    workflow: he.AUTO_APPLY,
    mode: ue.AUTONOMOUS,
    selectedPortalIds: d.map((L) => L.id),
    allowAiAnswers: !!l,
    portalName: d.map((L) => L.name).join(", "),
    status: M.RUNNING,
    stage: S.SEARCHING_JOBS,
    message: `Running Autonomous Apply across ${d.length} portal${d.length === 1 ? "" : "s"} (${y ? "Unlimited" : `Limit: ${_}`}).`,
    progress: {
      current: R,
      total: d.length,
      submittedCount: 0,
      targetLimit: _,
      unlimited: y
    }
  });
  try {
    const L = p.sleepFn || cn, B = d.map(
      (O, ee) => (async () => (ee > 0 && await L(ee * 250), Bi(
        {
          parentTaskId: T,
          portal: O,
          userId: e,
          query: h,
          location: A,
          applicationLimit: _,
          unlimited: y,
          profile: a,
          resume: i,
          allowAiAnswers: !!l,
          seenJobUrls: N,
          sessionStartMs: C,
          syncBackend: f,
          existingPortalTask: G.get(O.id) || null,
          slotAllocator: g
        },
        p
      )))()
    ), I = await Promise.all(B), j = I.reduce((O, ee) => O + (ee.processed || 0), 0), P = await (p.countConfirmed ? p.countConfirmed() : wi(e, { chromeApi: o, sinceMs: C, parentTaskId: T })), x = ft(T), b = x === "stopped" ? M.STOPPED : x === "paused" ? M.PAUSED : P > 0 ? M.COMPLETED : M.WAITING;
    return await k({
      taskId: T,
      userId: e,
      workflow: he.AUTO_APPLY,
      mode: ue.AUTONOMOUS,
      selectedPortalIds: d.map((O) => O.id),
      allowAiAnswers: !!l,
      status: b,
      stage: x === "stopped" ? S.STOPPED : x === "paused" ? S.PAUSED : P > 0 ? S.SUBMITTED : S.READY_FOR_REVIEW,
      message: x === "stopped" ? `Stopped (${j} processed, ${P} confirmed).` : `Processed ${j} application${j === 1 ? "" : "s"} across ${d.length} portal${d.length === 1 ? "" : "s"} (${P} confirmed).`,
      progress: {
        current: j,
        total: j,
        submittedCount: P,
        targetLimit: _,
        unlimited: y
      }
    }), { ok: !0, parentTaskId: T, totalProcessed: j, confirmed: P, results: I };
  } finally {
    Zn(T);
  }
}
async function Xu({
  userId: e,
  listingTabId: t,
  listingUrl: r = "",
  applicationLimit: n = null,
  unlimited: a = !0,
  profile: i = null,
  resume: l = null,
  allowAiAnswers: f = !1,
  syncBackend: s = !1
}, p = {}) {
  const o = ra(p.chromeApi), c = p.runApplication || Bt, u = p.sleepFn || cn, y = await (p.discoverListing || (async (g) => {
    if (!(await tt(g, { chromeApi: o })).ok) return { ok: !1, cards: [] };
    try {
      return await o.tabs.sendMessage(g, {
        type: U.AGENT_DISCOVER_LISTING
      }) || { ok: !1, cards: [] };
    } catch {
      return { ok: !1, cards: [] };
    }
  }))(t), m = Array.isArray(y == null ? void 0 : y.cards) ? y.cards : [], _ = /* @__PURE__ */ new Set(), T = [];
  for (const g of m) {
    const w = (g == null ? void 0 : g.url) || "";
    if (!/^https?:\/\//i.test(w) || Hr({ url: w, title: g.title || "" })) continue;
    const F = on({ url: w, company: g.company || "", title: g.title || "" });
    _.has(F) || await zr(e, { url: w, company: g.company || "", title: g.title || "" }, { chromeApi: o }) || (_.add(F), T.push({
      id: g.listingId || w,
      key: F,
      title: g.title || "",
      company: g.company || "",
      location: g.location || "",
      url: w,
      descriptionExcerpt: g.descriptionExcerpt || ""
    }));
  }
  const N = !!a || n === null || n === "" ? T.length : Math.max(1, Math.min(T.length, Math.floor(Number(n) || 10))), h = T.slice(0, N);
  if (h.length === 0)
    return { ok: !1, totalFound: m.length, started: 0, error: "No eligible job cards found on this listing page." };
  const A = an("listing_batch"), k = [...h], D = [], G = async (g) => {
    for (g > 0 && await u(g * 250); k.length > 0 && !ft(A); ) {
      const w = k.shift();
      if (!w) break;
      try {
        const F = await c({
          userId: e,
          job: w,
          parentTaskId: A,
          originListingTabId: t,
          mode: ue.AUTONOMOUS,
          profile: i,
          resume: l,
          allowAiAnswers: !!f,
          syncBackend: s,
          removeCompletedOnSubmit: !0,
          shouldStop: () => !!ft(A)
        });
        D.push(F);
      } catch (F) {
        D.push({ stage: S.ERROR, error: (F == null ? void 0 : F.message) || "Task error" });
      } finally {
      }
    }
  }, R = Math.max(1, Math.min(ji, h.length));
  return await Promise.all(Array.from({ length: R }, (g, w) => G(w))), await Wr(A, { userId: e, chromeApi: o }).catch(() => {
  }), {
    ok: !0,
    batchTaskId: A,
    listingUrl: r,
    totalFound: m.length,
    started: h.length,
    results: D
  };
}
const Tt = "autofy_ui_preferences", Qu = "autofy_ui_preferences:", Zu = new Set(Object.values(Ye)), xn = Object.freeze({
  globalSearch: !0,
  availability: "Immediate",
  noticePeriodDays: 0,
  willingToRelocate: !0,
  flexibleExperience: !0,
  roleKeywords: []
}), dr = Object.freeze({
  confirmBeforeOverwrite: !0,
  showCompletionHints: !0,
  autofillMode: Ye.AUTO_WITH_AI_ANSWERS,
  autofillConsentGranted: !1,
  aiAnswersOptIn: !1,
  autoApplyPrefs: xn
}), Ja = /* @__PURE__ */ new Map();
function ed(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function td(e) {
  return !!(e != null && e.storage && e.storage.local);
}
function rd(e = "") {
  const t = String(e || "").trim();
  return t ? `${Qu}${t}` : Tt;
}
function Xa(e = {}) {
  const t = !!e.aiAnswersOptIn, r = Zu.has(e.autofillMode) ? e.autofillMode : Ye.AUTO_HIGH_CONFIDENCE, n = r === Ye.AUTO_WITH_AI_ANSWERS && !t ? Ye.AUTO_HIGH_CONFIDENCE : r, a = e.autoApplyPrefs && typeof e.autoApplyPrefs == "object" ? e.autoApplyPrefs : {}, i = {
    globalSearch: a.globalSearch !== void 0 ? !!a.globalSearch : xn.globalSearch,
    availability: String(a.availability || xn.availability).trim().slice(0, 60) || "Immediate",
    noticePeriodDays: Number.isFinite(Number(a.noticePeriodDays)) ? Math.max(0, Math.min(180, Math.floor(Number(a.noticePeriodDays)))) : 0,
    willingToRelocate: a.willingToRelocate !== void 0 ? !!a.willingToRelocate : !0,
    flexibleExperience: a.flexibleExperience !== void 0 ? !!a.flexibleExperience : !0,
    roleKeywords: Array.isArray(a.roleKeywords) ? Array.from(new Set(a.roleKeywords.map((l) => String(l || "").trim()).filter(Boolean))).slice(0, 40) : []
  };
  return {
    confirmBeforeOverwrite: !!(e.confirmBeforeOverwrite ?? dr.confirmBeforeOverwrite),
    showCompletionHints: !!(e.showCompletionHints ?? dr.showCompletionHints),
    autofillMode: n,
    autofillConsentGranted: !!e.autofillConsentGranted,
    aiAnswersOptIn: t,
    autoApplyPrefs: i
  };
}
async function jr({ userId: e = "", chromeApi: t = ed() } = {}) {
  const r = rd(e);
  if (!td(t)) {
    const n = Ja.get(r) || (e ? Ja.get(Tt) : null) || dr;
    return Xa(n);
  }
  try {
    const n = e ? [r, Tt] : [Tt], a = await t.storage.local.get(n), i = (a == null ? void 0 : a[r]) || (e ? a == null ? void 0 : a[Tt] : null);
    return e && !(a != null && a[r]) && (a != null && a[Tt]) && t.storage.local.set({ [r]: a[Tt] }).catch(() => {
    }), Xa({
      ...dr,
      ...i || {}
    });
  } catch {
    return { ...dr };
  }
}
const nd = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, _n = 200, ad = 200, na = 250, Qa = "autofy_auto_email_state_v2", Je = Object.freeze({
  generateConcurrency: 2,
  generateSpacingMs: 350,
  sendSpacingMs: na,
  maxRateLimitRetries: 3,
  baseBackoffMs: 1200,
  maxBackoffMs: 15e3,
  jitterRatio: 0.25
}), Z = Object.freeze({
  PENDING: "pending",
  GENERATING: "generating",
  READY: "ready",
  SENDING: "sending",
  SENT: "sent",
  AI_FAILED: "ai_failed",
  FAILED: "failed",
  UNCERTAIN: "uncertain"
});
function Za(e = "") {
  return nd.test(String(e || "").trim());
}
function od({
  attempt: e = 1,
  retryAfterSeconds: t = 0,
  baseBackoffMs: r = Je.baseBackoffMs,
  maxBackoffMs: n = Je.maxBackoffMs,
  jitterRatio: a = Je.jitterRatio,
  randomFn: i = Math.random
} = {}) {
  const l = Math.max(0, Number(n) || 0), f = Math.max(0, Number(r) || 0), s = Number(t) > 0 ? Math.ceil(Number(t) * 1e3) : 0;
  if (s > 0) {
    const c = Math.round(Math.min(1e3, s * Math.max(0, a)) * i());
    return Math.min(l, s + c);
  }
  const p = Math.min(l, f * Math.pow(2, Math.max(0, e - 1))), o = Math.round(p * Math.max(0, a) * i());
  return Math.min(l, p + o);
}
function id(e = {}) {
  const t = String((e == null ? void 0 : e.code) || ""), r = String((e == null ? void 0 : e.service) || "").toLowerCase();
  return t === "GMAIL_RATE_LIMITED" || r === "gmail" ? "Gmail API rate limit" : t === "GMAIL_SEND_RATE_LIMITED" || r === "auto_email_send" ? "Autofy send rate limit" : t === "EMAIL_GENERATE_RATE_LIMITED" || r === "auto_email_ai" ? "Auto Email AI rate limit" : t === "AI_RATE_LIMITED" || t === "AI_OVERLOADED" || r === "gemini" ? "AI provider rate limit" : "Rate limit";
}
function sd(e = "") {
  const t = String(e || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
  return `send_${Date.now()}_${Math.random().toString(36).slice(2, 10)}_${t || "mail"}`;
}
function cd(e = []) {
  const t = [], r = [], n = [], a = [], i = [], l = [], f = [], s = [];
  for (const p of Array.isArray(e) ? e : [])
    if (p)
      switch (p.status) {
        case Z.GENERATING:
          r.push(p);
          break;
        case Z.READY:
          n.push(p);
          break;
        case Z.SENDING:
          a.push(p);
          break;
        case Z.SENT:
          i.push(p);
          break;
        case Z.AI_FAILED:
          l.push(p);
          break;
        case Z.FAILED:
          f.push(p);
          break;
        case Z.UNCERTAIN:
          s.push(p);
          break;
        default:
          t.push(p);
          break;
      }
  return { pending: t, generating: r, ready: n, sending: a, sent: i, aiFailed: l, failed: f, uncertain: s };
}
function ld(e) {
  var r, n, a, i, l;
  if ((e == null ? void 0 : e.ok) === !0)
    return ((r = e.data) == null ? void 0 : r.sent) === !0 && ((n = e.data) != null && n.messageId) ? {
      status: Z.SENT,
      messageId: String(e.data.messageId),
      attachedResume: !!((a = e.data) != null && a.attachedResume),
      fileName: ((i = e.data) == null ? void 0 : i.fileName) || null,
      sentAt: ((l = e.data) == null ? void 0 : l.sentAt) || (/* @__PURE__ */ new Date()).toISOString(),
      error: "",
      errorCode: ""
    } : {
      status: Z.UNCERTAIN,
      error: "Delivery unconfirmed by Gmail. Check your Sent folder before retrying.",
      errorCode: "GMAIL_UNCONFIRMED_SEND"
    };
  const t = String((e == null ? void 0 : e.code) || "");
  return (e == null ? void 0 : e.status) === 0 || (e == null ? void 0 : e.status) === 504 || t === "NETWORK_ERROR" || t === "GMAIL_TIMEOUT" || t === "GMAIL_UNCONFIRMED_SEND" ? {
    status: Z.UNCERTAIN,
    error: (e == null ? void 0 : e.error) || "Delivery could not be confirmed. Check your Sent folder before retrying.",
    errorCode: t || "GMAIL_UNCONFIRMED_SEND"
  } : {
    status: Z.FAILED,
    error: (e == null ? void 0 : e.error) || "Could not send email.",
    errorCode: t
  };
}
async function ud({
  queue: e = [],
  targetIds: t = [],
  sentKeyHistory: r = [],
  sendOne: n,
  verifyBeforeRetry: a = null,
  delayMs: i = na,
  maxRateLimitRetries: l = 0,
  baseBackoffMs: f = Je.baseBackoffMs,
  maxBackoffMs: s = Je.maxBackoffMs,
  jitterRatio: p = Je.jitterRatio,
  randomFn: o = Math.random,
  sleep: c = (y) => new Promise((m) => setTimeout(m, y)),
  onProgress: u = () => {
  },
  onItemUpdate: d = () => {
  }
} = {}) {
  var F;
  const y = new Set(Array.isArray(r) ? r : []), m = new Set(Array.isArray(t) ? t : []);
  let _ = (Array.isArray(e) ? e : []).map((v) => ({ ...v }));
  const T = _.filter(
    (v) => m.has(v.id) && v.status !== Z.SENT && v.status !== Z.SENDING && !y.has(v.idempotencyKey)
  ), C = [], N = [];
  let h = !1, A = "", k = !1, D = "", G = !1, R = "", g = 0;
  const w = (v, L) => {
    _ = _.map((B) => B.id === v ? { ...B, ...L } : B), d(_, v, L);
  };
  for (let v = 0; v < T.length; v += 1) {
    const L = T[v], B = String(L.recipientEmail || "").trim().toLowerCase();
    if (u({
      current: v + 1,
      total: T.length,
      email: B,
      id: L.id,
      phase: "send"
    }), L.status === Z.UNCERTAIN && typeof a == "function")
      try {
        const ee = await a([L.idempotencyKey]), z = (F = ee == null ? void 0 : ee.statuses) == null ? void 0 : F[L.idempotencyKey];
        if ((z == null ? void 0 : z.status) === "sent" && z.messageId) {
          y.add(L.idempotencyKey), C.push(L.id), N.push(L.idempotencyKey), w(L.id, {
            status: Z.SENT,
            messageId: z.messageId,
            attachedResume: !!z.attachedResume,
            fileName: z.fileName || L.fileName || null,
            sentAt: z.sentAt || (/* @__PURE__ */ new Date()).toISOString(),
            error: "",
            errorCode: "",
            errorSource: ""
          });
          continue;
        }
        if ((z == null ? void 0 : z.status) !== "not_found") {
          w(L.id, {
            status: Z.UNCERTAIN,
            error: (z == null ? void 0 : z.status) === "in_flight" ? "Previous send is still in flight or unconfirmed. Do not resend yet." : "Delivery could not be verified automatically (Gmail send-only scope). Check your Sent folder before retrying.",
            errorCode: "GMAIL_UNCONFIRMED_SEND"
          });
          continue;
        }
      } catch {
        w(L.id, {
          status: Z.UNCERTAIN,
          error: "Could not verify delivery status right now. Check your Sent folder before retrying.",
          errorCode: "GMAIL_UNCONFIRMED_SEND"
        });
        continue;
      }
    v > 0 && i > 0 && await c(i), w(L.id, {
      status: Z.SENDING,
      error: "",
      errorCode: "",
      errorSource: ""
    }), g += 1;
    let I, j = 0, P = !1;
    for (let ee = 0; ee <= Math.max(0, l); ee += 1) {
      j = ee + 1;
      try {
        I = await n({
          ...L,
          recipientEmail: B,
          subject: String(L.subject || "").trim(),
          body: String(L.body || "").trim()
        });
      } catch {
        P = !0;
        break;
      }
      if (I != null && I.ok || (I == null ? void 0 : I.status) === 401) break;
      if (((I == null ? void 0 : I.status) === 429 || (I == null ? void 0 : I.code) === "GMAIL_RATE_LIMITED" || (I == null ? void 0 : I.code) === "GMAIL_SEND_RATE_LIMITED") && ee < l) {
        const Re = od({
          attempt: ee + 1,
          retryAfterSeconds: I.retryAfterSeconds,
          baseBackoffMs: f,
          maxBackoffMs: s,
          jitterRatio: p,
          randomFn: o
        });
        await c(Re);
        continue;
      }
      break;
    }
    if (P) {
      w(L.id, {
        status: Z.UNCERTAIN,
        attempts: j,
        error: "Network interrupted. Check your Sent folder before retrying.",
        errorCode: "NETWORK_ERROR"
      });
      continue;
    }
    if (!(I != null && I.ok) && (I == null ? void 0 : I.status) === 401) {
      w(L.id, {
        status: Z.FAILED,
        attempts: j,
        error: I.error || "Session expired. Please sign in again.",
        errorCode: "SESSION_EXPIRED"
      }), h = !0, A = I.error || "Session expired. Please sign in again.";
      break;
    }
    const x = ld(I);
    if (x.status === Z.SENT) {
      y.add(L.idempotencyKey), C.push(L.id), N.push(L.idempotencyKey), w(L.id, { ...x, attempts: j, errorSource: "" });
      continue;
    }
    const b = (I == null ? void 0 : I.status) === 429 ? id(I) : "", O = b && !x.error.toLowerCase().includes(b.toLowerCase()) ? `${b}: ${x.error}` : x.error;
    if (w(L.id, {
      ...x,
      error: O,
      attempts: j,
      errorSource: b || (x.status === Z.FAILED ? "gmail" : "")
    }), x.errorCode === "GMAIL_AUTH_FAILED" || x.errorCode === "GMAIL_TOKEN_EXPIRED" || x.errorCode === "MISSING_GMAIL_SEND_SCOPE" || I != null && I.needsReauth) {
      k = !0, D = O;
      break;
    }
    if (x.errorCode === "GMAIL_RATE_LIMITED" || x.errorCode === "GMAIL_SEND_RATE_LIMITED" || (I == null ? void 0 : I.status) === 429) {
      G = !0, R = O;
      break;
    }
  }
  return {
    queue: _,
    newlySentIds: C,
    newlySentKeys: N,
    targetedCount: T.length,
    attemptedCount: g,
    unauthorizedHit: h,
    unauthorizedError: A,
    gmailAuthFailed: k,
    gmailAuthError: D,
    rateLimited: G,
    rateLimitError: R
  };
}
function $i(e = "") {
  const t = String(e || "").trim();
  return t ? `${Qa}:${t}` : Qa;
}
function dd(e, { preserveSending: t = !1 } = {}) {
  if (!e || typeof e != "object" || !e.id) return null;
  const r = String(e.status || Z.PENDING), n = r === Z.SENDING && !t ? Z.UNCERTAIN : r === Z.GENERATING && !t ? Z.PENDING : Object.values(Z).includes(r) ? r : Z.PENDING, a = n === Z.SENT && !e.messageId ? Z.UNCERTAIN : n;
  return {
    id: String(e.id).slice(0, 120),
    recipientEmail: String(e.recipientEmail || "").slice(0, 254),
    companyName: String(e.companyName || "").slice(0, 180),
    jobTitle: String(e.jobTitle || "").slice(0, 180),
    subject: String(e.subject || "").slice(0, 200),
    body: String(e.body || "").slice(0, 12e3),
    attachResume: !!e.attachResume,
    status: a,
    idempotencyKey: typeof e.idempotencyKey == "string" && e.idempotencyKey.trim() ? e.idempotencyKey.trim().slice(0, 160) : sd(e.recipientEmail),
    error: r === Z.SENDING && !t ? "Interrupted while sending. Check your Sent folder before retrying." : String(e.error || "").slice(0, 500),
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
function Yi(e = {}, t = {}) {
  const r = e && typeof e == "object" ? e : {}, n = Array.isArray(r.emailInputs) && r.emailInputs.length > 0 ? r.emailInputs.slice(0, _n).map((s) => String(s || "")) : [""], a = Array.isArray(r.queue) ? r.queue.map((s) => dd(s, t)).filter(Boolean).slice(0, ad) : [], i = Array.isArray(r.sentKeyHistory) ? Array.from(
    new Set(
      r.sentKeyHistory.filter((s) => typeof s == "string" && s.trim().length > 0).map((s) => s.trim().slice(0, 160))
    )
  ).slice(-500) : [], l = Number.isInteger(r.batchSentCount) && r.batchSentCount >= 0 ? r.batchSentCount : 0, f = r.lastBatchSuccess && typeof r.lastBatchSuccess == "object" && Number.isInteger(r.lastBatchSuccess.count) && r.lastBatchSuccess.count > 0 ? {
    count: r.lastBatchSuccess.count,
    sentAt: Number(r.lastBatchSuccess.sentAt) || Date.now()
  } : null;
  return {
    emailInputs: n,
    jobData: String(r.jobData || ""),
    extraNotes: String(r.extraNotes || ""),
    selectedDetectedEmails: Array.isArray(r.selectedDetectedEmails) ? r.selectedDetectedEmails.map((s) => String(s || "").trim().toLowerCase()).filter(Za).slice(0, _n) : [],
    serverDetectedEmails: Array.isArray(r.serverDetectedEmails) ? r.serverDetectedEmails.map((s) => String(s || "").trim().toLowerCase()).filter(Za).slice(0, _n) : [],
    defaultAttachResume: r.defaultAttachResume !== void 0 ? !!r.defaultAttachResume : void 0,
    activeOperationId: typeof r.activeOperationId == "string" && /^[A-Za-z0-9_-]{8,120}$/.test(r.activeOperationId.trim()) ? r.activeOperationId.trim() : "",
    queue: a,
    batchSentCount: l,
    sentKeyHistory: i,
    lastBatchSuccess: f,
    updatedAt: Date.now()
  };
}
function Vi() {
  return typeof chrome > "u" || !chrome.storage ? null : chrome.storage.local && typeof chrome.storage.local.get == "function" ? chrome.storage.local : chrome.storage.session && typeof chrome.storage.session.get == "function" ? chrome.storage.session : null;
}
async function eo(e = "", t = Vi(), r = {}) {
  if (!t || typeof t.get != "function") return null;
  const n = $i(e);
  try {
    const a = await t.get(n);
    return !a || !a[n] ? null : Yi(a[n], r);
  } catch {
    return null;
  }
}
async function fd(e = "", t = {}, r = Vi()) {
  if (!r || typeof r.set != "function") return !1;
  const n = $i(e);
  try {
    return await r.set({ [n]: Yi(t) }), !0;
  } catch {
    return !1;
  }
}
const Gn = "autofy_fill_sessions_v1", pd = 720 * 60 * 1e3, bd = 12, Ki = 12, yd = 650, wt = /* @__PURE__ */ new Set(), ct = /* @__PURE__ */ new Set();
let qi = {};
function Ve(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function md(e) {
  return `fs_${e}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function jn(e = {}, t = Date.now()) {
  const r = Object.entries(e || {}).filter(([, a]) => {
    if (!a || typeof a != "object" || !Number.isInteger(a.tabId)) return !1;
    const i = Number(a.updatedAtMs || Date.parse(a.updatedAt || ""));
    return Number.isNaN(i) ? !1 : t - i <= pd;
  });
  r.sort(
    (a, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(a[1].updatedAtMs || Date.parse(a[1].updatedAt || 0))
  );
  const n = {};
  for (const [a, i] of r.slice(0, bd))
    n[a] = i;
  return n;
}
async function hr(e = Ve()) {
  var r;
  const t = (r = e == null ? void 0 : e.storage) == null ? void 0 : r.local;
  if (!t || typeof t.get != "function")
    return jn(qi);
  try {
    const n = await t.get(Gn);
    return jn((n == null ? void 0 : n[Gn]) || {});
  } catch {
    return {};
  }
}
async function aa(e, t = Ve()) {
  var a;
  const r = jn(e);
  qi = r;
  const n = (a = t == null ? void 0 : t.storage) == null ? void 0 : a.local;
  if (n && typeof n.set == "function")
    try {
      await n.set({ [Gn]: r });
    } catch {
    }
  return r;
}
function gd(e, t = Ve()) {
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
async function Yt(e, { expectedUrl: t = "", userId: r = "", chromeApi: n = Ve() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const i = (await hr(n))[String(e)] || null;
  if (!i || r && i.userId && i.userId !== String(r))
    return null;
  if (t) {
    const l = Zr(t);
    if (l && i.origin && i.origin !== l)
      return null;
  }
  return i;
}
async function _d({ userId: e = "", chromeApi: t = Ve() } = {}) {
  const r = await hr(t);
  return Object.values(r).filter((n) => !e || !n.userId || n.userId === String(e)).sort((n, a) => Number(a.updatedAtMs || 0) - Number(n.updatedAtMs || 0));
}
async function Fe(e, t = {}, { chromeApi: r = Ve(), nowMs: n = Date.now(), broadcast: a = !0 } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const i = await hr(r), l = String(e), f = i[l] || null, s = t.url !== void 0 ? t.url : (f == null ? void 0 : f.url) || "", p = t.origin !== void 0 ? t.origin : Zr(s) || (f == null ? void 0 : f.origin) || null, c = !!(f != null && f.origin && p && f.origin !== p) || !f ? {
    sessionId: md(e),
    tabId: e,
    url: s,
    origin: p,
    lifecycleState: ie.READY_TO_FILL,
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
      ...Array.isArray(c.processedStepFingerprints) ? c.processedStepFingerprints : [],
      ...t.processedStepFingerprints
    ])
  ).slice(-30) : Array.isArray(c.processedStepFingerprints) ? c.processedStepFingerprints : [], d = {
    ...c,
    ...t,
    processedStepFingerprints: u,
    stepCount: t.stepCount !== void 0 ? Math.max(Number(c.stepCount) || 0, Number(t.stepCount) || 0, u.length) : Math.max(Number(c.stepCount) || 0, u.length),
    tabId: e,
    url: s,
    origin: p,
    updatedAtMs: n,
    updatedAt: new Date(n).toISOString()
  };
  return i[l] = d, await aa(i, r), a && gd(d, r), d;
}
async function Wi(e, { chromeApi: t = Ve() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return;
  ct.add(e), wt.delete(e);
  const r = await hr(t);
  Object.prototype.hasOwnProperty.call(r, String(e)) && (delete r[String(e)], await aa(r, t));
}
async function hd({ chromeApi: e = Ve() } = {}) {
  const t = await hr(e), r = /* @__PURE__ */ new Set([
    ie.FILLING,
    ie.CONTINUING,
    ie.DETECTING_NEXT
  ]);
  let n = 0;
  const a = Date.now();
  for (const i of Object.values(t))
    r.has(i.lifecycleState) && !wt.has(i.tabId) && (i.lifecycleState = i.autoContinue ? ie.WAITING_TRANSITION : ie.PAUSED, i.updatedAtMs = a, i.updatedAt = new Date(a).toISOString(), n += 1);
  return n > 0 && await aa(t, e), { recovered: n };
}
async function Sd(e, { userId: t = "", chromeApi: r = Ve() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const n = await Yt(e, { userId: t, chromeApi: r });
  return t && !n || (ct.add(e), await ru(e).catch(() => {
  }), !n) ? null : Fe(
    e,
    {
      lifecycleState: ie.PAUSED,
      autoContinue: !1
    },
    { chromeApi: r }
  );
}
async function Hi({
  tabId: e,
  userId: t = "",
  url: r = "",
  jobContext: n = null,
  jobContextId: a = null,
  allowAiAnswers: i = !1,
  isContinuation: l = !1,
  profile: f = null,
  resume: s = null,
  savedMemories: p = null,
  aiAnswersOverride: o = null
}, c = {}) {
  var D, G, R, g, w, F, v, L, B, I, j, P, x, b, O, ee, z, Re, xe, nt;
  const u = Ve(c.chromeApi);
  if (!Number.isInteger(e) || e <= 0)
    return { ok: !1, error: "Invalid browser tab identifier." };
  if (wt.has(e))
    return { ok: !1, busy: !0, error: "Automation is already running on this tab." };
  wt.add(e), ct.delete(e);
  const d = c.prepareFormScanOnTab || tu, y = c.executeAutofillOnTab || bi, m = c.executeRepeatableSectionsOnTab || mi, _ = c.fetchProfile || ur, T = c.fetchCurrentResume || lr, C = c.fetchAnswerMemories || Co, N = c.loadPersonalLibrarySafe || pi, h = c.getLocalSavedAnswers || Yo, A = c.generateApplicationAnswers || Oo, k = c.runContextResumeUpload || ti;
  try {
    const J = await Yt(e, { chromeApi: u }), Ie = r || (J == null ? void 0 : J.url) || "", X = t || (J == null ? void 0 : J.userId) || "", Ne = i !== void 0 ? !!i : !!(J != null && J.allowAiAnswers), te = n || (J == null ? void 0 : J.jobContext) || null;
    let de = await Fe(
      e,
      {
        userId: X,
        url: Ie,
        allowAiAnswers: Ne,
        jobContext: te,
        lifecycleState: l ? ie.CONTINUING : ie.FILLING,
        autoContinue: !0,
        error: ""
      },
      { chromeApi: u }
    );
    const De = await d(e);
    if (!(De != null && De.ok) || !((D = De.result) != null && D.ok))
      return de = await Fe(
        e,
        {
          lifecycleState: ie.FAILED,
          autoContinue: !1,
          error: (De == null ? void 0 : De.error) || "Could not scan this application tab."
        },
        { chromeApi: u }
      ), { ok: !1, session: de, error: de.error };
    const q = De.result, Ke = ((G = q == null ? void 0 : q.stepInfo) == null ? void 0 : G.stepFingerprint) || null;
    if (ct.has(e))
      return de = await Fe(
        e,
        {
          detection: q,
          fieldsCount: ((R = q == null ? void 0 : q.fields) == null ? void 0 : R.length) || 0,
          currentStepKey: Ke,
          lifecycleState: ie.PAUSED,
          autoContinue: !1
        },
        { chromeApi: u }
      ), { ok: !0, session: de, stoppedEarly: !0 };
    if ((g = q == null ? void 0 : q.stepInfo) != null && g.captchaDetected)
      return de = await Fe(
        e,
        {
          detection: q,
          fieldsCount: ((w = q == null ? void 0 : q.fields) == null ? void 0 : w.length) || 0,
          currentStepKey: Ke,
          lifecycleState: ie.WAITING_USER_INPUT,
          autoContinue: !0,
          error: ""
        },
        { chromeApi: u }
      ), { ok: !0, session: de, pausedForCaptcha: !0 };
    if (!((F = q == null ? void 0 : q.fields) != null && F.length))
      return de = await Fe(
        e,
        {
          detection: q,
          fieldsCount: 0,
          currentStepKey: Ke,
          lifecycleState: ie.WAITING_TRANSITION,
          autoContinue: !!l
        },
        { chromeApi: u }
      ), { ok: !0, session: de, noFields: !0 };
    let fe = f, Oe = s, Ct = p, kt = null;
    const at = [];
    at.push(
      Promise.resolve().then(() => N({ userId: X })).then((H) => {
        kt = H || null;
      }).catch(() => {
        kt = null;
      })
    ), fe || at.push(
      _().then((H) => {
        var pe;
        H != null && H.ok && (fe = ((pe = H.data) == null ? void 0 : pe.profile) || null);
      })
    ), Oe || at.push(
      T().then((H) => {
        var pe;
        H != null && H.ok && (Oe = ((pe = H.data) == null ? void 0 : pe.resume) || null);
      })
    ), Ct || at.push(
      Promise.all([
        X ? h(X, { chromeApi: u }) : Promise.resolve([]),
        C(100)
      ]).then(([H, pe]) => {
        var Qt;
        Ct = [...pe != null && pe.ok && Array.isArray((Qt = pe.data) == null ? void 0 : Qt.items) ? pe.data.items : [], ...H];
      })
    ), await Promise.all(at);
    const Kt = !!Oe, Sr = (Oe == null ? void 0 : Oe.resumeVersion) || (Oe == null ? void 0 : Oe.updatedAt) || null, qt = (((v = fe == null ? void 0 : fe.education) == null ? void 0 : v.length) || 0) > 0 || (((L = fe == null ? void 0 : fe.experience) == null ? void 0 : L.length) || 0) + (((B = fe == null ? void 0 : fe.internships) == null ? void 0 : B.length) || 0) > 0 || (((I = fe == null ? void 0 : fe.projects) == null ? void 0 : I.length) || 0) > 0 || (((j = fe == null ? void 0 : fe.certifications) == null ? void 0 : j.length) || 0) > 0;
    let pt = Xo({
      fields: q.fields || [],
      profile: fe,
      answerMemories: Ct || [],
      personalLibrary: kt,
      jobContext: te || {},
      hasUploadedResume: Kt,
      deferRepeatableSections: qt
    }), Xe = Array.isArray(o) ? o : [];
    const Wt = ni(pt);
    if (Ne && Wt.length > 0 && Xe.length === 0)
      try {
        const H = await A({
          questions: Wt,
          jobContext: {
            jobTitle: (te == null ? void 0 : te.jobTitle) || (q == null ? void 0 : q.jobTitle) || "",
            companyName: (te == null ? void 0 : te.companyName) || (q == null ? void 0 : q.companyName) || "",
            location: (te == null ? void 0 : te.location) || "",
            jobDescription: (te == null ? void 0 : te.jobDescription) || ""
          }
        });
        H != null && H.ok && Array.isArray((P = H.data) == null ? void 0 : P.answers) && (Xe = H.data.answers);
      } catch {
      }
    Xe.length > 0 && (pt = ai(pt, Xe));
    const Ar = ii(pt, {
      allowAiAnswers: Ne
    });
    de = await Fe(
      e,
      {
        detection: q,
        fieldsCount: q.fields.length,
        currentStepKey: Ke,
        resumeVersion: Sr,
        resumeFileName: (Oe == null ? void 0 : Oe.originalFileName) || "",
        aiAnswers: Xe,
        lifecycleState: ie.FILLING
      },
      { chromeApi: u }
    );
    const Me = await y(e, Ar);
    if (!(Me != null && Me.ok))
      return de = await Fe(
        e,
        {
          lifecycleState: ie.FAILED,
          autoContinue: !1,
          error: (Me == null ? void 0 : Me.error) || "Autofill execution failed.",
          retryCount: (Number(de.retryCount) || 0) + 1
        },
        { chromeApi: u }
      ), { ok: !1, session: de, error: de.error };
    const Lt = Array.isArray(Me.results) ? Me.results : [];
    let Se = Me.summary ? { ...Me.summary } : null;
    const Pt = [], Ht = ei(q.fields || []);
    if (!(Se != null && Se.stoppedEarly) && !ct.has(e) && Ht.resumeUploadFields.length > 0 && Kt) {
      const H = a || Qo({
        url: Ie || ((x = q == null ? void 0 : q.stepInfo) == null ? void 0 : x.sanitizedUrl) || "",
        jobTitle: (te == null ? void 0 : te.jobTitle) || (q == null ? void 0 : q.jobTitle) || "",
        companyName: (te == null ? void 0 : te.companyName) || (q == null ? void 0 : q.companyName) || "",
        tabId: e
      }), pe = await k({
        userId: X,
        jobContextId: H,
        originalResume: Oe,
        targetTabId: e,
        resumeUploadFields: Ht.resumeUploadFields,
        downloadOriginal: Io,
        downloadJobSpecific: No,
        uploadFile: yi
      }).catch(() => null);
      pe != null && pe.attempted && (pe.verified ? Pt.push(`Resume attached (${pe.fileName}).`) : pe.manualFallback && Pt.push(`Resume needs manual upload (${pe.fileName}).`));
    }
    let Ut = null;
    if (!(Se != null && Se.stoppedEarly) && !ct.has(e) && qt) {
      const H = await m(e, fe).catch(() => null);
      H != null && H.ok && ((b = H.sections) == null ? void 0 : b.length) > 0 && (Ut = H, Se = {
        ...Se,
        stoppedEarly: !!(Se != null && Se.stoppedEarly || (O = H.summary) != null && O.stoppedEarly),
        repeatableEntriesAdded: Number(((ee = H.summary) == null ? void 0 : ee.entriesAdded) || 0),
        repeatableEntriesFilled: Number(((z = H.summary) == null ? void 0 : z.entriesFilled) || 0),
        repeatableEntriesFailed: Number(((Re = H.summary) == null ? void 0 : Re.entriesFailed) || 0)
      });
    }
    const zt = Array.from(
      /* @__PURE__ */ new Set([...de.processedStepFingerprints || [], ...Ke ? [Ke] : []])
    ).slice(-30), Jt = zt.length, Tr = !!(Se != null && Se.stoppedEarly || ct.has(e)), Er = !!((xe = q == null ? void 0 : q.stepInfo) != null && xe.hasSubmitControl) && !((nt = q == null ? void 0 : q.stepInfo) != null && nt.hasNextControl), Xt = Lt.some(
      (H) => (H == null ? void 0 : H.outcome) === "failed_verification" || (H == null ? void 0 : H.outcome) === "manual_action_required"
    );
    let ot = ie.WAITING_TRANSITION, it = !0;
    return Tr ? (ot = ie.PAUSED, it = !1) : Er ? (ot = Xt ? ie.WAITING_USER_INPUT : ie.COMPLETED, it = !1) : Xt ? (ot = ie.WAITING_USER_INPUT, it = !0) : Jt >= Ki && (ot = ie.WAITING_USER_INPUT, it = !1), de = await Fe(
      e,
      {
        detection: q,
        fieldsCount: q.fields.length,
        currentStepKey: Ke,
        processedStepFingerprints: zt,
        stepCount: Jt,
        fillResults: Lt,
        aiAnswers: Xe,
        lastSummary: Se,
        repeatableSummary: Ut,
        docNotices: Pt,
        lifecycleState: ot,
        autoContinue: it,
        error: ""
      },
      { chromeApi: u }
    ), { ok: !0, session: de, results: Lt, summary: Se, repeatableSummary: Ut };
  } catch (J) {
    const Ie = String((J == null ? void 0 : J.message) || "Unexpected error during autofill.");
    return { ok: !1, session: await Fe(
      e,
      {
        lifecycleState: ie.FAILED,
        autoContinue: !1,
        error: Ie
      },
      { chromeApi: u }
    ), error: Ie };
  } finally {
    wt.delete(e), ct.delete(e);
  }
}
async function zi({ tabId: e, url: t = "", detection: r = null }, n = {}) {
  var c, u, d;
  const a = Ve(n.chromeApi);
  if (!Number.isInteger(e) || e <= 0 || wt.has(e))
    return { continued: !1, reason: "locked_or_invalid" };
  const i = await Yt(e, { expectedUrl: t, chromeApi: a });
  if (!i || !i.autoContinue)
    return { continued: !1, reason: "no_active_session" };
  if (!(/* @__PURE__ */ new Set([
    ie.WAITING_TRANSITION,
    ie.WAITING_USER_INPUT
  ])).has(i.lifecycleState))
    return { continued: !1, reason: "state_not_continuable" };
  const f = ((c = r == null ? void 0 : r.stepInfo) == null ? void 0 : c.stepFingerprint) || "";
  if (!f)
    return { continued: !1, reason: "missing_fingerprint" };
  if ((i.processedStepFingerprints || []).includes(f))
    return { continued: !1, reason: "already_processed_step" };
  if ((i.stepCount || 0) >= Ki)
    return { continued: !1, reason: "max_steps_reached" };
  if ((u = r == null ? void 0 : r.stepInfo) != null && u.captchaDetected)
    return await Fe(
      e,
      {
        detection: r,
        currentStepKey: f,
        lifecycleState: ie.WAITING_USER_INPUT
      },
      { chromeApi: a }
    ), { continued: !1, reason: "captcha_detected" };
  if (!((d = r == null ? void 0 : r.fields) != null && d.length))
    return { continued: !1, reason: "no_fields_yet" };
  await Fe(
    e,
    {
      lifecycleState: ie.DETECTING_NEXT,
      currentStepKey: f,
      detection: r,
      url: t || i.url
    },
    { chromeApi: a }
  ), await (n.waitFn || ((y) => new Promise((m) => setTimeout(m, y))))(yd);
  const p = await Yt(e, { expectedUrl: t, chromeApi: a });
  if (!p || !p.autoContinue || wt.has(e))
    return { continued: !1, reason: "cancelled_during_wait" };
  const o = await Hi(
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
async function oa({ taskId: e, kind: t = "cta_retry", targetTabId: r = null } = {}) {
  var c, u, d, y, m, _, T, C, N, h, A, k, D, G, R;
  if (!e || bu(e)) return;
  const n = await ze(e).catch(() => null);
  if (!n || n.workflow !== he.AUTO_APPLY || n.status === M.STOPPED || n.status === M.PAUSED || n.status === M.SUBMITTED || n.status === M.COMPLETED || n.status === M.FAILED) {
    await we(e).catch(() => {
    });
    const g = Number.isInteger(r) ? r : n == null ? void 0 : n.tabId;
    Number.isInteger(g) && g > 0 && chrome.tabs.sendMessage(g, { type: U.AGENT_STOP_CTA_WATCH }).catch(() => {
    });
    return;
  }
  const a = Number.isInteger(r) && r > 0 ? r : n.tabId;
  if (!Number.isInteger(a) || a <= 0) return;
  const i = n.stage === S.WAITING_FOR_LOGIN || n.stage === S.WAITING_FOR_OTP || n.stage === S.WAITING_FOR_CAPTCHA, l = n.stage === S.MONITORING_PAGE || n.stage === S.SEARCHING_CTA || ((u = (c = n.recovery) == null ? void 0 : c.ctaRetry) == null ? void 0 : u.phase) === "monitoring" || ((y = (d = n.recovery) == null ? void 0 : d.ctaRetry) == null ? void 0 : y.phase) === "retrying";
  if (t === "blocker_watch" || i) {
    const g = await chrome.tabs.sendMessage(a, { type: U.AGENT_INSPECT_PAGE, targetJob: n.jobContext }).catch(() => null);
    if (!(g != null && g.ok)) {
      await $e(e, 3e4, { kind: "blocker_watch" }).catch(() => {
      });
      return;
    }
    if (g.captchaDetected || g.otpRequired || g.loginRequired) {
      await $e(e, 3e4, { kind: "blocker_watch" }).catch(() => {
      });
      return;
    }
  } else if (!l)
    return;
  const [f, s, p] = await Promise.all([
    ur().catch(() => null),
    lr().catch(() => null),
    jr({ userId: n.userId }).catch(() => ({}))
  ]), o = !!n.allowAiAnswers && Fr(p);
  await we(e).catch(() => {
  }), Bt({
    userId: n.userId,
    taskId: n.taskId,
    parentTaskId: n.parentTaskId || null,
    mode: n.mode || ue.AUTONOMOUS,
    portalId: n.portalId || "",
    portalName: n.portalName || "",
    existingTabId: a,
    existingSession: {
      id: n.taskId,
      taskId: n.taskId,
      userId: n.userId,
      tabId: a,
      childTabIds: ((m = n.recovery) == null ? void 0 : m.childTabIds) || [],
      mode: n.mode || ue.AUTONOMOUS,
      portalId: n.portalId || "",
      portalName: n.portalName || "",
      job: n.jobContext || {},
      currentUrl: ((_ = n.recovery) == null ? void 0 : _.lastUrl) || ((T = n.jobContext) == null ? void 0 : T.url) || "",
      stepCount: ((C = n.progress) == null ? void 0 : C.stepsCompleted) || 0,
      entryHops: ((N = n.recovery) == null ? void 0 : N.entryHops) || 0,
      filledTotal: ((h = n.progress) == null ? void 0 : h.filledCount) || 0,
      clickedNextFingerprints: ((A = n.recovery) == null ? void 0 : A.clickedNextFingerprints) || [],
      actionSignatures: ((k = n.recovery) == null ? void 0 : k.actionSignatures) || [],
      ctaRetry: ((D = n.recovery) == null ? void 0 : D.ctaRetry) || null,
      completedSteps: [],
      filledValues: [],
      aiDecisions: n.aiDecisions || [],
      manualItems: n.manualItems || []
    },
    profile: f != null && f.ok && ((G = f.data) == null ? void 0 : G.profile) || null,
    resume: s != null && s.ok && ((R = s.data) == null ? void 0 : R.resume) || null,
    allowAiAnswers: o,
    syncBackend: !0,
    startFromMonitor: l && !i
  }).catch(() => {
  });
}
var to, ro;
(ro = (to = chrome.alarms) == null ? void 0 : to.onAlarm) != null && ro.addListener && chrome.alarms.onAlarm.addListener((e) => {
  const t = iu((e == null ? void 0 : e.name) || "");
  t != null && t.taskId && oa({ taskId: t.taskId, kind: t.kind }).catch(() => {
  });
});
const sr = /* @__PURE__ */ new Map();
function ia() {
  ns(), Ys(), hd().catch(() => {
  }), hu().catch(() => {
  });
}
async function Ji(e, t) {
  var r;
  if (!(!Number.isInteger(e) || e <= 0 || !/^https?:\/\//i.test(t || "")) && !ql(t).skipFormScan)
    try {
      let n = "";
      try {
        n = `${new URL(t).origin}/*`;
      } catch {
        return;
      }
      if ((r = chrome.permissions) != null && r.contains && !await chrome.permissions.contains({ origins: [n] }))
        return;
      const a = await tt(e);
      if (!(a != null && a.ok)) return;
      const i = await chrome.tabs.sendMessage(e, {
        type: U.DETECTION_SCAN
      });
      i != null && i.ok && (await Vr(e, {
        url: t,
        detection: i
      }).catch(() => {
      }), await zi({ tabId: e, url: t, detection: i }).catch(() => {
      }));
    } catch {
    }
}
ia();
chrome.runtime.onInstalled.addListener((e) => {
  ia(), console.info(`[${Zi}] Service worker installed (reason: ${e.reason}).`);
});
var no;
(no = chrome.runtime.onStartup) != null && no.addListener && chrome.runtime.onStartup.addListener(() => {
  ia();
});
function Ft(e) {
  if ((e == null ? void 0 : e.id) !== chrome.runtime.id) return !1;
  if (!(e != null && e.tab)) return !0;
  const t = chrome.runtime.getURL(""), r = String(e.url || ""), n = String(e.tab.url || r);
  return r.startsWith(t) && n.startsWith(t);
}
function Ot(e) {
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
var ao, oo;
(oo = (ao = chrome.tabs) == null ? void 0 : ao.onActivated) != null && oo.addListener && chrome.tabs.onActivated.addListener((e) => {
  var t;
  Number.isInteger(e == null ? void 0 : e.tabId) && ((t = chrome.tabs) != null && t.get && chrome.tabs.get(e.tabId).then((r) => {
    (r == null ? void 0 : r.status) === "complete" && /^https?:\/\//i.test(r.url || "") && Ji(r.id, r.url).catch(() => {
    });
  }).catch(() => {
  }), Ot({
    changeKind: "activated",
    tabId: e.tabId,
    windowId: e.windowId ?? null
  }));
});
var io, so;
(so = (io = chrome.tabs) == null ? void 0 : io.onUpdated) != null && so.addListener && chrome.tabs.onUpdated.addListener((e, t, r) => {
  if (Number.isInteger(e) && (t.url || t.status === "complete")) {
    const n = t.url || (r == null ? void 0 : r.url) || "";
    t.url && Vr(e, { url: n }).catch(() => {
    }), t.status === "complete" && /^https?:\/\//i.test(n) && (Ji(e, n).catch(() => {
    }), ta(e).then((a) => {
      if (!(!a || a.workflow !== he.AUTO_APPLY)) {
        if (a.status === M.WAITING && a.pauseReason === "awaiting_user_submission") {
          Di({
            taskId: a.taskId,
            tabId: e,
            userId: a.userId
          }, { syncBackend: !0 }).catch(() => {
          });
          return;
        }
        a.status === M.WAITING && (a.stage === S.WAITING_FOR_LOGIN || a.stage === S.WAITING_FOR_OTP || a.stage === S.WAITING_FOR_CAPTCHA) && oa({
          taskId: a.taskId,
          kind: "blocker_watch",
          targetTabId: e
        }).catch(() => {
        });
      }
    }).catch(() => {
    })), Ot({
      changeKind: t.url ? "url_changed" : "reloaded",
      tabId: e,
      windowId: (r == null ? void 0 : r.windowId) ?? null,
      url: n || void 0,
      status: t.status || void 0
    });
  }
});
var co, lo;
(lo = (co = chrome.tabs) == null ? void 0 : co.onCreated) != null && lo.addListener && chrome.tabs.onCreated.addListener((e) => {
  Number.isInteger(e == null ? void 0 : e.id) && Number.isInteger(e == null ? void 0 : e.openerTabId) && (fc(e.id, e.openerTabId).catch(() => {
  }), ta(e.openerTabId).then((t) => {
    t && t.workflow === he.AUTO_APPLY && (t.status === M.RUNNING || t.status === M.WAITING) && Ti(t.taskId, e.id).catch(() => {
    });
  }).catch(() => {
  }));
});
var uo, fo;
(fo = (uo = chrome.tabs) == null ? void 0 : uo.onRemoved) != null && fo.addListener && chrome.tabs.onRemoved.addListener((e) => {
  tc(e).catch(() => {
  }), pc(e).catch(() => {
  }), Wi(e).catch(() => {
  }), ta(e).then((t) => {
    t && (t.status === M.RUNNING || t.status === M.WAITING) && (we(t.taskId).catch(() => {
    }), Ei(t.taskId, {
      reason: "Application tab was closed. Click Open or Resume to continue this job.",
      syncBackend: !0
    }).catch(() => {
    }));
  }).catch(() => {
  }), Ot({
    changeKind: "removed",
    tabId: e
  });
});
var po, bo;
(bo = (po = chrome.windows) == null ? void 0 : po.onFocusChanged) != null && bo.addListener && chrome.windows.onFocusChanged.addListener((e) => {
  !Number.isInteger(e) || e < 0 || Ot({
    changeKind: "activated",
    tabId: null,
    windowId: e
  });
});
var yo, mo;
(mo = (yo = chrome.permissions) == null ? void 0 : yo.onAdded) != null && mo.addListener && chrome.permissions.onAdded.addListener(() => {
  Ot({
    changeKind: "permission_granted",
    tabId: null
  });
});
var go, _o;
(_o = (go = chrome.permissions) == null ? void 0 : go.onRemoved) != null && _o.addListener && chrome.permissions.onRemoved.addListener(() => {
  Ot({
    changeKind: "permission_revoked",
    tabId: null
  });
});
chrome.runtime.onMessage.addListener((e, t, r) => {
  var n, a, i, l, f, s, p;
  if ((e == null ? void 0 : e.type) === U.GOOGLE_SIGN_IN)
    return Ft(t) ? (Ds().then((o) => {
      r(o);
    }).catch((o) => {
      const c = String((o == null ? void 0 : o.message) || "").trim();
      r({
        ok: !1,
        error: c ? `Unexpected error during Google sign-in: ${c}` : "An unexpected error occurred during Google sign-in."
      });
    }), !0) : (r({
      ok: !1,
      error: "Google Sign-In request was rejected (untrusted extension context)."
    }), !1);
  if ((e == null ? void 0 : e.type) === U.AGENT_DOM_SIGNAL && (t == null ? void 0 : t.id) === chrome.runtime.id && Number.isInteger((n = t == null ? void 0 : t.tab) == null ? void 0 : n.id) && (e != null && e.taskId))
    return oa({
      taskId: String(e.taskId),
      targetTabId: t.tab.id
    }).catch(() => {
    }), r({ ok: !0 }), !1;
  if ((e == null ? void 0 : e.type) === U.CONTENT_NAV_CHANGED && (t == null ? void 0 : t.id) === chrome.runtime.id && Number.isInteger((a = t == null ? void 0 : t.tab) == null ? void 0 : a.id)) {
    const o = t.tab.id, c = typeof e.url == "string" ? e.url : t.tab.url || "";
    return Vr(o, { url: c }).catch(() => {
    }), Ot({
      changeKind: "spa_nav",
      tabId: o,
      windowId: t.tab.windowId ?? null,
      url: c || void 0
    }), r({ ok: !0 }), !1;
  }
  if ((e == null ? void 0 : e.type) === U.DETECTION_UPDATED && (t == null ? void 0 : t.id) === chrome.runtime.id && Number.isInteger((i = t == null ? void 0 : t.tab) == null ? void 0 : i.id)) {
    const o = t.tab.id, c = typeof e.tabUrl == "string" ? e.tabUrl : t.tab.url || "";
    return (l = e.result) != null && l.ok && (Vr(o, {
      url: c,
      detection: e.result,
      ...e.transitionDetected ? { fillResults: [], aiAnswers: [], lastSummary: null } : {}
    }).catch(() => {
    }), zi({
      tabId: o,
      url: c,
      detection: e.result
    }).catch(() => {
    })), !1;
  }
  if (!Ft(t))
    return !1;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_START) {
    const o = e == null ? void 0 : e.tabId;
    return !Number.isInteger(o) || o <= 0 ? (r({ ok: !1, error: "Valid tabId is required." }), !1) : (se().then((c) => {
      var d, y;
      const u = ((d = c == null ? void 0 : c.user) == null ? void 0 : d.id) || ((y = c == null ? void 0 : c.user) == null ? void 0 : y._id) || "";
      return u ? Hi({
        tabId: o,
        userId: u,
        url: e.url || "",
        jobContext: e.jobContext || null,
        jobContextId: e.jobContextId || null,
        allowAiAnswers: !!e.allowAiAnswers,
        isContinuation: !!e.isContinuation
      }) : (r({ ok: !1, status: 401, error: "Please sign in to continue." }), null);
    }).then((c) => {
      c !== null && r(c);
    }).catch(() => r({ ok: !1, error: "Background fill session failed." })), !0);
  }
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_GET)
    return se().then((o) => {
      var u, d;
      const c = ((u = o == null ? void 0 : o.user) == null ? void 0 : u.id) || ((d = o == null ? void 0 : o.user) == null ? void 0 : d._id) || "";
      return Yt(e == null ? void 0 : e.tabId, { expectedUrl: (e == null ? void 0 : e.url) || "", userId: c });
    }).then((o) => r({ ok: !0, session: o })).catch(() => r({ ok: !1, session: null })), !0;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_LIST)
    return se().then((o) => {
      var u, d;
      const c = ((u = o == null ? void 0 : o.user) == null ? void 0 : u.id) || ((d = o == null ? void 0 : o.user) == null ? void 0 : d._id) || "";
      return _d({ userId: c });
    }).then((o) => r({ ok: !0, sessions: o })).catch(() => r({ ok: !0, sessions: [] })), !0;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_STOP)
    return se().then((o) => {
      var u, d;
      const c = ((u = o == null ? void 0 : o.user) == null ? void 0 : u.id) || ((d = o == null ? void 0 : o.user) == null ? void 0 : d._id) || "";
      return Sd(e == null ? void 0 : e.tabId, { userId: c });
    }).then((o) => r({ ok: !0, session: o })).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_UPDATE)
    return se().then((o) => {
      var u, d;
      const c = ((u = o == null ? void 0 : o.user) == null ? void 0 : u.id) || ((d = o == null ? void 0 : o.user) == null ? void 0 : d._id) || "";
      return c ? Fe(e == null ? void 0 : e.tabId, { ...(e == null ? void 0 : e.patch) || {}, userId: c }) : (r({ ok: !1, status: 401 }), null);
    }).then((o) => {
      o !== null && r({ ok: !0, session: o });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.FILL_SESSION_CLEAR)
    return se().then(async (o) => {
      var d, y;
      const c = ((d = o == null ? void 0 : o.user) == null ? void 0 : d.id) || ((y = o == null ? void 0 : o.user) == null ? void 0 : y._id) || "";
      if (!c) {
        r({ ok: !1, status: 401 });
        return;
      }
      await Yt(e == null ? void 0 : e.tabId, { userId: c }) && await Wi(e == null ? void 0 : e.tabId), r({ ok: !0 });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_LIST)
    return se().then(async (o) => {
      var y, m;
      const c = ((y = o == null ? void 0 : o.user) == null ? void 0 : y.id) || ((m = o == null ? void 0 : o.user) == null ? void 0 : m._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue.", tasks: [] });
        return;
      }
      const u = (e == null ? void 0 : e.activeOnly) !== !1;
      u && await gu({ userId: c, workflow: he.AUTO_APPLY });
      const d = await qr({
        userId: c,
        workflow: he.AUTO_APPLY,
        status: e.status || "",
        activeOnly: u
      });
      r({ ok: !0, tasks: d });
    }).catch(() => r({ ok: !0, tasks: [] })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_START_ASSISTED)
    return se().then(async (o) => {
      var C, N, h, A, k;
      const c = ((C = o == null ? void 0 : o.user) == null ? void 0 : C.id) || ((N = o == null ? void 0 : o.user) == null ? void 0 : N._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = Number.isInteger(e.tabId) ? e.tabId : null;
      if (!u && !((h = e.job) != null && h.url)) {
        r({ ok: !1, error: "Open a job page tab first." });
        return;
      }
      const [d, y, m] = await Promise.all([
        e.profile ? Promise.resolve({ ok: !0, data: { profile: e.profile } }) : ur(),
        e.resume ? Promise.resolve({ ok: !0, data: { resume: e.resume } }) : lr(),
        jr({ userId: c })
      ]);
      if ((d == null ? void 0 : d.status) === 401 || (y == null ? void 0 : y.status) === 401) {
        r({ ok: !1, status: 401, error: "Your session expired. Please sign in again." });
        return;
      }
      const _ = !!e.allowAiAnswers && Fr(m), T = e.taskId || `assisted_${u || "tab"}_${Date.now()}`;
      r({ ok: !0, taskId: T, started: !0 }), Bt({
        userId: c,
        taskId: T,
        mode: ue.ASSISTED,
        existingTabId: u,
        job: e.job || {},
        profile: d != null && d.ok && ((A = d.data) == null ? void 0 : A.profile) || null,
        resume: y != null && y.ok && ((k = y.data) == null ? void 0 : k.resume) || null,
        allowAiAnswers: _,
        syncBackend: !0
      }).catch(() => {
      });
    }).catch(() => r({ ok: !1, error: "Could not start Assisted Apply." })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_START_AUTONOMOUS)
    return se().then(async (o) => {
      var N, h, A, k, D, G;
      const c = ((N = o == null ? void 0 : o.user) == null ? void 0 : N.id) || ((h = o == null ? void 0 : o.user) == null ? void 0 : h._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = Array.isArray(e.selectedPortalIds) ? e.selectedPortalIds : [];
      if (u.length === 0 && !((A = e.job) != null && A.url) && !Number.isInteger(e.listingTabId)) {
        r({ ok: !1, error: "Select at least one portal." });
        return;
      }
      const [d, y, m] = await Promise.all([
        e.profile ? Promise.resolve({ ok: !0, data: { profile: e.profile } }) : ur(),
        e.resume ? Promise.resolve({ ok: !0, data: { resume: e.resume } }) : lr(),
        jr({ userId: c })
      ]);
      if ((d == null ? void 0 : d.status) === 401 || (y == null ? void 0 : y.status) === 401) {
        r({ ok: !1, status: 401, error: "Your session expired. Please sign in again." });
        return;
      }
      const _ = d != null && d.ok && ((k = d.data) == null ? void 0 : k.profile) || null, T = y != null && y.ok && ((D = y.data) == null ? void 0 : D.resume) || null, C = !!e.allowAiAnswers && Fr(m);
      if (Number.isInteger(e.listingTabId) && e.listingTabId > 0) {
        r({ ok: !0, started: !0, multiJob: !0 }), Xu({
          userId: c,
          listingTabId: e.listingTabId,
          listingUrl: e.listingUrl || "",
          applicationLimit: e.unlimited ? null : e.applicationLimit,
          unlimited: !!e.unlimited,
          profile: _,
          resume: T,
          allowAiAnswers: C,
          syncBackend: !0
        }).catch(() => {
        });
        return;
      }
      if ((G = e.job) != null && G.url && u.length === 0) {
        const R = e.taskId || `auto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        r({ ok: !0, taskId: R, started: !0 }), Bt({
          userId: c,
          taskId: R,
          mode: ue.AUTONOMOUS,
          job: e.job,
          profile: _,
          resume: T,
          allowAiAnswers: C,
          syncBackend: !0,
          removeCompletedOnSubmit: !0
        }).catch(() => {
        });
        return;
      }
      r({ ok: !0, started: !0 }), za({
        userId: c,
        selectedPortalIds: u,
        applicationLimit: e.unlimited ? null : e.applicationLimit,
        unlimited: !!e.unlimited,
        profile: _,
        resume: T,
        allowAiAnswers: C,
        syncBackend: !0
      }).catch(() => {
      });
    }).catch(() => r({ ok: !1, error: "Could not start Autonomous Apply." })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_PAUSE)
    return se().then(async (o) => {
      var y, m;
      const c = ((y = o == null ? void 0 : o.user) == null ? void 0 : y.id) || ((m = o == null ? void 0 : o.user) == null ? void 0 : m._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = await ze(e == null ? void 0 : e.taskId, { userId: c });
      if (!u || u.workflow !== he.AUTO_APPLY) {
        r({ ok: !1, error: "Auto Apply task not found." });
        return;
      }
      const d = await Ei(e.taskId, {
        userId: c,
        reason: (e == null ? void 0 : e.reason) || "Paused by user.",
        syncBackend: !0
      });
      r({ ok: !!d, task: d });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_STOP)
    return se().then(async (o) => {
      var m, _;
      const c = ((m = o == null ? void 0 : o.user) == null ? void 0 : m.id) || ((_ = o == null ? void 0 : o.user) == null ? void 0 : _._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = await ze(e == null ? void 0 : e.taskId, { userId: c });
      if (!u || u.workflow !== he.AUTO_APPLY) {
        r({ ok: !1, error: "Auto Apply task not found." });
        return;
      }
      const d = await mn(e.taskId, {
        userId: c,
        reason: (e == null ? void 0 : e.reason) || "Stopped by user.",
        syncBackend: !0,
        removeOnStop: !0
      }), y = await qr({ userId: c, workflow: he.AUTO_APPLY });
      for (const T of y)
        T.parentTaskId === e.taskId && await mn(T.taskId, {
          userId: c,
          reason: "Stopped with parent task.",
          syncBackend: !0,
          removeOnStop: !0
        }).catch(() => {
        });
      r({ ok: !!d, task: d });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_DELETE)
    return se().then(async (o) => {
      var d, y;
      const c = ((d = o == null ? void 0 : o.user) == null ? void 0 : d.id) || ((y = o == null ? void 0 : o.user) == null ? void 0 : y._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = await ze(e == null ? void 0 : e.taskId, { userId: c });
      if (!u || u.workflow !== he.AUTO_APPLY) {
        r({ ok: !1, error: "Auto Apply task not found." });
        return;
      }
      await mn(e.taskId, {
        userId: c,
        reason: "Removed by user.",
        syncBackend: !0,
        removeOnStop: !0
      }), r({ ok: !0 });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_STOP_ALL)
    return se().then(async (o) => {
      var d, y;
      const c = ((d = o == null ? void 0 : o.user) == null ? void 0 : d.id) || ((y = o == null ? void 0 : o.user) == null ? void 0 : y._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = await _u({
        userId: c,
        workflow: he.AUTO_APPLY,
        syncBackend: !0,
        removeOnStop: !0
      });
      r({ ok: !0, stoppedCount: u.stoppedCount });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_RESUME) {
    const o = e == null ? void 0 : e.taskId;
    return se().then(async (c) => {
      var h, A, k, D, G, R, g, w, F, v, L, B, I, j, P, x, b, O, ee, z;
      const u = ((h = c == null ? void 0 : c.user) == null ? void 0 : h.id) || ((A = c == null ? void 0 : c.user) == null ? void 0 : A._id) || "";
      if (!u) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const d = await ze(o, { userId: u });
      if (!d || d.workflow !== he.AUTO_APPLY) {
        r({ ok: !1, error: "Task not found." });
        return;
      }
      mu(o);
      const [y, m, _] = await Promise.all([
        ur(),
        lr(),
        jr({ userId: u })
      ]);
      if ((y == null ? void 0 : y.status) === 401 || (m == null ? void 0 : m.status) === 401) {
        r({ ok: !1, status: 401, error: "Your session expired. Please sign in again." });
        return;
      }
      const T = y != null && y.ok && ((k = y.data) == null ? void 0 : k.profile) || null, C = m != null && m.ok && ((D = m.data) == null ? void 0 : D.resume) || null, N = !!d.allowAiAnswers && Fr(_);
      if (d.taskId.startsWith("auto_run_")) {
        r({ ok: !0, resumed: !0, taskId: o, kind: "multi_portal" }), za({
          userId: u,
          selectedPortalIds: d.selectedPortalIds || [],
          applicationLimit: (G = d.progress) != null && G.unlimited ? null : (R = d.progress) == null ? void 0 : R.targetLimit,
          unlimited: !!((g = d.progress) != null && g.unlimited),
          profile: T,
          resume: C,
          allowAiAnswers: N,
          syncBackend: !0,
          existingParentTask: d
        }).catch(() => {
        });
        return;
      }
      if (d.taskId.startsWith("portal_") && d.portalId) {
        const Re = await xi(u), xe = Gi(d.portalId, Re);
        if (!xe) {
          r({ ok: !1, error: "Portal configuration not found." });
          return;
        }
        const { query: nt, location: J } = vi(T, C), Ie = new Set(((w = d.recovery) == null ? void 0 : w.processedJobUrls) || []);
        r({ ok: !0, resumed: !0, taskId: o, kind: "portal_worker" }), Bi({
          parentTaskId: d.parentTaskId || d.taskId,
          portal: xe,
          userId: u,
          query: nt,
          location: J,
          applicationLimit: (F = d.progress) != null && F.unlimited ? null : (v = d.progress) == null ? void 0 : v.targetLimit,
          unlimited: !!((L = d.progress) != null && L.unlimited),
          profile: T,
          resume: C,
          allowAiAnswers: N,
          seenJobUrls: Ie,
          sessionStartMs: Date.parse(d.createdAt || "") || Date.now(),
          syncBackend: !0,
          existingPortalTask: d
        }).catch(() => {
        });
        return;
      }
      r({ ok: !0, resumed: !0, taskId: o, kind: "single_job" }), Bt({
        userId: u,
        taskId: d.taskId,
        parentTaskId: d.parentTaskId || null,
        mode: d.mode || ue.AUTONOMOUS,
        portalId: d.portalId || "",
        portalName: d.portalName || "",
        existingTabId: d.tabId,
        existingSession: {
          id: d.taskId,
          taskId: d.taskId,
          userId: u,
          tabId: d.tabId,
          mode: d.mode || ue.AUTONOMOUS,
          portalId: d.portalId || "",
          portalName: d.portalName || "",
          job: d.jobContext || {},
          currentUrl: ((B = d.recovery) == null ? void 0 : B.lastUrl) || ((I = d.jobContext) == null ? void 0 : I.url) || "",
          stepCount: ((j = d.progress) == null ? void 0 : j.stepsCompleted) || 0,
          entryHops: ((P = d.recovery) == null ? void 0 : P.entryHops) || 0,
          filledTotal: ((x = d.progress) == null ? void 0 : x.filledCount) || 0,
          clickedNextFingerprints: ((b = d.recovery) == null ? void 0 : b.clickedNextFingerprints) || [],
          actionSignatures: ((O = d.recovery) == null ? void 0 : O.actionSignatures) || [],
          childTabIds: ((ee = d.recovery) == null ? void 0 : ee.childTabIds) || [],
          ctaRetry: ((z = d.recovery) == null ? void 0 : z.ctaRetry) || null,
          completedSteps: [],
          filledValues: [],
          aiDecisions: d.aiDecisions || [],
          manualItems: d.manualItems || []
        },
        profile: T,
        resume: C,
        allowAiAnswers: N,
        syncBackend: !0
      }).catch(() => {
      });
    }).catch(() => r({ ok: !1, error: "Could not resume task." })), !0;
  }
  if ((e == null ? void 0 : e.type) === U.TASK_CHECK_SUBMISSION)
    return se().then(async (o) => {
      var y, m;
      const c = ((y = o == null ? void 0 : o.user) == null ? void 0 : y.id) || ((m = o == null ? void 0 : o.user) == null ? void 0 : m._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, confirmed: !1 });
        return;
      }
      const u = await ze(e == null ? void 0 : e.taskId, { userId: c });
      if (!u || u.workflow !== he.AUTO_APPLY) {
        r({ ok: !1, confirmed: !1 });
        return;
      }
      const d = await Di(
        { taskId: u.taskId, tabId: (e == null ? void 0 : e.tabId) ?? u.tabId, userId: c },
        { syncBackend: !0 }
      );
      r(d);
    }).catch(() => r({ ok: !1, confirmed: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.TASK_REGISTER || (e == null ? void 0 : e.type) === U.TASK_UPDATE)
    return se().then(async (o) => {
      var d, y;
      const c = ((d = o == null ? void 0 : o.user) == null ? void 0 : d.id) || ((y = o == null ? void 0 : o.user) == null ? void 0 : y._id) || "";
      if (!c) {
        r({ ok: !1, status: 401 });
        return;
      }
      const u = await Nt(
        { ...(e == null ? void 0 : e.task) || {}, userId: c },
        { syncBackend: !!(e != null && e.syncBackend) }
      );
      r({ ok: !!u, task: u });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === U.PING)
    return r({ ok: !0, source: "background" }), !1;
  if ((e == null ? void 0 : e.type) === U.GMAIL_STATUS)
    return se().then(async (o) => {
      var d, y, m, _, T, C;
      const c = ((d = o == null ? void 0 : o.user) == null ? void 0 : d.id) || ((y = o == null ? void 0 : o.user) == null ? void 0 : y._id) || "", u = await Or();
      if (u != null && u.ok) {
        r({
          ok: !0,
          connected: !!((m = u.data) != null && m.connected),
          scope: ((_ = u.data) == null ? void 0 : _.scope) || null,
          connectedAt: ((T = u.data) == null ? void 0 : T.connectedAt) || null,
          needsReconnect: !!((C = u.data) != null && C.needsReconnect),
          mode: "server"
        });
        return;
      }
      if ((u == null ? void 0 : u.status) === 404) {
        r({ ok: !0, ...Na(c), mode: "local" });
        return;
      }
      r({ ok: !0, ...Na(c), mode: "local" });
    }).catch(() => r({ ok: !0, connected: !1, expiresAt: null, scope: null })), !0;
  if ((e == null ? void 0 : e.type) === U.GMAIL_CONNECT)
    return Ft(t) ? (se().then(async (o) => {
      var y, m, _;
      const c = ((y = o == null ? void 0 : o.user) == null ? void 0 : y.id) || ((m = o == null ? void 0 : o.user) == null ? void 0 : m._id) || "", u = await Or();
      if (u != null && u.ok) {
        if ((_ = u.data) != null && _.connected && !(e != null && e.forceConsent)) {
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
        const T = await $s();
        if (T.ok) {
          r(T);
          return;
        }
        if (T.status !== 404) {
          r({
            ok: !1,
            code: T.code,
            error: T.error
          });
          return;
        }
      }
      const d = await Lr({
        userId: c,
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
    return se().then(async (o) => {
      var u, d;
      const c = ((u = o == null ? void 0 : o.user) == null ? void 0 : u.id) || ((d = o == null ? void 0 : o.user) == null ? void 0 : d._id) || "";
      return await ps().catch(() => {
      }), js(c);
    }).then((o) => r(o)).catch(() => {
      kr(), r({ ok: !0, connected: !1 });
    }), !0;
  if ((e == null ? void 0 : e.type) === U.AUTO_EMAIL_STATUS)
    return se().then((o) => {
      var d, y;
      const c = ((d = o == null ? void 0 : o.user) == null ? void 0 : d.id) || ((y = o == null ? void 0 : o.user) == null ? void 0 : y._id) || "", u = c && sr.get(c) || null;
      r({ ok: !0, sending: !!u, sendProgress: (u == null ? void 0 : u.progress) || null });
    }).catch(() => r({ ok: !0, sending: !1, sendProgress: null })), !0;
  if ((e == null ? void 0 : e.type) === U.GMAIL_SEND_BATCH) {
    if (!Ft(t))
      return r({ ok: !1, error: "Email batch request was rejected." }), !1;
    const o = Array.isArray(e == null ? void 0 : e.targetIds) ? e.targetIds : [];
    return se().then(async (c) => {
      var C, N;
      const u = ((C = c == null ? void 0 : c.user) == null ? void 0 : C.id) || ((N = c == null ? void 0 : c.user) == null ? void 0 : N._id) || "";
      if (!u) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const d = await eo(u), y = Array.isArray(e == null ? void 0 : e.queue) && e.queue.length > 0 ? e.queue : (d == null ? void 0 : d.queue) || [], m = Array.isArray(e == null ? void 0 : e.sentKeyHistory) ? e.sentKeyHistory : (d == null ? void 0 : d.sentKeyHistory) || [], _ = Number.isInteger(e == null ? void 0 : e.batchSentCount) ? e.batchSentCount : (d == null ? void 0 : d.batchSentCount) || 0;
      if (!o.length || !y.length) {
        r({ ok: !1, error: "No pending emails to send." });
        return;
      }
      if (sr.has(u)) {
        r({
          ok: !1,
          status: 409,
          code: "BATCH_ALREADY_RUNNING",
          error: "A bulk email batch is already running."
        });
        return;
      }
      const T = (h) => {
        try {
          const A = chrome.runtime.sendMessage({
            type: U.AUTO_EMAIL_UPDATED,
            userId: u,
            ...h
          });
          A && typeof A.catch == "function" && A.catch(() => {
          });
        } catch {
        }
      };
      sr.set(u, { progress: { current: 1, total: o.length, email: "", id: "" } }), r({ ok: !0, accepted: !0, total: o.length });
      try {
        const h = await Or(), A = async (j) => {
          var x, b;
          if (h != null && h.ok)
            return (x = h.data) != null && x.connected ? rr({
              recipientEmail: j.recipientEmail,
              subject: j.subject,
              body: j.body,
              attachResume: !!j.attachResume,
              idempotencyKey: j.idempotencyKey
            }) : {
              ok: !1,
              status: 403,
              code: (b = h.data) != null && b.needsReconnect ? "GMAIL_RECONNECT_REQUIRED" : "GMAIL_NOT_CONNECTED",
              needsReauth: !0,
              error: "Gmail is not connected yet. Click Connect Gmail once before sending."
            };
          const P = await Lr({ userId: u, allowInteractive: !1 });
          return !P.ok || !P.accessToken ? {
            ok: !1,
            status: 403,
            code: P.code || "GMAIL_AUTH_FAILED",
            needsReauth: !!P.needsReauth,
            error: P.error || "Gmail authorization was not completed."
          } : rr({
            recipientEmail: j.recipientEmail,
            subject: j.subject,
            body: j.body,
            gmailAccessToken: P.accessToken,
            attachResume: !!j.attachResume,
            idempotencyKey: j.idempotencyKey
          });
        };
        let k = Promise.resolve();
        const D = (j) => (k = k.then(async () => {
          const P = await eo(u), x = j(P || d || {});
          return await fd(u, x), x;
        }).catch(() => null), k), G = await ud({
          queue: y,
          targetIds: o,
          sentKeyHistory: m,
          delayMs: o.length <= 2 ? 0 : na,
          maxRateLimitRetries: Je.maxRateLimitRetries,
          baseBackoffMs: Je.baseBackoffMs,
          maxBackoffMs: Je.maxBackoffMs,
          jitterRatio: Je.jitterRatio,
          verifyBeforeRetry: async (j) => {
            const P = await Ta(j);
            return P != null && P.ok ? P.data : null;
          },
          sendOne: A,
          onProgress: (j) => {
            sr.set(u, { progress: j }), T({ sending: !0, sendProgress: j });
          },
          onItemUpdate: (j) => {
            const P = j.filter((b) => b.status === Z.SENT && b.idempotencyKey).map((b) => b.idempotencyKey), x = Array.from(/* @__PURE__ */ new Set([...m, ...P])).slice(-250);
            D((b) => ({
              ...b,
              queue: j,
              batchSentCount: Math.max(_, P.length),
              sentKeyHistory: x,
              lastBatchSuccess: null
            })), T({ sending: !0, queue: j, sentKeyHistory: x });
          }
        }), R = cd(G.queue), g = G.queue.filter((j) => j.status === Z.SENT), w = Array.from(
          /* @__PURE__ */ new Set([
            ...m,
            ...G.newlySentKeys,
            ...g.map((j) => j.idempotencyKey).filter(Boolean)
          ])
        ).slice(-250), F = Math.max(
          g.length,
          _ + G.newlySentIds.length
        ), L = R.pending.length + R.ready.length + R.generating.length + R.sending.length + R.aiFailed.length + R.failed.length + R.uncertain.length === 0 && F > 0, B = L ? { count: F, sentAt: Date.now() } : null, I = {
          queue: L ? [] : G.queue,
          batchSentCount: L ? 0 : F,
          sentKeyHistory: w,
          lastBatchSuccess: B
        };
        await D((j) => ({
          ...j,
          ...I
        })), T({
          sending: !1,
          sendProgress: null,
          queue: I.queue,
          batchSentCount: I.batchSentCount,
          sentKeyHistory: w,
          lastBatchSuccess: B,
          unauthorizedHit: G.unauthorizedHit,
          unauthorizedError: G.unauthorizedError,
          gmailAuthFailed: G.gmailAuthFailed,
          gmailAuthError: G.gmailAuthError,
          rateLimited: G.rateLimited,
          rateLimitError: G.rateLimitError,
          remainingFailedCount: R.failed.length + R.aiFailed.length,
          remainingUncertainCount: R.uncertain.length
        });
      } finally {
        sr.delete(u);
      }
    }).catch(() => r({ ok: !1, error: "Could not start email send batch." })), !0;
  }
  if ((e == null ? void 0 : e.type) === U.AUTO_EMAIL_VERIFY_UNCERTAIN) {
    if (!Ft(t))
      return r({ ok: !1, error: "Verification request was rejected." }), !1;
    const o = Array.isArray(e == null ? void 0 : e.idempotencyKeys) ? e.idempotencyKeys : [];
    return Ta(o).then((c) => r(c)).catch(() => r({ ok: !1, error: "Unable to verify delivery status right now." })), !0;
  }
  if ((e == null ? void 0 : e.type) === U.GMAIL_SEND_EMAIL) {
    if (!Ft(t))
      return r({ ok: !1, error: "Email send request was rejected." }), !1;
    const o = (e == null ? void 0 : e.payload) || {};
    return se().then(async (c) => {
      var _, T, C, N, h;
      const u = ((_ = c == null ? void 0 : c.user) == null ? void 0 : _.id) || ((T = c == null ? void 0 : c.user) == null ? void 0 : T._id) || "", d = await Or();
      if (d != null && d.ok) {
        if (!((C = d.data) != null && C.connected)) {
          r({
            ok: !1,
            status: 403,
            code: (N = d.data) != null && N.needsReconnect ? "GMAIL_RECONNECT_REQUIRED" : "GMAIL_NOT_CONNECTED",
            needsReauth: !0,
            error: (h = d.data) != null && h.needsReconnect ? "Gmail authorization expired or was revoked. Click Connect Gmail to reconnect." : "Gmail is not connected yet. Click Connect Gmail once before sending."
          });
          return;
        }
        const A = await rr({
          recipientEmail: o.recipientEmail,
          subject: o.subject,
          body: o.body,
          attachResume: !!o.attachResume,
          idempotencyKey: o.idempotencyKey
        });
        r(A);
        return;
      }
      const y = await Lr({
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
      let m = await rr({
        recipientEmail: o.recipientEmail,
        subject: o.subject,
        body: o.body,
        gmailAccessToken: y.accessToken,
        attachResume: !!o.attachResume,
        idempotencyKey: o.idempotencyKey
      });
      if (!m.ok && m.code === "GMAIL_TOKEN_EXPIRED") {
        kr(u);
        const A = await Lr({
          userId: u,
          skipCache: !0,
          allowInteractive: !1
        });
        if (A.ok && A.accessToken)
          m = await rr({
            recipientEmail: o.recipientEmail,
            subject: o.subject,
            body: o.body,
            gmailAccessToken: A.accessToken,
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
      !m.ok && (m.code === "GMAIL_AUTH_FAILED" || m.code === "GMAIL_TOKEN_EXPIRED") && kr(u), r(m);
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
    return Vs({ windowId: (e == null ? void 0 : e.windowId) ?? null }).then((o) => r(o)).catch(() => r({ ok: !1, error: "Unable to open side panel." })), !0;
  if ((e == null ? void 0 : e.type) === U.SIGN_OUT)
    return kr(), eu(), us().then((o) => r(o)).catch(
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
    }).then(() => r({ ok: !0 })).catch((c) => {
      const u = Do((c == null ? void 0 : c.message) || "");
      r({
        ok: !1,
        code: u.code,
        error: u.message
      });
    }), !0;
  }
  return !1;
});
