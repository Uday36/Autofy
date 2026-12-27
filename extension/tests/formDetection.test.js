import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FIELD_CATEGORIES } from '../../shared/constants.js';
import { selectAdapterForUrl } from '../src/content/adapters/index.js';
import { classifyField } from '../src/content/engine/fieldClassifier.js';
import { scoreApplicationForm } from '../src/content/engine/formScorer.js';
import { createFormObserver } from '../src/content/engine/observerManager.js';
import { scanDocumentForms } from '../src/content/engine/scanner.js';
import { isSensitiveField } from '../src/content/engine/sensitivityFilter.js';
import { CONTENT_SCRIPT_FILE, ensureContentScript } from '../src/services/formDetection.js';

function createMockElement({
  tagName = 'input',
  attrs = {},
  textContent = '',
  value,
  checked = false,
  disabled = false,
  readOnly = false,
  required = false,
  hidden = false,
  style = {},
  files = null,
  parentElement = null,
  previousElementSibling = null,
  childrenMap = {},
} = {}) {
  const attrMap = { ...attrs };
  return {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    id: attrMap.id || '',
    type: attrMap.type || (tagName === 'input' ? 'text' : ''),
    textContent,
    value: value !== undefined ? value : (attrMap.value ?? ''),
    checked,
    disabled,
    readOnly,
    required,
    hidden,
    style,
    files,
    parentElement,
    previousElementSibling,
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(attrMap, name) ? attrMap[name] : null;
    },
    hasAttribute(name) {
      return Object.prototype.hasOwnProperty.call(attrMap, name);
    },
    querySelector(selector) {
      return childrenMap[selector] || null;
    },
  };
}

function createMockDoc({
  fields = [],
  labelsByFor = {},
  elementsById = {},
  headings = [],
  jsonLdScripts = [],
} = {}) {
  return {
    querySelectorAll(selector) {
      if (selector === 'input, textarea, select') return fields;
      if (selector === 'h1, h2, h3, legend') return headings;
      if (selector === 'script[type="application/ld+json"]') return jsonLdScripts;
      return [];
    },
    querySelector(selector) {
      const match = /^label\[for="(.+)"\]$/.exec(selector);
      if (match) {
        const unescaped = match[1].replace(/\\(.)/g, '$1');
        return labelsByFor[unescaped] || null;
      }
      return null;
    },
    getElementById(id) {
      return elementsById[id] || null;
    },
  };
}

describe('Sensitivity filter', () => {
  it('excludes password, OTP, payment, government ID, and secret token fields', () => {
    const cases = [
      createMockElement({ attrs: { type: 'password', name: 'pwd' } }),
      createMockElement({ attrs: { type: 'hidden', name: 'csrf' } }),
      createMockElement({ attrs: { type: 'text', name: 'code', autocomplete: 'one-time-code' } }),
      createMockElement({ attrs: { type: 'text', name: 'otp_input' } }),
      createMockElement({ attrs: { type: 'text', name: 'card_number' } }),
      createMockElement({ attrs: { type: 'text', name: 'cvv' } }),
      createMockElement({ attrs: { type: 'text', name: 'ssn' } }),
      createMockElement({ attrs: { type: 'text', name: 'bank_account' } }),
      createMockElement({ attrs: { type: 'text', name: 'api_key' } }),
    ];

    for (const el of cases) {
      assert.equal(isSensitiveField(el), true);
    }

    assert.equal(isSensitiveField(createMockElement({ attrs: { type: 'text', name: 'first_name' } }), 'First Name'), false);
    assert.equal(isSensitiveField(createMockElement({ attrs: { type: 'email', name: 'email' } }), 'Email'), false);
  });
});

