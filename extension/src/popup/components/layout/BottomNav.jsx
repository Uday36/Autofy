import {
  IconFile,
  IconSettings,
  IconSparkles,
  IconUser,
} from '../ui/Icons.jsx';

export const NAV_ITEMS = [
  { id: 'fill', label: 'Fill', Icon: IconSparkles },
  { id: 'docs', label: 'Docs', Icon: IconFile },
  { id: 'profile', label: 'Profile', Icon: IconUser },
  { id: 'settings', label: 'Settings', Icon: IconSettings },
];

export default function BottomNav({ activeView, onNavigate }) {
  return (
    <nav
      aria-label="Primary navigation"
      className="grid shrink-0 grid-cols-4 border-t border-slate-200 bg-white px-1.5 py-1"
    >
      {NAV_ITEMS.map(({ id, label, Icon }) => {
        const isActive = activeView === id;
        return (
          <button
            key={id}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onNavigate(id)}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              isActive
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
