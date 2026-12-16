import React, { useMemo, useState } from 'react';
import { ArrowUpDown, BarChart3 } from 'lucide-react';
import type {
  DailySalesStat,
  SalesReportSummary,
  SalesReportType,
} from '../types/adminReportType';
import { formatReportDate, formatReportVnd } from '../utils/adminReportHelpers';

interface AdminDailySalesTableProps {
  dailyStats: DailySalesStat[];
  summary: SalesReportSummary;
  reportType: SalesReportType;
}

export const AdminDailySalesTable: React.FC<AdminDailySalesTableProps> = ({
  dailyStats,
  summary,
  reportType,
}) => {
  const [newestFirst, setNewestFirst] = useState(true);

  const displayedRows = useMemo(() => {
    const copy = [...dailyStats];
    copy.sort((a, b) =>
      newestFirst
        ? b.statDate.localeCompare(a.statDate)
        : a.statDate.localeCompare(b.statDate),
    );
    return copy;
  }, [dailyStats, newestFirst]);

  return (
    <div className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-surface-container-lowest shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e7eb] px-5 py-4">
        <div>
          <h2 className="font-headline-sm text-base font-semibold tracking-tight text-on-surface uppercase">
            Bảng Tổng Hợp Theo Ngày (daily_sales_stats)
          </h2>
          <p className="mt-0.5 font-body-sm text-xs text-secondary">
            Hiển thị {dailyStats.length} ngày trong khoảng chọn ·{' '}
            {summary.totalOrders === 0
              ? 'Chưa phát sinh đơn hàng trong giai đoạn này'
              : `Tổng cộng ${summary.totalOrders.toLocaleString('vi-VN')} đơn hàng`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setNewestFirst((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#e5e7eb] bg-surface-container px-3 py-1.5 font-label-sm text-on-surface uppercase hover:bg-surface-container-high"
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-secondary" />
          <span>{newestFirst ? 'Mới nhất trước' : 'Cũ nhất trước'}</span>
        </button>
      </div>

      {summary.totalOrders === 0 && (
        <div className="flex items-center gap-3 border-b border-[#e5e7eb] bg-surface-container/40 px-5 py-3 text-xs text-secondary">
          <BarChart3 className="h-4 w-4 shrink-0 text-secondary" />
          <span>
            Không có đơn hàng nào được đặt trong khoảng ngày này; bảng vẫn giữ
            đủ các mốc ngày với giá trị 0 để đảm bảo tính liên tục của biểu đồ.
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#e5e7eb] bg-surface-container/60 font-label-sm tracking-wider text-secondary uppercase">
              <th className="px-4 py-3">Ngày</th>
              <th className="px-3 py-3 text-right">Tổng đơn</th>
              <th className="px-3 py-3 text-right">Đã TT</th>
              <th className="px-3 py-3 text-right">Hoàn tất</th>
              <th className="px-3 py-3 text-right">Hủy / Trả</th>
              <th className="px-3 py-3 text-right">SL SP</th>
              {reportType !== 'ORDERS' && (
                <>
                  <th className="px-3 py-3 text-right">Doanh thu gộp</th>
                  <th className="px-3 py-3 text-right">Giảm giá</th>
                  <th className="px-3 py-3 text-right">Phí ship</th>
                  <th className="px-3 py-3 text-right">Hoàn tiền</th>
                </>
              )}
              <th className="px-4 py-3 text-right">Doanh thu thuần</th>
              <th className="px-4 py-3 text-right">AOV</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f1f3f5] font-body-sm">
            {displayedRows.map((row) => {
              const hasActivity = row.totalOrders > 0;
              return (
                <tr
                  key={row.statDate}
                  className={
                    hasActivity
                      ? 'bg-surface-container-lowest hover:bg-surface-container/40'
                      : 'bg-surface-container-lowest text-[#9ca3af]'
                  }
                >
                  <td className="px-4 py-2.5 font-medium text-on-surface">
                    {formatReportDate(row.statDate)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {row.totalOrders}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {row.paidOrders}
                  </td>
                  <td className="px-3 py-2.5 text-right text-[#047857] tabular-nums">
                    {row.completedOrders}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {row.cancelledOrders + row.returnedOrders > 0 ? (
                      <span className="text-[#be123c]">
                        {row.cancelledOrders} / {row.returnedOrders}
                      </span>
                    ) : (
                      '0'
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {row.totalItemsSold}
                  </td>
                  {reportType !== 'ORDERS' && (
                    <>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {formatReportVnd(row.grossRevenue)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {formatReportVnd(row.discountTotal)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {formatReportVnd(row.shippingFeeTotal)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {row.refundedAmount > 0 ? (
                          <span className="text-[#be123c]">
                            {formatReportVnd(row.refundedAmount)}
                          </span>
                        ) : (
                          formatReportVnd(0)
                        )}
                      </td>
                    </>
                  )}
                  <td className="px-4 py-2.5 text-right font-semibold text-on-surface tabular-nums">
                    {formatReportVnd(row.netRevenue)}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {formatReportVnd(row.averageOrderValue)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-[#e5e7eb] bg-surface-container/70 font-body-sm font-semibold text-on-surface">
              <td className="px-4 py-3 uppercase">Tổng cộng cả kỳ</td>
              <td className="px-3 py-3 text-right tabular-nums">
                {summary.totalOrders}
              </td>
              <td className="px-3 py-3 text-right tabular-nums">
                {summary.paidOrders}
              </td>
              <td className="px-3 py-3 text-right text-[#047857] tabular-nums">
                {summary.completedOrders}
              </td>
              <td className="px-3 py-3 text-right text-[#be123c] tabular-nums">
                {summary.cancelledOrders} / {summary.returnedOrders}
              </td>
              <td className="px-3 py-3 text-right tabular-nums">
                {summary.totalItemsSold}
              </td>
              {reportType !== 'ORDERS' && (
                <>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatReportVnd(summary.grossRevenue)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatReportVnd(summary.discountTotal)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatReportVnd(summary.shippingFeeTotal)}
                  </td>
                  <td className="px-3 py-3 text-right text-[#be123c] tabular-nums">
                    {formatReportVnd(summary.refundedAmount)}
                  </td>
                </>
              )}
              <td className="px-4 py-3 text-right tabular-nums">
                {formatReportVnd(summary.netRevenue)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                {formatReportVnd(summary.averageOrderValue)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};
