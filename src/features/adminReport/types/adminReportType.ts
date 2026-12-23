import { msg } from '../../../shared/i18n/language.ts';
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
    label: msg('Overview'),
    description: msg('Daily net revenue and order volume'),
  },
  {
    value: 'REVENUE',
    label: msg('Revenue'),
    description: msg('Gross sales, discounts, shipping and refunds'),
  },
  {
    value: 'ORDERS',
    label: msg('Order volume'),
    description: msg('Total, paid, completed, cancelled and returned orders'),
  },
];

export const DATE_PRESET_OPTIONS: ReadonlyArray<{
  key: Exclude<SalesDatePreset, 'CUSTOM'>;
  label: string;
}> = [
  { key: '7D', label: msg('7 days') },
  { key: '30D', label: msg('30 days') },
  { key: '90D', label: msg('90 days') },
  { key: 'THIS_MONTH', label: msg('This month') },
];
