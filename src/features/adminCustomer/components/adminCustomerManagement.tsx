import { msg } from '../../../shared/i18n/language.ts';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Users,
} from 'lucide-react';
import {
  useAdminCustomerStats,
  useAdminCustomers,
} from '../hooks/useAdminCustomers';
import { AdminCustomerFilters } from './adminCustomerFilters';
import { AdminCustomerTable } from './adminCustomerTable';

const PAGE_SIZE = 20;

export const AdminCustomerManagement: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlKeyword = searchParams.get('keyword') || '';
  const urlStatus = searchParams.get('status') || 'ALL';
  const rawPage = Number.parseInt(searchParams.get('page') || '0', 10);
  const page = Number.isFinite(rawPage) && rawPage >= 0 ? rawPage : 0;

  const [prevUrlKeyword, setPrevUrlKeyword] = useState(urlKeyword);
  const [searchInput, setSearchInput] = useState(urlKeyword);

  if (urlKeyword !== prevUrlKeyword) {
    setPrevUrlKeyword(urlKeyword);
    setSearchInput(urlKeyword);
  }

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

  // Sync debounced keyword search with URL query parameters
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlKeyword) return;

    const timer = setTimeout(() => {
      updateUrlParams({ keyword: trimmed || null }, true);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, urlKeyword, updateUrlParams]);

  const queryParams = useMemo(
    () => ({
      keyword: urlKeyword || undefined,
      status: urlStatus !== 'ALL' ? urlStatus : undefined,
      page,
      size: PAGE_SIZE,
    }),
    [urlKeyword, urlStatus, page],
  );

  const { data, isLoading, isError, error, refetch, isRefetching } =
    useAdminCustomers(queryParams);
  const { data: stats, refetch: refetchStats } = useAdminCustomerStats();

  const hasActiveFilters = Boolean(urlKeyword || urlStatus !== 'ALL');

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const handleRefresh = () => {
    refetch();
    refetchStats();
  };

  const kpiCards = [
    {
      label: msg('Total customers'),
      value: stats?.totalCustomers ?? '—',
      sub: msg('Current profiles'),
      icon: Users,
      accent: false,
    },
    {
      label: msg('Active'),
      value: stats?.activeCustomers ?? '—',
      sub: msg('Enabled accounts'),
      icon: CheckCircle2,
      accent: false,
    },
    {
      label: msg('Email verified'),
      value: stats?.verifiedCustomers ?? '—',
      sub: msg('Verified email addresses'),
      icon: ShieldCheck,
      accent: false,
    },
    {
      label: msg('Ordered'),
      value: stats?.customersWithOrders ?? '—',
      sub: msg('At least one order'),
      icon: ShoppingBag,
      accent: true,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
      {/* Header matching Stitch Screen 7 */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e5e7eb] pb-space-md">
        <div>
          <p className="font-label-sm tracking-widest text-secondary uppercase">
            {msg('Customer records')}
          </p>
          <h1 className="mt-1 font-headline-md tracking-tight text-on-surface uppercase">
            {msg('Customer lookup')}
          </h1>
          <p className="mt-1 font-body-sm text-secondary">
            {msg(
              'Search by email or phone to view profiles, orders and returns.',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefetching}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container-lowest px-3.5 py-2 font-label-sm text-on-surface uppercase shadow-xs transition hover:bg-surface-container disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefetching ? 'animate-spin' : ''}`}
          />
          {msg('Refresh')}
        </button>
      </div>

      {/* Real-time KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-lg border p-4 shadow-sm ${
                card.accent
                  ? 'border-[#111827] bg-[#111827] text-white'
                  : 'border-[#e5e7eb] bg-surface-container-lowest text-on-surface'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`font-label-sm uppercase ${
                    card.accent ? 'text-zinc-300' : 'text-secondary'
                  }`}
                >
                  {card.label}
                </span>
                <Icon
                  className={`h-4 w-4 ${
                    card.accent ? 'text-zinc-300' : 'text-secondary'
                  }`}
                />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold tabular-nums">
                {card.value}
              </p>
              <p
                className={`mt-1 text-[11px] ${
                  card.accent ? 'text-zinc-400' : 'text-secondary'
                }`}
              >
                {card.sub}
              </p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <AdminCustomerFilters
        searchText={searchInput}
        status={urlStatus}
        hasActiveFilters={hasActiveFilters}
        onSearchTextChange={setSearchInput}
        onSearchSubmit={() =>
          updateUrlParams({ keyword: searchInput.trim() || null }, true)
        }
        onStatusChange={(nextStatus) =>
          updateUrlParams(
            { status: nextStatus === 'ALL' ? null : nextStatus },
            true,
          )
        }
        onReset={handleResetFilters}
      />

      {/* Directory Table */}
      <AdminCustomerTable
        data={data}
        isLoading={isLoading}
        isError={isError}
        error={error instanceof Error ? error : null}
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
