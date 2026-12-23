import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  PackageCheck,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import type {
  SalesReportSummary,
  SalesReportType,
} from '../types/adminReportType';
import {
  formatGrowthPercent,
  formatReportDate,
  formatReportVnd,
} from '../utils/adminReportHelpers';

interface AdminReportKpiCardsProps {
  summary: SalesReportSummary;
  reportType: SalesReportType;
  dayCount: number;
}

interface KpiCardItem {
  label: string;
  value: string;
  badgeText: string;
  badgeTone: 'positive' | 'negative' | 'neutral';
  footer: string;
  icon: React.ElementType;
}

export const AdminReportKpiCards: React.FC<AdminReportKpiCardsProps> = ({
  summary,
  reportType,
  dayCount,
}) => {
  const { comparison } = summary;

  const revenueGrowthTone: KpiCardItem['badgeTone'] =
    comparison.revenueGrowthPercent === null ||
    comparison.revenueGrowthPercent === 0
      ? 'neutral'
      : comparison.revenueGrowthPercent > 0
        ? 'positive'
        : 'negative';

  const orderGrowthTone: KpiCardItem['badgeTone'] =
    comparison.orderGrowthPercent === null ||
    comparison.orderGrowthPercent === 0
      ? 'neutral'
      : comparison.orderGrowthPercent > 0
        ? 'positive'
        : 'negative';

  const cardsByType: Record<SalesReportType, KpiCardItem[]> = {
    OVERVIEW: [
      {
        label: msg('Net revenue'),
        value: formatReportVnd(summary.netRevenue),
        badgeText: formatGrowthPercent(comparison.revenueGrowthPercent),
        badgeTone: revenueGrowthTone,
        footer: msg(
          'Previous period: {0}',
          formatReportVnd(comparison.previousNetRevenue),
        ),
        icon: Coins,
      },
      {
        label: msg('Total orders'),
        value: msg('{0} orders', summary.totalOrders.toLocaleString(uiLocale)),
        badgeText: formatGrowthPercent(comparison.orderGrowthPercent),
        badgeTone: orderGrowthTone,
        footer: msg(
          '{0} paid · Avg. {1} orders/day',
          summary.paidOrders.toLocaleString(uiLocale),
          (summary.totalOrders / Math.max(1, dayCount)).toLocaleString(
            uiLocale,
            { minimumFractionDigits: 1, maximumFractionDigits: 1 },
          ),
        ),
        icon: ShoppingBag,
      },
      {
        label: msg('Average order value'),
        value: formatReportVnd(summary.averageOrderValue),
        badgeText: msg(
          '{0} items',
          summary.totalItemsSold.toLocaleString(uiLocale),
        ),
        badgeTone: 'neutral',
        footer: msg(
          'Delivery/completion rate: {0}%',
          summary.completionRate.toLocaleString(uiLocale, {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          }),
        ),
        icon: TrendingUp,
      },
      {
        label: msg('Peak daily revenue'),
        value: formatReportVnd(summary.peakDailyRevenue),
        badgeText: summary.peakRevenueDate
          ? formatReportDate(summary.peakRevenueDate)
          : msg('None yet'),
        badgeTone: summary.peakDailyRevenue > 0 ? 'positive' : 'neutral',
        footer: msg('Gross sales: {0}', formatReportVnd(summary.grossRevenue)),
        icon: CheckCircle2,
      },
    ],
    REVENUE: [
      {
        label: msg('Gross sales'),
        value: formatReportVnd(summary.grossRevenue),
        badgeText: msg('{0} days', dayCount),
        badgeTone: 'neutral',
        footer: msg('Value before discounts and shipping'),
        icon: Coins,
      },
      {
        label: msg('Discounts & shipping'),
        value: formatReportVnd(summary.discountTotal),
        badgeText: `Ship ${formatReportVnd(summary.shippingFeeTotal)}`,
        badgeTone: 'neutral',
        footer: msg('Total discounts and shipping charges'),
        icon: TrendingUp,
      },
      {
        label: msg('Returns'),
        value: formatReportVnd(summary.refundedAmount),
        badgeText: msg('{0} returns', summary.returnedOrders),
        badgeTone: summary.refundedAmount > 0 ? 'negative' : 'neutral',
        footer: msg('Returned or refunded orders'),
        icon: ArrowDownRight,
      },
      {
        label: msg('Net revenue received'),
        value: formatReportVnd(summary.netRevenue),
        badgeText: formatGrowthPercent(comparison.revenueGrowthPercent),
        badgeTone: revenueGrowthTone,
        footer: msg(
          'Previous period: {0}',
          formatReportVnd(comparison.previousNetRevenue),
        ),
        icon: CheckCircle2,
      },
    ],
    ORDERS: [
      {
        label: msg('Orders placed'),
        value: msg('{0} orders', summary.totalOrders.toLocaleString(uiLocale)),
        badgeText: formatGrowthPercent(comparison.orderGrowthPercent),
        badgeTone: orderGrowthTone,
        footer: msg(
          'Previous period: {0} orders',
          comparison.previousTotalOrders.toLocaleString(uiLocale),
        ),
        icon: ShoppingBag,
      },
      {
        label: msg('Paid / Completed'),
        value: msg(
          '{0} orders',
          summary.completedOrders.toLocaleString(uiLocale),
        ),
        badgeText: `${summary.completionRate.toLocaleString(uiLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
        badgeTone: summary.completionRate >= 50 ? 'positive' : 'neutral',
        footer: msg(
          '{0} paid orders',
          summary.paidOrders.toLocaleString(uiLocale),
        ),
        icon: CheckCircle2,
      },
      {
        label: msg('Cancellations & returns'),
        value: msg(
          '{0} orders',
          (summary.cancelledOrders + summary.returnedOrders).toLocaleString(
            uiLocale,
          ),
        ),
        badgeText: msg(
          'Cancelled {0}%',
          summary.cancellationRate.toLocaleString(uiLocale, {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          }),
        ),
        badgeTone:
          summary.cancelledOrders + summary.returnedOrders > 0
            ? 'negative'
            : 'neutral',
        footer: msg(
          '{0} cancelled · {1} returned',
          summary.cancelledOrders,
          summary.returnedOrders,
        ),
        icon: ArrowDownRight,
      },
      {
        label: msg('Items sold'),
        value: msg(
          '{0} items',
          summary.totalItemsSold.toLocaleString(uiLocale),
        ),
        badgeText: `AOV ${formatReportVnd(summary.averageOrderValue)}`,
        badgeTone: 'neutral',
        footer: msg('Total units sold across eligible orders'),
        icon: PackageCheck,
      },
    ],
  };

  const cards = cardsByType[reportType];

  const badgeClass = (tone: KpiCardItem['badgeTone']) => {
    if (tone === 'positive') {
      return 'bg-[#ecfdf5] text-[#047857] border-[#a7f3d0]';
    }
    if (tone === 'negative') {
      return 'bg-[#fff1f2] text-[#be123c] border-[#fecdd3]';
    }
    return 'bg-surface-container text-secondary border-[#e5e7eb]';
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="flex flex-col justify-between rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-container text-on-surface">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="font-label-sm tracking-wider text-secondary uppercase">
                  {card.label}
                </span>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-0.5 rounded border px-1.5 py-0.5 font-label-sm ${badgeClass(card.badgeTone)}`}
              >
                {card.badgeTone === 'positive' && (
                  <ArrowUpRight className="h-3 w-3" />
                )}
                {card.badgeTone === 'negative' && (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {card.badgeText}
              </span>
            </div>

            <div className="mt-4">
              <p className="font-headline-sm text-2xl font-bold tracking-tight text-on-surface">
                {card.value}
              </p>
              <p className="mt-1.5 font-body-sm text-xs text-secondary">
                {card.footer}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
