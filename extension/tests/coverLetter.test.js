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

describe('Phase 11 cover letter API exports & secret hygiene', () => {
  it('exports cover letter functions alongside existing Phase 2-10 helpers', () => {
    const apiSource = fs.readFileSync(apiServicePath, 'utf8');
    const exportedFunctions = getNamedFunctionExports(apiSource);

    assert.equal(exportedFunctions.has('generateCoverLetter'), true);
    assert.equal(exportedFunctions.has('regenerateCoverLetter'), true);
    assert.equal(exportedFunctions.has('fetchCoverLetters'), true);
    assert.equal(exportedFunctions.has('fetchCoverLetterById'), true);
    assert.equal(exportedFunctions.has('updateCoverLetter'), true);
    assert.equal(exportedFunctions.has('downloadCoverLetterPdf'), true);
    assert.equal(exportedFunctions.has('deleteCoverLetter'), true);

    // Regression: existing exports preserved.
    assert.equal(exportedFunctions.has('generateOptimizedResume'), true);
    assert.equal(exportedFunctions.has('analyzeJobDescription'), true);
    assert.equal(exportedFunctions.has('downloadResumeFile'), true);
  });

  it('never references backend AI or OAuth secrets inside CoverLetterPanel', () => {
    const panelPath = path.resolve(
      extensionSrcDir,
      'popup/components/assistant/CoverLetterPanel.jsx'
    );
    const content = fs.readFileSync(panelPath, 'utf8');
    assert.equal(/GEMINI_API_KEY|GOOGLE_CLIENT_SECRET|RESEND_API_KEY/.test(content), false);
  });
});
