import { statusLabel } from '../../../shared/i18n/labels.ts';
import React from 'react';
import {
  getOrderStatusBadgeClass,
  getPaymentStatusBadgeClass,
  type OrderPaymentStatusInfo,
  type OrderStatusInfo,
} from '../types/adminOrderType';

interface StatusBadgeProps {
  status?: OrderStatusInfo | null;
}

export const OrderStatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const code = status?.code || 'UNKNOWN';
  const label = statusLabel(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-label-sm whitespace-nowrap uppercase ${getOrderStatusBadgeClass(code)}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      <span>{label}</span>
    </span>
  );
};

interface PaymentBadgeProps {
  paymentStatus?: OrderPaymentStatusInfo | null;
}

export const PaymentStatusBadge: React.FC<PaymentBadgeProps> = ({
  paymentStatus,
}) => {
  const code = paymentStatus?.code || 'UNKNOWN';
  const label = statusLabel(paymentStatus);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-label-sm whitespace-nowrap uppercase ${getPaymentStatusBadgeClass(code)}`}
    >
      <span>{label}</span>
    </span>
  );
};
