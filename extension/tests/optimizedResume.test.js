import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionSrcDir = path.resolve(currentDir, '../src');
const apiServicePath = path.resolve(extensionSrcDir, 'services/api.js');

function getNamedFunctionExports(source) {
  const exports = new Set();
  const regex = /^export\s+(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/gm;
  let match;
  while ((match = regex.exec(source)) !== null) {
    exports.add(match[1]);
  }
  return exports;
}

describe('Phase 10 extension API exports & secret hygiene', () => {
  it('exports optimized resume functions alongside existing Phase 2-9 helpers', () => {
    // Parse exports statically so Node tests do not evaluate Vite-only import.meta.env in config/env.js.
    const apiSource = fs.readFileSync(apiServicePath, 'utf8');
    const exportedFunctions = getNamedFunctionExports(apiSource);

    assert.equal(exportedFunctions.has('generateOptimizedResume'), true);
    assert.equal(exportedFunctions.has('fetchOptimizedResumes'), true);
    assert.equal(exportedFunctions.has('fetchOptimizedResumeById'), true);
    assert.equal(exportedFunctions.has('updateOptimizedResume'), true);
    assert.equal(exportedFunctions.has('downloadOptimizedResumePdf'), true);
    assert.equal(exportedFunctions.has('deleteOptimizedResume'), true);

    // Regression: existing exports preserved.
    assert.equal(exportedFunctions.has('downloadResumeFile'), true);
    assert.equal(exportedFunctions.has('analyzeJobDescription'), true);
    assert.equal(exportedFunctions.has('fetchProfile'), true);
  });

  it('never references GEMINI_API_KEY or GOOGLE_CLIENT_SECRET in extension source code', () => {
    const stack = [extensionSrcDir];
    while (stack.length > 0) {
      const dir = stack.pop();
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
        } else if (/\.(js|jsx)$/.test(entry.name)) {
          const content = fs.readFileSync(full, 'utf8');
          assert.equal(
            /GEMINI_API_KEY|GOOGLE_CLIENT_SECRET|RESEND_API_KEY/.test(content),
            false,
            `Forbidden backend secret reference found in ${entry.name}`
          );
        }
      }
    }
  });
});
