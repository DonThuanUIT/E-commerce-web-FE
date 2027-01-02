import { ChevronRight, Image as ImageIcon } from 'lucide-react';
import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import { formatVND } from '../../../shared/utils/formatters';
import type { ProductAdminSummary } from '../types/productAdmin';
import { ProductStatusBadge } from './productStatusBadge';

/** Clean master-detail product rows: click a row to inspect and manage everything. */
interface ProductTableProps {
  /** Products of the current page, in server order. */
  products: ProductAdminSummary[];
  /** Opens the detail & management panel for the clicked product. */
  onSelect: (product: ProductAdminSummary) => void;
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString(uiLocale);
}

/**
 * Clean product catalog table showing thumbnail, name, category, base price, and status.
 * Clicking a row opens the full edit & lifecycle management dialog.
 */
export function ProductTable({ products, onSelect }: ProductTableProps) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[680px] border-collapse text-left font-body text-sm">
        <thead className="border-b border-[#e5e7eb] bg-surface-container-low font-label-sm uppercase tracking-wider text-secondary">
          <tr>
            <th className="px-4 py-3 font-normal sm:px-6">{msg('Product')}</th>
            <th className="px-4 py-3 font-normal">{msg('Category')}</th>
            <th className="px-4 py-3 font-normal">{msg('Base Price')}</th>
            <th className="px-4 py-3 font-normal">{msg('Status')}</th>
            <th className="w-10 px-4 py-3 sm:px-6">
              <span className="sr-only">{msg('Details')}</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#e5e7eb]">
          {products.map((product) => {
            const createdLabel = formatShortDate(product.createdAt);
            const variantCount = product.variantCount ?? 0;
            return (
              <tr
                key={product.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(product)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelect(product);
                  }
                }}
                className="group cursor-pointer transition-colors hover:bg-surface-container-low/80 focus-visible:bg-surface-container-low focus-visible:outline-none"
              >
                <td className="px-4 py-3.5 sm:px-6">
                  <div className="flex items-center gap-3.5">
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-md border border-[#e5e7eb] bg-surface-container-low">
                      {product.primaryImageUrl ? (
                        <img
                          src={product.primaryImageUrl}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-secondary">
                          <ImageIcon aria-hidden="true" className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium break-words text-on-surface group-hover:underline">
                        {product.name}
                      </p>
                      <p className="mt-0.5 text-xs text-secondary">
                        {variantCount > 0 && (
                          <span>
                            {msg('{0} variants', variantCount)}
                            {createdLabel ? ' · ' : ''}
                          </span>
                        )}
                        {createdLabel && (
                          <span>{msg('Created {0}', createdLabel)}</span>
                        )}
                        {!variantCount && !createdLabel && product.slug}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-secondary">
                  {product.categoryName ?? msg('Uncategorized')}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 font-medium tabular-nums text-on-surface">
                  {product.basePrice != null
                    ? formatVND(product.basePrice)
                    : '—'}
                </td>
                <td className="px-4 py-3.5">
                  <ProductStatusBadge status={product.status} />
                </td>
                <td className="px-4 py-3.5 text-right text-secondary sm:px-6">
                  <ChevronRight
                    aria-hidden="true"
                    className="ml-auto h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:text-on-surface"
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
