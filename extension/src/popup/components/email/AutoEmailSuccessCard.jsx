import { formatSuccessHeading, formatSuccessSubtitle } from '../../utils/emailHelpers.js';
import { IconCheckCircle } from '../ui/Icons.jsx';

/**
 * Single reusable success indicator displayed at the bottom of Auto Email
 * only after every email in the batch has been confirmed sent by Gmail.
 */
export default function AutoEmailSuccessCard({ count = 0 }) {
  if (!Number.isInteger(count) || count <= 0) return null;

  return (
    <section
      role="status"
      aria-live="polite"
      data-testid="auto-email-success-card"
      className="flex flex-col items-center justify-center rounded-[4px] border border-[#cde5d3] bg-[#edf7f0] px-4 py-6 text-center"
    >
      <IconCheckCircle className="mb-2 h-11 w-11 text-[#15803d]" />
      <h3 className="text-[15px] font-bold text-[#14532d]">
        {formatSuccessHeading(count)}
      </h3>
      <p className="mt-1 text-[12px] font-medium text-[#166534]">
        {formatSuccessSubtitle(count)}
      </p>
    </section>
  );
}
