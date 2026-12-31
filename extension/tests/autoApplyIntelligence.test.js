import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AGENT_STAGES,
  EXTENSION_MESSAGES,
  TASK_STATUSES,
} from '../../shared/constants.js';
import {
  CTA_CLASSES,
  DISCOVERY_STRATEGIES,
  classifyCtaLabel,
  detectJobUnavailableOnPage,
  detectOtpChallengeOnPage,
  discoverApplicationCtas,
  discoverJobCardsOnPage,
  isListingPageForAgent,
  matchAndSelectJobCard,
} from '../src/content/agent/ctaDiscovery.js';
import {
  clickClassifiedCtaOnPage,
  discoverCtaForStrategy,
  inspectAgentPageState,
} from '../src/content/agent/pageActions.js';
import { runAutonomousApplication } from '../src/services/agentOrchestrator.js';
import {
  CTA_RETRY_DELAYS_SEC,
  MAX_CTA_RETRY_ATTEMPTS,
  advanceCtaRetryState,
  clearTaskRetryAlarm,
  createCtaRetryState,
  parseTaskIdFromAlarm,
  scheduleTaskRetryAlarm,
} from '../src/services/retryScheduler.js';
import {
  __resetTaskRegistryForTests,
  attachChildTabToTask,
  findActiveTaskForTab,
  getTask,
  recoverInterruptedTasks,
  requestTaskStopSignal,
  upsertTask,
} from '../src/services/taskRegistry.js';

function makeEl(tagName, attrs = {}, text = '', children = []) {
  const listeners = {};
  const attrMap = new Map(Object.entries(attrs).map(([k, v]) => [k.toLowerCase(), String(v)]));
  const el = {
    tagName: tagName.toUpperCase(),
    nodeType: 1,
    hidden: false,
    disabled: Boolean(attrs.disabled),
    style: {},
    parentElement: null,
    children: [],
    textContent: text,
    innerText: text,
    value: attrs.value || '',
    clicked: 0,
    getAttribute: (k) => attrMap.get(String(k).toLowerCase()) ?? null,
    hasAttribute: (k) => attrMap.has(String(k).toLowerCase()),
    click() {
      this.clicked += 1;
      (listeners.click || []).forEach((fn) => fn());
    },
    scrollIntoView() {},
    addEventListener(ev, fn) {
      listeners[ev] = listeners[ev] || [];
      listeners[ev].push(fn);
    },
    matches(sel) {
      return String(sel)
        .split(',')
        .map((s) => s.trim())
        .some((part) => simpleMatch(el, part));
    },
    closest(sel) {
      let cur = el;
      while (cur) {
        if (cur.matches?.(sel)) return cur;
        cur = cur.parentElement;
      }
      return null;
    },
    querySelectorAll(sel) {
      const out = [];
      const walk = (node) => {
        for (const ch of node.children || []) {
          if (ch.matches?.(sel)) out.push(ch);
          walk(ch);
        }
      };
      walk(el);
      return out;
    },
    querySelector(sel) {
      return el.querySelectorAll(sel)[0] || null;
    },
  };

  for (const ch of children) {
    ch.parentElement = el;
    el.children.push(ch);
  }
  if (!text && children.length > 0) {
    const joined = children.map((c) => c.textContent || '').filter(Boolean).join(' ');
    el.textContent = joined;
    el.innerText = joined;
  }
  return el;
}

