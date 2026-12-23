import { msg } from '../../../shared/i18n/language.ts';
import type { ProductAdminDetail } from '../types/productAdmin';

/** API status labels; color is supplementary to the visible status text. */
const productStatuses = {
  1: { label: msg('ACTIVE'), className: 'bg-emerald-50 text-emerald-800' },
  2: {
    label: msg('DRAFT'),
    className: 'bg-surface-container-high text-secondary',
  },
  3: {
    label: msg('ARCHIVED'),
    className: 'bg-surface-container-high text-secondary',
  },
  4: {
    label: msg('OUT OF STOCK'),
    className: 'bg-error-container text-on-error-container',
  },
} as const;

/** Saved API status, or DRAFT for the unsaved creation form. */
interface ProductStatusBadgeProps {
  /** Numeric status from the backend contract. */
  status: ProductAdminDetail['status'];
}

/**
 * Displays the backend status consistently in the heading and saved result.
 * @param {ProductStatusBadgeProps} props - Numeric product status.
 * @returns {React.JSX.Element} Visible status text with supplementary styling.
 */
export function ProductStatusBadge({ status }: ProductStatusBadgeProps) {
  const appearance = productStatuses[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 font-label text-xs uppercase tracking-wider ${appearance.className}`}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />
      {appearance.label}
    </span>
  );
}
