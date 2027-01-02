import { variantLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { formatDateTime } from '../../../shared/utils/formatters';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import {
  listMovements,
  type MovementEntry,
  type Variant,
} from '../services/inventoryService';

interface Props {
  item: Variant;
  close: () => void;
}

function movementTypeMeta(entry: MovementEntry): {
  label: string;
  className: string;
} {
  switch (entry.typeCode) {
    case 'IN':
      return {
        label: msg('Manual stock in'),
        className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      };
    case 'OUT':
      return {
        label: msg('Manual stock out'),
        className: 'bg-rose-50 text-rose-800 border-rose-200',
      };
    case 'RETURN_IN':
      return {
        label: msg('Return restock'),
        className: 'bg-sky-50 text-sky-800 border-sky-200',
      };
    case 'EXCHANGE_OUT':
      return {
        label: msg('Exchange issue'),
        className: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    case 'ORDER_OUT':
      return {
        label: msg('Order shipment'),
        className: 'bg-slate-100 text-slate-800 border-slate-300',
      };
    default:
      return {
        label: entry.typeName || entry.typeCode,
        className: 'bg-slate-100 text-slate-700 border-slate-200',
      };
  }
}

export function MovementHistoryDialog({ item, close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState(0);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  const query = useQuery({
    queryKey: ['admin-inventory-movements', item.variantId, page],
    queryFn: ({ signal }) => listMovements(item.variantId, page, signal),
    retry: false,
  });

  const data = query.data;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="movement-history-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(96vw,780px)] overscroll-contain rounded-xl bg-white p-0 font-storefront text-sm text-slate-900 shadow-xl backdrop:bg-slate-950/45"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id="movement-history-title" className="text-xl font-semibold">
              {msg('Stock movement history')}
            </h2>
            <p className="mt-1 font-semibold [overflow-wrap:anywhere]">
              {item.productName}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 [overflow-wrap:anywhere]">
              <span className="font-mono font-semibold text-slate-800 select-all">
                {item.sku}
              </span>
              {item.options && ' · ' + variantLabel(item.options)}
            </p>
          </div>
          <button
            type="button"
            aria-label={msg('Close')}
            className="grid size-10 shrink-0 place-items-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            onClick={close}
          >
            <X size={18} />
          </button>
        </div>

        <dl className="grid grid-cols-3 divide-x divide-slate-200 border-b border-slate-200 bg-slate-50 py-3 text-center">
          {(
            [
              [msg('On hand'), item.onHand],
              [msg('Reserved'), item.reserved],
              [msg('Available'), item.available],
            ] as const
          ).map(([label, count]) => (
            <div key={label} className="min-w-0 px-2">
              <dt className="text-xs text-slate-600">{label}</dt>
              <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums">
                {count}
              </dd>
            </div>
          ))}
        </dl>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {query.isPending ? (
            <p role="status" className="p-8 text-center text-slate-600">
              {msg('Loading…')}
            </p>
          ) : query.isError || !data ? (
            <p role="alert" className="p-8 text-center text-rose-700">
              {msg('Could not load stock movement history.')}{' '}
              <button
                type="button"
                className="underline"
                onClick={() => void query.refetch()}
              >
                {msg('Retry')}
              </button>
            </p>
          ) : !data.items.length ? (
            <p className="p-8 text-center text-slate-600">
              {msg('No stock movements yet.')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-medium">{msg('Time')}</th>
                    <th className="px-4 py-3 font-medium">{msg('Type')}</th>
                    <th className="px-4 py-3 text-right font-medium">
                      {msg('Change')}
                    </th>
                    <th className="px-4 py-3 font-medium">{msg('Reason')}</th>
                    <th className="px-4 py-3 font-medium">
                      {msg('Performed by')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.items.map((entry) => {
                    const meta = movementTypeMeta(entry);
                    const isPositive = entry.delta > 0;
                    return (
                      <tr key={entry.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600 tabular-nums">
                          {formatDateTime(entry.createdAt)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={
                              'inline-flex items-center rounded-full border px-2 py-0.5 font-medium ' +
                              meta.className
                            }
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td
                          className={
                            'px-4 py-3 text-right font-mono font-semibold whitespace-nowrap tabular-nums ' +
                            (isPositive ? 'text-emerald-700' : 'text-rose-700')
                          }
                        >
                          {isPositive ? `+${entry.delta}` : entry.delta}
                        </td>
                        <td className="max-w-[260px] px-4 py-3 text-slate-800 [overflow-wrap:anywhere]">
                          {entry.reason || '—'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                          {entry.staffName || msg('System')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {data && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-600">
            <span>
              {msg(
                '{0} movements · Page {1}/{2}',
                data.totalElements,
                page + 1,
                Math.max(1, data.totalPages),
              )}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={data.first}
                className="rounded border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                {msg('Previous')}
              </button>
              <button
                type="button"
                disabled={data.last}
                className="rounded border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40"
                onClick={() => setPage((p) => p + 1)}
              >
                {msg('Next')}
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
