import { msg } from '../../../shared/i18n/language.ts';
import { Archive, CheckCircle2, Pencil, Ruler, Trash2 } from 'lucide-react';
import { Can } from '../../staffAuth/components/can';
import type { ProductAdminSummary } from '../types/productAdmin';
import { ProductStatusBadge } from './productStatusBadge';

/** Catalog rows and staff actions. */
interface ProductTableProps {
  /** Products of the current page, in server order. */
  products: ProductAdminSummary[];
  /** Whether a row-level status/delete mutation is currently running. */
  busy?: boolean;
  /** Opens the edit dialog for a row; offered only with product:write. */
  onEdit: (product: ProductAdminSummary) => void;
  /** Toggles between ACTIVE and ARCHIVED; offered only with product:write. */
  onToggleStatus: (product: ProductAdminSummary) => void;
  /** Opens the size chart dialog for a row; offered only with product:write. */
  onEditSizeChart: (product: ProductAdminSummary) => void;
  /** Starts soft-delete confirmation for a row; offered only with product:write. */
  onDelete: (product: ProductAdminSummary) => void;
}

/**
 * Shows each product's status, assigned size chart and management actions.
 * @param {ProductTableProps} props - Rows and row actions.
 * @returns {React.JSX.Element} Table scrolling horizontally on narrow screens.
 */
export function ProductTable({
  products,
  busy = false,
  onEdit,
  onToggleStatus,
  onEditSizeChart,
  onDelete,
}: ProductTableProps) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[780px] border-collapse text-left font-body text-sm">
        <thead className="border-b border-[#e5e7eb] bg-surface-container-low font-label-sm uppercase tracking-wider text-secondary">
          <tr>
            <th className="px-4 py-3 font-normal sm:px-6">{msg('Product')}</th>
            <th className="px-4 py-3 font-normal">{msg('Status')}</th>
            <th className="px-4 py-3 font-normal">{msg('Size chart')}</th>
            <th className="px-4 py-3 sm:px-6">
              <span className="sr-only">{msg('Actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#e5e7eb]">
          {products.map((product) => {
            const isActive = product.status === 1;
            return (
              <tr key={product.id}>
                <td className="px-4 py-4 sm:px-6">
                  <p className="font-medium break-words text-on-surface">
                    {product.name}
                  </p>
                  <p className="mt-0.5 text-xs break-all text-secondary">
                    {product.slug}
                  </p>
                </td>
                <td className="px-4 py-4">
                  <ProductStatusBadge status={product.status} />
                </td>
                <td
                  className={`px-4 py-4 ${product.sizeChartId ? 'text-on-surface' : 'text-secondary'}`}
                >
                  {product.sizeChartName ?? msg('None')}
                </td>
                <td className="px-4 py-4 text-right sm:px-6">
                  <Can perform="product:write">
                    <div className="inline-flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={msg('Edit {0}', product.name)}
                        onClick={() => onEdit(product)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant px-2.5 py-1.5 text-xs whitespace-nowrap text-on-surface hover:bg-surface-container disabled:opacity-50"
                      >
                        <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                        {msg('Edit')}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={
                          isActive
                            ? msg('Archive {0}', product.name)
                            : msg('Publish {0}', product.name)
                        }
                        onClick={() => onToggleStatus(product)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant px-2.5 py-1.5 text-xs whitespace-nowrap text-on-surface hover:bg-surface-container disabled:opacity-50"
                      >
                        {isActive ? (
                          <Archive aria-hidden="true" className="h-3.5 w-3.5" />
                        ) : (
                          <CheckCircle2
                            aria-hidden="true"
                            className="h-3.5 w-3.5 text-emerald-700"
                          />
                        )}
                        {isActive ? msg('Archive') : msg('Publish')}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={
                          product.sizeChartId
                            ? msg('Change size chart for {0}', product.name)
                            : msg('Assign size chart for {0}', product.name)
                        }
                        onClick={() => onEditSizeChart(product)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant px-2.5 py-1.5 text-xs whitespace-nowrap text-on-surface hover:bg-surface-container disabled:opacity-50"
                      >
                        <Ruler aria-hidden="true" className="h-3.5 w-3.5" />
                        {product.sizeChartId
                          ? msg('Change chart')
                          : msg('Assign chart')}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={msg('Delete {0}', product.name)}
                        onClick={() => onDelete(product)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-error/40 px-2.5 py-1.5 text-xs whitespace-nowrap text-error hover:bg-error-container/30 disabled:opacity-50"
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        {msg('Delete')}
                      </button>
                    </div>
                  </Can>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
