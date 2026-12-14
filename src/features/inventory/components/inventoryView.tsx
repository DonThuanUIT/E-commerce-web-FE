import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  Boxes,
  CheckCircle2,
  LockKeyhole,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useStaffAuthStore } from '../../staffAuth/stores/useStaffAuthStore';
import { listInventory, type Variant } from '../services/inventoryService';
import { MovementDialog } from './movementDialog';

export function InventoryView() {
  const staff = useStaffAuthStore((s) => s.staff);
  const canWrite = staff?.permissions.includes('inventory:write');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [item, setItem] = useState<Variant>();
  const [message, setMessage] = useState('');
  const query = useQuery({
    queryKey: ['admin-inventory', staff?.id, q, page],
    queryFn: ({ signal }) => listInventory(q, page, signal),
    retry: false,
    gcTime: 0,
  });
  const data = query.data;
  function close() {
    setItem(undefined);
    void query.refetch();
  }
  return (
    <section className="mx-auto max-w-[1440px] space-y-5 p-4 font-storefront text-sm text-slate-900 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="mb-1 font-mono text-[11px] tracking-widest text-slate-500 uppercase">
            Operations / Inventory
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Quản lý tồn kho
          </h1>
        </div>
        <button
          type="button"
          aria-label="Tải lại tồn kho"
          onClick={() => {
            setMessage('');
            void query.refetch();
          }}
          disabled={query.isFetching}
          className="flex items-center gap-2 rounded-md border border-slate-200 bg-white p-3"
        >
          <RefreshCw
            size={16}
            className={query.isFetching ? 'animate-spin' : ''}
          />
          <span className="hidden sm:inline">Tải lại</span>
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
      {data && !query.isError && (
        <div>
          <p className="mb-2 text-xs text-slate-600">
            Tổng trên trang này · {data.items.length} biến thể
          </p>
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {(
              [
                ['onHand', 'Thực tế', Boxes, 'bg-slate-900'],
                ['reserved', 'Giữ chỗ', LockKeyhole, 'bg-amber-500'],
                ['available', 'Khả dụng', CheckCircle2, 'bg-emerald-600'],
              ] as const
            ).map(([key, label, Icon, color]) => (
              <div
                key={key}
                className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4"
              >
                <div className="flex items-center justify-between text-xs text-slate-600">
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
        </div>
      )}
      <div className="rounded-lg border border-slate-200 bg-white">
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
            aria-label="Tìm theo SKU hoặc tên sản phẩm"
            type="search"
            name="q"
            maxLength={100}
            placeholder="SKU hoặc tên sản phẩm"
            className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2.5"
          />
          <button
            type="submit"
            className="flex items-center gap-2 rounded-md bg-black px-4 py-2 text-white"
          >
            <Search size={15} />
            Tìm
          </button>
          {q && (
            <button
              type="reset"
              className="px-2 underline"
              onClick={() => {
                setQ('');
                setPage(0);
                setMessage('');
              }}
            >
              Xóa lọc
            </button>
          )}
        </form>
        {query.isPending ? (
          <p role="status" className="p-6">
            Đang tải tồn kho…
          </p>
        ) : query.isError || !data ? (
          <p role="alert" className="p-6">
            Không tải được tồn kho.{' '}
            <button className="underline" onClick={() => void query.refetch()}>
              Thử lại
            </button>
          </p>
        ) : (
          <>
            <div className="hidden grid-cols-[minmax(0,1fr)_100px_86px_96px_110px] items-center bg-slate-50 px-5 py-3 text-center text-xs text-slate-600 lg:grid">
              <span className="text-left">Sản phẩm / SKU</span>
              <span>Thực tế</span>
              <span>Giữ chỗ</span>
              <span>Khả dụng</span>
              <span>{canWrite ? 'Thao tác' : 'Chỉ xem'}</span>
            </div>
            {!data.items.length && (
              <p className="p-8 text-center text-slate-600">
                Không tìm thấy biến thể.
              </p>
            )}
            {data.items.map((row) => (
              <article
                key={row.variantId}
                className="grid grid-cols-3 items-center gap-y-4 border-b border-slate-100 p-4 text-center lg:grid-cols-[minmax(0,1fr)_100px_86px_96px_110px] lg:px-5"
              >
                <div className="col-span-3 text-left break-words lg:col-span-1 lg:pr-2">
                  <h2 className="font-semibold">{row.productName}</h2>
                  <p className="mt-1 font-mono text-xs text-slate-600">
                    {row.sku} {row.options && ' · ' + row.options}
                  </p>
                </div>
                {(
                  [
                    ['Thực tế', row.onHand],
                    ['Giữ chỗ', row.reserved],
                    ['Khả dụng', row.available],
                  ] as const
                ).map(([label, count]) => (
                  <div key={label}>
                    <span className="mb-1 block text-xs text-slate-500 lg:hidden">
                      {label}
                    </span>
                    <span
                      className={
                        'font-mono ' +
                        (label === 'Khả dụng'
                          ? count
                            ? 'font-semibold text-emerald-700'
                            : 'font-semibold text-rose-700'
                          : '')
                      }
                    >
                      {count}
                    </span>
                  </div>
                ))}
                {canWrite && (
                  <button
                    disabled={query.isFetching}
                    onClick={() => {
                      setMessage('');
                      setItem(row);
                    }}
                    className="col-span-3 flex items-center justify-center gap-1 rounded-md bg-slate-100 py-2.5 text-xs font-medium hover:bg-black hover:text-white lg:col-span-1"
                  >
                    <ArrowLeftRight size={14} />
                    Điều chỉnh
                  </button>
                )}
              </article>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs text-slate-600">
              <span>
                {data.totalElements} biến thể · Trang {page + 1}/
                {Math.max(1, data.totalPages)}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={data.first}
                  className="rounded border px-3 py-2 disabled:opacity-40"
                  onClick={() => setPage(page - 1)}
                >
                  Trước
                </button>
                <button
                  disabled={data.last}
                  className="rounded border px-3 py-2 disabled:opacity-40"
                  onClick={() => setPage(page + 1)}
                >
                  Sau
                </button>
              </div>
            </div>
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
    </section>
  );
}
