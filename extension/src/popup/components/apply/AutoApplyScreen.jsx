import { useCallback, useEffect, useRef, useState } from 'react';
import { AGENT_STAGES } from '../../../../../shared/constants.js';
import { getPlatformCompatibilityMatrix } from '../../../content/adapters/index.js';
import { runAutonomousApplication } from '../../../services/agentOrchestrator.js';
import {
  clearAgentSession,
  loadAgentSession,
} from '../../../services/agentSessionStore.js';
import { discoverJobs } from '../../../services/api.js';
import {
  APPLICATION_STATUS,
  buildApplicationRecord,
  getApplicationHistory,
  saveApplicationRecord,
} from '../../../services/applicationHistory.js';
import { canAutoFillAiAnswers } from '../../utils/fillWorkflow.js';
import Banner from '../ui/Banner.jsx';
import { IconSearch } from '../ui/Icons.jsx';
import LoadingState from '../ui/LoadingState.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';
import AgentProgressCard from './AgentProgressCard.jsx';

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
  profile = null,
  preferences = null,
  onStartFillOnNewTab,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const userId = user?.id || user?._id || '';
  const allowAiAnswers = canAutoFillAiAnswers(preferences || {});

  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [jobs, setJobs] = useState([]);
  const [sources, setSources] = useState([]);
  const [derivedSkills, setDerivedSkills] = useState([]);
  const [queryUsed, setQueryUsed] = useState('');
  const [appliedUrls, setAppliedUrls] = useState(new Set());
  const [showPlatforms, setShowPlatforms] = useState(false);

  const [agentSession, setAgentSession] = useState(null);
  const [agentRunning, setAgentRunning] = useState(false);
  const stopFlagRef = useRef(false);
  const stopReasonRef = useRef(AGENT_STAGES.STOPPED);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const platforms = getPlatformCompatibilityMatrix();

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
      loadAgentSession(userId).then((saved) => {
        if (saved && saved.stage !== AGENT_STAGES.STOPPED) {
          setAgentSession(saved);
        }
      });
    }
  }, [runSearch, userId]);

  const handleSubmit = (event) => {
    event.preventDefault();
    runSearch({ q: query.trim(), loc: location.trim() });
  };

  const launchAgent = async ({ job, existingSession = null }) => {
    if (!existingSession && (!job?.url || !/^https?:\/\//i.test(job.url))) {
      setErrorMessage('Job listing does not have a valid official application URL.');
      return;
    }

    stopFlagRef.current = false;
    stopReasonRef.current = AGENT_STAGES.STOPPED;
    setErrorMessage('');
    setInfoMessage('');
    setAgentRunning(true);

    if (!existingSession && userId) {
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
        location: job.location,
        status: APPLICATION_STATUS.IN_PROGRESS,
        resume,
        plan: [],
        fillResults: [],
      });
      await saveApplicationRecord(userId, record);
      setAppliedUrls((prev) => new Set([...prev, job.url.toLowerCase()]));
    }

    try {
      const finalSession = await runAutonomousApplication({
        userId,
        job: job || existingSession?.job,
        existingSession,
        profile,
        resume,
        allowAiAnswers,
        onProgress: (next) => setAgentSession(next),
        shouldStop: () => stopFlagRef.current,
        getStopReason: () => stopReasonRef.current,
      });
      setAgentSession(finalSession);
      if (finalSession?.stage === AGENT_STAGES.READY_FOR_REVIEW) {
        setInfoMessage('Application ready for your final review. Submit manually when ready.');
      }
    } finally {
      setAgentRunning(false);
    }
  };

  const handleApply = (job) => {
    launchAgent({ job });
  };

  const handlePause = () => {
    stopReasonRef.current = AGENT_STAGES.PAUSED;
    stopFlagRef.current = true;
  };

  const handleStop = () => {
    stopReasonRef.current = AGENT_STAGES.STOPPED;
    stopFlagRef.current = true;
  };

  const handleResume = () => {
    if (!agentSession) return;
    launchAgent({ job: agentSession.job, existingSession: agentSession });
  };

  const handleDismissSession = async () => {
    if (userId) {
      await clearAgentSession(userId);
    }
    setAgentSession(null);
  };

  return (
    <div className="space-y-3">
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={infoMessage} onDismiss={() => setInfoMessage('')} />
      )}

      {/* Live Autonomous Agent Progress Card */}
      <AgentProgressCard
        session={agentSession}
        running={agentRunning}
        onPause={handlePause}
        onStop={handleStop}
        onResume={handleResume}
        onOpenFillReview={() => onStartFillOnNewTab && onStartFillOnNewTab()}
        onDismiss={handleDismissSession}
      />

      <form
        onSubmit={handleSubmit}
        className="space-y-2 rounded-[4px] border border-[#dcd5c8] bg-white p-3"
      >
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Role or skill"
            aria-label="Filter jobs by role or skill"
            className="h-8 w-full rounded-[4px] border border-[#d7d0c3] px-2.5 text-[11px] text-[#18221f] outline-none focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g. Remote)"
            aria-label="Filter jobs by location"
            className="h-8 w-full rounded-[4px] border border-[#d7d0c3] px-2.5 text-[11px] text-[#18221f] outline-none focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[4px] bg-[#114239] px-3 text-xs font-semibold text-white transition hover:bg-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/40 disabled:opacity-60"
        >
          <IconSearch className="h-3.5 w-3.5" />
          {loading ? 'Searching live jobs...' : 'Find Matching Jobs'}
        </button>

        <div className="flex items-center justify-between gap-2 text-[10px] text-[#5c6562]">
          <span className="truncate">
            {queryUsed ? `Matched: ${queryUsed}` : 'Matches against saved profile & resume'}
            {derivedSkills.length > 0 ? ` · ${derivedSkills.slice(0, 3).join(', ')}` : ''}
          </span>
          <button
            type="button"
            onClick={() => setShowPlatforms((prev) => !prev)}
            className="shrink-0 font-semibold text-[#114239] hover:underline"
          >
            {showPlatforms ? 'Hide platforms' : 'Platforms'}
          </button>
        </div>

        {showPlatforms && (
          <ul className="max-h-36 space-y-1 overflow-y-auto rounded-[4px] border border-[#ece6da] bg-[#faf8f4] p-2 text-[10px]">
            {platforms.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2">
                <span className="truncate font-medium text-[#18221f]">{p.id}</span>
                <span
                  className={
                    p.supportTier === 'supported_generic'
                      ? 'text-[#14532d]'
                      : p.supportTier === 'unsupported'
                        ? 'text-rose-700'
                        : 'text-amber-800'
                  }
                >
                  {p.supportTier === 'supported_generic'
                    ? 'Supported (generic)'
                    : p.supportTier === 'unsupported'
                      ? 'Unsupported'
                      : 'Partial'}
                </span>
              </li>
            ))}
          </ul>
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
        <div className="rounded-[4px] border border-[#dcd5c8] bg-white p-4 text-center">
          <p className="text-xs font-semibold text-[#18221f]">No live matching jobs found</p>
          <p className="mt-1 text-[10px] text-[#5c6562]">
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
                className="space-y-1.5 rounded-[4px] border border-[#dcd5c8] bg-white p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xs font-bold leading-snug text-[#18221f]">
                      {job.title}
                    </h3>
                    <p className="truncate text-[10px] text-[#5c6562]">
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
                  <p className="line-clamp-2 text-[10px] leading-relaxed text-[#6a726f]">
                    {job.descriptionExcerpt}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-1">
                  <span className="rounded bg-[#f1ede2] px-1.5 py-0.5 text-[10px] font-medium text-[#3b4441]">
                    {job.source}
                  </span>
                  {job.postedAt && (
                    <span className="text-[10px] text-[#6a726f]">
                      {formatShortDate(job.postedAt)}
                    </span>
                  )}
                  {(job.matchedSkills || []).slice(0, 3).map((skill) => (
                    <span
                      key={skill}
                      className="rounded bg-[#edf7f0] px-1.5 py-0.5 text-[10px] font-medium text-[#14532d]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={agentRunning}
                  onClick={() => handleApply(job)}
                  className={`h-9 w-full rounded-[4px] px-3 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/40 disabled:opacity-60 ${
                    opened
                      ? 'border border-[#cde5d3] bg-[#edf7f0] text-[#14532d] hover:bg-[#dff1e5]'
                      : 'bg-[#114239] text-white hover:bg-[#0d332c]'
                  }`}
                >
                  {opened ? 'Opened · Re-run & Review' : 'Apply on Official Site'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
