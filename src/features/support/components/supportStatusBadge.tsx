import React from 'react';
import {
  SUPPORT_STATUS_META,
  type SupportTicketStatus,
} from '../types/supportType';

export const SupportStatusBadge: React.FC<{ status: SupportTicketStatus }> = ({
  status,
}) => {
  const meta = SUPPORT_STATUS_META[status];
  return (
    <span
      className={`inline-block shrink-0 rounded border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
};