function simpleMatch(el, selector) {
  if (!selector) return false;
  if (selector.includes(' ')) {
    const parts = selector.trim().split(/\s+/);
    const tail = parts[parts.length - 1];
    if (!simpleMatch(el, tail)) return false;
    let cur = el.parentElement;
    for (let i = parts.length - 2; i >= 0; i -= 1) {
      let found = false;
      while (cur) {
        if (simpleMatch(cur, parts[i])) {
          found = true;
          cur = cur.parentElement;
          break;
        }
        cur = cur.parentElement;
      }
      if (!found) return false;
    }
    return true;
  }
  const tagMatch = /^[a-z0-9]+/i.exec(selector);
  if (tagMatch && el.tagName !== tagMatch[0].toUpperCase()) return false;
  const idMatch = /#([a-z0-9_-]+)/i.exec(selector);
  if (idMatch && el.getAttribute('id') !== idMatch[1]) return false;
  const clsMatches = selector.match(/\.[a-z0-9_-]+/gi) || [];
  const classAttr = ` ${el.getAttribute('class') || ''} `;
  for (const c of clsMatches) {
    if (!classAttr.includes(` ${c.slice(1)} `)) return false;
  }
  const attrRe = /\[([a-z0-9_-]+)(?:(\*?=)"([^"]*)")?\]/gi;
  let m;
  while ((m = attrRe.exec(selector)) !== null) {
    const val = el.getAttribute(m[1]);
    if (val === null) return false;
    if (m[2] === '=' && val !== m[3]) return false;
    if (m[2] === '*=' && !val.toLowerCase().includes(m[3].toLowerCase())) return false;
  }
  return true;
}

function makeDoc({ bodyChildren = [], title = '', byId = {} } = {}) {
  const body = makeEl('body', {}, '', bodyChildren);
  return {
    title,
    body,
    documentElement: body,
    getElementById: (id) => byId[id] || null,
    querySelectorAll: (sel) => body.querySelectorAll(sel),
    querySelector: (sel) => body.querySelector(sel),
  };
}

