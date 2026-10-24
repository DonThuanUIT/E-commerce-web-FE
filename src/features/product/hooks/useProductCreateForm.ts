import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  ProductFormErrors,
  ProductFormFieldName,
  ProductImageDraft,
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
import { useCategoryTree, useCreateProduct } from './useProductAdmin';

/**
 * Owns an unsaved create draft and its validation, gallery operations and mutation.
 * @returns {object} Draft, category states, inline errors, submission state and handlers.
 * Failed submissions preserve the draft on this page. Successful creation locks it
 * until the user explicitly starts another; failed submissions retain all values.
 */
export function useProductCreateForm() {
  const [values, setValues] = useState(createProductFormValues);
  const [isSlugEdited, setIsSlugEdited] = useState(false);
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const submitLock = useRef(false);
  const categoryQuery = useCategoryTree();
  const categories = flattenProductCategories(categoryQuery.data ?? []);
  const mutation = useCreateProduct();
  const isLocked = mutation.isPending || mutation.isSuccess;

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
    const path = field === 'sku' ? 'variants[0].sku' : field;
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
    const path = field === 'sku' ? 'variants[0].sku' : field;
    const nextErrors = validateProductForm(values, categories);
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
   * Validates then creates one draft, with a synchronous guard against duplicate submits.
   * @param {FormEvent<HTMLFormElement>} event - Native form submission event.
   * @returns {Promise<void>} Updates inline/banner feedback; failures preserve the draft.
   */
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (submitLock.current || isLocked) return;
    const nextErrors = validateProductForm(values, categories);
    setErrors(nextErrors);
    setMessage(null);
    if (Object.keys(nextErrors).length) {
      setMessage('Please review the highlighted fields.');
      return;
    }
    submitLock.current = true;
    try {
      await mutation.mutateAsync(buildCreateProductCommand(values));
    } catch (error: unknown) {
      const failure = getProductFormFailure(error);
      setErrors(failure.fieldErrors);
      setMessage(failure.message);
    } finally {
      submitLock.current = false;
    }
  }

  /**
   * Starts another product only after the current create request has settled.
   * @returns {void} Clears the saved result, draft, validation and custom slug mode.
   */
  function startAnother() {
    if (submitLock.current) return;
    mutation.reset();
    setValues(createProductFormValues());
    setErrors({});
    setMessage(null);
    setIsSlugEdited(false);
  }

  return {
    values,
    errors,
    message,
    mutation,
    categories,
    categoryQuery,
    isLocked,
    changeField,
    blurField,
    restoreSuggestedSlug,
    addImage,
    changeImageUrl,
    removeImage,
    moveImage,
    markPrimary,
    submit,
    startAnother,
  };
}

/** Form state and operations shared by the standalone creation page's sections. */
export type ProductCreateFormController = ReturnType<
  typeof useProductCreateForm
>;
