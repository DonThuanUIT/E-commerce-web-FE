import { Link } from 'react-router-dom';
import { PackageSearch, Plus } from 'lucide-react';
import { Can } from '../../staffAuth/components/can';
import { productAdminPaths } from '../productAdminPaths';

/**
 * Displays the admin catalog entry and links staff holding product:write
 * to the standalone creation page.
 * Listing is explicitly unavailable until the backend supports admin product
 * reads; this page does not infer an empty catalog or request public products.
 * @returns {React.JSX.Element} Catalog heading, creation action and listing notice.
 */
export function ProductManagement() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
      <div className="flex flex-col justify-between gap-space-md pb-space-md lg:flex-row lg:items-end">
        <div className="min-w-0">
          <p className="mb-1 font-label-sm uppercase tracking-widest text-secondary">
            ATELIER // CATALOG MANAGEMENT
          </p>
          <h1 className="font-headline-lg uppercase tracking-tight text-on-surface">
            Catalog &amp; Products
          </h1>
          <p className="mt-1 max-w-2xl font-body-sm text-secondary">
            Manage product details, variants, imagery and publishing.
          </p>
        </div>

        <Can perform="product:write">
          <Link
            to={productAdminPaths.create}
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 self-start rounded-lg bg-primary px-space-lg py-3 font-label-md uppercase tracking-wider text-on-primary shadow-sm transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            Create product
          </Link>
        </Can>
      </div>

      <section
        aria-labelledby="product-list-heading"
        className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-surface-container-lowest shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e7eb] px-4 py-4 sm:px-6">
          <h2
            id="product-list-heading"
            className="font-label-md uppercase tracking-wider text-on-surface"
          >
            Product catalog
          </h2>
          <span className="rounded-lg border border-outline-variant bg-surface-container px-2.5 py-1 font-label-sm text-secondary">
            Listing unavailable
          </span>
        </div>

        <div className="flex min-h-80 flex-col items-center justify-center px-4 py-12 text-center sm:px-8">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-lg border border-[#e5e7eb] bg-surface-container-low">
            <PackageSearch
              aria-hidden="true"
              className="h-6 w-6 text-secondary"
            />
          </div>
          <h3 className="font-headline-sm text-on-surface">
            Product listing is not available yet
          </h3>
          <p className="mt-3 max-w-md font-body-sm leading-relaxed text-secondary">
            The admin catalog API does not support listing draft products yet.
            Existing products cannot be displayed here at this time.
          </p>
        </div>
      </section>
    </div>
  );
}
