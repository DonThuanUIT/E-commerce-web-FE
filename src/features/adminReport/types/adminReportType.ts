export type SalesReportType = 'OVERVIEW' | 'REVENUE' | 'ORDERS';

export type SalesDatePreset = '7D' | '30D' | '90D' | 'THIS_MONTH' | 'CUSTOM';

export interface DailySalesStat {
  statDate: string;
  totalOrders: number;
  paidOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  returnedOrders: number;
  totalItemsSold: number;
  grossRevenue: number;
  discountTotal: number;
  shippingFeeTotal: number;
  refundedAmount: number;
  netRevenue: number;
  averageOrderValue: number;
}

export interface SalesReportComparison {
  previousFromDate: string;
  previousToDate: string;
  previousNetRevenue: number;
  previousTotalOrders: number;
  revenueGrowthPercent: number | null;
  orderGrowthPercent: number | null;
}

export interface SalesReportSummary {
  totalOrders: number;
  paidOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  returnedOrders: number;
  totalItemsSold: number;
  grossRevenue: number;
  discountTotal: number;
  shippingFeeTotal: number;
  refundedAmount: number;
  netRevenue: number;
  averageOrderValue: number;
  peakDailyRevenue: number;
  peakRevenueDate: string | null;
  completionRate: number;
  cancellationRate: number;
  comparison: SalesReportComparison;
}

export interface SalesReportResponse {
  fromDate: string;
  toDate: string;
  reportType: SalesReportType;
  timezone: string;
  lastSyncedAt: string | null;
  summary: SalesReportSummary;
  dailyStats: DailySalesStat[];
}

export interface SalesStatsRefreshResult {
  fromDate: string;
  toDate: string;
  daysProcessed: number;
  refreshedAt: string;
}

export interface SalesReportQueryParams {
  fromDate?: string;
  toDate?: string;
  reportType?: SalesReportType;
}

export const REPORT_TYPE_OPTIONS: ReadonlyArray<{
  value: SalesReportType;
  label: string;
  description: string;
}> = [
  {
    value: 'OVERVIEW',
    label: 'Tổng quan',
    description: 'Doanh thu thuần kết hợp số lượng đơn hàng theo ngày',
  },
  {
    value: 'REVENUE',
    label: 'Doanh thu',
    description: 'Cơ cấu doanh thu gộp, giảm giá, phí vận chuyển & hoàn tiền',
  },
  {
    value: 'ORDERS',
    label: 'Số lượng đơn',
    description: 'Tổng đơn, đơn thanh toán, hoàn tất, hủy & sản phẩm bán ra',
  },
];

export const DATE_PRESET_OPTIONS: ReadonlyArray<{
  key: Exclude<SalesDatePreset, 'CUSTOM'>;
  label: string;
}> = [
  { key: '7D', label: '7 ngày' },
  { key: '30D', label: '30 ngày' },
  { key: '90D', label: '90 ngày' },
  { key: 'THIS_MONTH', label: 'Tháng này' },
];
