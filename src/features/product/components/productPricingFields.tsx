import ledgerIcon from '../assets/pricing-ledger.svg';
import type { ProductCreateFormController } from '../hooks/useProductCreateForm';
import { ProductFormField, productInputClassName } from './productFormField';

/** Pricing draft and validation owned by the product creation form. */
interface ProductPricingFieldsProps {
  /** Controller for whole-VND input, formatting and inline server errors. */
  form: ProductCreateFormController;
}

/**
 * Places the supported product price in the Figma right-column pricing card.
 * @param {ProductPricingFieldsProps} props - Controlled base price and validation.
 * @returns {React.JSX.Element} Pricing card using whole VND from the backend contract.
 */
export function ProductPricingFields({ form }: ProductPricingFieldsProps) {
  const error = form.errors.basePrice;
  return (
    <section
      aria-labelledby="product-pricing-heading"
      className="min-w-0 space-y-6 rounded-xl border border-[#edeef0] bg-white p-6 shadow-2xs"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2
            id="product-pricing-heading"
            className="font-headline text-base font-semibold"
          >
            Giá bán
          </h2>
          <p className="mt-1 font-body text-sm leading-6 text-secondary">
            Giá gốc, được điền sẵn khi thêm biến thể mới.
          </p>
        </div>
        <img src={ledgerIcon} alt="" />
      </div>
      <ProductFormField
        id="product-basePrice"
        label="Giá gốc (VND)"
        required
        error={error}
        hint="Số nguyên VND, ví dụ 299.000. Có thể nhập 0."
      >
        <input
          id="product-basePrice"
          name="basePrice"
          type="text"
          inputMode="numeric"
          required
          value={form.values.basePrice}
          onChange={(event) =>
            form.changeField('basePrice', event.target.value)
          }
          onBlur={() => form.blurField('basePrice')}
          aria-invalid={Boolean(error)}
          aria-describedby={`product-basePrice-hint${error ? ' product-basePrice-error' : ''}`}
          className={productInputClassName}
        />
      </ProductFormField>
    </section>
  );
}
