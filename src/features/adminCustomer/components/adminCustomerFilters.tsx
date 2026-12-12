import React from 'react';
import { Filter, Search, X } from 'lucide-react';

interface AdminCustomerFiltersProps {
  searchText: string;
  status: string;
  hasActiveFilters: boolean;
  onSearchTextChange: (value: string) => void;
  onSearchSubmit: () => void;
  onStatusChange: (status: string) => void;
  onReset: () => void;
}

const CUSTOMER_STATUS_OPTIONS = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'ACTIVE', label: 'Hoạt động' },
  { value: 'INACTIVE', label: 'Tạm khóa / Ngừng hoạt động' },
] as const;

export const AdminCustomerFilters: React.FC<AdminCustomerFiltersProps> = ({
  searchText,
  status,
  hasActiveFilters,
  onSearchTextChange,
  onSearchSubmit,
  onStatusChange,
  onReset,
}) => {
  return (
    <div className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-space-md shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit();
          }}
          className="flex min-w-[260px] flex-1 items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container px-3 py-2"
        >
          <Search className="h-3.5 w-3.5 shrink-0 text-secondary" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => onSearchTextChange(e.target.value)}
            placeholder="Tìm theo email, số điện thoại (VD: 0901234567) hoặc họ tên..."
            aria-label="Tìm kiếm khách hàng"
            className="w-full bg-transparent font-body-sm text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => onSearchTextChange('')}
              aria-label="Xoá từ khoá tìm kiếm"
              className="cursor-pointer text-secondary hover:text-on-surface"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-surface-container px-2.5 py-2">
            <Filter className="h-3.5 w-3.5 text-secondary" />
            <label htmlFor="customer-status-filter" className="sr-only">
              Trạng thái tài khoản
            </label>
            <select
              id="customer-status-filter"
              value={status}
              onChange={(e) => onStatusChange(e.target.value)}
              className="cursor-pointer bg-transparent font-label-sm text-on-surface uppercase focus:outline-none"
            >
              {CUSTOMER_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#e5e7eb] bg-surface-container px-3 py-2 font-label-sm text-secondary uppercase transition hover:text-on-surface"
            >
              <X className="h-3 w-3" />
              Xoá lọc
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
