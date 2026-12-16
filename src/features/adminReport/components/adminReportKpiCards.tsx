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
        label: 'Doanh Thu Thuần',
        value: formatReportVnd(summary.netRevenue),
        badgeText: formatGrowthPercent(comparison.revenueGrowthPercent),
        badgeTone: revenueGrowthTone,
        footer: `Kỳ trước: ${formatReportVnd(comparison.previousNetRevenue)}`,
        icon: Coins,
      },
      {
        label: 'Tổng Đơn Hàng',
        value: `${summary.totalOrders.toLocaleString('vi-VN')} đơn`,
        badgeText: formatGrowthPercent(comparison.orderGrowthPercent),
        badgeTone: orderGrowthTone,
        footer: `${summary.paidOrders.toLocaleString('vi-VN')} đơn đã thanh toán · TB ${(summary.totalOrders / Math.max(1, dayCount)).toFixed(1)} đơn/ngày`,
        icon: ShoppingBag,
      },
      {
        label: 'Giá Trị Đơn TB (AOV)',
        value: formatReportVnd(summary.averageOrderValue),
        badgeText: `${summary.totalItemsSold.toLocaleString('vi-VN')} SP`,
        badgeTone: 'neutral',
        footer: `Tỷ lệ giao/hoàn tất: ${summary.completionRate.toFixed(1)}%`,
        icon: TrendingUp,
      },
      {
        label: 'Doanh Thu Đỉnh Ngày',
        value: formatReportVnd(summary.peakDailyRevenue),
        badgeText: summary.peakRevenueDate
          ? formatReportDate(summary.peakRevenueDate)
          : 'Chưa có',
        badgeTone: summary.peakDailyRevenue > 0 ? 'positive' : 'neutral',
        footer: `Doanh thu gộp: ${formatReportVnd(summary.grossRevenue)}`,
        icon: CheckCircle2,
      },
    ],
    REVENUE: [
      {
        label: 'Doanh Thu Gộp (Subtotal)',
        value: formatReportVnd(summary.grossRevenue),
        badgeText: `${dayCount} ngày`,
        badgeTone: 'neutral',
        footer: 'Tổng giá trị hàng hóa trước giảm giá và vận chuyển',
        icon: Coins,
      },
      {
        label: 'Giảm Giá & Phí Vận Chuyển',
        value: formatReportVnd(summary.discountTotal),
        badgeText: `Ship ${formatReportVnd(summary.shippingFeeTotal)}`,
        badgeTone: 'neutral',
        footer: 'Tổng chiết khấu áp dụng & phí giao hàng thu từ đơn hợp lệ',
        icon: TrendingUp,
      },
      {
        label: 'Giá Trị Hoàn Trả',
        value: formatReportVnd(summary.refundedAmount),
        badgeText: `${summary.returnedOrders} đơn trả`,
        badgeTone: summary.refundedAmount > 0 ? 'negative' : 'neutral',
        footer: 'Các đơn trạng thái RETURNED hoặc đã hoàn tiền',
        icon: ArrowDownRight,
      },
      {
        label: 'Doanh Thu Thuần Thực Nhận',
        value: formatReportVnd(summary.netRevenue),
        badgeText: formatGrowthPercent(comparison.revenueGrowthPercent),
        badgeTone: revenueGrowthTone,
        footer: `Kỳ trước: ${formatReportVnd(comparison.previousNetRevenue)}`,
        icon: CheckCircle2,
      },
    ],
    ORDERS: [
      {
        label: 'Tổng Số Đơn Đặt',
        value: `${summary.totalOrders.toLocaleString('vi-VN')} đơn`,
        badgeText: formatGrowthPercent(comparison.orderGrowthPercent),
        badgeTone: orderGrowthTone,
        footer: `Kỳ trước: ${comparison.previousTotalOrders.toLocaleString('vi-VN')} đơn`,
        icon: ShoppingBag,
      },
      {
        label: 'Đã Thanh Toán / Hoàn Tất',
        value: `${summary.completedOrders.toLocaleString('vi-VN')} đơn`,
        badgeText: `${summary.completionRate.toFixed(1)}%`,
        badgeTone: summary.completionRate >= 50 ? 'positive' : 'neutral',
        footer: `${summary.paidOrders.toLocaleString('vi-VN')} đơn hợp lệ đã thanh toán (PAID)`,
        icon: CheckCircle2,
      },
      {
        label: 'Đơn Hủy & Trả Hàng',
        value: `${(summary.cancelledOrders + summary.returnedOrders).toLocaleString('vi-VN')} đơn`,
        badgeText: `Hủy ${summary.cancellationRate.toFixed(1)}%`,
        badgeTone:
          summary.cancelledOrders + summary.returnedOrders > 0
            ? 'negative'
            : 'neutral',
        footer: `${summary.cancelledOrders} hủy · ${summary.returnedOrders} trả hàng`,
        icon: ArrowDownRight,
      },
      {
        label: 'Tổng Sản Phẩm Bán Ra',
        value: `${summary.totalItemsSold.toLocaleString('vi-VN')} SP`,
        badgeText: `AOV ${formatReportVnd(summary.averageOrderValue)}`,
        badgeTone: 'neutral',
        footer: 'Tổng số lượng sản phẩm từ các đơn hàng không bị hủy/trả',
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
