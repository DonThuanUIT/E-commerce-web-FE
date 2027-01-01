import { msg } from '../../../shared/i18n/language.ts';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  ProductFormErrors,
  ProductFormFieldName,
  ProductImageDraft,
  ProductVariantDraft,
  ProductVariantFieldName,
} from '../types/productForm';
import {
  buildCreateProductCommand,
  createProductFormValues,
  flattenProductCategories,
  formatProductPrice,
  getProductFormFailure,
  suggestProductSlug,
  validateProductForm,
} from '../utils/productForm';
import { catalogService } from '../../catalog/services/catalogService';
import { useSizeCharts } from '../../sizeChart';
import {
  mergeProductAttributeOptions,
  productAttributeOptions,
} from '../services/productAttributeSource';
import {
  createProductVariantDraft,
  duplicateProductSkuMessage,
  generateProductVariants,
  validateProductVariants,
} from '../utils/productVariants';
import {
  useCategoryTree,
  useCreateProduct,
  usePublishProduct,
} from './useProductAdmin';
import { useProductImageUpload } from './useProductImageUpload';

/** Single lookup page large enough to hold every chart in the shop. */
const sizeChartLookupParams = { page: 0, size: 200 };

/**
 * Owns the create draft, validation and create/publish lifecycle on this page.
 * @returns {object} Editable inputs, saved API result, lookup/error states and write
 * handlers. Creation locks the inputs until explicitly reset; publish failures
 * retain the saved DRAFT and allow manual retry. Neither write retries automatically.
 */
