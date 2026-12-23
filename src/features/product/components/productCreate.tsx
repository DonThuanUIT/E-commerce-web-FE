import { msg } from '../../../shared/i18n/language.ts';
import { Link } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import saveDraftIcon from '../assets/save-draft.svg';
import publishIcon from '../assets/publish-product.svg';
import { useProductCreateForm } from '../hooks/useProductCreateForm';
import { productAdminPaths } from '../productAdminPaths';
import { ProductDetailsFields } from './productDetailsFields';
import { ProductImageFields } from './productImageFields';
import { ProductPricingFields } from './productPricingFields';
import { ProductVariantBuilder } from './productVariantBuilder';
import { ProductCreateResult } from './productCreateResult';
import { ProductStatusBadge } from './productStatusBadge';

/**
 * Renders the standalone Figma Create/Edit layout with a two-column card canvas.
 * Profile and SKU fields occupy the main column; imagery and pricing occupy the
 * side column. Save Draft retains the server result and unlocks Publish for DRAFT
 * products. Failed writes retain inputs/results and allow manual retry.
 * @returns {React.JSX.Element} Creation form, saved result and guarded publish action.
 */
export function ProductCreate() {
  const form = useProductCreateForm();
  const { mutation, publishMutation, savedProduct } = form;

  return (
    <form
      id="product-create-form"
      noValidate
      onSubmit={form.submit}
      aria-busy={form.isBusy}
      className="mx-auto max-w-7xl space-y-6 px-4 pb-8 pt-8 sm:px-8 lg:pt-[72px]"
    >
      <div className="space-y-3">
        <nav
          aria-label={msg('Breadcrumb')}
          className="font-label text-sm uppercase tracking-[0.08em] text-secondary"
        >
          <ol className="flex flex-wrap items-center gap-2">
            <li>{msg('Catalog')}</li>
            <li aria-hidden="true" className="text-outline-variant">
              /
            </li>
            <li>
              <Link
                to={productAdminPaths.list}
                className="hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
              >
                {msg('Products')}
              </Link>
            </li>
            <li aria-hidden="true" className="text-outline-variant">
              /
            </li>
            <li aria-current="page" className="font-semibold text-primary">
              {msg('New silhouette')}
            </li>
          </ol>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="min-w-0 break-words font-headline text-base font-semibold text-on-surface">
              {savedProduct ? msg('Product') : msg('Create Product')}:{' '}
              {savedProduct?.name || form.values.name || msg('New Silhouette')}
            </h1>
            <ProductStatusBadge status={savedProduct?.status ?? 2} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {savedProduct ? (
              <button
                key="create-another"
                type="button"
                disabled={form.isBusy}
                onClick={form.startAnother}
                className="min-h-10 cursor-pointer rounded-lg border border-[#e5e7eb] bg-white px-4 font-body text-sm shadow-2xs hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                {msg('Create another')}
              </button>
            ) : (
              <button
                key="save-draft"
                type="submit"
                disabled={
                  mutation.isPending ||
                  form.isUploading ||
                  !form.categories.length
                }
                title={
                  form.isUploading
                    ? msg('Wait for the images to finish uploading.')
                    : undefined
                }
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
                {mutation.isPending ? msg('Saving draft…') : msg('Save Draft')}
              </button>
            )}
            <button
              type="button"
              disabled={savedProduct?.status !== 2 || form.isBusy}
              onClick={form.publish}
              title={
                savedProduct
                  ? undefined
                  : msg('Save a draft before publishing.')
              }
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 font-body text-sm text-on-primary shadow-2xs hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              {publishMutation.isPending ? (
                <Loader2
                  aria-hidden="true"
                  className="h-3 w-3 animate-spin motion-reduce:animate-none"
                />
              ) : (
                <img src={publishIcon} alt="" />
              )}
              {publishMutation.isPending
                ? msg('Publishing…')
                : savedProduct?.status === 1
                  ? msg('Published')
                  : msg('Publish Product')}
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
      {savedProduct && <ProductCreateResult product={savedProduct} />}

      <fieldset
        disabled={form.isLocked}
        className="min-w-0 disabled:opacity-70"
      >
        <legend className="sr-only">{msg('Product creation fields')}</legend>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6">
            <ProductDetailsFields form={form} />
            <ProductVariantBuilder form={form} />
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
