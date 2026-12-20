import { ArrowDownToLine, BellRing, CheckCircle2 } from 'lucide-react';
import type { PageResponse } from '../../../shared/types/apiType';
import type { LowStockItem } from '../services/reorderLevelService';

interface Props {
  data: PageResponse<LowStockItem> | undefined;
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  canWrite: boolean;
  page: number;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onRestock: (item: LowStockItem) => void;
  onEditLevel: (item: LowStockItem) => void;
}

const GRID = 'lg:grid-cols-[minmax(0,1fr)_84px_80px_84px_84px_200px] lg:px-5';

/**
 * Variants below their reorder level, largest shortage first (US-34).
 */
export function LowStockPanel({
  data,
  isPending,
  isError,
  isFetching,
  canWrite,
  page,
  onPageChange,
  onRetry,
  onRestock,
  onEditLevel,
}: Props) {
  if (isPending) {
    return (
      <p role="status" className="p-6">
        Đang tải danh sách sắp hết hàng…
      </p>
    );
  }
  if (isError || !data) {
    return (
      <p role="alert" className="p-6">
        Không tải được danh sách sắp hết hàng.{' '}
        <button className="underline" onClick={onRetry}>
          Thử lại
        </button>
      </p>
    );
  }
  if (!data.items.length) {
    return (
      <div className="flex flex-col items-center gap-2 p-10 text-center text-slate-600">
        <CheckCircle2 className="text-emerald-600" size={28} />
        <p className="font-medium text-slate-900">
          Không có biến thể nào dưới ngưỡng tồn kho.
        </p>
        <p>Biến thể có tồn thực tế thấp hơn ngưỡng tối thiểu sẽ hiện ở đây.</p>
      </div>
    );
  }

  return (
    <>
      <div
        className={
          'hidden items-center bg-slate-50 py-3 text-center text-xs text-slate-600 lg:grid ' +
          GRID
        }
      >
        <span className="text-left">Sản phẩm / SKU</span>
        <span>Thực tế</span>
        <span>Giữ chỗ</span>
        <span>Ngưỡng</span>
        <span>Thiếu</span>
        <span>{canWrite ? 'Thao tác' : 'Chỉ xem'}</span>
      </div>
      {data.items.map((row) => (
        <article
          key={row.variantId}
          className={
            'grid grid-cols-4 items-center gap-y-4 border-b border-slate-100 p-4 text-center ' +
            GRID
          }
        >
          <div className="col-span-4 text-left break-words lg:col-span-1 lg:pr-2">
            <h2 className="font-semibold">{row.productName}</h2>
            <p className="mt-1 font-mono text-xs text-slate-600">
              {row.sku} {row.options && ' · ' + row.options}
            </p>
          </div>
          {(
            [
              ['Thực tế', row.onHand, row.onHand ? '' : 'text-rose-700'],
              ['Giữ chỗ', row.reserved, ''],
              ['Ngưỡng', row.reorderLevel, ''],
              ['Thiếu', row.shortage, 'font-semibold text-amber-700'],
            ] as const
          ).map(([label, count, tone]) => (
            <div key={label}>
              <span className="mb-1 block text-xs text-slate-500 lg:hidden">
                {label}
              </span>
              <span className={'font-mono ' + tone}>{count}</span>
            </div>
          ))}
          {canWrite && (
            <div className="col-span-4 grid grid-cols-2 gap-2 lg:col-span-1">
              <button
                disabled={isFetching}
                onClick={() => onRestock(row)}
                className="flex items-center justify-center gap-1 rounded-md bg-black py-2.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40"
              >
                <ArrowDownToLine size={14} />
                Nhập kho
              </button>
              <button
                disabled={isFetching}
                onClick={() => onEditLevel(row)}
                aria-label={`Chỉnh ngưỡng tồn kho của ${row.sku}`}
                className="flex items-center justify-center gap-1 rounded-md bg-slate-100 py-2.5 text-xs font-medium hover:bg-black hover:text-white disabled:opacity-40"
              >
                <BellRing size={14} />
                Ngưỡng
              </button>
            </div>
          )}
        </article>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs text-slate-600">
        <span>
          {data.totalElements} biến thể dưới ngưỡng · Trang {page + 1}/
          {Math.max(1, data.totalPages)}
        </span>
        <div className="flex gap-2">
          <button
            disabled={data.first}
            className="rounded border px-3 py-2 disabled:opacity-40"
            onClick={() => onPageChange(page - 1)}
          >
            Trước
          </button>
          <button
            disabled={data.last}
            className="rounded border px-3 py-2 disabled:opacity-40"
            onClick={() => onPageChange(page + 1)}
          >
            Sau
          </button>
        </div>
      </div>
    </>
  );
}
