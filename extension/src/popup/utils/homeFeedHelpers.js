const AVATAR_THEMES = [
  { bg: 'bg-[#ede9fe]', text: 'text-[#5b21b6]' },
  { bg: 'bg-[#dbeafe]', text: 'text-[#1e40af]' },
  { bg: 'bg-[#fce7f3]', text: 'text-[#9d174d]' },
  { bg: 'bg-[#dcfce7]', text: 'text-[#166534]' },
  { bg: 'bg-[#fef3c7]', text: 'text-[#92400e]' },
  { bg: 'bg-[#e7e5e4]', text: 'text-[#292524]' },
  { bg: 'bg-[#cffafe]', text: 'text-[#155e75]' },
  { bg: 'bg-[#fee2e2]', text: 'text-[#991b1b]' },
];

export function getCompanyAvatarTheme(companyName = '') {
  const clean = String(companyName || '').trim();
  const letter = (clean.charAt(0) || 'J').toUpperCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) | 0;
  }
  const theme = AVATAR_THEMES[Math.abs(hash) % AVATAR_THEMES.length];
  return { letter, ...theme };
}

export function formatPostingAge(iso, nowMs = Date.now()) {
  if (!iso) return '';
  const ts = Date.parse(String(iso));
  if (Number.isNaN(ts)) return '';
  const diffDays = Math.floor(Math.max(0, nowMs - ts) / 86400000);
  if (diffDays <= 0) return 'Posted today';
  if (diffDays === 1) return 'Posted 1d ago';
  if (diffDays < 7) return `Posted ${diffDays}d ago`;
  const weeks = Math.floor(diffDays / 7);
  if (weeks < 4) return `Posted ${weeks}w ago`;
  try {
    const formatted = new Date(ts).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
    return `Posted ${formatted}`;
  } catch {
    return `Posted ${weeks}w ago`;
  }
}

/**
 * Formats a verified future closing date. Returns null whenever a job does NOT
 * include a real, valid closing date from its source (never fabricates deadlines).
 */
export function formatClosingLabel(closesAt, nowMs = Date.now()) {
  if (!closesAt) return null;
  const ts = Date.parse(String(closesAt));
  if (Number.isNaN(ts) || ts <= nowMs) return null;
  const diffMs = ts - nowMs;
  const diffHours = Math.ceil(diffMs / 3600000);
  const diffDays = Math.ceil(diffMs / 86400000);
  if (diffDays > 14) return null;

  let short = '';
  let full = '';
  if (diffHours <= 12) {
    short = `${Math.max(1, diffHours)}h`;
    full = diffHours <= 1 ? 'closes in <1 hour' : `closes in ${diffHours} hours`;
  } else if (diffHours <= 24) {
    short = 'Today';
    full = 'closes today';
  } else if (diffDays <= 2) {
    short = 'Tomorrow';
    full = 'closes tomorrow';
  } else if (diffDays <= 7) {
    try {
      short = new Date(ts).toLocaleDateString(undefined, { weekday: 'short' });
    } catch {
      short = `${diffDays}d`;
    }
    full = `closes in ${diffDays} days`;
  } else {
    short = `${diffDays}d`;
    full = `closes in ${diffDays} days`;
  }

  return {
    daysLeft: diffDays,
    hoursLeft: diffHours,
    short,
    full,
    urgent: diffDays <= 3,
  };
}

export function formatWorkModeLabel(mode = '') {
  switch (String(mode || '').toLowerCase()) {
    case 'remote':
      return 'Remote';
    case 'hybrid':
      return 'Hybrid';
    case 'onsite':
      return 'On-site';
    default:
      return '';
  }
}

export function formatExperienceLabel(level = '') {
  switch (String(level || '').toLowerCase()) {
    case 'intern':
      return 'Internship';
    case 'fresher':
      return 'Fresher';
    case 'entry':
      return 'Entry-level';
    case 'mid':
      return 'Mid-level';
    case 'senior':
      return 'Senior';
    default:
      return '';
  }
}

export function getFitMeta(matchScore = 0) {
  const score = Number(matchScore) || 0;
  if (score >= 55) {
    return {
      label: 'Strong fit',
      short: 'Strong',
      ringClass: 'border-[#16a34a]',
      textClass: 'text-[#114239]',
    };
  }
  if (score >= 25) {
    return {
      label: 'Good fit',
      short: 'Good',
      ringClass: 'border-[#0f766e]',
      textClass: 'text-[#1f5c52]',
    };
  }
  return {
    label: 'Match',
    short: 'Fair',
    ringClass: 'border-[#9ca3af]',
    textClass: 'text-[#525b58]',
  };
}

export function partitionClosingSoon(jobs = [], nowMs = Date.now()) {
  return (Array.isArray(jobs) ? jobs : [])
    .map((job) => ({
      job,
      closing: formatClosingLabel(job?.closesAt, nowMs),
    }))
    .filter((entry) => entry.closing !== null)
    .sort((a, b) => a.closing.daysLeft - b.closing.daysLeft);
}

export function buildFeedFooterText({ shownCount = 0, totalFound = 0, totalAvailable = 0 } = {}) {
  const shown = Math.max(0, Number(shownCount) || 0);
  const available = Math.max(shown, Number(totalFound) || 0, Number(totalAvailable) || 0);
  if (shown === 0) return '';
  if (available > shown) {
    return {
      primary: `That's your top ${shown}.`,
      secondary: `All ${available.toLocaleString()} live jobs`,
    };
  }
  return {
    primary: `Showing all ${shown} live job${shown === 1 ? '' : 's'}.`,
    secondary: '',
  };
}

export function getSkillFitSentence(job = {}) {
  const matched = Array.isArray(job.matchedSkills) ? job.matchedSkills.length : 0;
  const base = Number(job.skillBaseCount) || 0;
  if (matched > 0 && base > 0) {
    const denom = Math.max(base, matched);
    return `You have ${matched} of ${denom} skills`;
  }
  if (matched > 0) {
    return `${matched} matched skill${matched === 1 ? '' : 's'}`;
  }
  return 'Matches your profile keywords';
}

export function formatCompanySubtitle(company = '', location = '') {
  return [String(company || '').trim(), String(location || '').trim()]
    .filter(Boolean)
    .join(' · ');
}
