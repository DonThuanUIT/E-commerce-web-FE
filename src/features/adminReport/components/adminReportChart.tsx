import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import type {
  DailySalesStat,
  SalesReportSummary,
  SalesReportType,
} from '../types/adminReportType';
import {
  formatCompactVnd,
  formatReportDate,
  formatReportVnd,
  formatShortDate,
} from '../utils/adminReportHelpers';

interface AdminReportChartProps {
  dailyStats: DailySalesStat[];
  summary: SalesReportSummary;
  reportType: SalesReportType;
}

const SVG_WIDTH = 920;
const SVG_HEIGHT = 270;
const PAD_LEFT = 64;
const PAD_RIGHT = 52;
const PAD_TOP = 24;
const PAD_BOTTOM = 36;

export const AdminReportChart: React.FC<AdminReportChartProps> = ({
  dailyStats,
  summary,
  reportType,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const chartMeta = useMemo(() => {
    const plotW = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
    const plotH = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;

    const getPrimaryValue = (row: DailySalesStat) => {
      if (reportType === 'ORDERS') return row.totalOrders;
      return row.netRevenue;
    };

    const getSecondaryValue = (row: DailySalesStat) => {
      if (reportType === 'OVERVIEW') return row.totalOrders;
      if (reportType === 'REVENUE') return row.grossRevenue;
      return row.completedOrders;
    };

    const maxPrimaryRaw = Math.max(
      0,
      ...dailyStats.map((row) => getPrimaryValue(row)),
      ...dailyStats.map((row) =>
        reportType === 'REVENUE' ? getSecondaryValue(row) : 0,
      ),
    );
    const maxSecondaryRaw = Math.max(
      0,
      ...dailyStats.map((row) => getSecondaryValue(row)),
    );

    const roundCountAxisMax = (raw: number) =>
      Math.max(4, Math.ceil((raw > 0 ? raw * 1.15 : 4) / 4) * 4);
    const maxPrimary =
      reportType === 'ORDERS'
        ? roundCountAxisMax(maxPrimaryRaw)
        : maxPrimaryRaw > 0
          ? maxPrimaryRaw * 1.15
          : 100;
    const maxSecondary =
      reportType === 'OVERVIEW'
        ? roundCountAxisMax(maxSecondaryRaw)
        : maxSecondaryRaw > 0
          ? maxSecondaryRaw * 1.15
          : 10;

    const count = dailyStats.length;
    const getX = (idx: number) => {
      if (count <= 1) return PAD_LEFT + plotW / 2;
      return PAD_LEFT + (idx / (count - 1)) * plotW;
    };

    const getYPrimary = (val: number) =>
      PAD_TOP + plotH - (val / maxPrimary) * plotH;

    const getYSecondary = (val: number) =>
      reportType === 'OVERVIEW'
        ? PAD_TOP + plotH - (val / maxSecondary) * plotH
        : getYPrimary(val);

    const primaryPoints = dailyStats.map((row, idx) => ({
      x: getX(idx),
      y: getYPrimary(getPrimaryValue(row)),
    }));

    const secondaryPoints = dailyStats.map((row, idx) => ({
      x: getX(idx),
      y: getYSecondary(getSecondaryValue(row)),
    }));

    const toLinePath = (pts: Array<{ x: number; y: number }>) =>
      pts
        .map(
          (pt, idx) =>
            `${idx === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`,
        )
        .join(' ');

    const baselineY = PAD_TOP + plotH;
    const areaPath =
      primaryPoints.length > 0
        ? `${toLinePath(primaryPoints)} L${primaryPoints[primaryPoints.length - 1].x.toFixed(1)},${baselineY.toFixed(1)} L${primaryPoints[0].x.toFixed(1)},${baselineY.toFixed(1)} Z`
        : '';

    const xTickIndices = new Set<number>();
    if (count > 0) {
      const step = Math.max(1, Math.ceil((count - 1) / 6));
      for (let i = 0; i < count; i += step) {
        xTickIndices.add(i);
      }
      xTickIndices.add(count - 1);
    }

    return {
      plotW,
      plotH,
      baselineY,
      maxPrimary,
      maxSecondary,
      primaryLinePath: toLinePath(primaryPoints),
      secondaryLinePath: toLinePath(secondaryPoints),
      areaPath,
      primaryPoints,
      secondaryPoints,
      xTickIndices: Array.from(xTickIndices).sort((a, b) => a - b),
    };
  }, [dailyStats, reportType]);

  const activeIndex =
    hoveredIndex !== null && hoveredIndex < dailyStats.length
      ? hoveredIndex
      : null;
  const activeStat = activeIndex !== null ? dailyStats[activeIndex] : null;

  const seriesLabels =
    reportType === 'OVERVIEW'
      ? { primary: msg('Net revenue (VND)'), secondary: msg('Orders') }
      : reportType === 'REVENUE'
        ? {
            primary: msg('Net revenue (VND)'),
            secondary: msg('Gross sales (VND)'),
          }
        : { primary: msg('Total orders'), secondary: msg('Completed orders') };

  return (
    <div className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-headline-sm text-base font-semibold tracking-tight text-on-surface uppercase">
            {msg('Daily sales & order trends')}
          </h2>
          <p className="mt-0.5 font-body-sm text-xs text-secondary">
            {msg('Includes days with no orders.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5 font-body-sm text-on-surface">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            <span>{seriesLabels.primary}</span>
          </div>
          <div className="flex items-center gap-1.5 font-body-sm text-secondary">
            <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
            <span>{seriesLabels.secondary}</span>
          </div>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="relative mt-4">
        {dailyStats.length === 0 ? (
          <div className="flex h-56 items-center justify-center rounded border border-dashed border-[#e5e7eb] bg-surface-container/40 font-body-sm text-xs text-secondary">
            {msg('No daily data for this period.')}
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="h-64 w-full overflow-visible select-none"
            role="img"
            aria-label={msg('Daily revenue and order chart')}
          >
            <defs>
              <linearGradient
                id="us41RevenueGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#111827" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#111827" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = PAD_TOP + chartMeta.plotH * (1 - ratio);
              const leftLabel =
                reportType === 'ORDERS'
                  ? String(Math.round(chartMeta.maxPrimary * ratio))
                  : formatCompactVnd(Math.round(chartMeta.maxPrimary * ratio));

              return (
                <g key={ratio}>
                  <line
                    x1={PAD_LEFT}
                    y1={y}
                    x2={SVG_WIDTH - PAD_RIGHT}
                    y2={y}
                    stroke="#e5e7eb"
                    strokeDasharray={ratio === 0 ? undefined : '4 4'}
                  />
                  <text
                    x={PAD_LEFT - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#6b7280"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {leftLabel}
                  </text>
                  {reportType === 'OVERVIEW' && (
                    <text
                      x={SVG_WIDTH - PAD_RIGHT + 8}
                      y={y + 4}
                      textAnchor="start"
                      fill="#059669"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {Math.round(chartMeta.maxSecondary * ratio)}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Area gradient under primary curve */}
            {chartMeta.areaPath && (
              <path d={chartMeta.areaPath} fill="url(#us41RevenueGradient)" />
            )}

            {/* Secondary series curve */}
            {chartMeta.secondaryLinePath && (
              <path
                d={chartMeta.secondaryLinePath}
                fill="none"
                stroke="#059669"
                strokeWidth="2"
                strokeDasharray={reportType === 'REVENUE' ? '5 4' : undefined}
              />
            )}

            {/* Primary series curve */}
            {chartMeta.primaryLinePath && (
              <path
                d={chartMeta.primaryLinePath}
                fill="none"
                stroke="#111827"
                strokeWidth="2.5"
              />
            )}

            {/* Point markers for short ranges (including single-day selection) */}
            {dailyStats.length <= 14 &&
              dailyStats.map((stat, idx) => (
                <g key={`dot-${stat.statDate}`}>
                  <circle
                    cx={chartMeta.secondaryPoints[idx].x}
                    cy={chartMeta.secondaryPoints[idx].y}
                    r="3"
                    fill="#059669"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={chartMeta.primaryPoints[idx].x}
                    cy={chartMeta.primaryPoints[idx].y}
                    r="3.5"
                    fill="#111827"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                </g>
              ))}

            {/* Active vertical guide & points */}
            {activeIndex !== null && (
              <g>
                <line
                  x1={chartMeta.primaryPoints[activeIndex].x}
                  y1={PAD_TOP}
                  x2={chartMeta.primaryPoints[activeIndex].x}
                  y2={chartMeta.baselineY}
                  stroke="#9ca3af"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={chartMeta.primaryPoints[activeIndex].x}
                  cy={chartMeta.primaryPoints[activeIndex].y}
                  r="4.5"
                  fill="#111827"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <circle
                  cx={chartMeta.secondaryPoints[activeIndex].x}
                  cy={chartMeta.secondaryPoints[activeIndex].y}
                  r="4"
                  fill="#059669"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              </g>
            )}

            {/* X-axis ticks */}
            {chartMeta.xTickIndices.map((idx) => (
              <text
                key={idx}
                x={chartMeta.primaryPoints[idx].x}
                y={SVG_HEIGHT - 10}
                textAnchor="middle"
                fill="#6b7280"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {formatShortDate(dailyStats[idx].statDate)}
              </text>
            ))}

            {/* Invisible hover hit targets */}
            {dailyStats.map((stat, idx) => {
              const pt = chartMeta.primaryPoints[idx];
              const sliceW =
                dailyStats.length > 1
                  ? chartMeta.plotW / dailyStats.length
                  : chartMeta.plotW;
              return (
                <rect
                  key={stat.statDate}
                  x={pt.x - sliceW / 2}
                  y={PAD_TOP}
                  width={Math.max(8, sliceW)}
                  height={chartMeta.plotH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                />
              );
            })}
          </svg>
        )}

        {/* Interactive tooltip box */}
        {activeStat && activeIndex !== null && (
          <div className="pointer-events-none mt-2 flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#e5e7eb] bg-[#111827] px-3.5 py-2 text-xs text-white shadow-md">
            <span className="font-label-sm tracking-wider uppercase">
              {msg('Date')} {formatReportDate(activeStat.statDate)}
            </span>
            <div className="flex flex-wrap items-center gap-4 font-body-sm">
              <span>
                {msg('Net revenue:')}{' '}
                <strong>{formatReportVnd(activeStat.netRevenue)}</strong>
              </span>
              <span>
                {msg('Gross sales:')}{' '}
                <strong>{formatReportVnd(activeStat.grossRevenue)}</strong>
              </span>
              <span className="text-[#6ee7b7]">
                {msg('Total orders:')} <strong>{activeStat.totalOrders}</strong>{' '}
                {msg('(Completed:')} {activeStat.completedOrders})
              </span>
              <span>
                {msg('Items sold:')}{' '}
                <strong>{activeStat.totalItemsSold}</strong>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom 4 metric strip matching Stitch Screen 1 */}
      <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#e5e7eb] pt-4 sm:grid-cols-4">
        <div>
          <p className="font-label-sm text-[#6b7280] uppercase">
            {msg('Peak daily revenue')}
          </p>
          <p className="mt-0.5 font-body-md font-semibold text-on-surface">
            {formatReportVnd(summary.peakDailyRevenue)}
          </p>
        </div>
        <div>
          <p className="font-label-sm text-[#6b7280] uppercase">
            {msg('Average order value')}
          </p>
          <p className="mt-0.5 font-body-md font-semibold text-on-surface">
            {formatReportVnd(summary.averageOrderValue)}
          </p>
        </div>
        <div>
          <p className="font-label-sm text-[#6b7280] uppercase">
            {msg('Completion rate')}
          </p>
          <p className="mt-0.5 font-body-md font-semibold text-[#047857]">
            {summary.completionRate.toLocaleString(uiLocale, {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            })}
            %
          </p>
        </div>
        <div>
          <p className="font-label-sm text-[#6b7280] uppercase">
            {msg('Cancellation rate')}
          </p>
          <p className="mt-0.5 font-body-md font-semibold text-[#be123c]">
            {summary.cancellationRate.toLocaleString(uiLocale, {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            })}
            %
          </p>
        </div>
      </div>
    </div>
  );
};
