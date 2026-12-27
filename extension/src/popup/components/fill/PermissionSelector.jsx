import { useEffect, useRef, useState } from 'react';
import { AUTOFILL_MODES } from '../../../../../shared/constants.js';
import {
  PERMISSION_MODE_OPTIONS,
  getEffectiveAutofillMode,
} from '../../utils/fillWorkflow.js';
import { getNextMenuIndex } from '../../utils/uiHelpers.js';

export default function PermissionSelector({
  preferences,
  disabled = false,
  onSelectMode,
  onEnableAiOptIn,
}) {
  const [open, setOpen] = useState(false);
  const [confirmingAi, setConfirmingAi] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const activeMode = getEffectiveAutofillMode(preferences);
  const activeOption =
    PERMISSION_MODE_OPTIONS.find((opt) => opt.id === activeMode) ||
    PERMISSION_MODE_OPTIONS[1];
  const needsConsent = !preferences?.autofillConsentGranted;
  const hasAiOptIn = Boolean(preferences?.aiAnswersOptIn);

  useEffect(() => {
    if (!open) {
      setConfirmingAi(false);
      return undefined;
    }
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (!open || confirmingAi || !menuRef.current) {
      return;
    }
    const items = Array.from(
      menuRef.current.querySelectorAll('[role="menuitemradio"]:not(:disabled)')
    );
    if (items.length === 0) return;
    const activeEl = items.find((el) => el.getAttribute('aria-checked') === 'true');
    (activeEl || items[0]).focus();
  }, [open, confirmingAi]);

  const handleMenuKeyDown = (event) => {
    if (!menuRef.current || confirmingAi) return;
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      return;
    }
    const items = Array.from(
      menuRef.current.querySelectorAll('[role="menuitemradio"]:not(:disabled)')
    );
    if (items.length === 0) return;
    event.preventDefault();
    const currentIndex = items.indexOf(document.activeElement);
    const nextIndex = getNextMenuIndex(currentIndex, event.key, items.length);
    items[nextIndex]?.focus();
  };

  const handleChoose = (option) => {
    if (option.disabled) return;
    if (option.id === AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS && !hasAiOptIn) {
      setConfirmingAi(true);
      return;
    }
    setConfirmingAi(false);
    setOpen(false);
    triggerRef.current?.focus();
    if (onSelectMode) {
      onSelectMode(option.id);
    }
  };

  const handleConfirmAiOptIn = () => {
    setConfirmingAi(false);
    setOpen(false);
    triggerRef.current?.focus();
    if (onEnableAiOptIn) {
      onEnableAiOptIn();
    }
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Autofill mode: ${activeOption.shortLabel}`}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 ${
          needsConsent
            ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
            : activeMode === AUTOFILL_MODES.ASK_FIRST
              ? 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
              : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
        }`}
      >
        <span>{needsConsent ? 'Consent' : activeOption.shortLabel}</span>
        <span aria-hidden="true" className="text-[10px] leading-none">▾</span>
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Choose autofill permission mode"
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 top-full z-30 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          {confirmingAi ? (
            <div className="space-y-2 p-1.5 text-[10px]">
              <p className="font-semibold text-slate-900">Enable AI Application Answers?</p>
              <p className="leading-relaxed text-slate-600">
                Autofy will send detected open-ended questions and the active job description to our backend AI (Gemini) using only your verified profile, resume, and approved Answer Memory.
              </p>
              <p className="leading-relaxed text-slate-600">
                Only answers with confidence &ge; 85% and zero warnings auto-fill. Sensitive questions (salary, notice, work-auth, EEO, legal) stay manual.
              </p>
              <div className="flex gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={handleConfirmAiOptIn}
                  className="flex-1 rounded-md bg-indigo-600 px-2 py-1 font-medium text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  Enable Auto + AI
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingAi(false)}
                  className="rounded-md border border-slate-200 px-2 py-1 font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Autofill Mode
              </p>
              {PERMISSION_MODE_OPTIONS.map((option) => {
                const isSelected = option.id === activeMode && !option.disabled;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    disabled={option.disabled}
                    onClick={() => handleChoose(option)}
                    className={`w-full rounded-lg px-2 py-1.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      option.disabled
                        ? 'cursor-not-allowed opacity-60'
                        : isSelected
                          ? 'bg-indigo-50 text-indigo-900'
                          : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] font-semibold">{option.shortLabel}</span>
                      {isSelected ? (
                        <span className="text-[10px] font-semibold text-indigo-700">Active</span>
                      ) : option.requiresAiOptIn && !hasAiOptIn ? (
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                          Opt-in
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[10px] leading-snug text-slate-600">
                      {option.description}
                    </p>
                  </button>
                );
              })}
              {needsConsent && (
                <p className="mt-1 border-t border-slate-100 px-2 pt-1.5 text-[10px] text-amber-800">
                  Review &amp; accept first-run consent on the Fill screen before autofilling.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
