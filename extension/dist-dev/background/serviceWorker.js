const Xi = "Autofy", jn = "google", he = {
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
}, mo = [
  "technical",
  "programming",
  "frameworks",
  "tools",
  "databases"
], P = {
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
}, ne = Object.freeze({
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
}), ce = Object.freeze({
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
}, Qi = 3, go = Qi * 24 * 60 * 60 * 1e3, Ye = {
  ASK_FIRST: "ask_first",
  AUTO_HIGH_CONFIDENCE: "auto_high_confidence",
  AUTO_WITH_AI_ANSWERS: "auto_with_ai_answers"
}, _n = {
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
}), ht = {
  RESUME_UPLOAD: "resume_upload",
  COVER_LETTER: "cover_letter",
  EMPLOYMENT_QUESTIONS: "employment_questions",
  OPEN_ENDED_QUESTION: "open_ended_question"
}, Zi = !1, ha = "http://localhost:5000";
function es(e) {
  const t = e.trim();
  if (!t)
    return "";
  try {
    const r = new URL(t);
    return Zi && r.protocol, r.protocol !== "http:" && r.protocol !== "https:" ? ha : t.replace(/\/+$/, "");
  } catch {
    return ha;
  }
}
const fr = Object.freeze({
  apiBaseUrl: es("http://localhost:5000"),
  googleClientId: "854352469212-bvo01mdu5bhg8j902qcd32ourl8k8rld.apps.googleusercontent.com".trim()
}), Ze = "fillo_auth_session";
let Bn = null;
function Jr() {
  return typeof chrome < "u" && !!(chrome.storage && chrome.storage.local);
}
async function ts() {
  if (!(!Jr() || typeof chrome.storage.local.setAccessLevel != "function"))
    try {
      await chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
    } catch {
    }
}
async function ae() {
  if (!Jr())
    return Bn;
  const e = await chrome.storage.local.get(Ze);
  return (e == null ? void 0 : e[Ze]) || null;
}
async function _o(e) {
  const t = typeof e.accessTokenExpiresIn == "number" ? Date.now() + e.accessTokenExpiresIn * 1e3 : null, r = {
    accessToken: e.accessToken,
    refreshToken: e.refreshToken,
    accessTokenExpiresAt: t,
    refreshTokenExpiresAt: e.refreshTokenExpiresAt || null,
    user: e.user || null
  };
  return Jr() ? (await chrome.storage.local.set({ [Ze]: r }), r) : (Bn = r, r);
}
async function ho() {
  Bn = null, Jr() && await chrome.storage.local.remove(Ze);
}
const rs = 45e3, ns = 45e3, So = 45e3, as = 30 * 1e3, bn = 1500;
let Er = null;
function os(e) {
  var i, l;
  const t = (l = (i = e == null ? void 0 : e.headers) == null ? void 0 : i.get) == null ? void 0 : l.call(i, "retry-after");
  if (!t) return;
  const r = String(t).trim(), n = Number(r);
  if (Number.isFinite(n) && n > 0)
    return Math.ceil(n);
  const o = Date.parse(r);
  if (Number.isFinite(o)) {
    const f = Math.ceil((o - Date.now()) / 1e3);
    return f > 0 ? f : void 0;
  }
}
function Dr(e) {
  return new Promise((t) => setTimeout(t, e));
}
async function pr(e, {
  serviceLabel: t = "Autofy API",
  maxRetries: r = 2,
  baseDelayMs: n = 1e3,
  maxWaitMs: o = 15e3,
  sleepFn: i = Dr
} = {}) {
  let l = null;
  for (let f = 0; f <= r; f += 1) {
    const s = await e();
    if (l = s, s != null && s.ok || (s == null ? void 0 : s.status) !== 429)
      return s;
    const p = Number(s.retryAfterSeconds || 0);
    if (f === r || p > 0 && p * 1e3 > o) {
      const c = p > 0 ? ` Retry in ~${p}s.` : " Please try again shortly.", u = s.error || `${t} rate limit reached.`;
      return {
        ...s,
        service: s.service || t,
        error: u.toLowerCase().includes(t.toLowerCase()) ? `${u}${c}` : `${t}: ${u}${c}`
      };
    }
    const a = p > 0 ? Math.min(o, p * 1e3) : Math.min(o, n * Math.pow(2, f));
    await i(a);
  }
  return l;
}
async function ut(e, { method: t = "GET", body: r, accessToken: n, timeoutMs: o = rs, _retriedWakeup: i = !1 } = {}) {
  const l = String(t || "GET").toUpperCase(), f = !i && (l === "GET" || l === "HEAD"), s = new AbortController(), p = setTimeout(() => s.abort(), o), a = `${fr.apiBaseUrl}${e}`, c = {
    Accept: "application/json"
  };
  r !== void 0 && (c["Content-Type"] = "application/json"), n && (c.Authorization = `Bearer ${n}`);
  try {
    const u = await fetch(a, {
      method: l,
      headers: c,
      body: r !== void 0 ? JSON.stringify(r) : void 0,
      signal: s.signal
    }), d = u.headers.get("content-type") || "", b = u.status === 502 || u.status === 503 || u.status === 504;
    if (!d.includes("application/json"))
      return b && f ? (clearTimeout(p), await Dr(bn), ut(e, {
        method: l,
        body: r,
        accessToken: n,
        timeoutMs: o,
        _retriedWakeup: !0
      })) : b ? {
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
      return b ? {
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
      if (b && f)
        return clearTimeout(p), await Dr(bn), ut(e, {
          method: l,
          body: r,
          accessToken: n,
          timeoutMs: o,
          _retriedWakeup: !0
        });
      const h = u.status === 429 ? os(u) : void 0;
      return {
        ok: !1,
        status: u.status,
        error: (m == null ? void 0 : m.error) || `Request failed with HTTP ${u.status}.`,
        code: m == null ? void 0 : m.code,
        service: m == null ? void 0 : m.service,
        retryable: u.status === 429 || b,
        retryAfterSeconds: (m == null ? void 0 : m.retryAfterSeconds) ?? h
      };
    }
    return {
      ok: !0,
      status: u.status,
      data: m
    };
  } catch (u) {
    const d = (u == null ? void 0 : u.name) === "AbortError";
    return !d && f ? (clearTimeout(p), await Dr(bn), ut(e, {
      method: l,
      body: r,
      accessToken: n,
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
async function is({ code: e, codeVerifier: t, redirectUri: r }) {
  const n = await ut(he.AUTH_GOOGLE, {
    method: "POST",
    body: { code: e, codeVerifier: t, redirectUri: r }
  });
  return n.ok && await _o(n.data), n;
}
function ss(e) {
  return ut(he.AUTH_REFRESH, {
    method: "POST",
    body: { refreshToken: e }
  });
}
async function cs() {
  const e = await ae();
  let t = !0;
  return (e != null && e.accessToken || e != null && e.refreshToken) && (t = (await ut(he.AUTH_LOGOUT, {
    method: "POST",
    accessToken: e == null ? void 0 : e.accessToken,
    body: e != null && e.refreshToken ? { refreshToken: e.refreshToken } : {}
  })).ok), await ho(), { ok: !0, serverRevoked: t };
}
async function ls(e) {
  return Er || (Er = (async () => {
    const t = await ss(e);
    return t.ok ? (await _o(t.data), { ok: !0, accessToken: t.data.accessToken }) : t.status === 401 || t.status === 403 ? (await ho(), {
      ok: !1,
      status: t.status,
      error: "Your session expired. Please sign in again."
    }) : {
      ok: !1,
      status: t.status,
      error: t.error || "Unable to refresh session."
    };
  })().finally(() => {
    Er = null;
  })), Er;
}
async function jr({ forceRefresh: e = !1 } = {}) {
  const t = await ae();
  if (!(t != null && t.refreshToken))
    return { ok: !1, error: "Please sign in to continue." };
  const r = Date.now();
  return !e && !!t.accessToken && (!t.accessTokenExpiresAt || t.accessTokenExpiresAt - r > as) ? { ok: !0, accessToken: t.accessToken } : ls(t.refreshToken);
}
async function Ue(e, t = {}) {
  const r = await jr();
  if (!r.ok)
    return { ok: !1, status: r.status || 401, error: r.error };
  let n = await ut(e, {
    ...t,
    accessToken: r.accessToken
  });
  if (!n.ok && n.status === 401) {
    const o = await jr({ forceRefresh: !0 });
    if (!o.ok)
      return { ok: !1, status: 401, error: o.error };
    n = await ut(e, {
      ...t,
      accessToken: o.accessToken
    });
  }
  return n;
}
function sr() {
  return Ue(he.RESUME_CURRENT, { method: "GET" });
}
async function To(e, t = "resume.pdf") {
  const r = async (i) => {
    const l = new AbortController(), f = setTimeout(() => l.abort(), ns), s = `${fr.apiBaseUrl}${e}`;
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
          const A = await p.json();
          m = (A == null ? void 0 : A.error) || m;
        }
        return { ok: !1, status: p.status, error: m };
      }
      const a = await p.blob(), c = p.headers.get("content-disposition") || "", u = /filename\*=UTF-8''([^;]+)/i.exec(c), d = /filename="([^"]+)"/i.exec(c);
      let b = t;
      if (u != null && u[1])
        try {
          b = decodeURIComponent(u[1]);
        } catch {
          b = u[1];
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
  }, n = await jr();
  if (!n.ok)
    return { ok: !1, status: n.status || 401, error: n.error };
  let o = await r(n.accessToken);
  if (!o.ok && o.status === 401) {
    const i = await jr({ forceRefresh: !0 });
    if (!i.ok)
      return { ok: !1, status: 401, error: i.error };
    o = await r(i.accessToken);
  }
  return o;
}
function Ao() {
  return To(he.RESUME_DOWNLOAD, "resume");
}
function cr() {
  return Ue(he.PROFILE, { method: "GET" });
}
function wo(e) {
  return To(
    `${he.OPTIMIZED_RESUMES}/${encodeURIComponent(e)}/download`,
    "Resume.pdf"
  );
}
function Eo(e) {
  return Ue(he.APPLICATION_ANSWERS_GENERATE, {
    method: "POST",
    body: e,
    timeoutMs: So
  });
}
function Io(e = 50) {
  const t = new URLSearchParams();
  return t.set("limit", String(e)), Ue(`${he.ANSWER_MEMORY}?${t.toString()}`, {
    method: "GET"
  });
}
function Ir() {
  return Ue(he.APPLICATION_EMAIL_GMAIL_STATUS, {
    method: "GET"
  });
}
function us({ code: e, codeVerifier: t, redirectUri: r }) {
  return Ue(he.APPLICATION_EMAIL_GMAIL_CONNECT, {
    method: "POST",
    body: { code: e, codeVerifier: t, redirectUri: r }
  });
}
function ds() {
  return Ue(he.APPLICATION_EMAIL_GMAIL_DISCONNECT, {
    method: "DELETE"
  });
}
function er(e) {
  return Ue(he.APPLICATION_EMAIL_GMAIL_SEND, {
    method: "POST",
    body: e,
    timeoutMs: 35e3
  });
}
function fs(e = []) {
  return pr(
    () => Ue(he.JOB_BROWSER_INGEST, {
      method: "POST",
      body: { jobs: e },
      timeoutMs: 25e3
    }),
    { serviceLabel: "Job Discovery", maxRetries: 2, baseDelayMs: 1200 }
  );
}
function ps(e) {
  return pr(
    () => Ue(he.AGENT_REASON, {
      method: "POST",
      body: e,
      timeoutMs: So
    }),
    { serviceLabel: "Auto Apply AI Reasoning (Gemini)", maxRetries: 2, baseDelayMs: 1500 }
  );
}
function bs() {
  return Ue(he.PERSONAL_LIBRARY_SNAPSHOT, {
    method: "GET",
    timeoutMs: 6e3
  });
}
function ys(e) {
  return pr(
    () => Ue(he.AGENT_TASKS, {
      method: "POST",
      body: e,
      timeoutMs: 1e4
    }),
    { serviceLabel: "Auto Apply Task Sync", maxRetries: 1, baseDelayMs: 1500 }
  );
}
function hn(e, t) {
  return pr(
    () => Ue(`${he.AGENT_TASKS}/${encodeURIComponent(e)}`, {
      method: "PATCH",
      body: t,
      timeoutMs: 1e4
    }),
    { serviceLabel: "Auto Apply Task Sync", maxRetries: 1, baseDelayMs: 1500 }
  );
}
function ms() {
  return Ue(he.AGENT_TASKS_STOP_ALL, {
    method: "POST",
    body: {},
    timeoutMs: 1e4
  });
}
function gs(e) {
  return pr(
    () => Ue(he.APPLIED_JOBS, {
      method: "POST",
      body: e,
      timeoutMs: 1e4
    }),
    { serviceLabel: "Applied Jobs History", maxRetries: 2, baseDelayMs: 1200 }
  );
}
const At = "autofy_oauth_flow_lock_v1", _s = 15 * 1e3, hs = 120 * 1e3, Ss = 10 * 1e3, Ts = 350;
let vt = null, tr = "", rr = "";
function $n(e) {
  var t, r;
  return e || (typeof chrome < "u" && ((r = (t = chrome.storage) == null ? void 0 : t.session) != null && r.get) ? chrome.storage.session : null);
}
function Sa(e = "") {
  return String(e || "").toLowerCase().includes("only one web auth flow is allowed at a time");
}
function As() {
  return `owner_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
async function ws(e, t = Date.now()) {
  const r = $n(e);
  if (!r) return null;
  try {
    const n = await r.get(At), o = n == null ? void 0 : n[At];
    return !o || typeof o != "object" ? null : typeof o.expiresAt != "number" || o.expiresAt <= t ? (await r.remove(At), null) : o;
  } catch {
    return null;
  }
}
async function Es(e, t) {
  const r = $n(t);
  if (r)
    try {
      await r.set({ [At]: e });
    } catch {
    }
}
async function Is(e, t) {
  const r = $n(t);
  if (r)
    try {
      const n = await r.get(At), o = n == null ? void 0 : n[At];
      (!o || o.ownerId === e || o.expiresAt <= Date.now()) && await r.remove(At);
    } catch {
    }
}
function Ns(e, t) {
  let r = null;
  const n = new Promise((o, i) => {
    r = setTimeout(() => {
      const l = new Error("Authorization window timed out. Please try again.");
      l.code = "OAUTH_TIMEOUT", i(l);
    }, t);
  });
  return Promise.race([e, n]).finally(() => {
    r !== null && clearTimeout(r);
  });
}
async function Yn({
  url: e,
  interactive: t = !0,
  flowKey: r = "default",
  timeoutMs: n = t ? hs : _s,
  identityApi: o = typeof chrome < "u" ? chrome.identity : null,
  storageArea: i = null,
  sleep: l = (s) => new Promise((p) => setTimeout(p, s)),
  now: f = () => Date.now()
} = {}) {
  if (!o || typeof o.launchWebAuthFlow != "function") {
    const c = new Error("Chrome Identity API is unavailable.");
    throw c.code = "IDENTITY_UNAVAILABLE", c;
  }
  if (vt && tr === r)
    return vt;
  if (vt && tr !== r) {
    const c = new Error("A Google sign-in window is already open. Complete or close it, then try again.");
    throw c.code = "OAUTH_FLOW_IN_PROGRESS", c;
  }
  const s = As(), p = f();
  rr = s, tr = r;
  const a = (async () => {
    const c = await ws(i, p);
    if (c && c.ownerId !== s) {
      rr === s && (vt = null, tr = "", rr = "");
      const d = new Error("A Google sign-in window is already open. Complete or close it, then try again.");
      throw d.code = "OAUTH_FLOW_IN_PROGRESS", d;
    }
    await Es(
      {
        flowKey: r,
        ownerId: s,
        startedAt: p,
        expiresAt: p + n + Ss
      },
      i
    );
    const u = () => Ns(
      o.launchWebAuthFlow({ url: e, interactive: t }),
      n
    );
    try {
      return await u();
    } catch (d) {
      if (Sa(d == null ? void 0 : d.message)) {
        await l(Ts);
        try {
          return await u();
        } catch (b) {
          if (Sa(b == null ? void 0 : b.message)) {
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
      await Is(s, i), rr === s && (vt = null, tr = "", rr = "");
    }
  })();
  return vt = a, a;
}
const Os = "https://accounts.google.com/o/oauth2/v2/auth", Cs = "openid email profile";
function No(e) {
  let t = "";
  for (let r = 0; r < e.length; r += 1)
    t += String.fromCharCode(e[r]);
  return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function Ta(e = 32) {
  const t = new Uint8Array(e);
  return crypto.getRandomValues(t), No(t);
}
async function ks(e) {
  const t = new TextEncoder().encode(e), r = await crypto.subtle.digest("SHA-256", t);
  return No(new Uint8Array(r));
}
function Ls(e, t) {
  if (typeof e != "string" || typeof t != "string" || e.length !== t.length)
    return !1;
  let r = 0;
  for (let n = 0; n < e.length; n += 1)
    r |= e.charCodeAt(n) ^ t.charCodeAt(n);
  return r === 0;
}
function Ps(e) {
  return String(e || "").replace(/https?:\/\/\S+/gi, "[URL]").replace(/code=[^&\s]+/gi, "code=[REDACTED]").replace(/state=[^&\s]+/gi, "state=[REDACTED]").trim();
}
async function Us({
  clientId: e = fr.googleClientId,
  exchangeCode: t = is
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
  const r = chrome.identity.getRedirectURL(jn), n = Ta(32), o = Ta(32), i = await ks(o), l = new URL(Os);
  l.searchParams.set("client_id", e), l.searchParams.set("redirect_uri", r), l.searchParams.set("response_type", "code"), l.searchParams.set("scope", Cs), l.searchParams.set("state", n), l.searchParams.set("code_challenge", i), l.searchParams.set("code_challenge_method", "S256"), l.searchParams.set("prompt", "select_account");
  let f;
  try {
    f = await Yn({
      url: l.toString(),
      interactive: !0,
      flowKey: "google_sign_in"
    });
  } catch (d) {
    const b = Ps(d == null ? void 0 : d.message), m = b.toLowerCase().includes("did not approve"), h = b.toLowerCase().includes("redirect_uri_mismatch"), A = (d == null ? void 0 : d.code) === "OAUTH_FLOW_IN_PROGRESS";
    return {
      ok: !1,
      code: d == null ? void 0 : d.code,
      error: A ? b : m ? "Google sign-in was cancelled." : h ? `Google OAuth redirect URI mismatch. Register ${r} in Google Cloud Console.` : b ? `Google sign-in could not be completed: ${b}` : "Google sign-in could not be completed."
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
  const a = s.searchParams.get("state"), c = s.searchParams.get("code");
  if (!a || !Ls(n, a))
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
    codeVerifier: o,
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
const Oo = "https://accounts.google.com/o/oauth2/v2/auth", Rs = "https://oauth2.googleapis.com/revoke", xt = "https://www.googleapis.com/auth/gmail.send", Ds = 60 * 1e3, vs = "__default__", Aa = 200, Et = /* @__PURE__ */ new Map(), Nr = /* @__PURE__ */ new Map();
function Xr(e) {
  return String(e || "").trim() || vs;
}
function Vn(e) {
  let t = "";
  for (let r = 0; r < e.length; r += 1)
    t += String.fromCharCode(e[r]);
  return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function Co() {
  const e = new Uint8Array(24);
  return crypto.getRandomValues(e), Vn(e);
}
function Ms(e = 32) {
  const t = new Uint8Array(e);
  return crypto.getRandomValues(t), Vn(t);
}
async function Fs(e) {
  const t = new TextEncoder().encode(e), r = await crypto.subtle.digest("SHA-256", t);
  return Vn(new Uint8Array(r));
}
function ko(e) {
  return String(e || "").replace(/access_token=[^&\s]+/gi, "access_token=[REDACTED]").replace(/code=[^&\s]+/gi, "code=[REDACTED]").replace(/https?:\/\/\S+/gi, "[URL]").trim();
}
function Br(e, t) {
  const r = String(e || "").toLowerCase();
  return r.includes("only one web auth flow is allowed at a time") || r.includes("already open") ? "A Google sign-in window is already open. Complete or close it, then try again." : r.includes("timed out") ? "Gmail authorization timed out. Please try connecting again." : r === "access_denied" || r.includes("did not approve") ? 'Gmail authorization was cancelled or blocked. If Google showed Error 403 ("has not completed the Google verification process"), add your Gmail address under OAuth consent screen → Test users in Google Cloud Console (or complete Google app verification).' : r.includes("redirect_uri_mismatch") ? `Gmail OAuth redirect URI mismatch. Register ${t} in Google Cloud Console.` : r === "invalid_scope" ? "Gmail API send scope (gmail.send) is not enabled on the OAuth consent screen in Google Cloud Console." : e ? `Gmail authorization failed (${e}).` : "Gmail authorization could not be completed.";
}
function Lo(e, t = Date.now()) {
  return !!(e && typeof e.accessToken == "string" && e.accessToken.length > 0 && typeof e.expiresAt == "number" && e.expiresAt - Ds > t && String(e.scope || "").split(/\s+/).includes(xt));
}
function wa(e = "", t = Date.now()) {
  const r = Et.get(Xr(e));
  return Lo(r, t) ? {
    connected: !0,
    expiresAt: r.expiresAt,
    scope: r.scope
  } : { connected: !1, expiresAt: null, scope: null };
}
function Or(e = "") {
  if (e) {
    Et.delete(Xr(e));
    return;
  }
  Et.clear();
}
async function xs(e = "", { fetchImpl: t = globalThis.fetch } = {}) {
  const r = Xr(e), n = Et.get(r);
  if (Et.delete(r), n != null && n.accessToken && typeof t == "function")
    try {
      await t(Rs, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `token=${encodeURIComponent(n.accessToken)}`
      });
    } catch {
    }
  return { ok: !0, connected: !1 };
}
function Gs(e = "") {
  const t = String(e || "").toLowerCase();
  return t.includes("interaction_required") || t.includes("consent_required") || t.includes("login_required") || t.includes("account_selection_required") || t.includes("user interaction required") || t.includes("authorization page could not be loaded") || t.includes("did not approve") || t.includes("window was closed") || t.includes("no response");
}
async function js({
  clientId: e = fr.googleClientId,
  exchangeCode: t = us,
  identityApi: r = typeof chrome < "u" ? chrome.identity : null,
  storageArea: n = null
} = {}) {
  var b, m, h;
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
  const o = r.getRedirectURL(jn), i = Co(), l = Ms(32), f = await Fs(l), s = new URL(Oo);
  s.searchParams.set("client_id", e), s.searchParams.set("redirect_uri", o), s.searchParams.set("response_type", "code"), s.searchParams.set("scope", xt), s.searchParams.set("access_type", "offline"), s.searchParams.set("prompt", "consent"), s.searchParams.set("include_granted_scopes", "false"), s.searchParams.set("state", i), s.searchParams.set("code_challenge", f), s.searchParams.set("code_challenge_method", "S256");
  let p;
  try {
    p = await Yn({
      url: s.toString(),
      interactive: !0,
      flowKey: "gmail_connect_pkce",
      identityApi: r,
      storageArea: n
    });
  } catch (A) {
    const O = ko(A == null ? void 0 : A.message);
    return {
      ok: !1,
      code: (A == null ? void 0 : A.code) || "GMAIL_AUTH_FAILED",
      error: Br(O, o)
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
      error: Br(c, o)
    };
  if (a.searchParams.get("state") !== i)
    return { ok: !1, error: "Invalid OAuth state received. Authorization aborted." };
  const u = a.searchParams.get("code");
  if (!u)
    return { ok: !1, error: "Google did not return an authorization code." };
  const d = await t({
    code: u,
    codeVerifier: l,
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
async function Ea({
  clientId: e,
  interactive: t,
  promptMode: r,
  flowKey: n,
  identityApi: o = typeof chrome < "u" ? chrome.identity : null,
  storageArea: i = null
}) {
  const l = o.getRedirectURL(jn), f = Co(), s = new URL(Oo);
  s.searchParams.set("client_id", e), s.searchParams.set("redirect_uri", l), s.searchParams.set("response_type", "token"), s.searchParams.set("scope", xt), s.searchParams.set("state", f), r && s.searchParams.set("prompt", r);
  let p;
  try {
    p = await Yn({
      url: s.toString(),
      interactive: t,
      flowKey: n,
      identityApi: o,
      storageArea: i
    });
  } catch (m) {
    const h = ko(m == null ? void 0 : m.message);
    return {
      ok: !1,
      code: (m == null ? void 0 : m.code) || "",
      rawError: h,
      error: Br(h, l)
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
      error: Br(c, l)
    };
  if (a.get("state") !== f)
    return { ok: !1, error: "Invalid OAuth state received. Authorization aborted." };
  const u = a.get("access_token");
  if (!u)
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
    accessToken: u,
    scope: d || xt,
    expiresIn: b
  };
}
async function Cr({
  userId: e = "",
  clientId: t = fr.googleClientId,
  forceConsent: r = !1,
  allowInteractive: n = !0,
  skipCache: o = !1,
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
  const s = Xr(e), p = i();
  if (!o && !r) {
    const c = Et.get(s);
    if (Lo(c, p))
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
  if (Nr.has(s))
    return Nr.get(s);
  const a = (async () => {
    let c = null, u = r, d = !1;
    if (!r) {
      d = !0;
      const h = await Ea({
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
          if (!n)
            return {
              ok: !1,
              code: "MISSING_GMAIL_SEND_SCOPE",
              needsReauth: !0,
              error: h.error
            };
          u = !0, c = null;
        } else if (n) {
          if (!Gs(h.rawError))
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
      if (!n)
        return {
          ok: !1,
          code: "GMAIL_INTERACTION_REQUIRED",
          needsReauth: !0,
          error: "Gmail authorization is required to send emails."
        };
      d && Aa > 0 && await l(Aa);
      const h = await Ea({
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
      c = { ...h, reused: !1, source: "interactive" };
    }
    const b = i(), m = b + c.expiresIn * 1e3;
    return Et.set(s, {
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
  Nr.set(s, a);
  try {
    return await a;
  } finally {
    Nr.delete(s);
  }
}
function Po(e = "") {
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
function Uo(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
async function Bs(e = Uo()) {
  if (!(e != null && e.sidePanel) || typeof e.sidePanel.setPanelBehavior != "function")
    return { ok: !1, supported: !1 };
  try {
    return await e.sidePanel.setPanelBehavior({ openPanelOnActionClick: !0 }), { ok: !0, supported: !0 };
  } catch {
    return { ok: !1, supported: !0 };
  }
}
async function $s({ windowId: e = null, chromeApi: t = Uo() } = {}) {
  var r;
  if (!(t != null && t.sidePanel) || typeof t.sidePanel.open != "function") {
    if (t != null && t.runtime && typeof t.runtime.sendMessage == "function")
      try {
        return await t.runtime.sendMessage({
          type: P.SIDE_PANEL_OPEN,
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
      const o = await t.windows.getLastFocused();
      n = (o == null ? void 0 : o.id) ?? null;
    }
    return Number.isInteger(n) ? (await t.sidePanel.open({ windowId: n }), { ok: !0, supported: !0 }) : { ok: !1, error: "Unable to determine the current browser window." };
  } catch {
    return { ok: !1, error: "Unable to open the Autofy side panel." };
  }
}
const $r = Object.freeze({
  HIGH: 0.85,
  MEDIUM: 0.6
}), V = Object.freeze({
  READY: "ready",
  NEEDS_REVIEW: "needs_review",
  ALREADY_POPULATED: "already_populated",
  CONFLICT_EXISTING: "conflict_existing",
  MANUAL_ACTION_REQUIRED: "manual_action_required",
  SKIPPED: "skipped"
}), Ia = Object.freeze({
  FILLED: "filled",
  ALREADY_POPULATED: "already_populated",
  SKIPPED: "skipped",
  MANUAL_ACTION_REQUIRED: "manual_action_required",
  FAILED_VERIFICATION: "failed_verification"
}), Sn = new RegExp(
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
), Ro = new RegExp(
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
), Kn = new RegExp(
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
), Ys = new RegExp(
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
), Vs = /\b(?:second|third|fourth|previous|prior|other|additional)\b|(?:[\s_#\-\[(]+(?:[2-9]|1\d)(?:[\s_\])]|$))/i;
function Ks(e, t = 160) {
  return String(e || "").replace(/[\x00-\x1f\x7f]/g, " ").replace(/\s+/g, " ").replace(/\s*[*✱]+\s*$/g, "").trim().slice(0, t);
}
function qs(e, t = 200) {
  return Ks(e, t);
}
const Ws = /* @__PURE__ */ new Set(["step", "page", "stage", "tab", "wizardstep", "section"]);
function Hs(e) {
  if (!e || typeof e != "string") return null;
  try {
    const t = new URL(e);
    if (t.protocol !== "http:" && t.protocol !== "https:")
      return null;
    const r = new URLSearchParams();
    for (const [o, i] of t.searchParams.entries())
      Ws.has(o.toLowerCase()) && r.set(o.toLowerCase(), qs(i, 32));
    const n = r.toString();
    return `${t.origin}${t.pathname}${n ? `?${n}` : ""}`;
  } catch {
    return null;
  }
}
function Qr(e) {
  if (!e || typeof e != "string") return null;
  try {
    const t = new URL(e);
    return t.protocol !== "http:" && t.protocol !== "https:" ? null : t.origin;
  } catch {
    return null;
  }
}
const Tn = "autofy_tab_panel_states", An = "autofy_tab_ui_states", zs = 360 * 60 * 1e3, Js = 1440 * 60 * 1e3, Xs = 15, Qs = 40;
let Do = {}, vo = {}, Na = Promise.resolve();
function Zr(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function en(e) {
  var t, r;
  return (t = e == null ? void 0 : e.storage) != null && t.session && typeof e.storage.session.get == "function" ? e.storage.session : (r = e == null ? void 0 : e.storage) != null && r.local && typeof e.storage.local.get == "function" ? e.storage.local : null;
}
function wn(e = {}, t = Date.now()) {
  const r = Object.entries(e || {}).filter(([, o]) => {
    if (!o || typeof o != "object") return !1;
    const i = Number(o.updatedAtMs || Date.parse(o.updatedAt || ""));
    return Number.isNaN(i) ? !1 : t - i <= zs;
  });
  r.sort(
    (o, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(o[1].updatedAtMs || Date.parse(o[1].updatedAt || 0))
  );
  const n = {};
  for (const [o, i] of r.slice(0, Xs))
    n[o] = i;
  return n;
}
async function Mo(e = Zr()) {
  const t = en(e);
  if (!t)
    return wn(Do);
  try {
    const r = await t.get(Tn);
    return wn((r == null ? void 0 : r[Tn]) || {});
  } catch {
    return {};
  }
}
async function Fo(e, t = Zr()) {
  const r = wn(e);
  Do = r;
  const n = en(t);
  if (n)
    try {
      await n.set({ [Tn]: r });
    } catch {
    }
  return r;
}
async function Yr(e, t = {}, { chromeApi: r, nowMs: n = Date.now() } = {}) {
  if (!Number.isInteger(e) || e <= 0)
    return null;
  const o = await Mo(r), i = String(e), l = o[i] || {}, f = t.url !== void 0 ? t.url : l.url || "", s = t.origin !== void 0 ? t.origin : Qr(f) || l.origin || null, c = {
    ...!!(l.origin && s && l.origin !== s) ? {} : l,
    ...t,
    tabId: e,
    url: f,
    origin: s,
    updatedAtMs: n,
    updatedAt: new Date(n).toISOString()
  };
  return o[i] = c, await Fo(o, r), c;
}
async function Zs(e, { chromeApi: t } = {}) {
  if (!Number.isInteger(e) || e <= 0)
    return;
  const r = await Mo(t);
  Object.prototype.hasOwnProperty.call(r, String(e)) && (delete r[String(e)], await Fo(r, t)), await nc(e, { chromeApi: t });
}
function En(e = {}, t = Date.now()) {
  const r = Object.entries(e || {}).filter(([, o]) => {
    if (!o || typeof o != "object") return !1;
    const i = Number(o.updatedAtMs || Date.parse(o.updatedAt || ""));
    return Number.isNaN(i) ? !1 : t - i <= Js;
  });
  r.sort(
    (o, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(o[1].updatedAtMs || Date.parse(o[1].updatedAt || 0))
  );
  const n = {};
  for (const [o, i] of r.slice(0, Qs))
    n[o] = i;
  return n;
}
async function ec(e = Zr()) {
  const t = en(e);
  if (!t)
    return En(vo);
  try {
    const r = await t.get(An);
    return En((r == null ? void 0 : r[An]) || {});
  } catch {
    return {};
  }
}
async function tc(e, t = Zr()) {
  const r = En(e);
  vo = r;
  const n = en(t);
  if (n)
    try {
      await n.set({ [An]: r });
    } catch {
    }
  return r;
}
function rc(e) {
  const t = Na.then(e, e);
  return Na = t.catch(() => {
  }), t;
}
async function nc(e, { chromeApi: t } = {}) {
  !Number.isInteger(e) || e <= 0 || await rc(async () => {
    const r = await ec(t);
    Object.prototype.hasOwnProperty.call(r, String(e)) && (delete r[String(e)], await tc(r, t));
  });
}
const In = "autofy_fill_job_contexts_v1", Oa = 1800 * 1e3, ac = 90 * 1e3, oc = 12;
let Nn = { byTab: {}, openerLinks: {} };
function xo(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Go(e) {
  var t, r;
  return (t = e == null ? void 0 : e.storage) != null && t.session && typeof e.storage.session.get == "function" ? e.storage.session : (r = e == null ? void 0 : e.storage) != null && r.local && typeof e.storage.local.get == "function" ? e.storage.local : null;
}
function ic(e) {
  if (!e || typeof e != "string") return "";
  try {
    const t = new URL(e);
    return t.protocol === "http:" || t.protocol === "https:" ? t.origin : "";
  } catch {
    return "";
  }
}
function sc(e = "") {
  try {
    const r = new URL(e).pathname.match(/(\d{5,15})/);
    if (r) return r[1];
  } catch {
  }
  return "";
}
function vr(e, t = Date.now()) {
  const r = {}, n = Object.entries((e == null ? void 0 : e.byTab) || {}).filter(([, i]) => {
    if (!i || typeof i != "object") return !1;
    const l = Number(i.updatedAtMs || 0);
    return l > 0 && t - l <= Oa;
  });
  n.sort((i, l) => Number(l[1].updatedAtMs || 0) - Number(i[1].updatedAtMs || 0));
  for (const [i, l] of n.slice(0, oc))
    r[i] = l;
  const o = {};
  for (const [i, l] of Object.entries((e == null ? void 0 : e.openerLinks) || {}))
    l && t - Number(l.createdAtMs || 0) <= Oa && (o[i] = l);
  return { byTab: r, openerLinks: o };
}
async function qn(e = xo(), t = Date.now()) {
  const r = Go(e);
  if (!r) return vr(Nn, t);
  try {
    const n = await r.get(In);
    return vr((n == null ? void 0 : n[In]) || { byTab: {}, openerLinks: {} }, t);
  } catch {
    return vr(Nn, t);
  }
}
async function Wn(e, t = xo(), r = Date.now()) {
  const n = vr(e, r);
  Nn = n;
  const o = Go(t);
  if (o)
    try {
      await o.set({ [In]: n });
    } catch {
    }
  return n;
}
function cc({ url: e = "", jobTitle: t = "", companyName: r = "", jobDescription: n = "" } = {}) {
  const o = String(e || "").split("#")[0].split("?")[0].trim().toLowerCase(), i = String(t || "").trim().toLowerCase(), l = String(r || "").trim().toLowerCase(), f = Math.floor(String(n || "").length / 100);
  return `${o}::${i}::${l}::${f}`;
}
async function lc(e, t, { chromeApi: r, nowMs: n = Date.now() } = {}) {
  if (!Number.isInteger(e) || e <= 0 || !t) return null;
  const o = await qn(r, n), i = String(e), l = o.byTab[i] || {}, f = t.sourceUrl || t.url || l.sourceUrl || "", s = {
    ...l,
    ...t,
    tabId: e,
    sourceUrl: f,
    origin: ic(f) || l.origin || "",
    jobSlugId: sc(f) || l.jobSlugId || "",
    fingerprint: cc({
      url: f,
      jobTitle: t.jobTitle ?? l.jobTitle,
      companyName: t.companyName ?? l.companyName,
      jobDescription: t.jobDescription ?? l.jobDescription
    }),
    updatedAtMs: n,
    updatedAt: new Date(n).toISOString()
  };
  return o.byTab[i] = s, await Wn(o, r, n), s;
}
async function uc(e, t, { chromeApi: r, nowMs: n = Date.now() } = {}) {
  if (!Number.isInteger(e) || !Number.isInteger(t) || e <= 0 || t <= 0)
    return null;
  const o = await qn(r, n), i = o.byTab[String(t)] || null;
  o.openerLinks[String(e)] = { openerTabId: t, createdAtMs: n };
  const f = i && n - Number(i.updatedAtMs || 0) <= ac && (!!i.waitingForForm || i.pageKind === "job_detail");
  return f && (o.byTab[String(e)] = {
    ...i,
    tabId: e,
    inheritedFromTabId: t,
    inheritedAtMs: n,
    updatedAtMs: n
  }), await Wn(o, r, n), f ? i : null;
}
async function dc(e, { chromeApi: t } = {}) {
  if (!Number.isInteger(e) || e <= 0) return;
  const r = await qn(t);
  delete r.byTab[String(e)], delete r.openerLinks[String(e)], await Wn(r, t);
}
const fc = [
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
], pc = [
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
], bc = /* @__PURE__ */ new Set([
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
]), yc = [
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
function On(e = "") {
  return String(e || "").toLowerCase().replace(/\s*\*+\s*$/g, "").replace(/[^a-z0-9+#.\s]/g, " ").replace(/\s+/g, " ").trim();
}
function mc(e = "") {
  const t = String(e || "").replace(/[_-]+/g, " ");
  for (const r of fc) {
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
function gc(e = "") {
  const t = String(e || "").replace(/[_]+/g, " ");
  for (const r of pc)
    if (r.regex.test(t))
      return r.key;
  return "";
}
function Ca(e = "", t = "") {
  const r = On(e).replace(/[_-]+/g, " "), n = String(t || "").trim();
  let o = null;
  for (const c of yc)
    if (c.test(r)) {
      o = c;
      break;
    }
  const i = (o == null ? void 0 : o.topic) || "general_question", l = (o == null ? void 0 : o.category) || be.COMMON;
  let f = (o == null ? void 0 : o.meaning) || "general_application_question";
  const s = mc(r), p = gc(r);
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
  else if (n) {
    const c = /@\s*([^,\-|]+)$/i.exec(n);
    c != null && c[1] && (a = `company:${c[1].trim().toLowerCase().slice(0, 40)}`);
  }
  return {
    normalizedTopic: i,
    category: l,
    normalizedMeaning: f,
    contextKey: a,
    country: s,
    tech: p
  };
}
function ka(e = "") {
  const t = String(e || "").toLowerCase().replace(/\bc\+\+/g, "cpp").replace(/\bc#/g, "csharp").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  return new Set(
    t.split(" ").filter((r) => r.length >= 2 && !bc.has(r))
  );
}
function _c(e, t) {
  var o, i, l, f;
  if (!e || !t || e.normalizedTopic === "work_authorization" && t.normalizedTopic === "visa_sponsorship" || e.normalizedTopic === "visa_sponsorship" && t.normalizedTopic === "work_authorization" || e.normalizedTopic === "expected_salary" && t.normalizedTopic === "current_salary" || e.normalizedTopic === "current_salary" && t.normalizedTopic === "expected_salary" || e.normalizedTopic === "current_company" && t.normalizedTopic === "previous_company" || e.normalizedTopic === "previous_company" && t.normalizedTopic === "current_company")
    return !1;
  if (e.normalizedTopic === "work_authorization" || e.normalizedTopic === "visa_sponsorship" || t.normalizedTopic === "work_authorization" || t.normalizedTopic === "visa_sponsorship") {
    const s = e.country || ((o = e.contextKey) != null && o.startsWith("country:") && e.contextKey !== "country:unspecified" ? e.contextKey.slice(8) : ""), p = t.country || ((i = t.contextKey) != null && i.startsWith("country:") && t.contextKey !== "country:unspecified" ? t.contextKey.slice(8) : "");
    if (s !== p)
      return !1;
  } else if (e.country && t.country && e.country !== t.country)
    return !1;
  const r = e.tech || ((l = e.contextKey) != null && l.startsWith("tech:") ? e.contextKey.slice(5) : ""), n = t.tech || ((f = t.contextKey) != null && f.startsWith("tech:") ? t.contextKey.slice(5) : "");
  return !(r !== n && (e.normalizedTopic === "years_experience" || t.normalizedTopic === "years_experience" || r && n));
}
function hc(e = "", t = [], { minScore: r = 0.72, allowTopicMatch: n = !1, limit: o = 5, isBlockedFn: i = null } = {}) {
  const l = On(e);
  if (!l || l.length < 3) return [];
  if (typeof i == "function" && i(e)) return [];
  const f = Ca(e), s = ka(e), p = [];
  for (const a of Array.isArray(t) ? t : []) {
    const c = (a == null ? void 0 : a.questionText) || "", u = String((a == null ? void 0 : a.answerText) || "").trim();
    if (!c || !u || typeof i == "function" && i(c)) continue;
    const d = On(c);
    if (!d) continue;
    const b = Ca(c, a.jobContextHint || "");
    if (a.normalizedTopic && a.normalizedTopic !== "general_question" && b.normalizedTopic === "general_question" && (b.normalizedTopic = a.normalizedTopic), a.contextKey && !b.contextKey && (b.contextKey = a.contextKey), !_c(f, b))
      continue;
    if (d === l) {
      p.push({ entry: a, score: 1, exact: !0, semantics: b });
      continue;
    }
    if (f.normalizedTopic !== "general_question" && f.normalizedTopic === b.normalizedTopic && f.normalizedMeaning === b.normalizedMeaning && (f.contextKey || "") === (b.contextKey || "") && !(f.normalizedTopic === "projects_contributions" || f.normalizedTopic === "technical_skills" || f.normalizedTopic === "education" || f.normalizedTopic === "links")) {
      p.push({
        entry: a,
        score: n ? 0.94 : 0.92,
        exact: !1,
        semantics: b
      });
      continue;
    }
    const m = ka(c);
    if (s.size === 0 || m.size === 0) continue;
    let h = 0;
    for (const k of s)
      m.has(k) && (h += 1);
    if (h === 0) {
      n && f.normalizedTopic !== "general_question" && f.normalizedTopic === b.normalizedTopic && p.push({ entry: a, score: 0.76, exact: !1, semantics: b });
      continue;
    }
    const A = s.size + m.size - h, O = A > 0 ? h / A : 0, N = h / Math.min(s.size, m.size), _ = f.normalizedTopic !== "general_question" && f.normalizedTopic === b.normalizedTopic ? 0.12 : 0, S = Math.max(
      O + _,
      h >= 2 && N >= 0.8 ? 0.88 : 0
    ), I = Math.min(0.97, Number(S.toFixed(3)));
    I >= r && p.push({ entry: a, score: I, exact: !1, semantics: b });
  }
  return p.sort((a, c) => c.score - a.score), p.slice(0, o);
}
const Sc = "autofy_local_saved_answers_v1:", Tc = new RegExp(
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
function Ac(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function wc(e) {
  return `${Sc}${String(e || "anon").trim()}`;
}
function Vr(e = "") {
  return Tc.test(String(e || ""));
}
async function jo(e, { chromeApi: t = Ac() } = {}) {
  var r;
  if (!e || !((r = t == null ? void 0 : t.storage) != null && r.local)) return [];
  try {
    const n = wc(e), o = await t.storage.local.get(n);
    return (Array.isArray(o == null ? void 0 : o[n]) ? o[n] : []).filter((l) => (l == null ? void 0 : l.questionText) && (l == null ? void 0 : l.answerText) && !Vr(l.questionText));
  } catch {
    return [];
  }
}
function Ec(e = "", t = []) {
  return hc(e, t, {
    minScore: 0.72,
    allowTopicMatch: !1,
    limit: 1,
    isBlockedFn: Vr
  })[0] || null;
}
const Ic = [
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
  const t = String(e || "").trim(), r = t.replace(/\D/g, ""), n = /^\s*\+/.test(t);
  if (!r)
    return { raw: t, digits: "", dialCode: "", nationalDigits: "", hasPlus: !1 };
  for (const o of Ic) {
    if (n && r.startsWith(o) && r.length >= o.length + 7)
      return {
        raw: t,
        digits: r,
        dialCode: o,
        nationalDigits: r.slice(o.length),
        hasPlus: !0
      };
    if (!n && o.length >= 2 && r.startsWith(o) && r.length === o.length + 10)
      return {
        raw: t,
        digits: r,
        dialCode: o,
        nationalDigits: r.slice(o.length),
        hasPlus: !1
      };
    if (!n && o === "1" && r.startsWith("1") && r.length === 11)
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
function Nc(e) {
  var n;
  const t = (n = e == null ? void 0 : e.getAttribute) == null ? void 0 : n.call(e, "maxlength"), r = t != null ? Number(t) : Number(e == null ? void 0 : e.maxLength);
  return Number.isInteger(r) && r > 0 ? r : null;
}
function Oc(e) {
  var r;
  const t = String(((r = e == null ? void 0 : e.getAttribute) == null ? void 0 : r.call(e, "pattern")) || (e == null ? void 0 : e.pattern) || "");
  return t ? /^(?:\^)?(?:\[0-9\]|\\d)(?:\{\d+(?:,\d*)?\}|\+)(?:\$)?$/.test(t.trim()) : !1;
}
function Bo(e, t, { hasCountryCodeSibling: r = !1 } = {}) {
  var f;
  const n = ct(e);
  if (!n.raw) return "";
  const o = Nc(t), i = String(((f = t == null ? void 0 : t.getAttribute) == null ? void 0 : f.call(t, "inputmode")) || "").toLowerCase(), l = Oc(t) || i === "numeric";
  if (r && n.nationalDigits)
    return n.nationalDigits;
  if (o !== null && n.raw.length > o) {
    if (n.nationalDigits && n.nationalDigits.length <= o)
      return n.nationalDigits;
    if (n.digits && n.digits.length <= o)
      return n.digits;
  }
  return o === 10 && n.nationalDigits.length === 10 ? n.nationalDigits : l ? n.nationalDigits.length === 10 ? n.nationalDigits : n.digits : n.raw;
}
function Cc(e, t = null) {
  if (!(t != null && t.hasSibling))
    return { ok: !0, verifiable: !0, matchedDialCode: "" };
  const r = String(t.dialCode || "").replace(/\D/g, ""), n = ct(e).dialCode;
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
function La(e, t, r = null) {
  const n = String(e ?? "").trim(), o = String(t ?? "").trim();
  if (!n || !o)
    return { match: !1, normalizedMatch: !1, countryMismatch: !1 };
  if (r != null && r.hasSibling) {
    const f = Cc(o, r);
    if (!f.ok)
      return {
        match: !1,
        normalizedMatch: !1,
        countryMismatch: !0,
        reason: f.reason
      };
  }
  if (n.toLowerCase() === o.toLowerCase())
    return { match: !0, normalizedMatch: !1, countryMismatch: !1 };
  const i = ct(n), l = ct(o);
  return !i.digits || !l.digits ? { match: !1, normalizedMatch: !1, countryMismatch: !1 } : i.digits === l.digits ? { match: !0, normalizedMatch: !0, countryMismatch: !1 } : l.nationalDigits.length >= 7 && i.nationalDigits === l.nationalDigits && (!i.dialCode || !l.dialCode || i.dialCode === l.dialCode) ? { match: !0, normalizedMatch: !0, countryMismatch: !1 } : { match: !1, normalizedMatch: !1, countryMismatch: !1 };
}
const kc = /* @__PURE__ */ new Set([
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
]), Lc = /\b(?:full\s+address|street\s+address|street|complete\s+address|permanent\s+address|current\s+address|mailing\s+address|residential\s+address|postal\s+address|home\s+address|address\s+line)\b/i, Pc = /\b(?:city|state|based|located|location|hometown|reside|live|region)\b/i, Uc = /\[(?:JOB_TITLE|COMPANY|COMPANY_NAME|RELEVANT_SKILLS|SKILLS|PROJECT|NAME|ROLE|DATE|URL)\]/i, it = [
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
], Pa = [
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
function Cn(e = "") {
  return String(e || "").toLowerCase().replace(/[_/\\]+/g, " ").replace(/[^a-z0-9.+#\s-]/g, " ").replace(/\s+/g, " ").trim();
}
function Ua(e = "") {
  return new Set(
    Cn(e).split(" ").filter((t) => t.length >= 2 && !kc.has(t))
  );
}
function Rc(e = "", t = "") {
  const r = Cn(e), n = Cn(t);
  if (!r || !n) return 0;
  if (r === n) return 1;
  const o = Ua(r), i = Ua(n);
  if (o.size === 0 || i.size === 0) return 0;
  let l = 0;
  for (const s of o)
    i.has(s) && (l += 1);
  if (l === 0) return 0;
  const f = l / (o.size + i.size - l);
  if (f === 1) return 0.96;
  if ((r.includes(n) || n.includes(r)) && f >= 0.72) {
    const s = Math.min(r.length, n.length) / Math.max(r.length, n.length);
    if (s >= 0.55) return Math.max(0.82, s);
  }
  return f;
}
function nr(e = "") {
  return Uc.test(String(e || ""));
}
function Dc(e = "", t = 0) {
  const r = String(e || "").trim();
  if (!t || t <= 0 || r.length <= t) return r;
  const n = r.slice(0, t), o = Math.max(n.lastIndexOf(". "), n.lastIndexOf("! "), n.lastIndexOf("? "));
  if (o >= Math.floor(t * 0.55))
    return n.slice(0, o + 1).trim();
  const i = n.lastIndexOf(" ");
  return i >= Math.floor(t * 0.6) ? n.slice(0, i).trim() : n.trim();
}
function $o(e = "") {
  const t = String(e || "").trim();
  if (!t) return null;
  const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (r) {
    const f = Number(r[2]) - 1;
    return {
      year: r[1],
      month: r[2],
      day: r[3],
      monthName: it[f] || ""
    };
  }
  const n = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(t);
  if (n) {
    const f = it.findIndex((s) => s.toLowerCase().startsWith(n[2].toLowerCase().slice(0, 3)));
    if (f >= 0)
      return {
        year: n[3],
        month: String(f + 1).padStart(2, "0"),
        day: String(n[1]).padStart(2, "0"),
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
  const l = it.findIndex((f) => {
    const s = f.toLowerCase(), p = t.toLowerCase().replace(/\.$/, "");
    return p === s || p === s.slice(0, 3) || f === "September" && p === "sept";
  });
  return l >= 0 ? {
    year: "",
    month: String(l + 1).padStart(2, "0"),
    day: "",
    monthName: it[l]
  } : null;
}
function Yo(e = "", t = {}) {
  const r = $o(e);
  if (!r) return String(e || "").trim();
  const n = `${t.label || ""} ${t.name || ""} ${t.placeholder || ""}`.toLowerCase();
  return t.type === "date" && r.year && r.month && r.day ? `${r.year}-${r.month}-${r.day}` : /\b(?:year|passing\s*year|grad\s*year)\b/.test(n) && !/\bdate\b/.test(n) ? r.year : /\bmonth\b/.test(n) && !/\b(?:year|date|day)\b/.test(n) ? r.monthName || r.month : /\bmm\s*\/\s*dd\s*\/\s*yyyy\b/.test(n) && r.month && r.day ? `${r.month}/${r.day}/${r.year}` : /\byyyy\s*-\s*mm\s*-\s*dd\b/.test(n) && r.month && r.day ? `${r.year}-${r.month}-${r.day}` : /\bdd\s*-\s*mm\s*-\s*yyyy\b/.test(n) && r.month && r.day ? `${r.day}-${r.month}-${r.year}` : /\bdd\s*\/\s*mm\s*\/\s*yyyy\b/.test(n) && r.month && r.day ? `${r.day}/${r.month}/${r.year}` : r.day && r.month && r.year ? `${r.day}/${r.month}/${r.year}` : r.year || String(e || "").trim();
}
function vc(e = [], t = {}) {
  const r = e.map((u) => String((u == null ? void 0 : u.answerText) || u || "").trim()).filter(Boolean);
  if (r.length === 0) return "";
  const n = Number(t.maxLength || t.maxlength || 0), o = r.map((u) => ({ raw: u, digits: u.replace(/\D/g, "") })), i = o.find((u) => u.digits.length === 10), l = r.find((u) => /^\+\d+$/.test(u)), f = r.find((u) => /^\+\d+\s+\d+$/.test(u)), s = o.find((u) => /^\d{11,15}$/.test(u.raw)), p = {
    maxLength: n > 0 ? n : -1,
    pattern: t.pattern || "",
    getAttribute(u) {
      return u === "maxlength" ? n > 0 ? String(n) : null : u === "inputmode" ? t.inputMode || "" : u === "pattern" ? t.pattern || "" : null;
    }
  };
  let a = "";
  t.hasCountryCodeSibling || n === 10 || n > 0 && n < 14 || t.inputMode === "numeric" ? a = (i == null ? void 0 : i.raw) || ct(f || r[0]).nationalDigits || "" : t.type === "tel" && f && (!n || f.length <= n) ? a = f : a = f || l || (i == null ? void 0 : i.raw) || (s == null ? void 0 : s.raw) || r[0];
  const c = Bo(a, p, {
    hasCountryCodeSibling: !!t.hasCountryCodeSibling
  });
  return n > 0 && c.length > n ? "" : c;
}
const Mc = [
  ["male", "man"],
  ["female", "woman"],
  ["non-binary", "nonbinary", "non binary"],
  ["prefer not to say", "decline to answer", "decline to self-identify"]
];
function Hn(e = {}) {
  return (Array.isArray(e.options) ? e.options : []).filter((r) => !(r && typeof r == "object" && r.disabled === !0)).map((r) => typeof r == "string" ? r : (r == null ? void 0 : r.label) || (r == null ? void 0 : r.text) || (r == null ? void 0 : r.value) || "").map((r) => String(r || "").trim()).filter(Boolean);
}
function Ra(e = "") {
  return String(e || "").trim().toLowerCase().replace(/[.,()]+/g, "").replace(/\s+/g, " ");
}
function Fc(e = "", t = "") {
  return e === "yes" ? /^yes(?:[,:;\s-]|$)/i.test(t) : e === "no" ? /^no(?:[,:;\s-]|$)/i.test(t) : !1;
}
function ur(e = "", t = {}) {
  const r = Hn(t);
  if (r.length === 0) return e;
  const n = String(e || "").trim().toLowerCase();
  if (!n) return "";
  const o = r.find((s) => s.toLowerCase() === n);
  if (o) return o;
  const i = Ra(n);
  for (const s of Mc)
    if (s.includes(i)) {
      const p = r.filter((a) => s.includes(Ra(a)));
      if (p.length === 1) return p[0];
    }
  if (n === "yes" || n === "no") {
    const s = r.filter((p) => Fc(n, p.toLowerCase()));
    if (s.length === 1) return s[0];
  }
  const l = it.findIndex((s) => {
    const p = s.toLowerCase(), a = n.replace(/\.$/, "");
    return a === p || a === p.slice(0, 3) || s === "September" && a === "sept";
  });
  if (l >= 0) {
    const s = it[l].toLowerCase(), p = s.slice(0, 3), a = r.find((c) => {
      const u = c.toLowerCase().replace(/\.$/, "").trim();
      return u === s || u === p || s === "september" && u === "sept";
    });
    if (a) return a;
  }
  if (Pa.some((s) => n.includes(s)))
    for (const s of Pa) {
      const p = r.find((a) => a.toLowerCase() === s || a.toLowerCase().includes(s));
      if (p) return p;
    }
  const f = r.filter((s) => {
    const p = s.toLowerCase();
    return p.startsWith(`${n} `) || p.includes(`(${n})`);
  });
  return f.length === 1 ? f[0] : "";
}
function xc(e = "", t = {}) {
  const r = Hn(t);
  if (r.length === 0) return "";
  const n = String(e || "").split(/[,;\n|•]+/).map((l) => l.trim()).filter(Boolean);
  if (n.length === 0) return "";
  const o = [], i = /* @__PURE__ */ new Set();
  for (const l of n) {
    const f = ur(l, { ...t, options: r });
    f && !i.has(f.toLowerCase()) && (i.add(f.toLowerCase()), o.push(f));
  }
  return o.join(", ");
}
function Gc(e = "", t = {}) {
  const r = [], n = (i) => {
    const l = String(i || "").trim();
    l && !r.includes(l) && r.push(l);
  };
  n(Yo(e, t));
  const o = $o(e);
  if (o) {
    const i = `${t.label || ""} ${t.name || ""} ${t.placeholder || ""}`.toLowerCase(), l = /\bmonth\b/.test(i) && !/\b(?:year|date|day)\b/.test(i);
    if (/\b(?:year|passing\s*year|grad\s*year)\b/.test(i) && !/\bdate\b/.test(i) && o.year)
      return n(o.year), r;
    if (l && o.monthName || o.monthName && !o.day && !o.year)
      return n(o.monthName), n(o.monthName.slice(0, 3)), o.month && (n(o.month), n(String(Number(o.month)))), r;
    o.day && o.month && o.year ? (n(`${o.year}-${o.month}-${o.day}`), n(`${o.day}/${o.month}/${o.year}`), n(`${o.day}-${o.month}-${o.year}`), n(`${o.month}/${o.day}/${o.year}`), n(`${Number(o.day)} ${o.monthName} ${o.year}`), n(`${Number(o.day)} ${o.monthName.slice(0, 3)} ${o.year}`)) : o.year && n(o.year);
  }
  return n(e), r;
}
function jc(e = [], t = {}) {
  const r = Hn(t);
  if (r.length === 0) return "";
  const n = /* @__PURE__ */ new Set();
  for (const i of e) {
    const l = String((i == null ? void 0 : i.answerText) || i || "").split(/[,;|•]+/);
    for (const f of l) {
      const s = f.trim().toLowerCase();
      s && s.length >= 2 && (n.add(s), s.endsWith(".js") && n.add(s.slice(0, -3)));
    }
  }
  const o = [];
  for (const i of r) {
    const l = i.trim().toLowerCase(), f = l.endsWith(".js") ? l.slice(0, -3) : l;
    (n.has(l) || n.has(f)) && o.push(i);
  }
  return o.join(", ");
}
function kr({
  field: e,
  librarySnapshot: t = null,
  jobContext: r = {}
} = {}) {
  if (!e || !t) return null;
  const { questions: n = [], answers: o = [], links: i = [] } = t;
  if (!Array.isArray(n) || !Array.isArray(o) || !Array.isArray(i) || n.length === 0 || o.length === 0 || i.length === 0) return null;
  const l = String(e.label || "").trim();
  if (!l) return null;
  const f = `${l} ${e.name || ""}`.toLowerCase(), s = /\b(?:specialization|specialisation|major|branch|field\s+of\s+study|stream)\b/.test(f) && !/\bdegree\b/.test(f), p = /\b(?:degree|qualification|education\s+level)\b/.test(f) && !/\b(?:specialization|major|branch|field\s+of\s+study)\b/.test(f), a = /* @__PURE__ */ new Map();
  for (const g of o)
    g != null && g.id && g.active !== !1 && g.approved !== !1 && g.answerText && a.set(String(g.id), g);
  const c = /* @__PURE__ */ new Map();
  for (const g of i) {
    if (!(g != null && g.questionId) || !(g != null && g.answerId) || !a.has(String(g.answerId))) continue;
    const E = String(g.questionId);
    c.has(E) || c.set(E, []), c.get(E).push(g);
  }
  const u = e.type === "select" || e.type === "custom-select" || e.type === "radio-group" || e.type === "checkbox-group";
  if (e.type === "checkbox-group" && /\bskill|technolog|tool|language|framework|stack\b/.test(f)) {
    const g = Array.from(a.values()).filter((M) => M.category === "skills" || M.answerType === "skills"), E = jc(g, e);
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
    if (g && !nr(g.answerText))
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
    const g = `${f} ${r.jobTitle || ""} ${r.jobDescription || ""}`.toLowerCase(), E = [
      { test: /\bsettle\s*up\b|expense|settlement/, key: "project_settleup_url", label: "SettleUp" },
      { test: /\biraya\b|e-?commerce|shopping|fashion/, key: "project_iraya_url", label: "IRAYA" },
      { test: /\breffto\b|robotics|education/, key: "project_reffto_url", label: "Reffto" }
    ];
    for (const M of E)
      if (M.test.test(f)) {
        const x = Array.from(a.values()).find((F) => F.key === M.key);
        if (x && !nr(x.answerText))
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
        if (x && !nr(x.answerText))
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
  for (const g of n) {
    if (g.active === !1) continue;
    const E = c.get(String(g.id));
    if (!E || E.length === 0) continue;
    const M = Rc(l, g.questionText);
    M >= 0.72 && d.push({ question: g, similarity: M, links: E });
  }
  if (d.length === 0) return null;
  d.sort((g, E) => E.similarity - g.similarity);
  const b = d[0], m = b.links.map((g) => ({
    answer: a.get(String(g.answerId)),
    linkPriority: Number(g.priority || 5),
    contextOverride: g.contextOverride || ""
  })).filter((g) => g.answer && !nr(g.answer.answerText));
  if (m.length === 0) return null;
  const h = m.filter(({ answer: g }) => {
    var E;
    return !(s && ((E = g.context) != null && E.startsWith("degree")) || p && g.context === "specialization_only");
  });
  if (h.length === 0) return null;
  const A = String(r.jobTitle || "").toLowerCase(), O = Number(e.maxLength || e.maxlength || 0), N = Lc.test(f), _ = !N && Pc.test(f), S = h.some(
    ({ answer: g }) => g.key === "location_city_state" || g.context === "city_state"
  ), I = h.some(
    ({ answer: g }) => g.key === "location_full" || g.context === "full_address"
  );
  h.sort((g, E) => {
    const M = A && (g.answer.applicableRoles || []).some((G) => A.includes(String(G).toLowerCase())) ? 1 : 0, x = A && (E.answer.applicableRoles || []).some((G) => A.includes(String(G).toLowerCase())) ? 1 : 0;
    if (x !== M) return x - M;
    if (S && I) {
      if (N) {
        const G = g.answer.key === "location_full" || g.answer.context === "full_address" ? 1 : 0, U = E.answer.key === "location_full" || E.answer.context === "full_address" ? 1 : 0;
        if (U !== G) return U - G;
      } else if (_) {
        const G = g.answer.key === "location_city_state" || g.answer.context === "city_state" ? 1 : 0, U = E.answer.key === "location_city_state" || E.answer.context === "city_state" ? 1 : 0;
        if (U !== G) return U - G;
      }
    }
    if (e.type === "tel") {
      const G = g.answer.answerType === "phone" ? 1 : 0, U = E.answer.answerType === "phone" ? 1 : 0;
      if (U !== G) return U - G;
    } else if (e.type === "date") {
      const G = g.answer.answerType === "date" ? 1 : 0, U = E.answer.answerType === "date" ? 1 : 0;
      if (U !== G) return U - G;
    } else if (u) {
      const G = g.answer.answerType === "select" ? 1 : 0, U = E.answer.answerType === "select" ? 1 : 0;
      if (U !== G) return U - G;
    }
    if (e.type === "text" || O > 0 && O <= 220) {
      const G = g.answer.answerType === "short" ? 1 : 0, U = E.answer.answerType === "short" ? 1 : 0;
      if (U !== G) return U - G;
    } else if (e.type === "textarea") {
      const G = g.answer.answerType === "detailed" ? 2 : g.answer.answerType === "medium" ? 1 : 0, U = E.answer.answerType === "detailed" ? 2 : E.answer.answerType === "medium" ? 1 : 0;
      if (U !== G) return U - G;
    }
    return E.linkPriority !== g.linkPriority ? E.linkPriority - g.linkPriority : Number(E.answer.priority || 5) - Number(g.answer.priority || 5);
  });
  const k = h[0].answer;
  if (k.answerType === "phone" || e.type === "tel") {
    const g = h.filter((x) => x.answer.answerType === "phone"), E = g.length > 0 ? g : h, M = vc(E.map((x) => x.answer), e);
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
    if (O > 0) return null;
  }
  if (k.answerType === "date" || e.type === "date") {
    if (u) {
      for (const E of h) {
        const M = Gc(E.answer.answerText, e);
        for (const x of M) {
          const F = ur(x, e);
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
    const g = Yo(k.answerText, e);
    if (g && (!O || g.length <= O))
      return {
        value: g,
        confidence: Number(Math.min(0.95, b.similarity).toFixed(2)),
        source: "personal_library",
        answerId: k.id,
        matchedQuestion: b.question.questionText,
        matchType: b.similarity === 1 ? "exact" : "semantic",
        reason: "Formatted date from your Personal Answer Library."
      };
    if (O > 0 && g.length > O) return null;
  }
  if (u) {
    if (e.type === "checkbox-group") {
      for (const g of h) {
        const E = xc(g.answer.answerText, e);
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
      const E = ur(g.answer.answerText, e);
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
  const v = h[0].answer, L = Dc(v.answerText, O);
  return !L || nr(L) ? null : {
    value: L,
    confidence: Number(Math.min(0.95, b.similarity).toFixed(2)),
    source: "personal_library",
    answerId: v.id,
    matchedQuestion: b.question.questionText,
    matchType: b.similarity === 1 ? "exact" : "semantic",
    reason: "Reused from your approved Personal Answer Library."
  };
}
const Vo = [
  "password",
  "one-time-code",
  "cc-",
  "credit-card",
  "card-",
  "webauthn",
  "bday",
  "sex"
], Ko = new RegExp(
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
), Bc = /\bgender\b/i, $c = /\b(?:date\s*of\s*birth|dob|birth\s*date|birthdate|birthday)\b/i, Yc = new RegExp(
  Ko.source.replace("\\bgender\\b|", ""),
  "i"
), Da = new RegExp(
  Ko.source.replace("\\bdate\\s*of\\s*birth\\b|", "").replace("\\bdob\\b|", "").replace("\\bbirth\\s*date\\b|", "").replace("\\bbirthdate\\b|", "").replace("\\bbirthday\\b|", ""),
  "i"
);
function qo(e, t = "") {
  var r, n, o, i, l;
  return [
    ((r = e == null ? void 0 : e.getAttribute) == null ? void 0 : r.call(e, "name")) || "",
    ((n = e == null ? void 0 : e.getAttribute) == null ? void 0 : n.call(e, "id")) || "",
    (e == null ? void 0 : e.name) || "",
    (e == null ? void 0 : e.id) || "",
    ((o = e == null ? void 0 : e.getAttribute) == null ? void 0 : o.call(e, "data-testid")) || "",
    ((i = e == null ? void 0 : e.getAttribute) == null ? void 0 : i.call(e, "aria-label")) || "",
    ((l = e == null ? void 0 : e.getAttribute) == null ? void 0 : l.call(e, "placeholder")) || "",
    t || ""
  ].join(" ").replace(/[_-]+/g, " ");
}
function va(e, t = "") {
  var o;
  const r = qo(e, t), n = String(((o = e == null ? void 0 : e.getAttribute) == null ? void 0 : o.call(e, "autocomplete")) || (e == null ? void 0 : e.autocomplete) || "").toLowerCase();
  return n && Vo.some((i) => n.includes(i)) ? !1 : Bc.test(r) && !Yc.test(r);
}
function Vc(e, t = "") {
  var i;
  const r = qo(e, t), n = String(((i = e == null ? void 0 : e.getAttribute) == null ? void 0 : i.call(e, "autocomplete")) || (e == null ? void 0 : e.autocomplete) || "").toLowerCase();
  return n && Vo.some((l) => l !== "bday" && n.includes(l)) ? !1 : (n.includes("bday") || $c.test(r)) && !Da.test(r);
}
function ie(e, t = 500) {
  return String(e || "").trim().slice(0, t);
}
function Kc(e) {
  const t = ie(e, 120).replace(/\s+/g, " ");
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
function qc(e) {
  var n;
  const t = /* @__PURE__ */ new Set(), r = [];
  for (const o of mo)
    for (const i of ((n = e == null ? void 0 : e.skills) == null ? void 0 : n[o]) || []) {
      const l = ie(i, 80);
      if (!l) continue;
      const f = l.toLowerCase();
      t.has(f) || (t.add(f), r.push(l));
    }
  return r;
}
function Wc(e = []) {
  const t = e[0];
  return t ? [t.degree, t.field, t.institution].filter(Boolean).join(", ").trim() : "";
}
function Hc(e = []) {
  return e.map((t) => {
    const r = [t.degree, t.field, t.institution].filter(Boolean).join(", "), n = [t.startYear, t.endYear].filter(Boolean).join("–");
    return [r, n, t.grade].filter(Boolean).join(" | ");
  }).filter(Boolean).join(`
`);
}
function zc(e = [], t = []) {
  return [...e || [], ...t || []].map((n) => {
    const o = [n.jobTitle, n.company].filter(Boolean).join(" at "), i = [n.startDate, n.current ? "Present" : n.endDate].filter(Boolean).join(" – "), l = Array.isArray(n.responsibilities) ? n.responsibilities.join("; ") : "";
    return [o, i, l].filter(Boolean).join(" — ");
  }).filter(Boolean).join(`
`);
}
function Jc(e = []) {
  return e.map((t) => [t.name, t.description].filter(Boolean).join(" — ")).filter(Boolean).join(`
`);
}
function Xc(e = []) {
  return e.map((t) => [t.name, t.issuer, t.date].filter(Boolean).join(" — ")).filter(Boolean).join(`
`);
}
function Qc(e = []) {
  return e.map((t) => [t.title, t.description].filter(Boolean).join(" — ")).filter(Boolean).join(`
`);
}
function Zc(e = []) {
  return e.map((t) => [t.name, t.proficiency].filter(Boolean).join(" (") + (t.proficiency ? ")" : "")).filter((t) => t && t !== ")").join(", ");
}
const el = /* @__PURE__ */ new Set([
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
]), tl = /* @__PURE__ */ new Set([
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
]), rl = /* @__PURE__ */ new Set(["in", "uk", "us", "au", "de", "fr", "nl"]);
function nl(e) {
  const t = String(e || "").trim().toLowerCase().replace(/\./g, "");
  return !t || rl.has(t) ? !1 : el.has(t) || tl.has(t);
}
const al = /* @__PURE__ */ new Set([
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
function ol(e) {
  const t = ie(e, 160);
  if (!t)
    return { full: "", city: "", state: "", country: "" };
  const r = t.split(",").map((n) => n.trim()).filter(Boolean);
  if (r.length === 1)
    return { full: t, city: "", state: "", country: "" };
  if (r.length === 2) {
    const n = r[1].toLowerCase();
    return al.has(n) ? { full: t, city: r[0], state: "", country: r[1] } : nl(r[1]) ? { full: t, city: r[0], state: r[1], country: "" } : { full: t, city: r[0], state: "", country: r[1] };
  }
  return {
    full: t,
    city: r[0],
    state: r[1],
    country: r[2]
  };
}
function il(e) {
  var c, u, d, b, m, h, A, O, N, _, S;
  const t = e || {}, r = Kc((c = t.personal) == null ? void 0 : c.fullName), n = ol((u = t.personal) == null ? void 0 : u.location), o = qc(t), i = ((d = t.education) == null ? void 0 : d[0]) || {}, l = Array.isArray(t.experience) ? t.experience : [], f = l.find((I) => I && I.current === !0) || null, s = l.find((I) => I && I.current !== !0 && I !== f) || null, p = f || l[0] || {}, a = ((b = t.internships) == null ? void 0 : b[0]) || {};
  return {
    fullName: r.fullName,
    firstName: r.firstName,
    middleName: r.middleName,
    lastName: r.lastName,
    headline: ie(((m = t.personal) == null ? void 0 : m.headline) || t.headline, 180),
    email: ie((h = t.personal) == null ? void 0 : h.email, 254),
    phone: ie((A = t.personal) == null ? void 0 : A.phone, 40),
    location: n.full,
    city: n.city,
    state: n.state,
    country: n.country,
    linkedin: ie((O = t.links) == null ? void 0 : O.linkedin, 300),
    github: ie((N = t.links) == null ? void 0 : N.github, 300),
    portfolio: ie(
      ((_ = t.links) == null ? void 0 : _.portfolio) || ((S = t.links) == null ? void 0 : S.otherWebsite),
      300
    ),
    summary: ie(t.summary, 2500),
    skillsList: o,
    skillsText: o.join(", "),
    educationInstitution: ie(i.institution, 200),
    educationDegree: ie(i.degree, 160),
    educationField: ie(i.field, 160),
    educationStartYear: ie(i.startYear, 16),
    educationEndYear: ie(i.endYear, 16),
    educationGrade: ie(i.grade, 40),
    educationSummary: Wc(t.education),
    educationAll: Hc(t.education),
    currentCompany: ie(f == null ? void 0 : f.company, 200),
    currentTitle: ie(f == null ? void 0 : f.jobTitle, 160),
    previousCompany: ie(s == null ? void 0 : s.company, 200),
    previousTitle: ie(s == null ? void 0 : s.jobTitle, 160),
    latestExperienceCompany: ie(p.company, 200),
    latestExperienceTitle: ie(p.jobTitle, 160),
    experienceAll: zc(t.experience, t.internships),
    internshipCompany: ie(a.company, 200),
    internshipTitle: ie(a.jobTitle, 160),
    projectsAll: Jc(t.projects),
    certificationsAll: Xc(t.certifications),
    achievementsAll: Qc(t.achievements),
    languagesText: Zc(t.languages)
  };
}
const ar = new RegExp(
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
), sl = /^(?:bday|sex|cc-|one-time-code|current-password|new-password)/i, cl = /^(?:unlabeled\s*field|field|input|value|answer|other|details?|info|information|text|response|notes?)$/i, ll = Object.freeze({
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
function ul(e = "") {
  const t = String(e || "").trim().toLowerCase().split(/\s+/).pop();
  return t ? sl.test(t) ? { sensitive: !0, token: t } : ll[t] || null : null;
}
function Wo(e) {
  return [e.label, e.name, e.id].filter(Boolean).join(" ").replace(/[_-]+/g, " ").toLowerCase();
}
const dl = /\b(?:reference|referee|emergency|manager|supervisor|mentor|parent|father|mother|guardian|spouse|partner|referrer|referral|recruiter|hr\s+contact|hiring\s+manager|employer|company|organization|organisation|school|university|college|institution|witness|contact\s*person)\b/i;
function Lr(e) {
  return !Ys.test(e);
}
function Pe(e) {
  return !dl.test(e);
}
function fl(e) {
  if (!e) return !1;
  if (e.category === ht.COVER_LETTER) return !0;
  const t = Wo(e);
  return /\bcover[\s_-]*letter\b|\bmotivation\s*letter\b/.test(t);
}
function _t(e, t = "") {
  const r = t ? `${e} ${t}` : e;
  return !Vs.test(r);
}
const pl = [
  {
    source: "personal.firstName",
    confidence: 0.94,
    test: (e) => Lr(e) && /\bfirst\s*name\b|\bgiven\s*name\b|\bfname\b/.test(e),
    getValue: (e) => e.firstName
  },
  {
    source: "personal.middleName",
    confidence: 0.92,
    test: (e) => Lr(e) && /\bmiddle\s*name\b|\bmname\b/.test(e),
    getValue: (e) => e.middleName
  },
  {
    source: "personal.lastName",
    confidence: 0.94,
    test: (e) => Lr(e) && /\blast\s*name\b|\bsurname\b|\bfamily\s*name\b|\blname\b/.test(e),
    getValue: (e) => e.lastName
  },
  {
    source: "personal.fullName",
    confidence: 0.93,
    test: (e) => Lr(e) && !/\b(?:pronunciation|pronounce|phonetic|nickname|alias|maiden|meaning|origin|how\s+do\s+you\s+pronounce)\b/.test(
      e
    ) && /\bfull\s*name\b|\byour\s*name\b|\bcandidate\s*name\b|\bapplicant\s*name\b|^name\b|\bid\s*name\b/.test(
      e
    ),
    getValue: (e) => e.fullName
  },
  {
    source: "personal.email",
    confidence: 0.96,
    test: (e, t) => Pe(e) && (t.type === "email" || /\be\s*mail\b|\bemail\s*address\b/.test(e)),
    getValue: (e) => e.email
  },
  {
    source: "personal.phone",
    confidence: 0.95,
    test: (e, t) => Pe(e) && (t.type === "tel" || /\bphone\b|\bmobile\b|\btelephone\b|\bwhatsapp\b|\bcontact\s*(?:number|no\.?)\b|\bphone\s*(?:number|no\.?)\b|\bmobile\s*(?:number|no\.?)\b|\bph\.?\s*no\.?\b/.test(
      e
    )),
    getValue: (e) => e.phone
  },
  {
    source: "links.linkedin",
    confidence: 0.96,
    test: (e) => Pe(e) && /\blinkedin\b/.test(e) && !/\b(?:username|handle)\b/.test(e),
    getValue: (e) => e.linkedin
  },
  {
    source: "links.github",
    confidence: 0.96,
    test: (e) => Pe(e) && /\bgithub\b|\bcode\s*repository\b|\bgit\s*repo/.test(e) && !/\b(?:username|handle)\b/.test(e),
    getValue: (e) => e.github
  },
  {
    source: "links.portfolio",
    confidence: 0.88,
    test: (e) => Pe(e) && /\bportfolio\b|\bpersonal\s*website\b|\bwebsite\b/.test(e),
    getValue: (e) => e.portfolio
  },
  {
    source: "personal.location.city",
    confidence: 0.86,
    test: (e) => Pe(e) && /\bcity\b/.test(e),
    getValue: (e) => e.city
  },
  {
    source: "personal.location.state",
    confidence: 0.82,
    test: (e) => Pe(e) && /\bstate\b|\bprovince\b/.test(e) && !/\bstatement\b/.test(e),
    getValue: (e) => e.state
  },
  {
    source: "personal.location.country",
    confidence: 0.84,
    test: (e) => Pe(e) && /\bcountry\b/.test(e),
    getValue: (e) => e.country
  },
  {
    source: "personal.location",
    confidence: 0.86,
    test: (e) => Pe(e) && /\blocation\b|\bcurrent\s*address\b|\baddress\b/.test(e),
    getValue: (e) => e.location
  },
  {
    source: "personal.headline",
    confidence: 0.88,
    test: (e, t) => Pe(e) && (t.type === "text" || t.type === "textarea") && /\b(?:professional\s*)?headline\b|\bprofile\s*title\b/.test(e),
    getValue: (e) => e.headline
  },
  {
    source: "summary",
    confidence: 0.8,
    test: (e, t) => Pe(e) && t.type === "textarea" && !Kn.test(e) && /\bsummary\b|\bprofessional\s*summary\b|\bobjective\b|\bbio\b/.test(e),
    getValue: (e) => e.summary
  },
  {
    source: "skills",
    confidence: 0.82,
    test: (e, t) => Pe(e) && (t.type === "text" || t.type === "textarea") && /\bskills?\b|\btech\s*stack\b|\btechnologies\b/.test(e),
    getValue: (e) => e.skillsText
  },
  {
    source: "education.institution",
    confidence: 0.86,
    test: (e, t) => _t(e, t == null ? void 0 : t.sectionHeading) && t.type !== "url" && t.type !== "email" && t.type !== "tel" && !/\b(?:website|url|link|email|phone|contact|address|city|state|province|country|location|zip|postal)\b/.test(e) && /\buniversity\b|\bcollege\b|\bschool\b|\binstitution\b|\binstitute\b/.test(e),
    getValue: (e) => e.educationInstitution
  },
  {
    source: "education.degree",
    confidence: 0.86,
    test: (e, t) => _t(e, t == null ? void 0 : t.sectionHeading) && /\bdegree\b|\bhighest\s*qualification\b|\bqualification\b/.test(e),
    getValue: (e) => e.educationDegree
  },
  {
    source: "education.field",
    confidence: 0.86,
    test: (e, t) => _t(e, t == null ? void 0 : t.sectionHeading) && /\bfield\s*of\s*study\b|\bmajor\b|\bdiscipline\b|\bbranch\b|\bspecialization\b|\bstream\b|\bcourse\b|\bdepartment\b/.test(e),
    getValue: (e) => e.educationField
  },
  {
    source: "education.grade",
    confidence: 0.78,
    test: (e, t) => _t(e, t == null ? void 0 : t.sectionHeading) && /\bgpa\b|\bcgpa\b|\bgrade\b|\b(?:academic|college|degree|graduation|aggregate)\s*percentage\b/.test(e),
    getValue: (e) => e.educationGrade
  },
  {
    source: "education.startYear",
    confidence: 0.86,
    test: (e, t) => _t(e, t == null ? void 0 : t.sectionHeading) && (t.type === "text" || t.type === "number" || t.type === "select" || t.type === "custom-select") && ((t == null ? void 0 : t.sectionKind) === "education" || /\beducation|school|university|college|academic\b/i.test(`${e} ${(t == null ? void 0 : t.sectionHeading) || ""}`)) && /\bstart\s*year\b|\byear\s*of\s*joining\b|\badmission\s*year\b/.test(e),
    getValue: (e) => e.educationStartYear
  },
  {
    source: "education.endYear",
    confidence: 0.86,
    test: (e, t) => _t(e, t == null ? void 0 : t.sectionHeading) && (t.type === "text" || t.type === "number" || t.type === "select" || t.type === "custom-select" || t.type === "radio-group") && /\bgraduation\s*year\b|\byear\s*of\s*(?:passing|graduation|completion)\b|\bpassing\s*year\b|\bexpected\s*graduation\b|\bend\s*year\b|\bbatch\b/.test(e),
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
    test: (e, t) => _t(e, t == null ? void 0 : t.sectionHeading) && /\binternship\s*company\b/.test(e),
    getValue: (e) => e.internshipCompany
  },
  {
    source: "experience",
    confidence: 0.7,
    test: (e, t) => Pe(e) && t.type === "textarea" && /\bwork\s*experience\b|\bexperience\s*summary\b/.test(e),
    getValue: (e) => e.experienceAll
  },
  {
    source: "projects",
    confidence: 0.72,
    test: (e, t) => Pe(e) && t.type === "textarea" && /\bprojects?\b/.test(e),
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
function bl(e = [], t = "") {
  if (!Array.isArray(e) || e.length === 0) return !0;
  const r = String(t || "").split(/[\n,;]+/).map((n) => n.trim().toLowerCase()).filter(Boolean);
  return r.length === 0 ? !1 : r.some(
    (n) => e.some((o) => {
      const i = String((o == null ? void 0 : o.label) || "").trim().toLowerCase(), l = String((o == null ? void 0 : o.value) || "").trim().toLowerCase();
      return i === n || l === n;
    })
  );
}
function Ho({
  fields: e = [],
  profile: t = null,
  answerMemories: r = [],
  personalLibrary: n = null,
  jobContext: o = {},
  hasUploadedResume: i = !1,
  deferRepeatableSections: l = !1
}) {
  const f = il(t), s = [], p = (a, c) => {
    var b;
    if (!Array.isArray(r) || r.length === 0 || Vr(a.label || c)) return null;
    const u = Ec(a.label, r);
    if (!u) return null;
    const d = String(u.entry.answerText || "").trim();
    return !d || (b = a.options) != null && b.length && !bl(a.options, d) ? null : {
      value: d,
      confidence: u.exact ? 0.94 : 0.88,
      source: u.entry.source === "local_memory" ? "local_memory" : "answer_memory",
      exact: u.exact
    };
  };
  for (const a of e) {
    const c = Wo(a), u = {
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
        ...u,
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
    if (l && a.insideRepeatableSection) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...u,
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
    if (a.type === "file" || a.category === ht.RESUME_UPLOAD) {
      const S = a.category === ht.RESUME_UPLOAD && !a.isAutofillHelperFile, I = a.isAutofillHelperFile ? "resume_autofill_helper" : S ? "resume_upload" : "other_file_upload", k = a.isAutofillHelperFile ? "Optional resume-parser shortcut — use the required Resume upload field instead." : S ? i ? "Your resume is saved in Autofy, but browsers require selecting local files manually." : "Upload a resume in Autofy, then select the file manually on this form." : "Non-resume file upload — select the requested document manually on this form.";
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
        reason: k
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
    if ((a.type === "checkbox" || a.type === "checkbox-group") && Ro.test(`${c} ${a.legalContext || ""}`)) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...u,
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
      const S = `${a.groupLabel} ${a.name || ""}`.toLowerCase(), I = va(a, a.groupLabel), k = !I && ar.test(S), v = !I && (a.category === ht.EMPLOYMENT_QUESTIONS || Sn.test(S)), L = n && !k ? kr({
        field: { ...a, label: a.groupLabel, type: "radio-group", options: a.groupOptions },
        librarySnapshot: n,
        jobContext: o
      }) : null;
      if (L != null && L.value) {
        const g = ur(L.value, {
          options: [{ label: a.label, value: a.label }]
        }), E = !g && a.id && a.id.startsWith("nameval:") ? ur(L.value, {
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
            ...u,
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
          ...u,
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
          ...u,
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
    if (a.type === "checkbox" && a.groupLabel && Array.isArray(a.groupOptions) && a.groupOptions.length >= 2 && !ar.test(`${a.groupLabel} ${a.name || ""}`)) {
      const S = n ? kr({
        field: { ...a, label: a.groupLabel, type: "checkbox-group", options: a.groupOptions },
        librarySnapshot: n,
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
            ...u,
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
          ...u,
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
    const d = ul(a.autocomplete), b = d && !d.sensitive && !Pe(c) ? null : d;
    if (!(b != null && b.sensitive) && (a.type === "text" || a.type === "textarea") && /\b(?:current|present)\s*(?:company|employer|organi[sz]ation)\b/.test(c) && f.currentCompany) {
      const S = String(a.currentValue || "").trim(), I = S.toLowerCase() === f.currentCompany.toLowerCase();
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...u,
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
        ...u,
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
    if (a.category === ht.EMPLOYMENT_QUESTIONS || Sn.test(c) || b != null && b.sensitive) {
      if (!ar.test(c) && (!(b != null && b.sensitive) || Vc(a, c) || va(a, c)) && n) {
        const k = kr({
          field: a,
          librarySnapshot: n,
          jobContext: o
        });
        if (k != null && k.value) {
          const v = String(a.currentValue || "").trim(), L = v && v.toLowerCase() === k.value.toLowerCase();
          s.push({
            fieldId: a.id,
            label: a.label,
            type: a.type,
            category: a.category,
            required: !!a.required,
            ...u,
            status: L ? V.ALREADY_POPULATED : v ? V.CONFLICT_EXISTING : V.READY,
            proposedValue: k.value,
            currentValue: v,
            matchSource: "personal_library",
            confidence: k.confidence,
            approved: !v,
            allowOverwrite: !1,
            reason: L ? "Field already matches your Personal Answer Library." : v ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your approved Personal Answer Library."
          });
          continue;
        }
      }
      const I = !(b != null && b.sensitive) && !Vr(a.label || c) ? p(a, c) : null;
      if (I && I.source === "local_memory" && !a.currentValue) {
        s.push({
          fieldId: a.id,
          label: a.label,
          type: a.type,
          category: a.category,
          required: !!a.required,
          ...u,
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
        ...u,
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
    if (n && !ar.test(c)) {
      const S = kr({
        field: a,
        librarySnapshot: n,
        jobContext: o
      });
      if (S != null && S.value) {
        const I = String(a.currentValue || "").trim(), k = I && a.type === "tel" ? La(
          I,
          S.value,
          a.hasCountryCodeSibling ? { hasSibling: !0, dialCode: a.detectedCountryCode || "" } : null
        ) : null;
        if (k != null && k.countryMismatch) {
          s.push({
            fieldId: a.id,
            label: a.label,
            type: a.type,
            category: a.category,
            required: !!a.required,
            ...u,
            status: V.MANUAL_ACTION_REQUIRED,
            proposedValue: "",
            currentValue: I,
            matchSource: "personal_library",
            confidence: 0,
            approved: !1,
            allowOverwrite: !1,
            reason: k.reason
          });
          continue;
        }
        const v = I && (I.toLowerCase() === S.value.toLowerCase() || !!(k != null && k.match));
        s.push({
          fieldId: a.id,
          label: a.label,
          type: a.type,
          category: a.category,
          required: !!a.required,
          ...u,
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
    if (ar.test(c)) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...u,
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
    if (a.category === ht.OPEN_ENDED_QUESTION || (a.type === "textarea" || a.type === "text") && Kn.test(c)) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: ht.OPEN_ENDED_QUESTION,
        required: !!a.required,
        status: V.MANUAL_ACTION_REQUIRED,
        ...u,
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
      if (!(cl.test(S) && !a.name && a.type !== "email" && a.type !== "tel")) {
        for (const k of pl)
          if (k.test(c, a)) {
            m = k;
            break;
          }
      }
    }
    if (!m) {
      const S = p(a, c);
      if (S) {
        const I = String(a.currentValue || "").trim(), k = I && I.toLowerCase() === S.value.toLowerCase();
        s.push({
          fieldId: a.id,
          label: a.label,
          type: a.type,
          category: a.category,
          required: !!a.required,
          ...u,
          status: k ? V.ALREADY_POPULATED : I ? V.CONFLICT_EXISTING : V.READY,
          proposedValue: S.value,
          currentValue: I,
          matchSource: "answer_memory",
          confidence: S.confidence,
          approved: !I,
          allowOverwrite: !1,
          reason: k ? "Field already matches your saved answer." : I ? "Already contains a different value. Approve explicitly to overwrite." : "Matched from your saved Answer Memory."
        });
        continue;
      }
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        ...u,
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
        getAttribute(k) {
          return k === "maxlength" ? S > 0 ? String(S) : null : k === "inputmode" ? a.inputMode || "" : k === "pattern" ? a.pattern || "" : null;
        }
      };
      if (A = Bo(A, I, {
        hasCountryCodeSibling: !1
      }), S > 0 && A.length > S) {
        s.push({
          fieldId: a.id,
          label: a.label,
          type: a.type,
          category: a.category,
          required: !!a.required,
          ...u,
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
          ...u,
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
        ...u,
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
    const O = m.confidence, N = String(a.currentValue || "").trim(), _ = N && m.source === "personal.phone" ? La(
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
        ...u,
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
        confidence: O,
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
        ...u,
        proposedValue: A,
        currentValue: N,
        matchSource: m.source,
        confidence: O,
        approved: !1,
        allowOverwrite: !1,
        reason: "Already contains a different value. Approve explicitly to overwrite."
      });
      continue;
    }
    if (O >= $r.HIGH) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        status: V.READY,
        ...u,
        proposedValue: A,
        currentValue: "",
        matchSource: m.source,
        confidence: O,
        approved: !0,
        allowOverwrite: !1,
        reason: "High-confidence match from saved profile."
      });
      continue;
    }
    if (O >= $r.MEDIUM) {
      s.push({
        fieldId: a.id,
        label: a.label,
        type: a.type,
        category: a.category,
        required: !!a.required,
        status: V.NEEDS_REVIEW,
        ...u,
        proposedValue: A,
        currentValue: "",
        matchSource: m.source,
        confidence: O,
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
      confidence: O,
      approved: !1,
      allowOverwrite: !1,
      reason: "Confidence too low for autofill."
    });
  }
  return s;
}
const Ma = "autofy_job_documents_v1", Fa = /* @__PURE__ */ new Map();
function yl(e) {
  var t, r;
  return e || (typeof chrome < "u" && ((r = (t = chrome.storage) == null ? void 0 : t.local) != null && r.get) ? chrome.storage.local : null);
}
function ml(e = "") {
  const t = String(e || "").trim();
  return t ? `${Ma}:${t}` : Ma;
}
function zo({
  url: e = "",
  jobTitle: t = "",
  companyName: r = "",
  tabId: n = null
} = {}) {
  let o = "";
  try {
    const f = new URL(String(e || "")), s = f.hostname.replace(/^www\./i, "").toLowerCase(), p = f.pathname.match(/(\d{5,15}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
    p ? o = `${s}:${p[1].toLowerCase()}` : o = `${s}:${f.pathname.replace(/\/+$/, "").toLowerCase().slice(0, 90)}`;
  } catch {
    o = "";
  }
  const i = String(r || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40), l = String(t || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
  return o && (i || l) ? `job_${o}_${i || "role"}_${l || "open"}`.slice(0, 160) : o ? `job_${o}`.slice(0, 160) : i || l ? `job_${i || "org"}_${l || "role"}`.slice(0, 160) : `job_tab_${Number.isInteger(n) ? n : "current"}`;
}
async function gl(e, t) {
  const r = ml(e), n = yl(t);
  if (!n)
    return { ...Fa.get(r) || {} };
  try {
    const o = await n.get(r), i = o == null ? void 0 : o[r];
    return i && typeof i == "object" ? { ...i } : {};
  } catch {
    return { ...Fa.get(r) || {} };
  }
}
async function Jo(e = "", t = "", { storageArea: r } = {}) {
  const n = String(e || "").trim(), o = String(t || "").trim();
  if (!n || !o) return null;
  const l = (await gl(n, r))[o] || null;
  return !l || l.userId !== n || l.jobContextId !== o ? null : l;
}
async function _l(e = "", t = "", r = null, { storageArea: n } = {}) {
  const o = {
    mode: "original",
    jobContextId: t || "",
    resumeId: (r == null ? void 0 : r.id) || (r == null ? void 0 : r._id) || null,
    fileName: (r == null ? void 0 : r.originalFileName) || "Resume.pdf",
    optimizedResumeId: null,
    isJobSpecific: !1
  };
  if (!e || !t)
    return o;
  const i = await Jo(e, t, { storageArea: n });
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
async function hl(e = "", { jobContextId: t = "", optimizedResumeId: r = null } = {}, { storageArea: n } = {}) {
  if (!r)
    return { ok: !0, mode: "original" };
  const o = await Jo(e, t, { storageArea: n });
  return !o || o.userId !== String(e || "").trim() || o.jobContextId !== String(t || "").trim() || o.status !== "active" || !o.useJobSpecificResume || o.jobSpecificResumeId !== r ? {
    ok: !1,
    error: "Selected document does not match this active job context. Upload aborted to prevent cross-job leakage."
  } : { ok: !0, mode: "job_specific", binding: o };
}
async function Sl(e) {
  if (!e) return "";
  if (typeof e.arrayBuffer == "function") {
    const t = await e.arrayBuffer(), r = new Uint8Array(t);
    let n = "";
    const o = 32768;
    for (let i = 0; i < r.length; i += o)
      n += String.fromCharCode(...r.subarray(i, i + o));
    return btoa(n);
  }
  return "";
}
function Xo(e = []) {
  const t = [], r = [], n = [];
  for (const o of Array.isArray(e) ? e : []) {
    if (!o || !o.id) continue;
    const i = String(o.type || "").toLowerCase();
    if (fl(o)) {
      i === "file" ? n.push(o) : (i === "textarea" || i === "text" || i === "") && r.push(o);
      continue;
    }
    i === "file" && o.category === "resume_upload" && t.push(o);
  }
  return {
    resumeUploadFields: t,
    coverLetterTextFields: r,
    coverLetterFileFields: n,
    hasCoverLetterField: r.length > 0 || n.length > 0
  };
}
async function Qo({
  userId: e,
  jobContextId: t,
  originalResume: r,
  targetTabId: n,
  resumeUploadFields: o = [],
  downloadOriginal: i,
  downloadJobSpecific: l,
  uploadFile: f,
  storageArea: s
}) {
  var O;
  if (!o.length || !n)
    return { attempted: !1, ok: !1, results: [] };
  const p = await _l(e, t, r, {
    storageArea: s
  });
  if (!p.resumeId && !r)
    return { attempted: !1, ok: !1, results: [], reason: "No resume uploaded yet." };
  const a = await hl(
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
  const u = await Sl(c.blob), d = p.isJobSpecific ? p.fileName : c.fileName || (r == null ? void 0 : r.originalFileName) || "Resume.pdf", b = ((O = c.blob) == null ? void 0 : O.type) || (/\.docx$/i.test(d) ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "application/pdf"), m = [];
  let h = !1, A = !1;
  for (const N of o.slice(0, 2)) {
    const _ = await f(n, {
      fieldId: N.id,
      fileKind: "resume",
      fileName: d,
      mimeType: b,
      base64Data: u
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
const Tl = $r.HIGH;
function Al(e = {}) {
  const t = e == null ? void 0 : e.autofillMode, r = !!(e != null && e.aiAnswersOptIn);
  return t === Ye.ASK_FIRST ? Ye.ASK_FIRST : t === Ye.AUTO_WITH_AI_ANSWERS && r ? Ye.AUTO_WITH_AI_ANSWERS : Ye.AUTO_HIGH_CONFIDENCE;
}
function Mr(e = {}) {
  return !!(e != null && e.autofillConsentGranted) && !!(e != null && e.aiAnswersOptIn) && Al(e) === Ye.AUTO_WITH_AI_ANSWERS;
}
const Zo = /* @__PURE__ */ new Set([
  "text",
  "textarea",
  "select",
  "custom-select",
  "radio-group",
  "checkbox-group"
]), wl = /* @__PURE__ */ new Set([
  "resume_upload",
  "resume_autofill_helper",
  "other_file_upload",
  "legal_declaration",
  "manual_only_question",
  "unstable_locator",
  "custom_combobox"
]);
function zn(e) {
  return !e || e.alreadyCompletedInSession || !Zo.has(e.type) || wl.has(e.matchSource) || e.status === V.ALREADY_POPULATED || e.status === V.CONFLICT_EXISTING ? !1 : e.matchSource === "open_ended_question" || e.status === V.SKIPPED || e.status === V.NEEDS_REVIEW || e.status === V.MANUAL_ACTION_REQUIRED && e.matchSource !== "manual_only_question";
}
function ei(e = []) {
  return (Array.isArray(e) ? e : []).filter((t) => zn(t)).slice(0, 25).map((t) => ({
    fieldId: t.fieldId,
    label: t.label,
    fieldType: Zo.has(t.type) ? t.type : "textarea",
    ...Array.isArray(t.options) && t.options.length > 0 ? { options: t.options.map((r) => String((r == null ? void 0 : r.label) || (r == null ? void 0 : r.value) || "").trim()).filter(Boolean).slice(0, 60) } : {}
  }));
}
function ti(e = [], t = []) {
  const r = /* @__PURE__ */ new Map();
  for (const n of Array.isArray(t) ? t : [])
    n != null && n.fieldId && r.set(n.fieldId, n);
  return (Array.isArray(e) ? e : []).map((n) => {
    const o = r.get(n.fieldId);
    return !o || !zn(n) ? n : o.status === _n.SENSITIVE ? {
      ...n,
      matchSource: "manual_only_question",
      aiStatus: _n.SENSITIVE,
      aiAnswer: "",
      aiConfidence: 0,
      aiEvidenceSources: [],
      aiMissingInfo: o.missingInformation || ["Sensitive or personal question — answer manually."],
      aiWarnings: [],
      reason: "Sensitive or personal question — answer manually."
    } : {
      ...n,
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
function ri(e) {
  return !!(e && zn(e) && !e.alreadyCompletedInSession && e.aiStatus === _n.READY && e.aiConfidence >= Tl && typeof e.aiAnswer == "string" && e.aiAnswer.trim().length > 0 && (!Array.isArray(e.aiWarnings) || e.aiWarnings.length === 0));
}
function El(e = [], { allowAiAnswers: t = !1 } = {}) {
  return (Array.isArray(e) ? e : []).filter((r) => !r || r.alreadyCompletedInSession ? !1 : !!(r.status === V.READY && r.confidence >= $r.HIGH && typeof r.proposedValue == "string" && r.proposedValue.trim().length > 0 || t && ri(r)));
}
function ni(e = [], { allowAiAnswers: t = !1 } = {}) {
  const r = El(e, { allowAiAnswers: t }), n = new Set(r.map((o) => o.fieldId));
  return (Array.isArray(e) ? e : []).map((o) => {
    const i = t && ri(o);
    return {
      fieldId: o.fieldId,
      label: o.label,
      expectedType: o.expectedType || o.type || "",
      expectedName: o.expectedName || "",
      expectedLabel: o.expectedLabel || o.label || "",
      ...o.sectionHeading ? { sectionHeading: o.sectionHeading } : {},
      matchSource: o.matchSource || null,
      approved: n.has(o.fieldId),
      value: i ? o.aiAnswer : o.proposedValue || "",
      allowOverwrite: !1,
      reason: i ? `Grounded AI answer (${Math.round(o.aiConfidence * 100)}% confidence).` : o.reason || ""
    };
  });
}
const Il = "autofy_agent_session:", Nl = "autofy_agent_tab_sessions:", Ol = 20, kn = /* @__PURE__ */ new Map();
function ai(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Cl(e) {
  const t = String(e || "").trim();
  return t ? `${Il}${t}` : null;
}
function kl(e) {
  const t = String(e || "").trim();
  return t ? `${Nl}${t}` : null;
}
function Ll({ userId: e, job: t = {}, tabId: r = null, taskId: n = null, mode: o = "autonomous", portalId: i = "" } = {}) {
  const l = (/* @__PURE__ */ new Date()).toISOString();
  return {
    id: n || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    taskId: n || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    workflow: "auto_apply",
    mode: o === "assisted" ? "assisted" : "autonomous",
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
    startedAt: l,
    updatedAt: l
  };
}
async function Pl(e, { chromeApi: t = ai() } = {}) {
  var o;
  const r = Cl(e == null ? void 0 : e.userId);
  if (!r || !e) return null;
  const n = { ...e, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
  if (kn.set(r, n), (o = t == null ? void 0 : t.storage) != null && o.local)
    try {
      await t.storage.local.set({ [r]: n });
    } catch {
    }
  return await Ul(n, { chromeApi: t }), n;
}
async function Ul(e, { chromeApi: t = ai() } = {}) {
  var p, a;
  const r = kl(e == null ? void 0 : e.userId), n = (e == null ? void 0 : e.taskId) || (e == null ? void 0 : e.id);
  if (!r || !n) return null;
  let o = kn.get(r) || {};
  if ((p = t == null ? void 0 : t.storage) != null && p.local)
    try {
      const c = await t.storage.local.get(r);
      c != null && c[r] && typeof c[r] == "object" && (o = c[r]);
    } catch {
    }
  const i = { ...e, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, l = { ...o, [n]: i }, f = Object.entries(l).sort((c, u) => {
    var d, b;
    return Date.parse(((d = u[1]) == null ? void 0 : d.updatedAt) || 0) - Date.parse(((b = c[1]) == null ? void 0 : b.updatedAt) || 0);
  }).slice(0, Ol), s = Object.fromEntries(f);
  if (kn.set(r, s), (a = t == null ? void 0 : t.storage) != null && a.local)
    try {
      await t.storage.local.set({ [r]: s });
    } catch {
    }
  return i;
}
const Rl = "autofy_app_history:", Dl = "autofy_auto_apply_history:", vl = 20, me = Object.freeze({
  FILL_ASSISTED: "fill_assisted",
  AUTO_APPLY: "auto_apply"
}), oi = /* @__PURE__ */ new Map(), Ml = /* @__PURE__ */ new Set([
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
]), Fl = /\b(salary|ctc|compensation|expected pay|pay rate|hourly rate|notice period|joining date|start date|availab|relocat|work auth|authorized to work|visa|sponsor|citizenship|why (do you want|should we hire|this company|this role|join)|cover letter|tell us about yourself|describe your|relevant experience|strengths|weaknesses|agree|certify|declare|signature|acknowledge|consent|dob|birth|gender|pronoun|race|ethnic|veteran|disab|marital|criminal|background check|ssn|tax id|pan|aadhaar|passport|national id)\b/i, xl = /* @__PURE__ */ new Set([
  "open_ended_question",
  "manual_only_question",
  "legal_declaration",
  "cover_letter",
  "resume_upload"
]);
function ii(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function si(e, t = me.FILL_ASSISTED) {
  const r = String(e || "").trim();
  return r ? `${t === me.AUTO_APPLY ? Dl : Rl}${r}` : null;
}
function xa(e) {
  return String(e || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function Gl({ label: e = "", matchSource: t = "" } = {}) {
  if (xl.has(t))
    return { blocked: !0, reason: "Job-specific or manual-only field — never blindly reused." };
  const r = `${e} ${t}`;
  return Sn.test(r) || Ro.test(r) || Kn.test(r) || Fl.test(r) ? {
    blocked: !0,
    reason: "Sensitive or context-dependent answer — confirm manually for each job."
  } : { blocked: !1, reason: "" };
}
function jl(e = {}) {
  const t = String(e.label || "").trim(), r = String(e.matchSource || "").trim(), n = String(e.value ?? "").trim(), o = Gl({ label: t, matchSource: r });
  return o.blocked ? { category: "context_dependent", reason: o.reason } : !n || n.length > 240 ? { category: "skip", reason: "Empty or too long for safe reuse." } : Ml.has(r) ? { category: "reusable_personal", reason: "Reusable profile/contact field." } : r && !r.startsWith("education.") && !r.startsWith("experience.") ? { category: "skip", reason: "Not marked safe for automatic cross-job reuse." } : /^(education|experience)\./.test(r) ? { category: "reusable_personal", reason: "Verified background entry." } : { category: "skip", reason: "Context-dependent or custom field." };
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
function Bl(e = "") {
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
function Mt({
  userId: e,
  workflow: t = me.FILL_ASSISTED,
  url: r = "",
  domain: n = "",
  companyName: o = "",
  jobTitle: i = "",
  location: l = "",
  status: f = De.IN_PROGRESS,
  coverLetterStatus: s = "none",
  pendingQuestionsCount: p = 0,
  resume: a = null,
  plan: c = [],
  fillResults: u = [],
  now: d = (/* @__PURE__ */ new Date()).toISOString()
} = {}) {
  const b = t === me.AUTO_APPLY ? me.AUTO_APPLY : me.FILL_ASSISTED, m = Hs(r) || "", h = Qr(r) || "", A = /* @__PURE__ */ new Map();
  for (const L of Array.isArray(c) ? c : [])
    L != null && L.fieldId && A.set(L.fieldId, L);
  const O = [], N = [], _ = /* @__PURE__ */ new Set(), S = /* @__PURE__ */ new Set();
  let I = 0, k = 0;
  for (const L of Array.isArray(u) ? u : []) {
    if (!(L != null && L.fieldId)) continue;
    const g = A.get(L.fieldId) || {}, E = L.label || g.label || L.fieldId, M = L.matchSource || g.matchSource || "", x = L.verified === !0 && (L.outcome === Ia.FILLED || L.outcome === Ia.ALREADY_POPULATED);
    x ? I += 1 : k += 1;
    const F = L.filledValue ?? g.aiAnswer ?? g.proposedValue ?? g.currentValue ?? "", G = jl({ label: E, matchSource: M, value: F });
    if (G.category === "reusable_personal" && x) {
      const U = M || xa(E);
      U && !_.has(U) && (_.add(U), O.push({
        fieldId: L.fieldId,
        label: E,
        matchSource: M,
        value: String(F).trim(),
        category: "reusable_personal"
      }));
    } else if (G.category === "context_dependent") {
      const U = xa(E);
      U && !S.has(U) && (S.add(U), N.push({
        label: E,
        matchSource: M,
        reason: G.reason
      }));
    }
  }
  const v = m ? `${h}:${new URL(m).pathname}` : `${n}:${o}:${i}`;
  return {
    id: `app_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    stableKey: v,
    userId: String(e || ""),
    companyName: String(o || "").trim() || null,
    jobTitle: String(i || "").trim() || null,
    location: String(l || "").trim() || null,
    url: m || null,
    origin: h || null,
    domain: String(n || "").trim() || null,
    date: d,
    lastActivity: d,
    status: Bl(f),
    coverLetterStatus: s,
    pendingQuestionsCount: Math.max(0, Number(p) || 0),
    resumeRef: a != null && a.originalFileName ? {
      fileName: String(a.originalFileName).slice(0, 120),
      uploadedAt: a.uploadedAt || null
    } : null,
    filledCount: I,
    skippedCount: k,
    reusableFields: O.slice(0, 25),
    contextDependentFields: N.slice(0, 15),
    workflow: b,
    source: b === me.AUTO_APPLY ? "auto_apply_agent" : "autofill_session"
  };
}
async function $l(e, { workflow: t = me.FILL_ASSISTED, chromeApi: r = ii() } = {}) {
  var o;
  const n = si(e, t);
  if (!n) return [];
  if (!((o = r == null ? void 0 : r.storage) != null && o.local))
    return [...oi.get(n) || []];
  try {
    const i = await r.storage.local.get(n);
    return (Array.isArray(i == null ? void 0 : i[n]) ? i[n] : []).filter((f) => f && typeof f == "object" && f.id).sort((f, s) => Date.parse(s.date || 0) - Date.parse(f.date || 0));
  } catch {
    return [];
  }
}
async function ci(e, t, { workflow: r = (t == null ? void 0 : t.workflow) || me.FILL_ASSISTED, chromeApi: n = ii() } = {}) {
  var p;
  const o = si(e, r);
  if (!o || !t || typeof t != "object")
    return [];
  const i = {
    ...t,
    workflow: r === me.AUTO_APPLY ? me.AUTO_APPLY : me.FILL_ASSISTED
  }, f = (await $l(e, { workflow: r, chromeApi: n })).filter(
    (a) => !(i.stableKey && a.stableKey === i.stableKey)
  ), s = [i, ...f].slice(0, vl);
  if (oi.set(o, s), (p = n == null ? void 0 : n.storage) != null && p.local)
    try {
      await n.storage.local.set({ [o]: s });
    } catch {
    }
  return s;
}
const Yl = Object.freeze([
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
function Vl(e = "") {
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
  for (const o of Yl)
    if (o.pattern.test(n))
      return {
        id: o.id,
        name: o.name,
        hostname: n,
        category: o.category,
        isJobSite: o.isJobSite,
        isEmailSite: o.isEmailSite,
        skipFormScan: o.skipFormScan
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
const Kl = "content/contentScript.js";
function li(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function ql(e) {
  return !!(e != null && e.scripting && typeof e.scripting.executeScript == "function");
}
function Wl(e) {
  var t, r, n;
  try {
    return ((n = (r = (t = e == null ? void 0 : e.runtime) == null ? void 0 : t.getManifest) == null ? void 0 : r.call(t)) == null ? void 0 : n.permissions) || [];
  } catch {
    return [];
  }
}
async function Hl(e, t, r = li()) {
  try {
    return { ok: !0, response: await r.tabs.sendMessage(e, t) };
  } catch (n) {
    return { ok: !1, error: n };
  }
}
async function et(e, { chromeApi: t = li() } = {}) {
  var f, s, p, a;
  const r = await Hl(e, { type: P.DETECTION_PING }, t);
  if (r.ok && ((f = r.response) != null && f.ok))
    return { ok: !0, via: "already_injected" };
  if (ql(t))
    try {
      return await t.scripting.executeScript({
        target: { tabId: e },
        files: [Kl]
      }), { ok: !0, via: "popup_scripting" };
    } catch (c) {
      const u = Po((c == null ? void 0 : c.message) || "");
      return {
        ok: !1,
        code: u.code,
        error: u.message
      };
    }
  if (t != null && t.runtime && typeof t.runtime.sendMessage == "function")
    try {
      const c = await t.runtime.sendMessage({
        type: P.DETECTION_INJECT,
        tabId: e
      });
      if (c != null && c.ok)
        return { ok: !0, via: "service_worker_scripting" };
      if (c != null && c.error)
        return { ok: !1, error: c.error, code: c.code };
    } catch {
    }
  const o = Wl(t).includes("scripting");
  let i = "";
  try {
    i = ((a = (p = (s = t == null ? void 0 : t.runtime) == null ? void 0 : s.getManifest) == null ? void 0 : p.call(s)) == null ? void 0 : a.version) || "";
  } catch {
    i = "";
  }
  const l = i ? ` (version ${i})` : "";
  return {
    ok: !1,
    code: "SCRIPTING_UNAVAILABLE",
    error: o ? "Chrome scripting API is unavailable in this context. Close this popup, reload Autofy at chrome://extensions, and reopen it." : `The "scripting" permission is not active yet. Click Reload (↻) on Autofy at chrome://extensions${l}.`
  };
}
const zl = 120 * 1e3, Qe = /* @__PURE__ */ new Map();
let St = "", Ga = !1;
function Jl() {
  var e, t;
  Ga || typeof chrome > "u" || !((t = (e = chrome.storage) == null ? void 0 : e.onChanged) != null && t.addListener) || (Ga = !0, chrome.storage.onChanged.addListener((r, n) => {
    var l, f, s, p, a, c, u, d;
    if (n !== "local" || !(r != null && r[Ze])) return;
    const o = String(((f = (l = r[Ze].oldValue) == null ? void 0 : l.user) == null ? void 0 : f.id) || ((p = (s = r[Ze].oldValue) == null ? void 0 : s.user) == null ? void 0 : p._id) || "").trim(), i = String(((c = (a = r[Ze].newValue) == null ? void 0 : a.user) == null ? void 0 : c.id) || ((d = (u = r[Ze].newValue) == null ? void 0 : u.user) == null ? void 0 : d._id) || "").trim();
    (!i || o && o !== i) && (Qe.clear(), St = i);
  }));
}
async function Xl(e = "") {
  var r, n;
  Jl();
  const t = String(e || "").trim();
  if (t) return t;
  try {
    const o = await ae();
    return String(((r = o == null ? void 0 : o.user) == null ? void 0 : r.id) || ((n = o == null ? void 0 : o.user) == null ? void 0 : n._id) || "").trim();
  } catch {
    return "";
  }
}
async function ui({ forceRefresh: e = !1, userId: t = "" } = {}) {
  var i;
  const r = await Xl(t);
  if (!r)
    return St && (Qe.clear(), St = ""), null;
  St && St !== r && Qe.delete(St), St = r;
  const n = Date.now(), o = Qe.get(r);
  if (!e && o && n - o.cachedAtMs < zl)
    return o.snapshot;
  try {
    const l = await bs();
    if (l != null && l.ok && l.data && Array.isArray(l.data.questions)) {
      const f = {
        questions: l.data.questions,
        answers: Array.isArray(l.data.answers) ? l.data.answers : [],
        links: Array.isArray(l.data.links) ? l.data.links : []
      };
      return Qe.set(r, { snapshot: f, cachedAtMs: n }), f;
    }
    if ((l == null ? void 0 : l.status) === 401 || (l == null ? void 0 : l.status) === 403)
      return Qe.delete(r), null;
  } catch {
  }
  return ((i = Qe.get(r)) == null ? void 0 : i.snapshot) || null;
}
function Ql(e = "") {
  const t = String(e || "").trim();
  t ? Qe.delete(t) : Qe.clear();
}
function br() {
  return typeof globalThis.chrome < "u" ? globalThis.chrome : void 0;
}
async function Zl(e) {
  const t = br();
  if (!(t != null && t.tabs) || !e)
    return {
      ok: !1,
      error: "Active browser tab is unavailable for scanning."
    };
  const r = await et(e, { chromeApi: t });
  if (!r.ok)
    return r;
  try {
    const n = await t.tabs.sendMessage(e, {
      type: P.AUTOFILL_PREPARE_SCAN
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
async function di(e, t) {
  const r = br();
  if (!(r != null && r.tabs) || !e)
    return {
      ok: !1,
      error: "Active browser tab is unavailable for autofill."
    };
  const n = await et(e, { chromeApi: r });
  if (!n.ok)
    return n;
  try {
    const o = await r.tabs.sendMessage(e, {
      type: P.AUTOFILL_EXECUTE,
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
async function fi(e, { fieldId: t, fileKind: r = "resume", fileName: n, mimeType: o = "application/pdf", base64Data: i }) {
  const l = br();
  if (!(l != null && l.tabs) || !e || !t)
    return { ok: !1, manualFallback: !0, reason: "Active browser tab is unavailable for file upload." };
  const f = await et(e, { chromeApi: l });
  if (!f.ok)
    return { ok: !1, manualFallback: !0, reason: f.error || "Could not access the page to upload the file." };
  try {
    const s = await l.tabs.sendMessage(e, {
      type: P.AUTOFILL_UPLOAD_FILE,
      fieldId: t,
      fileKind: r,
      fileName: n,
      mimeType: o,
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
async function pi(e, t) {
  const r = br();
  if (!(r != null && r.tabs) || !e || !t)
    return { ok: !0, summary: { sectionsProcessed: 0, entriesAdded: 0, entriesFilled: 0, entriesFailed: 0 }, sections: [] };
  const n = await et(e, { chromeApi: r });
  if (!n.ok)
    return n;
  try {
    const o = await r.tabs.sendMessage(e, {
      type: P.AUTOFILL_FILL_REPEATABLE,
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
async function eu(e) {
  const t = br();
  if (!(t != null && t.tabs) || !e)
    return { ok: !0 };
  try {
    await t.tabs.sendMessage(e, {
      type: P.AUTOFILL_STOP
    });
  } catch {
  }
  return { ok: !0 };
}
function tu(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
async function ru(e, t, { timeoutMs: r = 3500, chromeApi: n = tu() } = {}) {
  if (!(n != null && n.tabs) || !e)
    return { ok: !1, error: "Active browser tab is unavailable." };
  const o = await et(e, { chromeApi: n });
  if (!o.ok)
    return o;
  try {
    const i = await n.tabs.sendMessage(e, {
      type: P.MULTIPAGE_WAIT_TRANSITION,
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
const tn = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9]), lt = tn.length, Ln = "autofy_cta_retry:", Pn = "autofy_blocker_watch:", bi = 3e4, nu = 12e4;
function yi(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function mi(e) {
  return `${Ln}${String(e || "")}`;
}
function au(e = "") {
  const t = String(e || "");
  return t.startsWith(Ln) ? { kind: "cta_retry", taskId: t.slice(Ln.length) } : t.startsWith(Pn) ? { kind: "blocker_watch", taskId: t.slice(Pn.length) } : null;
}
function gi(e) {
  return `${Pn}${String(e || "")}`;
}
function Un({
  jobKey: e = "",
  phase: t = "retrying",
  attempt: r = 0,
  nowMs: n = Date.now()
} = {}) {
  return {
    phase: t,
    // 'idle' | 'retrying' | 'monitoring' | 'found' | 'exhausted_unavailable' | 'stopped'
    attempt: Math.max(0, Number(r) || 0),
    maxAttempts: lt,
    lastStrategy: "",
    nextDelaySec: tn[0],
    nextCheckAtMs: null,
    monitorChecks: 0,
    jobKey: String(e || "").slice(0, 300),
    startedAtMs: n,
    updatedAtMs: n
  };
}
function ou(e = null, { strategy: t = "", nowMs: r = Date.now() } = {}) {
  const n = e && typeof e == "object" ? e : Un({ nowMs: r }), o = (Number(n.attempt) || 0) + 1;
  if (o <= lt) {
    const f = tn[o - 1];
    return {
      ...n,
      phase: "retrying",
      attempt: o,
      maxAttempts: lt,
      lastStrategy: String(t || n.lastStrategy || "").slice(0, 80),
      nextDelaySec: f,
      nextCheckAtMs: r + f * 1e3,
      updatedAtMs: r
    };
  }
  const i = (Number(n.monitorChecks) || 0) + 1, l = Math.min(
    nu,
    bi * Math.min(4, i)
  );
  return {
    ...n,
    phase: "monitoring",
    attempt: lt,
    maxAttempts: lt,
    lastStrategy: String(t || "comprehensive_monitor").slice(0, 80),
    nextDelaySec: Math.round(l / 1e3),
    nextCheckAtMs: r + l,
    monitorChecks: i,
    updatedAtMs: r
  };
}
async function $e(e, t, { chromeApi: r = yi(), kind: n = "cta_retry" } = {}) {
  var i;
  if (!e || !((i = r == null ? void 0 : r.alarms) != null && i.create))
    return { ok: !1, supported: !1 };
  const o = n === "blocker_watch" ? gi(e) : mi(e);
  try {
    typeof r.alarms.clear == "function" && await r.alarms.clear(o);
    const l = Math.max(1e3, Number(t) || bi), f = Math.max(0.5, l / 6e4);
    try {
      await r.alarms.create(o, { delayInMinutes: f });
    } catch {
      await r.alarms.create(o, { delayInMinutes: Math.max(1, f) });
    }
    return { ok: !0, supported: !0, alarmName: o, delayInMinutes: f };
  } catch {
    return { ok: !1, supported: !0 };
  }
}
async function Ee(e, { chromeApi: t = yi() } = {}) {
  var n;
  if (!e || !((n = t == null ? void 0 : t.alarms) != null && n.clear))
    return !1;
  let r = !1;
  for (const o of [mi(e), gi(e)])
    try {
      await t.alarms.clear(o) && (r = !0);
    } catch {
    }
  return r;
}
const Rn = "autofy_tasks_v1", iu = 80, su = 336 * 60 * 60 * 1e3, cu = 300 * 1e3;
let Dn = {}, ja = Promise.resolve();
const rn = /* @__PURE__ */ new Set(), Jn = /* @__PURE__ */ new Set(), dr = /* @__PURE__ */ new Set(), lu = 1200, Ft = /* @__PURE__ */ new Map(), ir = /* @__PURE__ */ new Map();
let Ba = 0;
function yr(e) {
  const t = ja.then(e, e);
  return ja = t.catch(() => {
  }), t;
}
function ke(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function nn(e = "task") {
  return `${e}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function Fr(e = {}, t = Date.now()) {
  const r = Object.entries(e || {}).filter(([, o]) => {
    if (!o || typeof o != "object" || !o.taskId) return !1;
    const i = Number(o.updatedAtMs || Date.parse(o.updatedAt || ""));
    return Number.isNaN(i) || o.status === R.RUNNING || o.status === R.WAITING || o.status === R.PAUSED ? !0 : t - i <= su;
  });
  r.sort(
    (o, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(o[1].updatedAtMs || Date.parse(o[1].updatedAt || 0))
  );
  const n = {};
  for (const [o, i] of r.slice(0, iu))
    n[o] = i;
  return n;
}
async function tt(e = ke()) {
  var r;
  const t = (r = e == null ? void 0 : e.storage) == null ? void 0 : r.local;
  if (!t || typeof t.get != "function")
    return Fr(Dn);
  try {
    const n = await t.get(Rn);
    return Fr((n == null ? void 0 : n[Rn]) || {});
  } catch {
    return Fr(Dn);
  }
}
async function $t(e, t = ke()) {
  var o;
  const r = Fr(e);
  Dn = r;
  const n = (o = t == null ? void 0 : t.storage) == null ? void 0 : o.local;
  if (n && typeof n.set == "function")
    try {
      await n.set({ [Rn]: r });
    } catch {
    }
  return r;
}
function mr(e, t = ke()) {
  var r;
  if ((r = t == null ? void 0 : t.runtime) != null && r.sendMessage)
    try {
      const n = t.runtime.sendMessage({
        type: P.TASK_UPDATED,
        taskId: (e == null ? void 0 : e.taskId) || null,
        task: e
      });
      n && typeof n.catch == "function" && n.catch(() => {
      });
    } catch {
    }
}
function uu(e, { syncBackend: t = !1 } = {}) {
  var s, p, a, c, u, d, b, m, h, A, O, N, _, S, I, k, v, L, g, E, M, x;
  if (!t || !(e != null && e.taskId)) return;
  const r = {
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
      submittedCount: Math.max(0, Number((u = e.progress) == null ? void 0 : u.submittedCount) || 0),
      targetLimit: ((d = e.progress) == null ? void 0 : d.targetLimit) === null || ((b = e.progress) == null ? void 0 : b.targetLimit) === void 0 ? null : Math.max(1, Number(e.progress.targetLimit)),
      unlimited: !!((m = e.progress) != null && m.unlimited)
    },
    jobContext: {
      jobId: String(((h = e.jobContext) == null ? void 0 : h.jobId) || ((A = e.jobContext) == null ? void 0 : A.id) || "").slice(0, 320),
      title: String(((O = e.jobContext) == null ? void 0 : O.title) || "").slice(0, 220),
      company: String(((N = e.jobContext) == null ? void 0 : N.company) || "").slice(0, 180),
      location: String(((_ = e.jobContext) == null ? void 0 : _.location) || "").slice(0, 180),
      url: String(((S = e.jobContext) == null ? void 0 : S.url) || "").slice(0, 900)
    },
    pauseReason: String(e.pauseReason || "").slice(0, 200),
    error: String(e.error || "").slice(0, 500),
    recovery: {
      stepFingerprint: String(((I = e.recovery) == null ? void 0 : I.stepFingerprint) || "").slice(0, 180),
      entryHops: Math.max(0, Number((k = e.recovery) == null ? void 0 : k.entryHops) || 0),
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
  }, n = JSON.stringify({
    status: r.status,
    stage: r.stage,
    stageMessage: r.stageMessage,
    current: r.progress.current,
    filledCount: r.progress.filledCount,
    submittedCount: r.progress.submittedCount,
    confirmed: !!((M = r.submissionEvidence) != null && M.confirmed),
    url: r.jobContext.url
  }), o = !!((x = r.submissionEvidence) != null && x.confirmed) || r.status === R.SUBMITTED || r.status === R.FAILED || r.status === R.STOPPED || r.status === R.PAUSED || r.status === R.COMPLETED;
  if (!o && ir.get(r.taskId) === n)
    return;
  const i = (F) => {
    const G = Ft.get(F);
    G && (Ft.delete(F), G.timer && clearTimeout(G.timer), !(Date.now() < Ba) && (ir.set(F, G.signature), Promise.resolve().then(() => ys(G.payload)).then((U) => {
      if (U && !U.ok && U.status === 429) {
        const B = Math.min(60, Math.max(5, Number(U.retryAfterSeconds) || 15));
        Ba = Date.now() + B * 1e3, ir.delete(F);
      }
    }).catch(() => {
      ir.delete(F);
    })));
  }, l = Ft.get(r.taskId);
  l != null && l.timer && clearTimeout(l.timer);
  const f = o ? null : setTimeout(() => i(r.taskId), lu);
  Ft.set(r.taskId, { payload: r, signature: n, timer: f }), o && i(r.taskId);
}
function du({
  taskId: e = nn("task"),
  userId: t = "",
  tabId: r = null,
  parentTaskId: n = null,
  workflow: o = _e.AUTO_APPLY,
  mode: i = "",
  portalId: l = "",
  portalName: f = "",
  status: s = R.RUNNING,
  stage: p = "idle",
  message: a = "",
  jobContext: c = null,
  progress: u = {},
  recovery: d = {},
  allowAiAnswers: b = !1,
  selectedPortalIds: m = null,
  nowMs: h = Date.now()
} = {}) {
  const A = new Date(h).toISOString();
  return {
    taskId: e,
    userId: String(t || ""),
    tabId: Number.isInteger(r) && r > 0 ? r : null,
    parentTaskId: n || null,
    workflow: o,
    mode: i || "",
    portalId: l || "",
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
      childTabIds: Array.isArray(d.childTabIds) ? d.childTabIds.filter((O) => Number.isInteger(O) && O > 0).slice(-10) : [],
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
function Xn(e) {
  return !e || dr.has(e) ? !1 : (dr.add(e), !0);
}
function Qn(e) {
  dr.delete(e);
}
function fu(e) {
  return dr.has(e);
}
function pu(e) {
  e && rn.add(e);
}
function _i(e) {
  e && (Jn.add(e), rn.delete(e));
}
function bu(e) {
  rn.delete(e), Jn.delete(e);
}
function dt(e) {
  return e ? Jn.has(e) ? "stopped" : rn.has(e) ? "paused" : null : null;
}
async function ze(e, { userId: t = "", chromeApi: r = ke() } = {}) {
  if (!e) return null;
  const o = (await tt(r))[e] || null;
  return !o || t && o.userId && o.userId !== String(t) ? null : o;
}
function Zn(e = "") {
  return e === R.RUNNING || e === R.WAITING || e === R.PAUSED;
}
async function Kr({ userId: e = "", workflow: t = "", status: r = "", tabId: n = null, activeOnly: o = !1 } = {}, { chromeApi: i = ke() } = {}) {
  const l = await tt(i);
  let f = Object.values(l);
  return e && (f = f.filter((s) => s.userId === String(e))), t && (f = f.filter((s) => s.workflow === t)), r && (f = f.filter((s) => s.status === r)), o && (f = f.filter((s) => Zn(s.status))), Number.isInteger(n) && (f = f.filter((s) => s.tabId === n)), f.sort((s, p) => Number(p.updatedAtMs || 0) - Number(s.updatedAtMs || 0)), f;
}
async function qr(e, { userId: t = "", chromeApi: r = ke() } = {}) {
  if (!e) return !1;
  const n = await yr(async () => {
    const o = await tt(r), i = o[e];
    if (!i || t && i.userId && i.userId !== String(t))
      return !1;
    delete o[e];
    const l = Ft.get(e);
    return l != null && l.timer && clearTimeout(l.timer), Ft.delete(e), ir.delete(e), await $t(o, r), !0;
  });
  return n && (Ee(e, { chromeApi: r }).catch(() => {
  }), mr(null, r)), n;
}
async function yu({
  userId: e = "",
  workflow: t = "",
  chromeApi: r = ke()
} = {}) {
  const n = await yr(async () => {
    const o = await tt(r);
    let i = 0;
    for (const [l, f] of Object.entries(o))
      e && f.userId && f.userId !== String(e) || t && f.workflow !== t || Zn(f.status) || (delete o[l], i += 1);
    return i > 0 && await $t(o, r), i;
  });
  return n > 0 && mr(null, r), { removedCount: n };
}
async function ea(e, { chromeApi: t = ke() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const r = await tt(t), n = Object.values(r).filter(
    (o) => {
      var i;
      return o.tabId === e || Array.isArray((i = o.recovery) == null ? void 0 : i.childTabIds) && o.recovery.childTabIds.includes(e);
    }
  ).sort((o, i) => Number(i.updatedAtMs || 0) - Number(o.updatedAtMs || 0));
  return n.find(
    (o) => o.status === R.RUNNING || o.status === R.WAITING || o.status === R.PAUSED
  ) || n[0] || null;
}
async function hi(e, t, { chromeApi: r = ke(), nowMs: n = Date.now() } = {}) {
  return !e || !Number.isInteger(t) || t <= 0 ? null : yr(async () => {
    var p;
    const o = await tt(r), i = o[e];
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
    return o[e] = s, await $t(o, r), s;
  });
}
async function It(e, { chromeApi: t = ke(), nowMs: r = Date.now(), broadcast: n = !0, syncBackend: o = !1 } = {}) {
  if (!(e != null && e.taskId)) return null;
  const i = await yr(async () => {
    const l = await tt(t), s = l[e.taskId] || null || du({ ...e, nowMs: r }), p = {
      ...s.progress || {},
      ...e.progress || {}
    }, a = {
      ...s.recovery || {},
      ...e.recovery || {}
    }, c = e.jobContext === void 0 ? s.jobContext : e.jobContext ? { ...s.jobContext || {}, ...e.jobContext } : null, u = e.submissionEvidence ? { ...s.submissionEvidence || {}, ...e.submissionEvidence } : s.submissionEvidence;
    let d = e.status !== void 0 ? e.status : s.status;
    d === R.SUBMITTED && !(u != null && u.confirmed) && (d = R.WAITING);
    const b = {
      ...s,
      ...e,
      status: d,
      progress: p,
      recovery: a,
      jobContext: c,
      submissionEvidence: u,
      updatedAtMs: r,
      updatedAt: new Date(r).toISOString()
    };
    return l[b.taskId] = b, await $t(l, t), b;
  });
  return n && mr(i, t), o && uu(i, { syncBackend: !0 }), i;
}
function jt(e, t, r = ke()) {
  var o, i;
  if (!((o = r == null ? void 0 : r.tabs) != null && o.sendMessage) || !e) return;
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
async function Si(e, { userId: t = "", reason: r = "Paused by user.", chromeApi: n = ke(), syncBackend: o = !1 } = {}) {
  var s, p, a, c, u;
  const i = await ze(e, { userId: t, chromeApi: n });
  if (!i) return null;
  if (pu(e), await Ee(e, { chromeApi: n }), jt(i, { type: P.AGENT_STOP_CTA_WATCH }, n), i.status === R.SUBMITTED || i.status === R.STOPPED || i.status === R.COMPLETED)
    return i;
  const l = (s = i.recovery) != null && s.ctaRetry ? { ...i.recovery.ctaRetry, phase: "paused", nextCheckAtMs: null } : null, f = await It(
    {
      taskId: e,
      status: R.PAUSED,
      stage: "paused",
      pauseReason: r,
      message: r,
      ...l ? { recovery: { ctaRetry: l } } : {}
    },
    { chromeApi: n, syncBackend: o }
  );
  return jt(
    f,
    {
      type: P.AGENT_TAB_PROGRESS_UPDATE,
      payload: {
        taskId: e,
        stage: "paused",
        message: r,
        jobTitle: ((p = f.jobContext) == null ? void 0 : p.title) || "",
        company: ((a = f.jobContext) == null ? void 0 : a.company) || "",
        jobUrl: ((c = f.jobContext) == null ? void 0 : c.url) || "",
        filledCount: ((u = f.progress) == null ? void 0 : u.filledCount) || 0,
        completedSteps: []
      }
    },
    n
  ), o && Promise.resolve().then(
    () => hn(e, {
      status: R.PAUSED,
      stage: "paused",
      stageMessage: r,
      pauseReason: r
    })
  ).catch(() => {
  }), f;
}
async function yn(e, {
  userId: t = "",
  reason: r = "Stopped by user.",
  chromeApi: n = ke(),
  syncBackend: o = !1,
  removeOnStop: i = !1
} = {}) {
  var p;
  const l = await ze(e, { userId: t, chromeApi: n });
  if (!l) return null;
  if (_i(e), await Ee(e, { chromeApi: n }), jt(l, { type: P.AGENT_STOP_CTA_WATCH }, n), jt(
    l,
    { type: P.AGENT_TAB_PROGRESS_UPDATE, hide: !0, payload: { taskId: e, stage: "stopped" } },
    n
  ), l.status === R.SUBMITTED)
    return i && await qr(e, { userId: t, chromeApi: n }), l;
  const f = (p = l.recovery) != null && p.ctaRetry ? { ...l.recovery.ctaRetry, phase: "stopped", nextCheckAtMs: null } : null;
  if (i)
    return await qr(e, { userId: t, chromeApi: n }), o && Promise.resolve().then(
      () => hn(e, {
        status: R.STOPPED,
        stage: "stopped",
        stageMessage: r
      })
    ).catch(() => {
    }), {
      ...l,
      status: R.STOPPED,
      stage: "stopped",
      pauseReason: "",
      message: r,
      ...f ? { recovery: { ...l.recovery || {}, ctaRetry: f } } : {}
    };
  const s = await It(
    {
      taskId: e,
      status: R.STOPPED,
      stage: "stopped",
      pauseReason: "",
      message: r,
      ...f ? { recovery: { ctaRetry: f } } : {}
    },
    { chromeApi: n, syncBackend: o }
  );
  return o && Promise.resolve().then(
    () => hn(e, {
      status: R.STOPPED,
      stage: "stopped",
      stageMessage: r
    })
  ).catch(() => {
  }), s;
}
async function mu({
  userId: e = "",
  workflow: t = "",
  chromeApi: r = ke(),
  syncBackend: n = !1,
  removeOnStop: o = !1
} = {}) {
  const i = await yr(async () => {
    var a;
    const l = await tt(r), f = Date.now(), s = new Date(f).toISOString();
    let p = 0;
    for (const [c, u] of Object.entries(l))
      e && u.userId !== String(e) || t && u.workflow !== t || (Zn(u.status) ? (_i(u.taskId), Ee(u.taskId, { chromeApi: r }).catch(() => {
      }), jt(u, { type: P.AGENT_STOP_CTA_WATCH }, r), jt(
        u,
        { type: P.AGENT_TAB_PROGRESS_UPDATE, hide: !0, payload: { taskId: u.taskId, stage: "stopped" } },
        r
      ), o ? delete l[c] : (u.status = R.STOPPED, u.stage = "stopped", u.message = "Stopped by user (Stop All).", u.pauseReason = "", (a = u.recovery) != null && a.ctaRetry && (u.recovery.ctaRetry = { ...u.recovery.ctaRetry, phase: "stopped", nextCheckAtMs: null }), u.updatedAtMs = f, u.updatedAt = s), p += 1) : o && delete l[c]);
    return await $t(l, r), p;
  });
  return mr(null, r), n && Promise.resolve().then(() => ms()).catch(() => {
  }), { stoppedCount: i };
}
async function gu({
  chromeApi: e = ke(),
  nowMs: t = Date.now()
} = {}) {
  var o, i, l, f, s, p, a, c;
  const r = await tt(e);
  let n = 0;
  for (const u of Object.values(r)) {
    const d = t - Number(u.updatedAtMs || 0) >= cu, b = u.stage === "monitoring_page" || u.stage === "searching_cta" || ((i = (o = u.recovery) == null ? void 0 : o.ctaRetry) == null ? void 0 : i.phase) === "monitoring" || ((f = (l = u.recovery) == null ? void 0 : l.ctaRetry) == null ? void 0 : f.phase) === "retrying";
    if (u.status === R.RUNNING && (!dr.has(u.taskId) || d)) {
      if (b) {
        u.message = ((p = (s = u.recovery) == null ? void 0 : s.ctaRetry) == null ? void 0 : p.phase) === "monitoring" ? "Monitoring page changes for application CTA..." : `Searching for application CTA (Attempt ${((c = (a = u.recovery) == null ? void 0 : a.ctaRetry) == null ? void 0 : c.attempt) || 1} of 9)...`, u.updatedAtMs = t, u.updatedAt = new Date(t).toISOString(), n += 1;
        continue;
      }
      u.status = R.PAUSED, u.stage = "paused", u.pauseReason = "worker_restarted", u.message = "Paused safely after background restart. Click Resume to continue.", u.updatedAtMs = t, u.updatedAt = new Date(t).toISOString(), n += 1;
    }
  }
  return n > 0 && (await $t(r, e), mr(null, e)), { recovered: n };
}
async function Ti(e, { chromeApi: t = ke(), sinceMs: r = 0, parentTaskId: n = null } = {}) {
  var l, f;
  const o = await Kr({ userId: e }, { chromeApi: t }), i = /* @__PURE__ */ new Set();
  for (const s of o) {
    if (!((l = s.submissionEvidence) != null && l.confirmed) || n && s.parentTaskId !== n && s.taskId !== n) continue;
    if (r > 0) {
      const c = Date.parse(s.submissionEvidence.confirmedAt || s.updatedAt || "");
      if (Number.isFinite(c) && c < r) continue;
    }
    const p = s.submissionEvidence.url || ((f = s.jobContext) == null ? void 0 : f.url) || s.taskId, a = String(p).split("#")[0].split("?")[0].toLowerCase();
    i.add(a);
  }
  return i.size;
}
const vn = "autofy_ats_patterns_v1", _u = 60, $a = 10, hu = /[@]|(?:\+?\d[\d\s()-]{6,}\d)|(?:https?:\/\/)|(?:bearer\s+)|(?:password|secret|token|ssn|aadhaar|pan\b)/i;
function Su(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Tu(e = "", t = "") {
  if (e)
    try {
      const n = new URL(String(e)).hostname.toLowerCase().replace(/^www\./, "");
      if (n && n.length <= 120) return n;
    } catch {
    }
  return String(t || "").toLowerCase().replace(/[^a-z0-9_.-]+/g, "").slice(0, 60) || "";
}
function Au(e = "") {
  const t = String(e || "").replace(/\s+/g, " ").trim();
  return !t || t.length < 2 || t.length > 60 || hu.test(t) ? "" : t;
}
function Pr(e = [], t = "") {
  const r = Au(t);
  if (!r) return Array.isArray(e) ? e.slice(0, $a) : [];
  const n = [r], o = r.toLowerCase();
  for (const i of Array.isArray(e) ? e : [])
    if (String(i || "").toLowerCase() !== o && (n.push(i), n.length >= $a))
      break;
  return n;
}
async function wu(e) {
  var t, r;
  if (!((r = (t = e == null ? void 0 : e.storage) == null ? void 0 : t.local) != null && r.get)) return {};
  try {
    const n = await e.storage.local.get(vn), o = n == null ? void 0 : n[vn];
    return o && typeof o == "object" ? o : {};
  } catch {
    return {};
  }
}
async function Eu(e, t) {
  var r, n;
  if ((n = (r = t == null ? void 0 : t.storage) == null ? void 0 : r.local) != null && n.set)
    try {
      const o = Object.entries(e || {}).sort((i, l) => {
        var f, s;
        return Number(((f = l[1]) == null ? void 0 : f.updatedAtMs) || 0) - Number(((s = i[1]) == null ? void 0 : s.updatedAtMs) || 0);
      }).slice(0, _u);
      await t.storage.local.set({ [vn]: Object.fromEntries(o) });
    } catch {
    }
}
async function Ya({
  url: e = "",
  adapterName: t = "",
  ctaLabel: r = "",
  nextLabel: n = "",
  submitLabel: o = "",
  confirmationPhrase: i = "",
  failedStrategy: l = "",
  fieldsFilledCount: f = 0,
  success: s = !1
} = {}, { chromeApi: p = Su(), nowMs: a = Date.now() } = {}) {
  const c = Tu(e, t);
  if (!c) return null;
  const u = await wu(p), d = u[c] || {
    adapterName: String(t || "").slice(0, 40),
    successfulCtaLabels: [],
    successfulNextLabels: [],
    successfulSubmitLabels: [],
    confirmationPhrases: [],
    failedStrategies: {},
    successCount: 0,
    failCount: 0,
    avgFieldsFilled: 0
  }, b = d.successCount + (s ? 1 : 0), m = d.failCount + (s ? 0 : 1), h = Math.max(0, Number(f) || 0), A = s && h > 0 ? Math.round((d.avgFieldsFilled * d.successCount + h) / Math.max(1, b)) : d.avgFieldsFilled, O = { ...d.failedStrategies || {} };
  if (l) {
    const _ = String(l).replace(/[^a-z0-9_]+/gi, "").slice(0, 40);
    _ && (O[_] = (Number(O[_]) || 0) + 1);
  }
  const N = {
    host: c,
    adapterName: String(t || d.adapterName || "").slice(0, 40),
    successfulCtaLabels: s ? Pr(d.successfulCtaLabels, r) : d.successfulCtaLabels,
    successfulNextLabels: Pr(d.successfulNextLabels, n),
    successfulSubmitLabels: s ? Pr(d.successfulSubmitLabels, o) : d.successfulSubmitLabels,
    confirmationPhrases: s ? Pr(d.confirmationPhrases, i) : d.confirmationPhrases,
    failedStrategies: O,
    successCount: b,
    failCount: m,
    avgFieldsFilled: A,
    updatedAtMs: a
  };
  return u[c] = N, await Eu(u, p), N;
}
const Iu = /tabs\s+cannot\s+be\s+edited\s+right\s+now|user\s+may\s+be\s+dragging\s+a\s+tab|no\s+current\s+window|tab\s+strip\s+is\s+locked/i, Nu = /\/(?:help|support|faq|faqs|career-?guide|career-?guidance|career-?advice|salary-?guide|salaries|blog|blogs|articles?|news|events?|about(?:-us)?|contact(?:-us)?|privacy(?:-policy)?|terms(?:-of-use|-and-conditions)?|cookies?|login|signin|sign-in|signup|sign-up|register|auth|account|settings|preferences|pricing|plans|for-employers|employers|recruiters|company-reviews|reviews)\b/i, Ou = /^(?:career\s+guid(?:e|ance)|career\s+advice|salary\s+guide|indeed\s+help|help\s+cent(?:er|re)|support|how\s+to\s+(?:write|build|prepare|apply)|resume\s+tips?|interview\s+tips?|blog|articles?|jobs?|careers?|openings?|apply|view\s+all|see\s+all|back|home|next|previous|login|sign\s*in|sign\s*up|register|forgot\s+password|privacy\s+policy|terms\s+(?:and|&)\s+conditions|contact\s+us|about\s+us|cookie\s+policy|employer\s+dashboard|post\s+a\s+job)$/i, Cu = /\/(?:jobs\/search|jobs\?|search\b|internships\/keywords-)|[?&](?:q|query|k|keywords|searchTerm)=/i, Ai = ["jk", "currentJobId", "jobId", "job_id", "gh_jid", "reqId", "id"];
function ku(e) {
  return new Promise((t) => setTimeout(t, e));
}
function Lu(e) {
  const t = String((e == null ? void 0 : e.message) || e || "");
  return Iu.test(t);
}
async function wi(e, { maxAttempts: t = 5, baseDelayMs: r = 250, sleepFn: n = ku } = {}) {
  let o = null;
  for (let i = 1; i <= t; i += 1)
    try {
      return await e();
    } catch (l) {
      if (o = l, !Lu(l) || i === t)
        throw l;
      await n(r * i);
    }
  throw o;
}
async function Ei(e, t, r) {
  var n;
  if (!((n = e == null ? void 0 : e.tabs) != null && n.create))
    throw new Error("Browser tab creation is unavailable.");
  return wi(() => e.tabs.create(t), r);
}
async function Ur(e, t, r, n) {
  var o;
  if (!((o = e == null ? void 0 : e.tabs) != null && o.update))
    throw new Error("Browser tab updates are unavailable.");
  return wi(() => e.tabs.update(t, r), n);
}
function Wr({ url: e = "", title: t = "", allowSearchListing: r = !1 } = {}) {
  const n = String(t || "").replace(/\s+/g, " ").trim();
  if (n && Ou.test(n) || /\b(?:career\s+guid(?:e|ance)|indeed\s+help|help\s+cent(?:er|re)|salary\s+guide|privacy\s+policy|terms\s+of\s+service|terms\s+and\s+conditions|resume\s+builder)\b/i.test(n))
    return !0;
  if (!e) return !1;
  let o;
  try {
    o = new URL(e);
  } catch {
    return !0;
  }
  if (o.protocol !== "http:" && o.protocol !== "https:") return !0;
  const i = o.pathname.toLowerCase(), l = Ai.some((f) => {
    const s = o.searchParams.get(f);
    return !!(s && String(s).trim().length >= 3);
  });
  return !!(Nu.test(i) && !/\/apply\b|\/viewjob\b|\/jobs\/view\//i.test(i) || (i === "/" || /^\/[a-z]{2}(?:-[a-z]{2})?\/?$/i.test(i)) && !l || !r && Cu.test(o.pathname + o.search) && !l);
}
function an({ url: e = "", company: t = "", title: r = "", location: n = "" } = {}) {
  const o = String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(), i = String(r || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(), l = String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (e)
    try {
      const f = new URL(e), s = f.hostname.toLowerCase().replace(/^www\./, ""), p = f.pathname.toLowerCase().replace(/\/+$/, "") || "/", a = [];
      for (const c of Ai) {
        const u = f.searchParams.get(c);
        u && a.push(`${c}=${String(u).trim().toLowerCase()}`);
      }
      if (a.length > 0)
        return `url:${s}${p}?${a.sort().join("&")}`;
      if (p !== "/" && p.length > 2)
        return i && /\/(?:careers?|jobs|openings|apply)\/?$/i.test(p) ? `url:${s}${p}::${o}::${i}${l ? `::${l}` : ""}` : `url:${s}${p}`;
    } catch {
    }
  return o && i ? `job:${o}::${i}${l ? `::${l}` : ""}` : String(e || `${o}::${i}`).split("#")[0].split("?")[0].trim().toLowerCase();
}
const Pu = "autofy_applied_jobs_v1:", Uu = 200, xr = /* @__PURE__ */ new Map();
function Ii(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Ni(e) {
  const t = String(e || "").trim();
  return t ? `${Pu}${t}` : null;
}
function Oi(e = [], t = Date.now()) {
  return Array.isArray(e) ? e.filter((r) => {
    if (!r || r.status !== "submitted_confirmed") return !1;
    const n = Number(r.expiresAtMs || Date.parse(r.expiresAt || ""));
    if (!Number.isFinite(n)) {
      const o = Date.parse(r.appliedAt || "");
      return Number.isFinite(o) ? o + go > t : !1;
    }
    return n > t;
  }).sort((r, n) => (Date.parse(n.appliedAt || "") || 0) - (Date.parse(r.appliedAt || "") || 0)).slice(0, Uu) : [];
}
async function Ci(e, { chromeApi: t = Ii(), nowMs: r = Date.now() } = {}) {
  var l, f, s, p;
  const n = Ni(e);
  if (!n) return [];
  let o = [];
  if ((f = (l = t == null ? void 0 : t.storage) == null ? void 0 : l.local) != null && f.get)
    try {
      const a = await t.storage.local.get(n);
      o = Array.isArray(a == null ? void 0 : a[n]) ? a[n] : [];
    } catch {
      o = xr.get(n) || [];
    }
  else
    o = xr.get(n) || [];
  const i = Oi(o, r);
  if (i.length !== o.length && ((p = (s = t == null ? void 0 : t.storage) == null ? void 0 : s.local) != null && p.set))
    try {
      await t.storage.local.set({ [n]: i });
    } catch {
    }
  return xr.set(n, i), i;
}
async function Hr(e, { url: t = "", company: r = "", title: n = "" } = {}, o = {}) {
  const i = an({ url: t, company: r, title: n });
  return i ? (await Ci(e, o)).some((f) => f.jobKey === i) : !1;
}
async function Ru(e, {
  jobTitle: t = "",
  companyName: r = "",
  portal: n = "",
  jobUrl: o = "",
  confirmationText: i = "",
  confirmed: l = !1,
  appliedAt: f = (/* @__PURE__ */ new Date()).toISOString()
} = {}, { chromeApi: s = Ii(), syncBackend: p = !1 } = {}) {
  var A, O;
  if (!l)
    return { ok: !1, error: "Only confirmed submissions can be added to Applied Jobs." };
  const a = Ni(e);
  if (!a)
    return { ok: !1, error: "Missing user identifier." };
  const c = an({ url: o, company: r, title: t });
  if (!c)
    return { ok: !1, error: "Missing canonical job identifier." };
  const u = Date.parse(f) || Date.now(), d = u + go, b = {
    id: `applied_${u}_${Math.random().toString(36).slice(2, 7)}`,
    jobKey: c,
    jobTitle: String(t || "").trim().slice(0, 220),
    companyName: String(r || "").trim().slice(0, 180),
    portal: String(n || "").trim().slice(0, 120),
    jobUrl: String(o || "").trim().slice(0, 900),
    status: "submitted_confirmed",
    confirmationText: String(i || "").trim().slice(0, 300),
    appliedAt: new Date(u).toISOString(),
    expiresAt: new Date(d).toISOString(),
    expiresAtMs: d
  }, m = await Ci(e, { chromeApi: s, nowMs: Date.now() }), h = Oi([
    b,
    ...m.filter((N) => N.jobKey !== c)
  ]);
  if (xr.set(a, h), (O = (A = s == null ? void 0 : s.storage) == null ? void 0 : A.local) != null && O.set)
    try {
      await s.storage.local.set({ [a]: h });
    } catch {
    }
  return p && Promise.resolve().then(
    () => gs({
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
const Du = 8, vu = 3, Mu = 18e3;
function zr(e) {
  return new Promise((t) => setTimeout(t, e));
}
function ki(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Fu(e) {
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
async function Va(e) {
  var t;
  if (!((t = e == null ? void 0 : e.tabs) != null && t.query)) return /* @__PURE__ */ new Set();
  try {
    const r = await e.tabs.query({});
    return new Set(r.map((n) => n == null ? void 0 : n.id).filter((n) => Number.isInteger(n) && n > 0));
  } catch {
    return /* @__PURE__ */ new Set();
  }
}
async function Ka(e, t, r, { timeoutMs: n = 2500, sleepFn: o = zr } = {}) {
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
    await o(300);
  }
  return null;
}
async function xu(e, { chromeApi: t, timeoutMs: r = Mu } = {}) {
  var o;
  if (!((o = t == null ? void 0 : t.tabs) != null && o.get)) return;
  const n = Date.now() + r;
  for (; Date.now() < n; ) {
    try {
      const i = await t.tabs.get(e);
      if ((i == null ? void 0 : i.status) === "complete" && /^https?:\/\//i.test(i.url || ""))
        return i;
    } catch {
      return null;
    }
    await zr(350);
  }
  return null;
}
async function Li(e, t, { chromeApi: r }) {
  const n = await et(e, { chromeApi: r });
  if (!n.ok)
    return { ok: !1, error: n.error || "Could not inspect this page." };
  try {
    return await r.tabs.sendMessage(e, t) || { ok: !1, error: "No response from page." };
  } catch {
    return { ok: !1, error: "Lost connection to the page. Click Resume to continue." };
  }
}
async function Pi({ taskId: e, tabId: t, userId: r = "" }, n = {}) {
  var u, d, b, m, h, A, O;
  const o = ki(n.chromeApi), i = n.sendTabMessage || ((N, _) => Li(N, _, { chromeApi: o })), l = n.upsertTask || ((N) => It(N, { chromeApi: o, syncBackend: !!n.syncBackend })), f = n.getTask || ((N) => ze(N, { chromeApi: o }));
  if (!e || !Number.isInteger(t) || t <= 0)
    return { ok: !1, confirmed: !1 };
  const s = await f(e);
  if (!s || s.status === R.SUBMITTED)
    return { ok: !0, confirmed: !!((u = s == null ? void 0 : s.submissionEvidence) != null && u.confirmed), task: s };
  const p = await i(t, {
    type: P.AGENT_DETECT_SUBMISSION
  });
  if (!(p != null && p.ok) || !p.confirmed)
    return { ok: !0, confirmed: !1, task: s };
  const a = (/* @__PURE__ */ new Date()).toISOString(), c = await l({
    taskId: e,
    userId: r || s.userId || "",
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
  return (s.userId || r) && await ci(
    s.userId || r,
    Mt({
      userId: s.userId || r,
      workflow: me.AUTO_APPLY,
      url: p.url || ((m = s.jobContext) == null ? void 0 : m.url) || "",
      companyName: ((h = s.jobContext) == null ? void 0 : h.company) || "",
      jobTitle: ((A = s.jobContext) == null ? void 0 : A.title) || "",
      location: ((O = s.jobContext) == null ? void 0 : O.location) || "",
      status: De.SUBMITTED_BY_USER,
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
  existingSession: r = null,
  existingTabId: n = null,
  originListingTabId: o = null,
  taskId: i = null,
  parentTaskId: l = null,
  mode: f = ce.AUTONOMOUS,
  portalId: s = "",
  portalName: p = "",
  profile: a = null,
  resume: c = null,
  allowAiAnswers: u = !1,
  syncBackend: d = !1,
  removeCompletedOnSubmit: b = !1,
  onProgress: m = () => {
  },
  shouldStop: h = () => !1,
  getStopReason: A = () => T.STOPPED,
  startFromMonitor: O = !1
}, N = {}) {
  var Ie, J, Ne, Q, ue, Re, q, Ke, de, Oe, Ot, Ct, nt, Yt, _r, Vt, ft, Je, Kt, hr, ve, kt, Se, Lt, qt, Pt, Wt, Ht, Sr, Tr, zt, at, ot, H, fe, cn, Jt, oa, ia, sa, ca, la, ua, da, fa, pa, ba, ya, ma;
  const _ = ki(N.chromeApi), S = N.sendTabMessage || ((w, ee) => Li(w, ee, { chromeApi: _ })), I = N.executeAutofill || di, k = N.waitForStepTransition || ru, v = N.fetchMemories || (async () => {
    var pe;
    const [w, ee] = await Promise.all([
      jo(e),
      Io(100)
    ]), te = ee != null && ee.ok && Array.isArray((pe = ee.data) == null ? void 0 : pe.items) ? ee.data.items : [];
    return [...w, ...te];
  }), L = N.generateAiAnswers || Eo, g = N.loadPersonalLibrary || ui, E = N.requestDecision || ps, M = N.saveHistory || ((w) => ci(e, w, {
    workflow: me.AUTO_APPLY
  })), x = N.waitForTabReady || ((w) => xu(w, { chromeApi: _ })), F = N.sleepFn || (async (w) => {
    const ee = Math.max(0, Number(w) || 0);
    if (ee <= 200) {
      await zr(ee);
      return;
    }
    let te = 0;
    for (; te < ee; ) {
      if (dt(D) || h()) return;
      const pe = Math.min(100, ee - te);
      await zr(pe), te += pe;
    }
  }), G = N.saveSession || ((w) => Pl(w, { chromeApi: _ })), U = N.uploadResume === !1 ? null : N.uploadResume || (N.downloadOriginal || typeof ((Ie = _ == null ? void 0 : _.runtime) == null ? void 0 : Ie.id) == "string" ? Qo : null), B = N.upsertTask || ((w) => It(w, { chromeApi: _, syncBackend: d })), D = i || (r == null ? void 0 : r.taskId) || (r == null ? void 0 : r.id) || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, K = f === ce.ASSISTED || (r == null ? void 0 : r.mode) === ce.ASSISTED ? ce.ASSISTED : ce.AUTONOMOUS;
  let y = r ? {
    ...r,
    taskId: D,
    id: D,
    mode: K,
    portalId: s || r.portalId || "",
    portalName: p || r.portalName || "",
    workflow: me.AUTO_APPLY,
    aiDecisions: Array.isArray(r.aiDecisions) ? r.aiDecisions : [],
    filledValues: Array.isArray(r.filledValues) ? r.filledValues : [],
    actionSignatures: Array.isArray(r.actionSignatures) ? r.actionSignatures : []
  } : Ll({
    userId: e,
    job: t,
    tabId: Number.isInteger(n) ? n : null,
    taskId: D,
    mode: K,
    portalId: s
  });
  p && (y.portalName = p), Xn(D);
  const C = async (w = {}) => {
    var $, Te, pt, bt, ge, qe, Le, Xe, Xt, yt, Ar;
    const ee = dt(D);
    if (ee === "stopped" && w.stage !== T.STOPPED || ee === "paused" && w.stage !== T.PAUSED)
      return y;
    y = { ...y, ...w, taskId: D, mode: K }, await G(y);
    const te = Fu(y.stage);
    await B({
      taskId: D,
      parentTaskId: l || null,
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
        jobDescription: ((qe = y.job) == null ? void 0 : qe.jobDescription) || ""
      },
      progress: {
        current: y.stepCount || 0,
        total: Math.max(y.stepCount || 0, 1),
        filledCount: y.filledTotal || 0,
        stepsCompleted: ((Le = y.completedSteps) == null ? void 0 : Le.length) || 0,
        submittedCount: (Xe = y.submissionEvidence) != null && Xe.confirmed ? 1 : 0
      },
      pauseReason: y.pauseReason || "",
      error: y.stage === T.ERROR && y.message || "",
      allowAiAnswers: !!u,
      aiDecisions: (y.aiDecisions || []).slice(-10),
      manualItems: (y.manualItems || []).slice(-8),
      recovery: {
        stepFingerprint: ((Xt = y.clickedNextFingerprints) == null ? void 0 : Xt[y.clickedNextFingerprints.length - 1]) || "",
        entryHops: y.entryHops || 0,
        lastUrl: y.currentUrl || ((yt = y.job) == null ? void 0 : yt.url) || "",
        actionSignatures: (y.actionSignatures || []).slice(-40),
        clickedNextFingerprints: (y.clickedNextFingerprints || []).slice(-40),
        ...Array.isArray(y.childTabIds) ? { childTabIds: y.childTabIds.slice(-10) } : {},
        ctaRetry: y.ctaRetry || null
      },
      submissionEvidence: y.submissionEvidence
    });
    const pe = Number.isInteger(y.tabId) && y.tabId > 0 ? y.tabId : null;
    return pe && pe !== o && ((Ar = _ == null ? void 0 : _.tabs) != null && Ar.sendMessage) && Promise.resolve().then(
      () => {
        var Qt, je, mt;
        return _.tabs.sendMessage(pe, {
          type: P.AGENT_TAB_PROGRESS_UPDATE,
          payload: {
            taskId: D,
            stage: y.stage,
            message: y.message || "",
            jobTitle: ((Qt = y.job) == null ? void 0 : Qt.title) || "",
            company: ((je = y.job) == null ? void 0 : je.company) || "",
            jobUrl: y.currentUrl || ((mt = y.job) == null ? void 0 : mt.url) || "",
            filledCount: y.filledTotal || 0,
            completedSteps: y.completedSteps || [],
            submissionEvidence: y.submissionEvidence || null
          }
        });
      }
    ).catch(() => {
    }), m(y), y;
  }, le = async (w) => {
    await S(w, {
      type: P.AGENT_START_CTA_WATCH,
      taskId: D
    }).catch(() => null);
  }, se = async (w) => {
    await S(w, {
      type: P.AGENT_STOP_CTA_WATCH
    }).catch(() => null);
  }, Fe = async (w) => {
    var te;
    !Number.isInteger(w) || w <= 0 || w === o || !(w === y.tabId || Array.isArray(y.childTabIds) && y.childTabIds.includes(w)) || !((te = _ == null ? void 0 : _.tabs) != null && te.update) || await Ur(_, w, { active: !0 }).catch(() => null);
  }, xe = async (w, ee = "") => {
    var $, Te, pt, bt, ge, qe, Le, Xe;
    if (!Number.isInteger(w) || w <= 0) return;
    const te = Array.isArray(y.childTabIds) ? y.childTabIds : [], pe = Array.from(/* @__PURE__ */ new Set([...te, w])).slice(-10);
    await hi(D, w, { chromeApi: _ }).catch(() => null), await lc(
      w,
      {
        title: (($ = y.job) == null ? void 0 : $.title) || "",
        jobTitle: ((Te = y.job) == null ? void 0 : Te.title) || "",
        company: ((pt = y.job) == null ? void 0 : pt.company) || "",
        companyName: ((bt = y.job) == null ? void 0 : bt.company) || "",
        location: ((ge = y.job) == null ? void 0 : ge.location) || "",
        jobDescription: ((qe = y.job) == null ? void 0 : qe.jobDescription) || "",
        url: ee || ((Le = y.job) == null ? void 0 : Le.url) || "",
        sourceUrl: ee || ((Xe = y.job) == null ? void 0 : Xe.url) || "",
        pageKind: "job_detail"
      },
      { chromeApi: _ }
    ).catch(() => null), await C({ tabId: w, childTabIds: pe, ...ee ? { currentUrl: ee } : {} });
  }, rt = async (w, ee = "") => {
    const te = {
      step: y.stepCount + 1,
      pagePurpose: (w == null ? void 0 : w.pagePurpose) || "other",
      nextAction: (w == null ? void 0 : w.nextAction) || "",
      targetLabel: (w == null ? void 0 : w.targetLabel) || "",
      reason: String((w == null ? void 0 : w.reason) || "").slice(0, 240),
      stepFingerprint: ee,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }, pe = [...y.aiDecisions || [], te].slice(-20);
    return await C({ aiDecisions: pe }), te;
  }, z = async () => {
    var pe;
    const w = dt(D);
    if (!h() && !w) return !1;
    const ee = w === "paused" || A() === T.PAUSED ? T.PAUSED : T.STOPPED;
    await Ee(D, { chromeApi: _ }).catch(() => {
    }), Number.isInteger(y.tabId) && y.tabId > 0 && await se(y.tabId);
    const te = y.ctaRetry ? {
      ...y.ctaRetry,
      phase: ee === T.PAUSED ? "paused" : "stopped",
      nextCheckAtMs: null
    } : null;
    if (ee === T.STOPPED) {
      const $ = await ze(D, { chromeApi: _ }).catch(() => null);
      return y = {
        ...y,
        stage: T.STOPPED,
        message: "Automation stopped.",
        ...te ? { ctaRetry: te } : {}
      }, $ ? await C({
        stage: T.STOPPED,
        pauseReason: "",
        message: "Automation stopped.",
        ...te ? { ctaRetry: te } : {}
      }) : Number.isInteger(y.tabId) && y.tabId > 0 && ((pe = _ == null ? void 0 : _.tabs) != null && pe.sendMessage) && Promise.resolve().then(
        () => _.tabs.sendMessage(y.tabId, {
          type: P.AGENT_TAB_PROGRESS_UPDATE,
          hide: !0,
          payload: { taskId: D, stage: T.STOPPED }
        })
      ).catch(() => {
      }), m(y), !0;
    }
    return await C({
      stage: T.PAUSED,
      message: "Automation paused. Click Resume anytime to continue.",
      ...te ? { ctaRetry: te } : {}
    }), !0;
  };
  try {
    let w = y.tabId;
    if (!w) {
      if (!y.job.url || !/^https?:\/\//i.test(y.job.url))
        return C({
          stage: T.ERROR,
          message: "Job listing does not have a valid official application URL."
        });
      if (Wr({
        url: y.job.url,
        title: y.job.title,
        allowSearchListing: !0
      }))
        return C({
          stage: T.JOB_UNAVAILABLE,
          message: "Skipped non-job page (help, career guidance, article, or bare search URL)."
        });
      if (K === ce.AUTONOMOUS && await Hr(
        e,
        { url: y.job.url, company: y.job.company, title: y.job.title },
        { chromeApi: _ }
      ))
        return C({
          stage: T.SUBMITTED,
          message: "Already submitted previously (skipped duplicate application)."
        });
      if (await C({
        stage: T.OPENING_JOB,
        message: "Opening job page..."
      }), !((J = _ == null ? void 0 : _.tabs) != null && J.create))
        return C({
          stage: T.UNSUPPORTED,
          message: "Autonomous browser control requires running Autofy as a Chrome extension."
        });
      const $ = await Ei(_, {
        url: y.job.url,
        active: K === ce.ASSISTED
      });
      if (w = ($ == null ? void 0 : $.id) || null, !w)
        return C({
          stage: T.ERROR,
          message: "Could not open job tab in Chrome."
        });
      await C({ tabId: w }), await x(w);
    }
    if (await z()) return y;
    const ee = await v();
    let te = !!((Ne = y.job) != null && Ne.jobDescription && y.job.jobDescription.length >= 100);
    const pe = [];
    for (; y.stepCount < Du; ) {
      if (await z()) return y;
      if (!te) {
        await C({
          stage: T.ANALYSING_JOB,
          message: "Analysing job description..."
        });
        const W = await S(w, {
          type: P.JOB_EXTRACT_DETAILS
        });
        W != null && W.ok && (te = !0, await C({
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
      await C({
        stage: T.CHECKING_LOGIN,
        message: "Checking login status & page structure..."
      });
      const $ = await S(w, {
        type: P.AGENT_INSPECT_PAGE,
        targetJob: y.job
      });
      if (!($ != null && $.ok))
        return C({
          stage: T.WAITING_FOR_PAGE_LOAD,
          pauseReason: "access_required",
          message: ($ == null ? void 0 : $.error) || "Could not inspect this tab yet. Waiting for page access or load..."
        });
      const Te = $.url || y.currentUrl;
      if (await C({
        currentUrl: Te,
        adapterName: $.adapterName || "",
        supportTier: $.supportTier || "generic"
      }), $.isUnsupported)
        return await Ee(D, { chromeApi: _ }), await se(w), C({
          stage: T.UNSUPPORTED,
          message: $.unsupportedNote || "This platform does not support automated applications. Complete it manually."
        });
      if ($.jobUnavailable)
        return await Ee(D, { chromeApi: _ }), await se(w), C({
          stage: T.JOB_UNAVAILABLE,
          pauseReason: "job_unavailable",
          ctaRetry: {
            ...y.ctaRetry || Un(),
            phase: "exhausted_unavailable",
            nextCheckAtMs: null
          },
          message: $.jobUnavailableReason ? `Job unavailable: ${$.jobUnavailableReason}` : "This job posting appears expired or no longer accepting applications."
        });
      if ($.captchaDetected)
        return await z() ? y : (await le(w), await Fe(w), await $e(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), C({
          stage: T.WAITING_FOR_CAPTCHA,
          pauseReason: "captcha",
          message: "Waiting for CAPTCHA — complete verification on the page. Autofy will resume automatically."
        }));
      if ($.otpRequired)
        return await z() ? y : (await le(w), await Fe(w), await $e(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), C({
          stage: T.WAITING_FOR_OTP,
          pauseReason: "otp_required",
          message: $.otpReason || "Waiting for OTP — enter the code on the page. Autofy will resume automatically."
        }));
      if ($.loginRequired)
        return await z() ? y : (await le(w), await Fe(w), await $e(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), C({
          stage: T.WAITING_FOR_LOGIN,
          pauseReason: $.loginReason || "login_required",
          message: $.loginReason || "Waiting for login — sign in on the page. Autofy will resume automatically."
        }));
      $.loading && !$.hasApplicationForm && !$.applyEntryLabel && (await C({
        stage: T.WAITING_FOR_PAGE_LOAD,
        message: $.loadingReason || "Waiting for page loading..."
      }), await F(1e3), await x(w));
      const pt = ((ue = (Q = $.scan) == null ? void 0 : Q.stepInfo) == null ? void 0 : ue.stepFingerprint) || `step_${y.stepCount + 1}`, bt = !!($.observation && E && !O);
      let ge = null;
      if (bt) {
        await C({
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
            history: (y.aiDecisions || []).slice(-8).map((oe) => ({
              step: oe.step,
              pagePurpose: oe.pagePurpose,
              nextAction: oe.nextAction,
              targetLabel: oe.targetLabel,
              stepFingerprint: oe.stepFingerprint || ""
            }))
          });
          W != null && W.ok && ((Re = W.data) != null && Re.decision) && (ge = W.data.decision, await rt(ge, pt));
        } catch {
        }
      }
      if ((ge == null ? void 0 : ge.nextAction) === "stop_unsupported")
        return await Ee(D, { chromeApi: _ }), await se(w), C({
          stage: T.UNSUPPORTED,
          pauseReason: "unsupported",
          message: ge.reason || "This application requires manual completion."
        });
      if ((ge == null ? void 0 : ge.nextAction) === "pause_captcha")
        return await z() ? y : (await le(w), await $e(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), C({
          stage: T.WAITING_FOR_CAPTCHA,
          pauseReason: "captcha",
          message: ge.reason || "Complete verification on the page — Autofy will resume automatically."
        }));
      if ((ge == null ? void 0 : ge.nextAction) === "pause_login")
        return await z() ? y : (await le(w), await $e(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), C({
          stage: T.WAITING_FOR_LOGIN,
          pauseReason: "login_required",
          message: ge.reason || "Sign in on the page — Autofy will resume automatically."
        }));
      if (!$.hasApplicationForm) {
        if (y.entryHops >= vu)
          return await Ee(D, { chromeApi: _ }), await se(w), C({
            stage: T.WAITING_FOR_USER_INFO,
            pauseReason: "form_not_found",
            message: "Could not open the application form after multiple navigation steps. Open the form manually on the page, then continue."
          });
        if (await C({
          stage: T.FINDING_FORM,
          message: "Finding application form..."
        }), $.isListingPage && !$.applyEntryLabel) {
          await C({
            stage: T.LISTING_DETECTED,
            message: "Finding job listings..."
          }), await C({
            stage: T.SELECTING_JOB,
            message: (q = y.job) != null && q.title ? `Selecting relevant job: ${y.job.title}` : "Selecting relevant job..."
          });
          const Ce = await Va(_);
          let j = await S(w, {
            type: P.AGENT_OPEN_JOB_CARD,
            targetJob: y.job
          });
          if (!(j != null && j.ok) && (j != null && j.ambiguous) && Array.isArray(j.candidates) && E)
            try {
              const Ae = await E({
                observation: {
                  ...$.observation,
                  visibleButtons: j.candidates.map((re) => `${re.title} — ${re.company}`).slice(0, 6)
                },
                jobContext: {
                  jobTitle: y.job.title,
                  companyName: y.job.company,
                  location: y.job.location
                },
                history: []
              }), gt = String(((de = (Ke = Ae == null ? void 0 : Ae.data) == null ? void 0 : Ke.decision) == null ? void 0 : de.targetLabel) || "").toLowerCase(), Z = gt ? j.candidates.find((re) => gt.includes(String(re.title || "").toLowerCase())) : null;
              Z && (j = await S(w, {
                type: P.AGENT_OPEN_JOB_CARD,
                targetJob: y.job,
                preferredTitle: Z.title,
                preferredListingId: Z.listingId || ""
              }));
            } catch {
            }
          if (j != null && j.ok) {
            if (await C({
              stage: T.OPENING_JOB_DETAILS,
              message: `Opening job details: ${j.label || ((Oe = y.job) == null ? void 0 : Oe.title) || "listing"}`,
              entryHops: y.entryHops + 1,
              job: {
                ...y.job,
                ...(Ot = j.job) != null && Ot.title ? { title: j.job.title } : {},
                ...(Ct = j.job) != null && Ct.company ? { company: j.job.company } : {},
                ...(nt = j.job) != null && nt.location ? { location: j.job.location } : {},
                ...(Yt = j.job) != null && Yt.url ? { url: j.job.url } : {}
              }
            }), te = !1, j.action === "navigate_url" && j.targetUrl && ((_r = _ == null ? void 0 : _.tabs) != null && _r.update))
              await Ur(_, w, {
                url: j.targetUrl,
                active: K === ce.ASSISTED
              }), await x(w);
            else {
              const Ae = await Ka(Ce, w, _, { sleepFn: F });
              Ae != null && Ae.id ? (w = Ae.id, await xe(Ae.id, Ae.url || j.targetUrl || ""), await x(w)) : (await F(900), await x(w));
            }
            await C({
              stage: T.INSPECTING_REQUIREMENTS,
              message: "Inspecting job requirements..."
            });
            continue;
          }
          if ((j == null ? void 0 : j.reason) === "job_unavailable")
            return C({
              stage: T.JOB_UNAVAILABLE,
              pauseReason: "job_unavailable",
              message: j.message || "Job listing is unavailable."
            });
          if ((j == null ? void 0 : j.reason) === "no_reliable_match" || (j == null ? void 0 : j.reason) === "missing_target_identity" || (j == null ? void 0 : j.reason) === "ambiguous_cards")
            return await Ee(D, { chromeApi: _ }), C({
              stage: T.APPLICATION_BLOCKED,
              pauseReason: j.reason,
              message: j.message || "Could not reliably identify the intended job listing."
            });
        }
        const W = Array.isArray(y.actionSignatures) ? y.actionSignatures : [];
        let oe = O && y.ctaRetry ? { ...y.ctaRetry } : Un({ jobKey: ((Vt = y.job) == null ? void 0 : Vt.url) || "" }), Y = null, He = null;
        const Be = O ? 1 : lt;
        for (let Ce = 0; Ce < Be; Ce += 1) {
          if (await z()) return y;
          const j = O ? Math.min(8, (oe.monitorChecks || 0) % 9) : Ce, Ae = ou(oe, {
            strategy: `strategy_${j + 1}`
          });
          oe = Ae;
          const gt = Ae.phase === "monitoring";
          await C({
            stage: gt ? T.MONITORING_PAGE : T.SEARCHING_CTA,
            ctaRetry: oe,
            message: gt ? "Monitoring page changes for application CTA..." : `Searching for application CTA — Attempt ${Ae.attempt} of ${lt}...`
          }), (j === 2 || j === 5) && await S(w, {
            type: P.AGENT_SCROLL_DISCOVER,
            maxSteps: 3
          }).catch(() => null);
          const Z = await S(w, {
            type: P.AGENT_DISCOVER_CTA,
            strategyIndex: j,
            targetJob: y.job,
            inActiveWorkflow: y.stepCount > 0,
            visitedSignatures: W
          });
          if (!Z || !Z.ok && !Z.reason) {
            const re = await S(w, {
              type: P.AGENT_CLICK_APPLY
            });
            if (re != null && re.ok) {
              He = re;
              break;
            }
            if ((re == null ? void 0 : re.reason) === "not_found" && Ce === Be - 1)
              break;
            if (!(re != null && re.ok) && (re != null && re.reason) && re.reason !== "not_found")
              return C({
                stage: T.PAUSED,
                pauseReason: re.reason,
                message: re.message || "Open the application form manually on the page, then click Resume."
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
              return await Ee(D, { chromeApi: _ }), await se(w), C({
                stage: T.JOB_UNAVAILABLE,
                pauseReason: "job_unavailable",
                ctaRetry: { ...oe, phase: "exhausted_unavailable", nextCheckAtMs: null },
                message: Z.message || "This job is expired or no longer accepting applications."
              });
            if (Z.reason === "captcha")
              return await z() ? y : (await le(w), await $e(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), C({
                stage: T.WAITING_FOR_CAPTCHA,
                pauseReason: "captcha",
                message: Z.message || "Complete CAPTCHA verification — Autofy will resume automatically."
              }));
            if (Z.reason === "otp")
              return await z() ? y : (await le(w), await $e(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), C({
                stage: T.WAITING_FOR_OTP,
                pauseReason: "otp_required",
                message: Z.message || "Enter OTP verification code — Autofy will resume automatically."
              }));
            if (Z.reason === "login")
              return await z() ? y : (await le(w), await $e(D, 3e4, { chromeApi: _, kind: "blocker_watch" }), C({
                stage: T.WAITING_FOR_LOGIN,
                pauseReason: "login_required",
                message: Z.message || "Sign in on the page — Autofy will resume automatically."
              }));
          }
          if (Ce < Be - 1) {
            const re = tn[Ce] || 9;
            await F(re * 1e3);
          }
        }
        if (Y != null && Y.formAlreadyVisible) {
          await Ee(D, { chromeApi: _ }), await se(w), await C({
            stage: T.FORM_DETECTED,
            ctaRetry: { ...oe, phase: "found", nextCheckAtMs: null },
            message: "Application form detected."
          });
          continue;
        }
        if (!Y && !He) {
          if (await z()) return y;
          await le(w);
          const Ce = (oe.monitorChecks || 0) + 1, j = Math.min(45e3, 15e3 + Math.min(Ce, 6) * 5e3);
          return await $e(D, j, { chromeApi: _, kind: "cta_retry" }), C({
            stage: T.MONITORING_PAGE,
            ctaRetry: {
              ...oe,
              phase: "monitoring",
              attempt: oe.attempt || lt,
              monitorChecks: Ce,
              nextCheckAtMs: Date.now() + j
            },
            message: "Looking for application form"
          });
        }
        await Ee(D, { chromeApi: _ });
        let X = He;
        if (Y != null && Y.best) {
          let Ce = Y.best.label, j = Y.best.signature;
          if (Y.ambiguous && E && Array.isArray(Y.candidates))
            try {
              const Z = await E({
                observation: {
                  ...$.observation,
                  visibleButtons: Y.candidates.map((pn) => pn.label).slice(0, 8)
                },
                jobContext: {
                  jobTitle: y.job.title,
                  companyName: y.job.company,
                  location: y.job.location
                },
                history: []
              }), re = String(((Je = (ft = Z == null ? void 0 : Z.data) == null ? void 0 : ft.decision) == null ? void 0 : Je.targetLabel) || "").trim().toLowerCase(), fn = re ? Y.candidates.find((pn) => pn.label.toLowerCase() === re) : null;
              fn && (Ce = fn.label, j = fn.signature);
            } catch {
            }
          const Ae = await Va(_);
          if (X = await S(w, {
            type: P.AGENT_CLICK_CTA,
            strategyIndex: Y.strategyIndex ?? 8,
            preferredLabel: Ce,
            preferredSignature: j,
            targetJob: y.job,
            inActiveWorkflow: y.stepCount > 0,
            visitedSignatures: W
          }), !(X != null && X.ok))
            return await z() ? y : C({
              stage: T.MONITORING_PAGE,
              ctaRetry: { ...oe, phase: "monitoring" },
              message: (X == null ? void 0 : X.message) || "Monitoring page changes for application CTA..."
            });
          const gt = X.signature ? Array.from(/* @__PURE__ */ new Set([...W, X.signature])).slice(-40) : W;
          if (await Ya(
            {
              url: Te,
              adapterName: y.adapterName || "",
              ctaLabel: X.label || Ce || "",
              success: !0
            },
            { chromeApi: _ }
          ).catch(() => null), await C({
            entryHops: y.entryHops + 1,
            actionSignatures: gt,
            ctaRetry: { ...oe, phase: "found", nextCheckAtMs: null },
            stage: X.isExternal ? T.OPENING_PORTAL : T.OPENING_JOB_DETAILS,
            message: X.isExternal ? `Opening application portal (${X.label || "Apply"})...` : `Clicked ${X.label || "Apply"} — verifying application flow...`
          }), X.action === "navigate_url" && X.targetUrl && ((Kt = _ == null ? void 0 : _.tabs) != null && Kt.update))
            await Ur(_, w, {
              url: X.targetUrl,
              active: K === ce.ASSISTED
            }), await x(w);
          else {
            const Z = await Ka(Ae, w, _, { sleepFn: F });
            Z != null && Z.id ? (w = Z.id, await xe(Z.id, Z.url || X.targetUrl || ""), await x(w)) : (await F(900), await x(w));
          }
          continue;
        }
        await C({
          entryHops: y.entryHops + 1,
          ctaRetry: { ...oe, phase: "found", nextCheckAtMs: null }
        }), X.action === "navigate_url" && X.targetUrl && ((hr = _ == null ? void 0 : _.tabs) != null && hr.update) ? (await Ur(_, w, { url: X.targetUrl, active: K === ce.ASSISTED }), await x(w)) : (await F(900), await x(w));
        continue;
      }
      await Ee(D, { chromeApi: _ }), await se(w), await C({
        stage: T.FORM_DETECTED,
        message: "Application form detected."
      });
      let qe = $;
      const Le = await S(w, {
        type: P.AGENT_SCROLL_DISCOVER,
        maxSteps: 3
      }).catch(() => null);
      (Le != null && Le.scrolledWindow || Le != null && Le.scrolledModal || Le != null && Le.discoveredMore) && (qe = await S(w, {
        type: P.AGENT_INSPECT_PAGE
      }) || $);
      const Xe = Array.isArray((ve = qe.scan) == null ? void 0 : ve.fields) ? qe.scan.fields : Array.isArray((kt = $.scan) == null ? void 0 : kt.fields) ? $.scan.fields : [], Xt = Xe.some((W) => W.type === "file"), yt = ((Lt = (Se = qe.scan) == null ? void 0 : Se.stepInfo) == null ? void 0 : Lt.stepFingerprint) || ((Pt = (qt = $.scan) == null ? void 0 : qt.stepInfo) == null ? void 0 : Pt.stepFingerprint) || `step_${y.stepCount + 1}`;
      await C({
        stage: T.FILLING_DETAILS,
        message: "Filling details from profile, Answer Memory & library...",
        requiresFileUpload: y.requiresFileUpload || Xt
      });
      const Ar = await Promise.resolve().then(() => g({ userId: e || y.userId || "" })).catch(() => null), Qt = (((Wt = a == null ? void 0 : a.education) == null ? void 0 : Wt.length) || 0) > 0 || (((Ht = a == null ? void 0 : a.experience) == null ? void 0 : Ht.length) || 0) + (((Sr = a == null ? void 0 : a.internships) == null ? void 0 : Sr.length) || 0) > 0 || (((Tr = a == null ? void 0 : a.projects) == null ? void 0 : Tr.length) || 0) > 0 || (((zt = a == null ? void 0 : a.certifications) == null ? void 0 : zt.length) || 0) > 0;
      let je = Ho({
        fields: Xe,
        profile: a,
        answerMemories: ee,
        personalLibrary: Ar,
        jobContext: {
          jobTitle: ((at = y.job) == null ? void 0 : at.title) || "",
          companyName: ((ot = y.job) == null ? void 0 : ot.company) || "",
          jobDescription: ((H = y.job) == null ? void 0 : H.jobDescription) || ""
        },
        hasUploadedResume: !!c,
        deferRepeatableSections: Qt
      });
      const mt = u ? ei(je) : [];
      if (u && mt.length > 0) {
        await C({
          stage: T.ANSWERING_QUESTIONS,
          message: `Completing ${mt.length} application question${mt.length === 1 ? "" : "s"}...`
        });
        const W = await L({
          questions: mt,
          jobContext: {
            jobTitle: y.job.title,
            companyName: y.job.company,
            location: y.job.location,
            jobDescription: y.job.jobDescription
          }
        });
        W != null && W.ok && Array.isArray((fe = W.data) == null ? void 0 : fe.answers) && (je = ti(je, W.data.answers));
      }
      if (await z()) return y;
      const ga = ni(je, { allowAiAnswers: u });
      let ln = 0;
      const un = [];
      if (ga.length > 0) {
        const W = await I(w, ga);
        if (W != null && W.ok) {
          const oe = W.results || [];
          pe.push(...oe);
          for (const Y of oe)
            Y.verified && Y.outcome === "filled" && (ln += 1, un.push({
              fieldId: Y.fieldId,
              label: Y.label || Y.fieldId,
              verified: !0
            }));
        }
      }
      const Ut = [];
      if (Xt && c) {
        const W = Xo(Xe);
        if (W.resumeUploadFields.length > 0 && U) {
          await C({
            stage: T.UPLOADING_RESUME,
            message: "Uploading resume..."
          });
          const oe = zo({
            url: Te,
            jobTitle: ((cn = y.job) == null ? void 0 : cn.title) || "",
            companyName: ((Jt = y.job) == null ? void 0 : Jt.company) || "",
            tabId: w
          }), Y = await U({
            userId: e,
            jobContextId: oe,
            originalResume: c,
            targetTabId: w,
            resumeUploadFields: W.resumeUploadFields,
            downloadOriginal: N.downloadOriginal || Ao,
            downloadJobSpecific: N.downloadJobSpecific || wo,
            uploadFile: N.uploadFile || fi
          }).catch(() => null);
          Y != null && Y.verified ? un.push({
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
      Qt && !await z() && (N.executeRepeatableSections || typeof ((oa = _ == null ? void 0 : _.runtime) == null ? void 0 : oa.id) == "string") && await (N.executeRepeatableSections || pi)(w, a).catch(() => null), await C({
        stage: T.VERIFYING,
        message: "Verifying application fields..."
      });
      let we = await S(w, {
        type: P.AGENT_INSPECT_PAGE
      });
      const Rt = (we == null ? void 0 : we.controls) || $.controls;
      if (!(Rt != null && Rt.hasNextControl) && !(Rt != null && Rt.hasSubmitControl)) {
        const W = await S(w, {
          type: P.AGENT_SCROLL_DISCOVER,
          maxSteps: 4
        }).catch(() => null);
        (W != null && W.scrolledWindow || W != null && W.scrolledModal || W != null && W.discoveredMore) && (we = await S(w, {
          type: P.AGENT_INSPECT_PAGE
        }) || we);
      }
      const We = ((ia = we == null ? void 0 : we.validation) == null ? void 0 : ia.invalidFields) || [], wr = ((sa = we == null ? void 0 : we.validation) == null ? void 0 : sa.emptyRequired) || [];
      wr.length > 0 && Ut.push(`Required fields still empty: ${wr.slice(0, 4).join(", ")}`), We.length > 0 && Ut.push(`Check validation on: ${We.slice(0, 3).join(", ")}`);
      const Zt = y.filledTotal + ln, zi = [
        ...y.completedSteps,
        {
          stepNumber: y.stepCount + 1,
          label: ((la = (ca = $.scan) == null ? void 0 : ca.stepInfo) == null ? void 0 : la.stepLabel) || `Step ${y.stepCount + 1}`,
          filledCount: ln
        }
      ], Ji = [...y.filledValues || [], ...un].slice(-100);
      await C({
        stepCount: y.stepCount + 1,
        filledTotal: Zt,
        filledValues: Ji,
        completedSteps: zi,
        manualItems: Ut,
        verificationStatus: We.length > 0 ? "validation_errors" : "verified"
      });
      const Ge = (we == null ? void 0 : we.controls) || $.controls;
      if (!!(we != null && we.isFinalReviewStep) || !!(Ge != null && Ge.hasSubmitControl) && !(Ge != null && Ge.hasNextControl) || !(Ge != null && Ge.hasNextControl)) {
        if (K === ce.AUTONOMOUS && !!(Ge != null && Ge.hasSubmitControl) && !Wr({ url: Te, title: ((ua = y.job) == null ? void 0 : ua.title) || "" })) {
          if (We.length > 0 || wr.length > 0)
            return C({
              stage: T.WAITING_FOR_USER_INFO,
              pauseReason: We.length > 0 ? "validation_errors" : "missing_required",
              verificationStatus: "needs_review",
              manualItems: Ut,
              message: We.length > 0 ? `Cannot submit yet — fix validation error(s): ${We.slice(0, 3).join(", ")}.` : `Cannot submit yet — complete required field(s): ${wr.slice(0, 4).join(", ")}.`
            });
          if (await Hr(
            e,
            { url: Te, company: ((da = y.job) == null ? void 0 : da.company) || "", title: ((fa = y.job) == null ? void 0 : fa.title) || "" },
            { chromeApi: _ }
          ))
            return C({
              stage: T.SUBMITTED,
              message: "Already submitted previously (duplicate submission prevented)."
            });
          await C({
            stage: T.SUBMITTING,
            message: "Submitting application..."
          });
          const Y = await S(w, {
            type: P.AGENT_CLICK_SUBMIT,
            mode: ce.AUTONOMOUS
          });
          if (!(Y != null && Y.ok))
            return (Y == null ? void 0 : Y.reason) === "captcha" ? C({
              stage: T.WAITING_FOR_CAPTCHA,
              pauseReason: "captcha",
              message: Y.message || "Complete CAPTCHA verification to finish submitting."
            }) : (Y == null ? void 0 : Y.reason) === "otp" ? C({
              stage: T.WAITING_FOR_OTP,
              pauseReason: "otp",
              message: Y.message || "Complete OTP verification to finish submitting."
            }) : (Y == null ? void 0 : Y.reason) === "login" ? C({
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
                status: De.READY_TO_REVIEW,
                resume: c,
                plan: je,
                fillResults: pe
              })
            ), C({
              stage: T.READY_FOR_REVIEW,
              pauseReason: (Y == null ? void 0 : Y.reason) || "awaiting_user_submission",
              message: (Y == null ? void 0 : Y.message) || "Could not click final Submit automatically. Review on the page."
            }));
          let He = null;
          for (let Be = 0; Be < 8; Be += 1) {
            await F(Be === 0 ? 1200 : 1e3), Be === 2 && await x(w).catch(() => null);
            const X = await S(w, {
              type: P.AGENT_DETECT_SUBMISSION
            });
            if (X != null && X.confirmed) {
              He = X;
              break;
            }
          }
          if (He != null && He.confirmed) {
            const Be = (/* @__PURE__ */ new Date()).toISOString(), X = {
              confirmed: !0,
              confirmationText: String(He.confirmationText || "Application submitted").slice(0, 300),
              confirmedAt: Be,
              url: String(He.url || Te).slice(0, 900)
            };
            await Ya(
              {
                url: X.url || Te,
                adapterName: y.adapterName || "",
                submitLabel: Y.label || "",
                confirmationPhrase: X.confirmationText,
                fieldsFilledCount: Zt,
                success: !0
              },
              { chromeApi: _ }
            ).catch(() => null), await (N.saveAppliedJob || ((Ae) => Ru(e, Ae, { chromeApi: _, syncBackend: d })))({
              jobTitle: y.job.title,
              companyName: y.job.company,
              portal: y.portalName || y.portalId || "",
              jobUrl: X.url || Te,
              confirmationText: X.confirmationText,
              confirmed: !0,
              appliedAt: Be
            }).catch(() => {
            }), await M(
              Mt({
                userId: e,
                workflow: me.AUTO_APPLY,
                url: X.url || Te,
                companyName: y.job.company,
                jobTitle: y.job.title,
                location: y.job.location,
                status: De.SUBMITTED_CONFIRMED,
                resume: c,
                plan: je,
                fillResults: pe
              })
            );
            const j = await C({
              stage: T.SUBMITTED,
              pauseReason: "",
              submissionEvidence: X,
              verificationStatus: "verified",
              message: `Application confirmed: ${X.confirmationText}`
            });
            return b && await qr(D, { userId: e, chromeApi: _ }).catch(() => {
            }), j;
          }
          return await M(
            Mt({
              userId: e,
              workflow: me.AUTO_APPLY,
              url: Te,
              companyName: y.job.company,
              jobTitle: y.job.title,
              location: y.job.location,
              status: De.SUBMISSION_UNCONFIRMED,
              resume: c,
              plan: je,
              fillResults: pe
            })
          ), C({
            stage: T.SUBMISSION_UNCONFIRMED,
            pauseReason: "submission_pending_confirmation",
            verificationStatus: "submission_pending_confirmation",
            message: "Awaiting submission confirmation."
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
            status: De.READY_TO_REVIEW,
            resume: c,
            plan: je,
            fillResults: pe
          })
        ), C({
          stage: T.READY_FOR_REVIEW,
          pauseReason: "awaiting_user_submission",
          verificationStatus: We.length > 0 ? "needs_review" : "verified",
          message: Zt > 0 ? `Ready for final review — ${Zt} field${Zt === 1 ? "" : "s"} verified. Review on the page and click Submit manually.` : "Ready for final review. Complete any remaining items on the page and click Submit manually."
        });
      }
      const _a = `${Te}|${yt}|click_next`;
      if (y.clickedNextFingerprints.includes(yt) || (y.actionSignatures || []).includes(_a))
        return C({
          stage: T.READY_FOR_REVIEW,
          pauseReason: "awaiting_user_submission",
          message: "Stopped to avoid repeating the same step. Review the page and continue manually."
        });
      if (We.length > 0)
        return C({
          stage: T.WAITING_FOR_USER_INFO,
          pauseReason: "validation_errors",
          verificationStatus: "validation_errors",
          message: `Waiting for review — fix validation error(s) before continuing: ${We.slice(0, 3).join(", ")}.`
        });
      await C({
        stage: T.NEXT_STEP,
        message: "Processing next step...",
        clickedNextFingerprints: [...y.clickedNextFingerprints, yt],
        actionSignatures: [...y.actionSignatures || [], _a].slice(-40)
      });
      const Dt = await S(w, {
        type: P.AGENT_CLICK_NEXT
      });
      if (!(Dt != null && Dt.ok))
        return C({
          stage: T.READY_FOR_REVIEW,
          pauseReason: "awaiting_user_submission",
          message: (Dt == null ? void 0 : Dt.message) || "Review this step and click Next manually."
        });
      const dn = await k(w, yt, { timeoutMs: 4500 });
      dn != null && dn.changed || await F(700);
    }
    return C({
      stage: T.READY_FOR_REVIEW,
      pauseReason: "awaiting_user_submission",
      message: `Completed ${y.stepCount} steps (${y.filledTotal} fields verified). Review and submit manually.`
    });
  } catch (w) {
    return await M(
      Mt({
        userId: e,
        workflow: me.AUTO_APPLY,
        url: y.currentUrl || ((pa = y.job) == null ? void 0 : pa.url) || "",
        companyName: ((ba = y.job) == null ? void 0 : ba.company) || "",
        jobTitle: ((ya = y.job) == null ? void 0 : ya.title) || "",
        location: ((ma = y.job) == null ? void 0 : ma.location) || "",
        status: De.NEEDS_ATTENTION,
        resume: c,
        plan: [],
        fillResults: []
      })
    ).catch(() => {
    }), C({
      stage: T.ERROR,
      message: (w == null ? void 0 : w.message) || "An unexpected error occurred during automation."
    });
  } finally {
    Qn(D);
  }
}
function Gu(e, { query: t = "software developer", location: r = "India" } = {}) {
  const n = String(t || "software developer").trim(), o = String(r || "India").trim(), i = n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "software-developer", l = o.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  switch (e) {
    case "unstop":
      return `https://unstop.com/jobs?searchTerm=${encodeURIComponent(n)}`;
    case "internshala":
      return `https://internshala.com/internships/keywords-${encodeURIComponent(i)}/`;
    case "naukri":
      return l && l !== "india" ? `https://www.naukri.com/${i}-jobs-in-${l}` : `https://www.naukri.com/${i}-jobs`;
    case "indeed":
      return `https://in.indeed.com/jobs?q=${encodeURIComponent(n)}&l=${encodeURIComponent(o)}`;
    case "apna":
      return `https://apna.co/jobs?text=${encodeURIComponent(n)}`;
    case "linkedin":
      return `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(n)}&location=${encodeURIComponent(o)}`;
    default:
      return null;
  }
}
const ju = Object.freeze([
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
function Bu({ skills: e = [], roles: t = [], customKeywords: r = [] } = {}) {
  const n = [...t, ...e, ...r].join(" "), o = /* @__PURE__ */ new Set();
  for (const i of r || []) {
    const l = String(i || "").trim();
    l && o.add(l);
  }
  for (const i of ju)
    if (i.re.test(n))
      for (const l of i.titles) o.add(l);
  if (o.size === 0)
    for (const i of ["Software Developer", "Software Engineer", "Full Stack Developer", "Junior Software Developer"])
      o.add(i);
  return Array.from(o).slice(0, 40);
}
function Ui(e = null, t = null, { globalSearch: r = !0, customKeywords: n = [] } = {}) {
  var p, a, c, u, d, b, m, h;
  const o = [
    ((a = (p = e == null ? void 0 : e.experience) == null ? void 0 : p[0]) == null ? void 0 : a.jobTitle) || "",
    ((u = (c = e == null ? void 0 : e.internships) == null ? void 0 : c[0]) == null ? void 0 : u.jobTitle) || ""
  ].filter(Boolean), i = [];
  for (const A of mo)
    for (const O of ((d = e == null ? void 0 : e.skills) == null ? void 0 : d[A]) || []) {
      const N = String(O || "").trim();
      N && !i.includes(N) && i.push(N);
    }
  for (const A of ((b = t == null ? void 0 : t.parsedData) == null ? void 0 : b.skills) || []) {
    const O = String(A || "").trim();
    O && !i.includes(O) && i.push(O);
  }
  const l = Bu({ skills: i, roles: o, customKeywords: n }), f = String(o[0] || i.slice(0, 2).join(" ") || l[0] || "software developer").trim(), s = r ? "Worldwide" : String(((m = e == null ? void 0 : e.personal) == null ? void 0 : m.city) || ((h = e == null ? void 0 : e.personal) == null ? void 0 : h.location) || "Worldwide").split(",")[0].trim() || "Worldwide";
  return { query: f, location: s, roleVariations: l };
}
const $u = "autofy_custom_portals:", Ri = "autofy_portal_status:", Yu = /* @__PURE__ */ new Map(), Di = /* @__PURE__ */ new Map();
function on(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
const Mn = Object.freeze([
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
async function Vu(e, { chromeApi: t = on() } = {}) {
  var n;
  const r = `${$u}${String(e || "default")}`;
  if (!((n = t == null ? void 0 : t.storage) != null && n.local)) return [...Yu.get(r) || []];
  try {
    const o = await t.storage.local.get(r);
    return Array.isArray(o == null ? void 0 : o[r]) ? o[r] : [];
  } catch {
    return [];
  }
}
async function vi(e, { chromeApi: t = on() } = {}) {
  const r = await Vu(e, { chromeApi: t });
  return [...Mn, ...r];
}
function Mi(e, t = Mn) {
  return t.find((r) => r.id === e) || Mn.find((r) => r.id === e) || null;
}
async function Ku(e, { chromeApi: t = on() } = {}) {
  var n;
  const r = `${Ri}${String(e || "default")}`;
  if (!((n = t == null ? void 0 : t.storage) != null && n.local)) return { ...Di.get(r) || {} };
  try {
    const o = await t.storage.local.get(r);
    return o != null && o[r] && typeof o[r] == "object" ? o[r] : {};
  } catch {
    return {};
  }
}
async function mn(e, t, r = {}, { chromeApi: n = on() } = {}) {
  var f;
  if (!t) return {};
  const o = await Ku(e, { chromeApi: n }), i = {
    ...o,
    [t]: {
      ...o[t] || {},
      ...r,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    }
  }, l = `${Ri}${String(e || "default")}`;
  if (Di.set(l, i), (f = n == null ? void 0 : n.storage) != null && f.local)
    try {
      await n.storage.local.set({ [l]: i });
    } catch {
    }
  return i;
}
const Fi = 3, qu = 18e3;
function sn(e) {
  return new Promise((t) => setTimeout(t, e));
}
function ta(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Wu(e = "", t = "", r = "") {
  return an({ url: e, company: t, title: r });
}
async function Hu(e, t, r = qu) {
  var o;
  if (!((o = t == null ? void 0 : t.tabs) != null && o.get)) return null;
  const n = Date.now() + r;
  for (; Date.now() < n; ) {
    try {
      const i = await t.tabs.get(e);
      if ((i == null ? void 0 : i.status) === "complete" && /^https?:\/\//i.test(i.url || ""))
        return i;
    } catch {
      return null;
    }
    await sn(350);
  }
  return null;
}
async function xi({
  parentTaskId: e,
  portal: t,
  userId: r,
  query: n,
  location: o,
  applicationLimit: i,
  // number or null (Unlimited)
  unlimited: l,
  profile: f,
  resume: s,
  allowAiAnswers: p,
  seenJobUrls: a,
  sessionStartMs: c,
  syncBackend: u,
  existingPortalTask: d = null,
  slotAllocator: b = null
}, m = {}) {
  var M, x, F, G;
  const h = ta(m.chromeApi), A = m.runApplication || Gt, O = m.waitForTabLoad || ((U) => Hu(U, h)), N = m.sleepFn || sn, _ = m.upsertTask || ((U) => It(U, { chromeApi: h, syncBackend: u })), S = m.countConfirmed || (() => Ti(r, { chromeApi: h, sinceMs: c, parentTaskId: e })), I = m.ingestJobs || fs, k = m.extractPortal || (async (U, B) => {
    const D = await et(U, { chromeApi: h });
    if (!D.ok)
      return { ok: !1, status: "manual_access_required", reason: D.error || "Grant site access first." };
    try {
      return await h.tabs.sendMessage(U, {
        type: P.DISCOVERY_EXTRACT_PORTAL,
        portalId: B
      }) || { ok: !1, status: "temporarily_unavailable", reason: "No response from portal." };
    } catch {
      return { ok: !1, status: "temporarily_unavailable", reason: "Lost connection to portal tab." };
    }
  }), v = (d == null ? void 0 : d.taskId) || nn(`portal_${t.id}`);
  if (!Xn(v))
    return { portalId: t.id, status: "already_running", processed: 0 };
  const L = new Set(
    Array.isArray((M = d == null ? void 0 : d.recovery) == null ? void 0 : M.processedJobUrls) ? d.recovery.processedJobUrls : []
  ), g = () => dt(v) || dt(e), E = (U) => _({
    ...U,
    taskId: v,
    parentTaskId: e,
    userId: r,
    workflow: _e.AUTO_APPLY,
    mode: ce.AUTONOMOUS,
    portalId: t.id,
    portalName: t.name,
    allowAiAnswers: !!p,
    progress: {
      targetLimit: l ? null : i,
      unlimited: !!l,
      ...U.progress || {}
    },
    recovery: {
      ...(d == null ? void 0 : d.recovery) || {},
      ...U.recovery || {},
      processedJobUrls: Array.from(L).slice(-100)
    }
  });
  try {
    const U = Gu(t.id, { query: n, location: o }) || t.homeUrl;
    if (!U || !((x = h == null ? void 0 : h.tabs) != null && x.create))
      return await E({
        status: R.FAILED,
        stage: T.UNSUPPORTED,
        message: "Portal requires Chrome extension browser control."
      }), { portalId: t.id, status: "failed", processed: 0 };
    let B = Number.isInteger(d == null ? void 0 : d.tabId) ? d.tabId : null;
    if (B && ((F = h == null ? void 0 : h.tabs) != null && F.get))
      try {
        await h.tabs.get(B);
      } catch {
        B = null;
      }
    if (!B) {
      await E({
        status: R.RUNNING,
        stage: T.SEARCHING_JOBS,
        message: `Searching jobs on ${t.name}...`,
        jobContext: { url: U, title: `${t.name} search`, company: t.name, location: o }
      });
      const J = await Ei(h, { url: U, active: !1 });
      if (B = (J == null ? void 0 : J.id) || null, !B)
        return await E({
          status: R.FAILED,
          stage: T.ERROR,
          message: `Could not open ${t.name} tab.`
        }), { portalId: t.id, status: "failed", processed: 0 };
      await E({ tabId: B }), await O(B), await N(800);
    }
    const D = g();
    if (D)
      return await E({
        status: D === "paused" ? R.PAUSED : R.STOPPED,
        stage: D,
        message: D === "paused" ? "Paused by user." : "Stopped by user."
      }), { portalId: t.id, status: D, processed: 0 };
    let K = await k(B, t.id);
    if ((K == null ? void 0 : K.status) === "login_required" || (K == null ? void 0 : K.status) === "manual_access_required")
      return await mn(r, t.id, {
        connectionStatus: K.status === "login_required" ? "login_required" : "attention",
        message: K.reason || "Sign in required."
      }, { chromeApi: h }), await E({
        status: R.WAITING,
        stage: K.status === "login_required" ? T.WAITING_FOR_LOGIN : T.WAITING_FOR_CAPTCHA,
        pauseReason: K.status,
        message: K.reason || `Sign in on ${t.name}, then click Resume.`
      }), { portalId: t.id, status: "waiting", processed: 0 };
    (K == null ? void 0 : K.status) === "temporarily_unavailable" ? await mn(r, t.id, {
      connectionStatus: "attention",
      message: K.reason || "Portal did not return accessible listings."
    }, { chromeApi: h }) : await mn(r, t.id, {
      connectionStatus: "connected",
      message: "Accessible in Chrome."
    }, { chromeApi: h });
    const y = Array.isArray(K == null ? void 0 : K.jobs) ? K.jobs : [], C = [];
    for (const J of y) {
      const Ne = J.applyUrl || J.url || "";
      if (!/^https?:\/\//i.test(Ne) || Wr({ url: Ne, title: J.title || "" })) continue;
      const Q = Wu(Ne, J.company || "", J.title || "");
      a.has(Q) || L.has(Q) || await Hr(
        r,
        { url: Ne, company: J.company || "", title: J.title || "" },
        { chromeApi: h }
      ) || (a.add(Q), C.push({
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
    }), C.length === 0)
      return await E({
        status: R.COMPLETED,
        stage: T.IDLE,
        message: `No new accessible jobs found on ${t.name} right now.`
      }), { portalId: t.id, status: "completed", processed: 0 };
    const le = t.supportsParallel ? Math.max(1, Math.min(t.maxConcurrency || 1, Fi)) : 1;
    let se = Number((G = d == null ? void 0 : d.progress) == null ? void 0 : G.current) || 0, Fe = 0, xe = !1;
    const rt = async () => {
      for (; Fe < C.length; ) {
        const J = g();
        if (J) {
          await E({
            status: J === "paused" ? R.PAUSED : R.STOPPED,
            stage: J,
            message: J === "paused" ? "Paused by user." : "Stopped by user."
          });
          return;
        }
        if (!l && Number.isInteger(i) && i > 0 && !(b ? b.tryReserve() : se < i)) {
          xe = !0;
          const Re = await S();
          await E({
            status: R.WAITING,
            stage: T.READY_FOR_REVIEW,
            pauseReason: "limit_reached",
            message: `Application limit reached (${i} started, ${Re} confirmed).`,
            progress: { submittedCount: Re, current: se, total: C.length }
          });
          return;
        }
        const Ne = Fe;
        Fe += 1;
        const Q = C[Ne];
        L.add(Q.key), se += 1, await E({
          status: R.RUNNING,
          stage: T.OPENING_JOB,
          message: `Preparing ${Q.title || "application"} (${Ne + 1}/${C.length}) on ${t.name}...`,
          progress: { current: se, total: C.length }
        }), await A({
          userId: r,
          job: Q,
          parentTaskId: e,
          originListingTabId: B,
          mode: ce.AUTONOMOUS,
          portalId: t.id,
          portalName: t.name,
          profile: f,
          resume: s,
          allowAiAnswers: !!p,
          syncBackend: u,
          removeCompletedOnSubmit: !0,
          shouldStop: () => !!g(),
          getStopReason: () => g() === "paused" ? T.PAUSED : T.STOPPED
        });
      }
    }, z = [];
    for (let J = 0; J < le; J += 1)
      z.push(rt());
    await Promise.all(z);
    const Ie = await S();
    return !g() && !xe && await E({
      status: Ie > 0 ? R.COMPLETED : R.WAITING,
      stage: Ie > 0 ? T.SUBMITTED : T.MONITORING_PAGE,
      message: `Processed ${se} job${se === 1 ? "" : "s"} on ${t.name} (${Ie} confirmed submission${Ie === 1 ? "" : "s"}).`,
      progress: {
        current: se,
        total: C.length,
        submittedCount: Ie
      }
    }), { portalId: t.id, status: xe ? "limit_reached" : "done", processed: se };
  } catch (U) {
    return await E({
      status: R.FAILED,
      stage: T.ERROR,
      error: (U == null ? void 0 : U.message) || "Portal worker error.",
      message: (U == null ? void 0 : U.message) || `Error running ${t.name}.`
    }), { portalId: t.id, status: "failed", processed: 0 };
  } finally {
    Qn(v);
  }
}
async function qa({
  userId: e,
  selectedPortalIds: t = [],
  applicationLimit: r = null,
  // null = Unlimited
  unlimited: n = !0,
  profile: o = null,
  resume: i = null,
  allowAiAnswers: l = !1,
  syncBackend: f = !1,
  existingParentTask: s = null
}, p = {}) {
  var E, M, x;
  const a = ta(p.chromeApi), c = p.portals || await vi(e, { chromeApi: a }), d = (t.length > 0 ? t : (s == null ? void 0 : s.selectedPortalIds) || []).map((F) => Mi(F, c)).filter(Boolean);
  if (d.length === 0)
    return { ok: !1, error: "Select at least one portal to start Autonomous Apply." };
  const b = ((E = s == null ? void 0 : s.progress) == null ? void 0 : E.unlimited) !== void 0 && t.length === 0 ? !!s.progress.unlimited : !!n || r === null || r === "", m = r ?? ((M = s == null ? void 0 : s.progress) == null ? void 0 : M.targetLimit), h = b ? null : Math.max(1, Math.min(500, Math.floor(Number(m) || 10))), A = (s == null ? void 0 : s.taskId) || nn("auto_run"), O = s != null && s.createdAt && Date.parse(s.createdAt) || Date.now(), N = /* @__PURE__ */ new Set(), { query: _, location: S } = Ui(o, i), I = p.upsertTask || ((F) => It(F, { chromeApi: a, syncBackend: f }));
  if (!Xn(A))
    return { ok: !1, alreadyRunning: !0, parentTaskId: A };
  const k = s ? (await Kr({ userId: e, workflow: _e.AUTO_APPLY }, { chromeApi: a })).filter(
    (F) => F.parentTaskId === A && F.portalId && F.taskId.startsWith("portal_")
  ) : [], v = new Map(k.map((F) => [F.portalId, F]));
  for (const F of k)
    for (const G of ((x = F.recovery) == null ? void 0 : x.processedJobUrls) || [])
      N.add(G);
  let L = k.reduce(
    (F, G) => {
      var U;
      return F + (Number((U = G.progress) == null ? void 0 : U.current) || 0);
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
    mode: ce.AUTONOMOUS,
    selectedPortalIds: d.map((F) => F.id),
    allowAiAnswers: !!l,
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
    const F = p.sleepFn || sn, G = d.map(
      (C, le) => (async () => (le > 0 && await F(le * 250), xi(
        {
          parentTaskId: A,
          portal: C,
          userId: e,
          query: _,
          location: S,
          applicationLimit: h,
          unlimited: b,
          profile: o,
          resume: i,
          allowAiAnswers: !!l,
          seenJobUrls: N,
          sessionStartMs: O,
          syncBackend: f,
          existingPortalTask: v.get(C.id) || null,
          slotAllocator: g
        },
        p
      )))()
    ), U = await Promise.all(G), B = U.reduce((C, le) => C + (le.processed || 0), 0), D = await (p.countConfirmed ? p.countConfirmed() : Ti(e, { chromeApi: a, sinceMs: O, parentTaskId: A })), K = dt(A), y = K === "stopped" ? R.STOPPED : K === "paused" ? R.PAUSED : D > 0 ? R.COMPLETED : R.WAITING;
    return await I({
      taskId: A,
      userId: e,
      workflow: _e.AUTO_APPLY,
      mode: ce.AUTONOMOUS,
      selectedPortalIds: d.map((C) => C.id),
      allowAiAnswers: !!l,
      status: y,
      stage: K === "stopped" ? T.STOPPED : K === "paused" ? T.PAUSED : D > 0 ? T.SUBMITTED : T.READY_FOR_REVIEW,
      message: K === "stopped" ? `Stopped (${B} processed, ${D} confirmed).` : `Processed ${B} application${B === 1 ? "" : "s"} across ${d.length} portal${d.length === 1 ? "" : "s"} (${D} confirmed).`,
      progress: {
        current: B,
        total: B,
        submittedCount: D,
        targetLimit: h,
        unlimited: b
      }
    }), { ok: !0, parentTaskId: A, totalProcessed: B, confirmed: D, results: U };
  } finally {
    Qn(A);
  }
}
async function zu({
  userId: e,
  listingTabId: t,
  listingUrl: r = "",
  applicationLimit: n = null,
  unlimited: o = !0,
  profile: i = null,
  resume: l = null,
  allowAiAnswers: f = !1,
  syncBackend: s = !1
}, p = {}) {
  const a = ta(p.chromeApi), c = p.runApplication || Gt, u = p.sleepFn || sn, b = await (p.discoverListing || (async (g) => {
    if (!(await et(g, { chromeApi: a })).ok) return { ok: !1, cards: [] };
    try {
      return await a.tabs.sendMessage(g, {
        type: P.AGENT_DISCOVER_LISTING
      }) || { ok: !1, cards: [] };
    } catch {
      return { ok: !1, cards: [] };
    }
  }))(t), m = Array.isArray(b == null ? void 0 : b.cards) ? b.cards : [], h = /* @__PURE__ */ new Set(), A = [];
  for (const g of m) {
    const E = (g == null ? void 0 : g.url) || "";
    if (!/^https?:\/\//i.test(E) || Wr({ url: E, title: g.title || "" })) continue;
    const M = an({ url: E, company: g.company || "", title: g.title || "" });
    h.has(M) || await Hr(e, { url: E, company: g.company || "", title: g.title || "" }, { chromeApi: a }) || (h.add(M), A.push({
      id: g.listingId || E,
      key: M,
      title: g.title || "",
      company: g.company || "",
      location: g.location || "",
      url: E,
      descriptionExcerpt: g.descriptionExcerpt || ""
    }));
  }
  const N = !!o || n === null || n === "" ? A.length : Math.max(1, Math.min(A.length, Math.floor(Number(n) || 10))), _ = A.slice(0, N);
  if (_.length === 0)
    return { ok: !1, totalFound: m.length, started: 0, error: "No eligible job cards found on this listing page." };
  const S = nn("listing_batch"), I = [..._], k = [], v = async (g) => {
    for (g > 0 && await u(g * 250); I.length > 0 && !dt(S); ) {
      const E = I.shift();
      if (!E) break;
      try {
        const M = await c({
          userId: e,
          job: E,
          parentTaskId: S,
          originListingTabId: t,
          mode: ce.AUTONOMOUS,
          profile: i,
          resume: l,
          allowAiAnswers: !!f,
          syncBackend: s,
          removeCompletedOnSubmit: !0,
          shouldStop: () => !!dt(S)
        });
        k.push(M);
      } catch (M) {
        k.push({ stage: T.ERROR, error: (M == null ? void 0 : M.message) || "Task error" });
      } finally {
      }
    }
  }, L = Math.max(1, Math.min(Fi, _.length));
  return await Promise.all(Array.from({ length: L }, (g, E) => v(E))), await qr(S, { userId: e, chromeApi: a }).catch(() => {
  }), {
    ok: !0,
    batchTaskId: S,
    listingUrl: r,
    totalFound: m.length,
    started: _.length,
    results: k
  };
}
const Tt = "autofy_ui_preferences", Ju = "autofy_ui_preferences:", Xu = new Set(Object.values(Ye)), Fn = Object.freeze({
  globalSearch: !0,
  availability: "Immediate",
  noticePeriodDays: 0,
  willingToRelocate: !0,
  flexibleExperience: !0,
  roleKeywords: []
}), lr = Object.freeze({
  confirmBeforeOverwrite: !0,
  showCompletionHints: !0,
  autofillMode: Ye.AUTO_WITH_AI_ANSWERS,
  autofillConsentGranted: !1,
  aiAnswersOptIn: !1,
  autoApplyPrefs: Fn
}), Wa = /* @__PURE__ */ new Map();
function Qu(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function Zu(e) {
  return !!(e != null && e.storage && e.storage.local);
}
function ed(e = "") {
  const t = String(e || "").trim();
  return t ? `${Ju}${t}` : Tt;
}
function Ha(e = {}) {
  const t = !!e.aiAnswersOptIn, r = Xu.has(e.autofillMode) ? e.autofillMode : Ye.AUTO_HIGH_CONFIDENCE, n = r === Ye.AUTO_WITH_AI_ANSWERS && !t ? Ye.AUTO_HIGH_CONFIDENCE : r, o = e.autoApplyPrefs && typeof e.autoApplyPrefs == "object" ? e.autoApplyPrefs : {}, i = {
    globalSearch: o.globalSearch !== void 0 ? !!o.globalSearch : Fn.globalSearch,
    availability: String(o.availability || Fn.availability).trim().slice(0, 60) || "Immediate",
    noticePeriodDays: Number.isFinite(Number(o.noticePeriodDays)) ? Math.max(0, Math.min(180, Math.floor(Number(o.noticePeriodDays)))) : 0,
    willingToRelocate: o.willingToRelocate !== void 0 ? !!o.willingToRelocate : !0,
    flexibleExperience: o.flexibleExperience !== void 0 ? !!o.flexibleExperience : !0,
    roleKeywords: Array.isArray(o.roleKeywords) ? Array.from(new Set(o.roleKeywords.map((l) => String(l || "").trim()).filter(Boolean))).slice(0, 40) : []
  };
  return {
    confirmBeforeOverwrite: !!(e.confirmBeforeOverwrite ?? lr.confirmBeforeOverwrite),
    showCompletionHints: !!(e.showCompletionHints ?? lr.showCompletionHints),
    autofillMode: n,
    autofillConsentGranted: !!e.autofillConsentGranted,
    aiAnswersOptIn: t,
    autoApplyPrefs: i
  };
}
async function Gr({ userId: e = "", chromeApi: t = Qu() } = {}) {
  const r = ed(e);
  if (!Zu(t)) {
    const n = Wa.get(r) || (e ? Wa.get(Tt) : null) || lr;
    return Ha(n);
  }
  try {
    const n = e ? [r, Tt] : [Tt], o = await t.storage.local.get(n), i = (o == null ? void 0 : o[r]) || (e ? o == null ? void 0 : o[Tt] : null);
    return e && !(o != null && o[r]) && (o != null && o[Tt]) && t.storage.local.set({ [r]: o[Tt] }).catch(() => {
    }), Ha({
      ...lr,
      ...i || {}
    });
  } catch {
    return { ...lr };
  }
}
const td = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, gn = 100, rd = 100, Gi = 250, za = "autofy_auto_email_state_v2", ye = Object.freeze({
  PENDING: "pending",
  SENDING: "sending",
  SENT: "sent",
  FAILED: "failed",
  UNCERTAIN: "uncertain"
});
function Ja(e = "") {
  return td.test(String(e || "").trim());
}
function nd(e = "") {
  const t = String(e || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
  return `send_${Date.now()}_${Math.random().toString(36).slice(2, 10)}_${t || "mail"}`;
}
function ad(e = []) {
  const t = [], r = [], n = [], o = [], i = [];
  for (const l of Array.isArray(e) ? e : [])
    if (l)
      switch (l.status) {
        case ye.SENDING:
          r.push(l);
          break;
        case ye.SENT:
          n.push(l);
          break;
        case ye.FAILED:
          o.push(l);
          break;
        case ye.UNCERTAIN:
          i.push(l);
          break;
        default:
          t.push(l);
          break;
      }
  return { pending: t, sending: r, sent: n, failed: o, uncertain: i };
}
function od(e) {
  var r, n, o, i, l;
  if ((e == null ? void 0 : e.ok) === !0)
    return ((r = e.data) == null ? void 0 : r.sent) === !0 && ((n = e.data) != null && n.messageId) ? {
      status: ye.SENT,
      messageId: String(e.data.messageId),
      attachedResume: !!((o = e.data) != null && o.attachedResume),
      fileName: ((i = e.data) == null ? void 0 : i.fileName) || null,
      sentAt: ((l = e.data) == null ? void 0 : l.sentAt) || (/* @__PURE__ */ new Date()).toISOString(),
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
async function id({
  queue: e = [],
  targetIds: t = [],
  sentKeyHistory: r = [],
  sendOne: n,
  delayMs: o = Gi,
  sleep: i = (s) => new Promise((p) => setTimeout(p, s)),
  onProgress: l = () => {
  },
  onItemUpdate: f = () => {
  }
} = {}) {
  const s = new Set(Array.isArray(r) ? r : []), p = new Set(Array.isArray(t) ? t : []);
  let a = (Array.isArray(e) ? e : []).map((I) => ({ ...I }));
  const c = a.filter(
    (I) => p.has(I.id) && I.status !== ye.SENT && !s.has(I.idempotencyKey)
  ), u = [], d = [];
  let b = !1, m = "", h = !1, A = "", O = !1, N = "", _ = 0;
  const S = (I, k) => {
    a = a.map((v) => v.id === I ? { ...v, ...k } : v), f(a, I, k);
  };
  for (let I = 0; I < c.length; I += 1) {
    const k = c[I], v = String(k.recipientEmail || "").trim().toLowerCase();
    l({
      current: I + 1,
      total: c.length,
      email: v,
      id: k.id
    }), I > 0 && o > 0 && await i(o), S(k.id, {
      status: ye.SENDING,
      error: "",
      errorCode: ""
    }), _ += 1;
    let L;
    try {
      L = await n({
        ...k,
        recipientEmail: v,
        subject: String(k.subject || "").trim(),
        body: String(k.body || "").trim()
      });
    } catch {
      S(k.id, {
        status: ye.UNCERTAIN,
        error: "Network interrupted. Check your Sent folder before retrying.",
        errorCode: "NETWORK_ERROR"
      });
      continue;
    }
    if (!(L != null && L.ok) && (L == null ? void 0 : L.status) === 401) {
      S(k.id, {
        status: ye.FAILED,
        error: L.error || "Session expired. Please sign in again.",
        errorCode: "SESSION_EXPIRED"
      }), b = !0, m = L.error || "Session expired. Please sign in again.";
      break;
    }
    const g = od(L);
    if (g.status === ye.SENT) {
      s.add(k.idempotencyKey), u.push(k.id), d.push(k.idempotencyKey), S(k.id, g);
      continue;
    }
    if (S(k.id, g), g.errorCode === "GMAIL_AUTH_FAILED" || g.errorCode === "GMAIL_TOKEN_EXPIRED" || g.errorCode === "MISSING_GMAIL_SEND_SCOPE" || L != null && L.needsReauth) {
      h = !0, A = g.error;
      break;
    }
    if (g.errorCode === "GMAIL_RATE_LIMITED") {
      O = !0, N = g.error;
      break;
    }
  }
  return {
    queue: a,
    newlySentIds: u,
    newlySentKeys: d,
    targetedCount: c.length,
    attemptedCount: _,
    unauthorizedHit: b,
    unauthorizedError: m,
    gmailAuthFailed: h,
    gmailAuthError: A,
    rateLimited: O,
    rateLimitError: N
  };
}
function ji(e = "") {
  const t = String(e || "").trim();
  return t ? `${za}:${t}` : za;
}
function sd(e, { preserveSending: t = !1 } = {}) {
  if (!e || typeof e != "object" || !e.id) return null;
  const r = String(e.status || ye.PENDING), n = r === ye.SENDING && !t ? ye.UNCERTAIN : Object.values(ye).includes(r) ? r : ye.PENDING, o = n === ye.SENT && !e.messageId ? ye.UNCERTAIN : n;
  return {
    id: String(e.id).slice(0, 120),
    recipientEmail: String(e.recipientEmail || "").slice(0, 254),
    companyName: String(e.companyName || "").slice(0, 180),
    jobTitle: String(e.jobTitle || "").slice(0, 180),
    subject: String(e.subject || "").slice(0, 200),
    body: String(e.body || "").slice(0, 12e3),
    attachResume: !!e.attachResume,
    status: o,
    idempotencyKey: typeof e.idempotencyKey == "string" && e.idempotencyKey.trim() ? e.idempotencyKey.trim().slice(0, 160) : nd(e.recipientEmail),
    error: r === ye.SENDING && !t ? "Interrupted while sending. Check your Sent folder before retrying." : String(e.error || "").slice(0, 500),
    errorCode: String(e.errorCode || "").slice(0, 80),
    messageId: e.messageId ? String(e.messageId).slice(0, 160) : null,
    attachedResume: !!e.attachedResume,
    fileName: e.fileName ? String(e.fileName).slice(0, 120) : null,
    sentAt: e.sentAt ? String(e.sentAt) : null,
    warnings: Array.isArray(e.warnings) ? e.warnings.map((i) => String(i || "").slice(0, 240)).filter(Boolean).slice(0, 2) : []
  };
}
function Bi(e = {}, t = {}) {
  const r = e && typeof e == "object" ? e : {}, n = Array.isArray(r.emailInputs) && r.emailInputs.length > 0 ? r.emailInputs.slice(0, gn).map((s) => String(s || "")) : [""], o = Array.isArray(r.queue) ? r.queue.map((s) => sd(s, t)).filter(Boolean).slice(0, rd) : [], i = Array.isArray(r.sentKeyHistory) ? Array.from(
    new Set(
      r.sentKeyHistory.filter((s) => typeof s == "string" && s.trim().length > 0).map((s) => s.trim().slice(0, 160))
    )
  ).slice(-250) : [], l = Number.isInteger(r.batchSentCount) && r.batchSentCount >= 0 ? r.batchSentCount : 0, f = r.lastBatchSuccess && typeof r.lastBatchSuccess == "object" && Number.isInteger(r.lastBatchSuccess.count) && r.lastBatchSuccess.count > 0 ? {
    count: r.lastBatchSuccess.count,
    sentAt: Number(r.lastBatchSuccess.sentAt) || Date.now()
  } : null;
  return {
    emailInputs: n,
    jobData: String(r.jobData || ""),
    extraNotes: String(r.extraNotes || ""),
    selectedDetectedEmails: Array.isArray(r.selectedDetectedEmails) ? r.selectedDetectedEmails.map((s) => String(s || "").trim().toLowerCase()).filter(Ja).slice(0, gn) : [],
    serverDetectedEmails: Array.isArray(r.serverDetectedEmails) ? r.serverDetectedEmails.map((s) => String(s || "").trim().toLowerCase()).filter(Ja).slice(0, gn) : [],
    defaultAttachResume: r.defaultAttachResume !== void 0 ? !!r.defaultAttachResume : void 0,
    queue: o,
    batchSentCount: l,
    sentKeyHistory: i,
    lastBatchSuccess: f,
    updatedAt: Date.now()
  };
}
function $i() {
  return typeof chrome > "u" || !chrome.storage ? null : chrome.storage.local && typeof chrome.storage.local.get == "function" ? chrome.storage.local : chrome.storage.session && typeof chrome.storage.session.get == "function" ? chrome.storage.session : null;
}
async function Xa(e = "", t = $i(), r = {}) {
  if (!t || typeof t.get != "function") return null;
  const n = ji(e);
  try {
    const o = await t.get(n);
    return !o || !o[n] ? null : Bi(o[n], r);
  } catch {
    return null;
  }
}
async function cd(e = "", t = {}, r = $i()) {
  if (!r || typeof r.set != "function") return !1;
  const n = ji(e);
  try {
    return await r.set({ [n]: Bi(t) }), !0;
  } catch {
    return !1;
  }
}
const xn = "autofy_fill_sessions_v1", ld = 720 * 60 * 1e3, ud = 12, Yi = 12, dd = 650, wt = /* @__PURE__ */ new Set(), st = /* @__PURE__ */ new Set();
let Vi = {};
function Ve(e) {
  return e || (typeof globalThis.chrome < "u" ? globalThis.chrome : void 0);
}
function fd(e) {
  return `fs_${e}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function Gn(e = {}, t = Date.now()) {
  const r = Object.entries(e || {}).filter(([, o]) => {
    if (!o || typeof o != "object" || !Number.isInteger(o.tabId)) return !1;
    const i = Number(o.updatedAtMs || Date.parse(o.updatedAt || ""));
    return Number.isNaN(i) ? !1 : t - i <= ld;
  });
  r.sort(
    (o, i) => Number(i[1].updatedAtMs || Date.parse(i[1].updatedAt || 0)) - Number(o[1].updatedAtMs || Date.parse(o[1].updatedAt || 0))
  );
  const n = {};
  for (const [o, i] of r.slice(0, ud))
    n[o] = i;
  return n;
}
async function gr(e = Ve()) {
  var r;
  const t = (r = e == null ? void 0 : e.storage) == null ? void 0 : r.local;
  if (!t || typeof t.get != "function")
    return Gn(Vi);
  try {
    const n = await t.get(xn);
    return Gn((n == null ? void 0 : n[xn]) || {});
  } catch {
    return {};
  }
}
async function ra(e, t = Ve()) {
  var o;
  const r = Gn(e);
  Vi = r;
  const n = (o = t == null ? void 0 : t.storage) == null ? void 0 : o.local;
  if (n && typeof n.set == "function")
    try {
      await n.set({ [xn]: r });
    } catch {
    }
  return r;
}
function pd(e, t = Ve()) {
  var r;
  if (!(!e || !((r = t == null ? void 0 : t.runtime) != null && r.sendMessage)))
    try {
      const n = t.runtime.sendMessage({
        type: P.FILL_SESSION_UPDATED,
        tabId: e.tabId,
        session: e
      });
      n && typeof n.catch == "function" && n.catch(() => {
      });
    } catch {
    }
}
async function Bt(e, { expectedUrl: t = "", userId: r = "", chromeApi: n = Ve() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const i = (await gr(n))[String(e)] || null;
  if (!i || r && i.userId && i.userId !== String(r))
    return null;
  if (t) {
    const l = Qr(t);
    if (l && i.origin && i.origin !== l)
      return null;
  }
  return i;
}
async function bd({ userId: e = "", chromeApi: t = Ve() } = {}) {
  const r = await gr(t);
  return Object.values(r).filter((n) => !e || !n.userId || n.userId === String(e)).sort((n, o) => Number(o.updatedAtMs || 0) - Number(n.updatedAtMs || 0));
}
async function Me(e, t = {}, { chromeApi: r = Ve(), nowMs: n = Date.now(), broadcast: o = !0 } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const i = await gr(r), l = String(e), f = i[l] || null, s = t.url !== void 0 ? t.url : (f == null ? void 0 : f.url) || "", p = t.origin !== void 0 ? t.origin : Qr(s) || (f == null ? void 0 : f.origin) || null, c = !!(f != null && f.origin && p && f.origin !== p) || !f ? {
    sessionId: fd(e),
    tabId: e,
    url: s,
    origin: p,
    lifecycleState: ne.READY_TO_FILL,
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
  return i[l] = d, await ra(i, r), o && pd(d, r), d;
}
async function Ki(e, { chromeApi: t = Ve() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return;
  st.add(e), wt.delete(e);
  const r = await gr(t);
  Object.prototype.hasOwnProperty.call(r, String(e)) && (delete r[String(e)], await ra(r, t));
}
async function yd({ chromeApi: e = Ve() } = {}) {
  const t = await gr(e), r = /* @__PURE__ */ new Set([
    ne.FILLING,
    ne.CONTINUING,
    ne.DETECTING_NEXT
  ]);
  let n = 0;
  const o = Date.now();
  for (const i of Object.values(t))
    r.has(i.lifecycleState) && !wt.has(i.tabId) && (i.lifecycleState = i.autoContinue ? ne.WAITING_TRANSITION : ne.PAUSED, i.updatedAtMs = o, i.updatedAt = new Date(o).toISOString(), n += 1);
  return n > 0 && await ra(t, e), { recovered: n };
}
async function md(e, { userId: t = "", chromeApi: r = Ve() } = {}) {
  if (!Number.isInteger(e) || e <= 0) return null;
  const n = await Bt(e, { userId: t, chromeApi: r });
  return t && !n || (st.add(e), await eu(e).catch(() => {
  }), !n) ? null : Me(
    e,
    {
      lifecycleState: ne.PAUSED,
      autoContinue: !1
    },
    { chromeApi: r }
  );
}
async function qi({
  tabId: e,
  userId: t = "",
  url: r = "",
  jobContext: n = null,
  jobContextId: o = null,
  allowAiAnswers: i = !1,
  isContinuation: l = !1,
  profile: f = null,
  resume: s = null,
  savedMemories: p = null,
  aiAnswersOverride: a = null
}, c = {}) {
  var k, v, L, g, E, M, x, F, G, U, B, D, K, y, C, le, se, Fe, xe, rt;
  const u = Ve(c.chromeApi);
  if (!Number.isInteger(e) || e <= 0)
    return { ok: !1, error: "Invalid browser tab identifier." };
  if (wt.has(e))
    return { ok: !1, busy: !0, error: "Automation is already running on this tab." };
  wt.add(e), st.delete(e);
  const d = c.prepareFormScanOnTab || Zl, b = c.executeAutofillOnTab || di, m = c.executeRepeatableSectionsOnTab || pi, h = c.fetchProfile || cr, A = c.fetchCurrentResume || sr, O = c.fetchAnswerMemories || Io, N = c.loadPersonalLibrarySafe || ui, _ = c.getLocalSavedAnswers || jo, S = c.generateApplicationAnswers || Eo, I = c.runContextResumeUpload || Qo;
  try {
    const z = await Bt(e, { chromeApi: u }), Ie = r || (z == null ? void 0 : z.url) || "", J = t || (z == null ? void 0 : z.userId) || "", Ne = i !== void 0 ? !!i : !!(z != null && z.allowAiAnswers), Q = n || (z == null ? void 0 : z.jobContext) || null;
    let ue = await Me(
      e,
      {
        userId: J,
        url: Ie,
        allowAiAnswers: Ne,
        jobContext: Q,
        lifecycleState: l ? ne.CONTINUING : ne.FILLING,
        autoContinue: !0,
        error: ""
      },
      { chromeApi: u }
    );
    const Re = await d(e);
    if (!(Re != null && Re.ok) || !((k = Re.result) != null && k.ok))
      return ue = await Me(
        e,
        {
          lifecycleState: ne.FAILED,
          autoContinue: !1,
          error: (Re == null ? void 0 : Re.error) || "Could not scan this application tab."
        },
        { chromeApi: u }
      ), { ok: !1, session: ue, error: ue.error };
    const q = Re.result, Ke = ((v = q == null ? void 0 : q.stepInfo) == null ? void 0 : v.stepFingerprint) || null;
    if (st.has(e))
      return ue = await Me(
        e,
        {
          detection: q,
          fieldsCount: ((L = q == null ? void 0 : q.fields) == null ? void 0 : L.length) || 0,
          currentStepKey: Ke,
          lifecycleState: ne.PAUSED,
          autoContinue: !1
        },
        { chromeApi: u }
      ), { ok: !0, session: ue, stoppedEarly: !0 };
    if ((g = q == null ? void 0 : q.stepInfo) != null && g.captchaDetected)
      return ue = await Me(
        e,
        {
          detection: q,
          fieldsCount: ((E = q == null ? void 0 : q.fields) == null ? void 0 : E.length) || 0,
          currentStepKey: Ke,
          lifecycleState: ne.WAITING_USER_INPUT,
          autoContinue: !0,
          error: ""
        },
        { chromeApi: u }
      ), { ok: !0, session: ue, pausedForCaptcha: !0 };
    if (!((M = q == null ? void 0 : q.fields) != null && M.length))
      return ue = await Me(
        e,
        {
          detection: q,
          fieldsCount: 0,
          currentStepKey: Ke,
          lifecycleState: ne.WAITING_TRANSITION,
          autoContinue: !!l
        },
        { chromeApi: u }
      ), { ok: !0, session: ue, noFields: !0 };
    let de = f, Oe = s, Ot = p, Ct = null;
    const nt = [];
    nt.push(
      Promise.resolve().then(() => N({ userId: J })).then((H) => {
        Ct = H || null;
      }).catch(() => {
        Ct = null;
      })
    ), de || nt.push(
      h().then((H) => {
        var fe;
        H != null && H.ok && (de = ((fe = H.data) == null ? void 0 : fe.profile) || null);
      })
    ), Oe || nt.push(
      A().then((H) => {
        var fe;
        H != null && H.ok && (Oe = ((fe = H.data) == null ? void 0 : fe.resume) || null);
      })
    ), Ot || nt.push(
      Promise.all([
        J ? _(J, { chromeApi: u }) : Promise.resolve([]),
        O(100)
      ]).then(([H, fe]) => {
        var Jt;
        Ot = [...fe != null && fe.ok && Array.isArray((Jt = fe.data) == null ? void 0 : Jt.items) ? fe.data.items : [], ...H];
      })
    ), await Promise.all(nt);
    const Yt = !!Oe, _r = (Oe == null ? void 0 : Oe.resumeVersion) || (Oe == null ? void 0 : Oe.updatedAt) || null, Vt = (((x = de == null ? void 0 : de.education) == null ? void 0 : x.length) || 0) > 0 || (((F = de == null ? void 0 : de.experience) == null ? void 0 : F.length) || 0) + (((G = de == null ? void 0 : de.internships) == null ? void 0 : G.length) || 0) > 0 || (((U = de == null ? void 0 : de.projects) == null ? void 0 : U.length) || 0) > 0 || (((B = de == null ? void 0 : de.certifications) == null ? void 0 : B.length) || 0) > 0;
    let ft = Ho({
      fields: q.fields || [],
      profile: de,
      answerMemories: Ot || [],
      personalLibrary: Ct,
      jobContext: Q || {},
      hasUploadedResume: Yt,
      deferRepeatableSections: Vt
    }), Je = Array.isArray(a) ? a : [];
    const Kt = ei(ft);
    if (Ne && Kt.length > 0 && Je.length === 0)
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
        H != null && H.ok && Array.isArray((D = H.data) == null ? void 0 : D.answers) && (Je = H.data.answers);
      } catch {
      }
    Je.length > 0 && (ft = ti(ft, Je));
    const hr = ni(ft, {
      allowAiAnswers: Ne
    });
    ue = await Me(
      e,
      {
        detection: q,
        fieldsCount: q.fields.length,
        currentStepKey: Ke,
        resumeVersion: _r,
        resumeFileName: (Oe == null ? void 0 : Oe.originalFileName) || "",
        aiAnswers: Je,
        lifecycleState: ne.FILLING
      },
      { chromeApi: u }
    );
    const ve = await b(e, hr);
    if (!(ve != null && ve.ok))
      return ue = await Me(
        e,
        {
          lifecycleState: ne.FAILED,
          autoContinue: !1,
          error: (ve == null ? void 0 : ve.error) || "Autofill execution failed.",
          retryCount: (Number(ue.retryCount) || 0) + 1
        },
        { chromeApi: u }
      ), { ok: !1, session: ue, error: ue.error };
    const kt = Array.isArray(ve.results) ? ve.results : [];
    let Se = ve.summary ? { ...ve.summary } : null;
    const Lt = [], qt = Xo(q.fields || []);
    if (!(Se != null && Se.stoppedEarly) && !st.has(e) && qt.resumeUploadFields.length > 0 && Yt) {
      const H = o || zo({
        url: Ie || ((K = q == null ? void 0 : q.stepInfo) == null ? void 0 : K.sanitizedUrl) || "",
        jobTitle: (Q == null ? void 0 : Q.jobTitle) || (q == null ? void 0 : q.jobTitle) || "",
        companyName: (Q == null ? void 0 : Q.companyName) || (q == null ? void 0 : q.companyName) || "",
        tabId: e
      }), fe = await I({
        userId: J,
        jobContextId: H,
        originalResume: Oe,
        targetTabId: e,
        resumeUploadFields: qt.resumeUploadFields,
        downloadOriginal: Ao,
        downloadJobSpecific: wo,
        uploadFile: fi
      }).catch(() => null);
      fe != null && fe.attempted && (fe.verified ? Lt.push(`Resume attached (${fe.fileName}).`) : fe.manualFallback && Lt.push(`Resume needs manual upload (${fe.fileName}).`));
    }
    let Pt = null;
    if (!(Se != null && Se.stoppedEarly) && !st.has(e) && Vt) {
      const H = await m(e, de).catch(() => null);
      H != null && H.ok && ((y = H.sections) == null ? void 0 : y.length) > 0 && (Pt = H, Se = {
        ...Se,
        stoppedEarly: !!(Se != null && Se.stoppedEarly || (C = H.summary) != null && C.stoppedEarly),
        repeatableEntriesAdded: Number(((le = H.summary) == null ? void 0 : le.entriesAdded) || 0),
        repeatableEntriesFilled: Number(((se = H.summary) == null ? void 0 : se.entriesFilled) || 0),
        repeatableEntriesFailed: Number(((Fe = H.summary) == null ? void 0 : Fe.entriesFailed) || 0)
      });
    }
    const Wt = Array.from(
      /* @__PURE__ */ new Set([...ue.processedStepFingerprints || [], ...Ke ? [Ke] : []])
    ).slice(-30), Ht = Wt.length, Sr = !!(Se != null && Se.stoppedEarly || st.has(e)), Tr = !!((xe = q == null ? void 0 : q.stepInfo) != null && xe.hasSubmitControl) && !((rt = q == null ? void 0 : q.stepInfo) != null && rt.hasNextControl), zt = kt.some(
      (H) => (H == null ? void 0 : H.outcome) === "failed_verification" || (H == null ? void 0 : H.outcome) === "manual_action_required"
    );
    let at = ne.WAITING_TRANSITION, ot = !0;
    return Sr ? (at = ne.PAUSED, ot = !1) : Tr ? (at = zt ? ne.WAITING_USER_INPUT : ne.COMPLETED, ot = !1) : zt ? (at = ne.WAITING_USER_INPUT, ot = !0) : Ht >= Yi && (at = ne.WAITING_USER_INPUT, ot = !1), ue = await Me(
      e,
      {
        detection: q,
        fieldsCount: q.fields.length,
        currentStepKey: Ke,
        processedStepFingerprints: Wt,
        stepCount: Ht,
        fillResults: kt,
        aiAnswers: Je,
        lastSummary: Se,
        repeatableSummary: Pt,
        docNotices: Lt,
        lifecycleState: at,
        autoContinue: ot,
        error: ""
      },
      { chromeApi: u }
    ), { ok: !0, session: ue, results: kt, summary: Se, repeatableSummary: Pt };
  } catch (z) {
    const Ie = String((z == null ? void 0 : z.message) || "Unexpected error during autofill.");
    return { ok: !1, session: await Me(
      e,
      {
        lifecycleState: ne.FAILED,
        autoContinue: !1,
        error: Ie
      },
      { chromeApi: u }
    ), error: Ie };
  } finally {
    wt.delete(e), st.delete(e);
  }
}
async function Wi({ tabId: e, url: t = "", detection: r = null }, n = {}) {
  var c, u, d;
  const o = Ve(n.chromeApi);
  if (!Number.isInteger(e) || e <= 0 || wt.has(e))
    return { continued: !1, reason: "locked_or_invalid" };
  const i = await Bt(e, { expectedUrl: t, chromeApi: o });
  if (!i || !i.autoContinue)
    return { continued: !1, reason: "no_active_session" };
  if (!(/* @__PURE__ */ new Set([
    ne.WAITING_TRANSITION,
    ne.WAITING_USER_INPUT
  ])).has(i.lifecycleState))
    return { continued: !1, reason: "state_not_continuable" };
  const f = ((c = r == null ? void 0 : r.stepInfo) == null ? void 0 : c.stepFingerprint) || "";
  if (!f)
    return { continued: !1, reason: "missing_fingerprint" };
  if ((i.processedStepFingerprints || []).includes(f))
    return { continued: !1, reason: "already_processed_step" };
  if ((i.stepCount || 0) >= Yi)
    return { continued: !1, reason: "max_steps_reached" };
  if ((u = r == null ? void 0 : r.stepInfo) != null && u.captchaDetected)
    return await Me(
      e,
      {
        detection: r,
        currentStepKey: f,
        lifecycleState: ne.WAITING_USER_INPUT
      },
      { chromeApi: o }
    ), { continued: !1, reason: "captcha_detected" };
  if (!((d = r == null ? void 0 : r.fields) != null && d.length))
    return { continued: !1, reason: "no_fields_yet" };
  await Me(
    e,
    {
      lifecycleState: ne.DETECTING_NEXT,
      currentStepKey: f,
      detection: r,
      url: t || i.url
    },
    { chromeApi: o }
  ), await (n.waitFn || ((b) => new Promise((m) => setTimeout(m, b))))(dd);
  const p = await Bt(e, { expectedUrl: t, chromeApi: o });
  if (!p || !p.autoContinue || wt.has(e))
    return { continued: !1, reason: "cancelled_during_wait" };
  const a = await qi(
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
  return { continued: !!(a != null && a.ok), result: a };
}
async function na({ taskId: e, kind: t = "cta_retry", targetTabId: r = null } = {}) {
  var c, u, d, b, m, h, A, O, N, _, S, I, k, v, L;
  if (!e || fu(e)) return;
  const n = await ze(e).catch(() => null);
  if (!n || n.workflow !== _e.AUTO_APPLY || n.status === R.STOPPED || n.status === R.PAUSED || n.status === R.SUBMITTED || n.status === R.COMPLETED || n.status === R.FAILED) {
    await Ee(e).catch(() => {
    });
    const g = Number.isInteger(r) ? r : n == null ? void 0 : n.tabId;
    Number.isInteger(g) && g > 0 && chrome.tabs.sendMessage(g, { type: P.AGENT_STOP_CTA_WATCH }).catch(() => {
    });
    return;
  }
  const o = Number.isInteger(r) && r > 0 ? r : n.tabId;
  if (!Number.isInteger(o) || o <= 0) return;
  const i = n.stage === T.WAITING_FOR_LOGIN || n.stage === T.WAITING_FOR_OTP || n.stage === T.WAITING_FOR_CAPTCHA, l = n.stage === T.MONITORING_PAGE || n.stage === T.SEARCHING_CTA || ((u = (c = n.recovery) == null ? void 0 : c.ctaRetry) == null ? void 0 : u.phase) === "monitoring" || ((b = (d = n.recovery) == null ? void 0 : d.ctaRetry) == null ? void 0 : b.phase) === "retrying";
  if (t === "blocker_watch" || i) {
    const g = await chrome.tabs.sendMessage(o, { type: P.AGENT_INSPECT_PAGE, targetJob: n.jobContext }).catch(() => null);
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
    cr().catch(() => null),
    sr().catch(() => null),
    Gr({ userId: n.userId }).catch(() => ({}))
  ]), a = !!n.allowAiAnswers && Mr(p);
  await Ee(e).catch(() => {
  }), Gt({
    userId: n.userId,
    taskId: n.taskId,
    parentTaskId: n.parentTaskId || null,
    mode: n.mode || ce.AUTONOMOUS,
    portalId: n.portalId || "",
    portalName: n.portalName || "",
    existingTabId: o,
    existingSession: {
      id: n.taskId,
      taskId: n.taskId,
      userId: n.userId,
      tabId: o,
      childTabIds: ((m = n.recovery) == null ? void 0 : m.childTabIds) || [],
      mode: n.mode || ce.AUTONOMOUS,
      portalId: n.portalId || "",
      portalName: n.portalName || "",
      job: n.jobContext || {},
      currentUrl: ((h = n.recovery) == null ? void 0 : h.lastUrl) || ((A = n.jobContext) == null ? void 0 : A.url) || "",
      stepCount: ((O = n.progress) == null ? void 0 : O.stepsCompleted) || 0,
      entryHops: ((N = n.recovery) == null ? void 0 : N.entryHops) || 0,
      filledTotal: ((_ = n.progress) == null ? void 0 : _.filledCount) || 0,
      clickedNextFingerprints: ((S = n.recovery) == null ? void 0 : S.clickedNextFingerprints) || [],
      actionSignatures: ((I = n.recovery) == null ? void 0 : I.actionSignatures) || [],
      ctaRetry: ((k = n.recovery) == null ? void 0 : k.ctaRetry) || null,
      completedSteps: [],
      filledValues: [],
      aiDecisions: n.aiDecisions || [],
      manualItems: n.manualItems || []
    },
    profile: f != null && f.ok && ((v = f.data) == null ? void 0 : v.profile) || null,
    resume: s != null && s.ok && ((L = s.data) == null ? void 0 : L.resume) || null,
    allowAiAnswers: a,
    syncBackend: !0,
    startFromMonitor: l && !i
  }).catch(() => {
  });
}
var Qa, Za;
(Za = (Qa = chrome.alarms) == null ? void 0 : Qa.onAlarm) != null && Za.addListener && chrome.alarms.onAlarm.addListener((e) => {
  const t = au((e == null ? void 0 : e.name) || "");
  t != null && t.taskId && na({ taskId: t.taskId, kind: t.kind }).catch(() => {
  });
});
const Rr = /* @__PURE__ */ new Map();
function aa() {
  ts(), Bs(), yd().catch(() => {
  }), gu().catch(() => {
  });
}
async function Hi(e, t) {
  var r;
  if (!(!Number.isInteger(e) || e <= 0 || !/^https?:\/\//i.test(t || "")) && !Vl(t).skipFormScan)
    try {
      let n = "";
      try {
        n = `${new URL(t).origin}/*`;
      } catch {
        return;
      }
      if ((r = chrome.permissions) != null && r.contains && !await chrome.permissions.contains({ origins: [n] }))
        return;
      const o = await et(e);
      if (!(o != null && o.ok)) return;
      const i = await chrome.tabs.sendMessage(e, {
        type: P.DETECTION_SCAN
      });
      i != null && i.ok && (await Yr(e, {
        url: t,
        detection: i
      }).catch(() => {
      }), await Wi({ tabId: e, url: t, detection: i }).catch(() => {
      }));
    } catch {
    }
}
aa();
chrome.runtime.onInstalled.addListener((e) => {
  aa(), console.info(`[${Xi}] Service worker installed (reason: ${e.reason}).`);
});
var eo;
(eo = chrome.runtime.onStartup) != null && eo.addListener && chrome.runtime.onStartup.addListener(() => {
  aa();
});
function or(e) {
  if ((e == null ? void 0 : e.id) !== chrome.runtime.id) return !1;
  if (!(e != null && e.tab)) return !0;
  const t = chrome.runtime.getURL(""), r = String(e.url || ""), n = String(e.tab.url || r);
  return r.startsWith(t) && n.startsWith(t);
}
function Nt(e) {
  try {
    const t = chrome.runtime.sendMessage({
      type: P.TAB_CONTEXT_CHANGED,
      ...e
    });
    t && typeof t.catch == "function" && t.catch(() => {
    });
  } catch {
  }
}
var to, ro;
(ro = (to = chrome.tabs) == null ? void 0 : to.onActivated) != null && ro.addListener && chrome.tabs.onActivated.addListener((e) => {
  var t;
  Number.isInteger(e == null ? void 0 : e.tabId) && ((t = chrome.tabs) != null && t.get && chrome.tabs.get(e.tabId).then((r) => {
    (r == null ? void 0 : r.status) === "complete" && /^https?:\/\//i.test(r.url || "") && Hi(r.id, r.url).catch(() => {
    });
  }).catch(() => {
  }), Nt({
    changeKind: "activated",
    tabId: e.tabId,
    windowId: e.windowId ?? null
  }));
});
var no, ao;
(ao = (no = chrome.tabs) == null ? void 0 : no.onUpdated) != null && ao.addListener && chrome.tabs.onUpdated.addListener((e, t, r) => {
  if (Number.isInteger(e) && (t.url || t.status === "complete")) {
    const n = t.url || (r == null ? void 0 : r.url) || "";
    t.url && Yr(e, { url: n }).catch(() => {
    }), t.status === "complete" && /^https?:\/\//i.test(n) && (Hi(e, n).catch(() => {
    }), ea(e).then((o) => {
      if (!(!o || o.workflow !== _e.AUTO_APPLY)) {
        if (o.status === R.WAITING && o.pauseReason === "awaiting_user_submission") {
          Pi({
            taskId: o.taskId,
            tabId: e,
            userId: o.userId
          }, { syncBackend: !0 }).catch(() => {
          });
          return;
        }
        o.status === R.WAITING && (o.stage === T.WAITING_FOR_LOGIN || o.stage === T.WAITING_FOR_OTP || o.stage === T.WAITING_FOR_CAPTCHA) && na({
          taskId: o.taskId,
          kind: "blocker_watch",
          targetTabId: e
        }).catch(() => {
        });
      }
    }).catch(() => {
    })), Nt({
      changeKind: t.url ? "url_changed" : "reloaded",
      tabId: e,
      windowId: (r == null ? void 0 : r.windowId) ?? null,
      url: n || void 0,
      status: t.status || void 0
    });
  }
});
var oo, io;
(io = (oo = chrome.tabs) == null ? void 0 : oo.onCreated) != null && io.addListener && chrome.tabs.onCreated.addListener((e) => {
  Number.isInteger(e == null ? void 0 : e.id) && Number.isInteger(e == null ? void 0 : e.openerTabId) && (uc(e.id, e.openerTabId).catch(() => {
  }), ea(e.openerTabId).then((t) => {
    t && t.workflow === _e.AUTO_APPLY && (t.status === R.RUNNING || t.status === R.WAITING) && hi(t.taskId, e.id).catch(() => {
    });
  }).catch(() => {
  }));
});
var so, co;
(co = (so = chrome.tabs) == null ? void 0 : so.onRemoved) != null && co.addListener && chrome.tabs.onRemoved.addListener((e) => {
  Zs(e).catch(() => {
  }), dc(e).catch(() => {
  }), Ki(e).catch(() => {
  }), ea(e).then((t) => {
    t && (t.status === R.RUNNING || t.status === R.WAITING) && (Ee(t.taskId).catch(() => {
    }), Si(t.taskId, {
      reason: "Application tab was closed. Click Open or Resume to continue this job.",
      syncBackend: !0
    }).catch(() => {
    }));
  }).catch(() => {
  }), Nt({
    changeKind: "removed",
    tabId: e
  });
});
var lo, uo;
(uo = (lo = chrome.windows) == null ? void 0 : lo.onFocusChanged) != null && uo.addListener && chrome.windows.onFocusChanged.addListener((e) => {
  !Number.isInteger(e) || e < 0 || Nt({
    changeKind: "activated",
    tabId: null,
    windowId: e
  });
});
var fo, po;
(po = (fo = chrome.permissions) == null ? void 0 : fo.onAdded) != null && po.addListener && chrome.permissions.onAdded.addListener(() => {
  Nt({
    changeKind: "permission_granted",
    tabId: null
  });
});
var bo, yo;
(yo = (bo = chrome.permissions) == null ? void 0 : bo.onRemoved) != null && yo.addListener && chrome.permissions.onRemoved.addListener(() => {
  Nt({
    changeKind: "permission_revoked",
    tabId: null
  });
});
chrome.runtime.onMessage.addListener((e, t, r) => {
  var n, o, i, l, f, s, p;
  if ((e == null ? void 0 : e.type) === P.GOOGLE_SIGN_IN)
    return or(t) ? (Us().then((a) => {
      r(a);
    }).catch((a) => {
      const c = String((a == null ? void 0 : a.message) || "").trim();
      r({
        ok: !1,
        error: c ? `Unexpected error during Google sign-in: ${c}` : "An unexpected error occurred during Google sign-in."
      });
    }), !0) : (r({
      ok: !1,
      error: "Google Sign-In request was rejected (untrusted extension context)."
    }), !1);
  if ((e == null ? void 0 : e.type) === P.AGENT_DOM_SIGNAL && (t == null ? void 0 : t.id) === chrome.runtime.id && Number.isInteger((n = t == null ? void 0 : t.tab) == null ? void 0 : n.id) && (e != null && e.taskId))
    return na({
      taskId: String(e.taskId),
      targetTabId: t.tab.id
    }).catch(() => {
    }), r({ ok: !0 }), !1;
  if ((e == null ? void 0 : e.type) === P.CONTENT_NAV_CHANGED && (t == null ? void 0 : t.id) === chrome.runtime.id && Number.isInteger((o = t == null ? void 0 : t.tab) == null ? void 0 : o.id)) {
    const a = t.tab.id, c = typeof e.url == "string" ? e.url : t.tab.url || "";
    return Yr(a, { url: c }).catch(() => {
    }), Nt({
      changeKind: "spa_nav",
      tabId: a,
      windowId: t.tab.windowId ?? null,
      url: c || void 0
    }), r({ ok: !0 }), !1;
  }
  if ((e == null ? void 0 : e.type) === P.DETECTION_UPDATED && (t == null ? void 0 : t.id) === chrome.runtime.id && Number.isInteger((i = t == null ? void 0 : t.tab) == null ? void 0 : i.id)) {
    const a = t.tab.id, c = typeof e.tabUrl == "string" ? e.tabUrl : t.tab.url || "";
    return (l = e.result) != null && l.ok && (Yr(a, {
      url: c,
      detection: e.result,
      ...e.transitionDetected ? { fillResults: [], aiAnswers: [], lastSummary: null } : {}
    }).catch(() => {
    }), Wi({
      tabId: a,
      url: c,
      detection: e.result
    }).catch(() => {
    })), !1;
  }
  if (!or(t))
    return !1;
  if ((e == null ? void 0 : e.type) === P.FILL_SESSION_START) {
    const a = e == null ? void 0 : e.tabId;
    return !Number.isInteger(a) || a <= 0 ? (r({ ok: !1, error: "Valid tabId is required." }), !1) : (ae().then((c) => {
      var d, b;
      const u = ((d = c == null ? void 0 : c.user) == null ? void 0 : d.id) || ((b = c == null ? void 0 : c.user) == null ? void 0 : b._id) || "";
      return u ? qi({
        tabId: a,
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
  if ((e == null ? void 0 : e.type) === P.FILL_SESSION_GET)
    return ae().then((a) => {
      var u, d;
      const c = ((u = a == null ? void 0 : a.user) == null ? void 0 : u.id) || ((d = a == null ? void 0 : a.user) == null ? void 0 : d._id) || "";
      return Bt(e == null ? void 0 : e.tabId, { expectedUrl: (e == null ? void 0 : e.url) || "", userId: c });
    }).then((a) => r({ ok: !0, session: a })).catch(() => r({ ok: !1, session: null })), !0;
  if ((e == null ? void 0 : e.type) === P.FILL_SESSION_LIST)
    return ae().then((a) => {
      var u, d;
      const c = ((u = a == null ? void 0 : a.user) == null ? void 0 : u.id) || ((d = a == null ? void 0 : a.user) == null ? void 0 : d._id) || "";
      return bd({ userId: c });
    }).then((a) => r({ ok: !0, sessions: a })).catch(() => r({ ok: !0, sessions: [] })), !0;
  if ((e == null ? void 0 : e.type) === P.FILL_SESSION_STOP)
    return ae().then((a) => {
      var u, d;
      const c = ((u = a == null ? void 0 : a.user) == null ? void 0 : u.id) || ((d = a == null ? void 0 : a.user) == null ? void 0 : d._id) || "";
      return md(e == null ? void 0 : e.tabId, { userId: c });
    }).then((a) => r({ ok: !0, session: a })).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === P.FILL_SESSION_UPDATE)
    return ae().then((a) => {
      var u, d;
      const c = ((u = a == null ? void 0 : a.user) == null ? void 0 : u.id) || ((d = a == null ? void 0 : a.user) == null ? void 0 : d._id) || "";
      return c ? Me(e == null ? void 0 : e.tabId, { ...(e == null ? void 0 : e.patch) || {}, userId: c }) : (r({ ok: !1, status: 401 }), null);
    }).then((a) => {
      a !== null && r({ ok: !0, session: a });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === P.FILL_SESSION_CLEAR)
    return ae().then(async (a) => {
      var d, b;
      const c = ((d = a == null ? void 0 : a.user) == null ? void 0 : d.id) || ((b = a == null ? void 0 : a.user) == null ? void 0 : b._id) || "";
      if (!c) {
        r({ ok: !1, status: 401 });
        return;
      }
      await Bt(e == null ? void 0 : e.tabId, { userId: c }) && await Ki(e == null ? void 0 : e.tabId), r({ ok: !0 });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === P.TASK_LIST)
    return ae().then(async (a) => {
      var b, m;
      const c = ((b = a == null ? void 0 : a.user) == null ? void 0 : b.id) || ((m = a == null ? void 0 : a.user) == null ? void 0 : m._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue.", tasks: [] });
        return;
      }
      const u = (e == null ? void 0 : e.activeOnly) !== !1;
      u && await yu({ userId: c, workflow: _e.AUTO_APPLY });
      const d = await Kr({
        userId: c,
        workflow: _e.AUTO_APPLY,
        status: e.status || "",
        activeOnly: u
      });
      r({ ok: !0, tasks: d });
    }).catch(() => r({ ok: !0, tasks: [] })), !0;
  if ((e == null ? void 0 : e.type) === P.TASK_START_ASSISTED)
    return ae().then(async (a) => {
      var O, N, _, S, I;
      const c = ((O = a == null ? void 0 : a.user) == null ? void 0 : O.id) || ((N = a == null ? void 0 : a.user) == null ? void 0 : N._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = Number.isInteger(e.tabId) ? e.tabId : null;
      if (!u && !((_ = e.job) != null && _.url)) {
        r({ ok: !1, error: "Open a job page tab first." });
        return;
      }
      const [d, b, m] = await Promise.all([
        e.profile ? Promise.resolve({ ok: !0, data: { profile: e.profile } }) : cr(),
        e.resume ? Promise.resolve({ ok: !0, data: { resume: e.resume } }) : sr(),
        Gr({ userId: c })
      ]);
      if ((d == null ? void 0 : d.status) === 401 || (b == null ? void 0 : b.status) === 401) {
        r({ ok: !1, status: 401, error: "Your session expired. Please sign in again." });
        return;
      }
      const h = !!e.allowAiAnswers && Mr(m), A = e.taskId || `assisted_${u || "tab"}_${Date.now()}`;
      r({ ok: !0, taskId: A, started: !0 }), Gt({
        userId: c,
        taskId: A,
        mode: ce.ASSISTED,
        existingTabId: u,
        job: e.job || {},
        profile: d != null && d.ok && ((S = d.data) == null ? void 0 : S.profile) || null,
        resume: b != null && b.ok && ((I = b.data) == null ? void 0 : I.resume) || null,
        allowAiAnswers: h,
        syncBackend: !0
      }).catch(() => {
      });
    }).catch(() => r({ ok: !1, error: "Could not start Assisted Apply." })), !0;
  if ((e == null ? void 0 : e.type) === P.TASK_START_AUTONOMOUS)
    return ae().then(async (a) => {
      var N, _, S, I, k, v;
      const c = ((N = a == null ? void 0 : a.user) == null ? void 0 : N.id) || ((_ = a == null ? void 0 : a.user) == null ? void 0 : _._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = Array.isArray(e.selectedPortalIds) ? e.selectedPortalIds : [];
      if (u.length === 0 && !((S = e.job) != null && S.url) && !Number.isInteger(e.listingTabId)) {
        r({ ok: !1, error: "Select at least one portal." });
        return;
      }
      const [d, b, m] = await Promise.all([
        e.profile ? Promise.resolve({ ok: !0, data: { profile: e.profile } }) : cr(),
        e.resume ? Promise.resolve({ ok: !0, data: { resume: e.resume } }) : sr(),
        Gr({ userId: c })
      ]);
      if ((d == null ? void 0 : d.status) === 401 || (b == null ? void 0 : b.status) === 401) {
        r({ ok: !1, status: 401, error: "Your session expired. Please sign in again." });
        return;
      }
      const h = d != null && d.ok && ((I = d.data) == null ? void 0 : I.profile) || null, A = b != null && b.ok && ((k = b.data) == null ? void 0 : k.resume) || null, O = !!e.allowAiAnswers && Mr(m);
      if (Number.isInteger(e.listingTabId) && e.listingTabId > 0) {
        r({ ok: !0, started: !0, multiJob: !0 }), zu({
          userId: c,
          listingTabId: e.listingTabId,
          listingUrl: e.listingUrl || "",
          applicationLimit: e.unlimited ? null : e.applicationLimit,
          unlimited: !!e.unlimited,
          profile: h,
          resume: A,
          allowAiAnswers: O,
          syncBackend: !0
        }).catch(() => {
        });
        return;
      }
      if ((v = e.job) != null && v.url && u.length === 0) {
        const L = e.taskId || `auto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        r({ ok: !0, taskId: L, started: !0 }), Gt({
          userId: c,
          taskId: L,
          mode: ce.AUTONOMOUS,
          job: e.job,
          profile: h,
          resume: A,
          allowAiAnswers: O,
          syncBackend: !0,
          removeCompletedOnSubmit: !0
        }).catch(() => {
        });
        return;
      }
      r({ ok: !0, started: !0 }), qa({
        userId: c,
        selectedPortalIds: u,
        applicationLimit: e.unlimited ? null : e.applicationLimit,
        unlimited: !!e.unlimited,
        profile: h,
        resume: A,
        allowAiAnswers: O,
        syncBackend: !0
      }).catch(() => {
      });
    }).catch(() => r({ ok: !1, error: "Could not start Autonomous Apply." })), !0;
  if ((e == null ? void 0 : e.type) === P.TASK_PAUSE)
    return ae().then(async (a) => {
      var b, m;
      const c = ((b = a == null ? void 0 : a.user) == null ? void 0 : b.id) || ((m = a == null ? void 0 : a.user) == null ? void 0 : m._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = await ze(e == null ? void 0 : e.taskId, { userId: c });
      if (!u || u.workflow !== _e.AUTO_APPLY) {
        r({ ok: !1, error: "Auto Apply task not found." });
        return;
      }
      const d = await Si(e.taskId, {
        userId: c,
        reason: (e == null ? void 0 : e.reason) || "Paused by user.",
        syncBackend: !0
      });
      r({ ok: !!d, task: d });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === P.TASK_STOP)
    return ae().then(async (a) => {
      var m, h;
      const c = ((m = a == null ? void 0 : a.user) == null ? void 0 : m.id) || ((h = a == null ? void 0 : a.user) == null ? void 0 : h._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = await ze(e == null ? void 0 : e.taskId, { userId: c });
      if (!u || u.workflow !== _e.AUTO_APPLY) {
        r({ ok: !1, error: "Auto Apply task not found." });
        return;
      }
      const d = await yn(e.taskId, {
        userId: c,
        reason: (e == null ? void 0 : e.reason) || "Stopped by user.",
        syncBackend: !0,
        removeOnStop: !0
      }), b = await Kr({ userId: c, workflow: _e.AUTO_APPLY });
      for (const A of b)
        A.parentTaskId === e.taskId && await yn(A.taskId, {
          userId: c,
          reason: "Stopped with parent task.",
          syncBackend: !0,
          removeOnStop: !0
        }).catch(() => {
        });
      r({ ok: !!d, task: d });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === P.TASK_DELETE)
    return ae().then(async (a) => {
      var d, b;
      const c = ((d = a == null ? void 0 : a.user) == null ? void 0 : d.id) || ((b = a == null ? void 0 : a.user) == null ? void 0 : b._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = await ze(e == null ? void 0 : e.taskId, { userId: c });
      if (!u || u.workflow !== _e.AUTO_APPLY) {
        r({ ok: !1, error: "Auto Apply task not found." });
        return;
      }
      await yn(e.taskId, {
        userId: c,
        reason: "Removed by user.",
        syncBackend: !0,
        removeOnStop: !0
      }), r({ ok: !0 });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === P.TASK_STOP_ALL)
    return ae().then(async (a) => {
      var d, b;
      const c = ((d = a == null ? void 0 : a.user) == null ? void 0 : d.id) || ((b = a == null ? void 0 : a.user) == null ? void 0 : b._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const u = await mu({
        userId: c,
        workflow: _e.AUTO_APPLY,
        syncBackend: !0,
        removeOnStop: !0
      });
      r({ ok: !0, stoppedCount: u.stoppedCount });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === P.TASK_RESUME) {
    const a = e == null ? void 0 : e.taskId;
    return ae().then(async (c) => {
      var _, S, I, k, v, L, g, E, M, x, F, G, U, B, D, K, y, C, le, se;
      const u = ((_ = c == null ? void 0 : c.user) == null ? void 0 : _.id) || ((S = c == null ? void 0 : c.user) == null ? void 0 : S._id) || "";
      if (!u) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const d = await ze(a, { userId: u });
      if (!d || d.workflow !== _e.AUTO_APPLY) {
        r({ ok: !1, error: "Task not found." });
        return;
      }
      bu(a);
      const [b, m, h] = await Promise.all([
        cr(),
        sr(),
        Gr({ userId: u })
      ]);
      if ((b == null ? void 0 : b.status) === 401 || (m == null ? void 0 : m.status) === 401) {
        r({ ok: !1, status: 401, error: "Your session expired. Please sign in again." });
        return;
      }
      const A = b != null && b.ok && ((I = b.data) == null ? void 0 : I.profile) || null, O = m != null && m.ok && ((k = m.data) == null ? void 0 : k.resume) || null, N = !!d.allowAiAnswers && Mr(h);
      if (d.taskId.startsWith("auto_run_")) {
        r({ ok: !0, resumed: !0, taskId: a, kind: "multi_portal" }), qa({
          userId: u,
          selectedPortalIds: d.selectedPortalIds || [],
          applicationLimit: (v = d.progress) != null && v.unlimited ? null : (L = d.progress) == null ? void 0 : L.targetLimit,
          unlimited: !!((g = d.progress) != null && g.unlimited),
          profile: A,
          resume: O,
          allowAiAnswers: N,
          syncBackend: !0,
          existingParentTask: d
        }).catch(() => {
        });
        return;
      }
      if (d.taskId.startsWith("portal_") && d.portalId) {
        const Fe = await vi(u), xe = Mi(d.portalId, Fe);
        if (!xe) {
          r({ ok: !1, error: "Portal configuration not found." });
          return;
        }
        const { query: rt, location: z } = Ui(A, O), Ie = new Set(((E = d.recovery) == null ? void 0 : E.processedJobUrls) || []);
        r({ ok: !0, resumed: !0, taskId: a, kind: "portal_worker" }), xi({
          parentTaskId: d.parentTaskId || d.taskId,
          portal: xe,
          userId: u,
          query: rt,
          location: z,
          applicationLimit: (M = d.progress) != null && M.unlimited ? null : (x = d.progress) == null ? void 0 : x.targetLimit,
          unlimited: !!((F = d.progress) != null && F.unlimited),
          profile: A,
          resume: O,
          allowAiAnswers: N,
          seenJobUrls: Ie,
          sessionStartMs: Date.parse(d.createdAt || "") || Date.now(),
          syncBackend: !0,
          existingPortalTask: d
        }).catch(() => {
        });
        return;
      }
      r({ ok: !0, resumed: !0, taskId: a, kind: "single_job" }), Gt({
        userId: u,
        taskId: d.taskId,
        parentTaskId: d.parentTaskId || null,
        mode: d.mode || ce.AUTONOMOUS,
        portalId: d.portalId || "",
        portalName: d.portalName || "",
        existingTabId: d.tabId,
        existingSession: {
          id: d.taskId,
          taskId: d.taskId,
          userId: u,
          tabId: d.tabId,
          mode: d.mode || ce.AUTONOMOUS,
          portalId: d.portalId || "",
          portalName: d.portalName || "",
          job: d.jobContext || {},
          currentUrl: ((G = d.recovery) == null ? void 0 : G.lastUrl) || ((U = d.jobContext) == null ? void 0 : U.url) || "",
          stepCount: ((B = d.progress) == null ? void 0 : B.stepsCompleted) || 0,
          entryHops: ((D = d.recovery) == null ? void 0 : D.entryHops) || 0,
          filledTotal: ((K = d.progress) == null ? void 0 : K.filledCount) || 0,
          clickedNextFingerprints: ((y = d.recovery) == null ? void 0 : y.clickedNextFingerprints) || [],
          actionSignatures: ((C = d.recovery) == null ? void 0 : C.actionSignatures) || [],
          childTabIds: ((le = d.recovery) == null ? void 0 : le.childTabIds) || [],
          ctaRetry: ((se = d.recovery) == null ? void 0 : se.ctaRetry) || null,
          completedSteps: [],
          filledValues: [],
          aiDecisions: d.aiDecisions || [],
          manualItems: d.manualItems || []
        },
        profile: A,
        resume: O,
        allowAiAnswers: N,
        syncBackend: !0
      }).catch(() => {
      });
    }).catch(() => r({ ok: !1, error: "Could not resume task." })), !0;
  }
  if ((e == null ? void 0 : e.type) === P.TASK_CHECK_SUBMISSION)
    return ae().then(async (a) => {
      var b, m;
      const c = ((b = a == null ? void 0 : a.user) == null ? void 0 : b.id) || ((m = a == null ? void 0 : a.user) == null ? void 0 : m._id) || "";
      if (!c) {
        r({ ok: !1, status: 401, confirmed: !1 });
        return;
      }
      const u = await ze(e == null ? void 0 : e.taskId, { userId: c });
      if (!u || u.workflow !== _e.AUTO_APPLY) {
        r({ ok: !1, confirmed: !1 });
        return;
      }
      const d = await Pi(
        { taskId: u.taskId, tabId: (e == null ? void 0 : e.tabId) ?? u.tabId, userId: c },
        { syncBackend: !0 }
      );
      r(d);
    }).catch(() => r({ ok: !1, confirmed: !1 })), !0;
  if ((e == null ? void 0 : e.type) === P.TASK_REGISTER || (e == null ? void 0 : e.type) === P.TASK_UPDATE)
    return ae().then(async (a) => {
      var d, b;
      const c = ((d = a == null ? void 0 : a.user) == null ? void 0 : d.id) || ((b = a == null ? void 0 : a.user) == null ? void 0 : b._id) || "";
      if (!c) {
        r({ ok: !1, status: 401 });
        return;
      }
      const u = await It(
        { ...(e == null ? void 0 : e.task) || {}, userId: c },
        { syncBackend: !!(e != null && e.syncBackend) }
      );
      r({ ok: !!u, task: u });
    }).catch(() => r({ ok: !1 })), !0;
  if ((e == null ? void 0 : e.type) === P.PING)
    return r({ ok: !0, source: "background" }), !1;
  if ((e == null ? void 0 : e.type) === P.GMAIL_STATUS)
    return ae().then(async (a) => {
      var d, b, m, h, A, O;
      const c = ((d = a == null ? void 0 : a.user) == null ? void 0 : d.id) || ((b = a == null ? void 0 : a.user) == null ? void 0 : b._id) || "", u = await Ir();
      if (u != null && u.ok) {
        r({
          ok: !0,
          connected: !!((m = u.data) != null && m.connected),
          scope: ((h = u.data) == null ? void 0 : h.scope) || null,
          connectedAt: ((A = u.data) == null ? void 0 : A.connectedAt) || null,
          needsReconnect: !!((O = u.data) != null && O.needsReconnect),
          mode: "server"
        });
        return;
      }
      if ((u == null ? void 0 : u.status) === 404) {
        r({ ok: !0, ...wa(c), mode: "local" });
        return;
      }
      r({ ok: !0, ...wa(c), mode: "local" });
    }).catch(() => r({ ok: !0, connected: !1, expiresAt: null, scope: null })), !0;
  if ((e == null ? void 0 : e.type) === P.GMAIL_CONNECT)
    return or(t) ? (ae().then(async (a) => {
      var b, m, h;
      const c = ((b = a == null ? void 0 : a.user) == null ? void 0 : b.id) || ((m = a == null ? void 0 : a.user) == null ? void 0 : m._id) || "", u = await Ir();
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
        const A = await js();
        if (A.ok) {
          r(A);
          return;
        }
        if (A.status !== 404) {
          r({
            ok: !1,
            code: A.code,
            error: A.error
          });
          return;
        }
      }
      const d = await Cr({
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
  if ((e == null ? void 0 : e.type) === P.GMAIL_DISCONNECT)
    return ae().then(async (a) => {
      var u, d;
      const c = ((u = a == null ? void 0 : a.user) == null ? void 0 : u.id) || ((d = a == null ? void 0 : a.user) == null ? void 0 : d._id) || "";
      return await ds().catch(() => {
      }), xs(c);
    }).then((a) => r(a)).catch(() => {
      Or(), r({ ok: !0, connected: !1 });
    }), !0;
  if ((e == null ? void 0 : e.type) === P.AUTO_EMAIL_STATUS)
    return ae().then((a) => {
      var d, b;
      const c = ((d = a == null ? void 0 : a.user) == null ? void 0 : d.id) || ((b = a == null ? void 0 : a.user) == null ? void 0 : b._id) || "", u = c && Rr.get(c) || null;
      r({ ok: !0, sending: !!u, sendProgress: (u == null ? void 0 : u.progress) || null });
    }).catch(() => r({ ok: !0, sending: !1, sendProgress: null })), !0;
  if ((e == null ? void 0 : e.type) === P.GMAIL_SEND_BATCH) {
    if (!or(t))
      return r({ ok: !1, error: "Email batch request was rejected." }), !1;
    const a = Array.isArray(e == null ? void 0 : e.targetIds) ? e.targetIds : [];
    return ae().then(async (c) => {
      var O, N;
      const u = ((O = c == null ? void 0 : c.user) == null ? void 0 : O.id) || ((N = c == null ? void 0 : c.user) == null ? void 0 : N._id) || "";
      if (!u) {
        r({ ok: !1, status: 401, error: "Please sign in to continue." });
        return;
      }
      const d = await Xa(u), b = Array.isArray(e == null ? void 0 : e.queue) && e.queue.length > 0 ? e.queue : (d == null ? void 0 : d.queue) || [], m = Array.isArray(e == null ? void 0 : e.sentKeyHistory) ? e.sentKeyHistory : (d == null ? void 0 : d.sentKeyHistory) || [], h = Number.isInteger(e == null ? void 0 : e.batchSentCount) ? e.batchSentCount : (d == null ? void 0 : d.batchSentCount) || 0;
      if (!a.length || !b.length) {
        r({ ok: !1, error: "No pending emails to send." });
        return;
      }
      const A = (_) => {
        try {
          const S = chrome.runtime.sendMessage({
            type: P.AUTO_EMAIL_UPDATED,
            userId: u,
            ..._
          });
          S && typeof S.catch == "function" && S.catch(() => {
          });
        } catch {
        }
      };
      Rr.set(u, { progress: { current: 1, total: a.length, email: "", id: "" } }), r({ ok: !0, accepted: !0, total: a.length });
      try {
        const _ = await Ir(), S = async (B) => {
          var K, y;
          if (_ != null && _.ok)
            return (K = _.data) != null && K.connected ? er({
              recipientEmail: B.recipientEmail,
              subject: B.subject,
              body: B.body,
              attachResume: !!B.attachResume,
              idempotencyKey: B.idempotencyKey
            }) : {
              ok: !1,
              status: 403,
              code: (y = _.data) != null && y.needsReconnect ? "GMAIL_RECONNECT_REQUIRED" : "GMAIL_NOT_CONNECTED",
              needsReauth: !0,
              error: "Gmail is not connected yet. Click Connect Gmail once before sending."
            };
          const D = await Cr({ userId: u, allowInteractive: !1 });
          return !D.ok || !D.accessToken ? {
            ok: !1,
            status: 403,
            code: D.code || "GMAIL_AUTH_FAILED",
            needsReauth: !!D.needsReauth,
            error: D.error || "Gmail authorization was not completed."
          } : er({
            recipientEmail: B.recipientEmail,
            subject: B.subject,
            body: B.body,
            gmailAccessToken: D.accessToken,
            attachResume: !!B.attachResume,
            idempotencyKey: B.idempotencyKey
          });
        };
        let I = Promise.resolve();
        const k = (B) => (I = I.then(async () => {
          const D = await Xa(u), K = B(D || d || {});
          return await cd(u, K), K;
        }).catch(() => null), I), v = await id({
          queue: b,
          targetIds: a,
          sentKeyHistory: m,
          delayMs: Gi,
          sendOne: S,
          onProgress: (B) => {
            Rr.set(u, { progress: B }), A({ sending: !0, sendProgress: B });
          },
          onItemUpdate: (B) => {
            k((D) => ({
              ...D,
              queue: B,
              batchSentCount: h,
              sentKeyHistory: m,
              lastBatchSuccess: null
            })), A({ sending: !0, queue: B });
          }
        }), L = new Set(v.newlySentIds), g = v.queue.filter((B) => !L.has(B.id)), E = h + v.newlySentIds.length, M = Array.from(
          /* @__PURE__ */ new Set([...m, ...v.newlySentKeys])
        ).slice(-100), x = g.length === 0 && E > 0, F = x ? { count: E, sentAt: Date.now() } : null, G = ad(g), U = {
          queue: x ? [] : g,
          batchSentCount: x ? 0 : E,
          sentKeyHistory: M,
          lastBatchSuccess: F
        };
        await k((B) => ({
          ...B,
          ...U
        })), A({
          sending: !1,
          sendProgress: null,
          queue: U.queue,
          batchSentCount: U.batchSentCount,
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
        Rr.delete(u);
      }
    }).catch(() => r({ ok: !1, error: "Could not start email send batch." })), !0;
  }
  if ((e == null ? void 0 : e.type) === P.GMAIL_SEND_EMAIL) {
    if (!or(t))
      return r({ ok: !1, error: "Email send request was rejected." }), !1;
    const a = (e == null ? void 0 : e.payload) || {};
    return ae().then(async (c) => {
      var h, A, O, N, _;
      const u = ((h = c == null ? void 0 : c.user) == null ? void 0 : h.id) || ((A = c == null ? void 0 : c.user) == null ? void 0 : A._id) || "", d = await Ir();
      if (d != null && d.ok) {
        if (!((O = d.data) != null && O.connected)) {
          r({
            ok: !1,
            status: 403,
            code: (N = d.data) != null && N.needsReconnect ? "GMAIL_RECONNECT_REQUIRED" : "GMAIL_NOT_CONNECTED",
            needsReauth: !0,
            error: (_ = d.data) != null && _.needsReconnect ? "Gmail authorization expired or was revoked. Click Connect Gmail to reconnect." : "Gmail is not connected yet. Click Connect Gmail once before sending."
          });
          return;
        }
        const S = await er({
          recipientEmail: a.recipientEmail,
          subject: a.subject,
          body: a.body,
          attachResume: !!a.attachResume,
          idempotencyKey: a.idempotencyKey
        });
        r(S);
        return;
      }
      const b = await Cr({
        userId: u,
        allowInteractive: (e == null ? void 0 : e.allowInteractive) !== !1
      });
      if (!b.ok || !b.accessToken) {
        r({
          ok: !1,
          status: 403,
          code: b.code || "GMAIL_AUTH_FAILED",
          needsReauth: !!b.needsReauth,
          error: b.error || "Gmail authorization was not completed."
        });
        return;
      }
      let m = await er({
        recipientEmail: a.recipientEmail,
        subject: a.subject,
        body: a.body,
        gmailAccessToken: b.accessToken,
        attachResume: !!a.attachResume,
        idempotencyKey: a.idempotencyKey
      });
      if (!m.ok && m.code === "GMAIL_TOKEN_EXPIRED") {
        Or(u);
        const S = await Cr({
          userId: u,
          skipCache: !0,
          allowInteractive: !1
        });
        if (S.ok && S.accessToken)
          m = await er({
            recipientEmail: a.recipientEmail,
            subject: a.subject,
            body: a.body,
            gmailAccessToken: S.accessToken,
            attachResume: !!a.attachResume,
            idempotencyKey: a.idempotencyKey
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
      !m.ok && (m.code === "GMAIL_AUTH_FAILED" || m.code === "GMAIL_TOKEN_EXPIRED") && Or(u), r(m);
    }).catch(
      () => r({
        ok: !1,
        status: 0,
        code: "NETWORK_ERROR",
        error: "Unable to reach Gmail right now. Check your Sent folder before retrying."
      })
    ), !0;
  }
  if ((e == null ? void 0 : e.type) === P.SIDE_PANEL_OPEN)
    return $s({ windowId: (e == null ? void 0 : e.windowId) ?? null }).then((a) => r(a)).catch(() => r({ ok: !1, error: "Unable to open side panel." })), !0;
  if ((e == null ? void 0 : e.type) === P.SIGN_OUT)
    return Or(), Ql(), cs().then((a) => r(a)).catch(
      () => r({
        ok: !1,
        error: "Unable to complete sign-out."
      })
    ), !0;
  if ((e == null ? void 0 : e.type) === P.DETECTION_INJECT) {
    const a = e == null ? void 0 : e.tabId;
    if (!Number.isInteger(a) || a <= 0)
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
      target: { tabId: a },
      files: ["content/contentScript.js"]
    }).then(() => r({ ok: !0 })).catch((c) => {
      const u = Po((c == null ? void 0 : c.message) || "");
      r({
        ok: !1,
        code: u.code,
        error: u.message
      });
    }), !0;
  }
  return !1;
});
