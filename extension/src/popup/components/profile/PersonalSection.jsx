import OriginBadge from './OriginBadge.jsx';

const INPUT_CLASSES =
  'w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100';

function LabeledInput({ id, label, type = 'text', value, placeholder, origin, onChange }) {
  return (
    <div>
      <div className="mb-0.5 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[11px] font-medium text-slate-700">
          {label}
        </label>
        <OriginBadge origin={origin} />
      </div>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT_CLASSES}
      />
    </div>
  );
}

export default function PersonalSection({
  personal,
  links,
  summary,
  fieldOrigins = {},
  onChangePersonal,
  onChangeLinks,
  onChangeSummary,
}) {
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Personal Information
        </h3>
        <LabeledInput
          id="profile-fullname"
          label="Full name"
          value={personal.fullName}
          placeholder="Your full name"
          origin={fieldOrigins['personal.fullName']}
          onChange={(val) => onChangePersonal('fullName', val)}
        />
        <LabeledInput
          id="profile-email"
          label="Email"
          type="email"
          value={personal.email}
          placeholder="you@example.com"
          origin={fieldOrigins['personal.email']}
          onChange={(val) => onChangePersonal('email', val)}
        />
        <div className="grid grid-cols-2 gap-2">
          <LabeledInput
            id="profile-phone"
            label="Phone"
            type="tel"
            value={personal.phone}
            placeholder="+1 555 0100"
            origin={fieldOrigins['personal.phone']}
            onChange={(val) => onChangePersonal('phone', val)}
          />
          <LabeledInput
            id="profile-location"
            label="Location"
            value={personal.location}
            placeholder="City, Country"
            origin={fieldOrigins['personal.location']}
            onChange={(val) => onChangePersonal('location', val)}
          />
        </div>
      </div>

      <div className="space-y-2 border-t border-slate-100 pt-2.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Professional Links
        </h3>
        <LabeledInput
          id="profile-linkedin"
          label="LinkedIn"
          type="url"
          value={links.linkedin}
          placeholder="https://linkedin.com/in/..."
          origin={fieldOrigins['links.linkedin']}
          onChange={(val) => onChangeLinks('linkedin', val)}
        />
        <LabeledInput
          id="profile-github"
          label="GitHub"
          type="url"
          value={links.github}
          placeholder="https://github.com/..."
          origin={fieldOrigins['links.github']}
          onChange={(val) => onChangeLinks('github', val)}
        />
        <LabeledInput
          id="profile-portfolio"
          label="Portfolio"
          type="url"
          value={links.portfolio}
          placeholder="https://your-site.com"
          origin={fieldOrigins['links.portfolio']}
          onChange={(val) => onChangeLinks('portfolio', val)}
        />
        <LabeledInput
          id="profile-other-website"
          label="Other website"
          type="url"
          value={links.otherWebsite}
          placeholder="https://..."
          origin={fieldOrigins['links.otherWebsite']}
          onChange={(val) => onChangeLinks('otherWebsite', val)}
        />
      </div>

      <div className="space-y-1 border-t border-slate-100 pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="profile-summary"
            className="text-[11px] font-semibold uppercase tracking-wide text-slate-400"
          >
            Professional Summary
          </label>
          <OriginBadge origin={fieldOrigins.summary} />
        </div>
        <textarea
          id="profile-summary"
          rows={3}
          value={summary}
          placeholder="Short overview of your background, focus, and goals..."
          onChange={(e) => onChangeSummary(e.target.value)}
          className={INPUT_CLASSES}
        />
      </div>
    </div>
  );
}
