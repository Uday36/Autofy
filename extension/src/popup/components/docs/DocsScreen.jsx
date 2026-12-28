import { useState } from 'react';
import CoverLetterPanel from '../assistant/CoverLetterPanel.jsx';
import JobAnalysisPanel from '../assistant/JobAnalysisPanel.jsx';
import OptimizedResumePanel from '../assistant/OptimizedResumePanel.jsx';

const DOC_TABS = [
  { id: 'analysis', label: 'Analysis' },
  { id: 'resume', label: 'Resume' },
  { id: 'cover_letter', label: 'Cover Letter' },
];

export default function DocsScreen({
  resume,
  profile,
  initialJobDescription = '',
  onBack,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const [subTab, setSubTab] = useState('analysis'); // 'analysis' | 'resume' | 'cover_letter'
  const [resumeConfig, setResumeConfig] = useState({
    mode: 'history',
    jobAnalysisId: null,
    key: 0,
  });
  const [coverLetterConfig, setCoverLetterConfig] = useState({
    jobAnalysisId: '',
    optimizedResumeId: '',
    mode: 'setup',
    key: 0,
  });

  const handleSwitchTab = (nextTab, config = null) => {
    if (onClearGlobalBanners) {
      onClearGlobalBanners();
    }
    if (nextTab === 'resume') {
      setResumeConfig((prev) => ({
        mode: config?.mode || 'history',
        jobAnalysisId: config?.jobAnalysisId || null,
        key: prev.key + 1,
      }));
    } else if (nextTab === 'cover_letter') {
      setCoverLetterConfig((prev) => ({
        mode: config?.mode || 'setup',
        jobAnalysisId: config?.jobAnalysisId || '',
        optimizedResumeId: config?.optimizedResumeId || '',
        key: prev.key + 1,
      }));
    }
    setSubTab(nextTab);
  };

  return (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label="Job documents"
        className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-white p-1"
      >
        {DOC_TABS.map((tab) => {
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSwitchTab(tab.id)}
              className={`rounded-lg py-1.5 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {subTab === 'analysis' ? (
        <JobAnalysisPanel
          embedded
          resume={resume}
          profile={profile}
          initialJobDescription={initialJobDescription}
          onBack={onBack}
          onSwitchTab={handleSwitchTab}
          onUnauthorized={onUnauthorized}
          onClearGlobalBanners={onClearGlobalBanners}
        />
      ) : subTab === 'resume' ? (
        <OptimizedResumePanel
          key={resumeConfig.key}
          embedded
          initialMode={resumeConfig.mode}
          initialJobAnalysisId={resumeConfig.jobAnalysisId}
          onCreateCoverLetter={({ jobAnalysisId, optimizedResumeId }) =>
            handleSwitchTab('cover_letter', {
              mode: 'setup',
              jobAnalysisId: jobAnalysisId || '',
              optimizedResumeId: optimizedResumeId || '',
            })
          }
          onBack={() => handleSwitchTab('analysis')}
          onUnauthorized={onUnauthorized}
          onClearGlobalBanners={onClearGlobalBanners}
        />
      ) : (
        <CoverLetterPanel
          key={coverLetterConfig.key}
          embedded
          initialMode={coverLetterConfig.mode}
          initialJobAnalysisId={coverLetterConfig.jobAnalysisId}
          initialOptimizedResumeId={coverLetterConfig.optimizedResumeId}
          onBack={() => handleSwitchTab('analysis')}
          onUnauthorized={onUnauthorized}
          onClearGlobalBanners={onClearGlobalBanners}
        />
      )}
    </div>
  );
}
