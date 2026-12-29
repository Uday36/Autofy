import { useState } from 'react';
import {
  formatClosingLabel,
  formatCompanySubtitle,
  formatExperienceLabel,
  formatPostingAge,
  getCompanyAvatarTheme,
  getFitMeta,
  getSkillFitSentence,
} from '../../utils/homeFeedHelpers.js';
import { IconBookmark, IconCrown } from '../ui/Icons.jsx';

function CompanyAvatar({ company, logoUrl, size = 'md' }) {
  const [imgError, setImgError] = useState(false);
  const avatar = getCompanyAvatarTheme(company);
  const sizeClass =
    size === 'lg' ? 'h-10 w-10 text-[15px]' : 'h-9 w-9 text-[13px]';
  if (logoUrl && !imgError && /^https?:\/\//i.test(logoUrl)) {
    return (
      <img
        src={logoUrl}
        alt=""
        onError={() => setImgError(true)}
        className={`${sizeClass} shrink-0 rounded-[4px] border border-[#ece6da] bg-white object-contain p-0.5`}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-[4px] font-bold ${avatar.bg} ${avatar.text}`}
    >
      {avatar.letter}
    </div>
  );
}

export function TopMatchCard({
  job,
  saved,
  embedded = false,
  onOpenJob,
  onToggleSave,
  onHideJob,
  onCopyLink,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const numericScore = Number(job.matchScore);
  const hasScore = Number.isFinite(numericScore) && numericScore > 0;
  const fit = hasScore ? getFitMeta(numericScore) : null;
  const postedLabel = formatPostingAge(job.postedAt);
  const closing = formatClosingLabel(job.closesAt);
  const subtitle = formatCompanySubtitle(job.company, job.location);
  const expLabel = formatExperienceLabel(job.experienceLevel);
  const skillSentence = job.matchExplanation || job.matchReason || getSkillFitSentence(job);
  const verifiedAge = job.lastVerifiedAt ? formatPostingAge(job.lastVerifiedAt).replace(/^Posted\s+/i, 'Verified ') : '';
  const freshnessHint =
    job.freshnessStatus === 'UNVERIFIED'
      ? 'Needs verification'
      : job.freshnessStatus === 'CLOSED'
        ? 'Closed'
        : verifiedAge;

  const containerClass = embedded
    ? 'relative bg-white px-3.5 pt-3.5 pb-4'
    : 'relative rounded-[6px] border border-[#e2dcd0] bg-white px-3.5 pt-3.5 pb-4 shadow-[0_1px_2px_rgba(17,66,57,0.04)]';

  return (
    <article className={containerClass}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#f0eafe] px-2.5 py-[3px] text-[11px] font-semibold text-[#5b3cc4]">
          <IconCrown className="h-3 w-3" />
          Top match
        </span>
        <button
          type="button"
          onClick={() => onToggleSave(job)}
          aria-label={saved ? 'Remove saved job' : 'Save job'}
          aria-pressed={saved}
          title={saved ? 'Saved' : 'Save job'}
          className={`flex h-7 w-7 items-center justify-center rounded-[4px] transition hover:bg-[#f6f2e9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15453b]/30 ${
            saved ? 'text-[#15453b]' : 'text-[#6c7572]'
          }`}
        >
          <IconBookmark className="h-4 w-4" filled={saved} />
        </button>
      </div>

      <div className="flex items-start gap-3">
        <CompanyAvatar company={job.company} logoUrl={job.companyLogo} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-[15px] font-bold leading-[1.3] tracking-[-0.015em] text-[#18221f]">
            {job.title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 truncate text-[12.5px] leading-snug text-[#5c6562]">
              {subtitle}
            </p>
          )}
          {(job.salary || expLabel || postedLabel) && (
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] leading-snug text-[#6a726f]">
              {job.salary && (
                <span className="font-semibold text-[#18221f]">{job.salary}</span>
              )}
              {expLabel && <span>{expLabel}</span>}
              {postedLabel && <span>{postedLabel}</span>}
            </p>
          )}
          {closing && (
            <p className="mt-0.5 text-[11.5px] leading-snug text-[#5c6562]">
              {closing.full}
            </p>
          )}
          {freshnessHint && (
            <p className={`mt-0.5 text-[11px] leading-snug ${
              job.freshnessStatus === 'UNVERIFIED' ? 'text-amber-700' : job.freshnessStatus === 'CLOSED' ? 'text-rose-700' : 'text-[#6a726f]'
            }`}>
              {freshnessHint}
            </p>
          )}
        </div>
      </div>

      {(hasScore || skillSentence) && (
        <div className="mt-3.5 flex items-center gap-1.5 text-[12.5px] leading-tight">
          {hasScore && fit && (
            <>
              <span
                aria-hidden="true"
                className={`inline-block h-4 w-4 shrink-0 rounded-full border-[2.5px] ${fit.ringClass}`}
              />
              <span className="font-semibold text-[#18221f]">
                {fit.label}
              </span>
              <span className="font-medium text-[#525b58]">
                ({Math.round(numericScore)}%)
              </span>
            </>
          )}
          {hasScore && skillSentence && <span className="text-[#8a928e]">·</span>}
          {skillSentence && (
            <span className="truncate text-[12px] text-[#4f5956]">{skillSentence}</span>
          )}
        </div>
      )}

      {(Array.isArray(job.matchedSkills) && job.matchedSkills.length > 0) || (Array.isArray(job.missingSkills) && job.missingSkills.length > 0) ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(job.matchedSkills || []).slice(0, 6).map((skill) => (
            <span
              key={skill}
              className="rounded-[4px] border border-[#d6eadb] bg-[#edf6ef] px-2 py-[3px] text-[11.5px] font-medium leading-none text-[#14532d]"
            >
              {skill}
            </span>
          ))}
          {(job.missingSkills || []).slice(0, 3).map((skill) => (
            <span
              key={`missing-${skill}`}
              className="rounded-[4px] border border-[#e2dcd0] bg-[#faf8f4] px-2 py-[3px] text-[11px] font-medium leading-none text-[#6a726f]"
              title="Missing from your saved profile"
            >
              +{skill}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-3.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onOpenJob(job)}
          className="flex h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[4px] bg-[#15453b] px-3 text-[13px] font-semibold text-white transition hover:bg-[#10362e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15453b] focus-visible:ring-offset-1"
        >
          <span>Open job</span>
          <span aria-hidden="true" className="tracking-tight text-white/80">
            &rsaquo;&rsaquo;&rsaquo;
          </span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="More job options"
            aria-expanded={menuOpen}
            className="flex h-[40px] w-[40px] items-center justify-center rounded-[4px] border border-[#dcd6ca] bg-white text-sm font-bold text-[#4c5652] transition hover:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15453b]/30"
          >
            ···
          </button>
          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 bottom-11 z-30 w-36 rounded-[6px] border border-[#ddd6c8] bg-white py-1 shadow-md"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onToggleSave(job);
                }}
                className="flex w-full px-3 py-1.5 text-left text-[11px] font-medium text-[#27312e] hover:bg-[#f6f2e9]"
              >
                {saved ? 'Remove saved' : 'Save job'}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onCopyLink(job);
                }}
                className="flex w-full px-3 py-1.5 text-left text-[11px] font-medium text-[#27312e] hover:bg-[#f6f2e9]"
              >
                Copy link
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onHideJob(job);
                }}
                className="flex w-full px-3 py-1.5 text-left text-[11px] font-medium text-[#9a3412] hover:bg-[#fef2f2]"
              >
                Hide job
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export function CompactJobCard({
  job,
  saved,
  opened,
  availabilityStatus = null,
  onOpenJob,
  onToggleSave,
}) {
  const numericScore = Number(job.matchScore);
  const hasScore = Number.isFinite(numericScore) && numericScore > 0;
  const fit = hasScore ? getFitMeta(numericScore) : null;
  const postedLabel = formatPostingAge(job.postedAt);
  const closing = formatClosingLabel(job.closesAt);
  const subtitle = formatCompanySubtitle(job.company, job.location);
  const expLabel = formatExperienceLabel(job.experienceLevel);

  const hasMetaRow = Boolean(
    job.salary ||
      expLabel ||
      postedLabel ||
      closing ||
      availabilityStatus === 'closed' ||
      (opened && availabilityStatus !== 'closed')
  );

  return (
    <li className="group relative flex items-center gap-2.5 border-t border-[#ece6da] bg-white px-3.5 py-3 transition first:border-t-0 hover:bg-[#fcfbf8]">
      <button
        type="button"
        onClick={() => onOpenJob(job)}
        className="flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15453b]/30"
        aria-label={`Open job ${job.title}${job.company ? ` at ${job.company}` : ''}`}
      >
        <div className="mt-0.5 shrink-0">
          <CompanyAvatar company={job.company} logoUrl={job.companyLogo} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[14px] font-bold leading-[1.28] tracking-[-0.01em] text-[#18221f] group-hover:text-[#15453b]">
            {job.title}
          </p>
          {subtitle && (
            <p className="mt-0.5 truncate text-[12px] leading-snug text-[#5c6562]">
              {subtitle}
            </p>
          )}
          {hasMetaRow && (
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] leading-snug text-[#6a726f]">
              {job.salary && (
                <span className="font-semibold text-[#18221f]">{job.salary}</span>
              )}
              {expLabel && <span>{expLabel}</span>}
              {postedLabel && <span>{postedLabel}</span>}
              {closing && (
                <span className="font-medium text-[#b45309]">{closing.short}</span>
              )}
              {availabilityStatus === 'closed' && (
                <span className="font-semibold text-rose-700">Closed</span>
              )}
              {availabilityStatus !== 'closed' && job.freshnessStatus === 'UNVERIFIED' && (
                <span className="font-medium text-amber-700">Unverified</span>
              )}
              {opened && availabilityStatus !== 'closed' && (
                <span className="font-medium text-[#14532d]">Opened</span>
              )}
            </p>
          )}
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-1.5 pl-1">
        {hasScore && fit && (
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span
              aria-hidden="true"
              className={`inline-block h-4 w-4 rounded-full border-[2.5px] ${fit.ringClass}`}
            />
            <span className="text-[12.5px] font-semibold text-[#18221f]">
              {Math.round(numericScore)}%
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => onToggleSave(job)}
          aria-label={saved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
          aria-pressed={saved}
          title={saved ? 'Saved' : 'Save job'}
          className={`flex h-6 w-6 items-center justify-center rounded-[4px] transition hover:bg-[#f2ede2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15453b]/30 ${
            saved
              ? 'text-[#15453b]'
              : 'w-0 overflow-hidden opacity-0 group-hover:w-6 group-hover:opacity-100 focus-visible:w-6 focus-visible:opacity-100 text-[#7c8581]'
          }`}
        >
          <IconBookmark className="h-3.5 w-3.5" filled={saved} />
        </button>
      </div>
    </li>
  );
}