describe('Universal CTA classification, safety exclusions & listing navigation', () => {
  it('classifies start/continuation/review CTAs accurately and blocks final Submit/destructive actions', () => {
    assert.equal(classifyCtaLabel('Apply'), CTA_CLASSES.START);
    assert.equal(classifyCtaLabel('Apply Now'), CTA_CLASSES.START);
    assert.equal(classifyCtaLabel('Quick Apply'), CTA_CLASSES.START);
    assert.equal(classifyCtaLabel('Easy Apply'), CTA_CLASSES.START);
    assert.equal(classifyCtaLabel('Start Application'), CTA_CLASSES.START);
    assert.equal(classifyCtaLabel('Start Applying'), CTA_CLASSES.START);
    assert.equal(classifyCtaLabel('Apply for this job'), CTA_CLASSES.START);
    assert.equal(classifyCtaLabel('Continue Application'), CTA_CLASSES.CONTINUATION);
    assert.equal(classifyCtaLabel('Proceed'), CTA_CLASSES.CONTINUATION);
    assert.equal(classifyCtaLabel('Next'), CTA_CLASSES.CONTINUATION);
    assert.equal(classifyCtaLabel('Review Application'), CTA_CLASSES.REVIEW);
    assert.equal(classifyCtaLabel('View Application'), CTA_CLASSES.REVIEW);

    // Strictly blocked final Submit / destructive / non-application controls
    assert.equal(classifyCtaLabel('Submit Application'), null);
    assert.equal(classifyCtaLabel('Submit'), null);
    assert.equal(classifyCtaLabel('Send Application'), null);
    assert.equal(classifyCtaLabel('Complete Application'), null);
    assert.equal(classifyCtaLabel('Confirm & Submit'), null);
    assert.equal(classifyCtaLabel('Review & Submit'), null);
    assert.equal(classifyCtaLabel('Withdraw'), null);
    assert.equal(classifyCtaLabel('Save Job'), null);
  });

  it('ignores ads, sponsored blocks, and job-description prose while matching aria-label, title & external ATS links', () => {
    const adBtn = makeEl('div', { class: 'sponsored' }, '', [
      makeEl('button', {}, 'Apply Now'),
    ]);
    const descBtn = makeEl('div', { class: 'job-description' }, '', [
      makeEl('a', { href: 'https://spam.example/apply' }, 'Apply'),
    ]);
    const submitBtn = makeEl('button', {}, 'Submit Application');
    const externalAtsLink = makeEl(
      'a',
      {
        href: 'https://boards.greenhouse.io/acme/jobs/1234',
        'aria-label': 'Apply for Backend Engineer at Acme',
      },
      ''
    );
    const stickyHeader = makeEl('header', { class: 'sticky-actions' }, '', [
      externalAtsLink,
    ]);
    const doc = makeDoc({
      title: 'Backend Engineer | Acme',
      bodyChildren: [adBtn, descBtn, submitBtn, stickyHeader],
    });

    assert.equal(DISCOVERY_STRATEGIES.length, 9);
    const res = discoverApplicationCtas({
      doc,
      url: 'https://portal.example/jobs/view/1234',
      strategyIndex: 8,
      targetJob: { title: 'Backend Engineer', company: 'Acme' },
    });
    assert.ok(res.best);
    assert.equal(res.best.href, 'https://boards.greenhouse.io/acme/jobs/1234');
    assert.equal(res.best.isExternal, true);
    assert.equal(res.candidates.length, 1); // ads, JD prose, and Submit all excluded!

    // Continuation CTA (`Next`) must NOT be selected outside an active workflow
    const nextOnlyDoc = makeDoc({
      bodyChildren: [makeEl('button', {}, 'Next')],
    });
    assert.equal(
      discoverApplicationCtas({ doc: nextOnlyDoc, inActiveWorkflow: false }).best,
      null
    );
    assert.equal(
      discoverApplicationCtas({ doc: nextOnlyDoc, inActiveWorkflow: true }).best?.label,
      'Next'
    );
  });

  it('detects listing pages, skips ads, selects the exact intended job card, and refuses random clicks on mismatch', () => {
    const adCard = makeEl('div', { class: 'sponsored job-card', 'data-ad': 'true' }, '', [
      makeEl('h3', {}, 'Promoted Backend Engineer'),
      makeEl('a', { href: 'https://ads.example/promo' }, 'Promoted Backend Engineer'),
    ]);
    const card1 = makeEl('div', { class: 'job-card', 'data-job-id': '101' }, '', [
      makeEl('h3', {}, 'Frontend Developer'),
      makeEl('span', { class: 'company-name' }, 'Beta Corp'),
      makeEl('a', { href: 'https://portal.example/jobs/view/101' }, 'View Details'),
    ]);
    const card2 = makeEl('div', { class: 'job-card', 'data-job-id': '202' }, '', [
      makeEl('h3', {}, 'Backend Engineer'),
      makeEl('span', { class: 'company-name' }, 'Acme Corp'),
      makeEl('span', { class: 'job-location' }, 'Bengaluru'),
      makeEl('a', { href: 'https://portal.example/jobs/view/202' }, 'Backend Engineer'),
    ]);
    const doc = makeDoc({
      title: 'Software Engineer Jobs in Bengaluru',
      bodyChildren: [adCard, card1, card2],
    });

    assert.equal(isListingPageForAgent({ doc, url: 'https://portal.example/jobs/search?q=engineer' }), true);
    const cards = discoverJobCardsOnPage({ doc, url: 'https://portal.example/jobs/search?q=engineer' });
    assert.equal(cards.length, 2); // Ad card excluded!

    const matched = matchAndSelectJobCard(cards, { title: 'Backend Engineer', company: 'Acme Corp' });
    assert.ok(matched.card);
    assert.equal(matched.card.listingId, '202');

    // No reliable match -> MUST return null (never pick a random listing!)
    const unmatched = matchAndSelectJobCard(cards, { title: 'Quantum Physicist', company: 'Mars Lab' });
    assert.equal(unmatched.card, null);
    assert.equal(unmatched.reason, 'no_reliable_match');

    // Two very similar cards without exact ID/URL -> flagged ambiguous
    const similarA = { title: 'Software Engineer', company: 'Acme', location: 'Remote', url: '', listingId: '' };
    const similarB = { title: 'Software Engineer', company: 'Acme', location: 'Remote', url: '', listingId: '' };
    const ambig = matchAndSelectJobCard([similarA, similarB], { title: 'Software Engineer', company: 'Acme' });
    assert.equal(ambig.card, null);
    assert.equal(ambig.ambiguous, true);
  });

  it('distinguishes OTP challenges and detects genuine expired/unavailable jobs', () => {
    const otpDoc = makeDoc({
      title: 'Two-factor verification',
      bodyChildren: [
        makeEl('h1', {}, 'Enter the OTP verification code'),
        makeEl('input', { type: 'text', autocomplete: 'one-time-code' }),
      ],
    });
    assert.equal(detectOtpChallengeOnPage(otpDoc).otpRequired, true);

    const expiredDoc = makeDoc({
      title: 'Job Closed',
      bodyChildren: [makeEl('h1', {}, 'No longer accepting applications')],
    });
    assert.equal(detectJobUnavailableOnPage(expiredDoc).unavailable, true);

    const state = inspectAgentPageState({ doc: expiredDoc, url: 'https://portal.example/jobs/view/999' });
    assert.equal(state.jobUnavailable, true);
    const clickRes = clickClassifiedCtaOnPage({ doc: expiredDoc, url: 'https://portal.example/jobs/view/999' });
    assert.equal(clickRes.ok, false);
    assert.equal(clickRes.reason, 'job_unavailable');
  });
});

