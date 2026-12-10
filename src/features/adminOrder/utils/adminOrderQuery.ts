import type { AdminOrderQueryParams } from '../types/adminOrderType';

const YMD_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface LocalDateRangeIsoResult {
  fromDate?: string;
  toDate?: string;
  invalidRange: boolean;
}

function parseYmdToLocalBoundary(
  ymd: string,
  endOfDay: boolean,
): string | undefined {
  const match = YMD_PATTERN.exec(ymd.trim());
  if (!match) return undefined;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = endOfDay
    ? new Date(year, month - 1, day, 23, 59, 59, 999)
    : new Date(year, month - 1, day, 0, 0, 0, 0);

  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}

/**
 * Converts YYYY-MM-DD local calendar inputs to ISO-8601 UTC boundaries for Spring `@DateTimeFormat`.
 */
export function buildLocalDateRangeIso(
  fromYmd?: string,
  toYmd?: string,
): LocalDateRangeIsoResult {
  const fromClean = fromYmd?.trim() || '';
  const toClean = toYmd?.trim() || '';

  if (fromClean && toClean && fromClean > toClean) {
    return {
      fromDate: undefined,
      toDate: undefined,
      invalidRange: true,
    };
  }

  return {
    fromDate: fromClean ? parseYmdToLocalBoundary(fromClean, false) : undefined,
    toDate: toClean ? parseYmdToLocalBoundary(toClean, true) : undefined,
    invalidRange: false,
  };
}

/**
 * Normalizes optional filter values before passing to Axios `params`.
 */
export function buildAdminOrderQueryParams(
  params: AdminOrderQueryParams = {},
): Record<string, string | number> {
  const cleaned: Record<string, string | number> = {};

  if (params.orderCode && params.orderCode.trim()) {
    cleaned.orderCode = params.orderCode.trim();
  }
  if (
    params.status &&
    params.status.trim() &&
    params.status.trim().toUpperCase() !== 'ALL'
  ) {
    cleaned.status = params.status.trim().toUpperCase();
  }
  if (params.paymentStatus && params.paymentStatus.trim()) {
    cleaned.paymentStatus = params.paymentStatus.trim().toUpperCase();
  }
  if (params.fromDate && params.fromDate.trim()) {
    cleaned.fromDate = params.fromDate.trim();
  }
  if (params.toDate && params.toDate.trim()) {
    cleaned.toDate = params.toDate.trim();
  }
  if (typeof params.page === 'number' && params.page >= 0) {
    cleaned.page = params.page;
  }
  if (typeof params.size === 'number' && params.size >= 1) {
    cleaned.size = params.size;
  }
  if (params.sort && params.sort.trim()) {
    cleaned.sort = params.sort.trim();
  }

  return cleaned;
}
