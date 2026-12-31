import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(currentDir, '..');

describe('Per-service rate limit separation & Retry-After metadata', () => {
  it('separates job discovery, task sync, and AI reasoning limiters from applicationAnswerLimiter', async () => {
    const jobRoutes = await fs.readFile(path.join(serverRoot, 'src/routes/jobDiscoveryRoutes.js'), 'utf8');
    const agentRoutes = await fs.readFile(path.join(serverRoot, 'src/routes/agentRoutes.js'), 'utf8');
    const limiterSrc = await fs.readFile(path.join(serverRoot, 'src/middleware/rateLimiter.js'), 'utf8');

    assert.match(jobRoutes, /jobDiscoveryLimiter/);
    assert.doesNotMatch(jobRoutes, /applicationAnswerLimiter/);
    assert.match(agentRoutes, /agentReasonLimiter/);
    assert.match(agentRoutes, /agentTaskLimiter/);
    assert.doesNotMatch(agentRoutes, /applicationAnswerLimiter/);

    assert.match(limiterSrc, /res\.set\('Retry-After'/);
    assert.match(limiterSrc, /JOB_DISCOVERY_RATE_LIMITED/);
    assert.match(limiterSrc, /AUTO_APPLY_TASK_RATE_LIMITED/);
    assert.match(limiterSrc, /AI_REASON_RATE_LIMITED/);
    assert.match(limiterSrc, /API_RATE_LIMITED/);
    // Security limiters remain intact
    assert.match(limiterSrc, /otpSendEmailLimiter/);
    assert.match(limiterSrc, /otpVerifyIpLimiter/);
    assert.match(limiterSrc, /authGeneralLimiter/);
  });
});
