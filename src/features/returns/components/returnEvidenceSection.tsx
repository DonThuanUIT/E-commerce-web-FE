import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { Trash2 } from 'lucide-react';
import { RETURN_REASON_OPTIONS } from '../types/returnType';
import {
  RETURN_IMAGE_LIMIT,
  RETURN_IMAGE_TYPES,
  type ReturnFormValidationErrors,
} from '../utils/returnValidation';

export interface ReturnImageFile {
  name: string;
  size: number;
  url: string;
}

interface ReturnEvidenceSectionProps {
  errors: ReturnFormValidationErrors;
  reasonCategory: string;
  onReason: (value: string) => void;
  customerNote: string;
  onNote: (value: string) => void;
  imageUrls: string[];
  imageFiles: ReturnImageFile[];
  readingImages: boolean;
  submitting: boolean;
  imageFileError: string;
  onAddImageLink: () => void;
  onImageLink: (index: number, value: string) => void;
  onRemoveImageLink: (index: number) => void;
  onImageFiles: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveImageFile: (index: number) => void;
}

/** Step 3: why the items come back, and the photos that show it. */
export const ReturnEvidenceSection: React.FC<ReturnEvidenceSectionProps> = ({
  errors,
  reasonCategory,
  onReason,
  customerNote,
  onNote,
  imageUrls,
  imageFiles,
  readingImages,
  submitting,
  imageFileError,
  onAddImageLink,
  onImageLink,
  onRemoveImageLink,
  onImageFiles,
  onRemoveImageFile,
}) => {
  const photoErrorId = errors.imageUrls ? 'return-photo-error' : undefined;

  return (
    <section className="grid gap-4 border-t border-line pt-8">
      <h2 className="text-[22px] leading-[30px]">
        {msg('3. Reason & evidence')}
      </h2>

      <div>
        <label htmlFor="return-reason" className="shop-label">
          {msg('Reason *')}
        </label>
        <select
          id="return-reason"
          value={reasonCategory}
          onChange={(e) => onReason(e.target.value)}
          aria-invalid={Boolean(errors.reasonCategory)}
          aria-describedby={
            errors.reasonCategory ? 'return-reason-error' : undefined
          }
          className="shop-input"
        >
          {RETURN_REASON_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {errors.reasonCategory && (
          <p id="return-reason-error" className="shop-error">
            {errors.reasonCategory}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="return-note" className="shop-label">
          {msg('Condition details (optional)')}
        </label>
        <textarea
          id="return-note"
          rows={3}
          value={customerNote}
          onChange={(e) => onNote(e.target.value)}
          placeholder={msg('e.g. Loose stitching on sleeve')}
          className="shop-input"
        />
      </div>

      <div>
        <span className="shop-label">{msg('Evidence photos *')}</span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <label className="shop-btn shop-btn-outline shop-btn-sm relative px-5 focus-within:outline-2 focus-within:outline-offset-2 has-disabled:border-ground has-disabled:bg-ground has-disabled:text-ink-soft">
            {msg('Choose photos')}
            <input
              type="file"
              accept={RETURN_IMAGE_TYPES.join(',')}
              multiple
              disabled={
                readingImages ||
                submitting ||
                imageFiles.length + imageUrls.length >= RETURN_IMAGE_LIMIT
              }
              onChange={onImageFiles}
              aria-describedby={photoErrorId}
              className="absolute inset-0 w-full cursor-pointer opacity-0 disabled:cursor-default"
            />
          </label>
          <button
            type="button"
            onClick={onAddImageLink}
            disabled={
              readingImages ||
              imageFiles.length + imageUrls.length >= RETURN_IMAGE_LIMIT
            }
            className="shop-link"
          >
            {msg('Add image link')}
          </button>
        </div>
        <p className="shop-hint">
          {msg('JPEG, PNG or WebP · Up to 6 photos, 2 MB total.')}
        </p>
        {readingImages && (
          <p role="status" className="shop-hint">
            {msg('Reading images…')}
          </p>
        )}
        {imageFileError && (
          <p role="alert" className="shop-error">
            {imageFileError}
          </p>
        )}
        {imageFiles.length > 0 && (
          <ul className="flex flex-wrap gap-3 pt-3">
            {imageFiles.map((file, index) => (
              <li key={index} className="grid w-24 justify-items-start">
                <img
                  src={file.url}
                  alt={file.name}
                  className="h-32 w-24 bg-ground object-cover"
                />
                <span className="shop-sub w-full truncate" title={file.name}>
                  {file.name}
                </span>
                <button
                  type="button"
                  aria-label={msg('Remove photo {0}', file.name)}
                  disabled={readingImages || submitting}
                  className="shop-link"
                  onClick={() => onRemoveImageFile(index)}
                >
                  {msg('Remove')}
                </button>
              </li>
            ))}
          </ul>
        )}
        {imageUrls.length > 0 && (
          <div className="grid gap-2 pt-3">
            {imageUrls.map((url, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="url"
                  aria-label={msg('Image URL {0}', idx + 1)}
                  value={url}
                  onChange={(e) => onImageLink(idx, e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  aria-invalid={Boolean(errors.imageUrls)}
                  aria-describedby={photoErrorId}
                  className="shop-input min-w-0 flex-1"
                />
                <button
                  type="button"
                  onClick={() => onRemoveImageLink(idx)}
                  aria-label={msg('Remove image')}
                  className="shop-icon-btn"
                >
                  <Trash2 className="size-5" strokeWidth={1.6} aria-hidden />
                </button>
              </div>
            ))}
          </div>
        )}

        {errors.imageUrls && (
          <p id="return-photo-error" className="shop-error">
            {errors.imageUrls}
          </p>
        )}

        {/* Previews */}
        {imageUrls.some((u) => /^https?:\/\/\S+$/i.test(u.trim())) && (
          <div className="flex flex-wrap gap-3 pt-3">
            {imageUrls
              .map((u) => u.trim())
              .filter((u) => /^https?:\/\/\S+$/i.test(u))
              .map((url, idx) => (
                <img
                  key={`${url}-${idx}`}
                  src={url}
                  alt={msg('Preview {0}', idx + 1)}
                  className="h-32 w-24 bg-ground object-cover"
                />
              ))}
          </div>
        )}
      </div>
    </section>
  );
};
