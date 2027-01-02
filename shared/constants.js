export const APP_NAME = 'Autofy';
export const APP_SUBTITLE = 'AI Job Application Assistant';
export const GOOGLE_OAUTH_REDIRECT_PATH = 'google';

export const API_PATHS = {
  HEALTH: '/api/health',
  AUTH_GOOGLE: '/api/auth/google',
  AUTH_EMAIL_SEND_OTP: '/api/auth/email/send-otp',
  AUTH_EMAIL_VERIFY_OTP: '/api/auth/email/verify-otp',
  AUTH_REFRESH: '/api/auth/refresh',
  AUTH_LOGOUT: '/api/auth/logout',
  AUTH_ME: '/api/auth/me',
  RESUME_UPLOAD: '/api/resumes/upload',
  RESUME_CURRENT: '/api/resumes/current',
  RESUME_PARSED: '/api/resumes/current/parsed',
  RESUME_DOWNLOAD: '/api/resumes/current/download',
  PROFILE: '/api/profile',
  PROFILE_RESUME_COMPARISON: '/api/profile/resume-comparison',
  PROFILE_RESUME_SYNC: '/api/profile/resume-sync',
  JOB_ANALYSIS: '/api/job-analysis',
  OPTIMIZED_RESUMES: '/api/optimized-resumes',
  COVER_LETTERS: '/api/cover-letters',
  APPLICATION_ANSWERS_GENERATE: '/api/application-answers/generate',
  ANSWER_MEMORY: '/api/answer-memory',
  PERSONAL_LIBRARY_QUESTIONS: '/api/personal-library/questions',
  PERSONAL_LIBRARY_ANSWERS: '/api/personal-library/answers',
  PERSONAL_LIBRARY_LINKS: '/api/personal-library/links',
  PERSONAL_LIBRARY_ENTRIES: '/api/personal-library/entries',
  PERSONAL_LIBRARY_RETRIEVE: '/api/personal-library/retrieve',
  PERSONAL_LIBRARY_SNAPSHOT: '/api/personal-library/snapshot',
  PERSONAL_LIBRARY_SEED: '/api/personal-library/seed-initial',
  APPLICATION_EMAIL_GENERATE: '/api/application-emails/generate',
  APPLICATION_EMAIL_GMAIL_SEND: '/api/application-emails/gmail-send',
  APPLICATION_EMAIL_GMAIL_CONNECT: '/api/application-emails/gmail-connect',
  APPLICATION_EMAIL_GMAIL_STATUS: '/api/application-emails/gmail-status',
  APPLICATION_EMAIL_GMAIL_DISCONNECT: '/api/application-emails/gmail-disconnect',
  APPLICATION_EMAIL_GMAIL_VERIFY: '/api/application-emails/gmail-verify',
  APPLICATION_EMAIL_OPERATIONS: '/api/application-emails/operations',
  JOB_DISCOVER: '/api/jobs/discover',
  JOB_SOURCES: '/api/jobs/sources',
  JOB_REFRESH: '/api/jobs/refresh',
  JOB_CHECK_AVAILABILITY: '/api/jobs/check-availability',
  JOB_BROWSER_INGEST: '/api/jobs/browser-ingest',
  JOB_ACTIONS: '/api/jobs/actions',
  JOB_DETAIL: '/api/jobs',
  JOB_DISCOVERY_DIAGNOSTICS: '/api/jobs/discovery/diagnostics',
  JOB_COMPANIES_REGISTER: '/api/jobs/companies/register',
  JOB_SCHEDULER_TICK: '/api/jobs/scheduler/tick',
  AGENT_REASON: '/api/agent/reason',
  AGENT_TASKS: '/api/agent/tasks',
  AGENT_TASKS_STOP_ALL: '/api/agent/tasks/stop-all',
  APPLIED_JOBS: '/api/agent/applied-jobs',
  ACCOUNT: '/api/account',
  ACCOUNT_EXPORT: '/api/account/export',
};

