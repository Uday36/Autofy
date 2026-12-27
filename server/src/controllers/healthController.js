import { HEALTH_STATUS } from '../../../shared/constants.js';
import { getDatabaseHealth } from '../config/db.js';
import { env } from '../config/env.js';

export function getHealthStatus(_req, res) {
  const database = getDatabaseHealth();
  const overallStatus = database.connected ? HEALTH_STATUS.OK : HEALTH_STATUS.DEGRADED;

  res.status(200).json({
    status: overallStatus,
    backend: 'online',
    database,
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
}

export function getLivenessStatus(_req, res) {
  res.status(200).json({
    status: HEALTH_STATUS.OK,
    check: 'live',
    timestamp: new Date().toISOString(),
  });
}

export function getReadinessStatus(_req, res) {
  const database = getDatabaseHealth();
  const ready = Boolean(database.connected);

  res.status(ready ? 200 : 503).json({
    status: ready ? HEALTH_STATUS.OK : HEALTH_STATUS.DEGRADED,
    check: 'ready',
    database,
    timestamp: new Date().toISOString(),
  });
}
