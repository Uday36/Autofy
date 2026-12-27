import {
  IconChevronRight,
  IconMail,
  IconSearch,
  IconSparkles,
} from '../ui/Icons.jsx';

const PRIMARY_ACTIONS = [
  {
    id: 'fill',
    title: 'Fill Application',
    description: 'Detect form questions and autofill with your resume, profile & memory.',
    badge: 'Default',
    Icon: IconSparkles,
    primary: true,
  },
  {
    id: 'email',
    title: 'Auto Email',
    description: 'Generate a tailored application email, attach your resume & create a Gmail draft.',
    badge: null,
    Icon: IconMail,
    primary: false,
  },
  {
    id: 'apply',
    title: 'Auto Apply',
    description: 'Discover live roles matching your resume and launch official application pages.',
    badge: null,
    Icon: IconSearch,
    primary: false,
  },
];

export default function HomeScreen({ onSelectFeature }) {
  return (
    <section
      aria-label="Primary actions"
      className="flex flex-col gap-3 pt-1"
    >
      {PRIMARY_ACTIONS.map(({ id, title, description, badge, Icon, primary }) => (
        <button
          key={id}
          type="button"
          onClick={() => onSelectFeature(id)}
          className={`group flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            primary
              ? 'border-indigo-200 bg-indigo-600 text-white shadow-xs hover:bg-indigo-700'
              : 'border-slate-200 bg-white text-slate-900 hover:border-indigo-200 hover:bg-indigo-50/40'
          }`}
        >
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
              primary
                ? 'bg-white/15 text-white'
                : 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100'
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2
                className={`text-sm font-semibold leading-tight ${
                  primary ? 'text-white' : 'text-slate-900'
                }`}
              >
                {title}
              </h2>
              {badge && (
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-medium text-white">
                  {badge}
                </span>
              )}
            </div>
            <p
              className={`mt-1 text-[11px] leading-relaxed ${
                primary ? 'text-indigo-100' : 'text-slate-600'
              }`}
            >
              {description}
            </p>
          </div>

          <IconChevronRight
            className={`mt-2 h-4 w-4 shrink-0 transition group-hover:translate-x-0.5 ${
              primary ? 'text-white/80' : 'text-slate-400 group-hover:text-indigo-600'
            }`}
          />
        </button>
      ))}
    </section>
  );
}
