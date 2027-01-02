import { variantLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  BellRing,
  Boxes,
  CheckCircle2,
  History,
  LockKeyhole,
  RefreshCw,
  Search,
  TriangleAlert,
} from 'lucide-react';
import { useStaffAuthStore } from '../../staffAuth/stores/useStaffAuthStore';
import { staffAxios } from '../../staffAuth/services/staffAxios';
import { listInventory, type Variant } from '../services/inventoryService';
import {
  createReorderLevelService,
  type InventoryLevel,
  type LowStockItem,
} from '../services/reorderLevelService';
import { getStockStatus } from '../utils/reorderLevel';
import { LowStockPanel } from './lowStockPanel';
import { MovementDialog } from './movementDialog';
import { MovementHistoryDialog } from './movementHistoryDialog';
import {
  ReorderLevelDialog,
  type ReorderLevelTarget,
} from './reorderLevelDialog';

const reorderLevelService = createReorderLevelService(staffAxios);
const INVENTORY_KEY = 'admin-inventory';
const GRID =
  'lg:grid-cols-[minmax(0,1fr)_76px_76px_76px_88px_256px] xl:grid-cols-[minmax(0,1fr)_84px_80px_84px_96px_348px] lg:px-5';

type Tab = 'all' | 'low';

/** Low-stock rows carry no available count; derive it for the movement dialog. */
function toVariant(item: LowStockItem): Variant {
  return {
    variantId: item.variantId,
    sku: item.sku,
    productName: item.productName,
    options: item.options,
    onHand: item.onHand,
    reserved: item.reserved,
    available: item.onHand - item.reserved,
    reorderLevel: item.reorderLevel,
    belowReorderLevel: true,
  };
}

