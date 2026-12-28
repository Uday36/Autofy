import { useEffect, useRef, useState } from 'react';
import { BROWSER_DISCOVERY_PORTALS } from '../../../content/discovery/portalExtractor.js';
import {
  loadBrowserDiscoveryState,
  runBrowserDiscovery,
} from '../../../services/browserDiscoveryAgent.js';

const STATUS_BADGE = {
  supported: { label: 'Supported', cls: 'bg-[#edf7f0] text-[#14532d]' },
  login_required: { label: 'Login Required', cls: 'bg-amber-50 text-amber-800' },
  temporarily_unavailable: { label: 'Unavailable', cls: 'bg-[#f1ede2] text-[#5c6562]' },
  manual_access_required: { label: 'Manual Access', cls: 'bg-amber-50 text-amber-900' },
  unsupported: { label: 'Unsupported', cls: 'bg-rose-50 text-rose-700' },
};

export default function BrowserDiscoveryCard({
  userId,
  profile = null,
  resume = null,
  onJobsDiscovered,
  onClose,
}) {
  const [selected, setSelected] = useState(
    BROWSER_DISCOVERY_PORTALS.map((p) => p.id)
  );
  const [state, setState] = useState(null);
  const [running, setRunning] = useState(false);
  const stopRef = useRef(false);
  const stopModeRef = useRef('stopped');

  useEffect(() => {
    if (!userId) return;
    loadBrowserDiscoveryState(userId).then((saved) => {
      if (saved) setState(saved);
    });
  }, [userId]);

  const togglePortal = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const launch = async (existingState = null) => {
    const portals = existingState?.selectedPortals?.length
      ? existingState.selectedPortals
      : selected;
    if (portals.length === 0) return;

    stopRef.current = false;
    stopModeRef.current = 'stopped';
    setRunning(true);
    try {
      const final = await runBrowserDiscovery({
        userId,
        selectedPortals: portals,
        profile,
        resume,
        existingState,
        onProgress: (next) => setState(next),
        shouldStop: () => stopRef.current,
        getStopMode: () => stopModeRef.current,
      });
      setState(final);
      if (final?.totalSaved > 0 && onJobsDiscovered) {
        onJobsDiscovered();
      }
    } finally {
      setRunning(false);
    }
  };

  const handlePause = () => {
    stopModeRef.current = 'paused';
    stopRef.current = true;
  };

  const handleStop = () => {
    stopModeRef.current = 'stopped';
    stopRef.current = true;
  };

  const isPaused = !running && state?.status === 'paused';

  return (
    <section
      aria-label="Browser Discovery Agent"
      className="space-y-2.5 rounded-[6px] border border-[#e0d9cc] bg-white p-3 text-[11px]"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-[12px] font-bold text-[#114239]">Browser Discovery Agent</h3>
          <p className="text-[10px] text-[#5c6562]">
            Searches selected portals using your Chrome session &amp; pauses for login/CAPTCHA.
          </p>
        </div>
        {onClose && !running && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close browser discovery"
            className="rounded px-1 text-sm text-[#6c7572] hover:text-[#114239]"
          >
            ×
          </button>
        )}
      </div>

      <ul className="space-y-1.5">
        {BROWSER_DISCOVERY_PORTALS.map((portal) => {
          const info = state?.portalStatuses?.[portal.id];
          const statusKey = info?.status || portal.defaultStatus;
          const badge = STATUS_BADGE[statusKey] || STATUS_BADGE.temporarily_unavailable;
          const isCurrent = running && state?.currentPortalId === portal.id;
          return (
            <li
              key={portal.id}
              className={`flex items-center justify-between gap-2 rounded-[4px] border px-2 py-1.5 ${
                isCurrent ? 'border-[#114239] bg-[#edf7f0]/50' : 'border-[#ece6da] bg-[#faf8f4]'
              }`}
            >
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  disabled={running}
                  checked={selected.includes(portal.id)}
                  onChange={() => togglePortal(portal.id)}
                  className="h-3.5 w-3.5 rounded accent-[#114239]"
                />
                <span className="truncate font-semibold text-[#18221f]">{portal.name}</span>
                {info?.found > 0 && (
                  <span className="text-[10px] text-[#5c6562]">
                    {info.found} found / {info.saved} saved
                  </span>
                )}
              </label>
              <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${badge.cls}`}>
                {badge.label}
              </span>
            </li>
          );
        })}
      </ul>

      {state && (
        <div className="space-y-1 rounded-[4px] border border-[#e3dcd0] bg-[#faf7f0] px-2.5 py-2 text-[10px]">
          <p className="font-semibold text-[#114239]">{state.message}</p>
          <p className="text-[#5c6562]">
            Progress: {Math.min(state.currentIndex + (state.status === 'completed' ? 0 : 1), state.selectedPortals?.length || 1)}/{state.selectedPortals?.length || 0} portals · Found: {state.totalFound || 0} · Saved: {state.totalSaved || 0}
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {!running && !isPaused && (
          <button
            type="button"
            disabled={selected.length === 0}
            onClick={() => launch(null)}
            className="h-9 flex-1 rounded-[4px] bg-[#114239] px-3 text-[12px] font-semibold text-white transition hover:bg-[#0d332c] disabled:opacity-50"
          >
            Start Discovery
          </button>
        )}

        {running && (
          <>
            <button
              type="button"
              onClick={handlePause}
              className="h-8 flex-1 rounded-[4px] border border-[#d8d1c4] bg-white px-2.5 text-[11px] font-semibold text-[#114239] hover:bg-[#faf8f4]"
            >
              Pause
            </button>
            <button
              type="button"
              onClick={handleStop}
              className="h-8 flex-1 rounded-[4px] border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
            >
              Stop
            </button>
          </>
        )}

        {isPaused && (
          <>
            <button
              type="button"
              onClick={() => launch(state)}
              className="h-9 flex-1 rounded-[4px] bg-[#114239] px-3 text-[12px] font-semibold text-white hover:bg-[#0d332c]"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={() => setState((prev) => (prev ? { ...prev, status: 'stopped', message: 'Discovery stopped.' } : null))}
              className="h-9 rounded-[4px] border border-rose-200 bg-rose-50 px-3 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
            >
              Stop
            </button>
          </>
        )}
      </div>
    </section>
  );
}
