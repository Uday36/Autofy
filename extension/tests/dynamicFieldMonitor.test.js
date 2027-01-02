import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FILL_OUTCOME } from '../src/content/autofill/autofillConstants.js';
import { createDynamicFieldMonitor } from '../src/content/autofill/dynamicFieldMonitor.js';

function createFakeEl({ tagName = 'INPUT', type = 'text', id = '', name = '', value = '', checked = false, label = '' }) {
  const attrs = new Map();
  if (id) attrs.set('id', id);
  if (name) attrs.set('name', name);
  if (type) attrs.set('type', type);
  if (label) attrs.set('aria-label', label);

  return {
    nodeType: 1,
    tagName,
    type,
    id,
    name,
    value,
    checked,
    isConnected: true,
    disabled: false,
    readOnly: false,
    hidden: false,
    style: {},
    options: tagName === 'SELECT'
      ? [
          { value: 'yes', textContent: 'Yes', disabled: false },
          { value: 'no', textContent: 'No', disabled: false },
        ]
      : undefined,
    getAttribute: (k) => attrs.get(k) ?? null,
    hasAttribute: (k) => attrs.has(k),
    setAttribute: (k, v) => attrs.set(k, String(v)),
    dispatchEvent: () => true,
  };
}

function createFakeDoc(elementsById) {
  const listeners = new Map();
  return {
    activeElement: null,
    body: { nodeType: 1 },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    emit(type, target) {
      for (const fn of listeners.get(type) || []) {
        fn({ type, target, isTrusted: true });
      }
    },
    getElementById: (id) => elementsById[id] || null,
    querySelector: () => null,
    querySelectorAll: () => [],
  };
}

describe('Dynamic Field Monitor — refill on clear, preserve user edits, stop & loop guard', () => {
  it('refills cleared text/email fields, preserves manual non-empty edits and choice changes, and stops on Stop Here', async () => {
    const nameEl = createFakeEl({ id: 'name', name: 'fullName', type: 'text', value: 'Jane Doe', label: 'Full Name' });
    const emailEl = createFakeEl({ id: 'email', name: 'email', type: 'email', value: 'jane@example.com', label: 'Email' });
    const relocEl = createFakeEl({ tagName: 'SELECT', type: 'select-one', id: 'reloc', name: 'reloc', value: 'yes', label: 'Willing to relocate' });
    const doc = createFakeDoc({ name: nameEl, email: emailEl, reloc: relocEl });

    let clock = 1000;
    const monitor = createDynamicFieldMonitor({
      doc,
      resolveElement: (fieldId) => doc.getElementById(fieldId.replace(/^id:/, '')),
      MutationObserverImpl: null,
      refillDebounceMs: 0,
      minRefillCooldownMs: 0,
      maxRefillsPerField: 2,
      nowFn: () => (clock += 100),
      setTimeoutFn: (fn) => {
        fn();
        return 1;
      },
      clearTimeoutFn: () => {},
    });

    monitor.start({
      items: [
        { fieldId: 'id:name', label: 'Full Name', expectedType: 'text', value: 'Jane Doe', approved: true },
        { fieldId: 'id:email', label: 'Email', expectedType: 'email', value: 'jane@example.com', approved: true },
        { fieldId: 'id:reloc', label: 'Willing to relocate', expectedType: 'select', value: 'yes', approved: true },
      ],
      results: [
        { fieldId: 'id:name', outcome: FILL_OUTCOME.FILLED, verified: true },
        { fieldId: 'id:email', outcome: FILL_OUTCOME.FILLED, verified: true },
        { fieldId: 'id:reloc', outcome: FILL_OUTCOME.FILLED, verified: true },
      ],
    });

    // 1. Clearing Autofy-filled text field triggers automatic refill
    nameEl.value = '';
    doc.emit('input', nameEl);
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(nameEl.value, 'Jane Doe');

    // 2. Clearing Autofy-filled email field triggers automatic refill
    emailEl.value = '';
    doc.emit('input', emailEl);
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(emailEl.value, 'jane@example.com');

    // 3. Manual non-empty edit is preserved and NOT overwritten (even on later blur!)
    nameEl.value = 'Jane Custom';
    doc.emit('input', nameEl);
    doc.emit('blur', nameEl);
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(nameEl.value, 'Jane Custom');

    // 4. Manual dropdown change is preserved and NOT overridden!
    relocEl.value = 'no';
    doc.emit('change', relocEl);
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(relocEl.value, 'no');

    // 5. Max refill cap prevents infinite loops on email (1 already used + 1 more allowed = 2 max)
    emailEl.value = '';
    doc.emit('input', emailEl);
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(emailEl.value, 'jane@example.com');
    emailEl.value = '';
    doc.emit('input', emailEl);
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(emailEl.value, '', 'Must stop refilling after maxRefillsPerField is reached');

    // 6. Stop Here stops monitoring immediately and sets stoppedByUser=true
    monitor.stop({ byUser: true });
    assert.equal(monitor.isActive(), false);
    assert.equal(monitor.isStoppedByUser(), true);
  });

  it('detects and fills dynamically added fields safely without touching user-edited fields', async () => {
    const cityEl = createFakeEl({ id: 'city', name: 'city', type: 'text', value: '', label: 'City' });
    const doc = createFakeDoc({ city: cityEl });

    const monitor = createDynamicFieldMonitor({
      doc,
      resolveElement: (fieldId) => doc.getElementById(fieldId.replace(/^id:/, '')),
      MutationObserverImpl: null,
      scanFn: () => ({
        fields: [
          {
            id: 'id:city',
            label: 'City',
            name: 'city',
            type: 'text',
            category: 'city',
            currentValue: cityEl.value,
            editable: true,
          },
        ],
      }),
    });

    monitor.start({
      items: [],
      results: [],
      monitorContext: {
        profile: { personal: { location: 'Bhopal, Madhya Pradesh, India' } },
        answerMemories: [],
        personalLibrary: null,
        jobContext: {},
        hasUploadedResume: false,
      },
    });

    const addedCount = await monitor.__runDynamicScanNow();
    assert.equal(addedCount, 1);
    assert.equal(cityEl.value, 'Bhopal');
    monitor.stop({ byUser: true });
  });
});
