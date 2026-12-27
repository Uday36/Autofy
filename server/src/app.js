import crypto from 'node:crypto';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFound.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import apiRoutes from './routes/index.js';

const SAFE_REQUEST_ID_REGEX = /^[a-zA-Z0-9._-]{8,64}$/;

export function createApp({ trustProxy = env.trustProxy } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy);

  app.use((req, res, next) => {
    const incoming = req.headers['x-request-id'];
    const requestId =
      typeof incoming === 'string' && SAFE_REQUEST_ID_REGEX.test(incoming.trim())
        ? incoming.trim()
        : crypto.randomUUID();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);
    next();
  });

  app.use(helmet());

  const corsOptions = {
    origin(origin, callback) {
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.trim().replace(/\/+$/, '').toLowerCase();
      if (env.clientOrigins.includes(normalizedOrigin)) {
        if (!env.isProduction) {
          console.info(`[cors] Allowed origin "${normalizedOrigin}"`);
        }
        return callback(null, true);
      }

      console.warn(
        `[cors] Blocked origin "${normalizedOrigin}". Allowed origins: ${env.clientOrigins.join(', ')}`
      );

      const corsError = new Error('Origin is not allowed by CORS policy.');
      corsError.statusCode = 403;
      corsError.isCorsError = true;
      return callback(corsError);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
    optionsSuccessStatus: 204,
    maxAge: 600,
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  app.use('/api', apiRateLimiter, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
