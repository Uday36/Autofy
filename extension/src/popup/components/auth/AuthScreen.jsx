import { APP_NAME, APP_SUBTITLE } from '../../../../../shared/constants.js';
import { GoogleIcon, IconLogo, IconShield } from '../ui/Icons.jsx';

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
  return (
    <div className="space-y-3.5 py-2">
      <div className="text-center">
        <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <IconLogo className="h-7 w-7" />
        </div>
        <h2 className="text-base font-semibold tracking-tight text-slate-900">
          Welcome to {APP_NAME}
        </h2>
        <p className="mx-auto mt-1 max-w-[280px] text-xs leading-relaxed text-slate-500">
          {APP_SUBTITLE}. Keep your resume and profile organized for faster, accurate job applications.
        </p>
      </div>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <button
          type="button"
          onClick={onGoogleSignIn}
          disabled={busyAction !== null}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <GoogleIcon />
          {busyAction === 'google' ? 'Connecting to Google...' : 'Continue with Google'}
        </button>

        <div className="relative flex items-center py-0.5">
          <div className="grow border-t border-slate-200" />
          <span className="mx-2 text-[10px] font-medium uppercase tracking-wider text-slate-500">
            or continue with email
          </span>
          <div className="grow border-t border-slate-200" />
        </div>

        {emailStep === 'email' ? (
          <form onSubmit={onSendOtp} className="space-y-2.5">
            <div>
              <label
                htmlFor="autofy-email"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={busyAction !== null || cooldown > 0}
              className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busyAction === 'send-otp'
                ? 'Sending code...'
                : cooldown > 0
                  ? `Resend in ${cooldown}s`
                  : 'Send verification code'}
            </button>
          </form>
        ) : (
          <form onSubmit={onVerifyOtp} className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate text-slate-600">
                Code sent to <strong className="text-slate-800">{email}</strong>
              </span>
              <button
                type="button"
                onClick={onChangeEmailStep}
                className="shrink-0 rounded font-medium text-indigo-600 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Change
              </button>
            </div>

            <div>
              <label
                htmlFor="autofy-otp"
                className="mb-1 block text-xs font-medium text-slate-700"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-center font-mono text-sm tracking-[0.35em] text-slate-900 outline-none transition placeholder:tracking-normal placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={busyAction !== null || otp.length !== 6}
              className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busyAction === 'verify-otp' ? 'Verifying...' : 'Verify & Sign In'}
            </button>

            <button
              type="button"
              onClick={onSendOtp}
              disabled={busyAction !== null || cooldown > 0}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
            </button>
          </form>
        )}
      </section>

      <p className="flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
        <IconShield className="h-3.5 w-3.5 shrink-0" />
        Final job application submission always stays under your control.
      </p>
    </div>
  );
}
