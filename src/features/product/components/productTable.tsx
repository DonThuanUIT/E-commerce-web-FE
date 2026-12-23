import { msg } from '../../../shared/i18n/language.ts';
import { Ruler } from 'lucide-react';
import { Can } from '../../staffAuth/components/can';
import type { ProductAdminSummary } from '../types/productAdmin';
import { ProductStatusBadge } from './productStatusBadge';

/** Catalog rows and the size chart action. */
interface ProductTableProps {
  /** Products of the current page, in server order. */
  products: ProductAdminSummary[];
  /** Opens the size chart dialog for a row; offered only with product:write. */
  onEditSizeChart: (product: ProductAdminSummary) => void;
}

/**
 * Shows each product's status and assigned size chart.
 * @param {ProductTableProps} props - Rows and row action.
 * @returns {React.JSX.Element} Table scrolling horizontally on narrow screens.
 */
export function ProductTable({ products, onEditSizeChart }: ProductTableProps) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left font-body text-sm">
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
          {products.map((product) => (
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
                  <button
                    type="button"
                    aria-label={
                      product.sizeChartId
                        ? msg('Change size chart for {0}', product.name)
                        : msg('Assign size chart for {0}', product.name)
                    }
                    onClick={() => onEditSizeChart(product)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant px-3 py-2 text-xs whitespace-nowrap text-on-surface hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <Ruler aria-hidden="true" className="h-3.5 w-3.5" />
                    {product.sizeChartId
                      ? msg('Change chart')
                      : msg('Assign chart')}
                  </button>
                </Can>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
