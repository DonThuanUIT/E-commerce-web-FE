import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { useAdminOrders } from '../hooks/useAdminOrders';
import { toLocalYmd } from '../utils/adminOrderFormatters';
import { buildLocalDateRangeIso } from '../utils/adminOrderQuery';
import { AdminOrderFilters, type DatePreset } from './adminOrderFilters';
import { AdminOrderTable } from './adminOrderTable';

const PAGE_SIZE = 20;

export const AdminOrderManagement: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlOrderCode = searchParams.get('orderCode') || '';
  const urlStatus = searchParams.get('status') || 'ALL';
  const urlPaymentStatus = searchParams.get('paymentStatus') || '';
  const urlFromYmd = searchParams.get('from') || '';
  const urlToYmd = searchParams.get('to') || '';
  const urlPreset = (searchParams.get('preset') as DatePreset | null) || 'ALL';
  const rawPage = Number.parseInt(searchParams.get('page') || '0', 10);
  const page = Number.isFinite(rawPage) && rawPage >= 0 ? rawPage : 0;

  const [searchInput, setSearchInput] = useState(urlOrderCode);

  const updateUrlParams = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === '') {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      if (resetPage) {
        next.delete('page');
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  // Debounce search text -> URL query param without synchronous setState in effect
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlOrderCode) return;

    const timer = setTimeout(() => {
      updateUrlParams({ orderCode: trimmed || null }, true);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, urlOrderCode, updateUrlParams]);

  const dateRange = useMemo(
    () => buildLocalDateRangeIso(urlFromYmd, urlToYmd),
    [urlFromYmd, urlToYmd],
  );

  const queryParams = useMemo(
    () => ({
      orderCode: urlOrderCode || undefined,
      status: urlStatus !== 'ALL' ? urlStatus : undefined,
      paymentStatus: urlPaymentStatus || undefined,
      fromDate: dateRange.fromDate,
      toDate: dateRange.toDate,
      page,
      size: PAGE_SIZE,
    }),
    [urlOrderCode, urlStatus, urlPaymentStatus, dateRange, page],
  );

  const { data, isLoading, isError, error, refetch, isRefetching } =
    useAdminOrders(queryParams, !dateRange.invalidRange);

  const activePreset: DatePreset = useMemo(() => {
    if (!urlFromYmd && !urlToYmd) return 'ALL';
    return urlPreset || 'CUSTOM';
  }, [urlFromYmd, urlToYmd, urlPreset]);

  const hasActiveFilters = Boolean(
    urlOrderCode ||
    urlStatus !== 'ALL' ||
    urlPaymentStatus ||
    urlFromYmd ||
    urlToYmd,
  );

  const handleDatePresetSelect = (preset: DatePreset) => {
    if (preset === 'ALL') {
      updateUrlParams({ from: null, to: null, preset: null }, true);
      return;
    }

    const now = new Date();
    const toStr = toLocalYmd(now);
    const fromDateObj = new Date(now);
    if (preset === '7D') {
      fromDateObj.setDate(now.getDate() - 6);
    } else if (preset === '30D') {
      fromDateObj.setDate(now.getDate() - 29);
    }
    const fromStr = toLocalYmd(fromDateObj);

    updateUrlParams(
      {
        from: fromStr,
        to: toStr,
        preset,
      },
      true,
    );
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const totalElements = data?.totalElements ?? 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
      {/* Header matching Stitch Screen 4 & AuditLogHeader */}
      <div className="flex flex-col justify-between gap-space-md border-b border-[#e5e7eb] pb-space-md md:flex-row md:items-end">
        <div className="flex flex-col">
          <div className="mb-1 flex items-center gap-space-xs">
            <span className="font-label-sm tracking-widest text-secondary uppercase">
              MANIFEST LEDGER // FULFILLMENT PIPELINE
            </span>
            <span className="h-1 w-1 rounded-full bg-secondary" />
            <span className="font-label-sm text-secondary uppercase">
              US-47
            </span>
          </div>

          <h1 className="font-headline-lg tracking-tight text-on-surface uppercase">
            Quản Lý &amp; Tra Cứu Đơn Hàng
          </h1>

          <p className="mt-1 max-w-2xl font-body-sm text-secondary">
            Theo dõi toàn bộ đơn hàng trên hệ thống, lọc nhanh theo mã đơn,
            trạng thái xử lý, ngày đặt hàng và kiểm tra chi tiết từng giao dịch.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-space-sm self-start md:self-auto">
          <div className="flex items-center gap-space-xs rounded-lg border border-[#e5e7eb] bg-surface-container px-space-md py-2 text-on-surface">
            <span className="font-label-sm text-secondary uppercase">
              Tổng đơn khớp:
            </span>
            <span className="font-label-md font-semibold text-on-surface">
              {totalElements.toLocaleString('vi-VN')} ĐƠN
            </span>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isRefetching}
            className="flex h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container px-space-md font-label-md tracking-wider text-on-surface uppercase shadow-2xs transition-colors hover:bg-surface-container-high disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                isRefetching ? 'animate-spin text-primary' : 'text-secondary'
              }`}
            />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <AdminOrderFilters
        searchText={searchInput}
        status={urlStatus}
        paymentStatus={urlPaymentStatus}
        fromYmd={urlFromYmd}
        toYmd={urlToYmd}
        datePreset={activePreset}
        dateInvalid={dateRange.invalidRange}
        hasActiveFilters={hasActiveFilters}
        onSearchTextChange={(val) => setSearchInput(val)}
        onSearchSubmit={() =>
          updateUrlParams({ orderCode: searchInput.trim() || null }, true)
        }
        onStatusChange={(nextStatus) =>
          updateUrlParams(
            { status: nextStatus === 'ALL' ? null : nextStatus },
            true,
          )
        }
        onPaymentStatusChange={(nextPay) =>
          updateUrlParams({ paymentStatus: nextPay || null }, true)
        }
        onDatePresetSelect={handleDatePresetSelect}
        onDateRangeChange={(nextFrom, nextTo) =>
          updateUrlParams(
            {
              from: nextFrom || null,
              to: nextTo || null,
              preset: nextFrom || nextTo ? 'CUSTOM' : null,
            },
            true,
          )
        }
        onReset={handleResetFilters}
      />

      {/* Table */}
      <AdminOrderTable
        data={data}
        isLoading={isLoading}
        isError={isError}
        error={error}
        hasActiveFilters={hasActiveFilters}
        onRetry={() => refetch()}
        onResetFilters={handleResetFilters}
        onPageChange={(nextPage) =>
          updateUrlParams(
            { page: nextPage > 0 ? String(nextPage) : null },
            false,
          )
        }
      />
    </div>
  );
};
