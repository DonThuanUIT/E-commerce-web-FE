import type { ProductCreateFormController } from '../hooks/useProductCreateForm';
import { ProductFormField, productInputClassName } from './productFormField';

/** Category lookup state and controlled taxonomy selection. */
interface ProductCategoryFieldsProps {
  /** Form controller including full admin tree, selected category and retry action. */
  form: ProductCreateFormController;
}

/**
 * Fits category and size chart selection within the profile card's taxonomy row.
 * Inactive categories remain selectable; loading, error and empty states remain
 * distinct. The optional chart is disabled until a lookup API exists.
 * @param {ProductCategoryFieldsProps} props - Taxonomy selection and validation.
 * @returns {React.JSX.Element} Category and chart controls with lookup feedback.
 */
export function ProductCategoryFields({ form }: ProductCategoryFieldsProps) {
  const { values, errors, categoryQuery, categories } = form;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="min-w-0 space-y-2">
        <ProductFormField
          id="product-categoryId"
          label="Taxonomy classification"
          required
          error={errors.categoryId}
        >
          <select
            id="product-categoryId"
            name="categoryId"
            required
            value={values.categoryId}
            onChange={(event) =>
              form.changeField('categoryId', event.target.value)
            }
            onBlur={() => form.blurField('categoryId')}
            disabled={categoryQuery.isPending && !categories.length}
            aria-invalid={Boolean(errors.categoryId)}
            aria-describedby={
              errors.categoryId ? 'product-categoryId-error' : undefined
            }
            className={productInputClassName}
          >
            <option value="">Select a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </ProductFormField>
        {categoryQuery.isPending && (
          <p role="status" className="font-body text-xs text-secondary">
            Loading categories…
          </p>
        )}
        {categoryQuery.isError && (
          <div role="alert" className="space-y-2 font-body text-xs text-error">
            <p>
              {categories.length
                ? 'Could not refresh categories. Previously loaded options are still available.'
                : 'Categories could not be loaded.'}
            </p>
            <button
              type="button"
              disabled={categoryQuery.isFetching}
              onClick={() => void categoryQuery.refetch()}
              className="cursor-pointer underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
            >
              {categoryQuery.isFetching ? 'Retrying…' : 'Retry categories'}
            </button>
          </div>
        )}
        {categoryQuery.isSuccess && !categories.length && (
          <p role="status" className="font-body text-xs text-secondary">
            No categories are available. A category must be added before a
            product can be created.
          </p>
        )}
      </div>
      <ProductFormField
        id="product-sizeChart"
        label="Size chart (optional)"
        hint="Size chart selection is waiting for the lookup API."
      >
        <select
          id="product-sizeChart"
          disabled
          aria-describedby="product-sizeChart-hint"
          className={productInputClassName}
        >
          <option>Not available yet</option>
        </select>
      </ProductFormField>
    </div>
  );
}
