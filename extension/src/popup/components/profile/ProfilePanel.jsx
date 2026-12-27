import { useCallback, useEffect, useState } from 'react';
import { SKILL_CATEGORIES } from '../../../../../shared/constants.js';
import {
  fetchProfile,
  fetchResumeProfileComparison,
  syncProfileFromResume,
  updateProfileSection,
} from '../../../services/api.js';
import Banner from '../ui/Banner.jsx';
import PersonalSection from './PersonalSection.jsx';
import RepeatableEntriesSection from './RepeatableEntriesSection.jsx';
import ResumeSyncModal from './ResumeSyncModal.jsx';
import SkillsSection from './SkillsSection.jsx';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'personal', label: 'Personal' },
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Work' },
  { id: 'more', label: 'More' },
];

const EDUCATION_FIELDS = [
  { key: 'institution', label: 'Institution', placeholder: 'University / College' },
  { key: 'degree', label: 'Degree', placeholder: 'B.Tech, M.S., etc.' },
  { key: 'field', label: 'Field of study', placeholder: 'Computer Science' },
  { key: 'startYear', label: 'Start year', placeholder: '2021' },
  { key: 'endYear', label: 'End year', placeholder: '2025' },
  { key: 'grade', label: 'Grade / GPA', placeholder: '8.7 CGPA' },
];

const EXPERIENCE_FIELDS = [
  { key: 'company', label: 'Company', placeholder: 'Organization name' },
  { key: 'jobTitle', label: 'Job title', placeholder: 'Software Engineer' },
  { key: 'employmentType', label: 'Employment type', placeholder: 'Full-time / Internship / Contract' },
  { key: 'location', label: 'Location', placeholder: 'City / Remote' },
  { key: 'startDate', label: 'Start date', placeholder: 'Jun 2024' },
  { key: 'endDate', label: 'End date', placeholder: 'Present' },
  { key: 'current', label: 'Currently working here', type: 'checkbox' },
  { key: 'responsibilities', label: 'Responsibilities', type: 'lines' },
];

const PROJECT_FIELDS = [
  { key: 'name', label: 'Project name', placeholder: 'Project title' },
  { key: 'description', label: 'Description', type: 'textarea' },
  { key: 'technologies', label: 'Technologies', type: 'list', placeholder: 'React, Node.js, MongoDB' },
  { key: 'projectUrl', label: 'Project URL', type: 'url', placeholder: 'https://...' },
  { key: 'githubUrl', label: 'GitHub URL', type: 'url', placeholder: 'https://github.com/...' },
];

const CERTIFICATION_FIELDS = [
  { key: 'name', label: 'Certification name', placeholder: 'AWS Cloud Practitioner' },
  { key: 'issuer', label: 'Issuer', placeholder: 'Amazon Web Services' },
  { key: 'date', label: 'Date', placeholder: '2025' },
  { key: 'credentialUrl', label: 'Credential URL', type: 'url', placeholder: 'https://...' },
];

const ACHIEVEMENT_FIELDS = [
  { key: 'title', label: 'Title', placeholder: 'Award or accomplishment' },
  { key: 'description', label: 'Description', type: 'textarea' },
  { key: 'date', label: 'Date', placeholder: '2024' },
];

const LANGUAGE_FIELDS = [
  { key: 'name', label: 'Language', placeholder: 'English' },
  { key: 'proficiency', label: 'Proficiency', placeholder: 'Native / Fluent / Professional' },
];

function cloneProfile(profile) {
  return JSON.parse(JSON.stringify(profile));
}

function countAllSkills(skills) {
  return SKILL_CATEGORIES.reduce((sum, key) => sum + (skills?.[key]?.length || 0), 0);
}

function buildSectionPatch(tabId, draft) {
  if (tabId === 'personal') {
    return {
      personal: draft.personal,
      links: draft.links,
      summary: draft.summary,
    };
  }
  if (tabId === 'skills') {
    return { skills: draft.skills };
  }
  if (tabId === 'experience') {
    return {
      experience: draft.experience,
      internships: draft.internships,
    };
  }
  if (tabId === 'more') {
    return {
      education: draft.education,
      projects: draft.projects,
      certifications: draft.certifications,
      achievements: draft.achievements,
      languages: draft.languages,
    };
  }
  return null;
}

function sanitizeRepeatableEntries(entries) {
  return (entries || []).map((entry) => {
    const clean = { ...entry };
    if (String(clean.id || '').startsWith('local-')) {
      delete clean.id;
    }
    return clean;
  });
}

function preparePatchForApi(patch) {
  const prepared = { ...patch };
  for (const key of [
    'education',
    'experience',
    'internships',
    'projects',
    'certifications',
    'achievements',
    'languages',
  ]) {
    if (Array.isArray(prepared[key])) {
      prepared[key] = sanitizeRepeatableEntries(prepared[key]);
    }
  }
  return prepared;
}

