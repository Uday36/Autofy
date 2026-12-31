import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

describe('Zero-budget production reliability safeguards', () => {
  it('deduplicates concurrent refresh-token rotations and uses cold-start-tolerant timeouts in api.js', () => {
    const apiSource = fs.readFileSync(path.join(extensionRoot, 'src/services/api.js'), 'utf8');

    assert.match(apiSource, /let\s+inFlightRefreshPromise\s*=\s*null;/);
    assert.match(apiSource, /function\s+refreshTokensSingleFlight\s*\(/);
    assert.match(apiSource, /return\s+refreshTokensSingleFlight\s*\(\s*session\.refreshToken\s*\)/);

    assert.match(apiSource, /const\s+REQUEST_TIMEOUT_MS\s*=\s*45000;/);
    assert.match(apiSource, /const\s+HEALTH_CHECK_TIMEOUT_MS\s*=\s*50000;/);
    assert.match(apiSource, /const\s+DOWNLOAD_TIMEOUT_MS\s*=\s*45000;/);
    assert.match(apiSource, /const\s+AI_REQUEST_TIMEOUT_MS\s*=\s*45000;/);

    // Friendly cold-start & network messages (no stale localhost-only wording).
    assert.match(apiSource, /Waking up Autofy backend/i);
    assert.match(apiSource, /Free hosting may be waking up/i);
    assert.doesNotMatch(apiSource, /Confirm the backend server is running/i);
  });

  it('scans contentScript.js, index.html, and CSS assets during release localhost verification', () => {
    const buildSource = fs.readFileSync(path.join(extensionRoot, 'scripts/build.js'), 'utf8');

    assert.match(buildSource, /path\.join\(distDir,\s*'manifest\.json'\)/);
    assert.match(buildSource, /path\.join\(distDir,\s*'index\.html'\)/);
    assert.match(buildSource, /path\.join\(distDir,\s*'background\/serviceWorker\.js'\)/);
    assert.match(buildSource, /path\.join\(distDir,\s*'content\/contentScript\.js'\)/);
    assert.match(buildSource, /name\.endsWith\('\.css'\)/);
  });
});
