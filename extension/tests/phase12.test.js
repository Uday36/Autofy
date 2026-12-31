import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { scanDocumentForms } from '../src/content/engine/scanner.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');
const extensionSrcDir = path.resolve(extensionRoot, 'src');

describe('Phase 12 website compatibility & unsupported fields', () => {
  it('reports visible custom ARIA comboboxes and contenteditable editors as unsupported without adding them to fields', () => {
    const combobox = {
      nodeType: 1,
      tagName: 'DIV',
      hidden: false,
      style: {},
      parentElement: null,
      textContent: '',
      getAttribute(name) {
        if (name === 'role') return 'combobox';
        if (name === 'aria-label') return 'Office Location';
        return null;
      },
      hasAttribute() {
        return false;
      },
      querySelector() {
        return null;
      },
    };
    const richEditor = {
      nodeType: 1,
      tagName: 'DIV',
      hidden: false,
      style: {},
      parentElement: null,
      textContent: '',
      getAttribute(name) {
        if (name === 'contenteditable') return 'true';
        if (name === 'aria-label') return 'Additional Notes';
        return null;
      },
      hasAttribute() {
        return false;
      },
      querySelector() {
        return null;
      },
    };
    const nativeInput = {
      nodeType: 1,
      tagName: 'INPUT',
      type: 'email',
      value: '',
      hidden: false,
      disabled: false,
      readOnly: false,
      required: true,
      style: {},
      parentElement: null,
      getAttribute(name) {
        if (name === 'id') return 'email';
        if (name === 'type') return 'email';
        if (name === 'aria-label') return 'Email';
        return null;
      },
      hasAttribute(name) {
        return name === 'required';
      },
      querySelector() {
        return null;
      },
    };

    const doc = {
      querySelectorAll(sel) {
        if (sel === 'input, textarea, select') return [nativeInput];
        if (sel.includes('[role="combobox"]') && sel.includes('[contenteditable="true"]')) {
          return [combobox, richEditor];
        }
        return [];
      },
      querySelector() {
        return null;
      },
      getElementById() {
        return null;
      },
    };

    const res = scanDocumentForms({ doc, url: 'https://boards.greenhouse.io/acme/jobs/1' });
    assert.equal(res.ok, true);
    assert.equal(res.summary.total, 1);
    assert.equal(res.unsupportedFields.length, 2);
    assert.equal(res.unsupportedFields[0].role, 'combobox');
    assert.match(res.unsupportedFields[0].reason, /dropdown/i);
    assert.equal(res.unsupportedFields[1].role, 'contenteditable');
    assert.match(res.unsupportedFields[1].reason, /rich-text/i);
  });
});

describe('Phase 12 Manifest V3 least-privilege, secret hygiene & exports', () => {
  it('maintains minimal MV3 permissions with no <all_urls> or persistent content scripts', () => {
    const manifestPath = path.resolve(extensionRoot, 'public/manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    assert.equal(manifest.manifest_version, 3);
    assert.deepEqual(manifest.permissions.slice().sort(), [
      'activeTab',
      'alarms',
      'identity',
      'scripting',
      'sidePanel',
      'storage',
    ]);
    assert.equal(manifest.side_panel?.default_path, 'index.html?view=sidepanel');
    assert.equal(
      (manifest.host_permissions || []).some((p) => p.includes('<all_urls>') || p === '*://*/*'),
      false
    );
    assert.equal(Boolean(manifest.content_scripts), false);
  });

  it('contains no backend secret references or unsafe eval calls in extension src', () => {
    const secretPattern =
      /GEMINI_API_KEY|GOOGLE_CLIENT_SECRET|RESEND_API_KEY|ACCESS_TOKEN_SECRET|REFRESH_TOKEN_SECRET|MONGODB_URI/;
    const unsafePattern = /\beval\s*\(|new\s+Function\s*\(/;

    const stack = [extensionSrcDir];
    while (stack.length > 0) {
      const dir = stack.pop();
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
        } else if (/\.(js|jsx)$/.test(entry.name)) {
          const content = fs.readFileSync(full, 'utf8');
          assert.equal(secretPattern.test(content), false, `Secret reference in ${entry.name}`);
          assert.equal(unsafePattern.test(content), false, `Unsafe code execution in ${entry.name}`);
        }
      }
    }
  });

  it('exports account data export and deletion helpers statically in api.js', () => {
    const apiSource = fs.readFileSync(path.resolve(extensionSrcDir, 'services/api.js'), 'utf8');
    assert.equal(/^export\s+(?:async\s+)?function\s+exportUserData\s*\(/m.test(apiSource), true);
    assert.equal(/^export\s+(?:async\s+)?function\s+deleteUserAccount\s*\(/m.test(apiSource), true);
  });
});