describe('Nine-attempt retry cycle, adaptive monitoring, alarms & MV3 persistence', () => {
  it('follows exact 1..9 second schedule and enters monitoring mode after attempt 9 (never auto-pauses)', () => {
    assert.deepEqual([...CTA_RETRY_DELAYS_SEC], [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    let st = createCtaRetryState({ jobKey: 'j1', nowMs: 1000 });
    for (let i = 1; i <= MAX_CTA_RETRY_ATTEMPTS; i += 1) {
      st = advanceCtaRetryState(st, { strategy: `strategy_${i}`, nowMs: 1000 });
      assert.equal(st.phase, 'retrying');
      assert.equal(st.attempt, i);
      assert.equal(st.nextDelaySec, i);
    }
    st = advanceCtaRetryState(st, { strategy: 'monitor', nowMs: 1000 });
    assert.equal(st.phase, 'monitoring');
    assert.equal(st.attempt, 9);
    assert.equal(st.monitorChecks, 1);
  });

  it('deduplicates Chrome MV3 retry alarms and cleans them up cleanly', async () => {
    const alarms = new Map();
    const cleared = [];
    const chromeApi = {
      alarms: {
        async clear(name) {
          cleared.push(name);
          return alarms.delete(name);
        },
        async create(name, info) {
          alarms.set(name, info);
        },
      },
    };

    const res = await scheduleTaskRetryAlarm('task_abc', 30_000, { chromeApi, kind: 'cta_retry' });
    assert.equal(res.ok, true);
    assert.equal(alarms.size, 1);
    assert.deepEqual(parseTaskIdFromAlarm(res.alarmName), { kind: 'cta_retry', taskId: 'task_abc' });

    await scheduleTaskRetryAlarm('task_abc', 60_000, { chromeApi, kind: 'cta_retry' });
    assert.equal(alarms.size, 1); // deduplicated!

    await clearTaskRetryAlarm('task_abc', { chromeApi });
    assert.equal(alarms.size, 0);
    assert.ok(cleared.length >= 2);
  });

  it('keeps monitoring/retrying tasks active across SW restarts and links child tabs cleanly', async () => {
    __resetTaskRegistryForTests();
    await upsertTask({
      taskId: 't_monitor',
      userId: 'u1',
      tabId: 50,
      status: TASK_STATUSES.RUNNING,
      stage: AGENT_STAGES.MONITORING_PAGE,
      recovery: { ctaRetry: { phase: 'monitoring', attempt: 9 } },
    });
    await attachChildTabToTask('t_monitor', 51);
    assert.equal((await findActiveTaskForTab(51))?.taskId, 't_monitor');

    const { recovered } = await recoverInterruptedTasks({ nowMs: Date.now() + 600_000 });
    assert.equal(recovered, 1);
    const after = await getTask('t_monitor');
    assert.equal(after.status, TASK_STATUSES.RUNNING); // NOT paused!
    assert.equal(after.stage, AGENT_STAGES.MONITORING_PAGE);
  });
});

describe('AgentOrchestrator — retry timing, expired stop, stop signal, listing nav & no duplicate clicks', () => {
  it('finds CTA on attempt 3 without invoking AI on every retry, and finishes at READY_FOR_REVIEW', async () => {
    __resetTaskRegistryForTests();
    const sleepWaits = [];
    let aiCalls = 0;
    let probeCount = 0;
    let clickCount = 0;
    let phase = 'listing_detail';

    const result = await runAutonomousApplication(
      {
        userId: 'u1',
        taskId: 't_retry_3',
        job: { title: 'Backend Engineer', company: 'Acme', url: 'https://acme.example/jobs/1' },
        profile: { personal: { fullName: 'Jane Doe', email: 'jane@example.com' } },
      },
      {
        chromeApi: { tabs: { create: async () => ({ id: 10 }), query: async () => [] } },
        waitForTabReady: async () => ({ status: 'complete' }),
        sleepFn: async (ms) => sleepWaits.push(ms),
        fetchMemories: async () => [],
        requestDecision: async () => {
          aiCalls += 1;
          return { ok: true, data: { decision: { nextAction: 'fill_form', reason: 'ok' } } };
        },
        executeAutofill: async (_tid, items) => ({
          ok: true,
          results: items.map((i) => ({ fieldId: i.fieldId, label: i.label, verified: true, outcome: 'filled' })),
        }),
        sendTabMessage: async (_tid, msg) => {
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) return { ok: true, jobDescription: 'Node.js role' };
          if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
            if (phase === 'form') {
              return {
                ok: true,
                url: 'https://acme.example/jobs/1/apply',
                hasApplicationForm: true,
                isFinalReviewStep: true,
                controls: { hasSubmitControl: true, hasNextControl: false },
                validation: { invalidFields: [], emptyRequired: [] },
                scan: { stepInfo: { stepFingerprint: 'fp1' }, fields: [{ id: 'name', label: 'Full Name', type: 'text' }] },
              };
            }
            return {
              ok: true,
              url: 'https://acme.example/jobs/1',
              hasApplicationForm: false,
              isListingPage: false,
              applyEntryLabel: null,
              controls: {},
              validation: { invalidFields: [], emptyRequired: [] },
              observation: { url: 'https://acme.example/jobs/1', headings: ['Backend Engineer'], visibleButtons: [] },
            };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_DISCOVER_CTA) {
            probeCount += 1;
            if (probeCount < 3) {
              return { ok: true, found: false, strategyIndex: msg.strategyIndex, strategyName: 's' };
            }
            return {
              ok: true,
              found: true,
              strategyIndex: msg.strategyIndex,
              best: { label: 'Quick Apply', ctaClass: CTA_CLASSES.START, signature: 'sig_qa_1', score: 80 },
              candidates: [{ label: 'Quick Apply', ctaClass: CTA_CLASSES.START, signature: 'sig_qa_1', score: 80 }],
            };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_CLICK_CTA) {
            clickCount += 1;
            phase = 'form';
            return { ok: true, action: 'clicked', label: 'Quick Apply', signature: 'sig_qa_1' };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_CLICK_SUBMIT) {
            return { ok: true, action: 'clicked_submit', label: 'Submit Application' };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_DETECT_SUBMISSION) {
            return { ok: true, confirmed: true, confirmationText: 'Application submitted successfully', url: 'https://acme.example/jobs/1/done' };
          }
          return { ok: true };
        },
      }
    );

    assert.equal(probeCount, 3);
    assert.deepEqual(sleepWaits.slice(0, 2), [1000, 2000]);
    assert.equal(clickCount, 1); // Zero duplicate clicks!
    assert.equal(aiCalls, 1); // AI NOT called on retry attempts!
    assert.equal(result.stage, AGENT_STAGES.SUBMITTED);
    assert.equal(result.submissionEvidence?.confirmed, true);
  });

  it('transitions to active MONITORING_PAGE (not PAUSED) after 9 failed attempts and schedules alarm', async () => {
    __resetTaskRegistryForTests();
    const alarms = [];
    const sleepWaits = [];
    let watchStarted = false;

    const result = await runAutonomousApplication(
      {
        userId: 'u1',
        taskId: 't_monitor_9',
        job: { title: 'SWE', company: 'SlowCo', url: 'https://slow.example/job/9' },
      },
      {
        chromeApi: {
          tabs: { create: async () => ({ id: 20 }), query: async () => [] },
          alarms: {
            clear: async () => true,
            create: async (name, cfg) => alarms.push({ name, cfg }),
          },
        },
        waitForTabReady: async () => ({ status: 'complete' }),
        sleepFn: async (ms) => sleepWaits.push(ms),
        fetchMemories: async () => [],
        sendTabMessage: async (_tid, msg) => {
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) return { ok: true, jobDescription: 'Role' };
          if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
            return { ok: true, url: 'https://slow.example/job/9', hasApplicationForm: false, isListingPage: false };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_DISCOVER_CTA) {
            return { ok: true, found: false, strategyIndex: msg.strategyIndex };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_START_CTA_WATCH) {
            watchStarted = true;
            return { ok: true, watching: true };
          }
          return { ok: true };
        },
      }
    );

    assert.equal(result.stage, AGENT_STAGES.MONITORING_PAGE);
    assert.equal(result.ctaRetry.phase, 'monitoring');
    assert.equal(result.ctaRetry.attempt, 9);
    assert.deepEqual(sleepWaits, [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000]);
    assert.equal(watchStarted, true);
    assert.equal(alarms.length, 1);
    const stored = await getTask('t_monitor_9');
    assert.equal(stored.status, TASK_STATUSES.RUNNING); // Active, NOT paused!
  });

  it('stops retrying immediately on confirmed expired job or user stop signal', async () => {
    __resetTaskRegistryForTests();
    let probeCalls = 0;
    const expired = await runAutonomousApplication(
      {
        userId: 'u1',
        taskId: 't_expired',
        job: { title: 'Old Role', company: 'X', url: 'https://x.example/old' },
      },
      {
        chromeApi: { tabs: { create: async () => ({ id: 30 }) } },
        waitForTabReady: async () => ({ status: 'complete' }),
        sleepFn: async () => {},
        fetchMemories: async () => [],
        sendTabMessage: async (_tid, msg) => {
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) return { ok: true };
          if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
            return {
              ok: true,
              url: 'https://x.example/old',
              jobUnavailable: true,
              jobUnavailableReason: 'This job has expired.',
            };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_DISCOVER_CTA) probeCalls += 1;
          return { ok: true };
        },
      }
    );
    assert.equal(expired.stage, AGENT_STAGES.JOB_UNAVAILABLE);
    assert.equal(probeCalls, 0);

    // User Stop cancels mid-retry cycle cleanly
    let retryHits = 0;
    const stopped = await runAutonomousApplication(
      {
        userId: 'u1',
        taskId: 't_stop_mid',
        job: { title: 'Role', company: 'Y', url: 'https://y.example/j' },
      },
      {
        chromeApi: { tabs: { create: async () => ({ id: 31 }) } },
        waitForTabReady: async () => ({ status: 'complete' }),
        sleepFn: async () => {
          requestTaskStopSignal('t_stop_mid');
        },
        fetchMemories: async () => [],
        sendTabMessage: async (_tid, msg) => {
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) return { ok: true };
          if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) return { ok: true, hasApplicationForm: false };
          if (msg.type === EXTENSION_MESSAGES.AGENT_DISCOVER_CTA) {
            retryHits += 1;
            return { ok: true, found: false };
          }
          return { ok: true };
        },
      }
    );
    assert.equal(stopped.stage, AGENT_STAGES.STOPPED);
    assert.equal(retryHits, 1);
  });

  it('navigates from a listing page with no Apply buttons to job detail, checks discoverCtaForStrategy safely', async () => {
    __resetTaskRegistryForTests();
    let step = 'listing';
    const result = await runAutonomousApplication(
      {
        userId: 'u1',
        taskId: 't_listing_nav',
        job: { title: 'Node Developer', company: 'Acme', url: 'https://jobs.example/search?q=node' },
        profile: { personal: { fullName: 'Jane Doe', email: 'jane@example.com' } },
      },
      {
        chromeApi: { tabs: { create: async () => ({ id: 40 }), query: async () => [] } },
        waitForTabReady: async () => ({ status: 'complete' }),
        sleepFn: async () => {},
        fetchMemories: async () => [],
        executeAutofill: async (_tid, items) => ({
          ok: true,
          results: items.map((i) => ({ fieldId: i.fieldId, label: i.label, verified: true, outcome: 'filled' })),
        }),
        sendTabMessage: async (_tid, msg) => {
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) return { ok: true, jobDescription: 'Build Node APIs' };
          if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
            if (step === 'listing') {
              return { ok: true, url: 'https://jobs.example/search?q=node', isListingPage: true, hasApplicationForm: false, applyEntryLabel: null };
            }
            if (step === 'detail') {
              return { ok: true, url: 'https://jobs.example/view/123', isListingPage: false, hasApplicationForm: false, applyEntryLabel: 'Apply Now' };
            }
            return {
              ok: true,
              url: 'https://jobs.example/apply/123',
              hasApplicationForm: true,
              isFinalReviewStep: true,
              controls: { hasSubmitControl: true, hasNextControl: false },
              validation: { invalidFields: [], emptyRequired: [] },
              scan: { stepInfo: { stepFingerprint: 'apply1' }, fields: [{ id: 'email', label: 'Email', type: 'email' }] },
            };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_OPEN_JOB_CARD) {
            step = 'detail';
            return { ok: true, action: 'clicked_card', label: 'Node Developer', job: { title: 'Node Developer', company: 'Acme', url: 'https://jobs.example/view/123' } };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_DISCOVER_CTA) {
            return {
              ok: true,
              found: true,
              strategyIndex: 0,
              best: { label: 'Apply Now', ctaClass: CTA_CLASSES.START, signature: 'sig_apply_123' },
              candidates: [{ label: 'Apply Now', ctaClass: CTA_CLASSES.START, signature: 'sig_apply_123' }],
            };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_CLICK_CTA) {
            step = 'form';
            return { ok: true, action: 'clicked', label: 'Apply Now', signature: 'sig_apply_123' };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_CLICK_SUBMIT) {
            return { ok: true, action: 'clicked_submit', label: 'Submit Application' };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_DETECT_SUBMISSION) {
            return { ok: true, confirmed: true, confirmationText: 'Thank you for applying!', url: 'https://jobs.example/apply/123/done' };
          }
          return { ok: true };
        },
      }
    );

    assert.equal(result.stage, AGENT_STAGES.SUBMITTED);
    assert.equal(result.submissionEvidence?.confirmed, true);
    assert.equal(result.entryHops, 2);
    assert.equal(result.filledTotal, 1);

    // Ensure discoverCtaForStrategy surfaces clean structure when no form exists
    const doc = makeDoc({ bodyChildren: [makeEl('button', { 'aria-label': 'Start Applying' }, 'Start Applying')] });
    const probed = discoverCtaForStrategy({ doc, url: 'https://jobs.example/view/123', strategyIndex: 3 });
    assert.equal(probed.found, true);
    assert.equal(probed.best.label, 'Start Applying');
  });
});
