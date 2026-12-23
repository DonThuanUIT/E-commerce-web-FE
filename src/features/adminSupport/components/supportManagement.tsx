import { msg } from '../../../shared/i18n/language.ts';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { SUPPORT_STATUS_META } from '../../support/types/supportType';
import { useAdminSupportTickets } from '../hooks/useAdminSupport';
import type { SupportScope } from '../types/adminSupportType';
import { TicketList } from './ticketList';
import { TicketPanel } from './ticketPanel';

const SEARCH_DEBOUNCE_MS = 350;
const PAGE_SIZE = 20;

const SCOPES: ReadonlyArray<{ value: SupportScope; label: string }> = [
  { value: 'MINE', label: msg('Assigned to me') },
  { value: 'UNASSIGNED', label: msg('Unassigned') },
  { value: 'ALL', label: msg('All') },
];

/**
 * Support desk (US-28): assigned tickets next to the selected conversation.
 * Filters and selection live in the URL so that a ticket can be linked to.
 */
export const SupportManagement: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') ?? '';
  const status = searchParams.get('status') ?? '';
  const selectedId = searchParams.get('id') ?? '';
  const scope =
    SCOPES.find(({ value }) => value === searchParams.get('scope'))?.value ??
    'MINE';
  const page = Math.max(
    0,
    Number.parseInt(searchParams.get('page') ?? '', 10) || 0,
  );
  const [searchInput, setSearchInput] = useState(search);
  const unassigned = useAdminSupportTickets({
    scope: 'UNASSIGNED',
    page: 0,
    size: 1,
  });
  const unassignedCount = unassigned.data?.totalElements ?? 0;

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
    const trimmed = searchInput.trim();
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

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      <header className="border-b border-[#e5e7eb] pb-4">
        <h1 className="font-headline-lg tracking-tight text-on-surface">
          {msg('Customer support')}
        </h1>
        <p className="mt-1 font-body-sm text-secondary">
          {msg('Manage questions and complaints.')}
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        <div
          role="group"
          aria-label={msg('Scope')}
          className="flex rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-0.5"
        >
          {SCOPES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={scope === value}
              onClick={() => updateParams({ scope: value, page: '' })}
              className={`cursor-pointer rounded-md px-3 py-1.5 font-label-sm whitespace-nowrap ${
                scope === value
                  ? 'bg-primary text-on-primary'
                  : 'text-secondary'
              }`}
            >
              {label}
              {value === 'UNASSIGNED' &&
                unassignedCount > 0 &&
                ` (${unassignedCount})`}
            </button>
          ))}
        </div>
        <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container-lowest px-3 py-2">
          <Search
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-secondary"
          />
          <input
            type="search"
            value={searchInput}
            maxLength={100}
            onChange={(event) => setSearchInput(event.target.value)}
            aria-label={msg('Search tickets')}
            placeholder={msg('Ticket, subject, customer or order')}
            className="w-full bg-transparent font-body-sm text-on-surface focus:outline-none"
          />
        </label>
        <select
          aria-label={msg('Status')}
          value={status}
          onChange={(event) =>
            updateParams({ status: event.target.value, page: '' })
          }
          className="cursor-pointer rounded-lg border border-[#e5e7eb] bg-surface-container-lowest px-3 py-2 font-body-sm text-on-surface"
        >
          <option value="">{msg('All statuses')}</option>
          {Object.entries(SUPPORT_STATUS_META).map(([code, meta]) => (
            <option key={code} value={code}>
              {meta.label}
            </option>
          ))}
        </select>
      </div>

      <div
        className={
          selectedId
            ? 'grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'
            : ''
        }
      >
        {/* Narrow screens show the selected ticket alone; closing it returns to the list. */}
        <div className={selectedId ? 'hidden min-w-0 xl:block' : ''}>
          <TicketList
            query={{ q: search, status, scope, page, size: PAGE_SIZE }}
            selectedId={selectedId}
            onSelect={(id) => updateParams({ id })}
            onPageChange={(next) =>
              updateParams({ page: next > 0 ? String(next) : '' })
            }
          />
        </div>
        {selectedId && (
          <TicketPanel
            key={selectedId}
            ticketId={selectedId}
            onClose={() => updateParams({ id: '' })}
          />
        )}
      </div>
    </div>
  );
};
