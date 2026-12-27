import { uiLocale } from '../i18n/language.ts';
/**
 * Shared formatting and text-normalization helpers across storefront features.
 */

export function formatVND(amount: number): string {
  return new Intl.NumberFormat(uiLocale, {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
}

/**
 * Formats a whole-VND input value with dot thousands separators (e.g. "1000000" -> "1.000.000").
 */
export function formatVndInput(
  raw: string | number | null | undefined,
): string {
  if (raw === null || raw === undefined) return '';
  const digits = String(raw).replace(/\D/g, '');
  if (!digits) return '';
  const normalized = digits.replace(/^0+(?=\d)/, '');
  return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Strips non-digit characters from a formatted VND input back to raw digits (e.g. "1.000.000" -> "1000000").
 */
export function stripVndInput(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/^0+(?=\d)/, '');
}

/**
 * Formats pure digit/dot money text live while preserving invalid drafts for form validation.
 */
export function formatVndLive(value: string): string {
  if (!value) return '';
  if (!/^[\d.]+$/.test(value)) return value;
  return formatVndInput(value);
}

export function formatDateTime(iso: string | null | undefined): string {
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

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(uiLocale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

/**
 * Strips Vietnamese diacritics and lowercases text for client-side keyword matching.
 */
export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}
