import { SKILL_CATEGORIES } from '../../../../shared/constants.js';

/**
 * Computes real profile completion percentage strictly from the user's MongoDB profile.
 * Returns { percent, completedCount, totalCount, missingLabels }.
 */
export function computeProfileCompletion(profile) {
  if (!profile) {
    return {
      percent: 0,
      completedCount: 0,
      totalCount: 9,
      missingLabels: ['Full name', 'Email', 'Phone', 'Location', 'Links', 'Summary', 'Skills', 'Education', 'Experience / Projects'],
    };
  }

  const totalSkills = SKILL_CATEGORIES.reduce(
    (sum, cat) => sum + (Array.isArray(profile.skills?.[cat]) ? profile.skills[cat].length : 0),
    0
  );
  const hasLinks = Boolean(
    profile.links?.linkedin ||
      profile.links?.github ||
      profile.links?.portfolio ||
      profile.links?.otherWebsite
  );
  const hasExperienceOrProjects = Boolean(
    (profile.experience?.length || 0) > 0 ||
      (profile.internships?.length || 0) > 0 ||
      (profile.projects?.length || 0) > 0
  );

  const checks = [
    { label: 'Full name', done: Boolean(profile.personal?.fullName?.trim()) },
    { label: 'Email', done: Boolean(profile.personal?.email?.trim()) },
    { label: 'Phone', done: Boolean(profile.personal?.phone?.trim()) },
    { label: 'Location', done: Boolean(profile.personal?.location?.trim()) },
    { label: 'Links', done: hasLinks },
    { label: 'Summary', done: Boolean(profile.summary?.trim()) },
    { label: 'Skills', done: totalSkills > 0 },
    { label: 'Education', done: (profile.education?.length || 0) > 0 },
    { label: 'Experience / Projects', done: hasExperienceOrProjects },
  ];

  const completedCount = checks.filter((item) => item.done).length;
  const totalCount = checks.length;
  const percent = Math.round((completedCount / totalCount) * 100);
  const missingLabels = checks.filter((item) => !item.done).map((item) => item.label);

  return { percent, completedCount, totalCount, missingLabels };
}
