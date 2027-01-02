import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { selectAdapterForUrl } from '../src/content/adapters/index.js';
import { MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import { createAutofillController } from '../src/content/autofill/autofillController.js';
import { applyValueToElement, highlightFieldElement } from '../src/content/autofill/fieldFiller.js';
import { buildAutofillPlan } from '../src/content/autofill/fieldMatcher.js';
import { detectValidationError, verifyFilledElement } from '../src/content/autofill/fillVerifier.js';
import { resolveFieldLabel } from '../src/content/engine/labelResolver.js';
import { createFormObserver } from '../src/content/engine/observerManager.js';
import { scanDocumentForms } from '../src/content/engine/scanner.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

function makeStubInput({
  tag = 'INPUT',
  type = 'text',
  id = '',
  name = '',
  value = '',
  attrs = {},
  parentElement = null,
  previousElementSibling = null,
  validity = null,
} = {}) {
  const attrMap = { type, id, name, ...attrs };
  return {
    nodeType: 1,
    tagName: tag,
    type,
    id,
    name,
    value,
    validity,
    validationMessage: '',
    hidden: false,
    disabled: false,
    readOnly: false,
    required: false,
    style: {},
    parentElement,
    previousElementSibling,
    nextElementSibling: null,
    children: [],
    getAttribute(k) {
      return Object.prototype.hasOwnProperty.call(attrMap, k) ? attrMap[k] : null;
    },
    setAttribute(k, v) {
      attrMap[k] = String(v);
    },
    removeAttribute(k) {
      delete attrMap[k];
    },
    hasAttribute(k) {
      return Object.prototype.hasOwnProperty.call(attrMap, k) && attrMap[k] !== undefined && attrMap[k] !== '';
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    dispatchEvent() {
      return true;
    },
  };
}

describe('Advanced label resolution & ARIA descriptions', () => {
  it('captures aria-describedby hints and nested label elements inside wrapper divs', () => {
    const labelNode = {
      tagName: 'LABEL',
      textContent: 'LinkedIn Profile *',
    };
    const wrapper = {
      tagName: 'DIV',
      textContent: 'LinkedIn Profile *',
      querySelector(sel) {
        return sel === 'label' ? labelNode : null;
      },
    };
    const input = makeStubInput({
      id: 'li_url',
      type: 'url',
      attrs: { 'aria-describedby': 'li_hint' },
      previousElementSibling: wrapper,
    });
    const doc = {
      getElementById(id) {
        if (id === 'li_hint') return { textContent: 'Include full https://linkedin.com/in/ URL' };
        return null;
      },
      querySelector() {
        return null;
      },
    };

    const resolved = resolveFieldLabel(input, doc);
    assert.equal(resolved.label, 'LinkedIn Profile');
    assert.equal(resolved.method, 'nearby_text');
    assert.match(resolved.description, /linkedin\.com\/in\//i);
  });
});

describe('HTML autocomplete matching, weak-keyword guard & sensitive blocking', () => {
  const profile = {
    personal: {
      fullName: 'Jane Doe',
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      phone: '+15551234567',
      location: 'Seattle, WA, USA',
    },
    links: { linkedin: 'linkedin.com/in/janedoe' },
  };

  it('matches official autocomplete tokens and blocks sensitive autocomplete tokens', () => {
    const plan = buildAutofillPlan({
      profile,
      fields: [
        { id: 'id:f1', label: 'Given', type: 'text', autocomplete: 'given-name' },
        { id: 'id:f2', label: 'Locality', type: 'text', autocomplete: 'shipping address-level2' },
        { id: 'id:f3', label: 'Birth', type: 'date', autocomplete: 'bday' },
        { id: 'id:f4', label: 'Field', type: 'text', name: '' },
        { id: 'id:f5', label: 'Other', type: 'text', name: '' },
      ],
    });

    const byId = Object.fromEntries(plan.map((p) => [p.fieldId, p]));
    assert.equal(byId['id:f1'].status, MATCH_STATUS.READY);
    assert.equal(byId['id:f1'].proposedValue, 'Jane');
    assert.equal(byId['id:f2'].status, MATCH_STATUS.READY);
    assert.equal(byId['id:f2'].proposedValue, 'Seattle');
    assert.equal(byId['id:f3'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:f4'].status, MATCH_STATUS.SKIPPED);
    assert.equal(byId['id:f5'].status, MATCH_STATUS.SKIPPED);
  });
});

describe('Date normalization, URL normalization & highlight observer loop guard', () => {
  it('accepts strict ISO dates, rejects ambiguous date formats, and normalizes bare URLs', () => {
    const dateEl = makeStubInput({ type: 'date' });
    assert.equal(applyValueToElement(dateEl, '01/02/2025').applied, false);
    assert.equal(applyValueToElement(dateEl, '01/02/2025').manualRequired, true);
    const okDate = applyValueToElement(dateEl, '2025-06-15T00:00:00Z');
    assert.equal(okDate.applied, true);
    assert.equal(okDate.expectedValue, '2025-06-15');

    const urlEl = makeStubInput({ type: 'url' });
    const okUrl = applyValueToElement(urlEl, 'linkedin.com/in/janedoe');
    assert.equal(okUrl.applied, true);
    assert.equal(okUrl.expectedValue, 'https://linkedin.com/in/janedoe');
  });

  it('ignores style mutations caused by Autofy Find highlight', () => {
    const el = makeStubInput({ type: 'text' });
    highlightFieldElement(el);
    assert.equal(el.getAttribute('data-autofy-highlight'), '1');

    let observerCallback = null;
    let detections = 0;
    class FakeObserver {
      constructor(cb) {
        observerCallback = cb;
      }
      observe() {}
      disconnect() {}
    }

    const obs = createFormObserver({
      onDetect: () => {
        detections += 1;
      },
      MutationObserverImpl: FakeObserver,
      debounceMs: 0,
      setTimeoutFn: (fn) => {
        fn();
        return 1;
      },
      clearTimeoutFn: () => {},
    });
    obs.start(el);
    observerCallback([{ type: 'attributes', attributeName: 'style', target: el }]);
    assert.equal(detections, 0);
    obs.stop();
  });
});

describe('Validation error detection & bounded single retry', () => {
  it('fails verification when aria-invalid="true" or validity.valid === false even if value matches', async () => {
    const ariaInvalidEl = makeStubInput({
      value: 'abc',
      attrs: { 'aria-invalid': 'true' },
    });
    ariaInvalidEl.validationMessage = 'Invalid email format';
    assert.equal(detectValidationError(ariaInvalidEl), 'Invalid email format');

    const res1 = await verifyFilledElement(ariaInvalidEl, 'abc', {
      settleMs: 0,
      confirmDelayMs: 0,
    });
    assert.equal(res1.verified, false);
    assert.equal(res1.validationError, true);

    const nativeInvalidEl = makeStubInput({
      value: '123',
      validity: { valid: false },
    });
    nativeInvalidEl.validationMessage = 'Too short';
    const res2 = await verifyFilledElement(nativeInvalidEl, '123', {
      settleMs: 0,
      confirmDelayMs: 0,
    });
    assert.equal(res2.verified, false);
    assert.equal(res2.validationError, true);
  });

  it('retries once on immediate silent clear, succeeds on retry, and never retries validation errors', async () => {
    // Silent clear on first write -> stays on second write.
    let writes = 0;
    const hydrationEl = makeStubInput({ id: 'first', name: 'first', type: 'text' });
    let backing = '';
    Object.defineProperty(hydrationEl, 'value', {
      get: () => backing,
      set: (v) => {
        writes += 1;
        backing = writes === 1 ? '' : v;
      },
    });

    const controller = createAutofillController({
      doc: { getElementById: () => hydrationEl, querySelector: () => null },
      resolveElement: () => hydrationEl,
      settleMs: 0,
      confirmDelayMs: 0,
    });

    const res = await controller.execute([
      {
        fieldId: 'id:first',
        label: 'Unlabeled field',
        expectedType: 'text',
        expectedName: 'first',
        approved: true,
        value: 'Jane',
      },
    ]);
    assert.equal(writes, 2);
    assert.equal(res.summary.filled, 1);

    // Validation error must NOT be retried (only 1 write).
    let badWrites = 0;
    let badBacking = '';
    const invalidEl = makeStubInput({ id: 'email', name: 'email', type: 'email', attrs: { 'aria-invalid': 'true' } });
    Object.defineProperty(invalidEl, 'value', {
      get: () => badBacking,
      set: (v) => {
        badWrites += 1;
        badBacking = v;
      },
    });
    const controller2 = createAutofillController({
      doc: { getElementById: () => invalidEl, querySelector: () => null },
      resolveElement: () => invalidEl,
      settleMs: 0,
      confirmDelayMs: 0,
    });
    const resBad = await controller2.execute([
      {
        fieldId: 'id:email',
        label: 'Unlabeled field',
        expectedType: 'email',
        expectedName: 'email',
        approved: true,
        value: 'rejected@invalid-domain.example',
      },
    ]);
    assert.equal(badWrites, 1);
    assert.equal(resBad.summary.failedVerification, 1);
  });
});

describe('ATS adapter recognition, AI draft cache & O(1) scan benchmark', () => {
  it('recognizes extended Workday/Apna hosts and exposes honest atsHints metadata', () => {
    const wd = selectAdapterForUrl('https://company.myworkdaysite.com/recruiting/acme/job/1');
    assert.equal(wd.id, 'workday');
    assert.equal(wd.genericVerified, true);
    assert.equal(wd.adapterVerified, false);
    assert.equal(wd.atsHints.multiStep, true);

    const apna = selectAdapterForUrl('https://jobs.apna.co/apply/123');
    assert.equal(apna.id, 'workable');
    assert.equal(apna.atsHints.phoneCountryDialog, true);

    const gh = selectAdapterForUrl('https://job-boards.greenhouse.io/acme/jobs/123');
    assert.equal(gh.id, 'greenhouse');
    assert.equal(gh.atsHints.adjacentCountryCombobox, true);

    const fillSrc = fs.readFileSync(path.join(extensionRoot, 'src/popup/components/fill/FillScreen.jsx'), 'utf8');
    assert.match(fillSrc, /aiDraftCacheRef/);
  });

  it('scans a 200-field repeating Workday-style form rapidly using O(1) seenById map', () => {
    const inputs = [];
    for (let i = 0; i < 200; i += 1) {
      const heading = { tagName: 'H3', textContent: `Experience ${Math.floor(i / 4) + 1}` };
      inputs.push(
        makeStubInput({
          id: `field_${i % 4}`,
          name: `exp_field_${i % 4}`,
          type: 'text',
          attrs: { 'aria-label': `Job Title ${i % 4}`, autocomplete: i % 4 === 0 ? 'organization-title' : '' },
          previousElementSibling: heading,
        })
      );
    }

    const doc = {
      querySelectorAll(sel) {
        if (sel === 'input, textarea, select') return inputs;
        return [];
      },
      querySelector() {
        return null;
      },
      getElementById() {
        return null;
      },
    };

    const start = performance.now();
    const res = scanDocumentForms({ doc, url: 'https://acme.wd3.myworkdayjobs.com/careers/apply' });
    const elapsedMs = performance.now() - start;

    assert.equal(res.ok, true);
    assert.ok(res.fields.length >= 4);
    assert.ok(elapsedMs < 500, `Expected <500ms scan on 200 fields, got ${elapsedMs.toFixed(2)}ms`);
    console.info(`[perf] 200-field Workday-style scan completed in ${elapsedMs.toFixed(2)} ms`);
  });
});
