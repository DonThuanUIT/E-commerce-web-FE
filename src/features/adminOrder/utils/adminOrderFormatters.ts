import { uiLocale } from '../../../shared/i18n/language.ts';
import type { AdminOrderAction } from '../services/adminOrderService.ts';

export const ORDER_ACTION_TARGET_STATUS: Record<AdminOrderAction, string> = {
  confirm: 'CONFIRMED',
  'start-packing': 'PACKING',
  cancel: 'CANCELLED',
  'complete-refund': 'CANCELLED',
};

export function shouldShowOrderTransitionBanner(params: {
  isSuccess: boolean;
  mutatedOrderId?: string;
  mutatedAction?: AdminOrderAction;
  currentOrderId: string;
  currentStatusCode?: string | null;
}): boolean {
  if (!params.isSuccess || !params.mutatedAction) return false;
  if (params.mutatedOrderId !== params.currentOrderId) return false;
  return (
    (params.currentStatusCode ?? '').toUpperCase() ===
    ORDER_ACTION_TARGET_STATUS[params.mutatedAction]
  );
}

export function formatAdminVND(amount: number): string {
  return new Intl.NumberFormat(uiLocale, {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
}

export function formatAdminDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(uiLocale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatAdminDateShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(uiLocale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatAdminTimeShort(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(uiLocale, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function toLocalYmd(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
