import { useCallback, useEffect, useState } from 'react';
import { discoverJobs } from '../../../services/api.js';
import {
  APPLICATION_STATUS,
  buildApplicationRecord,
  getApplicationHistory,
  saveApplicationRecord,
} from '../../../services/applicationHistory.js';
import Banner from '../ui/Banner.jsx';
import { IconSearch } from '../ui/Icons.jsx';
import LoadingState from '../ui/LoadingState.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';

function formatShortDate(iso) {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  try {
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export default function AutoApplyScreen({
  user,
  resume = null,
  onStartFillOnNewTab,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const userId = user?.id || user?._id || '';

  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [jobs, setJobs] = useState([]);
  const [sources, setSources] = useState([]);
  const [derivedSkills, setDerivedSkills] = useState([]);
  const [queryUsed, setQueryUsed] = useState('');
  const [appliedUrls, setAppliedUrls] = useState(new Set());

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const runSearch = useCallback(
    async ({ q = '', loc = '' } = {}) => {
      if (onClearGlobalBanners) onClearGlobalBanners();
      setErrorMessage('');
      setInfoMessage('');
      setLoading(true);
      try {
        const res = await discoverJobs({ query: q, location: loc, limit: 25 });
        if (!res.ok) {
          if (res.status === 401 && onUnauthorized) {
            onUnauthorized(res.error);
            return;
          }
          setErrorMessage(res.error || 'Could not fetch live job openings.');
          setJobs([]);
          setSources([]);
          return;
        }
        setJobs(Array.isArray(res.data?.jobs) ? res.data.jobs : []);
        setSources(Array.isArray(res.data?.sources) ? res.data.sources : []);
        setDerivedSkills(Array.isArray(res.data?.derivedSkills) ? res.data.derivedSkills : []);
        setQueryUsed(res.data?.queryUsed || '');
      } finally {
        setLoading(false);
      }
    },
    [onClearGlobalBanners, onUnauthorized]
  );

  useEffect(() => {
    runSearch();
    if (userId) {
      getApplicationHistory(userId).then((history) => {
        const urls = new Set(
          (history || [])
            .map((item) => String(item.url || '').toLowerCase())
            .filter(Boolean)
        );
        setAppliedUrls(urls);
      });
    }
  }, [runSearch, userId]);

  const handleSubmit = (event) => {
    event.preventDefault();
    runSearch({ q: query.trim(), loc: location.trim() });
  };

  const handleApply = async (job) => {
    if (!job?.url || !/^https?:\/\//i.test(job.url)) {
      setErrorMessage('Job listing does not have a valid official application URL.');
      return;
    }

    if (userId) {
      let domain = '';
      try {
        domain = new URL(job.url).hostname.replace(/^www\./i, '');
      } catch {
        domain = job.source || '';
      }
      const record = buildApplicationRecord({
        userId,
        url: job.url,
        domain,
        companyName: job.company,
        jobTitle: job.title,
        status: APPLICATION_STATUS.IN_PROGRESS,
        resume,
        plan: [],
        fillResults: [],
      });
      await saveApplicationRecord(userId, record);
      setAppliedUrls((prev) => new Set([...prev, job.url.toLowerCase()]));
    }

    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      await chrome.tabs.create({ url: job.url, active: true });
    } else if (typeof window !== 'undefined') {
      window.open(job.url, '_blank', 'noopener,noreferrer');
    }

    setInfoMessage('Opened official application page. Sign in if prompted, then click Fill Application.');
    if (onStartFillOnNewTab) {
      onStartFillOnNewTab();
    }
  };

  return (
    <div className="space-y-3">
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={infoMessage} onDismiss={() => setInfoMessage('')} />
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-2 rounded-xl border border-slate-200 bg-white p-3"
      >
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Role or skill"
            aria-label="Filter jobs by role or skill"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g. Remote)"
            aria-label="Filter jobs by location"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
        >
          <IconSearch className="h-3.5 w-3.5" />
          {loading ? 'Searching live jobs...' : 'Find Matching Jobs'}
        </button>

        {(queryUsed || derivedSkills.length > 0) && (
          <p className="text-[10px] text-slate-500">
            Matched against: <span className="font-medium text-slate-700">{queryUsed}</span>
            {derivedSkills.length > 0 ? ` · ${derivedSkills.slice(0, 4).join(', ')}` : ''}
          </p>
        )}

        {sources.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {sources.map((src) => (
              <StatusBadge
                key={src.id}
                label={`${src.name}: ${src.ok ? src.count : 'offline'}`}
                tone={src.ok ? 'emerald' : 'amber'}
                dot={false}
              />
            ))}
          </div>
        )}
      </form>

      {loading ? (
        <LoadingState message="Finding real job openings matching your resume..." />
      ) : jobs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center">
          <p className="text-xs font-medium text-slate-800">No live matching jobs found</p>
          <p className="mt-1 text-[10px] text-slate-500">
            Try a broader keyword or clear the location filter. Autofy only displays real job listings from live sources.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {jobs.map((job) => {
            const opened = appliedUrls.has(String(job.url || '').toLowerCase());
            return (
              <li
                key={job.id}
                className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xs font-semibold leading-snug text-slate-900">
                      {job.title}
                    </h3>
                    <p className="truncate text-[10px] text-slate-600">
                      {job.company} · {job.location}
                    </p>
                  </div>
                  <StatusBadge
                    label={`${job.matchScore}% match`}
                    tone={job.matchScore >= 60 ? 'emerald' : job.matchScore >= 30 ? 'indigo' : 'slate'}
                    dot={false}
                  />
                </div>

                {job.descriptionExcerpt && (
                  <p className="line-clamp-2 text-[10px] leading-relaxed text-slate-500">
                    {job.descriptionExcerpt}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-1">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                    {job.source}
                  </span>
                  {job.postedAt && (
                    <span className="text-[10px] text-slate-500">
                      {formatShortDate(job.postedAt)}
                    </span>
                  )}
                  {(job.matchedSkills || []).slice(0, 3).map((skill) => (
                    <span
                      key={skill}
                      className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleApply(job)}
                  className={`w-full rounded-lg px-3 py-1.5 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    opened
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  {opened ? 'Opened · Re-open & Fill' : 'Apply on Official Site'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
