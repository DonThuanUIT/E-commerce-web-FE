import { msg, uiLocale } from '../../../shared/i18n/language.ts';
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
            {msg('Daily summary')}
          </h2>
          <p className="mt-0.5 font-body-sm text-xs text-secondary">
            {msg('Show')} {dailyStats.length} {msg('days selected ·')}{' '}
            {summary.totalOrders === 0
              ? msg('No orders during this period')
              : msg(
                  '{0} orders in total',
                  summary.totalOrders.toLocaleString(uiLocale),
                )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setNewestFirst((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#e5e7eb] bg-surface-container px-3 py-1.5 font-label-sm text-on-surface uppercase hover:bg-surface-container-high"
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-secondary" />
          <span>{newestFirst ? msg('Newest first') : msg('Oldest first')}</span>
        </button>
      </div>

      {summary.totalOrders === 0 && (
        <div className="flex items-center gap-3 border-b border-[#e5e7eb] bg-surface-container/40 px-5 py-3 text-xs text-secondary">
          <BarChart3 className="h-4 w-4 shrink-0 text-secondary" />
          <span>
            {msg(
              'No orders in this period. Days without orders are shown as zero.',
            )}
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#e5e7eb] bg-surface-container/60 font-label-sm tracking-wider text-secondary uppercase">
              <th className="px-4 py-3">{msg('Date')}</th>
              <th className="px-3 py-3 text-right">{msg('Orders')}</th>
              <th className="px-3 py-3 text-right">{msg('Paid')}</th>
              <th className="px-3 py-3 text-right">{msg('Completed')}</th>
              <th className="px-3 py-3 text-right">
                {msg('Cancelled / Returned')}
              </th>
              <th className="px-3 py-3 text-right">{msg('Items')}</th>
              {reportType !== 'ORDERS' && (
                <>
                  <th className="px-3 py-3 text-right">{msg('Gross sales')}</th>
                  <th className="px-3 py-3 text-right">{msg('Discount')}</th>
                  <th className="px-3 py-3 text-right">{msg('Shipping')}</th>
                  <th className="px-3 py-3 text-right">{msg('Refund')}</th>
                </>
              )}
              <th className="px-4 py-3 text-right">{msg('Net revenue')}</th>
              <th className="px-4 py-3 text-right">{msg('AOV')}</th>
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
              <td className="px-4 py-3 uppercase">{msg('Period total')}</td>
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
