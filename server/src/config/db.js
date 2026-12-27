import mongoose from 'mongoose';
import { DB_STATUS } from '../../../shared/constants.js';
import { env } from './env.js';

const READY_STATE_MAP = Object.freeze({
  0: DB_STATUS.DISCONNECTED,
  1: DB_STATUS.CONNECTED,
  2: DB_STATUS.CONNECTING,
  3: DB_STATUS.DISCONNECTING,
});

function sanitizeErrorMessage(message) {
  if (typeof message !== 'string' || message.trim() === '') {
    return 'Unknown database connection error.';
  }
  return message.replace(/mongodb(\+srv)?:\/\/\S+/gi, '[REDACTED_MONGODB_URI]');
}

let listenersRegistered = false;

function registerConnectionListeners() {
  if (listenersRegistered) {
    return;
  }
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    console.info('[db] MongoDB connection established.');
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected.');
  });

  mongoose.connection.on('error', (error) => {
    console.error('[db] MongoDB connection error:', sanitizeErrorMessage(error?.message));
  });
}

const DEFAULT_SERVER_SELECTION_TIMEOUT_MS = 15000;
const DEFAULT_CONNECT_RETRIES = 1;
const DEFAULT_CONNECT_RETRY_DELAY_MS = 1500;

export async function connectDatabase({
  config = env,
  connectFn = (uri, options) => mongoose.connect(uri, options),
  getReadyState = () => mongoose.connection.readyState,
  sleepFn = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  serverSelectionTimeoutMS = DEFAULT_SERVER_SELECTION_TIMEOUT_MS,
  maxRetries = DEFAULT_CONNECT_RETRIES,
  retryDelayMs = DEFAULT_CONNECT_RETRY_DELAY_MS,
} = {}) {
  registerConnectionListeners();

  if (!config.isMongoConfigured) {
    console.warn(
      '[db] MONGODB_URI is not configured. Starting server without a MongoDB connection.'
    );
    return {
      connected: false,
      status: DB_STATUS.NOT_CONFIGURED,
    };
  }

  const totalAttempts = 1 + Math.max(0, maxRetries);
  let lastError = null;

  for (let attempt = 1; attempt <= totalAttempts; attempt += 1) {
    try {
      await connectFn(config.mongoUri, {
        serverSelectionTimeoutMS,
      });

      const readyState = getReadyState();
      return {
        connected: readyState === 1,
        status: READY_STATE_MAP[readyState] || DB_STATUS.DISCONNECTED,
      };
    } catch (error) {
      lastError = error;
      if (attempt < totalAttempts) {
        console.warn(
          `[db] Initial MongoDB connection attempt ${attempt}/${totalAttempts} failed (${sanitizeErrorMessage(error?.message)}). Retrying...`
        );
        if (retryDelayMs > 0) {
          await sleepFn(retryDelayMs);
        }
      }
    }
  }

  console.error(
    '[db] Failed to connect to MongoDB:',
    sanitizeErrorMessage(lastError?.message)
  );
  console.warn(
    '[db] Server will keep running so /api/health accurately reports the disconnected database state.'
  );

  return {
    connected: false,
    status: DB_STATUS.DISCONNECTED,
  };
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

export function getDatabaseHealth() {
  if (!env.isMongoConfigured) {
    return {
      status: DB_STATUS.NOT_CONFIGURED,
      connected: false,
    };
  }

  const readyState = mongoose.connection.readyState;
  const status = READY_STATE_MAP[readyState] || DB_STATUS.DISCONNECTED;

  return {
    status,
    connected: readyState === 1,
  };
}