describe('Generic application form scanner', () => {
  it('detects standard job application fields, labels, metadata, and counts', () => {
    const firstName = createMockElement({
      attrs: { id: 'first_name', name: 'first_name', type: 'text' },
      required: true,
      value: 'Jane',
    });
    const email = createMockElement({
      attrs: { id: 'email', name: 'email', type: 'email', 'aria-required': 'true' },
      value: 'jane@example.com',
    });
    const phone = createMockElement({
      attrs: { id: 'phone', name: 'phone', type: 'tel' },
    });
    const resume = createMockElement({
      attrs: { id: 'resume', name: 'resume', type: 'file' },
      required: true,
      files: [{ name: 'jane.pdf' }],
    });
    const coverLetter = createMockElement({
      tagName: 'textarea',
      attrs: { id: 'cover_letter', name: 'cover_letter', placeholder: 'Cover Letter' },
    });
    const workAuth = createMockElement({
      tagName: 'select',
      attrs: { id: 'work_auth', name: 'work_authorization' },
      required: true,
      value: 'Yes',
    });
    const remoteRadio = createMockElement({
      attrs: { name: 'relocate', type: 'radio', value: 'yes' },
      checked: true,
    });
    const consentCheckbox = createMockElement({
      attrs: { id: 'terms_cb', name: 'terms_agree', type: 'checkbox', value: 'agreed' },
      checked: false,
    });

    const doc = createMockDoc({
      fields: [firstName, email, phone, resume, coverLetter, workAuth, remoteRadio, consentCheckbox],
      labelsByFor: {
        first_name: createMockElement({ tagName: 'label', textContent: 'First Name *' }),
        email: createMockElement({ tagName: 'label', textContent: 'Email Address' }),
        phone: createMockElement({ tagName: 'label', textContent: 'Phone Number' }),
        resume: createMockElement({ tagName: 'label', textContent: 'Upload Resume / CV' }),
        work_auth: createMockElement({ tagName: 'label', textContent: 'Work Authorization' }),
        terms_cb: createMockElement({ tagName: 'label', textContent: 'Confirm details' }),
      },
      headings: [createMockElement({ tagName: 'h1', textContent: 'Job Application — Backend Engineer' })],
      jsonLdScripts: [
        {
          textContent: JSON.stringify({
            '@type': 'JobPosting',
            title: 'Backend Engineer',
            hiringOrganization: { '@type': 'Organization', name: 'Acme Corp' },
          }),
        },
      ],
    });

    const result = scanDocumentForms({
      doc,
      win: { location: { href: 'https://careers.example.com/jobs/123/apply' } },
      url: 'https://careers.example.com/jobs/123/apply',
    });

    assert.equal(result.ok, true);
    assert.equal(result.isApplicationPage, true);
    assert.ok(result.confidence >= 0.7);
    assert.equal(result.companyName, 'Acme Corp');
    assert.equal(result.jobTitle, 'Backend Engineer');
    assert.equal(result.summary.total, 8);
    // 4 required fields: first_name (required), email (aria-required="true"), resume (required), work_auth (required)
    assert.equal(result.summary.required, 4);
    assert.equal(result.summary.optional, 4);

    const byId = Object.fromEntries(result.fields.map((f) => [f.id, f]));
    assert.equal(byId['id:first_name'].category, FIELD_CATEGORIES.PERSONAL);
    assert.equal(byId['id:first_name'].currentValue, 'Jane');
    assert.equal(byId['id:email'].category, FIELD_CATEGORIES.CONTACT);
    assert.equal(byId['id:resume'].category, FIELD_CATEGORIES.RESUME_UPLOAD);
    assert.equal(byId['id:resume'].currentValue, '[file selected]');
    assert.equal(byId['id:cover_letter'].category, FIELD_CATEGORIES.COVER_LETTER);
    assert.equal(byId['id:work_auth'].type, 'select');
    assert.equal(byId['id:work_auth'].category, FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS);
    assert.equal(byId['nameval:relocate|yes'].type, 'radio');
    assert.equal(byId['nameval:relocate|yes'].currentValue, 'yes');
    assert.equal(byId['id:terms_cb'].type, 'checkbox');
    assert.equal(byId['id:terms_cb'].currentValue, '');
  });

  it('resolves missing labels, excludes hidden/disabled/sensitive fields, and deduplicates', () => {
    const hiddenParent = createMockElement({ tagName: 'div', style: { display: 'none' } });
    const nearbyLabel = createMockElement({ tagName: 'span', textContent: 'Current City' });

    const ariaField = createMockElement({ attrs: { id: 'f1', 'aria-label': 'LinkedIn Profile' } });
    const labelledByField = createMockElement({
      attrs: { id: 'f2', 'aria-labelledby': 'lbl_github' },
    });
    const placeholderField = createMockElement({ attrs: { id: 'f3', placeholder: 'University Name' } });
    const nearbyField = createMockElement({
      attrs: { id: 'f4' },
      previousElementSibling: nearbyLabel,
    });
    const unlabeledField = createMockElement({ attrs: {} });

    const hiddenField = createMockElement({ attrs: { id: 'h1', type: 'text' }, parentElement: hiddenParent });
    const disabledField = createMockElement({ attrs: { id: 'd1', type: 'text' }, disabled: true });
    const readOnlyField = createMockElement({ attrs: { id: 'r1', type: 'text' }, readOnly: true });
    const sensitivePwd = createMockElement({ attrs: { id: 's1', type: 'password' } });
    const sensitiveOtp = createMockElement({ attrs: { id: 's2', name: 'verification_code' } });
    const duplicateAria = createMockElement({ attrs: { id: 'f1', 'aria-label': 'LinkedIn Profile' } });

    const doc = createMockDoc({
      fields: [
        ariaField,
        labelledByField,
        placeholderField,
        nearbyField,
        unlabeledField,
        hiddenField,
        disabledField,
        readOnlyField,
        sensitivePwd,
        sensitiveOtp,
        duplicateAria,
        ariaField, // exact duplicate reference
      ],
      elementsById: {
        lbl_github: createMockElement({ tagName: 'div', textContent: 'GitHub URL' }),
      },
    });

    const result = scanDocumentForms({ doc, url: 'https://example.com/apply' });
    assert.equal(result.summary.total, 5);
    assert.equal(result.summary.ignoredSensitive, 2);

    const methods = result.fields.map((f) => f.detectionMethod);
    assert.deepEqual(methods, ['aria-label', 'aria-labelledby', 'placeholder', 'nearby_text', 'none']);
    assert.equal(result.fields[4].category, FIELD_CATEGORIES.UNKNOWN);
  });

  it('rejects non-application forms like login or search bars', () => {
    const searchInput = createMockElement({
      attrs: { id: 'q', name: 'q', type: 'search', placeholder: 'Search jobs' },
    });
    const doc = createMockDoc({
      fields: [searchInput],
      headings: [createMockElement({ tagName: 'h1', textContent: 'Search' })],
    });
    const searchResult = scanDocumentForms({ doc, url: 'https://example.com/search' });
    assert.equal(searchResult.isApplicationPage, false);

    const loginEmail = createMockElement({ attrs: { id: 'login_email', type: 'email' } });
    const loginPassword = createMockElement({ attrs: { id: 'login_pwd', type: 'password' } });
    const loginDoc = createMockDoc({
      fields: [loginEmail, loginPassword],
      labelsByFor: {
        login_email: createMockElement({ tagName: 'label', textContent: 'Email' }),
      },
      headings: [createMockElement({ tagName: 'h1', textContent: 'Sign in to your account' })],
    });
    const loginResult = scanDocumentForms({ doc: loginDoc, url: 'https://example.com/login' });
    assert.equal(loginResult.isApplicationPage, false);
    assert.equal(loginResult.summary.total, 1);
    assert.equal(loginResult.summary.ignoredSensitive, 1);
  });

  it('classifies ambiguous low-confidence fields as unknown and separates open-ended from sensitive questions', () => {
    const res = classifyField({
      type: 'text',
      label: 'Custom code',
      name: 'x_field_99',
      id: '',
      placeholder: '',
      labelConfidence: 0.4,
    });
    assert.equal(res.category, FIELD_CATEGORIES.UNKNOWN);

    const openEnded = classifyField({
      type: 'textarea',
      label: 'Why do you want to join our company?',
      name: 'why_join',
      id: '',
      placeholder: '',
      labelConfidence: 0.95,
    });
    assert.equal(openEnded.category, FIELD_CATEGORIES.OPEN_ENDED_QUESTION);

    const openEndedExp = classifyField({
      type: 'textarea',
      label: 'Describe your relevant experience for this role',
      name: 'relevant_exp',
      id: '',
      placeholder: '',
      labelConfidence: 0.95,
    });
    assert.equal(openEndedExp.category, FIELD_CATEGORIES.OPEN_ENDED_QUESTION);

    const openEndedProjects = classifyField({
      type: 'textarea',
      label: 'Explain your projects and contributions',
      name: 'projects_explain',
      id: '',
      placeholder: '',
      labelConfidence: 0.95,
    });
    assert.equal(openEndedProjects.category, FIELD_CATEGORIES.OPEN_ENDED_QUESTION);

    const sensitiveTell = classifyField({
      type: 'textarea',
      label: 'Tell us about your expected salary and notice period',
      name: 'comp',
      id: '',
      placeholder: '',
      labelConfidence: 0.95,
    });
    assert.equal(sensitiveTell.category, FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS);
  });

  it('handles malformed or empty documents and invalid JSON-LD safely', () => {
    const emptyRes = scanDocumentForms({ doc: null });
    assert.equal(emptyRes.ok, false);
    assert.equal(emptyRes.isApplicationPage, false);

    const brokenDoc = createMockDoc({
      fields: [],
      jsonLdScripts: [{ textContent: '{broken json' }],
    });
    const brokenRes = scanDocumentForms({ doc: brokenDoc, url: 'not-a-valid-url' });
    assert.equal(brokenRes.ok, true);
    assert.equal(brokenRes.companyName, null);
    assert.equal(brokenRes.jobTitle, null);
    assert.equal(brokenRes.summary.total, 0);
  });
});