export function useProductCreateForm() {
  const [values, setValues] = useState(createProductFormValues);
  const [isSlugEdited, setIsSlugEdited] = useState(false);
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [selectedAttributes, setSelectedAttributes] = useState<
    Record<string, string[]>
  >({});
  const attributeQuery = useQuery({
    queryKey: ['product-admin', 'attribute-options'],
    queryFn: ({ signal }) => catalogService.getFilterOptions(undefined, signal),
    staleTime: 5 * 60 * 1000,
  });
  const attributes = useMemo(
    () =>
      mergeProductAttributeOptions(
        productAttributeOptions,
        attributeQuery.data?.attributes ?? [],
      ),
    [attributeQuery.data?.attributes],
  );
  const requestLock = useRef(false);
  const categoryQuery = useCategoryTree();
  const categories = flattenProductCategories(categoryQuery.data ?? []);
  const sizeChartQuery = useSizeCharts(sizeChartLookupParams);
  const sizeCharts = sizeChartQuery.data?.items ?? [];
  const mutation = useCreateProduct();
  const publishMutation = usePublishProduct();
  const savedProduct = publishMutation.data ?? mutation.data;
  const isBusy = mutation.isPending || publishMutation.isPending;
  const isLocked = mutation.isPending || mutation.isSuccess;
  const imageUpload = useProductImageUpload(addUploadedImage);
  const isUploading = imageUpload.progress !== null;

  /**
   * Updates a scalar input and clears feedback belonging to that input.
   * @param {ProductFormFieldName} field - Controlled field to edit.
   * @param {string} value - Unmodified input text; explicit slug edits stop suggestions.
   * @returns {void} Replaces the value, keeping untouched slug suggestions in sync.
   */
  function changeField(field: ProductFormFieldName, value: string) {
    const updateSlug = field === 'name' && !isSlugEdited;
    if (field === 'slug') setIsSlugEdited(true);
    setValues((previous) => ({
      ...previous,
      [field]: value,
      ...(updateSlug ? { slug: suggestProductSlug(value) } : {}),
    }));
    const path = field;
    setErrors((previous) =>
      Object.fromEntries(
        Object.entries(previous).filter(
          ([key]) => key !== path && !(updateSlug && key === 'slug'),
        ),
      ),
    );
    setMessage(null);
  }

  /**
   * Validates one field on blur and formats a valid whole-VND amount.
   * @param {ProductFormFieldName} field - Scalar field losing focus.
   * @returns {void} Updates its inline error without normalizing product strings.
   */
  function blurField(field: ProductFormFieldName) {
    const path = field;
    const nextErrors = validateProductForm(values, categories, attributes);
    setErrors((previous) => {
      const remaining = Object.fromEntries(
        Object.entries(previous).filter(([key]) => key !== path),
      );
      return nextErrors[path]
        ? { ...remaining, [path]: nextErrors[path] }
        : remaining;
    });
    if (field === 'basePrice') {
      setValues((previous) => ({
        ...previous,
        basePrice: formatProductPrice(previous.basePrice),
      }));
    }
  }

  /**
   * Resumes automatic slug suggestions from the current product name.
   * @returns {void} Replaces only the slug and clears its stale inline error.
   */
  function restoreSuggestedSlug() {
    setIsSlugEdited(false);
    setValues((previous) => ({
      ...previous,
      slug: suggestProductSlug(previous.name),
    }));
    setErrors((previous) =>
      Object.fromEntries(
        Object.entries(previous).filter(([key]) => key !== 'slug'),
      ),
    );
    setMessage(null);
  }

  /**
   * Changes image rows and removes index-based feedback made stale by editing.
   * @param {(images: ProductImageDraft[]) => ProductImageDraft[]} update - Immutable row operation.
   * @returns {void} Replaces gallery rows and clears their previous server/client errors.
   */
  function changeImages(
    update: (images: ProductImageDraft[]) => ProductImageDraft[],
  ) {
    setValues((previous) => ({ ...previous, images: update(previous.images) }));
    setErrors((previous) =>
      Object.fromEntries(
        Object.entries(previous).filter(([key]) => !key.startsWith('images')),
      ),
    );
    setMessage(null);
  }

  /**
   * Appends a blank gallery row without choosing a primary image automatically.
   * @returns {void} Adds a stable local ID which is excluded from the request.
   */
  function addImage() {
    const image = { id: crypto.randomUUID(), imageUrl: '', isPrimary: false };
    changeImages((images) => [...images, image]);
  }

  /**
   * Appends a stored image as an ordinary gallery row, still editable and removable.
   * @param {string} imageUrl - HTTPS address returned by the image host.
   * @returns {void} Adds the row after existing images without marking it primary.
   */
  function addUploadedImage(imageUrl: string) {
    const image = { id: crypto.randomUUID(), imageUrl, isPrimary: false };
    changeImages((images) => [...images, image]);
  }

  /**
   * Edits URL text without trimming or validating its format.
   * @param {string} id - Local row identity.
   * @param {string} imageUrl - Exact URL text from the input.
   * @returns {void} Updates only the matching gallery row.
   */
  function changeImageUrl(id: string, imageUrl: string) {
    changeImages((images) =>
      images.map((image) => (image.id === id ? { ...image, imageUrl } : image)),
    );
  }

  /**
   * Removes an image without silently assigning a new primary image.
   * @param {string} id - Local row identity to remove.
   * @returns {void} Deletes the row; an empty gallery is allowed.
   */
  function removeImage(id: string) {
    changeImages((images) => images.filter((image) => image.id !== id));
  }

  /**
   * Moves a gallery row one position while retaining local identity and flags.
   * @param {string} id - Local row identity.
   * @param {-1 | 1} direction - Previous or next position; boundary moves do nothing.
   * @returns {void} Reorders a copied array; serialization derives displayOrder.
   */
  function moveImage(id: string, direction: -1 | 1) {
    changeImages((images) => {
      const index = images.findIndex((image) => image.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= images.length) return images;
      const next = [...images];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  /**
   * Marks at most one gallery image as primary, or clears the selected flag.
   * @param {string} id - Row selected by the user.
   * @param {boolean} checked - Whether this row should be the primary image.
   * @returns {void} Updates primary flags without requiring a primary image.
   */
  function markPrimary(id: string, checked: boolean) {
    changeImages((images) =>
      images.map((image) => ({
        ...image,
        isPrimary: checked && image.id === id,
      })),
    );
  }

  /**
   * Applies a row operation and clears stale indexed feedback after structural edits.
   * @param {(rows: ProductVariantDraft[]) => ProductVariantDraft[]} update - Immutable row update.
   * @returns {void} Retains other product inputs and their validation messages.
   */
  function changeVariants(
    update: (rows: ProductVariantDraft[]) => ProductVariantDraft[],
  ) {
    setValues((previous) => ({
      ...previous,
      variants: update(previous.variants),
    }));
    setErrors((previous) =>
      Object.fromEntries(
        Object.entries(previous).filter(([key]) => !key.startsWith('variants')),
      ),
    );
    setMessage(null);
  }

  /**
   * Edits one variant input; SKU errors are rechecked across all duplicate rows.
   * @param {string} id - Stable local row identity.
   * @param {ProductVariantFieldName} field - Editable scalar variant field.
   * @param {string} value - Unmodified input text.
   * @returns {void} Updates the matching field and preserves unrelated row feedback.
   */
  function changeVariantField(
    id: string,
    field: ProductVariantFieldName,
    value: string,
  ) {
    const rows = values.variants.map((row) =>
      row.id === id ? { ...row, [field]: value } : row,
    );
    const index = rows.findIndex((row) => row.id === id);
    setValues((previous) => ({ ...previous, variants: rows }));
    setErrors((previous) => {
      const next = Object.fromEntries(
        Object.entries(previous).filter(
          ([key, error]) =>
            key !== `variants[${index}].${field}` &&
            !(field === 'sku' && error === duplicateProductSkuMessage),
        ),
      );
      if (field === 'sku') {
        const validation = validateProductVariants(rows, attributes);
        for (const [key, error] of Object.entries(validation))
          if (key.endsWith('.sku') && !next[key]) next[key] = error;
      }
      return next;
    });
    setMessage(null);
  }

  /**
   * Validates a row on blur and formats valid selling/comparison prices.
   * @param {string} id - Stable row identity.
   * @param {ProductVariantFieldName} field - Scalar input losing focus.
   * @returns {void} Keeps errors on the matching field without changing strings.
   */
  function blurVariantField(id: string, field: ProductVariantFieldName) {
    const index = values.variants.findIndex((row) => row.id === id);
    const path = `variants[${index}].${field}`;
    const validation = validateProductVariants(values.variants, attributes);
    setErrors((previous) => {
      const next = { ...previous };
      delete next[path];
      if (validation[path]) next[path] = validation[path];
      return next;
    });
    if (field === 'price' || field === 'compareAtPrice')
      setValues((previous) => ({
        ...previous,
        variants: previous.variants.map((row) =>
          row.id === id
            ? {
                ...row,
                [field]: formatProductPrice(
                  row[field],
                  field === 'compareAtPrice',
                ),
              }
            : row,
        ),
      }));
  }

  /**
   * Replaces one attribute reference with a value verified against its lookup group.
   * @param {string} id - Stable row identity.
   * @param {string} attributeId - Existing attribute to replace or remove.
   * @param {string} valueId - Owned value UUID; empty removes the reference.
   * @returns {void} Maintains one value per attribute and clears its attribute feedback;
   * unknown values do nothing and unrelated row errors are preserved.
   */
  function changeVariantAttribute(
    id: string,
    attributeId: string,
    valueId: string,
  ) {
    const attribute = attributes.find((option) => option.id === attributeId);
    if (
      !attribute ||
      (valueId && !attribute.values.some((value) => value.id === valueId))
    )
      return;
    const index = values.variants.findIndex((row) => row.id === id);
    setValues((previous) => ({
      ...previous,
      variants: previous.variants.map((row) =>
        row.id === id
          ? {
              ...row,
              attributes: [
                ...row.attributes.filter(
                  (reference) => reference.attributeId !== attributeId,
                ),
                ...(valueId
                  ? [{ attributeId, attributeValueId: valueId }]
                  : []),
              ],
            }
          : row,
      ),
    }));
    setErrors((previous) =>
      Object.fromEntries(
        Object.entries(previous).filter(
          ([key]) => !key.startsWith(`variants[${index}].attributes`),
        ),
      ),
    );
    setMessage(null);
  }

  /**
   * Toggles a confirmed lookup value in the combination selection.
   * @param {string} attributeId - Confirmed lookup group.
   * @param {string} valueId - Value belonging to the group.
   * @returns {void} Updates selection only; edited rows are never removed automatically.
   */
  function toggleAttributeValue(attributeId: string, valueId: string) {
    if (
      !attributes.some(
        (attribute) =>
          attribute.id === attributeId &&
          attribute.values.some((value) => value.id === valueId),
      )
    )
      return;
    setSelectedAttributes((previous) => {
      const selected = previous[attributeId] ?? [];
      return {
        ...previous,
        [attributeId]: selected.includes(valueId)
          ? selected.filter((id) => id !== valueId)
          : [...selected, valueId],
      };
    });
  }

  /**
   * Appends selected missing combinations with a snapshot of the current base price.
   * @returns {void} Retains all existing edited SKU, image and monetary drafts.
   */
  function generateVariants() {
    changeVariants((rows) =>
      generateProductVariants(
        rows,
        attributes,
        selectedAttributes,
        values.basePrice,
      ),
    );
  }

  /**
   * Appends one independently editable, attribute-free SKU row.
   * @returns {void} Copies the current base price without linking future price edits.
   */
  function addVariant() {
    const row = createProductVariantDraft(values.basePrice);
    changeVariants((rows) => [...rows, row]);
  }

  /**
   * Removes a row by identity; submission still requires at least one variant.
   * @param {string} id - Local identity of the row to remove.
   * @returns {void} Clears indexed feedback made stale by the new payload order.
   */
  function removeVariant(id: string) {
    changeVariants((rows) => rows.filter((row) => row.id !== id));
  }

  /**
   * Validates then creates one draft, with a synchronous guard against duplicate submits.
   * Waits for running image uploads, which would otherwise be missing from the draft.
   * @param {FormEvent<HTMLFormElement>} event - Native form submission event.
   * @returns {Promise<void>} Updates inline/banner feedback; failures preserve the draft.
   */
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (requestLock.current || isLocked || isUploading) return;
    const nextErrors = validateProductForm(values, categories, attributes);
    setErrors(nextErrors);
    setMessage(null);
    if (Object.keys(nextErrors).length) {
      setMessage(msg('Please review the highlighted fields.'));
      return;
    }
    requestLock.current = true;
    try {
      await mutation.mutateAsync(buildCreateProductCommand(values));
    } catch (error: unknown) {
      const failure = getProductFormFailure(error);
      setErrors(failure.fieldErrors);
      setMessage(failure.message);
    } finally {
      requestLock.current = false;
    }
  }

  /**
   * Publishes only the persisted DRAFT; repeat clicks share the create/write lock.
   * @returns {Promise<void>} Replaces the displayed result from the publish response
   * on success. Failure keeps the DRAFT and input values with mapped feedback.
   */
  async function publish(): Promise<void> {
    if (requestLock.current || isBusy || savedProduct?.status !== 2) return;
    requestLock.current = true;
    setErrors({});
    setMessage(null);
    try {
      await publishMutation.mutateAsync(savedProduct.id);
    } catch (error: unknown) {
      const failure = getProductFormFailure(error, 'publish');
      setErrors(failure.fieldErrors);
      setMessage(failure.message);
    } finally {
      requestLock.current = false;
    }
  }

  /**
   * Starts another product only after all create/publish requests have settled.
   * @returns {void} Clears both mutation results, inputs, feedback and selections.
   */
  function startAnother() {
    if (requestLock.current || isBusy) return;
    mutation.reset();
    publishMutation.reset();
    setValues(createProductFormValues());
    setErrors({});
    setMessage(null);
    setIsSlugEdited(false);
    setSelectedAttributes({});
    imageUpload.clearFailures();
  }

  return {
    values,
    errors,
    message,
    mutation,
    publishMutation,
    savedProduct,
    isBusy,
    categories,
    categoryQuery,
    sizeCharts,
    sizeChartQuery,
    isLocked,
    attributes,
    selectedAttributes,
    toggleAttributeValue,
    generateVariants,
    addVariant,
    removeVariant,
    changeVariantField,
    blurVariantField,
    changeVariantAttribute,
    changeField,
    blurField,
    restoreSuggestedSlug,
    addImage,
    imageUpload,
    isUploading,
    changeImageUrl,
    removeImage,
    moveImage,
    markPrimary,
    submit,
    publish,
    startAnother,
  };
}

/** Form state and operations shared by the standalone creation page's sections. */
export type ProductCreateFormController = ReturnType<
  typeof useProductCreateForm
>;
