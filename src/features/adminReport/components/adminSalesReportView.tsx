import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Download, RefreshCw } from 'lucide-react';
import {
  useAdminSalesReport,
  useRefreshSalesStats,
} from '../hooks/useAdminSalesReport';
import type {
  SalesDatePreset,
  SalesReportType,
} from '../types/adminReportType';
import {
  buildDailySalesCsv,
  getPresetDateRange,
  validateReportDateRange,
} from '../utils/adminReportHelpers';
import { AdminDailySalesTable } from './adminDailySalesTable';
import { AdminReportChart } from './adminReportChart';
import { AdminReportKpiCards } from './adminReportKpiCards';
import { AdminReportToolbar } from './adminReportToolbar';

function normalizeReportType(raw: string | null): SalesReportType {
  if (raw === 'REVENUE' || raw === 'ORDERS') return raw;
  return 'OVERVIEW';
}

function normalizePreset(raw: string | null): SalesDatePreset {
  if (
    raw === '7D' ||
    raw === '30D' ||
    raw === '90D' ||
    raw === 'THIS_MONTH' ||
    raw === 'CUSTOM'
  ) {
    return raw;
  }
  return '30D';
}

function formatLastSyncedAt(lastSyncedAt?: string | null): string {
  if (!lastSyncedAt) return 'Chưa đồng bộ';
  const dt = new Date(lastSyncedAt);
  if (Number.isNaN(dt.getTime())) return lastSyncedAt;
  return dt.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const AdminSalesReportView: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const default30Days = useMemo(() => getPresetDateRange('30D'), []);
  const urlFrom = searchParams.get('from') || default30Days.fromDate;
  const urlTo = searchParams.get('to') || default30Days.toDate;
  const rawPreset = searchParams.get('preset');
  const hasExplicitDates = Boolean(
    searchParams.get('from') || searchParams.get('to'),
  );
  const activePreset: SalesDatePreset = rawPreset
    ? normalizePreset(rawPreset)
    : hasExplicitDates
      ? 'CUSTOM'
      : '30D';
  const reportType = normalizeReportType(searchParams.get('type'));

  const dateError = useMemo(
    () => validateReportDateRange(urlFrom, urlTo),
    [urlFrom, urlTo],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminSalesReport(
      {
        fromDate: urlFrom,
        toDate: urlTo,
        reportType,
      },
      dateError === null,
    );

  const refreshMutation = useRefreshSalesStats();

  const updateUrlParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, val] of Object.entries(updates)) {
        if (val === null || val === '') {
          next.delete(key);
        } else {
          next.set(key, val);
        }
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handlePresetSelect = (preset: Exclude<SalesDatePreset, 'CUSTOM'>) => {
    setSyncNotice(null);
    const range = getPresetDateRange(preset);
    updateUrlParams({
      from: range.fromDate,
      to: range.toDate,
      preset,
    });
  };

  const handleDateRangeChange = (nextFrom: string, nextTo: string) => {
    setSyncNotice(null);
    updateUrlParams({
      from: nextFrom,
      to: nextTo,
      preset: 'CUSTOM',
    });
  };

  const handleReportTypeChange = (nextType: SalesReportType) => {
    updateUrlParams({ type: nextType });
  };

  const handleSyncStats = async () => {
    if (dateError) return;
    setSyncNotice(null);
    try {
      const result = await refreshMutation.mutateAsync({
        fromDate: urlFrom,
        toDate: urlTo,
      });
      setSyncNotice(
        `Đã đồng bộ lại dữ liệu daily_sales_stats (${result.daysProcessed} ngày phát sinh đơn hàng).`,
      );
    } catch {
      // Error banner is rendered via refreshMutation.isError
    }
  };

  const handleExportCsv = () => {
    if (!data) return;
    const csvContent = buildDailySalesCsv(data);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-report_${data.fromDate}_${data.toDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formattedLastSync = formatLastSyncedAt(data?.lastSyncedAt);

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      {/* Header matching Stitch Screen 1 (Executive Overview) & AdminOrderManagement */}
      <div className="flex flex-col justify-between gap-space-md border-b border-[#e5e7eb] pb-space-md md:flex-row md:items-end">
        <div className="flex flex-col">
          <div className="mb-1 flex items-center gap-space-xs">
            <span className="font-label-sm tracking-widest text-secondary uppercase">
              ATELIER OS // EXECUTIVE TELEMETRY CORE
            </span>
            <span className="h-1 w-1 rounded-full bg-[#059669]" />
            <span className="font-label-sm text-secondary uppercase">
              US-41
            </span>
          </div>

          <h1 className="font-headline-lg tracking-tight text-on-surface uppercase">
            Báo Cáo Doanh Thu &amp; Số Đơn Hàng
          </h1>

          <p className="mt-1 max-w-2xl font-body-sm text-secondary">
            Theo dõi tổng hợp theo ngày từ bảng{' '}
            <code className="rounded bg-surface-container px-1 py-0.5 text-on-surface">
              daily_sales_stats
            </code>{' '}
            ({data?.timezone || 'Asia/Ho_Chi_Minh'}). Cập nhật gần nhất:{' '}
            <strong>{formattedLastSync}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!data || dateError !== null}
            className="inline-flex h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container-lowest px-4 font-label-md tracking-wider text-on-surface uppercase shadow-2xs transition-colors hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-secondary" />
            <span>Xuất CSV</span>
          </button>

          <button
            type="button"
            onClick={handleSyncStats}
            disabled={refreshMutation.isPending || dateError !== null}
            className="inline-flex h-[38px] cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 font-label-md tracking-wider text-on-primary uppercase shadow-2xs transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                refreshMutation.isPending || isFetching ? 'animate-spin' : ''
              }`}
            />
            <span>Đồng bộ số liệu</span>
          </button>
        </div>
      </div>

      {/* Filter & Report Type Bar */}
      <AdminReportToolbar
        fromDate={urlFrom}
        toDate={urlTo}
        preset={activePreset}
        reportType={reportType}
        dateError={dateError}
        onPresetSelect={handlePresetSelect}
        onDateRangeChange={handleDateRangeChange}
        onReportTypeChange={handleReportTypeChange}
      />

      {syncNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-2.5 text-xs text-[#047857]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{syncNotice}</span>
        </div>
      )}

      {refreshMutation.isError && (
        <div className="flex items-center gap-2 rounded-lg border border-error/40 bg-error-container/30 px-4 py-2.5 text-xs text-error">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            {(refreshMutation.error as Error)?.message ||
              'Đồng bộ dữ liệu thất bại.'}
          </span>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && dateError === null && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-32 animate-pulse rounded-lg border border-[#e5e7eb] bg-surface-container"
              />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-lg border border-[#e5e7eb] bg-surface-container" />
        </div>
      )}

      {/* API Error State */}
      {isError && dateError === null && (
        <div className="rounded-lg border border-error/40 bg-surface-container-lowest p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto h-8 w-8 text-error" />
          <p className="mt-3 font-headline-sm text-on-surface uppercase">
            Không thể tải dữ liệu báo cáo doanh thu
          </p>
          <p className="mt-1 font-body-sm text-secondary">
            {(error as Error)?.message ||
              'Đã có lỗi xảy ra khi kết nối máy chủ.'}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container px-4 py-2 font-label-md text-on-surface uppercase hover:bg-surface-container-high"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {/* Report Content */}
      {data && dateError === null && !isError && (
        <>
          <AdminReportKpiCards
            summary={data.summary}
            reportType={data.reportType}
            dayCount={data.dailyStats.length}
          />

          <AdminReportChart
            dailyStats={data.dailyStats}
            summary={data.summary}
            reportType={data.reportType}
          />

          <AdminDailySalesTable
            dailyStats={data.dailyStats}
            summary={data.summary}
            reportType={data.reportType}
          />
        </>
      )}
    </div>
  );
};
