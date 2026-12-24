import { statusLabel } from '../../../shared/i18n/labels.ts';
import {
  StatusMark,
  type StatusTone,
} from '../../../shared/components/statusMark';

/** Order and payment statuses share this map because their codes do not overlap. */
const STATUS_LOOK: Record<string, { tone: StatusTone; hollow?: boolean }> = {
  PENDING: { tone: 'neutral', hollow: true },
  CONFIRMED: { tone: 'info', hollow: true },
  PACKING: { tone: 'info', hollow: true },
  SHIPPING: { tone: 'info' },
  DELIVERED: { tone: 'ok', hollow: true },
  COMPLETED: { tone: 'ok' },
  CANCELLED: { tone: 'danger', hollow: true },
  RETURNED: { tone: 'warn' },
  UNPAID: { tone: 'warn', hollow: true },
  PAID: { tone: 'ok' },
  REFUNDED: { tone: 'neutral' },
  FAILED: { tone: 'danger' },
};

/** Status returned by the order API. */
interface OrderStatusMarkProps {
  /** Order or payment status; unknown codes keep the name sent by the server. */
  status?: { code?: string | null; name?: string | null } | null;
}

/**
 * Shows an order or payment status with its storefront color and square.
 *
 * @param {OrderStatusMarkProps} props - Status from an order.
 * @returns {React.JSX.Element} Inline status label.
 */
export function OrderStatusMark({ status }: OrderStatusMarkProps) {
  const look = STATUS_LOOK[status?.code?.toUpperCase() ?? ''] ?? {
    tone: 'neutral' as const,
  };
  return (
    <StatusMark tone={look.tone} hollow={look.hollow}>
      {statusLabel(status)}
    </StatusMark>
  );
}
