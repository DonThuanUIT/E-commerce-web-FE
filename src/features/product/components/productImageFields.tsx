import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import imageryIcon from '../assets/imagery-upload.svg';
import type { ProductCreateFormController } from '../hooks/useProductCreateForm';
import { ProductFormField, productInputClassName } from './productFormField';
import { ProductImagePreview } from './productImagePreview';

/** Ordered gallery draft and editing operations for the imagery side card. */
interface ProductImageFieldsProps {
  /** Form controller; image actions preserve stable local row identities. */
  form: ProductCreateFormController;
}

/**
 * Adapts the design's imagery card to URL-based gallery creation.
 * User images occupy the portrait thumbnail grid; URL controls keep add/remove,
 * ordering and optional primary selection keyboard accessible. No files upload.
 * @param {ProductImageFieldsProps} props - Gallery, indexed errors and editing actions.
 * @returns {React.JSX.Element} Imagery side card with previews and URL references.
 */
export function ProductImageFields({ form }: ProductImageFieldsProps) {
  const { values, errors } = form;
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
            Garment Imagery
          </h2>
          <p className="mt-1 font-body text-sm leading-6 text-secondary">
            High-res editorial assets &amp; detail shots.
          </p>
        </div>
        <span
          aria-label={`${values.images.length} image URLs`}
          className="shrink-0 rounded-sm bg-surface-container-high px-2 py-1 font-body text-sm"
        >
          {values.images.length}
        </span>
      </div>
      <button
        type="button"
        onClick={form.addImage}
        className="flex min-h-[174px] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-transparent bg-surface-container-low px-4 py-4 text-center hover:border-outline-variant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span className="mb-1 inline-flex h-10 w-10 items-center justify-center rounded-pill bg-white shadow-2xs">
          <img src={imageryIcon} alt="" />
        </span>
        <span className="font-body text-sm font-semibold">Add image URL</span>
        <span className="font-body text-xs leading-5 text-secondary">
          Use an existing image link.
          <br />
          No file upload is required.
        </span>
      </button>
      {!values.images.length && (
        <p className="font-body text-xs text-secondary">No image URLs added.</p>
      )}
      {!!values.images.length && (
        <div className="grid grid-cols-2 gap-2" aria-label="Image previews">
          {values.images.map((image, index) => (
            <div key={image.id} className="relative min-w-0">
              <ProductImagePreview
                imageUrl={image.imageUrl}
                alt={`Product image ${index + 1}`}
              />
              {image.isPrimary && (
                <span className="absolute left-2 top-2 rounded-sm bg-primary px-1.5 py-0.5 font-label text-[9px] uppercase text-white">
                  Primary hero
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
              label={`Image ${index + 1} URL`}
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
                Primary image {index + 1}
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={`Move image ${index + 1} up`}
                  disabled={index === 0}
                  onClick={() => form.moveImage(image.id, -1)}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ArrowUp aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Move image ${index + 1} down`}
                  disabled={index === values.images.length - 1}
                  onClick={() => form.moveImage(image.id, 1)}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ArrowDown aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove image ${index + 1}`}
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
