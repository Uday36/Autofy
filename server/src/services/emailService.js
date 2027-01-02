import { Resend } from 'resend';
import { APP_NAME } from '../../../shared/constants.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

let cachedResendClient = null;
let cachedApiKey = '';

function getResendClient(config) {
  if (!config.resendApiKey || !config.emailFrom) {
    throw new AppError(
      503,
      'Email OTP delivery is not configured on the server. Set RESEND_API_KEY and EMAIL_FROM.',
      { code: 'EMAIL_SERVICE_NOT_CONFIGURED' }
    );
  }

  if (!cachedResendClient || cachedApiKey !== config.resendApiKey) {
    cachedResendClient = new Resend(config.resendApiKey);
    cachedApiKey = config.resendApiKey;
  }

  return cachedResendClient;
}

export function classifyResendError(err) {
  const statusCode = Number(err?.statusCode || err?.status || 0);
  const name = String(err?.name || '').toLowerCase();
  const msg = String(err?.message || '').toLowerCase();

  if (
    statusCode === 429 ||
    name.includes('rate_limit') ||
    msg.includes('rate limit') ||
    msg.includes('too many requests')
  ) {
    return {
      status: 429,
      code: 'EMAIL_PROVIDER_RATE_LIMITED',
      message: 'Email provider rate limit reached. Please wait a moment and try again.',
      retryAfterSeconds: 60,
    };
  }
  if (
    msg.includes('only send testing emails') ||
    msg.includes('verify a domain') ||
    (statusCode === 403 && name.includes('validation_error'))
  ) {
    return {
      status: 502,
      code: 'EMAIL_SANDBOX_RESTRICTED',
      message:
        'This email address cannot receive verification codes while Resend is using its sandbox sender (onboarding@resend.dev). Verify a custom sender domain in Resend or sign in with Google.',
    };
  }
  return {
    status: 502,
    code: 'EMAIL_DELIVERY_FAILED',
    message: 'Unable to send verification email right now. Please try again later.',
  };
}

export function assertEmailServiceConfigured(config = env) {
  if (!config.resendApiKey || !config.emailFrom) {
    throw new AppError(
      503,
      'Email OTP delivery is not configured on the server. Set RESEND_API_KEY and EMAIL_FROM.',
      { code: 'EMAIL_SERVICE_NOT_CONFIGURED' }
    );
  }
}

export async function sendOtpEmail({ to, code, expiryMinutes }, { config = env, resendClient } = {}) {
  const client = resendClient || getResendClient(config);

  const subject = `Your ${APP_NAME} verification code`;
  const text = [
    `Your ${APP_NAME} sign-in verification code is:`,
    '',
    code,
    '',
    `This code expires in ${expiryMinutes} minutes and can only be used once.`,
    'If you did not request this code, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; max-width: 480px; margin: 0 auto; padding: 24px;">
      <h2 style="margin: 0 0 12px; font-size: 20px;">${APP_NAME}</h2>
      <p style="margin: 0 0 16px; color: #334155; font-size: 14px; line-height: 1.5;">
        Use the verification code below to continue signing in to your account:
      </p>
      <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 10px; padding: 16px; text-align: center; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #0f172a; margin-bottom: 16px;">
        ${code}
      </div>
      <p style="margin: 0; color: #64748b; font-size: 12px; line-height: 1.5;">
        This code expires in ${expiryMinutes} minutes and can only be used once. If you did not request this email, you can safely ignore it.
      </p>
    </div>
  `;

  try {
    const result = await client.emails.send({
      from: config.emailFrom,
      to,
      subject,
      text,
      html,
    });

    if (result?.error) {
      const classified = classifyResendError(result.error);
      console.error('[email] Resend rejected OTP email delivery.', {
        code: classified.code,
        providerName: String(result.error?.name || 'unknown').slice(0, 60),
        statusCode: Number(result.error?.statusCode || 0) || null,
      });
      throw new AppError(classified.status, classified.message, {
        code: classified.code,
        ...(classified.retryAfterSeconds ? { retryAfterSeconds: classified.retryAfterSeconds } : {}),
      });
    }

    return { delivered: true };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    const classified = classifyResendError(error);
    console.error('[email] Email delivery request failed.', {
      code: classified.code,
      statusCode: Number(error?.statusCode || 0) || null,
    });
    throw new AppError(classified.status, classified.message, {
      code: classified.code,
      ...(classified.retryAfterSeconds ? { retryAfterSeconds: classified.retryAfterSeconds } : {}),
    });
  }
}