describe('Dynamic MutationObserver controller', () => {
  it('debounces relevant mutations, ignores irrelevant nodes, stops and restarts cleanly', () => {
    let detectCalls = 0;
    let disconnectCalls = 0;
    let observerCallback = null;
    const scheduled = [];

    class FakeMutationObserver {
      constructor(cb) {
        observerCallback = cb;
      }
      observe() {}
      disconnect() {
        disconnectCalls += 1;
      }
    }

    const observer = createFormObserver({
      onDetect: () => {
        detectCalls += 1;
      },
      MutationObserverImpl: FakeMutationObserver,
      debounceMs: 250,
      setTimeoutFn: (fn) => {
        scheduled.push(fn);
        return scheduled.length;
      },
      clearTimeoutFn: () => {},
    });

    const root = { nodeType: 1, tagName: 'BODY' };
    assert.equal(observer.start(root), true);
    assert.equal(observer.isActive(), true);

    // Irrelevant mutation (plain div with no inputs) should not schedule a scan.
    observerCallback([
      {
        type: 'childList',
        addedNodes: [{ nodeType: 1, tagName: 'DIV', querySelector: () => null }],
        removedNodes: [],
      },
    ]);
    assert.equal(scheduled.length, 0);

    // Burst of relevant mutations coalesces cleanly.
    const inputNode = { nodeType: 1, tagName: 'INPUT' };
    observerCallback([{ type: 'childList', addedNodes: [inputNode], removedNodes: [] }]);
    observerCallback([{ type: 'childList', addedNodes: [inputNode], removedNodes: [] }]);
    scheduled.at(-1)();
    assert.equal(detectCalls, 1);

    // Stop disconnects observer cleanly.
    observer.stop();
    assert.equal(observer.isActive(), false);
    assert.equal(disconnectCalls, 1);

    // Restart works properly.
    assert.equal(observer.start(root), true);
    assert.equal(observer.isActive(), true);
  });
});

