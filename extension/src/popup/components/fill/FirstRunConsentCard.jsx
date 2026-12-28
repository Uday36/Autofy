import { AUTOFILL_MODES } from '../../../../../shared/constants.js';
import { IconShield } from '../ui/Icons.jsx';

export default function FirstRunConsentCard({ busy = false, onAccept }) {
  return (
    <section
      aria-label="First-run autofill consent"
      className="space-y-3 rounded-[4px] border border-[#dcd5c8] bg-white p-3.5 shadow-[0_1px_3px_rgba(16,55,48,0.05)]"
    >
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-[#edf7f0] text-[#114239]">
          <IconShield className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-[13px] font-bold text-[#114239]">
            Allow Autofy to fill job forms
          </h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#5c6562]">
            Autofy runs only on the active tab when you open it—never on unrelated sites.
          </p>
        </div>
      </div>

      <div className="space-y-2 rounded-[4px] border border-[#ece6da] bg-[#faf7f0] p-2.5 text-[10px] leading-relaxed">
        <div>
          <p className="font-semibold text-[#14532d]">Autofy can fill (with your permission):</p>
          <p className="text-[#4c5652]">
            Name, email, phone, location, LinkedIn/GitHub/portfolio links, skills, primary education, summary, and verified profile details.
          </p>
        </div>
        <div className="border-t border-[#e5dfd3] pt-2">
          <p className="font-semibold text-[#18221f]">Autofy never guesses or clicks:</p>
          <p className="text-[#4c5652]">
            Salary, notice period, work authorization, demographics/EEO, legal agreements, passwords/OTPs/cards, CAPTCHAs, resume file selection, or Next/Submit buttons.
          </p>
        </div>
        <p className="border-t border-[#e5dfd3] pt-2 text-[10px] text-[#4c5652]">
          For open-ended questions, Autofy sends the question and active job description to our backend AI (Gemini) using only your verified profile, resume, and approved Answer Memory. Only answers with confidence &ge; 85% and zero warnings auto-fill.
        </p>
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={() => onAccept(AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS)}
        className="h-9 w-full rounded-[4px] bg-[#114239] px-3 text-[12px] font-semibold text-white transition hover:bg-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/40 disabled:opacity-60"
      >
        Allow Auto + AI &amp; Continue
      </button>
    </section>
  );
}
