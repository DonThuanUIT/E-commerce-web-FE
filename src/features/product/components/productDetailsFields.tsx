import { msg } from '../../../shared/i18n/language.ts';
import type { ProductCreateFormController } from '../hooks/useProductCreateForm';
import { ProductFormField, productInputClassName } from './productFormField';
import { ProductCategoryFields } from './productCategoryFields';
import { ProductDescriptionField } from './productDescriptionField';

/** General product values and editing operations for the main profile card. */
interface ProductDetailsFieldsProps {
  /** Controller; the enclosing page fieldset locks pending/successful drafts. */
  form: ProductCreateFormController;
}

/**
 * Presents the Figma profile card with identity, editorial text and taxonomy.
 * @param {ProductDetailsFieldsProps} props - Controlled details and validation.
 * @returns {React.JSX.Element} Main product profile card with supported form fields.
 */
export function ProductDetailsFields({ form }: ProductDetailsFieldsProps) {
  const { values, errors, changeField, blurField } = form;
  return (
    <section
      aria-labelledby="product-details-heading"
      className="min-w-0 space-y-4 rounded-xl border border-[#edeef0] bg-white p-6 shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1 font-label text-xs uppercase tracking-[0.06em] text-secondary">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span>{msg('Docket ref.')}</span>
          <span className="max-w-full break-all rounded-sm bg-surface-container px-2 py-1 text-on-surface">
            {form.savedProduct?.id || msg('New product')}
          </span>
        </div>
        <h2 id="product-details-heading" className="font-normal">
          {msg('Primary configuration')}
        </h2>
      </div>
      <ProductFormField
        id="product-name"
        label={msg('Product identification title')}
        required
        error={errors.name}
      >
        <input
          id="product-name"
          name="name"
          value={values.name}
          maxLength={255}
          required
          onChange={(event) => changeField('name', event.target.value)}
          onBlur={() => blurField('name')}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'product-name-error' : undefined}
          className={productInputClassName}
        />
      </ProductFormField>
      <ProductDescriptionField form={form} />
      <div className="grid gap-4 sm:grid-cols-2">
        <ProductFormField
          id="product-slug"
          label={msg('Product slug')}
          required
          error={errors.slug}
        >
          <input
            id="product-slug"
            name="slug"
            value={values.slug}
            maxLength={255}
            required
            onChange={(event) => changeField('slug', event.target.value)}
            onBlur={() => blurField('slug')}
            aria-invalid={Boolean(errors.slug)}
            aria-describedby={errors.slug ? 'product-slug-error' : undefined}
            className={productInputClassName}
          />
          <button
            type="button"
            onClick={form.restoreSuggestedSlug}
            className="cursor-pointer font-body text-xs underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
          >
            {msg('Use suggested slug')}
          </button>
        </ProductFormField>
        <ProductFormField
          id="product-material"
          label={msg('Material')}
          error={errors.material}
        >
          <input
            id="product-material"
            name="material"
            value={values.material}
            maxLength={255}
            onChange={(event) => changeField('material', event.target.value)}
            onBlur={() => blurField('material')}
            aria-invalid={Boolean(errors.material)}
            aria-describedby={
              errors.material ? 'product-material-error' : undefined
            }
            className={productInputClassName}
          />
        </ProductFormField>
      </div>
      <ProductCategoryFields form={form} />
    </section>
  );
}