export default function ProfilePanel({
  embedded = false,
  onBack,
  onOpenResume,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const [loading, setLoading] = useState(true);
  const [savedProfile, setSavedProfile] = useState(null);
  const [draft, setDraft] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [dirty, setDirty] = useState(false);

  const [saving, setSaving] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncApplying, setSyncApplying] = useState(false);
  const [comparison, setComparison] = useState(null);

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    const result = await fetchProfile();
    if (!result.ok) {
      setLoading(false);
      if (result.status === 401 && onUnauthorized) {
        onUnauthorized(result.error);
        return;
      }
      setErrorMessage(result.error || 'Unable to load professional profile.');
      return;
    }

    const next = result.data.profile;
    setSavedProfile(cloneProfile(next));
    setDraft(cloneProfile(next));
    setDirty(false);
    setLoading(false);
  }, [onUnauthorized]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const markDirtyUpdate = (updater) => {
    setDraft((prev) => {
      const next = cloneProfile(prev);
      updater(next);
      return next;
    });
    setDirty(true);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleCancel = () => {
    if (savedProfile) {
      setDraft(cloneProfile(savedProfile));
    }
    setDirty(false);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleSave = async () => {
    const rawPatch = buildSectionPatch(activeTab, draft);
    if (!rawPatch) {
      return;
    }

    setSaving(true);
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const result = await updateProfileSection(preparePatchForApi(rawPatch));
      if (!result.ok) {
        if (result.status === 401 && onUnauthorized) {
          onUnauthorized(result.error);
          return;
        }
        setErrorMessage(result.error || 'Unable to save profile changes.');
        return;
      }

      const next = result.data.profile;
      setSavedProfile(cloneProfile(next));
      setDraft(cloneProfile(next));
      setDirty(false);
      setSuccessMessage('Profile saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenSync = async () => {
    setErrorMessage('');
    setSuccessMessage('');
    setSyncLoading(true);

    try {
      const result = await fetchResumeProfileComparison();
      if (!result.ok) {
        if (result.status === 401 && onUnauthorized) {
          onUnauthorized(result.error);
          return;
        }
        setErrorMessage(result.error || 'Unable to compare resume with profile.');
        return;
      }

      setComparison(result.data);
    } finally {
      setSyncLoading(false);
    }
  };

  const handleApplySync = async (decisions) => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');
    setSyncApplying(true);

    try {
      const result = await syncProfileFromResume(decisions);
      if (!result.ok) {
        if (result.status === 401 && onUnauthorized) {
          onUnauthorized(result.error);
          return;
        }
        setErrorMessage(result.error || 'Unable to apply resume synchronization.');
        return;
      }

      const next = result.data.profile;
      setSavedProfile(cloneProfile(next));
      setDraft(cloneProfile(next));
      setDirty(false);
      setComparison(null);
      setSuccessMessage(
        `Applied ${result.data.appliedCount} change${result.data.appliedCount === 1 ? '' : 's'} from resume.`
      );
    } finally {
      setSyncApplying(false);
    }
  };

  const handleTabChange = (nextTabId) => {
    if (dirty && nextTabId !== activeTab) {
      setErrorMessage('Save or cancel your current section changes before switching tabs.');
      return;
    }
    setErrorMessage('');
    setActiveTab(nextTabId);
  };

  if (comparison) {
    return (
      <div className="space-y-2.5">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] text-rose-700"
          >
            {errorMessage}
          </div>
        )}
        <ResumeSyncModal
          comparison={comparison}
          applying={syncApplying}
          onApply={handleApplySync}
          onCancel={() => {
            setErrorMessage('');
            setComparison(null);
          }}
        />
      </div>
    );
  }

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Professional Profile</h2>
          <p className="text-[11px] text-slate-500">Saved securely to your account</p>
        </div>
        {!embedded && onBack && (
          <button
            type="button"
            onClick={onBack}
            disabled={saving || syncLoading}
            className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
          >
            Back
          </button>
        )}
      </div>

      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={successMessage} onDismiss={() => setSuccessMessage('')} />
      )}

      {loading || !draft ? (
        <div className="py-6 text-center">
          <div className="mx-auto mb-2 h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
          <p className="text-xs text-slate-500">Loading profile...</p>
        </div>
      ) : (
        <>
          <div className="flex gap-1 overflow-x-auto pb-0.5">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="max-h-80 space-y-3 overflow-y-auto pr-0.5">
            {activeTab === 'overview' && (
              <div className="space-y-2.5">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-semibold text-slate-900">
                    {draft.personal.fullName || 'Name not added yet'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {[draft.personal.email, draft.personal.location].filter(Boolean).join(' · ') ||
                      'Add contact details in the Personal tab or sync from your resume.'}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-lg border border-slate-100 bg-white p-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {countAllSkills(draft.skills)}
                    </p>
                    <p className="text-[10px] text-slate-500">Skills</p>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-white p-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {(draft.experience?.length || 0) + (draft.internships?.length || 0)}
                    </p>
                    <p className="text-[10px] text-slate-500">Roles</p>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-white p-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {draft.projects?.length || 0}
                    </p>
                    <p className="text-[10px] text-slate-500">Projects</p>
                  </div>
                </div>

                <div className="space-y-1.5 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3">
                  <p className="text-xs font-medium text-slate-800">Smart Resume Sync</p>
                  <p className="text-[11px] text-slate-500">
                    Compare your uploaded resume with your profile and approve each change individually. Manual edits are protected.
                  </p>
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={handleOpenSync}
                      disabled={syncLoading}
                      className="flex-1 rounded-md bg-indigo-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                    >
                      {syncLoading ? 'Comparing...' : 'Sync from resume'}
                    </button>
                    <button
                      type="button"
                      onClick={onOpenResume}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Manage resume
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'personal' && (
              <PersonalSection
                personal={draft.personal}
                links={draft.links}
                summary={draft.summary}
                fieldOrigins={draft.fieldOrigins}
                onChangePersonal={(field, val) =>
                  markDirtyUpdate((next) => {
                    next.personal[field] = val;
                  })
                }
                onChangeLinks={(field, val) =>
                  markDirtyUpdate((next) => {
                    next.links[field] = val;
                  })
                }
                onChangeSummary={(val) =>
                  markDirtyUpdate((next) => {
                    next.summary = val;
                  })
                }
              />
            )}

            {activeTab === 'skills' && (
              <SkillsSection
                skills={draft.skills}
                onChangeSkills={(category, list) =>
                  markDirtyUpdate((next) => {
                    next.skills[category] = list;
                  })
                }
              />
            )}

            {activeTab === 'experience' && (
              <div className="space-y-4">
                <RepeatableEntriesSection
                  title="Work Experience"
                  addLabel="Add role"
                  entries={draft.experience}
                  fields={EXPERIENCE_FIELDS}
                  getTitle={(e) => e.jobTitle || e.company}
                  getSubtitle={(e) => [e.company, e.startDate, e.endDate].filter(Boolean).join(' · ')}
                  onChange={(list) =>
                    markDirtyUpdate((next) => {
                      next.experience = list;
                    })
                  }
                />
                <div className="border-t border-slate-100 pt-3">
                  <RepeatableEntriesSection
                    title="Internships"
                    addLabel="Add internship"
                    entries={draft.internships}
                    fields={EXPERIENCE_FIELDS}
                    getTitle={(e) => e.jobTitle || e.company}
                    getSubtitle={(e) =>
                      [e.company, e.startDate, e.endDate].filter(Boolean).join(' · ')
                    }
                    onChange={(list) =>
                      markDirtyUpdate((next) => {
                        next.internships = list;
                      })
                    }
                  />
                </div>
              </div>
            )}

            {activeTab === 'more' && (
              <div className="space-y-4">
                <RepeatableEntriesSection
                  title="Education"
                  addLabel="Add"
                  entries={draft.education}
                  fields={EDUCATION_FIELDS}
                  getTitle={(e) => e.institution || e.degree}
                  getSubtitle={(e) =>
                    [e.degree, e.field, e.startYear && `${e.startYear}-${e.endYear || ''}`]
                      .filter(Boolean)
                      .join(' · ')
                  }
                  onChange={(list) =>
                    markDirtyUpdate((next) => {
                      next.education = list;
                    })
                  }
                />
                <div className="border-t border-slate-100 pt-3">
                  <RepeatableEntriesSection
                    title="Projects"
                    addLabel="Add"
                    entries={draft.projects}
                    fields={PROJECT_FIELDS}
                    getTitle={(e) => e.name}
                    getSubtitle={(e) => (e.technologies || []).join(', ')}
                    onChange={(list) =>
                      markDirtyUpdate((next) => {
                        next.projects = list;
                      })
                    }
                  />
                </div>
                <div className="border-t border-slate-100 pt-3">
                  <RepeatableEntriesSection
                    title="Certifications"
                    addLabel="Add"
                    entries={draft.certifications}
                    fields={CERTIFICATION_FIELDS}
                    getTitle={(e) => e.name}
                    getSubtitle={(e) => [e.issuer, e.date].filter(Boolean).join(' · ')}
                    onChange={(list) =>
                      markDirtyUpdate((next) => {
                        next.certifications = list;
                      })
                    }
                  />
                </div>
                <div className="border-t border-slate-100 pt-3">
                  <RepeatableEntriesSection
                    title="Achievements"
                    addLabel="Add"
                    entries={draft.achievements}
                    fields={ACHIEVEMENT_FIELDS}
                    getTitle={(e) => e.title}
                    getSubtitle={(e) => e.date}
                    onChange={(list) =>
                      markDirtyUpdate((next) => {
                        next.achievements = list;
                      })
                    }
                  />
                </div>
                <div className="border-t border-slate-100 pt-3">
                  <RepeatableEntriesSection
                    title="Languages"
                    addLabel="Add"
                    entries={draft.languages}
                    fields={LANGUAGE_FIELDS}
                    getTitle={(e) => e.name}
                    getSubtitle={(e) => e.proficiency}
                    onChange={(list) =>
                      markDirtyUpdate((next) => {
                        next.languages = list;
                      })
                    }
                  />
                </div>
              </div>
            )}
          </div>

          {activeTab !== 'overview' && (
            <div className="flex gap-2 border-t border-slate-100 pt-2.5">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || !dirty}
                className="flex-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving || !dirty}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
