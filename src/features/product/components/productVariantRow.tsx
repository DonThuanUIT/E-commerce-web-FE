import { msg } from '../../../shared/i18n/language.ts';
import { formatVndLive } from '../../../shared/utils/formatters';
import type { ProductCreateFormController } from '../hooks/useProductCreateForm';
import type {
  ProductVariantDraft,
  ProductVariantFieldName,
} from '../types/productForm';
import { ProductFormField, productInputClassName } from './productFormField';

/** One controlled row and its current indexed server field paths. */
interface ProductVariantRowProps {
  /** Form operations, lookups and validation messages. */
  form: ProductCreateFormController;
  /** Stable local variant draft. */
  row: ProductVariantDraft;
  /** Current zero-based payload index, used for field errors only. */
  index: number;
}

/** Supported scalar columns, with money and optional semantics kept explicit. */
const variantFields: {
  field: ProductVariantFieldName;
  label: string;
  required?: boolean;
}[] = [
  { field: 'sku', label: msg('SKU cipher'), required: true },
  { field: 'price', label: msg('Unit price (VND)'), required: true },
  { field: 'compareAtPrice', label: msg('Compare-at price (VND)') },
  { field: 'imageUrl', label: msg('Image URL') },
];

/**
 * Renders editable SKU/prices/image and one selector per confirmed attribute.
 * @param {ProductVariantRowProps} props - Stable draft and current payload position.
 * @returns {React.JSX.Element} Responsive matrix row with associated inline errors.
 */
export function ProductVariantRow({
  form,
  row,
  index,
}: ProductVariantRowProps) {
  const path = `variants[${index}]`;
  const attributeErrors = Object.entries(form.errors).filter(
    ([field]) => field === path || field.startsWith(`${path}.attributes`),
  );
  return (
    <li className="min-w-0 space-y-4 border-b border-outline-variant/30 py-5 last:border-b-0">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-label text-xs uppercase tracking-wider text-secondary">
          {msg('Variant')} {index + 1}
        </h3>
        <button
          type="button"
          onClick={() => form.removeVariant(row.id)}
          aria-label={msg('Remove variant {0}', index + 1)}
          className="min-h-9 rounded-lg px-3 font-body text-xs text-error hover:bg-error-container focus-visible:outline-2 focus-visible:outline-primary"
        >
          {msg('Remove')}
        </button>
      </div>
      {!!form.attributes.length && (
        <div
          className="grid gap-3 sm:grid-cols-2"
          aria-describedby={
            attributeErrors.length ? `${row.id}-attributes-error` : undefined
          }
        >
          {form.attributes.map((attribute) => {
            const id = `${row.id}-${attribute.id}`;
            return (
              <ProductFormField
                key={attribute.id}
                id={id}
                label={attribute.name}
              >
                <select
                  id={id}
                  value={
                    row.attributes.find(
                      (reference) => reference.attributeId === attribute.id,
                    )?.attributeValueId ?? ''
                  }
                  onChange={(event) =>
                    form.changeVariantAttribute(
                      row.id,
                      attribute.id,
                      event.target.value,
                    )
                  }
                  aria-invalid={Boolean(attributeErrors.length)}
                  aria-describedby={
                    attributeErrors.length
                      ? `${row.id}-attributes-error`
                      : undefined
                  }
                  className={productInputClassName}
                >
                  <option value="">{msg('Not assigned')}</option>
                  {attribute.values.map((value) => (
                    <option key={value.id} value={value.id}>
                      {value.label}
                    </option>
                  ))}
                </select>
              </ProductFormField>
            );
          })}
        </div>
      )}
      {!!attributeErrors.length && (
        <ul
          id={`${row.id}-attributes-error`}
          className="space-y-1 font-body text-xs text-error"
        >
          {attributeErrors.map(([field, error]) => (
            <li key={field}>{error}</li>
          ))}
        </ul>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {variantFields.map(({ field, label, required }) => {
          const id = `${row.id}-${field}`;
          const error = form.errors[`${path}.${field}`];
          return (
            <ProductFormField
              key={field}
              id={id}
              label={label}
              required={required}
              error={error}
            >
              <input
                id={id}
                name={`${path}.${field}`}
                type="text"
                inputMode={
                  field === 'price' || field === 'compareAtPrice'
                    ? 'numeric'
                    : undefined
                }
                maxLength={field === 'sku' ? 100 : undefined}
                required={required}
                value={row[field]}
                onChange={(event) =>
                  form.changeVariantField(
                    row.id,
                    field,
                    field === 'price' || field === 'compareAtPrice'
                      ? formatVndLive(event.target.value)
                      : event.target.value,
                  )
                }
                onBlur={() => form.blurVariantField(row.id, field)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className={productInputClassName}
              />
            </ProductFormField>
          );
        })}
      </div>
    </li>
  );
}
