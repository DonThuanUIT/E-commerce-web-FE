import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import type {
  SalesDatePreset,
  SalesReportQueryParams,
  SalesReportResponse,
} from '../types/adminReportType.ts';

const YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_RANGE_DAYS = 366;

export function toLocalYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPresetDateRange(
  preset: Exclude<SalesDatePreset, 'CUSTOM'>,
  todayInput: Date = new Date(),
): { fromDate: string; toDate: string } {
  const today = new Date(
    todayInput.getFullYear(),
    todayInput.getMonth(),
    todayInput.getDate(),
  );
  const toDate = toLocalYmd(today);

  if (preset === 'THIS_MONTH') {
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    return {
      fromDate: toLocalYmd(startOfMonth),
      toDate,
    };
  }

  const days = preset === '7D' ? 7 : preset === '90D' ? 90 : 30;
  const fromDateObj = new Date(today);
  fromDateObj.setDate(today.getDate() - (days - 1));
  return {
    fromDate: toLocalYmd(fromDateObj),
    toDate,
  };
}

function parseUtcYmd(ymd: string): number | null {
  if (!YMD_PATTERN.test(ymd)) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d);
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() + 1 !== m ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return utc;
}

export function validateReportDateRange(
  fromDate: string,
  toDate: string,
): string | null {
  if (!fromDate || !toDate) {
    return msg('Select start and end dates.');
  }

  const startMs = parseUtcYmd(fromDate);
  const endMs = parseUtcYmd(toDate);
  if (startMs === null || endMs === null) {
    return msg('Use YYYY-MM-DD.');
  }

  if (startMs > endMs) {
    return msg('Start date cannot be after end date.');
  }

  const inclusiveDays = Math.floor((endMs - startMs) / 86_400_000) + 1;
  if (inclusiveDays > MAX_RANGE_DAYS) {
    return msg('Choose a period of up to {0} days.', MAX_RANGE_DAYS);
  }

  return null;
}

export function buildSalesReportQueryParams(
  params: SalesReportQueryParams = {},
): Record<string, string> {
  const query: Record<string, string> = {};
  if (params.fromDate?.trim()) {
    query.fromDate = params.fromDate.trim();
  }
  if (params.toDate?.trim()) {
    query.toDate = params.toDate.trim();
  }
  if (params.reportType) {
    query.reportType = params.reportType;
  }
  return query;
}

export function formatReportVnd(amount: number): string {
  return new Intl.NumberFormat(uiLocale, {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactVnd(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(1).replace('.0', '')}B`;
  }
  if (abs >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1).replace('.0', '')}M`;
  }
  if (abs >= 1_000) {
    return `${Math.round(amount / 1_000)}K`;
  }
  return String(amount);
}

export function formatReportDate(ymd: string): string {
  if (!YMD_PATTERN.test(ymd)) return ymd;
  const [y, m, d] = ymd.split('-');
  return uiLocale === 'vi-VN' ? [d, m, y].join('/') : [m, d, y].join('/');
}

export function formatShortDate(ymd: string): string {
  if (!YMD_PATTERN.test(ymd)) return ymd;
  const [, m, d] = ymd.split('-');
  return uiLocale === 'vi-VN' ? [d, m].join('/') : [m, d].join('/');
}

export function formatGrowthPercent(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return msg('Previous period: 0');
  }
  const rounded = Math.abs(value).toFixed(1).replace('.0', '');
  if (value > 0) return `+${rounded}%`;
  if (value < 0) return `-${rounded}%`;
  return '0%';
}

function escapeCsvCell(raw: string | number): string {
  const text = String(raw);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildDailySalesCsv(report: SalesReportResponse): string {
  const header = [
    msg('Date'),
    msg('Total orders'),
    msg('Paid orders'),
    msg('Completed orders'),
    msg('Cancelled orders'),
    msg('Returned or refunded orders'),
    msg('Items sold'),
    msg('Gross sales (VND)'),
    msg('Discounts (VND)'),
    msg('Shipping (VND)'),
    msg('Refunds (VND)'),
    msg('Net revenue (VND)'),
    msg('Average order value (VND)'),
  ];

  const rows = report.dailyStats.map((row) => [
    row.statDate,
    row.totalOrders,
    row.paidOrders,
    row.completedOrders,
    row.cancelledOrders,
    row.returnedOrders,
    row.totalItemsSold,
    row.grossRevenue,
    row.discountTotal,
    row.shippingFeeTotal,
    row.refundedAmount,
    row.netRevenue,
    row.averageOrderValue,
  ]);

  const lines = [header, ...rows].map((cells) =>
    cells.map(escapeCsvCell).join(','),
  );
  return `\uFEFF${lines.join('\r\n')}`;
}
