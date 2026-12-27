import { z } from 'zod';

const emailSchema = z
  .string({ required_error: 'Email address is required.' })
  .trim()
  .toLowerCase()
  .email('Please provide a valid email address.')
  .max(254, 'Email address is too long.');

export const sendOtpSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

export const verifyOtpSchema = z
  .object({
    email: emailSchema,
    otp: z
      .string({ required_error: 'Verification code is required.' })
      .trim()
      .regex(/^\d{6}$/, 'Verification code must be a 6-digit number.'),
  })
  .strict();

export const googleAuthSchema = z
  .object({
    code: z
      .string({ required_error: 'Authorization code is required.' })
      .trim()
      .min(10, 'Invalid authorization code.')
      .max(2048, 'Invalid authorization code.'),
    codeVerifier: z
      .string({ required_error: 'PKCE code verifier is required.' })
      .trim()
      .min(43, 'Invalid PKCE code verifier.')
      .max(128, 'Invalid PKCE code verifier.')
      .regex(/^[A-Za-z0-9\-._~]+$/, 'Invalid PKCE code verifier format.'),
    redirectUri: z
      .string({ required_error: 'Redirect URI is required.' })
      .trim()
      .url('Invalid redirect URI.')
      .max(512, 'Redirect URI is too long.'),
  })
  .strict();

export const refreshSchema = z
  .object({
    refreshToken: z
      .string({ required_error: 'Refresh token is required.' })
      .trim()
      .min(32, 'Invalid refresh token.')
      .max(256, 'Invalid refresh token.'),
  })
  .strict();

export const logoutSchema = z
  .object({
    refreshToken: z.string().trim().min(32).max(256).optional(),
  })
  .strict();
