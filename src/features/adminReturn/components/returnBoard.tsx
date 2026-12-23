import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { ImageOff } from 'lucide-react';
import { formatDateTime } from '../../../shared/utils/formatters';
import { RETURN_REASON_LABELS } from '../../returns/types/returnType';
import { useAdminReturns } from '../hooks/useAdminReturns';
import type {
  AdminReturnListItem,
  AdminReturnStatus,
} from '../types/adminReturnType';
import {
  formatReturnCode,
  getReturnActionError,
} from '../utils/returnProcessing';
import { ReturnAmount } from './returnAmount';

const COLUMN_SIZE = 10;

const COLUMNS: ReadonlyArray<{
  status: AdminReturnStatus;
  label: string;
  dotClass: string;
}> = [
  {
    status: 'REQUESTED',
    label: msg('Pending approval'),
    dotClass: 'bg-amber-500',
  },
  {
    status: 'APPROVED',
    label: msg('Awaiting return'),
    dotClass: 'bg-blue-500',
  },
  { status: 'RECEIVED', label: msg('Inspected'), dotClass: 'bg-purple-500' },
  { status: 'COMPLETED', label: msg('Completed'), dotClass: 'bg-emerald-500' },
];

interface ReturnBoardProps {
  search: string;
  type: string;
  selectedId: string;
  onSelect: (returnId: string) => void;
  onShowAll: (status: AdminReturnStatus) => void;
}

/** Workflow board with the newest requests of every processing stage. */
export const ReturnBoard: React.FC<ReturnBoardProps> = ({
  search,
  type,
  selectedId,
  onSelect,
  onShowAll,
}) => (
  <div className="grid items-start gap-3 sm:grid-cols-2">
    {COLUMNS.map((column) => (
      <BoardColumn
        key={column.status}
        {...column}
        search={search}
        type={type}
        selectedId={selectedId}
        onSelect={onSelect}
        onShowAll={onShowAll}
      />
    ))}
  </div>
);

const BoardColumn: React.FC<ReturnBoardProps & (typeof COLUMNS)[number]> = ({
  status,
  label,
  dotClass,
  search,
  type,
  selectedId,
  onSelect,
  onShowAll,
}) => {
  const { data, isLoading, isError, error, refetch } = useAdminReturns({
    q: search,
    status,
    type,
    page: 0,
    size: COLUMN_SIZE,
  });
  const hiddenCount = data ? data.totalElements - data.items.length : 0;

  return (
    <section
      aria-label={label}
      className="min-w-0 rounded-lg border border-[#e5e7eb] bg-surface-container p-2"
    >
      <header className="flex items-center justify-between px-1 py-1.5">
        <h2 className="flex items-center gap-2 font-label-sm tracking-wider text-on-surface uppercase">
          <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
          {label}
        </h2>
        <span className="rounded bg-surface-container-lowest px-1.5 py-0.5 font-label-sm text-on-surface">
          {data?.totalElements ?? '–'}
        </span>
      </header>

      <div className="mt-1 space-y-2">
        {isLoading && (
          <div
            role="status"
            aria-label={msg('Loading {0}', label)}
            className="h-28 animate-pulse rounded-lg bg-surface-container-high"
          />
        )}
        {isError && (
          <div
            role="alert"
            className="rounded-lg bg-surface-container-lowest p-3 font-body-sm text-error"
          >
            {getReturnActionError(error)}{' '}
            <button
              type="button"
              onClick={() => refetch()}
              className="cursor-pointer underline"
            >
              {msg('Retry')}
            </button>
          </div>
        )}
        {data?.items.length === 0 && (
          <p className="px-1 py-6 text-center font-body-sm text-secondary">
            {msg('No requests.')}
          </p>
        )}
        {data?.items.map((item) => (
          <BoardCard
            key={item.id}
            item={item}
            selected={item.id === selectedId}
            onSelect={onSelect}
          />
        ))}
        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => onShowAll(status)}
            className="w-full cursor-pointer rounded-lg py-2 font-label-sm text-secondary hover:bg-surface-container-high hover:text-on-surface"
          >
            {msg('Load more')} {hiddenCount} {msg('requests')}
          </button>
        )}
      </div>
    </section>
  );
};

interface BoardCardProps {
  item: AdminReturnListItem;
  selected: boolean;
  onSelect: (returnId: string) => void;
}

const BoardCard: React.FC<BoardCardProps> = ({ item, selected, onSelect }) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={() => onSelect(item.id)}
    className={`block w-full cursor-pointer rounded-lg border bg-surface-container-lowest p-3 text-left transition-colors ${
      selected
        ? 'border-primary shadow-sm'
        : 'border-transparent hover:border-outline'
    }`}
  >
    <span className="flex flex-wrap items-center justify-between gap-1">
      <span className="font-label-md font-semibold text-on-surface">
        #{formatReturnCode(item.id)}
      </span>
      <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-label-sm text-amber-800">
        {RETURN_REASON_LABELS[item.reasonCategory] ?? item.reasonCategory}
      </span>
    </span>
    <span className="mt-1.5 block truncate font-body-sm font-medium text-on-surface">
      {item.customerName}
    </span>
    <span className="block truncate font-label-sm text-secondary">
      {item.orderCode} ·{' '}
      {item.type === 'EXCHANGE' ? msg('Exchange') : msg('Refund')}
    </span>
    <span className="mt-2 flex items-center gap-2 rounded bg-surface-container-low p-1.5">
      {item.firstItemImageUrl ? (
        <img
          src={item.firstItemImageUrl}
          alt=""
          className="h-9 w-9 shrink-0 rounded object-cover"
        />
      ) : (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-surface-container-high">
          <ImageOff aria-hidden="true" className="h-4 w-4 text-secondary" />
        </span>
      )}
      <span className="min-w-0">
        <span className="block truncate font-body-sm text-on-surface">
          {item.firstItemName ?? msg('Product')}
        </span>
        <span className="block font-label-sm text-secondary">
          {item.totalItems} {msg('products')}
        </span>
      </span>
    </span>
    <span className="mt-2 flex flex-wrap items-center justify-between gap-1">
      <span className="font-label-sm text-secondary">
        {formatDateTime(item.createdAt)}
      </span>
      <span className="font-label-md font-semibold text-on-surface">
        <ReturnAmount
          refundAmount={item.refundAmount}
          surchargeAmount={item.surchargeAmount}
        />
      </span>
    </span>
  </button>
);
