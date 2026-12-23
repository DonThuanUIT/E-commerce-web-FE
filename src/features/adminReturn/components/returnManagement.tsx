import { msg } from '../../../shared/i18n/language.ts';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Columns2, Search, Table2 } from 'lucide-react';
import { ReturnBoard } from './returnBoard';
import { ReturnDetailPanel } from './returnDetailPanel';
import { ReturnLedger } from './returnLedger';

const SEARCH_DEBOUNCE_MS = 350;

/**
 * Return & refund workspace (UI-19, US-25): a board or ledger of requests next to the selected one.
 * View, filters and selection live in the URL so that a request can be linked to.
 */
export const ReturnManagement: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') ?? '';
  const type = searchParams.get('type') ?? '';
  const status = searchParams.get('status') ?? '';
  const selectedId = searchParams.get('id') ?? '';
  const isLedger = searchParams.get('view') === 'ledger';
  const page = Math.max(
    0,
    Number.parseInt(searchParams.get('page') ?? '', 10) || 0,
  );
  const [searchInput, setSearchInput] = useState(search);

  const updateParams = (updates: Record<string, string>) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(updates)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );

  useEffect(() => {
    const trimmed = searchInput.trim().replace(/^#/, '');
    if (trimmed === search) return;
    const timer = setTimeout(() => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (trimmed) next.set('q', trimmed);
          else next.delete('q');
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput, search, setSearchParams]);

  const select = (id: string) => updateParams({ id });

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e5e7eb] pb-4">
        <div>
          <h1 className="font-headline-lg tracking-tight text-on-surface">
            {msg('Returns & refunds')}
          </h1>
          <p className="mt-1 max-w-2xl font-body-sm text-secondary">
            {msg('Review requests, inspect returns, restock and refund.')}
          </p>
        </div>
        <div
          role="group"
          aria-label={msg('View')}
          className="flex rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-0.5"
        >
          <ViewButton
            active={!isLedger}
            onClick={() => updateParams({ view: '', status: '', page: '' })}
          >
            <Columns2 aria-hidden="true" className="h-3.5 w-3.5" />{' '}
            {msg('Board')}
          </ViewButton>
          <ViewButton
            active={isLedger}
            onClick={() => updateParams({ view: 'ledger' })}
          >
            <Table2 aria-hidden="true" className="h-3.5 w-3.5" /> {msg('List')}
          </ViewButton>
        </div>
      </header>

      <div className="flex flex-wrap gap-3">
        <label className="flex min-w-[240px] flex-1 items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container-lowest px-3 py-2">
          <Search
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-secondary"
          />
          <input
            type="search"
            value={searchInput}
            maxLength={100}
            onChange={(event) => setSearchInput(event.target.value)}
            aria-label={msg('Search returns')}
            placeholder={msg('Request ID, order, name or phone')}
            className="w-full bg-transparent font-body-sm text-on-surface focus:outline-none"
          />
        </label>
        <select
          aria-label={msg('Request type')}
          value={type}
          onChange={(event) =>
            updateParams({ type: event.target.value, page: '' })
          }
          className="cursor-pointer rounded-lg border border-[#e5e7eb] bg-surface-container-lowest px-3 py-2 font-body-sm text-on-surface"
        >
          <option value="">{msg('All types')}</option>
          <option value="REFUND">{msg('Refund')}</option>
          <option value="EXCHANGE">{msg('Exchange')}</option>
        </select>
      </div>

      <div
        className={
          selectedId
            ? 'grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]'
            : ''
        }
      >
        {/* Narrow screens show the selected request alone; closing it returns to the list. */}
        <div className={selectedId ? 'hidden min-w-0 xl:block' : ''}>
          {isLedger ? (
            <ReturnLedger
              search={search}
              type={type}
              status={status}
              page={page}
              selectedId={selectedId}
              onSelect={select}
              onStatusChange={(next) =>
                updateParams({ status: next, page: '' })
              }
              onPageChange={(next) =>
                updateParams({ page: next > 0 ? String(next) : '' })
              }
            />
          ) : (
            <ReturnBoard
              search={search}
              type={type}
              selectedId={selectedId}
              onSelect={select}
              onShowAll={(next) =>
                updateParams({ view: 'ledger', status: next, page: '' })
              }
            />
          )}
        </div>
        {selectedId && (
          <ReturnDetailPanel
            key={selectedId}
            returnId={selectedId}
            onClose={() => select('')}
          />
        )}
      </div>
    </div>
  );
};

interface ViewButtonProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

const ViewButton: React.FC<ViewButtonProps> = ({
  active,
  onClick,
  children,
}) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 font-label-sm ${
      active ? 'bg-primary text-on-primary' : 'text-secondary'
    }`}
  >
    {children}
  </button>
);
