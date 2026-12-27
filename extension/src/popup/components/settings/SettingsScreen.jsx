import { useEffect, useState } from 'react';
import { AUTOFILL_MODES, AUTH_PROVIDERS, DB_STATUS } from '../../../../../shared/constants.js';
import { deleteUserAccount, exportUserData } from '../../../services/api.js';
import { clearApplicationHistory } from '../../../services/applicationHistory.js';
import {
  hasSiteAccessPermission,
  requestSiteAccessPermission,
  revokeSiteAccessPermission,
} from '../../../services/permissions.js';
import {
  PERMISSION_MODE_OPTIONS,
  getEffectiveAutofillMode,
} from '../../utils/fillWorkflow.js';
import Banner from '../ui/Banner.jsx';
import { IconLogout, IconShield } from '../ui/Icons.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';

const DB_LABELS = {
  [DB_STATUS.CONNECTED]: { label: 'Connected', tone: 'emerald' },
  [DB_STATUS.CONNECTING]: { label: 'Connecting', tone: 'amber' },
  [DB_STATUS.DISCONNECTING]: { label: 'Disconnecting', tone: 'amber' },
  [DB_STATUS.DISCONNECTED]: { label: 'Disconnected', tone: 'rose' },
  [DB_STATUS.NOT_CONFIGURED]: { label: 'Not configured', tone: 'amber' },
};

function getExtensionVersion() {
  if (
    typeof chrome !== 'undefined' &&
    chrome.runtime &&
    typeof chrome.runtime.getManifest === 'function'
  ) {
    return chrome.runtime.getManifest()?.version || '1.0.0';
  }
  return '1.0.0';
}

function formatProvider(provider) {
  if (provider === AUTH_PROVIDERS.GOOGLE) return 'Google';
  if (provider === AUTH_PROVIDERS.EMAIL) return 'Email OTP';
  return provider;
}

