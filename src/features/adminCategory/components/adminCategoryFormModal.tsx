import { msg } from '../../../shared/i18n/language.ts';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { FolderTree, Loader2, Trash2, Upload, X } from 'lucide-react';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import {
  getProductImageFileError,
  productImageTypes,
} from '../../product/utils/productImageUpload.ts';
import { categoryImageUploadService } from '../services/categoryImageUploadService.ts';
import type {
  AdminCategoryNode,
  CategoryFormErrors,
  CategoryFormValues,
  CategoryUpsertPayload,
} from '../types/adminCategoryType';
import {
  buildParentOptions,
  isAcceptableImageUrl,
  toCategoryFormValues,
  toCategoryPayload,
  toCategorySlug,
  validateCategoryForm,
} from '../utils/adminCategoryHelpers';

interface AdminCategoryFormModalProps {
  tree: AdminCategoryNode[];
  /** Category being edited; null opens the form in create mode. */
  category: AdminCategoryNode | null;
  /** Parent preselected when creating a child category. */
  defaultParentId: string | null;
  isSubmitting: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (payload: CategoryUpsertPayload) => void;
}

const INPUT_CLASS =
  'w-full rounded-lg border px-3 py-2 text-sm text-neutral-900 focus:outline-none';

function inputClass(hasError: boolean): string {
  return `${INPUT_CLASS} ${
    hasError
      ? 'border-rose-400 focus:border-rose-500'
      : 'border-neutral-300 focus:border-neutral-900'
  }`;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-xs text-rose-600">
      {message}
    </p>
  );
}

/**
 * Create and edit form for a category, including its parent and visibility (US-30).
 */
