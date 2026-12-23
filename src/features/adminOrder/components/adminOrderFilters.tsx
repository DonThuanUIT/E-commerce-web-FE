import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { AlertCircle, Calendar, Filter, Search, X } from 'lucide-react';
import {
  ORDER_PAYMENT_STATUS_OPTIONS,
  ORDER_STATUS_OPTIONS,
} from '../types/adminOrderType';

export type DatePreset = 'ALL' | 'TODAY' | '7D' | '30D' | 'CUSTOM';

interface AdminOrderFiltersProps {
  searchText: string;
  status: string;
  paymentStatus: string;
  fromYmd: string;
  toYmd: string;
  datePreset: DatePreset;
  dateInvalid: boolean;
  hasActiveFilters: boolean;
  onSearchTextChange: (value: string) => void;
  onSearchSubmit: () => void;
  onStatusChange: (status: string) => void;
  onPaymentStatusChange: (paymentStatus: string) => void;
  onDatePresetSelect: (preset: DatePreset) => void;
  onDateRangeChange: (nextFromYmd: string, nextToYmd: string) => void;
  onReset: () => void;
}

export const AdminOrderFilters: React.FC<AdminOrderFiltersProps> = ({
  searchText,
  status,
  paymentStatus,
  fromYmd,
  toYmd,
  datePreset,
  dateInvalid,
  hasActiveFilters,
  onSearchTextChange,
  onSearchSubmit,
  onStatusChange,
  onPaymentStatusChange,
  onDatePresetSelect,
  onDateRangeChange,
  onReset,
}) => {
  return (
    <div className="space-y-3 rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-space-md shadow-sm">
      {/* Row 1: Search, Date Presets, Custom Date Range, Payment Status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit();
          }}
          className="flex min-w-[260px] flex-1 items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container px-3 py-1.5"
        >
          <Search className="h-3.5 w-3.5 shrink-0 text-secondary" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => onSearchTextChange(e.target.value)}
            placeholder={msg('Search order code, name, phone or email...')}
            aria-label={msg('Search orders')}
            className="w-full bg-transparent font-body-sm text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => onSearchTextChange('')}
              aria-label={msg('Clear search')}
              className="text-secondary hover:text-on-surface cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </form>

        {/* Quick Date Presets */}
        <div className="flex items-center overflow-hidden rounded-lg border border-[#e5e7eb] bg-surface-container p-0.5">
          {(
            [
              { key: 'ALL', label: msg('All time') },
              { key: 'TODAY', label: msg('Today') },
              { key: '7D', label: msg('7 days') },
              { key: '30D', label: msg('30 days') },
            ] as const
          ).map((preset) => {
            const active = datePreset === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => onDatePresetSelect(preset.key)}
                className={`cursor-pointer rounded px-2.5 py-1 font-label-sm uppercase transition-colors ${
                  active
                    ? 'bg-primary text-on-primary shadow-2xs'
                    : 'text-secondary hover:text-on-surface'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Custom From / To Dates */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container px-2.5 py-1.5">
            <Calendar className="h-3.5 w-3.5 text-secondary" />
            <input
              type="date"
              value={fromYmd}
              onChange={(e) => onDateRangeChange(e.target.value, toYmd)}
              aria-label={msg('From')}
              title={msg('From')}
              className="bg-transparent font-body-sm text-xs text-on-surface focus:outline-none cursor-pointer"
            />
            <span className="font-label-sm text-secondary">→</span>
            <input
              type="date"
              value={toYmd}
              onChange={(e) => onDateRangeChange(fromYmd, e.target.value)}
              aria-label={msg('To')}
              title={msg('To')}
              className="bg-transparent font-body-sm text-xs text-on-surface focus:outline-none cursor-pointer"
            />
          </div>

          {/* Payment Status Select */}
          <div className="flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container px-2.5 py-1.5">
            <Filter className="h-3.5 w-3.5 text-secondary" />
            <select
              value={paymentStatus}
              onChange={(e) => onPaymentStatusChange(e.target.value)}
              aria-label={msg('Filter payment status')}
              className="cursor-pointer bg-transparent font-body-sm text-xs text-on-surface focus:outline-none"
            >
              {ORDER_PAYMENT_STATUS_OPTIONS.map((opt) => (
                <option
                  key={opt.code || 'ALL_PAYMENT'}
                  value={opt.code}
                  className="bg-surface-container-lowest text-on-surface"
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-error/40 bg-error-container/40 px-3 font-label-sm uppercase text-error transition hover:bg-error-container"
            >
              <X className="h-3.5 w-3.5" />
              {msg('Reset')}
            </button>
          )}
        </div>
      </div>

      {/* Inline Warning if fromDate > toDate */}
      {dateInvalid && (
        <div className="flex items-center gap-2 rounded-md border border-error/40 bg-error-container/30 px-3 py-2 text-xs text-error">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{msg('Start date cannot be after end date.')}</span>
        </div>
      )}

      {/* Row 2: Order Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-[#e5e7eb] pt-2.5">
        <span className="mr-1 font-label-sm uppercase text-secondary">
          {msg('Order status:')}
        </span>
        {ORDER_STATUS_OPTIONS.map((opt) => {
          const active = status.toUpperCase() === opt.code;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => onStatusChange(opt.code)}
              className={`cursor-pointer rounded-md border px-2.5 py-1 font-label-sm uppercase transition-colors ${
                active
                  ? 'border-primary bg-primary text-on-primary shadow-2xs'
                  : 'border-[#e5e7eb] bg-surface-container-low text-secondary hover:border-outline hover:text-on-surface'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
