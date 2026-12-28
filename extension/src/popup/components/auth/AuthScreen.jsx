import { useState } from 'react';
import { APP_NAME } from '../../../../../shared/constants.js';
import { GoogleIcon, IconLogo } from '../ui/Icons.jsx';

const LEGAL_SUMMARIES = {
  terms: {
    title: 'Terms of Service',
    body: 'You review and control every autofilled field, AI draft, and final application submission. Autofy never clicks Submit and is provided as-is for personal use.',
  },
  privacy: {
    title: 'Privacy Policy',
    body: 'Autofy reads only the active tab when invoked and stores tokens in trusted Chrome storage. Resumes and answers stay tied to your account and can be exported or deleted in Settings.',
  },
};

function CornerTicks() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px -left-px h-2.5 w-2.5 border-t border-l border-[#8f897e]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px -right-px h-2.5 w-2.5 border-t border-r border-[#8f897e]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-px -left-px h-2.5 w-2.5 border-b border-l border-[#8f897e]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-px -right-px h-2.5 w-2.5 border-b border-r border-[#8f897e]"
      />
    </>
  );
}

export default function AuthScreen({
  emailStep,
  email,
  otp,
  cooldown,
  busyAction,
  onChangeEmail,
  onChangeOtp,
  onChangeEmailStep,
  onGoogleSignIn,
  onSendOtp,
  onVerifyOtp,
}) {
  const [legalPanel, setLegalPanel] = useState(null);
  const canSubmitEmail =
    busyAction === null && cooldown <= 0 && email.trim().length > 0;

  const toggleLegal = (key) => {
    setLegalPanel((prev) => (prev === key ? null : key));
  };

  return (
    <div className="mx-auto w-full max-w-[336px]">
      <section className="relative rounded-[2px] border border-[#dcd5c8] bg-white px-5 py-6 shadow-[0_1px_4px_rgba(16,55,48,0.06)] sm:px-7 sm:py-7">
        <CornerTicks />

        {/* Card header: logo on the left, Autofy wordmark centered */}
        <header className="mb-7 grid grid-cols-[28px_1fr_28px] items-center">
          <div className="flex h-7 w-7 items-center justify-center text-[#114239]">
            <IconLogo className="h-7 w-7" />
          </div>
          <h1 className="text-center text-[22px] font-bold leading-none tracking-[-0.025em] text-[#114239]">
            {APP_NAME}
          </h1>
          <span aria-hidden="true" />
        </header>

        {/* Welcome heading + description */}
        <div className="mb-5">
          <h2 className="text-[19px] font-bold leading-snug tracking-[-0.015em] text-[#114239]">
            Welcome
          </h2>
          <p className="mt-1.5 text-[13px] leading-[1.48] text-[#4c5652]">
            Tailor your resume, draft smart answers, and fill job forms ready to review.
          </p>
        </div>

        {/* Social sign-in (Google is the active configured OAuth provider) */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onGoogleSignIn}
            disabled={busyAction !== null}
            className="flex h-10 w-full items-center justify-center gap-2.5 rounded-[2px] border border-[#d8d1c4] bg-white px-3 text-[13px] font-medium text-[#1b2b27] transition hover:border-[#bfb6a5] hover:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <GoogleIcon className="h-4 w-4 shrink-0" />
            <span>
              {busyAction === 'google'
                ? 'Connecting to Google...'
                : 'Continue with Google'}
            </span>
          </button>
        </div>

        {/* Subtle "or" divider */}
        <div className="my-4 flex items-center gap-3">
          <div className="h-px grow bg-[#e7e0d2]" />
          <span className="text-[12px] leading-none text-[#717672]">or</span>
          <div className="h-px grow bg-[#e7e0d2]" />
        </div>

        {/* Email / OTP form */}
        {emailStep === 'email' ? (
          <form onSubmit={onSendOtp} className="space-y-3">
            <div>
              <label htmlFor="autofy-email" className="sr-only">
                Email address
              </label>
              <input
                id="autofy-email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => onChangeEmail(e.target.value)}
                disabled={busyAction !== null}
                className="h-10 w-full rounded-[2px] border border-[#d7d0c3] bg-white px-3 text-[13px] text-[#1b2b27] outline-none transition placeholder:text-[#8c8982] focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15 disabled:bg-[#f6f4ef]"
              />
            </div>

            <button
              type="submit"
              disabled={busyAction !== null || cooldown > 0}
              className={`h-10 w-full rounded-[2px] px-3 text-[13px] font-semibold text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239] focus-visible:ring-offset-1 disabled:cursor-not-allowed ${
                canSubmitEmail
                  ? 'bg-[#114239] hover:bg-[#0d332c]'
                  : 'bg-[#89a19c] hover:bg-[#7b948f]'
              }`}
            >
              {busyAction === 'send-otp'
                ? 'Sending code...'
                : cooldown > 0
                  ? `Resend in ${cooldown}s`
                  : 'Continue with email'}
            </button>
          </form>
        ) : (
          <form onSubmit={onVerifyOtp} className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-[12px]">
              <span className="truncate text-[#4c5652]">
                Code sent to <strong className="font-medium text-[#1b2b27]">{email}</strong>
              </span>
              <button
                type="button"
                onClick={onChangeEmailStep}
                className="shrink-0 font-medium text-[#114239] underline underline-offset-2 hover:text-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
              >
                Change
              </button>
            </div>

            <div>
              <label
                htmlFor="autofy-otp"
                className="mb-1.5 block text-[12px] font-medium text-[#3b4441]"
              >
                6-digit verification code
              </label>
              <input
                id="autofy-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="123456"
                value={otp}
                onChange={(e) => onChangeOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                disabled={busyAction !== null}
                className="h-10 w-full rounded-[2px] border border-[#d7d0c3] bg-white px-3 text-center font-mono text-[15px] tracking-[0.35em] text-[#1b2b27] outline-none transition placeholder:tracking-normal placeholder:text-[#8c8982] focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15 disabled:bg-[#f6f4ef]"
              />
            </div>

            <button
              type="submit"
              disabled={busyAction !== null || otp.length !== 6}
              className={`h-10 w-full rounded-[2px] px-3 text-[13px] font-semibold text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239] focus-visible:ring-offset-1 disabled:cursor-not-allowed ${
                busyAction === null && otp.length === 6
                  ? 'bg-[#114239] hover:bg-[#0d332c]'
                  : 'bg-[#89a19c]'
              }`}
            >
              {busyAction === 'verify-otp' ? 'Verifying...' : 'Verify & Sign In'}
            </button>

            <button
              type="button"
              onClick={onSendOtp}
              disabled={busyAction !== null || cooldown > 0}
              className="h-9 w-full rounded-[2px] border border-[#d8d1c4] bg-white px-3 text-[12px] font-medium text-[#3b4441] transition hover:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
            </button>
          </form>
        )}

        {/* Legal footer */}
        <p className="mt-5 text-[11px] leading-[1.55] text-[#6a716e]">
          By continuing, you agree to our{' '}
          <button
            type="button"
            onClick={() => toggleLegal('terms')}
            className="font-medium text-[#114239] underline decoration-[#114239]/70 underline-offset-2 hover:text-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
          >
            Terms of Service
          </button>{' '}
          and{' '}
          <button
            type="button"
            onClick={() => toggleLegal('privacy')}
            className="font-medium text-[#114239] underline decoration-[#114239]/70 underline-offset-2 hover:text-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
          >
            Privacy Policy
          </button>
          .
        </p>

        {legalPanel && (
          <div className="mt-3 rounded-[2px] border border-[#e3dcd0] bg-[#faf8f3] px-3 py-2.5 text-[11px] leading-relaxed text-[#4c5652]">
            <div className="mb-1 flex items-center justify-between gap-2">
              <strong className="font-semibold text-[#114239]">
                {LEGAL_SUMMARIES[legalPanel].title}
              </strong>
              <button
                type="button"
                onClick={() => setLegalPanel(null)}
                aria-label="Close legal summary"
                className="rounded px-1 text-[#6a716e] hover:text-[#114239] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
              >
                ×
              </button>
            </div>
            <p>{LEGAL_SUMMARIES[legalPanel].body}</p>
          </div>
        )}
      </section>
    </div>
  );
}
