import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';

const STATUS_META = {
  in_progress: { label: 'In Progress', tone: 'indigo' },
  needs_attention: { label: 'Needs Attention', tone: 'amber' },
  incomplete: { label: 'Needs Attention', tone: 'amber' },
  failed: { label: 'Needs Attention', tone: 'amber' },
  ready_to_review: { label: 'Ready to Review', tone: 'emerald' },
  ready_to_submit: { label: 'Ready to Review', tone: 'emerald' },
  completed: { label: 'Ready to Review', tone: 'emerald' },
  paused: { label: 'Paused', tone: 'slate' },
  submitted_by_user: { label: 'Submitted by You', tone: 'emerald' },
};

function formatShortDate(iso) {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  try {
    return new Date(ts).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function HomeOverviewCard({
  hasResume = false,
  profilePercent = 0,
  recentApplications = [],
  onNavigate,
  onDeleteApplication,
  onMarkSubmitted,
}) {
  const readyScore = hasResume
    ? Math.min(100, Math.round(35 + profilePercent * 0.65))
    : Math.min(60, Math.round(profilePercent * 0.6));

  return (
    <div className="space-y-2.5">
      {/* Readiness Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Profile Readiness
            </p>
            <p className="text-xs font-semibold text-slate-900">
              {readyScore}% ready to autofill
            </p>
          </div>
          <StatusBadge
            label={hasResume ? 'Resume ready' : 'No resume'}
            tone={hasResume ? 'emerald' : 'amber'}
            dot={false}
          />
        </div>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all"
            style={{ width: `${readyScore}%` }}
          />
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => onNavigate('docs')}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[10px] font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            Docs &amp; AI
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile', { profileTab: 'profile' })}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[10px] font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            Profile
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile', { profileTab: 'answers' })}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[10px] font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            Saved Answers
          </button>
        </div>
      </section>

      {/* Recent Applications */}
      <section className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Recent Applications
          </h3>
          {recentApplications.length > 0 && (
            <span className="text-[10px] text-slate-500">{recentApplications.length}</span>
          )}
        </div>

        {recentApplications.length === 0 ? (
          <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[10px] leading-snug text-slate-500">
            No applications recorded yet. Open a job application page and autofill to start building your reusable history.
          </p>
        ) : (
          <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
            {recentApplications.slice(0, 6).map((app) => {
              const meta = STATUS_META[app.status] || {
                label: 'Saved',
                tone: 'slate',
              };
              const title = app.jobTitle || app.domain || 'Application';
              const subtitle = [
                app.companyName || app.domain || null,
                formatShortDate(app.date),
                app.filledCount > 0 ? `${app.filledCount} filled` : null,
              ]
                .filter(Boolean)
                .join(' · ');

              return (
                <li
                  key={app.id}
                  className="rounded-lg border border-slate-100 bg-slate-50/70 p-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-medium text-slate-900">
                        {title}
                      </p>
                      {subtitle && (
                        <p className="truncate text-[10px] text-slate-500">{subtitle}</p>
                      )}
                      {app.resumeRef?.fileName && (
                        <p className="truncate text-[10px] text-slate-400">
                          Resume: {app.resumeRef.fileName}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge label={meta.label} tone={meta.tone} dot={false} />
                      <div className="flex items-center gap-2">
                        {app.url && /^https?:\/\//i.test(app.url) && (
                          <a
                            href={app.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded text-[10px] font-medium text-indigo-600 transition hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                          >
                            Open
                          </a>
                        )}
                        {app.status !== 'submitted_by_user' && onMarkSubmitted && (
                          <button
                            type="button"
                            onClick={() => onMarkSubmitted(app.id)}
                            className="rounded text-[10px] font-medium text-emerald-700 transition hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                          >
                            Mark submitted
                          </button>
                        )}
                        {onDeleteApplication && (
                          <InlineConfirmDelete
                            label="Remove"
                            itemName={title}
                            onConfirm={() => onDeleteApplication(app.id)}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
