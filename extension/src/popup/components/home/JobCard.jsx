import { useState } from 'react';
import {
  formatClosingLabel,
  formatCompanySubtitle,
  formatPostingAge,
  getCompanyAvatarTheme,
  getFitMeta,
  getSkillFitSentence,
} from '../../utils/homeFeedHelpers.js';
import { IconBookmark, IconCrown } from '../ui/Icons.jsx';

export function TopMatchCard({
  job,
  saved,
  onOpenJob,
  onToggleSave,
  onHideJob,
  onCopyLink,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const avatar = getCompanyAvatarTheme(job.company);
  const fit = getFitMeta(job.matchScore);
  const postedLabel = formatPostingAge(job.postedAt);
  const closing = formatClosingLabel(job.closesAt);
  const subtitle = formatCompanySubtitle(job.company, job.location);
  const skillSentence = getSkillFitSentence(job);

  return (
    <article className="relative rounded-[6px] border border-[#e0d9cc] bg-white p-3.5 shadow-[0_1px_2px_rgba(17,66,57,0.04)]">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#efeafd] px-2.5 py-0.5 text-[11px] font-semibold text-[#5b3cc4]">
          <IconCrown className="h-3 w-3" />
          Top match
        </span>
        <button
          type="button"
          onClick={() => onToggleSave(job)}
          aria-label={saved ? 'Remove saved job' : 'Save job'}
          aria-pressed={saved}
          title={saved ? 'Saved' : 'Save job'}
          className={`flex h-7 w-7 items-center justify-center rounded-[4px] transition hover:bg-[#f6f2e9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30 ${
            saved ? 'text-[#114239]' : 'text-[#6c7572]'
          }`}
        >
          <IconBookmark className="h-4 w-4" filled={saved} />
        </button>
      </div>

      <div className="flex items-start gap-2.5">
        <div
          aria-hidden="true"
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] text-sm font-bold ${avatar.bg} ${avatar.text}`}
        >
          {avatar.letter}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-[14px] font-bold leading-snug text-[#18221f]">
            {job.title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 truncate text-[12px] text-[#5c6562]">{subtitle}</p>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px]">
            {job.salary && (
              <span className="font-semibold text-[#1f2926]">{job.salary}</span>
            )}
            {postedLabel && (
              <span className="text-[#727b77]">{postedLabel}</span>
            )}
          </div>
          {closing && (
            <p className="mt-0.5 text-[11px] font-medium text-[#b45309]">
              {closing.full}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-[12px]">
        <span
          aria-hidden="true"
          className={`inline-block h-3.5 w-3.5 shrink-0 rounded-full border-2 ${fit.ringClass}`}
        />
        <span className={`font-semibold ${fit.textClass}`}>{fit.label}</span>
        <span className="text-[#7d8582]">·</span>
        <span className="text-[#4f5956]">{skillSentence}</span>
      </div>

      {Array.isArray(job.matchedSkills) && job.matchedSkills.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {job.matchedSkills.slice(0, 5).map((skill) => (
            <span
              key={skill}
              className="rounded-[4px] border border-[#cde5d3] bg-[#edf7f0] px-2 py-0.5 text-[11px] font-medium text-[#14532d]"
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onOpenJob(job)}
          className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[4px] bg-[#114239] px-3 text-[12px] font-semibold text-white transition hover:bg-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239] focus-visible:ring-offset-1"
        >
          <span>Open job</span>
          <span aria-hidden="true" className="tracking-tight text-white/80">&rsaquo;&rsaquo;&rsaquo;</span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="More job options"
            aria-expanded={menuOpen}
            className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#d8d1c4] bg-white text-sm font-bold text-[#4c5652] transition hover:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
          >
            ···
          </button>
          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 bottom-10 z-30 w-36 rounded-[6px] border border-[#ddd6c8] bg-white py-1 shadow-md"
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
  onOpenJob,
  onToggleSave,
}) {
  const avatar = getCompanyAvatarTheme(job.company);
  const fit = getFitMeta(job.matchScore);
  const postedLabel = formatPostingAge(job.postedAt);
  const closing = formatClosingLabel(job.closesAt);
  const subtitle = formatCompanySubtitle(job.company, job.location);

  return (
    <li className="group flex items-start gap-2.5 border-b border-[#ece6da] bg-white px-3 py-2.5 transition hover:bg-[#fcfbf8] last:border-b-0">
      <button
        type="button"
        onClick={() => onOpenJob(job)}
        className="flex min-w-0 flex-1 items-start gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
        aria-label={`Open job ${job.title} at ${job.company}`}
      >
        <div
          aria-hidden="true"
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] text-sm font-bold ${avatar.bg} ${avatar.text}`}
        >
          {avatar.letter}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-bold leading-snug text-[#18221f] group-hover:text-[#114239]">
            {job.title}
          </p>
          {subtitle && (
            <p className="truncate text-[11px] text-[#5c6562]">{subtitle}</p>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
            {job.salary && (
              <span className="font-semibold text-[#232d2a]">{job.salary}</span>
            )}
            {postedLabel && (
              <span className="text-[#727b77]">{postedLabel}</span>
            )}
            {closing && (
              <span className="font-medium text-[#b45309]">{closing.short}</span>
            )}
            {opened && (
              <span className="rounded bg-[#edf7f0] px-1.5 py-0.5 text-[10px] font-medium text-[#14532d]">
                Opened
              </span>
            )}
          </div>
        </div>
      </button>

      <div className="flex shrink-0 flex-col items-end justify-between gap-1.5 pt-0.5">
        <button
          type="button"
          onClick={() => onToggleSave(job)}
          aria-label={saved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
          aria-pressed={saved}
          className={`flex h-6 w-6 items-center justify-center rounded-[4px] transition hover:bg-[#f2ede2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30 ${
            saved ? 'text-[#114239]' : 'text-[#87908c]'
          }`}
        >
          <IconBookmark className="h-3.5 w-3.5" filled={saved} />
        </button>

        <div className="flex items-center gap-1 whitespace-nowrap">
          <span
            aria-hidden="true"
            className={`inline-block h-3 w-3 rounded-full border-2 ${fit.ringClass}`}
          />
          <span className={`text-[11px] font-semibold ${fit.textClass}`}>
            {fit.short}
          </span>
        </div>
      </div>
    </li>
  );
}
