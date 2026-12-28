import { useCallback, useEffect, useRef, useState } from 'react';
import { AGENT_STAGES } from '../../../../../shared/constants.js';
import { runAutonomousApplication } from '../../../services/agentOrchestrator.js';
import {
  clearAgentSession,
  loadAgentSession,
} from '../../../services/agentSessionStore.js';
import { discoverJobs } from '../../../services/api.js';
import {
  APPLICATION_STATUS,
  APPLICATION_WORKFLOWS,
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
  const [appliedUrls, setAppliedUrls] = useState(new Set());

  const [agentSession, setAgentSession] = useState(null);
  const [agentRunning, setAgentRunning] = useState(false);
  const stopFlagRef = useRef(false);
  const stopReasonRef = useRef(AGENT_STAGES.STOPPED);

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
          setErrorMessage(res.error || 'Could not load jobs right now.');
          setJobs([]);
          return;
        }
        setJobs(Array.isArray(res.data?.jobs) ? res.data.jobs : []);
      } finally {
        setLoading(false);
      }
    },
    [onClearGlobalBanners, onUnauthorized]
  );

  useEffect(() => {
    runSearch();
    if (userId) {
      getApplicationHistory(userId, { workflow: APPLICATION_WORKFLOWS.AUTO_APPLY }).then((history) => {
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
        domain = '';
      }
      const record = buildApplicationRecord({
        userId,
        workflow: APPLICATION_WORKFLOWS.AUTO_APPLY,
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
      await saveApplicationRecord(userId, record, {
        workflow: APPLICATION_WORKFLOWS.AUTO_APPLY,
      });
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
          {loading ? 'Searching jobs...' : 'Find Matching Jobs'}
        </button>
      </form>

      {loading ? (
        <LoadingState message="Finding jobs..." />
      ) : jobs.length === 0 ? (
        <div className="rounded-[4px] border border-[#dcd5c8] bg-white p-5 text-center">
          <p className="text-[12px] font-medium text-[#5c6562]">
            {query.trim() || location.trim() ? 'No matching jobs found.' : 'No jobs found yet.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {jobs.map((job) => {
            const opened = appliedUrls.has(String(job.url || '').toLowerCase());
            const numericScore = Number(job.matchScore);
            const hasScore = Number.isFinite(numericScore) && numericScore > 0;
            const subtitle = [job.company, job.location].filter(Boolean).join(' · ');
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
                    {subtitle && (
                      <p className="truncate text-[10px] text-[#5c6562]">{subtitle}</p>
                    )}
                  </div>
                  {hasScore && (
                    <StatusBadge
                      label={`${Math.round(numericScore)}%`}
                      tone={numericScore >= 60 ? 'emerald' : numericScore >= 30 ? 'indigo' : 'slate'}
                      dot={false}
                    />
                  )}
                </div>

                {job.descriptionExcerpt && (
                  <p className="line-clamp-2 text-[10px] leading-relaxed text-[#6a726f]">
                    {job.descriptionExcerpt}
                  </p>
                )}

                {(job.postedAt || (job.matchedSkills || []).length > 0) && (
                  <div className="flex flex-wrap items-center gap-1">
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
                )}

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
