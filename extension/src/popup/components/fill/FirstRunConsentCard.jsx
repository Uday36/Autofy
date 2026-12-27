import { AUTOFILL_MODES } from '../../../../../shared/constants.js';
import { IconShield } from '../ui/Icons.jsx';

export default function FirstRunConsentCard({ busy = false, onAccept }) {
  return (
    <section
      aria-label="First-run autofill consent"
      className="space-y-3 rounded-xl border border-indigo-200 bg-white p-3.5 shadow-xs"
    >
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <IconShield className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-xs font-semibold text-slate-900">
            Allow Autofy to fill job forms
          </h2>
          <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">
            Autofy runs only on the active tab when you open it—never on unrelated sites.
          </p>
        </div>
      </div>

      <div className="space-y-2 rounded-lg bg-slate-50 p-2.5 text-[10px] leading-relaxed">
        <div>
          <p className="font-semibold text-emerald-700">Autofy can fill (with your permission):</p>
          <p className="text-slate-600">
            Name, email, phone, location, LinkedIn/GitHub/portfolio links, skills, primary education, summary, and verified profile details.
          </p>
        </div>
        <div className="border-t border-slate-200 pt-2">
          <p className="font-semibold text-slate-800">Autofy never guesses or clicks:</p>
          <p className="text-slate-600">
            Salary, notice period, work authorization, demographics/EEO, legal agreements, passwords/OTPs/cards, CAPTCHAs, resume file selection, or Next/Submit buttons.
          </p>
        </div>
        <p className="border-t border-slate-200 pt-2 text-[10px] text-slate-600">
          AI answers for open-ended questions are off by default and require a separate opt-in via Auto + AI.
        </p>
      </div>

      <div className="space-y-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => onAccept(AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE)}
          className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
        >
          Allow Auto (high-confidence fields)
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onAccept(AUTOFILL_MODES.ASK_FIRST)}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
        >
          Prefer Ask before filling
        </button>
      </div>
    </section>
  );
}
