import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  assertNoLocalhostInReleaseArtifacts,
  isReleaseBuildEnabled,
} from '../scripts/buildHelpers.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(currentDir, '../..');

describe('Priority 10 — Release artifact localhost guard & deployment config', () => {
  it('enables release mode via --release CLI flag or AUTOFY_RELEASE_BUILD=1', () => {
    assert.equal(isReleaseBuildEnabled('0', ['--release']), true);
    assert.equal(isReleaseBuildEnabled('1', []), true);
    assert.equal(isReleaseBuildEnabled('', []), false);
  });

  it('rejects any localhost or loopback URL inside release build artifacts', () => {
    assert.throws(
      () =>
        assertNoLocalhostInReleaseArtifacts([
          { name: 'dist/assets/index.js', content: 'const api="http://localhost:5000";' },
        ]),
      /localhost/i
    );
    assert.throws(
      () =>
        assertNoLocalhostInReleaseArtifacts([
          { name: 'dist/manifest.json', content: '{"host_permissions":["https://127.0.0.1:5000/*"]}' },
        ]),
      /127\.0\.0\.1/i
    );
    assert.throws(
      () =>
        assertNoLocalhostInReleaseArtifacts([
          { name: 'dist/background/serviceWorker.js', content: 'fetch("http://[::1]:5000/api")' },
        ]),
      /\[::1\]/i
    );
    assert.equal(
      assertNoLocalhostInReleaseArtifacts([
        { name: 'dist/assets/index.js', content: 'const api="https://autofy-api.onrender.com";' },
        { name: 'dist/manifest.json', content: '{"host_permissions":["https://autofy-api.onrender.com/*"]}' },
      ]),
      true
    );
  });

  it('prepares render.yaml safely without secrets or localhost origins', () => {
    const renderYaml = fs.readFileSync(path.join(repoRoot, 'render.yaml'), 'utf8');
    assert.match(renderYaml, /plan:\s*free/);
    assert.match(renderYaml, /buildCommand:\s*npm ci --prefix server --omit=dev/);
    assert.doesNotMatch(renderYaml, /^\s*rootDir\s*:/m);
    assert.match(renderYaml, /startCommand:\s*npm run start --prefix server/);
    assert.match(renderYaml, /healthCheckPath:\s*\/api\/health\/ready/);
    assert.match(renderYaml, /key:\s*NODE_ENV\s*\r?\n\s*value:\s*production/);
    assert.match(renderYaml, /key:\s*TRUST_PROXY\s*\r?\n\s*value:\s*1/);
    assert.match(renderYaml, /key:\s*RESUME_STORAGE_PROVIDER\s*\r?\n\s*value:\s*gridfs/);
    assert.doesNotMatch(renderYaml, /http:\/\/localhost|127\.0\.0\.1|mongodb\+srv:\/\/|AIza|re_[A-Za-z0-9]/);

    // Confirm extension release script exists in root package.json.
    const rootPkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
    assert.equal(rootPkg.scripts['build:extension:release'], 'node extension/scripts/build.js --release');

    // Confirm core backend API routes remain mounted.
    const routesIndex = fs.readFileSync(path.join(repoRoot, 'server/src/routes/index.js'), 'utf8');
    for (const mount of [
      '/health',
      '/auth',
      '/resumes',
      '/profile',
      '/job-analysis',
      '/optimized-resumes',
      '/cover-letters',
      '/application-answers',
      '/answer-memory',
      '/account',
    ]) {
      assert.ok(routesIndex.includes(`'${mount}'`), `Expected route mount ${mount}`);
    }
  });
});
