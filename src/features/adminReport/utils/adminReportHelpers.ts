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
    return 'Vui lòng chọn đầy đủ ngày bắt đầu và ngày kết thúc.';
  }

  const startMs = parseUtcYmd(fromDate);
  const endMs = parseUtcYmd(toDate);
  if (startMs === null || endMs === null) {
    return 'Định dạng ngày phải tuân theo YYYY-MM-DD.';
  }

  if (startMs > endMs) {
    return 'Ngày bắt đầu không được lớn hơn ngày kết thúc.';
  }

  const inclusiveDays = Math.floor((endMs - startMs) / 86_400_000) + 1;
  if (inclusiveDays > MAX_RANGE_DAYS) {
    return `Khoảng thời gian báo cáo không được vượt quá ${MAX_RANGE_DAYS} ngày.`;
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
  return new Intl.NumberFormat('vi-VN', {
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
  return `${d}/${m}/${y}`;
}

export function formatShortDate(ymd: string): string {
  if (!YMD_PATTERN.test(ymd)) return ymd;
  const [, m, d] = ymd.split('-');
  return `${d}/${m}`;
}

export function formatGrowthPercent(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return 'Kỳ trước: 0';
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
    'Ngày',
    'Tổng đơn hàng',
    'Đơn đã thanh toán',
    'Đơn hoàn tất',
    'Đơn hủy',
    'Đơn trả/hoàn tiền',
    'Sản phẩm bán ra',
    'Doanh thu gộp (VND)',
    'Giảm giá (VND)',
    'Phí vận chuyển (VND)',
    'Tiền hoàn trả (VND)',
    'Doanh thu thuần (VND)',
    'Giá trị đơn TB (VND)',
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