export default function SettingsScreen({
  user,
  preferences,
  onUpdatePreference,
  health,
  onRefreshHealth,
  busyAction,
  onLogout,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const [dataBusy, setDataBusy] = useState(null); // 'export' | 'delete' | null
  const [dataError, setDataError] = useState('');
  const [dataSuccess, setDataSuccess] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');
  const [siteAccessGranted, setSiteAccessGranted] = useState(false);
  const [siteAccessBusy, setSiteAccessBusy] = useState(false);

  useEffect(() => {
    hasSiteAccessPermission().then(setSiteAccessGranted);
  }, []);

  const handleToggleSiteAccess = async () => {
    setSiteAccessBusy(true);
    try {
      if (siteAccessGranted) {
        await revokeSiteAccessPermission();
        setSiteAccessGranted(false);
      } else {
        const res = await requestSiteAccessPermission();
        setSiteAccessGranted(Boolean(res.granted));
      }
    } finally {
      setSiteAccessBusy(false);
    }
  };

  const handleExportData = async () => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setDataError('');
    setDataSuccess('');
    setDataBusy('export');
    try {
      const res = await exportUserData();
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setDataError(res.error || 'Unable to export your data.');
        return;
      }
      const url = URL.createObjectURL(res.blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = res.fileName || 'autofy-data-export.json';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDataSuccess('Your data export has been downloaded.');
    } finally {
      setDataBusy(null);
    }
  };

  const handleDeleteAccount = async () => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setDataError('');
    setDataSuccess('');
    if (deleteConfirmInput.trim() !== 'DELETE') {
      setDataError('Type DELETE to confirm permanent account deletion.');
      return;
    }
    setDataBusy('delete');
    try {
      const res = await deleteUserAccount('DELETE');
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setDataError(res.error || 'Unable to delete your account.');
        return;
      }
      await clearApplicationHistory(user?.id);
      setShowDeleteConfirm(false);
      setDeleteConfirmInput('');
      // Trigger existing logout flow so App resets cleanly to signed-out screen.
      if (onLogout) {
        onLogout();
      }
    } finally {
      setDataBusy(null);
    }
  };

  const version = getExtensionVersion();
  const dbStatusKey = health?.data?.database?.status;
  const dbDisplay = health?.loading
    ? { label: 'Checking', tone: 'slate' }
    : !health?.ok
      ? { label: 'Unknown', tone: 'slate' }
      : DB_LABELS[dbStatusKey] || { label: dbStatusKey || 'Unknown', tone: 'slate' };

  const backendDisplay = health?.loading
    ? { label: 'Checking', tone: 'slate' }
    : health?.ok
      ? { label: 'Online', tone: 'emerald' }
      : { label: 'Offline', tone: 'rose' };

  return (
    <div className="space-y-3">
      {/* Account */}
      <section className="rounded-xl border border-slate-200 bg-white p-3.5">
        <h2 className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Account
        </h2>
        <div className="mt-2 flex items-start justify-between gap-2">
          <p className="truncate text-xs font-semibold text-slate-900">{user?.email}</p>
          <StatusBadge
            label={user?.status === 'active' ? 'Active' : user?.status || 'Unknown'}
            tone={user?.status === 'active' ? 'emerald' : 'amber'}
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {user?.emailVerified && <StatusBadge label="Email verified" tone="emerald" />}
          {(user?.providers || []).map((provider) => (
            <StatusBadge key={provider} label={formatProvider(provider)} tone="indigo" />
          ))}
        </div>

        <button
          type="button"
          onClick={onLogout}
          disabled={busyAction === 'logout'}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <IconLogout className="h-3.5 w-3.5" />
          {busyAction === 'logout' ? 'Signing out...' : 'Sign out'}
        </button>
      </section>

      {/* Autofill Mode & Consent */}
      <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Autofill Permission
          </h2>
          <StatusBadge
            label={preferences?.autofillConsentGranted ? 'Consent granted' : 'Needs consent'}
            tone={preferences?.autofillConsentGranted ? 'emerald' : 'amber'}
            dot={false}
          />
        </div>

        <div className="space-y-1.5" role="radiogroup" aria-label="Autofill permission mode">
          {PERMISSION_MODE_OPTIONS.map((option) => {
            const activeMode = getEffectiveAutofillMode(preferences);
            const blockedByOptIn =
              option.id === AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS &&
              !preferences?.aiAnswersOptIn;
            const checked = option.id === activeMode && !option.disabled;
            return (
              <label
                key={option.id}
                className={`flex items-start gap-2 rounded-lg border p-2 text-[11px] transition ${
                  option.disabled || blockedByOptIn
                    ? 'cursor-not-allowed border-slate-100 bg-slate-50 opacity-70'
                    : checked
                      ? 'cursor-pointer border-indigo-300 bg-indigo-50/40'
                      : 'cursor-pointer border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="autofillMode"
                  disabled={option.disabled || blockedByOptIn}
                  checked={checked}
                  onChange={() => onUpdatePreference({ autofillMode: option.id })}
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-indigo-600"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-medium text-slate-900">{option.label}</span>
                    {blockedByOptIn ? (
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                        Needs opt-in
                      </span>
                    ) : option.badge ? (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                        {option.badge}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[10px] leading-snug text-slate-500">
                    {option.description}
                  </p>
                </div>
              </label>
            );
          })}
        </div>

        <label className="flex cursor-pointer items-start justify-between gap-3 border-t border-slate-100 pt-2">
          <div>
            <p className="text-xs font-medium text-slate-800">
              AI application answers opt-in
            </p>
            <p className="text-[10px] text-slate-500">
              Separately allow drafting grounded answers for open-ended questions. Turning this off disables Auto + AI immediately.
            </p>
          </div>
          <input
            type="checkbox"
            checked={Boolean(preferences?.aiAnswersOptIn)}
            onChange={(e) => {
              const enabled = e.target.checked;
              onUpdatePreference(
                enabled
                  ? { aiAnswersOptIn: true }
                  : {
                      aiAnswersOptIn: false,
                      autofillMode:
                        preferences?.autofillMode === AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS
                          ? AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE
                          : preferences?.autofillMode,
                    }
              );
            }}
            className="mt-0.5 h-4 w-4 shrink-0 rounded accent-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500"
          />
        </label>

        {preferences?.autofillConsentGranted && (
          <button
            type="button"
            onClick={() =>
              onUpdatePreference({
                autofillConsentGranted: false,
                aiAnswersOptIn: false,
                autofillMode: AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE,
              })
            }
            className="rounded text-[10px] font-medium text-slate-600 underline hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            Revoke autofill consent
          </button>
        )}
      </section>

      {/* Automatic Website Detection Permission */}
      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Site Access
          </h2>
          <StatusBadge
            label={siteAccessGranted ? 'Automatic' : 'One-time prompt'}
            tone={siteAccessGranted ? 'emerald' : 'amber'}
            dot={false}
          />
        </div>
        <p className="text-[10px] leading-snug text-slate-500">
          {siteAccessGranted
            ? 'Autofy automatically detects job pages and forms as you browse.'
            : 'Grant optional site access once so Autofy detects job pages without clicking Scan on every tab.'}
        </p>
        <button
          type="button"
          disabled={siteAccessBusy}
          onClick={handleToggleSiteAccess}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
        >
          {siteAccessBusy
            ? 'Updating...'
            : siteAccessGranted
              ? 'Revoke automatic site access'
              : 'Enable automatic site access'}
        </button>
      </section>

      {/* Extension Preferences */}
      <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
        <h2 className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Preferences
        </h2>

        <label className="flex cursor-pointer items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-800">Protect manual profile edits</p>
            <p className="text-[10px] text-slate-500">
              Ask before replacing existing values during resume sync.
            </p>
          </div>
          <input
            type="checkbox"
            checked={Boolean(preferences?.confirmBeforeOverwrite)}
            onChange={(e) =>
              onUpdatePreference({ confirmBeforeOverwrite: e.target.checked })
            }
            className="mt-0.5 h-4 w-4 shrink-0 rounded accent-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500"
          />
        </label>

        <label className="flex cursor-pointer items-start justify-between gap-3 border-t border-slate-100 pt-2.5">
          <div>
            <p className="text-xs font-medium text-slate-800">Show completion hints</p>
            <p className="text-[10px] text-slate-500">
              Display missing profile hints on the Fill screen.
            </p>
          </div>
          <input
            type="checkbox"
            checked={Boolean(preferences?.showCompletionHints)}
            onChange={(e) =>
              onUpdatePreference({ showCompletionHints: e.target.checked })
            }
            className="mt-0.5 h-4 w-4 shrink-0 rounded accent-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500"
          />
        </label>
      </section>

      {/* System Health */}
      <section className="rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Connection Status
          </h2>
          <button
            type="button"
            onClick={onRefreshHealth}
            disabled={health?.loading}
            className="rounded text-[10px] font-medium text-indigo-600 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
          >
            {health?.loading ? 'Checking...' : 'Refresh'}
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px]">
          <span className="text-slate-600">Backend API</span>
          <StatusBadge label={backendDisplay.label} tone={backendDisplay.tone} />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px]">
          <span className="text-slate-600">MongoDB Atlas</span>
          <StatusBadge label={dbDisplay.label} tone={dbDisplay.tone} />
        </div>
      </section>

      {/* Data Controls */}
      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
        <h2 className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Your Data
        </h2>
        <Banner tone="error" message={dataError} onDismiss={() => setDataError('')} />
        {!dataError && (
          <Banner tone="success" message={dataSuccess} onDismiss={() => setDataSuccess('')} />
        )}
        <button
          type="button"
          disabled={dataBusy !== null}
          onClick={handleExportData}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
        >
          {dataBusy === 'export' ? 'Exporting...' : 'Export my data (JSON)'}
        </button>

        {!showDeleteConfirm ? (
          <button
            type="button"
            disabled={dataBusy !== null}
            onClick={() => {
              setDataError('');
              setShowDeleteConfirm(true);
            }}
            className="w-full rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-60"
          >
            Delete account &amp; all data
          </button>
        ) : (
          <div className="space-y-2 rounded-lg border border-rose-200 bg-rose-50/70 p-2.5 text-[10px]">
            <p className="text-rose-800">
              This permanently deletes your profile, uploaded resume, job analyses, optimized resumes, cover letters, saved answers, and sessions. Type <strong>DELETE</strong> to confirm.
            </p>
            <input
              type="text"
              value={deleteConfirmInput}
              onChange={(e) => setDeleteConfirmInput(e.target.value)}
              placeholder="DELETE"
              aria-label="Type DELETE to confirm account deletion"
              className="w-full rounded border border-rose-300 bg-white px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
            />
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={dataBusy !== null}
                onClick={handleDeleteAccount}
                className="flex-1 rounded bg-rose-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-60"
              >
                {dataBusy === 'delete' ? 'Deleting...' : 'Confirm delete'}
              </button>
              <button
                type="button"
                disabled={dataBusy !== null}
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeleteConfirmInput('');
                }}
                className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Privacy & Version */}
      <section className="rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex items-center gap-1.5 text-slate-800">
          <IconShield className="h-3.5 w-3.5 text-indigo-600" />
          <h2 className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Privacy &amp; About
          </h2>
        </div>
        <ul className="mt-2 space-y-1 text-[10px] leading-relaxed text-slate-600">
          <li>• Auth tokens are restricted to trusted extension contexts (never webpages or localStorage).</li>
          <li>• Uploaded resumes are stored privately with no public download URLs.</li>
          <li>• Final job application submissions always require your explicit action.</li>
        </ul>
        <p className="mt-2.5 border-t border-slate-100 pt-2 text-[10px] text-slate-500">
          Autofy Extension · Version {version}
        </p>
      </section>
    </div>
  );
}
