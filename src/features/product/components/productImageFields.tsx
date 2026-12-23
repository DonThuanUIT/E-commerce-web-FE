import { msg } from '../../../shared/i18n/language.ts';
import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import { ArrowDown, ArrowUp, Loader2, Trash2 } from 'lucide-react';
import imageryIcon from '../assets/imagery-upload.svg';
import type { ProductCreateFormController } from '../hooks/useProductCreateForm';
import { productImageTypes } from '../utils/productImageUpload';
import { ProductFormField, productInputClassName } from './productFormField';
import { ProductImagePreview } from './productImagePreview';

/** Ordered gallery draft and editing operations for the imagery side card. */
interface ProductImageFieldsProps {
  /** Form controller; image actions preserve stable local row identities. */
  form: ProductCreateFormController;
}

/**
 * Adapts the design's imagery card to gallery creation from files or image links.
 * Uploaded files become ordinary URL rows. User images occupy the portrait thumbnail grid; URL controls keep add/remove,
 * ordering and optional primary selection keyboard accessible.
 * @param {ProductImageFieldsProps} props - Gallery, indexed errors and editing actions.
 * @returns {React.JSX.Element} Imagery side card with previews and URL references.
 */
export function ProductImageFields({ form }: ProductImageFieldsProps) {
  const { values, errors } = form;
  const { progress, failures, uploadFiles } = form.imageUpload;
  const fileInputRef = useRef<HTMLInputElement>(null);

  /**
   * Starts uploading the selection and empties the input, so that choosing the same
   * file again after a failure still triggers a change.
   * @param {ChangeEvent<HTMLInputElement>} event - File picker change.
   * @returns {void} Progress and failures are reported by the form controller.
   */
  function chooseFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    void uploadFiles(files);
  }

  return (
    <section
      aria-labelledby="product-images-heading"
      className="min-w-0 space-y-4 rounded-xl border border-[#edeef0] bg-white p-6 shadow-2xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            id="product-images-heading"
            className="font-headline text-base font-semibold"
          >
            {msg('Garment Imagery')}
          </h2>
          <p className="mt-1 font-body text-sm leading-6 text-secondary">
            {msg('High-res editorial assets & detail shots.')}
          </p>
        </div>
        <span
          aria-label={msg('{0} images', values.images.length)}
          className="shrink-0 rounded-sm bg-surface-container-high px-2 py-1 font-body text-sm"
        >
          {values.images.length}
        </span>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept={productImageTypes.join(',')}
        multiple
        hidden
        aria-label={msg('Product image files')}
        onChange={chooseFiles}
      />
      <button
        type="button"
        disabled={form.isUploading}
        onClick={() => fileInputRef.current?.click()}
        className="flex min-h-[174px] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-transparent bg-surface-container-low px-4 py-4 text-center hover:border-outline-variant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed"
      >
        <span className="mb-1 inline-flex h-10 w-10 items-center justify-center rounded-pill bg-white shadow-2xs">
          {progress ? (
            <Loader2
              aria-hidden="true"
              className="h-4 w-4 animate-spin motion-reduce:animate-none"
            />
          ) : (
            <img src={imageryIcon} alt="" />
          )}
        </span>
        <span className="font-body text-sm font-semibold" aria-live="polite">
          {progress
            ? msg('Uploading {0} of {1}…', progress.current, progress.total)
            : msg('Upload images')}
        </span>
        <span className="font-body text-xs leading-5 text-secondary">
          {msg('JPG, PNG or WebP, up to 10 MB each.')}
        </span>
      </button>
      {!!failures.length && (
        <ul
          role="alert"
          className="space-y-1 break-words font-body text-xs text-error"
        >
          {failures.map((failure, index) => (
            <li key={`${index}-${failure}`}>{failure}</li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={form.addImage}
        className="min-h-9 cursor-pointer rounded-lg px-3 font-body text-xs underline underline-offset-4 hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary"
      >
        {msg('Add image URL instead')}
      </button>
      {!values.images.length && (
        <p className="font-body text-xs text-secondary">
          {msg('No images added.')}
        </p>
      )}
      {!!values.images.length && (
        <div
          className="grid grid-cols-2 gap-2"
          aria-label={msg('Image previews')}
        >
          {values.images.map((image, index) => (
            <div key={image.id} className="relative min-w-0">
              <ProductImagePreview
                imageUrl={image.imageUrl}
                alt={msg('Product image {0}', index + 1)}
              />
              {image.isPrimary && (
                <span className="absolute left-2 top-2 rounded-sm bg-primary px-1.5 py-0.5 font-label text-[9px] uppercase text-white">
                  {msg('Primary hero')}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
      {values.images.map((image, index) => {
        const id = `product-image-${image.id}`;
        const error = errors[`images[${index}].imageUrl`];
        return (
          <div
            key={image.id}
            className="space-y-2 border-t border-[#edeef0] pt-4"
          >
            <ProductFormField
              id={id}
              label={msg('Image {0} URL', index + 1)}
              required
              error={error}
            >
              <input
                id={id}
                name={`images[${index}].imageUrl`}
                type="text"
                required
                value={image.imageUrl}
                onChange={(event) =>
                  form.changeImageUrl(image.id, event.target.value)
                }
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className={productInputClassName}
              />
            </ProductFormField>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label className="flex cursor-pointer items-center gap-2 font-body text-xs">
                <input
                  type="checkbox"
                  checked={image.isPrimary}
                  onChange={(event) =>
                    form.markPrimary(image.id, event.target.checked)
                  }
                  className="h-4 w-4 accent-primary"
                />
                {msg('Primary image')} {index + 1}
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={msg('Move image {0} up', index + 1)}
                  disabled={index === 0}
                  onClick={() => form.moveImage(image.id, -1)}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ArrowUp aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={msg('Move image {0} down', index + 1)}
                  disabled={index === values.images.length - 1}
                  onClick={() => form.moveImage(image.id, 1)}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ArrowDown aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={msg('Remove image {0}', index + 1)}
                  onClick={() => form.removeImage(image.id)}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-error hover:bg-error-container focus-visible:outline-2 focus-visible:outline-error"
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
