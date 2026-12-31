import { useEffect, useState } from 'react';
import ResumePanel from '../ResumePanel.jsx';
import AnswerMemorySection from './AnswerMemorySection.jsx';
import ProfilePanel from './ProfilePanel.jsx';

const PROFILE_TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'resume', label: 'Resume' },
  { id: 'answers', label: 'Saved Answers' },
];

export default function ProfileHubScreen({
  user = null,
  initialTab = 'profile',
  onBack,
  onUnauthorized,
  onClearGlobalBanners,
  onResumeChanged,
}) {
  const [subTab, setSubTab] = useState(initialTab); // 'profile' | 'resume' | 'answers'

  useEffect(() => {
    if (PROFILE_TABS.some((t) => t.id === initialTab)) {
      setSubTab(initialTab);
    }
  }, [initialTab]);

  const handleSelectTab = (nextTab) => {
    if (onClearGlobalBanners) {
      onClearGlobalBanners();
    }
    setSubTab(nextTab);
  };

  return (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label="Profile sections"
        className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-white p-1"
      >
        {PROFILE_TABS.map((tab) => {
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectTab(tab.id)}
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

      {subTab === 'profile' ? (
        <ProfilePanel
          embedded
          onBack={onBack}
          onOpenResume={() => handleSelectTab('resume')}
          onUnauthorized={onUnauthorized}
          onClearGlobalBanners={onClearGlobalBanners}
        />
      ) : subTab === 'resume' ? (
        <ResumePanel
          embedded
          onBack={() => handleSelectTab('profile')}
          onUnauthorized={onUnauthorized}
          onClearGlobalBanners={onClearGlobalBanners}
          onResumeChanged={onResumeChanged}
        />
      ) : (
        <AnswerMemorySection
          user={user}
          onUnauthorized={onUnauthorized}
          onClearGlobalBanners={onClearGlobalBanners}
        />
      )}
    </div>
  );
}
