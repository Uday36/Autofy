import { useState } from 'react';

const LIMIT_PRESETS = [5, 10, 20, 50];

function statusBadgeMeta(status) {
  switch (status) {
    case 'connected':
      return { label: 'Connected', cls: 'bg-[#edf7f0] text-[#14532d]' };
    case 'login_required':
      return { label: 'Login needed', cls: 'bg-amber-50 text-amber-900' };
    case 'attention':
      return { label: 'Verify', cls: 'bg-amber-50 text-amber-900' };
    default:
      return { label: 'Ready', cls: 'bg-[#f1ede2] text-[#4c5652]' };
  }
}

export default function PortalSelectionPanel({
  portals = [],
  portalStatuses = {},
  selectedPortalIds = [],
  applicationLimit = 10,
  unlimited = true,
  starting = false,
  onTogglePortal,
  onOpenPortalLogin,
  onAddCustomPortal,
  onRemoveCustomPortal,
  onChangeLimit,
  onChangeUnlimited,
  onStartAutonomous,
  onClose,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [addError, setAddError] = useState('');
  const [customLimitInput, setCustomLimitInput] = useState(String(applicationLimit || 10));

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setAddError('');
    if (!customUrl.trim()) {
      setAddError('Enter a portal or career page URL.');
      return;
    }
    const res = await onAddCustomPortal?.({ name: customName.trim(), url: customUrl.trim() });
    if (!res?.ok) {
      setAddError(res?.error || 'Could not add portal.');
      return;
    }
    setCustomName('');
    setCustomUrl('');
    setShowAddForm(false);
  };

  const handleCustomLimitApply = (raw) => {
    setCustomLimitInput(raw);
    const num = Math.floor(Number(raw));
    if (Number.isFinite(num) && num >= 1 && num <= 500) {
      onChangeUnlimited?.(false);
      onChangeLimit?.(num);
    }
  };

  return (
    <section
      aria-label="Autonomous Apply portal selection"
      className="space-y-3 rounded-[6px] border border-[#d8d1c4] bg-white p-3 shadow-[0_1px_3px_rgba(16,55,48,0.05)]"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-[12.5px] font-bold text-[#18221f]">Autonomous Apply</h3>
          <p className="text-[10.5px] text-[#5c6562]">
            Select portals — agents run independently and stop before final Submit.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close portal selection"
            className="rounded px-1.5 py-0.5 text-sm text-[#6c7572] hover:bg-[#f6f2e9] hover:text-[#114239]"
          >
            ×
          </button>
        )}
      </div>

      {/* Portal Cards */}
      <div className="grid grid-cols-2 gap-1.5">
        {portals.map((portal) => {
          const checked = selectedPortalIds.includes(portal.id);
          const statusObj = portalStatuses[portal.id] || {};
          const inferredStatus =
            statusObj.connectionStatus || (portal.requiresLoginLikely ? 'login_required' : 'ready');
          const badge = statusBadgeMeta(inferredStatus);
          return (
            <div
              key={portal.id}
              className={`flex flex-col gap-1.5 rounded-[5px] border p-2 transition ${
                checked
                  ? 'border-[#15453b] bg-[#f4faf6]'
                  : 'border-[#e0d9cc] bg-[#fcfbf8]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => onTogglePortal?.(portal.id)}
                  aria-pressed={checked}
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: portal.iconColor || '#15453b' }}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] text-[10px] font-bold text-white"
                  >
                    {portal.shortCode || portal.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="truncate text-[11px] font-semibold text-[#18221f]">
                    {portal.name}
                  </span>
                </button>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onTogglePortal?.(portal.id)}
                  aria-label={`Select ${portal.name}`}
                  className="h-3.5 w-3.5 shrink-0 accent-[#15453b]"
                />
              </div>

              <div className="flex items-center justify-between gap-1">
                <span className={`rounded-full px-1.5 py-[2px] text-[10px] font-medium ${badge.cls}`}>
                  {badge.label}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onOpenPortalLogin?.(portal)}
                    className="text-[10px] font-semibold text-[#15453b] hover:underline"
                  >
                    Open
                  </button>
                  {portal.isCustom && onRemoveCustomPortal && (
                    <button
                      type="button"
                      onClick={() => onRemoveCustomPortal(portal.id)}
                      aria-label={`Remove ${portal.name}`}
                      className="text-[10px] text-rose-600 hover:underline"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* + Add Portal button */}
        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="flex min-h-[60px] flex-col items-center justify-center gap-0.5 rounded-[5px] border border-dashed border-[#c7bfb0] bg-white px-2 text-[11px] font-semibold text-[#15453b] transition hover:bg-[#f6f2e9]"
        >
          <span>+ Add Portal</span>
          <span className="text-[10px] font-normal text-[#6a726f]">Career / ATS URL</span>
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="space-y-1.5 rounded-[5px] border border-[#e0d9cc] bg-[#faf8f4] p-2">
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Portal name (e.g. Stripe Careers)"
            aria-label="Portal name"
            className="h-7 w-full rounded-[4px] border border-[#d7d0c3] bg-white px-2 text-[11px] outline-none focus:border-[#15453b]"
          />
          <input
            type="url"
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            placeholder="https://company.com/careers"
            aria-label="Portal URL"
            className="h-7 w-full rounded-[4px] border border-[#d7d0c3] bg-white px-2 text-[11px] outline-none focus:border-[#15453b]"
          />
          {addError && <p className="text-[10px] text-rose-700">{addError}</p>}
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setAddError('');
              }}
              className="h-7 rounded-[4px] px-2 text-[10.5px] font-medium text-[#5c6562] hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-7 rounded-[4px] bg-[#15453b] px-2.5 text-[10.5px] font-semibold text-white hover:bg-[#10362e]"
            >
              Save portal
            </button>
          </div>
        </form>
      )}

      {/* Application Limit (Custom / Unlimited) */}
      <div className="space-y-1.5 border-t border-[#ece6da] pt-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[#18221f]">Application limit</span>
          <span className="text-[10px] text-[#6a726f]">Counts confirmed submissions only</span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {LIMIT_PRESETS.map((preset) => {
            const active = !unlimited && Number(applicationLimit) === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  onChangeUnlimited?.(false);
                  onChangeLimit?.(preset);
                  setCustomLimitInput(String(preset));
                }}
                className={`rounded-[4px] border px-2 py-1 text-[10.5px] font-semibold transition ${
                  active
                    ? 'border-[#15453b] bg-[#15453b] text-white'
                    : 'border-[#d8d1c4] bg-white text-[#4c5652] hover:bg-[#f6f2e9]'
                }`}
              >
                {preset}
              </button>
            );
          })}
          <input
            type="number"
            min={1}
            max={500}
            value={unlimited ? '' : customLimitInput}
            onChange={(e) => handleCustomLimitApply(e.target.value)}
            placeholder="Custom"
            aria-label="Custom application limit"
            className="h-[26px] w-[62px] rounded-[4px] border border-[#d8d1c4] bg-white px-1.5 text-[10.5px] outline-none focus:border-[#15453b]"
          />
          <button
            type="button"
            onClick={() => onChangeUnlimited?.(true)}
            className={`rounded-[4px] border px-2.5 py-1 text-[10.5px] font-semibold transition ${
              unlimited
                ? 'border-[#15453b] bg-[#15453b] text-white'
                : 'border-[#d8d1c4] bg-white text-[#4c5652] hover:bg-[#f6f2e9]'
            }`}
          >
            Unlimited
          </button>
        </div>
      </div>

      <button
        type="button"
        disabled={starting || selectedPortalIds.length === 0}
        onClick={onStartAutonomous}
        className="h-9 w-full rounded-[4px] bg-[#15453b] text-[12px] font-semibold text-white transition hover:bg-[#0f352d] disabled:opacity-50"
      >
        {starting
          ? 'Starting portals...'
          : `Start Autonomous Apply (${selectedPortalIds.length} portal${selectedPortalIds.length === 1 ? '' : 's'})`}
      </button>
    </section>
  );
}
