import type { ProductCreateFormController } from '../hooks/useProductCreateForm';
import { formatProductPrice } from '../utils/productForm';
import { ProductFormField, productInputClassName } from './productFormField';

/** Initial SKU draft used until the attribute matrix workflow is integrated. */
interface ProductInitialVariantFieldsProps {
  /** Controller providing SKU input, validation and the shared base price. */
  form: ProductCreateFormController;
}

/**
 * Uses the design's matrix card for the currently supported initial SKU.
 * @param {ProductInitialVariantFieldsProps} props - Initial SKU draft and price.
 * @returns {React.JSX.Element} SKU allocation card, ready for the size/color builder.
 */
export function ProductInitialVariantFields({
  form,
}: ProductInitialVariantFieldsProps) {
  const error = form.errors['variants[0].sku'];
  return (
    <section
      aria-labelledby="product-variants-heading"
      className="min-w-0 space-y-6 rounded-xl border border-[#edeef0] bg-white p-6 shadow-2xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2
            id="product-variants-heading"
            className="font-headline text-base font-semibold"
          >
            Dimensional Matrix &amp; SKU Allocation
          </h2>
          <p className="mt-1 font-body text-sm leading-6 text-secondary">
            Configure the initial SKU for this product.
          </p>
        </div>
        <button
          type="button"
          disabled
          title="Size and color variant selection is not available yet."
          className="min-h-9 cursor-not-allowed rounded-lg bg-surface-container-high px-3 py-1 font-body text-xs text-secondary disabled:opacity-60"
        >
          + Add Another Variant
        </button>
      </div>
      <div className="rounded-lg bg-surface-container-low px-3 py-2 font-body text-xs leading-6 text-secondary">
        No size or color attributes assigned.
      </div>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ProductFormField
          id="product-sku"
          label="SKU cipher"
          required
          error={error}
          hint="One initial SKU is created at the base price."
        >
          <input
            id="product-sku"
            name="sku"
            maxLength={100}
            required
            value={form.values.sku}
            onChange={(event) => form.changeField('sku', event.target.value)}
            onBlur={() => form.blurField('sku')}
            aria-invalid={Boolean(error)}
            aria-describedby={`product-sku-hint${error ? ' product-sku-error' : ''}`}
            className={productInputClassName}
          />
        </ProductFormField>
        <div className="min-w-0 space-y-1.5">
          <p
            id="product-unit-price-label"
            className="font-label text-sm uppercase tracking-[0.05em] text-secondary"
          >
            Unit price
          </p>
          <output
            aria-labelledby="product-unit-price-label"
            className="block break-words py-2.5 font-body text-sm leading-6"
          >
            {form.values.basePrice
              ? `${formatProductPrice(form.values.basePrice)} VND`
              : '—'}
          </output>
        </div>
      </div>
    </section>
  );
}
