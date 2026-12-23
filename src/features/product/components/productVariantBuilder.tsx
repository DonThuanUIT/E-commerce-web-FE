import { msg } from '../../../shared/i18n/language.ts';
import addVariantIcon from '../assets/add-variant.svg';
import type { ProductCreateFormController } from '../hooks/useProductCreateForm';
import { ProductFormField, productInputClassName } from './productFormField';
import { ProductVariantRow } from './productVariantRow';

/** Matrix selections, editable rows and submission feedback from the form. */
interface ProductVariantBuilderProps {
  /** Form controller; the surrounding fieldset disables all edits while saving. */
  form: ProductCreateFormController;
}

/**
 * Builds size/color combinations and allows independent variant additions/removals.
 * Selection changes affect future generation only, preserving edited row drafts.
 * @param {ProductVariantBuilderProps} props - Confirmed lookups and form operations.
 * @returns {React.JSX.Element} Figma matrix card with empty, dependency and error states.
 */
export function ProductVariantBuilder({ form }: ProductVariantBuilderProps) {
  const canGenerate =
    form.attributes.length > 0 &&
    form.attributes.every(
      (attribute) => form.selectedAttributes[attribute.id]?.length,
    );
  const sectionError = form.errors.variants;
  return (
    <section
      aria-labelledby="product-variants-heading"
      className="min-w-0 space-y-5 rounded-xl border border-[#edeef0] bg-white p-6 shadow-2xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2
            id="product-variants-heading"
            className="font-headline text-base font-semibold"
          >
            {msg('Dimensional Matrix & SKU Allocation')}
          </h2>
          <p className="mt-1 font-body text-sm leading-6 text-secondary">
            {msg('Configure sizes, colors and independently priced SKUs.')}
          </p>
        </div>
        <button
          type="button"
          onClick={form.addVariant}
          className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-surface-container-high px-3 py-1 font-body text-xs hover:bg-surface-container-highest focus-visible:outline-2 focus-visible:outline-primary"
        >
          <img src={addVariantIcon} alt="" />
          {msg('Add Another Variant')}
        </button>
      </div>
      <div className="space-y-4 rounded-lg bg-surface-container-low p-3">
        {form.attributes.length ? (
          form.attributes.map((attribute) => (
            <fieldset key={attribute.id} className="min-w-0">
              <legend className="mb-2 font-label text-xs uppercase tracking-wider text-secondary">
                {attribute.name}
              </legend>
              <div className="flex flex-wrap gap-2">
                {attribute.values.map((value) => (
                  <label
                    key={value.id}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-md bg-white px-3 py-1 font-body text-sm has-[:checked]:ring-1 has-[:checked]:ring-primary"
                  >
                    <input
                      type="checkbox"
                      checked={
                        form.selectedAttributes[attribute.id]?.includes(
                          value.id,
                        ) ?? false
                      }
                      onChange={() =>
                        form.toggleAttributeValue(attribute.id, value.id)
                      }
                      className="accent-primary focus-visible:outline-2 focus-visible:outline-primary"
                    />
                    {value.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))
        ) : (
          <div className="space-y-3">
            <p
              id="product-attributes-pending"
              className="font-body text-sm leading-6 text-secondary"
            >
              {msg(
                'Size and color selection is awaiting an attribute data source. You can create SKUs without attributes.',
              )}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {['Size', 'Color'].map((label) => (
                <ProductFormField
                  key={label}
                  id={`product-pending-${label}`}
                  label={label}
                >
                  <select
                    id={`product-pending-${label}`}
                    disabled
                    aria-describedby="product-attributes-pending"
                    className={productInputClassName}
                  >
                    <option>{msg('Not available yet')}</option>
                  </select>
                </ProductFormField>
              ))}
            </div>
          </div>
        )}
        <button
          type="button"
          disabled={!canGenerate}
          onClick={form.generateVariants}
          className="min-h-10 rounded-lg bg-primary px-4 font-body text-xs text-on-primary hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {msg('Generate combinations')}
        </button>
        <p className="font-body text-xs leading-5 text-secondary">
          {msg(
            'Select a value in each group to add combinations. Existing rows are kept. Prices use whole VND; comparison prices may be negative.',
          )}
        </p>
      </div>
      {sectionError && (
        <p
          role="alert"
          className="rounded-lg bg-error-container p-3 font-body text-sm text-on-error-container"
        >
          {sectionError}
        </p>
      )}
      {form.values.variants.length ? (
        <ol className="min-w-0">
          {form.values.variants.map((row, index) => (
            <ProductVariantRow
              key={row.id}
              form={form}
              row={row}
              index={index}
            />
          ))}
        </ol>
      ) : (
        <p className="py-5 font-body text-sm text-secondary">
          {msg('No variants yet. Add a variant or generate combinations.')}
        </p>
      )}
      <p
        aria-live="polite"
        className="border-t border-outline-variant/30 pt-4 font-label text-xs text-secondary"
      >
        {msg('Configured variants: {0}', form.values.variants.length)}
      </p>
    </section>
  );
}
