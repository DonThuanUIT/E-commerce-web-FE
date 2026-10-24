import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import saveDraftIcon from '../assets/save-draft.svg';
import publishIcon from '../assets/publish-product.svg';
import { useProductCreateForm } from '../hooks/useProductCreateForm';
import { productAdminPaths } from '../productAdminPaths';
import { ProductDetailsFields } from './productDetailsFields';
import { ProductImageFields } from './productImageFields';
import { ProductPricingFields } from './productPricingFields';
import { ProductInitialVariantFields } from './productInitialVariantFields';

/**
 * Renders the standalone Figma Create/Edit layout with a two-column card canvas.
 * Profile and SKU fields occupy the main column; imagery and pricing occupy the
 * side column. Save Draft creates the product; publishing remains unavailable
 * until its separate workflow is integrated. Request failures retain all fields.
 * @returns {React.JSX.Element} Product creation page with breadcrumbs and top actions.
 */
export function ProductCreate() {
  const form = useProductCreateForm();
  const { mutation } = form;

  return (
    <form
      id="product-create-form"
      noValidate
      onSubmit={form.submit}
      aria-busy={mutation.isPending}
      className="mx-auto max-w-7xl space-y-6 px-4 pb-8 pt-8 sm:px-8 lg:pt-[72px]"
    >
      <div className="space-y-3">
        <nav
          aria-label="Breadcrumb"
          className="font-label text-sm uppercase tracking-[0.08em] text-secondary"
        >
          <ol className="flex flex-wrap items-center gap-2">
            <li>Catalog</li>
            <li aria-hidden="true" className="text-outline-variant">
              /
            </li>
            <li>
              <Link
                to={productAdminPaths.list}
                className="hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
              >
                Products
              </Link>
            </li>
            <li aria-hidden="true" className="text-outline-variant">
              /
            </li>
            <li aria-current="page" className="font-semibold text-primary">
              New silhouette
            </li>
          </ol>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="min-w-0 break-words font-headline text-base font-semibold text-on-surface">
              Create Product: {form.values.name || 'New Silhouette'}
            </h1>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-surface-container-high px-2.5 py-1 font-label text-xs uppercase tracking-wider text-secondary">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-secondary"
              />
              {mutation.isSuccess ? 'Draft saved' : 'Draft'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {mutation.isSuccess ? (
              <button
                type="button"
                onClick={form.startAnother}
                className="min-h-10 cursor-pointer rounded-lg border border-[#e5e7eb] bg-white px-4 font-body text-sm shadow-2xs hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary"
              >
                Create another
              </button>
            ) : (
              <button
                type="submit"
                disabled={mutation.isPending || !form.categories.length}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#e5e7eb] bg-white px-4 font-body text-sm text-on-surface shadow-2xs hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                {mutation.isPending ? (
                  <Loader2
                    aria-hidden="true"
                    className="h-3 w-3 animate-spin motion-reduce:animate-none"
                  />
                ) : (
                  <img src={saveDraftIcon} alt="" />
                )}
                {mutation.isPending ? 'Saving draft…' : 'Save Draft'}
              </button>
            )}
            <button
              type="button"
              disabled
              title="Publishing is not available yet."
              className="inline-flex min-h-10 cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-primary px-4 font-body text-sm text-on-primary shadow-2xs disabled:opacity-60"
            >
              <img src={publishIcon} alt="" />
              Publish Product
            </button>
          </div>
        </div>
      </div>

      {form.message && (
        <div
          role="alert"
          className="flex gap-3 rounded-lg border border-error bg-error-container p-4 font-body text-sm text-on-error-container"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0 break-words">
            <p>{form.message}</p>
            {!!Object.keys(form.errors).length && (
              <ul className="mt-2 list-inside list-disc space-y-1">
                {Object.entries(form.errors).map(([field, error]) => (
                  <li key={field}>{error}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      {mutation.isSuccess && (
        <div
          role="status"
          className="flex gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 font-body text-sm text-emerald-800"
        >
          <CheckCircle2
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0"
          />
          <p className="min-w-0 break-words">
            Draft created successfully: {mutation.data.name}.
          </p>
        </div>
      )}

      <fieldset
        disabled={form.isLocked}
        className="min-w-0 disabled:opacity-70"
      >
        <legend className="sr-only">Product creation fields</legend>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6">
            <ProductDetailsFields form={form} />
            <ProductInitialVariantFields form={form} />
          </div>
          <div className="min-w-0 space-y-6">
            <ProductImageFields form={form} />
            <ProductPricingFields form={form} />
          </div>
        </div>
      </fieldset>
    </form>
  );
}
