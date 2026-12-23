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
          label="Danh mục"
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
            <option value="">Chọn danh mục</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </ProductFormField>
        {categoryQuery.isPending && (
          <p role="status" className="font-body text-xs text-secondary">
            Đang tải danh mục…
          </p>
        )}
        {categoryQuery.isError && (
          <div role="alert" className="space-y-2 font-body text-xs text-error">
            <p>
              {categories.length
                ? 'Không cập nhật được danh mục. Bạn vẫn chọn được các danh mục đã tải.'
                : 'Không tải được danh mục.'}
            </p>
            <button
              type="button"
              disabled={categoryQuery.isFetching}
              onClick={() => void categoryQuery.refetch()}
              className="cursor-pointer underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
            >
              {categoryQuery.isFetching ? 'Đang thử lại…' : 'Thử lại'}
            </button>
          </div>
        )}
        {categoryQuery.isSuccess && !categories.length && (
          <p role="status" className="font-body text-xs text-secondary">
            Chưa có danh mục nào. Hãy thêm danh mục trước khi tạo sản phẩm.
          </p>
        )}
      </div>
      <div className="min-w-0 space-y-2">
        <ProductFormField
          id="product-sizeChartId"
          label="Bảng size (không bắt buộc)"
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
            <option value="">Không dùng bảng size</option>
            {sizeCharts.map((chart) => (
              <option key={chart.id} value={chart.id}>
                {chart.name}
              </option>
            ))}
          </select>
        </ProductFormField>
        {sizeChartQuery.isPending && (
          <p role="status" className="font-body text-xs text-secondary">
            Đang tải bảng size…
          </p>
        )}
        {sizeChartQuery.isError && (
          <div role="alert" className="space-y-2 font-body text-xs text-error">
            <p>Không tải được bảng size. Bạn vẫn lưu được sản phẩm.</p>
            <button
              type="button"
              disabled={sizeChartQuery.isFetching}
              onClick={() => void sizeChartQuery.refetch()}
              className="cursor-pointer underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
            >
              {sizeChartQuery.isFetching ? 'Đang thử lại…' : 'Thử lại'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
