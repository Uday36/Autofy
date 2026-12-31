import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { getHealthStatus, getReadinessStatus } from '../src/controllers/healthController.js';
import { getCurrentResume } from '../src/services/resumeService.js';

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('Production Independence — Storage health, legacy resume detection & cron auth', () => {
  it('exposes safe storage provider status on health and readiness endpoints without secrets or paths', () => {
    const res1 = mockRes();
    getHealthStatus({}, res1);
    assert.equal(res1.statusCode, 200);
    assert.ok(res1.body.storage);
    assert.ok(['gridfs', 'r2', 'local'].includes(res1.body.storage.provider));
    assert.equal(res1.body.storage.configured, true);
    assert.equal(JSON.stringify(res1.body).includes('storage/resumes'), false);

    const res2 = mockRes();
    getReadinessStatus({}, res2);
    assert.ok(res2.body.storage);
    assert.equal(res2.body.storage.provider, res1.body.storage.provider);
  });

  it('reports storageProvider and storageAvailableInProd cleanly without leaking storedFileKey', async () => {
    const origReady = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      const userId = '507f1f77bcf86cd799439011';
      const localRes = await getCurrentResume(
        { userId },
        {
          config: { isProduction: true },
          ResumeModel: {
            findOne: () => ({
              select: () => ({
                lean: async () => ({
                  _id: 'r1',
                  originalFileName: 'old.pdf',
                  storedFileKey: `${userId}/123e4567-e89b-12d3-a456-426614174000.pdf`,
                  mimeType: 'application/pdf',
                  fileExtension: 'pdf',
                  fileSizeBytes: 1234,
                  parsingStatus: 'parsed',
                }),
              }),
            }),
          },
        }
      );
      assert.equal(localRes.resume.storageProvider, 'local');
      assert.equal(localRes.resume.storageAvailableInProd, false);
      assert.equal(localRes.resume.storedFileKey, undefined);
      assert.match(localRes.resume.storageWarning, /MongoDB GridFS/i);

      const gfsRes = await getCurrentResume(
        { userId },
        {
          config: { isProduction: true },
          ResumeModel: {
            findOne: () => ({
              select: () => ({
                lean: async () => ({
                  _id: 'r2',
                  originalFileName: 'cloud.pdf',
                  storedFileKey: `gridfs:${userId}/123e4567-e89b-12d3-a456-426614174000.pdf`,
                  mimeType: 'application/pdf',
                  fileExtension: 'pdf',
                  fileSizeBytes: 5678,
                  parsingStatus: 'parsed',
                }),
              }),
            }),
          },
        }
      );
      assert.equal(gfsRes.resume.storageProvider, 'gridfs');
      assert.equal(gfsRes.resume.storageAvailableInProd, true);
      assert.equal(gfsRes.resume.storedFileKey, undefined);
      assert.equal(gfsRes.resume.storageWarning, undefined);
    } finally {
      if (origReady) {
        Object.defineProperty(mongoose.connection, 'readyState', origReady);
      } else {
        delete mongoose.connection.readyState;
      }
    }
  });

  it('protects POST /api/jobs/scheduler/tick with timing-safe x-internal-key while rejecting unauthenticated or wrong keys', async () => {
    const prevKey = process.env.DISCOVERY_INTERNAL_KEY;
    process.env.DISCOVERY_INTERNAL_KEY = 'test-cron-secret-value-123456';
    const app = createApp();
    const server = await new Promise((resolve) => {
      const srv = app.listen(0, () => resolve(srv));
    });
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const noAuth = await fetch(`${base}/api/jobs/scheduler/tick`, { method: 'POST' });
      assert.equal(noAuth.status, 401);

      const badKey = await fetch(`${base}/api/jobs/scheduler/tick`, {
        method: 'POST',
        headers: { 'x-internal-key': 'wrong-secret' },
      });
      assert.equal(badKey.status, 401);

      // Valid internal key bypasses JWT middleware and reaches the controller
      // (returns 503 when MongoDB is disconnected in unit tests, never 401/403).
      const validKey = await fetch(`${base}/api/jobs/scheduler/tick`, {
        method: 'POST',
        headers: { 'x-internal-key': 'test-cron-secret-value-123456' },
      });
      assert.equal(validKey.status, 503);
    } finally {
      if (prevKey === undefined) delete process.env.DISCOVERY_INTERNAL_KEY;
      else process.env.DISCOVERY_INTERNAL_KEY = prevKey;
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
