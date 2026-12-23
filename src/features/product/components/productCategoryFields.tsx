import { msg } from '../../../shared/i18n/language.ts';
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
 * distinct. The optional chart never blocks saving when its lookup fails.
 * @param {ProductCategoryFieldsProps} props - Taxonomy selection and validation.
 * @returns {React.JSX.Element} Category and chart controls with lookup feedback.
 */
export function ProductCategoryFields({ form }: ProductCategoryFieldsProps) {
  const {
    values,
    errors,
    categoryQuery,
    categories,
    sizeChartQuery,
    sizeCharts,
  } = form;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="min-w-0 space-y-2">
        <ProductFormField
          id="product-categoryId"
          label={msg('Taxonomy classification')}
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
            <option value="">{msg('Select a category')}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </ProductFormField>
        {categoryQuery.isPending && (
          <p role="status" className="font-body text-xs text-secondary">
            {msg('Loading categories…')}
          </p>
        )}
        {categoryQuery.isError && (
          <div role="alert" className="space-y-2 font-body text-xs text-error">
            <p>
              {categories.length
                ? msg(
                    'Could not refresh categories. Previously loaded options are still available.',
                  )
                : msg('Categories could not be loaded.')}
            </p>
            <button
              type="button"
              disabled={categoryQuery.isFetching}
              onClick={() => void categoryQuery.refetch()}
              className="cursor-pointer underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
            >
              {categoryQuery.isFetching
                ? msg('Retrying…')
                : msg('Retry categories')}
            </button>
          </div>
        )}
        {categoryQuery.isSuccess && !categories.length && (
          <p role="status" className="font-body text-xs text-secondary">
            {msg(
              'No categories are available. A category must be added before a product can be created.',
            )}
          </p>
        )}
      </div>
      <div className="min-w-0 space-y-2">
        <ProductFormField
          id="product-sizeChartId"
          label={msg('Size chart (optional)')}
          error={errors.sizeChartId}
        >
          <select
            id="product-sizeChartId"
            name="sizeChartId"
            value={values.sizeChartId}
            onChange={(event) =>
              form.changeField('sizeChartId', event.target.value)
            }
            disabled={sizeChartQuery.isPending}
            aria-invalid={Boolean(errors.sizeChartId)}
            aria-describedby={
              errors.sizeChartId ? 'product-sizeChartId-error' : undefined
            }
            className={productInputClassName}
          >
            <option value="">{msg('No size chart')}</option>
            {sizeCharts.map((chart) => (
              <option key={chart.id} value={chart.id}>
                {chart.name}
              </option>
            ))}
          </select>
        </ProductFormField>
        {sizeChartQuery.isPending && (
          <p role="status" className="font-body text-xs text-secondary">
            {msg('Loading size charts…')}
          </p>
        )}
        {sizeChartQuery.isError && (
          <div role="alert" className="space-y-2 font-body text-xs text-error">
            <p>
              {msg(
                'Size charts could not be loaded. You can still save without one.',
              )}
            </p>
            <button
              type="button"
              disabled={sizeChartQuery.isFetching}
              onClick={() => void sizeChartQuery.refetch()}
              className="cursor-pointer underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
            >
              {sizeChartQuery.isFetching
                ? msg('Retrying…')
                : msg('Retry size charts')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