describe('Website adapter registry & scorer', () => {
  it('routes known ATS domains to placeholder adapters and everything else to generic', () => {
    assert.equal(selectAdapterForUrl('https://boards.greenhouse.io/acme/jobs/1').id, 'greenhouse');
    assert.equal(selectAdapterForUrl('https://jobs.lever.co/acme/1').id, 'lever');
    assert.equal(selectAdapterForUrl('https://acme.myworkdayjobs.com/careers').id, 'workday');
    assert.equal(selectAdapterForUrl('https://example.com/careers/apply').id, 'generic');
  });

  it('returns low confidence for empty field lists', () => {
    const scored = scoreApplicationForm({ fields: [] });
    assert.equal(scored.isApplicationPage, false);
    assert.equal(scored.confidence, 0);
  });
});

describe('Content script injection helper (ensureContentScript)', () => {
  it('skips executeScript when content script responds to ping', async () => {
    let executed = false;
    const res = await ensureContentScript(7, {
      chromeApi: {
        tabs: { sendMessage: async () => ({ ok: true }) },
        scripting: {
          executeScript: async () => {
            executed = true;
          },
        },
      },
    });
    assert.deepEqual(res, { ok: true, via: 'already_injected' });
    assert.equal(executed, false);
  });

  it('injects content/contentScript.js directly via chrome.scripting when available', async () => {
    let capturedArgs = null;
    const res = await ensureContentScript(42, {
      chromeApi: {
        tabs: {
          sendMessage: async () => {
            throw new Error('Receiving end does not exist');
          },
        },
        scripting: {
          executeScript: async (args) => {
            capturedArgs = args;
          },
        },
      },
    });
    assert.deepEqual(res, { ok: true, via: 'popup_scripting' });
    assert.deepEqual(capturedArgs, {
      target: { tabId: 42 },
      files: [CONTENT_SCRIPT_FILE],
    });
  });

  it('falls back to background service worker when popup lacks chrome.scripting', async () => {
    let capturedMessage = null;
    const res = await ensureContentScript(15, {
      chromeApi: {
        tabs: {
          sendMessage: async () => {
            throw new Error('Receiving end does not exist');
          },
        },
        runtime: {
          sendMessage: async (msg) => {
            capturedMessage = msg;
            return { ok: true };
          },
          getManifest: () => ({ permissions: ['activeTab', 'scripting'] }),
        },
      },
    });
    assert.deepEqual(res, { ok: true, via: 'service_worker_scripting' });
    assert.equal(capturedMessage.tabId, 15);
  });

  it('reports missing scripting permission clearly when unavailable in both contexts', async () => {
    const res = await ensureContentScript(9, {
      chromeApi: {
        tabs: {
          sendMessage: async () => {
            throw new Error('Receiving end does not exist');
          },
        },
        runtime: {
          sendMessage: async () => undefined,
          getManifest: () => ({ permissions: ['activeTab', 'storage'] }),
        },
      },
    });
    assert.equal(res.ok, false);
    assert.equal(res.code, 'SCRIPTING_UNAVAILABLE');
    assert.match(res.error, /scripting/i);
    assert.match(res.error, /Reload/i);
  });
});
