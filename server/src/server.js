import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env, evaluateProductionReadiness } from './config/env.js';
import {
  startPersistentDiscoveryScheduler,
  stopPersistentDiscoveryScheduler,
} from './services/discovery/discoveryScheduler.js';
import { recoverInterruptedEmailOperations } from './services/emailOperationService.js';

async function startServer() {
  const readiness = evaluateProductionReadiness(env);
  for (const warning of readiness.warnings) {
    console.warn(`[config][warning] ${warning}`);
  }
  if (readiness.fatalErrors.length > 0) {
    for (const errMsg of readiness.fatalErrors) {
      console.error(`[config][fatal] ${errMsg}`);
    }
    throw new Error('Production configuration validation failed. Refusing to start.');
  }

  const app = createApp();
  await connectDatabase();
  recoverInterruptedEmailOperations().catch(() => {});
  startPersistentDiscoveryScheduler();

  const server = app.listen(env.port, () => {
    console.info(
      `[server] Autofy API listening on port ${env.port} (${env.nodeEnv})`
    );
    if (!env.isProduction) {
      console.info(`[server] Working directory: ${process.cwd()}`);
      console.info(`[server] Loaded env file: ${env.serverEnvPath}`);
    }
    console.info(`[server] Trust proxy: ${String(env.trustProxy)}`);
    console.info(`[server] Allowed CORS origins: ${env.clientOrigins.join(', ')}`);

    if (!env.isProduction) {
      if (!env.isTokenAuthConfigured) {
        console.warn(
          '[auth] ACCESS_TOKEN_SECRET / REFRESH_TOKEN_SECRET not configured. Auth token endpoints will return 503.'
        );
      }
      if (!env.isGoogleAuthConfigured) {
        console.warn(
          '[auth] Google OAuth not configured (missing GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, or GOOGLE_ALLOWED_REDIRECT_URIS).'
        );
      }
      if (!env.isEmailOtpConfigured) {
        console.warn(
          '[auth] Resend email OTP not configured (missing RESEND_API_KEY or EMAIL_FROM).'
        );
      }
    }
  });

  let shuttingDown = false;
  const handleShutdown = (reason, exitCode = 0) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    stopPersistentDiscoveryScheduler();
    console.info(`[server] Shutting down gracefully (reason: ${reason})...`);

    server.close(async () => {
      try {
        await disconnectDatabase();
        console.info('[server] Shutdown complete.');
        process.exit(exitCode);
      } catch {
        console.error('[server] Error while closing database connection.');
        process.exit(1);
      }
    });

    setTimeout(() => {
      console.error('[server] Forced shutdown after timeout.');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGINT', () => handleShutdown('SIGINT', 0));
  process.on('SIGTERM', () => handleShutdown('SIGTERM', 0));
  process.on('unhandledRejection', (reason) => {
    const errorName = reason instanceof Error ? reason.name : typeof reason;
    console.error(`[server] Unhandled promise rejection (${errorName}). Initiating graceful shutdown.`);
    handleShutdown('unhandledRejection', 1);
  });
  process.on('uncaughtException', (error) => {
    const errorName = error?.name || 'Error';
    console.error(`[server] Uncaught exception (${errorName}). Initiating graceful shutdown.`);
    handleShutdown('uncaughtException', 1);
  });
}

startServer().catch((error) => {
  console.error('[server] Fatal startup error:', error?.message || error);
  process.exit(1);
});
