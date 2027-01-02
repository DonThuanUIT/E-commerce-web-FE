import { useState } from 'react';
import { Plus } from 'lucide-react';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import { msg } from '../../../shared/i18n/language.ts';
import addVariantIcon from '../assets/add-variant.svg';
import { useCreateAttributeValue } from '../hooks/useProductAdmin';
import type { ProductCreateFormController } from '../hooks/useProductCreateForm';
import { COLOR_ATTRIBUTE_ID } from '../services/productAttributeSource';
import { ProductFormField, productInputClassName } from './productFormField';
import { ProductVariantRow } from './productVariantRow';

/** Matrix selections, editable rows and submission feedback from the form. */
interface ProductVariantBuilderProps {
  /** Form controller; the surrounding fieldset disables all edits while saving. */
  form: ProductCreateFormController;
}

/**
 * Builds size/color combinations with live color swatches, inline new-color creation,
 * and independent variant additions/removals.
 */
export function ProductVariantBuilder({ form }: ProductVariantBuilderProps) {
  const createValueMutation = useCreateAttributeValue();
  const [addingAttrId, setAddingAttrId] = useState<string | null>(null);
  const [newValueName, setNewValueName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#B91C1C');
  const [addError, setAddError] = useState('');

  const canGenerate =
    form.attributes.length > 0 &&
    form.attributes.every(
      (attribute) => form.selectedAttributes[attribute.id]?.length,
    );
  const sectionError = form.errors.variants;

  async function handleAddAttributeValue(attributeId: string) {
    const trimmed = newValueName.trim();
    if (!trimmed) {
      setAddError(msg('Enter a value name before adding.'));
      return;
    }
    setAddError('');
    try {
      const isColor = attributeId === COLOR_ATTRIBUTE_ID;
      const created = await createValueMutation.mutateAsync({
        attributeId,
        value: trimmed,
        colorHex: isColor ? newColorHex : null,
      });
      form.toggleAttributeValue(attributeId, created.id);
      setNewValueName('');
      setAddingAttrId(null);
    } catch (error) {
      setAddError(
        localizeApiError(error, msg('Failed to create attribute value')),
      );
    }
  }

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
          form.attributes.map((attribute) => {
            const isColor = attribute.id === COLOR_ATTRIBUTE_ID;
            const isAdding = addingAttrId === attribute.id;
            return (
              <fieldset key={attribute.id} className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <legend className="font-label text-xs uppercase tracking-wider text-secondary">
                    {attribute.name}
                  </legend>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingAttrId(isAdding ? null : attribute.id);
                      setNewValueName('');
                      setAddError('');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-outline-variant bg-white px-2 py-0.5 text-xs font-medium text-on-surface hover:bg-surface-container"
                  >
                    <Plus aria-hidden="true" className="h-3 w-3" />
                    {isColor ? msg('Add color') : msg('Add size')}
                  </button>
                </div>

                {isAdding && (
                  <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-outline-variant bg-white p-2.5">
                    {isColor && (
                      <input
                        type="color"
                        aria-label={msg('Pick swatch color')}
                        value={newColorHex}
                        onChange={(e) => setNewColorHex(e.target.value)}
                        className="h-9 w-10 cursor-pointer rounded border border-outline-variant bg-transparent p-0.5"
                      />
                    )}
                    <input
                      type="text"
                      value={newValueName}
                      onChange={(e) => setNewValueName(e.target.value)}
                      placeholder={
                        isColor
                          ? msg('Color name (e.g. Crimson red)')
                          : msg('Size name (e.g. XXL)')
                      }
                      className="min-h-9 min-w-[160px] flex-1 rounded-md border border-outline-variant px-2.5 text-sm focus:border-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={createValueMutation.isPending}
                      onClick={() => void handleAddAttributeValue(attribute.id)}
                      className="min-h-9 cursor-pointer rounded-md bg-primary px-3 text-xs font-medium text-on-primary hover:bg-primary/90 disabled:opacity-50"
                    >
                      {createValueMutation.isPending
                        ? msg('Adding...')
                        : msg('Add')}
                    </button>
                    {addError && (
                      <p role="alert" className="w-full text-xs text-error">
                        {addError}
                      </p>
                    )}
                  </div>
                )}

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
                      {value.colorHex && (
                        <span
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: value.colorHex }}
                        />
                      )}
                      {value.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          })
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
    </section>
  );
}
