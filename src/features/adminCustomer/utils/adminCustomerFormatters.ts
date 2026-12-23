import { msg } from '../../../shared/i18n/language.ts';
export {
  formatAdminVND as formatCustomerVND,
  formatAdminDateTime as formatCustomerDateTime,
  formatAdminDateShort as formatCustomerDate,
} from '../../adminOrder/utils/adminOrderFormatters.ts';

export interface CustomerBadgeMeta {
  label: string;
  tone: 'success' | 'neutral' | 'warning' | 'danger' | 'info';
}

export function getCustomerStatusMeta(
  status: string | null | undefined,
): CustomerBadgeMeta {
  const normalized = (status || '').trim().toUpperCase();
  if (normalized === '1' || normalized === 'ACTIVE') {
    return { label: msg('Active'), tone: 'success' };
  }
  if (
    normalized === '0' ||
    normalized === 'LOCKED' ||
    normalized === 'BANNED'
  ) {
    return { label: msg('Locked'), tone: 'danger' };
  }
  return { label: status || msg('Inactive'), tone: 'neutral' };
}

export function getReturnStatusMeta(
  status: string | null | undefined,
): CustomerBadgeMeta {
  const normalized = (status || '').trim().toUpperCase();
  switch (normalized) {
    case 'REQUESTED':
      return { label: msg('Pending approval'), tone: 'warning' };
    case 'APPROVED':
      return { label: msg('Approved'), tone: 'info' };
    case 'RECEIVED':
      return { label: msg('Received'), tone: 'info' };
    case 'COMPLETED':
      return { label: msg('Completed'), tone: 'success' };
    case 'REJECTED':
      return { label: msg('Rejected'), tone: 'danger' };
    case 'CANCELLED':
      return { label: msg('Cancelled'), tone: 'neutral' };
    default:
      return { label: status || msg('Unknown'), tone: 'neutral' };
  }
}

export function getReturnTypeLabel(type: string | null | undefined): string {
  const normalized = (type || '').trim().toUpperCase();
  if (normalized === 'EXCHANGE') return msg('Exchange');
  if (normalized === 'REFUND') return msg('Refund');
  return type || '—';
}

export function getReturnReasonLabel(
  reasonCategory: string | null | undefined,
): string {
  const normalized = (reasonCategory || '').trim().toUpperCase();
  switch (normalized) {
    case 'DEFECTIVE':
      return msg('Defective product');
    case 'WRONG_SIZE':
      return msg('Wrong size');
    case 'NOT_AS_DESCRIBED':
      return msg('Not as described');
    case 'OTHER':
      return msg('Other reason');
    default:
      return reasonCategory || '—';
  }
}

export function getCustomerGenderLabel(
  gender: string | null | undefined,
): string {
  const normalized = (gender || '').trim().toUpperCase();
  if (normalized === 'MALE' || normalized === 'M') return msg('Male');
  if (normalized === 'FEMALE' || normalized === 'F') return msg('Female');
  if (normalized === 'OTHER') return msg('Other');
  return gender || msg('Not provided');
}

export function getCustomerInitials(name: string | null | undefined): string {
  if (!name || !name.trim()) return 'KH';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