export function InventoryView() {
  const staff = useStaffAuthStore((s) => s.staff);
  const canWrite = staff?.permissions.includes('inventory:write');
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [lowPage, setLowPage] = useState(0);
  const [item, setItem] = useState<Variant>();
  const [historyItem, setHistoryItem] = useState<Variant>();
  const [levelItem, setLevelItem] = useState<ReorderLevelTarget>();
  const [message, setMessage] = useState('');
  const query = useQuery({
    queryKey: [INVENTORY_KEY, staff?.id, q, page],
    queryFn: ({ signal }) => listInventory(q, page, signal),
    retry: false,
    gcTime: 0,
  });
  const lowStock = useQuery({
    queryKey: [INVENTORY_KEY, 'low-stock', staff?.id, lowPage],
    queryFn: ({ signal }) => reorderLevelService.listLowStock(lowPage, signal),
    retry: false,
  });
  const data = query.data;
  const lowCount = lowStock.data?.totalElements ?? 0;
  const isFetching = query.isFetching || lowStock.isFetching;

  /** Stock and thresholds both feed the two lists, so refresh both. */
  function refreshAll() {
    void queryClient.invalidateQueries({ queryKey: [INVENTORY_KEY] });
    void queryClient.invalidateQueries({
      queryKey: ['admin-inventory-movements'],
    });
  }
  function close() {
    setItem(undefined);
    refreshAll();
  }
  function closeLevel() {
    setLevelItem(undefined);
  }
  function finishLevel(target: ReorderLevelTarget, result: InventoryLevel) {
    setLevelItem(undefined);
    setMessage(
      msg('{0} · Minimum stock set to {1}. ', target.sku, result.reorderLevel) +
        (result.belowReorderLevel
          ? msg(
              'Current stock of {0} is below the threshold. Added to low stock.',
              result.onHand,
            )
          : result.reorderLevel === 0
            ? msg('Low stock alert disabled.')
            : msg(
                'Current stock of {0} is above or at the threshold.',
                result.onHand,
              )),
    );
    refreshAll();
  }
  function switchTab(next: Tab) {
    setTab(next);
    setMessage('');
  }

  return (
    <section className="mx-auto max-w-[1440px] space-y-5 p-4 font-storefront text-sm text-slate-900 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="mb-1 font-mono text-[11px] tracking-widest text-slate-500 uppercase">
            {msg('Operations / Inventory')}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {msg('Inventory management')}
          </h1>
        </div>
        <button
          type="button"
          aria-label={msg('Refresh inventory')}
          onClick={() => {
            setMessage('');
            refreshAll();
          }}
          disabled={isFetching}
          className="flex items-center gap-2 rounded-md border border-slate-200 bg-white p-3"
        >
          <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">{msg('Reload')}</span>
        </button>
      </div>
      {message && (
        <p
          role="status"
          className="break-words rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
        >
          {message}
        </p>
      )}
      {tab === 'all' && lowCount > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900"
        >
          <span className="flex items-center gap-2">
            <TriangleAlert size={16} className="shrink-0" />
            {msg('There are')} {lowCount}{' '}
            {msg('variants below minimum stock. Check for replenishment.')}
          </span>
          <button
            type="button"
            onClick={() => switchTab('low')}
            className="rounded-md bg-amber-900 px-3 py-2 text-xs font-medium text-white hover:bg-amber-800"
          >
            {msg('View list')}
          </button>
        </div>
      )}
      {tab === 'all' && data && !query.isError && (
        <div>
          <p className="mb-2 text-xs text-slate-600">
            {msg('Page totals ·')} {data.items.length} {msg('variants')}
          </p>
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {(
              [
                ['onHand', msg('On hand'), Boxes, 'bg-slate-900'],
                ['reserved', msg('Reserved'), LockKeyhole, 'bg-amber-500'],
                ['available', msg('Available'), CheckCircle2, 'bg-emerald-600'],
              ] as const
            ).map(([key, label, Icon, color]) => (
              <div
                key={key}
                className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4"
              >
                <div className="flex min-h-8 items-center justify-between text-xs text-slate-600 sm:min-h-4">
                  {label}
                  <Icon className="hidden sm:block" size={16} />
                </div>
                <strong className="mt-2 block font-mono text-xl break-all">
                  {data.items.reduce((sum, row) => sum + row[key], 0)}
                </strong>
                <div className={'mt-3 h-0.5 w-8 ' + color} />
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            {msg('Available = On hand − Reserved for orders.')}
          </p>
        </div>
      )}
      <div className="rounded-lg border border-slate-200 bg-white">
        <div
          role="tablist"
          aria-label={msg('Inventory view')}
          className="flex gap-1 border-b border-slate-200 px-4 pt-3"
        >
          {(
            [
              ['all', msg('All variants')],
              ['low', msg('Low stock')],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => switchTab(value)}
              className={
                '-mb-px flex items-center gap-2 border-b-2 px-3 pb-3 font-medium ' +
                (tab === value
                  ? 'border-black text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900')
              }
            >
              {label}
              {value === 'low' && lowCount > 0 && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-xs text-amber-800">
                  {lowCount}
                </span>
              )}
            </button>
          ))}
        </div>
        {tab === 'low' ? (
          <LowStockPanel
            data={lowStock.data}
            isPending={lowStock.isPending}
            isError={lowStock.isError}
            isFetching={isFetching}
            canWrite={Boolean(canWrite)}
            page={lowPage}
            onPageChange={setLowPage}
            onRetry={() => void lowStock.refetch()}
            onRestock={(row) => {
              setMessage('');
              setItem(toVariant(row));
            }}
            onEditLevel={(row) => {
              setMessage('');
              setLevelItem(row);
            }}
          />
        ) : (
          <>
            <form
              className="flex flex-wrap gap-2 border-b border-slate-200 p-4"
              onSubmit={(e) => {
                e.preventDefault();
                setMessage('');
                setQ(String(new FormData(e.currentTarget).get('q')).trim());
                setPage(0);
              }}
            >
              <input
                aria-label={msg('Search by SKU or product name')}
                type="search"
                name="q"
                maxLength={100}
                defaultValue={q}
                placeholder={msg('Name or SKU')}
                enterKeyHint="search"
                className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 md:px-3 py-2.5 max-md:min-h-11 max-md:text-base max-md:placeholder:text-sm"
              />
              <button
                type="submit"
                className="flex items-center gap-2 rounded-md bg-black px-4 py-2 text-white"
              >
                <Search size={15} />
                {msg('Search')}
              </button>
              {q && (
                <button
                  type="reset"
                  className="px-2 underline max-sm:basis-full max-sm:text-left"
                  onClick={() => {
                    setQ('');
                    setPage(0);
                    setMessage('');
                  }}
                >
                  {msg('Clear filters')}
                </button>
              )}
            </form>
            {query.isPending ? (
              <p role="status" className="p-6">
                {msg('Loading inventory…')}
              </p>
            ) : query.isError || !data ? (
              <p role="alert" className="p-6">
                {msg('Could not load inventory.')}{' '}
                <button
                  className="underline"
                  onClick={() => void query.refetch()}
                >
                  {msg('Retry')}
                </button>
              </p>
            ) : (
              <>
                <div
                  className={
                    'hidden items-center bg-slate-50 py-3 text-right text-xs text-slate-600 lg:grid ' +
                    GRID
                  }
                >
                  <span className="text-left">{msg('Product / SKU')}</span>
                  <span>{msg('On hand')}</span>
                  <span>{msg('Reserved')}</span>
                  <span>{msg('Available')}</span>
                  <span>{msg('Minimum stock')}</span>
                  <span className="text-center">{msg('Actions')}</span>
                </div>
                {!data.items.length && (
                  <p className="p-8 text-center text-slate-600">
                    {msg('No variants found.')}
                  </p>
                )}
                {data.items.map((row) => {
                  const status = getStockStatus(row.onHand, row.reorderLevel);
                  return (
                    <article
                      key={row.variantId}
                      className={
                        'grid grid-cols-4 items-center gap-y-4 border-b border-slate-200 p-4 text-center last:border-b-0 hover:bg-slate-50/70 max-lg:mx-3 max-lg:my-3 max-lg:rounded-xl max-lg:border lg:text-right ' +
                        GRID
                      }
                    >
                      <div className="col-span-4 min-w-0 text-left [overflow-wrap:anywhere] lg:col-span-1 lg:pr-2">
                        <h2 className="font-semibold">{row.productName}</h2>
                        <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                          <span className="rounded bg-slate-100 px-2 py-1 font-mono font-semibold text-slate-800 select-all">
                            {row.sku}
                          </span>
                          {row.options && (
                            <>
                              <span
                                aria-hidden="true"
                                className="text-slate-400"
                              >
                                {' · '}
                              </span>
                              <span>{variantLabel(row.options)}</span>
                            </>
                          )}
                        </p>
                      </div>
                      {(
                        [
                          ['onHand', msg('On hand')],
                          ['reserved', msg('Reserved')],
                          ['available', msg('Available')],
                        ] as const
                      ).map(([key, label]) => (
                        <div key={key}>
                          <span className="mb-1 flex min-h-8 items-end justify-center text-xs text-slate-500 lg:hidden">
                            {label}
                          </span>
                          <span
                            className={
                              'font-mono tabular-nums max-lg:text-base ' +
                              (key === 'available'
                                ? row[key]
                                  ? 'font-semibold text-emerald-700'
                                  : 'font-semibold text-rose-700'
                                : '')
                            }
                          >
                            {row[key]}
                          </span>
                        </div>
                      ))}
                      <div>
                        <span className="mb-1 flex min-h-8 items-end justify-center text-xs text-slate-500 lg:hidden">
                          {msg('Minimum stock')}
                        </span>
                        <span className="font-mono">{row.reorderLevel}</span>
                        {status !== 'OK' && row.belowReorderLevel && (
                          <span
                            className={
                              'mt-1 block text-[11px] font-medium ' +
                              (status === 'OUT'
                                ? 'text-rose-700'
                                : 'text-amber-700')
                            }
                          >
                            {status === 'OUT'
                              ? msg('Out of stock')
                              : msg('Below minimum')}
                          </span>
                        )}
                      </div>
                      {canWrite ? (
                        <div className="col-span-4 grid grid-cols-3 gap-1.5 lg:col-span-1 lg:pl-3">
                          <button
                            disabled={isFetching}
                            onClick={() => {
                              setMessage('');
                              setItem(row);
                            }}
                            className="flex min-h-11 items-center justify-center gap-1 rounded-md bg-slate-900 px-1.5 text-xs font-medium whitespace-nowrap text-white hover:bg-black disabled:opacity-40"
                          >
                            <ArrowLeftRight size={14} />
                            {msg('Stock in / out')}
                          </button>
                          <button
                            disabled={isFetching}
                            onClick={() => {
                              setMessage('');
                              setLevelItem(row);
                            }}
                            aria-label={msg('Minimum for {0}', row.sku)}
                            className="flex items-center justify-center gap-1 rounded-md bg-slate-100 px-1.5 py-2.5 text-xs font-medium whitespace-nowrap hover:bg-black hover:text-white disabled:opacity-40"
                          >
                            <BellRing size={14} />
                            {msg('Minimum')}
                          </button>
                          <button
                            type="button"
                            disabled={isFetching}
                            onClick={() => setHistoryItem(row)}
                            aria-label={msg('History for {0}', row.sku)}
                            className="flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-1.5 py-2.5 text-xs font-medium whitespace-nowrap text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <History size={14} />
                            {msg('History')}
                          </button>
                        </div>
                      ) : (
                        <div className="col-span-4 flex justify-center lg:col-span-1 lg:justify-end lg:pl-3">
                          <button
                            type="button"
                            disabled={isFetching}
                            onClick={() => setHistoryItem(row)}
                            aria-label={msg('History for {0}', row.sku)}
                            className="flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <History size={14} />
                            {msg('History')}
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
                <div className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs text-slate-600">
                  <span>
                    {data.totalElements} {msg('variants · Page')} {page + 1}/
                    {Math.max(1, data.totalPages)}
                  </span>
                  <div className="flex gap-2">
                    <button
                      disabled={data.first}
                      className="rounded border px-3 py-2 disabled:opacity-40"
                      onClick={() => setPage(page - 1)}
                    >
                      {msg('Previous')}
                    </button>
                    <button
                      disabled={data.last}
                      className="rounded border px-3 py-2 disabled:opacity-40"
                      onClick={() => setPage(page + 1)}
                    >
                      {msg('Next')}
                    </button>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
      {item && canWrite && (
        <MovementDialog
          item={item}
          close={close}
          finish={(msg) => {
            setMessage(msg);
            close();
          }}
        />
      )}
      {levelItem && canWrite && (
        <ReorderLevelDialog
          item={levelItem}
          close={closeLevel}
          finish={(result) => finishLevel(levelItem, result)}
        />
      )}
      {historyItem && (
        <MovementHistoryDialog
          item={historyItem}
          close={() => setHistoryItem(undefined)}
        />
      )}
    </section>
  );
}