export function AdminCategoryFormModal({
  tree,
  category,
  defaultParentId,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}: AdminCategoryFormModalProps) {
  const [values, setValues] = useState<CategoryFormValues>(() =>
    toCategoryFormValues(category, defaultParentId),
  );
  const [errors, setErrors] = useState<CategoryFormErrors>({});
  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadControllerRef = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      uploadControllerRef.current?.abort();
    },
    [],
  );

  const isEdit = category !== null;
  const parentOptions = useMemo(
    () => buildParentOptions(tree, category?.id ?? null),
    [tree, category],
  );
  const slugPreview = toCategorySlug(values.slug.trim() || values.name);
  const imageUrl = values.imageUrl.trim();
  const canPreviewImage =
    imageUrl !== '' &&
    isAcceptableImageUrl(imageUrl) &&
    failedPreviewUrl !== imageUrl;

  function update<K extends keyof CategoryFormValues>(
    key: K,
    value: CategoryFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const fileError = getProductImageFileError(file);
    if (fileError) {
      setErrors((prev) => ({ ...prev, imageUrl: fileError }));
      return;
    }

    uploadControllerRef.current?.abort();
    const controller = new AbortController();
    uploadControllerRef.current = controller;
    setIsUploadingImage(true);
    setErrors((prev) => ({ ...prev, imageUrl: undefined }));

    try {
      const uploadedUrl = await categoryImageUploadService.uploadCategoryImage(
        file,
        controller.signal,
      );
      setFailedPreviewUrl(null);
      update('imageUrl', uploadedUrl);
    } catch (error: unknown) {
      if (controller.signal.aborted) return;
      setErrors((prev) => ({
        ...prev,
        imageUrl: localizeApiError(
          error,
          msg('Could not upload category image. Please try again.'),
        ),
      }));
    } finally {
      if (uploadControllerRef.current === controller) {
        uploadControllerRef.current = null;
        setIsUploadingImage(false);
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isUploadingImage) return;
    const nextErrors = validateCategoryForm(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSubmit(toCategoryPayload(values));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-lg border border-neutral-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <div>
            <h2
              id="category-modal-title"
              className="text-lg font-semibold text-neutral-900"
            >
              {isEdit ? msg('Edit category') : msg('New category')}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              {isEdit
                ? msg('Editing "{0}"', category.name)
                : msg('Leave parent blank for a root category.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={msg('Close')}
            className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 px-6 py-5"
        >
          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
            >
              {serverError}
            </div>
          )}

          <div>
            <label
              htmlFor="category-name"
              className="mb-1 block text-sm font-medium text-neutral-800"
            >
              {msg('Category name')} <span className="text-rose-600">*</span>
            </label>
            <input
              id="category-name"
              type="text"
              value={values.name}
              onChange={(e) => update('name', e.target.value)}
              maxLength={255}
              autoFocus
              placeholder={msg('e.g. Men’s polo shirts')}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'category-name-error' : undefined}
              className={inputClass(Boolean(errors.name))}
            />
            <FieldError id="category-name-error" message={errors.name} />
          </div>

          <div>
            <label
              htmlFor="category-slug"
              className="mb-1 block text-sm font-medium text-neutral-800"
            >
              {msg('Slug')}
            </label>
            <input
              id="category-slug"
              type="text"
              value={values.slug}
              onChange={(e) => update('slug', e.target.value)}
              placeholder={msg('Leave blank to generate from name')}
              aria-invalid={Boolean(errors.slug)}
              aria-describedby="category-slug-hint"
              className={`${inputClass(Boolean(errors.slug))} font-mono`}
            />
            {errors.slug ? (
              <FieldError id="category-slug-hint" message={errors.slug} />
            ) : (
              <p
                id="category-slug-hint"
                className="mt-1 text-xs text-neutral-500"
              >
                {msg('Store URL:')}{' '}
                <span className="font-mono text-neutral-700">
                  /categories/{slugPreview || '…'}
                </span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="category-parent"
              className="mb-1 block text-sm font-medium text-neutral-800"
            >
              {msg('Parent category')}
            </label>
            <select
              id="category-parent"
              value={values.parentId}
              onChange={(e) => update('parentId', e.target.value)}
              className={inputClass(false)}
            >
              <option value="">{msg('— None (root) —')}</option>
              {parentOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                  {option.isActive ? '' : msg(' (hidden)')}
                </option>
              ))}
            </select>
            {isEdit && category.children.length > 0 && (
              <p className="mt-1 text-xs text-neutral-500">
                {msg('Subcategories of "')}
                {category.name}
                {msg('" will move with it.')}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_140px]">
            <div>
              <label
                htmlFor="category-image"
                className="mb-1 block text-sm font-medium text-neutral-800"
              >
                {msg('Category image')}
              </label>
              <div className="flex items-start gap-3">
                {canPreviewImage ? (
                  <img
                    src={imageUrl}
                    alt={msg('Category image preview')}
                    onError={() => setFailedPreviewUrl(imageUrl)}
                    className="h-14 w-14 shrink-0 rounded-lg border border-neutral-200 object-cover"
                  />
                ) : (
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-neutral-50 text-neutral-400">
                    <FolderTree className="h-5 w-5" />
                  </span>
                )}
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={productImageTypes.join(',')}
                      onChange={handleFileSelect}
                      className="sr-only"
                      aria-label={msg('Upload category image')}
                    />
                    <button
                      type="button"
                      disabled={isSubmitting || isUploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isUploadingImage ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          {msg('Uploading image...')}
                        </>
                      ) : (
                        <>
                          <Upload className="h-3.5 w-3.5" />
                          {msg('Upload from computer')}
                        </>
                      )}
                    </button>
                    {imageUrl && (
                      <button
                        type="button"
                        disabled={isSubmitting || isUploadingImage}
                        onClick={() => {
                          setFailedPreviewUrl(null);
                          update('imageUrl', '');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-neutral-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {msg('Remove image')}
                      </button>
                    )}
                  </div>
                  <input
                    id="category-image"
                    type="text"
                    value={values.imageUrl}
                    disabled={isUploadingImage}
                    onChange={(e) => {
                      setFailedPreviewUrl(null);
                      update('imageUrl', e.target.value);
                    }}
                    placeholder={msg('Or paste image URL (https://...)')}
                    aria-invalid={Boolean(errors.imageUrl)}
                    aria-describedby={
                      errors.imageUrl
                        ? 'category-image-error'
                        : 'category-image-hint'
                    }
                    className={inputClass(Boolean(errors.imageUrl))}
                  />
                </div>
              </div>
              {errors.imageUrl ? (
                <FieldError
                  id="category-image-error"
                  message={errors.imageUrl}
                />
              ) : (
                <p
                  id="category-image-hint"
                  className="mt-1 text-xs text-neutral-500"
                >
                  {msg('JPG, PNG or WebP up to 10 MB, or paste a direct URL.')}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="category-sort-order"
                className="mb-1 block text-sm font-medium text-neutral-800"
              >
                {msg('Display order')}
              </label>
              <input
                id="category-sort-order"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={values.sortOrder}
                onChange={(e) => update('sortOrder', e.target.value)}
                placeholder={isEdit ? undefined : msg('Automatic')}
                aria-invalid={Boolean(errors.sortOrder)}
                aria-describedby={
                  errors.sortOrder ? 'category-sort-order-error' : undefined
                }
                className={inputClass(Boolean(errors.sortOrder))}
              />
              <FieldError
                id="category-sort-order-error"
                message={errors.sortOrder}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 p-3">
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(e) => update('isActive', e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-neutral-300 accent-neutral-900"
            />
            <span>
              <span className="block text-sm font-medium text-neutral-800">
                {msg('Show in store')}
              </span>
              <span className="block text-xs text-neutral-500">
                {msg('Uncheck to hide without deleting.')}
              </span>
            </span>
          </label>

          <div className="flex justify-end gap-2 border-t border-neutral-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
            >
              {msg('Cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploadingImage}
              data-testid="category-submit-button"
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? msg('Saving...')
                : isEdit
                  ? msg('Save changes')
                  : msg('Create category')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
