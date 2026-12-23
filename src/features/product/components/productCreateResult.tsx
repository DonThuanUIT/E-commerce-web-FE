import { msg } from '../../../shared/i18n/language.ts';
import { CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ProductAdminDetail } from '../types/productAdmin';
import { formatProductPrice } from '../utils/productPrice';
import { ProductStatusBadge } from './productStatusBadge';

/** Saved create/publish response; never reconstructed from editable form inputs. */
interface ProductCreateResultProps {
  /** Latest successful write result, retained while a publish request fails. */
  product: ProductAdminDetail;
}

/**
 * Summarizes the persisted product without a separate admin detail endpoint.
 * @param {ProductCreateResultProps} props - Latest saved product response.
 * @returns {React.JSX.Element} Saved identity, price, gallery/SKU counts and status;
 * the public product link appears only after the server reports ACTIVE.
 */
export function ProductCreateResult({ product }: ProductCreateResultProps) {
  return (
    <section
      aria-labelledby="product-result-heading"
      className="min-w-0 space-y-4 rounded-xl border border-emerald-200 bg-white p-6 shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="product-result-heading"
          className="font-headline text-base font-semibold"
        >
          {msg('Saved product')}
        </h2>
        <ProductStatusBadge status={product.status} />
      </div>
      <p
        role="status"
        className="flex gap-2 font-body text-sm text-emerald-800"
      >
        <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <span className="min-w-0 break-words">
          {product.status === 1
            ? msg('Product published successfully: {0}.', product.name)
            : msg('Product saved successfully: {0}.', product.name)}
        </span>
      </p>
      <dl className="grid min-w-0 gap-4 font-body text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0">
          <dt className="text-secondary">{msg('Product ID')}</dt>
          <dd className="mt-1 break-all">{product.id}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-secondary">{msg('Slug')}</dt>
          <dd className="mt-1 break-all">{product.slug}</dd>
        </div>
        <div>
          <dt className="text-secondary">{msg('Base price')}</dt>
          <dd className="mt-1">
            {formatProductPrice(String(product.basePrice))} VND
          </dd>
        </div>
        <div>
          <dt className="text-secondary">{msg('Saved variants')}</dt>
          <dd className="mt-1">{product.variants.length}</dd>
        </div>
        <div>
          <dt className="text-secondary">{msg('Saved images')}</dt>
          <dd className="mt-1">{product.images.length}</dd>
        </div>
        <div>
          <dt className="text-secondary">{msg('Size chart')}</dt>
          <dd className="mt-1">
            {product.sizeChartId ? msg('Assigned') : msg('Not assigned')}
          </dd>
        </div>
      </dl>
      {product.status === 1 && (
        <Link
          to={`/products/${encodeURIComponent(product.slug)}`}
          className="inline-flex min-h-10 items-center rounded-lg bg-primary px-4 font-body text-sm text-on-primary hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-primary"
        >
          {msg('View public product')}
        </Link>
      )}
    </section>
  );
}
