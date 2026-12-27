import { DATA_ORIGINS } from '../../../../../shared/constants.js';

const ORIGIN_STYLES = {
  [DATA_ORIGINS.RESUME]: 'bg-amber-50 text-amber-700 ring-amber-200',
  [DATA_ORIGINS.MANUAL]: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  [DATA_ORIGINS.USER_CONFIRMED]: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

const ORIGIN_LABELS = {
  [DATA_ORIGINS.RESUME]: 'Resume',
  [DATA_ORIGINS.MANUAL]: 'Manual',
  [DATA_ORIGINS.USER_CONFIRMED]: 'Confirmed',
};

export default function OriginBadge({ origin }) {
  if (!origin || !ORIGIN_LABELS[origin]) {
    return null;
  }

  return (
    <span
      className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset ${ORIGIN_STYLES[origin]}`}
    >
      {ORIGIN_LABELS[origin]}
    </span>
  );
}
