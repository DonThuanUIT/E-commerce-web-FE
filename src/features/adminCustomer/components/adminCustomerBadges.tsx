import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import {
  getCustomerStatusMeta,
  getReturnStatusMeta,
  getReturnTypeLabel,
  type CustomerBadgeMeta,
} from '../utils/adminCustomerFormatters';

function getToneClasses(tone: CustomerBadgeMeta['tone']): string {
  switch (tone) {
    case 'success':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'danger':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    case 'warning':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'info':
      return 'border-sky-200 bg-sky-50 text-sky-700';
    default:
      return 'border-zinc-200 bg-zinc-100 text-zinc-700';
  }
}

export const CustomerStatusBadge: React.FC<{
  status: string | null | undefined;
}> = ({ status }) => {
  const meta = getCustomerStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-label-sm whitespace-nowrap uppercase ${getToneClasses(meta.tone)}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      <span>{meta.label}</span>
    </span>
  );
};

export const EmailVerifiedBadge: React.FC<{ verified: boolean }> = ({
  verified,
}) => (
  <span
    className={`inline-flex items-center rounded border px-1.5 py-0.5 font-label-sm text-[10px] whitespace-nowrap uppercase ${
      verified
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
        : 'border-amber-200 bg-amber-50 text-amber-800'
    }`}
  >
    {verified ? msg('Verified') : msg('Unverified')}
  </span>
);

export const ReturnStatusBadge: React.FC<{
  status: string | null | undefined;
}> = ({ status }) => {
  const meta = getReturnStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-label-sm whitespace-nowrap uppercase ${getToneClasses(meta.tone)}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      <span>{meta.label}</span>
    </span>
  );
};

export const ReturnTypeBadge: React.FC<{
  type: string | null | undefined;
}> = ({ type }) => {
  const isExchange = (type || '').trim().toUpperCase() === 'EXCHANGE';
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 font-label-sm whitespace-nowrap uppercase ${
        isExchange
          ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
          : 'border-zinc-200 bg-zinc-100 text-zinc-800'
      }`}
    >
      {getReturnTypeLabel(type)}
    </span>
  );
};
