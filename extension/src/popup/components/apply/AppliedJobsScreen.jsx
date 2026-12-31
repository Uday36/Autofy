import { useCallback, useEffect, useState } from 'react';
import { APPLIED_JOBS_TTL_DAYS } from '../../../../../shared/constants.js';
import { fetchAppliedJobs } from '../../../services/api.js';
import { listConfirmedAppliedJobs } from '../../../services/appliedJobsStore.js';
import { IconArrowLeft, IconChevronRight } from '../ui/Icons.jsx';

function formatAppliedDate(raw = '') {
  const ts = Date.parse(raw);
  if (!Number.isFinite(ts)) return '';
  try {
    return new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(raw);
  }
}

/**
 * Simple, dedicated Applied Jobs history page scoped exclusively to confirmed
 * submissions retained for 3 days (server-side MongoDB TTL + local TTL pruning).
 * Never displays discovered, opened, prepared, filled, or unconfirmed items.
 */
export default function AppliedJobsScreen({ userId = '', onBack }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [localList, remoteRes] = await Promise.all([
        listConfirmedAppliedJobs(userId),
        fetchAppliedJobs({ limit: 100 }).catch(() => null),
      ]);

      const mergedByKey = new Map();
      if (remoteRes?.ok && Array.isArray(remoteRes.data?.items)) {
        for (const item of remoteRes.data.items) {
          if (item?.status !== 'submitted_confirmed') continue;
          const k = item.jobKey || item.jobUrl || item.id;
          if (k) mergedByKey.set(k, item);
        }
      } else if (remoteRes && !remoteRes.ok && remoteRes.status && remoteRes.status !== 404) {
        // Keep local confirmed list visible, surface soft error if backend failed
        setError('Could not refresh server history — showing locally confirmed applications.');
      }

      for (const item of localList || []) {
        if (item?.status !== 'submitted_confirmed') continue;
        const k = item.jobKey || item.jobUrl || item.id;
        if (k && !mergedByKey.has(k)) {
          mergedByKey.set(k, item);
        }
      }

      const merged = Array.from(mergedByKey.values()).sort(
        (a, b) => (Date.parse(b.appliedAt || '') || 0) - (Date.parse(a.appliedAt || '') || 0)
      );
      setItems(merged);
    } catch {
      setError('Unable to load applied jobs right now.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#15453b] hover:underline"
        >
          <IconArrowLeft className="h-3.5 w-3.5" />
          Back to Auto Apply
        </button>
        <span className="text-[11px] font-medium text-[#5c6562]">
          Kept for {APPLIED_JOBS_TTL_DAYS} days
        </span>
      </div>

      <div className="flex items-baseline justify-between border-b border-[#e5dfd3] pb-2">
        <h2 className="text-[14px] font-semibold text-[#18221f]">Applied Jobs</h2>
        <span
          data-testid="applied-jobs-count"
          className="text-[12px] font-semibold text-[#15453b]"
        >
          {items.length} confirmed
        </span>
      </div>

      {error && (
        <p className="rounded-[4px] border border-[#f2d0c9] bg-[#fdf3f1] px-2.5 py-2 text-[11px] text-[#9a3b26]">
          {error}
        </p>
      )}

      {loading ? (
        <p className="py-6 text-center text-[12px] text-[#5c6562]">Loading applied jobs...</p>
      ) : items.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-[12.5px] font-medium text-[#18221f]">No confirmed applications yet.</p>
          <p className="mt-1 text-[11px] text-[#5c6562]">
            Only applications with verified submission confirmation appear here. Records expire automatically after {APPLIED_JOBS_TTL_DAYS} days.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#ece6da] rounded-[4px] border border-[#e5dfd3] bg-white">
          {items.map((item) => (
            <li key={item.id || item.jobKey} className="space-y-1 px-3 py-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-semibold text-[#18221f]">
                    {item.jobTitle || 'Job application'}
                  </p>
                  <p className="truncate text-[11px] text-[#5c6562]">
                    {[item.companyName, item.portal].filter(Boolean).join(' · ') || 'Portal'}
                  </p>
                </div>
                <span className="shrink-0 rounded-[4px] bg-[#eaf3f0] px-1.5 py-0.5 text-[10px] font-semibold text-[#15453b]">
                  Submitted
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#6d7572]">
                <span>{formatAppliedDate(item.appliedAt)}</span>
                {item.jobUrl && /^https?:\/\//i.test(item.jobUrl) && (
                  <a
                    href={item.jobUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#15453b] hover:underline"
                  >
                    View job
                    <IconChevronRight className="h-3 w-3" />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