export const HEALTH_STATUS = {
  OK: 'ok',
  DEGRADED: 'degraded',
};

export const DB_STATUS = {
  NOT_CONFIGURED: 'not_configured',
  DISCONNECTED: 'disconnected',
  CONNECTED: 'connected',
  CONNECTING: 'connecting',
  DISCONNECTING: 'disconnecting',
};

export const AUTH_PROVIDERS = {
  GOOGLE: 'google',
  EMAIL: 'email',
};

export const ACCOUNT_STATUS = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  DISABLED: 'disabled',
};

export const RESUME_STATUS = {
  PROCESSING: 'processing',
  PARSED: 'parsed',
  FAILED: 'failed',
};

export const RESUME_MIME_TYPES = {
  PDF: 'application/pdf',
  DOCX: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export const RESUME_ALLOWED_EXTENSIONS = ['pdf', 'docx'];
export const RESUME_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export const NORMAL_EMAIL_MODE_MAX_RECIPIENTS = 2;
export const MAX_EMAIL_OPERATION_RECIPIENTS = 200;

export const EMAIL_OPERATION_STATUSES = {
  PENDING: 'pending',
  RUNNING: 'running',
  WAITING_RATE_LIMIT: 'waiting_rate_limit',
  COMPLETED: 'completed',
  COMPLETED_WITH_ERRORS: 'completed_with_errors',
  PAUSED: 'paused',
};

export const EMAIL_RECIPIENT_STATUSES = {
  PENDING: 'pending',
  GENERATING: 'generating',
  READY: 'ready',
  SENDING: 'sending',
  SENT: 'sent',
  AI_FAILED: 'ai_failed',
  GMAIL_FAILED: 'failed',
  UNCERTAIN: 'uncertain',
};

export const DATA_ORIGINS = {
  RESUME: 'resume',
  MANUAL: 'manual',
  USER_CONFIRMED: 'user_confirmed',
};

export const SKILL_CATEGORIES = [
  'technical',
  'programming',
  'frameworks',
  'tools',
  'databases',
];

export const EXTENSION_MESSAGES = {
  PING: 'FILLO_PING',
  GOOGLE_SIGN_IN: 'FILLO_GOOGLE_SIGN_IN',
  GMAIL_CONNECT: 'AUTOFY_GMAIL_CONNECT',
  GMAIL_SEND_EMAIL: 'AUTOFY_GMAIL_SEND_EMAIL',
  GMAIL_STATUS: 'AUTOFY_GMAIL_STATUS',
  GMAIL_DISCONNECT: 'AUTOFY_GMAIL_DISCONNECT',
  GMAIL_SEND_BATCH: 'AUTOFY_GMAIL_SEND_BATCH',
  AUTO_EMAIL_STATUS: 'AUTOFY_AUTO_EMAIL_STATUS',
  AUTO_EMAIL_UPDATED: 'AUTOFY_AUTO_EMAIL_UPDATED',
  AUTO_EMAIL_VERIFY_UNCERTAIN: 'AUTOFY_AUTO_EMAIL_VERIFY_UNCERTAIN',
  GET_AUTH_STATE: 'FILLO_GET_AUTH_STATE',
  AUTH_STATE_CHANGED: 'FILLO_AUTH_STATE_CHANGED',
  SIGN_OUT: 'FILLO_SIGN_OUT',
  DETECTION_PING: 'AUTOFY_DETECTION_PING',
  DETECTION_SCAN: 'AUTOFY_DETECTION_SCAN',
  DETECTION_RESCAN: 'AUTOFY_DETECTION_RESCAN',
  DETECTION_GET_RESULTS: 'AUTOFY_DETECTION_GET_RESULTS',
  DETECTION_STOP: 'AUTOFY_DETECTION_STOP',
  DETECTION_UPDATED: 'AUTOFY_DETECTION_UPDATED',
  DETECTION_INJECT: 'AUTOFY_DETECTION_INJECT',
  AUTOFILL_PREPARE: 'AUTOFY_AUTOFILL_PREPARE',
  AUTOFILL_PREPARE_SCAN: 'AUTOFY_AUTOFILL_PREPARE_SCAN',
  AUTOFILL_EXECUTE: 'AUTOFY_AUTOFILL_EXECUTE',
  AUTOFILL_UPLOAD_FILE: 'AUTOFY_AUTOFILL_UPLOAD_FILE',
  AUTOFILL_FILL_REPEATABLE: 'AUTOFY_AUTOFILL_FILL_REPEATABLE',
  AUTOFILL_PROGRESS: 'AUTOFY_AUTOFILL_PROGRESS',
  AUTOFILL_STOP: 'AUTOFY_AUTOFILL_STOP',
  AUTOFILL_FOCUS_FIELD: 'AUTOFY_AUTOFILL_FOCUS_FIELD',
  AUTOFILL_HIDE_OVERLAY: 'AUTOFY_AUTOFILL_HIDE_OVERLAY',
  MULTIPAGE_FOCUS_CONTROL: 'AUTOFY_MULTIPAGE_FOCUS_CONTROL',
  MULTIPAGE_WAIT_TRANSITION: 'AUTOFY_MULTIPAGE_WAIT_TRANSITION',
  JOB_EXTRACT_DETAILS: 'AUTOFY_JOB_EXTRACT_DETAILS',
  JOB_FOCUS_APPLY_CONTROL: 'AUTOFY_JOB_FOCUS_APPLY_CONTROL',
  AGENT_INSPECT_PAGE: 'AUTOFY_AGENT_INSPECT_PAGE',
  AGENT_CLICK_APPLY: 'AUTOFY_AGENT_CLICK_APPLY',
  AGENT_CLICK_NEXT: 'AUTOFY_AGENT_CLICK_NEXT',
  AGENT_CLICK_SUBMIT: 'AUTOFY_AGENT_CLICK_SUBMIT',
  AGENT_DETECT_SUBMISSION: 'AUTOFY_AGENT_DETECT_SUBMISSION',
  AGENT_SCROLL_DISCOVER: 'AUTOFY_AGENT_SCROLL_DISCOVER',
  AGENT_DISCOVER_LISTING: 'AUTOFY_AGENT_DISCOVER_LISTING',
  AGENT_OPEN_JOB_CARD: 'AUTOFY_AGENT_OPEN_JOB_CARD',
  AGENT_DISCOVER_CTA: 'AUTOFY_AGENT_DISCOVER_CTA',
  AGENT_CLICK_CTA: 'AUTOFY_AGENT_CLICK_CTA',
  AGENT_START_CTA_WATCH: 'AUTOFY_AGENT_START_CTA_WATCH',
  AGENT_STOP_CTA_WATCH: 'AUTOFY_AGENT_STOP_CTA_WATCH',
  AGENT_DOM_SIGNAL: 'AUTOFY_AGENT_DOM_SIGNAL',
  AGENT_TAB_PROGRESS_UPDATE: 'AUTOFY_AGENT_TAB_PROGRESS_UPDATE',
  PORTAL_SEARCH_JOBS: 'AUTOFY_PORTAL_SEARCH_JOBS',
  PORTAL_CHECK_STATUS: 'AUTOFY_PORTAL_CHECK_STATUS',
  DISCOVERY_EXTRACT_PORTAL: 'AUTOFY_DISCOVERY_EXTRACT_PORTAL',
  TASK_LIST: 'AUTOFY_TASK_LIST',
  TASK_GET: 'AUTOFY_TASK_GET',
  TASK_START_ASSISTED: 'AUTOFY_TASK_START_ASSISTED',
  TASK_START_AUTONOMOUS: 'AUTOFY_TASK_START_AUTONOMOUS',
  TASK_PAUSE: 'AUTOFY_TASK_PAUSE',
  TASK_RESUME: 'AUTOFY_TASK_RESUME',
  TASK_STOP: 'AUTOFY_TASK_STOP',
  TASK_STOP_ALL: 'AUTOFY_TASK_STOP_ALL',
  TASK_DELETE: 'AUTOFY_TASK_DELETE',
  TASK_CHECK_SUBMISSION: 'AUTOFY_TASK_CHECK_SUBMISSION',
  TASK_REGISTER: 'AUTOFY_TASK_REGISTER',
  TASK_UPDATE: 'AUTOFY_TASK_UPDATE',
  TASK_UPDATED: 'AUTOFY_TASK_UPDATED',
  SIDE_PANEL_OPEN: 'AUTOFY_SIDE_PANEL_OPEN',
  TAB_CONTEXT_CHANGED: 'AUTOFY_TAB_CONTEXT_CHANGED',
  CONTENT_NAV_CHANGED: 'AUTOFY_CONTENT_NAV_CHANGED',
  FILL_SESSION_START: 'AUTOFY_FILL_SESSION_START',
  FILL_SESSION_GET: 'AUTOFY_FILL_SESSION_GET',
  FILL_SESSION_LIST: 'AUTOFY_FILL_SESSION_LIST',
  FILL_SESSION_STOP: 'AUTOFY_FILL_SESSION_STOP',
  FILL_SESSION_RESUME: 'AUTOFY_FILL_SESSION_RESUME',
  FILL_SESSION_UPDATE: 'AUTOFY_FILL_SESSION_UPDATE',
  FILL_SESSION_CLEAR: 'AUTOFY_FILL_SESSION_CLEAR',
  FILL_SESSION_UPDATED: 'AUTOFY_FILL_SESSION_UPDATED',
};

export const FILL_LIFECYCLE_STATES = Object.freeze({
  DETECTING: 'detecting',
  READY_TO_FILL: 'ready_to_fill',
  FILLING: 'filling',
  WAITING_TRANSITION: 'waiting_transition',
  DETECTING_NEXT: 'detecting_next',
  CONTINUING: 'continuing',
  WAITING_USER_INPUT: 'waiting_user_input',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  FAILED: 'failed',
});

export const TASK_WORKFLOWS = Object.freeze({
  FILL_APPLICATION: 'fill_application',
  AUTO_EMAIL: 'auto_email',
  AUTO_APPLY: 'auto_apply',
});

export const TASK_STATUSES = Object.freeze({
  RUNNING: 'running',
  WAITING: 'waiting',
  PAUSED: 'paused',
  SUBMITTED: 'submitted',
  FAILED: 'failed',
  COMPLETED: 'completed',
  STOPPED: 'stopped',
});

export const AUTO_APPLY_MODES = Object.freeze({
  ASSISTED: 'assisted',
  AUTONOMOUS: 'autonomous',
});

export const AGENT_STAGES = {
  IDLE: 'idle',
  SEARCHING_JOBS: 'searching_jobs',
  LISTING_DETECTED: 'listing_detected',
  SELECTING_JOB: 'selecting_job',
  OPENING_JOB: 'opening_job',
  OPENING_JOB_DETAILS: 'opening_job_details',
  ANALYSING_JOB: 'analysing_job',
  INSPECTING_REQUIREMENTS: 'inspecting_requirements',
  CHECKING_LOGIN: 'checking_login',
  REASONING: 'reasoning',
  SEARCHING_CTA: 'searching_cta',
  MONITORING_PAGE: 'monitoring_page',
  OPENING_PORTAL: 'opening_portal',
  FORM_DETECTED: 'form_detected',
  WAITING_FOR_LOGIN: 'waiting_for_login',
  WAITING_FOR_OTP: 'waiting_for_otp',
  WAITING_FOR_CAPTCHA: 'waiting_for_captcha',
  WAITING_FOR_PAGE_LOAD: 'waiting_for_page_load',
  WAITING_FOR_USER_INFO: 'waiting_for_user_info',
  FINDING_FORM: 'finding_form',
  FILLING_DETAILS: 'filling_details',
  UPLOADING_RESUME: 'uploading_resume',
  ANSWERING_QUESTIONS: 'answering_questions',
  NEXT_STEP: 'next_step',
  VERIFYING: 'verifying',
  READY_FOR_REVIEW: 'ready_for_review',
  AWAITING_USER_SUBMISSION: 'awaiting_user_submission',
  SUBMITTING: 'submitting',
  SUBMISSION_PENDING_CONFIRMATION: 'submission_pending_confirmation',
  SUBMISSION_UNCONFIRMED: 'submission_unconfirmed',
  CONFIRMED: 'confirmed',
  SUBMITTED: 'submitted',
  BLOCKED: 'blocked',
  NEEDS_USER_ACTION: 'needs_user_action',
  FAILED: 'failed',
  JOB_UNAVAILABLE: 'job_unavailable',
  APPLICATION_BLOCKED: 'application_blocked',
  PAUSED: 'paused',
  STOPPED: 'stopped',
  UNSUPPORTED: 'unsupported',
  ERROR: 'error',
};

export const JOB_FIT_LEVELS = {
  STRONG_EVIDENCE: 'strong_evidence',
  MODERATE_EVIDENCE: 'moderate_evidence',
  PARTIAL_EVIDENCE: 'partial_evidence',
  LIMITED_EVIDENCE: 'limited_evidence',
  INSUFFICIENT_PROFILE_DATA: 'insufficient_profile_data',
};

export const APPLIED_JOBS_TTL_DAYS = 3;
export const APPLIED_JOBS_TTL_MS = APPLIED_JOBS_TTL_DAYS * 24 * 60 * 60 * 1000;

export const STEP_STATUS = {
  PENDING: 'pending',
  PARTIAL: 'partial',
  NEEDS_MANUAL: 'needs_manual',
  COMPLETED: 'completed',
  PAUSED: 'paused',
};

export const MULTIPAGE_SESSION_STATUS = {
  IDLE: 'idle',
  IN_PROGRESS: 'in_progress',
  PAUSED: 'paused',
  STOPPED: 'stopped',
  READY_TO_SUBMIT: 'ready_to_submit',
};

export const AUTOFILL_MODES = {
  ASK_FIRST: 'ask_first',
  AUTO_HIGH_CONFIDENCE: 'auto_high_confidence',
  AUTO_WITH_AI_ANSWERS: 'auto_with_ai_answers',
};

export const ANSWER_STATUS = {
  READY: 'ready',
  NEEDS_INPUT: 'needs_input',
  SENSITIVE: 'sensitive',
};

export const ANSWER_SOURCES = {
  AI_GENERATED: 'ai_generated',
  USER_APPROVED: 'user_approved',
  USER_EDITED: 'user_edited',
  USER_CUSTOM: 'user_custom',
};

export const ANSWER_MEMORY_CATEGORIES = Object.freeze({
  PERSONAL: 'personal',
  EDUCATION: 'education',
  EXPERIENCE: 'experience',
  SKILLS: 'skills',
  LINKS: 'links',
  SALARY: 'salary',
  AVAILABILITY: 'availability',
  WORK_AUTHORIZATION: 'work_authorization',
  SPONSORSHIP: 'sponsorship',
  RELOCATION: 'relocation',
  COMMON: 'common',
  EMPLOYER_SPECIFIC: 'employer_specific',
});

export const FIELD_CATEGORIES = {
  PERSONAL: 'personal',
  CONTACT: 'contact',
  LOCATION: 'location',
  SUMMARY: 'summary',
  SKILLS: 'skills',
  EDUCATION: 'education',
  EXPERIENCE: 'experience',
  INTERNSHIP: 'internship',
  PROJECTS: 'projects',
  CERTIFICATIONS: 'certifications',
  RESUME_UPLOAD: 'resume_upload',
  COVER_LETTER: 'cover_letter',
  EMPLOYMENT_QUESTIONS: 'employment_questions',
  OPEN_ENDED_QUESTION: 'open_ended_question',
  UNKNOWN: 'unknown',
};
