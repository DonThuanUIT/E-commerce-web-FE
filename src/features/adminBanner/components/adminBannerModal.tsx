import { msg } from '../../../shared/i18n/language.ts';
import { useState, type FormEvent } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';
import type {
  AdminBanner,
  BannerUpsertPayload,
} from '../../banner/types/bannerType';
import {
  fromDateTimeLocalValue,
  isSafeBannerImageUrl,
  toDateTimeLocalValue,
  validateBannerForm,
  type BannerFormErrors,
  type BannerFormValues,
} from '../../banner/utils/bannerHelpers';

interface AdminBannerModalProps {
  banner?: AdminBanner | null;
  isSubmitting: boolean;
  serverError?: string | null;
  onClose: () => void;
  onSubmit: (payload: BannerUpsertPayload) => void;
}

// The .png copies stay in public/images because saved banners still point to them.
const SAMPLE_IMAGE_PRESETS = [
  { label: msg('Atelier Hero'), url: '/images/atelier-hero.webp' },
  { label: msg('Editorial Lookbook'), url: '/images/auth-editorial.webp' },
];

function buildInitialValues(banner?: AdminBanner | null): BannerFormValues {
  if (banner) {
    return {
      title: banner.title,
      subtitle: banner.subtitle ?? '',
      imageUrl: banner.imageUrl,
      mobileImageUrl: banner.mobileImageUrl ?? '',
      linkUrl: banner.linkUrl,
      ctaLabel: banner.ctaLabel ?? '',
      displayOrder: String(banner.displayOrder),
      startsAtLocal: toDateTimeLocalValue(banner.startsAt),
      endsAtLocal: toDateTimeLocalValue(banner.endsAt),
      active: banner.active,
    };
  }

  const now = new Date();
  now.setSeconds(0, 0);
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  return {
    title: '',
    subtitle: '',
    imageUrl: '/images/atelier-hero.webp',
    mobileImageUrl: '',
    linkUrl: '/products',
    ctaLabel: msg('Explore now'),
    displayOrder: '0',
    startsAtLocal: toDateTimeLocalValue(now.toISOString()),
    endsAtLocal: toDateTimeLocalValue(nextWeek.toISOString()),
    active: true,
  };
}

export function AdminBannerModal({
  banner,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}: AdminBannerModalProps) {
  const [values, setValues] = useState<BannerFormValues>(() =>
    buildInitialValues(banner),
  );
  const [errors, setErrors] = useState<BannerFormErrors>({});
  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null);

  const isEdit = Boolean(banner);
  const trimmedImageUrl = values.imageUrl.trim();
  const canPreviewImage =
    isSafeBannerImageUrl(trimmedImageUrl, true) &&
    failedPreviewUrl !== trimmedImageUrl;

  function updateField<K extends keyof BannerFormValues>(
    field: K,
    nextValue: BannerFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validateBannerForm(values);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    onSubmit({
      title: values.title.trim(),
      subtitle: values.subtitle.trim() ? values.subtitle.trim() : null,
      imageUrl: values.imageUrl.trim(),
      mobileImageUrl: values.mobileImageUrl.trim()
        ? values.mobileImageUrl.trim()
        : null,
      linkUrl: values.linkUrl.trim(),
      ctaLabel: values.ctaLabel.trim() ? values.ctaLabel.trim() : null,
      displayOrder: Number(values.displayOrder),
      startsAt: fromDateTimeLocalValue(values.startsAtLocal),
      endsAt: fromDateTimeLocalValue(values.endsAtLocal),
      active: values.active,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="banner-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-neutral-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <div>
            <h2
              id="banner-modal-title"
              className="text-lg font-semibold text-neutral-900"
            >
              {isEdit
                ? msg('Edit homepage banner')
                : msg('Create homepage banner')}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              {msg('Choose images, destination and display dates.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={msg('Close banner form')}
            className="rounded-md p-1.5 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 px-6 py-5"
          noValidate
        >
          {serverError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {serverError}
            </div>
          )}

          {/* Live banner preview */}
          <div className="rounded-md border border-neutral-200 bg-neutral-950 p-3 text-white">
            <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-wider text-neutral-400">
              <span>{msg('Preview banner')}</span>
              <span>
                {msg('Position: #')}
                {values.displayOrder || '0'}
              </span>
            </div>
            <div className="relative flex h-36 items-end overflow-hidden rounded-sm bg-neutral-900">
              {canPreviewImage ? (
                <img
                  src={trimmedImageUrl}
                  alt={values.title || msg('Preview banner')}
                  onError={() => setFailedPreviewUrl(trimmedImageUrl)}
                  className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-xs text-neutral-400">
                  <ImageIcon className="h-6 w-6" />
                  <span>
                    {failedPreviewUrl === trimmedImageUrl
                      ? msg('Could not load preview from this URL')
                      : msg('Enter a valid image URL to preview')}
                  </span>
                </div>
              )}
              <div className="relative z-10 w-full bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4">
                <p className="truncate text-base font-semibold text-white">
                  {values.title.trim() || msg('Promotion title')}
                </p>
                {values.subtitle.trim() && (
                  <p className="mt-0.5 truncate text-xs text-neutral-200">
                    {values.subtitle.trim()}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="banner-title"
                className="block text-xs font-semibold uppercase tracking-wider text-neutral-700"
              >
                {msg('Banner title *')}
              </label>
              <input
                id="banner-title"
                name="title"
                type="text"
                value={values.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder={msg('e.g. Fall 2026 — Members save up to 30%')}
                className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
              />
              {errors.title && (
                <p className="mt-1 text-xs text-rose-600">{errors.title}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="banner-subtitle"
                className="block text-xs font-semibold uppercase tracking-wider text-neutral-700"
              >
                {msg('Subtitle')}
              </label>
              <input
                id="banner-subtitle"
                name="subtitle"
                type="text"
                value={values.subtitle}
                onChange={(e) => updateField('subtitle', e.target.value)}
                placeholder={msg('Briefly describe the offer or terms')}
                className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
              />
              {errors.subtitle && (
                <p className="mt-1 text-xs text-rose-600">{errors.subtitle}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="banner-image-url"
                  className="block text-xs font-semibold uppercase tracking-wider text-neutral-700"
                >
                  {msg('Desktop image URL *')}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => updateField('imageUrl', preset.url)}
                      className="rounded border border-neutral-300 bg-neutral-50 px-2 py-0.5 text-[11px] text-neutral-700 hover:bg-neutral-100"
                    >
                      {msg('Example:')} {preset.label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="banner-image-url"
                name="imageUrl"
                type="text"
                value={values.imageUrl}
                onChange={(e) => updateField('imageUrl', e.target.value)}
                placeholder={msg('/images/atelier-hero.webp or https://...')}
                className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
              />
              {errors.imageUrl && (
                <p className="mt-1 text-xs text-rose-600">{errors.imageUrl}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="banner-mobile-image-url"
                className="block text-xs font-semibold uppercase tracking-wider text-neutral-700"
              >
                {msg('Mobile image URL (optional)')}
              </label>
              <input
                id="banner-mobile-image-url"
                name="mobileImageUrl"
                type="text"
                value={values.mobileImageUrl}
                onChange={(e) => updateField('mobileImageUrl', e.target.value)}
                placeholder={msg('Leave blank to use the desktop image')}
                className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
              />
              {errors.mobileImageUrl && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.mobileImageUrl}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="banner-link-url"
                className="block text-xs font-semibold uppercase tracking-wider text-neutral-700"
              >
                {msg('Destination link *')}
              </label>
              <input
                id="banner-link-url"
                name="linkUrl"
                type="text"
                value={values.linkUrl}
                onChange={(e) => updateField('linkUrl', e.target.value)}
                placeholder={msg('/products or https://...')}
                className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
              />
              {errors.linkUrl && (
                <p className="mt-1 text-xs text-rose-600">{errors.linkUrl}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="banner-cta-label"
                  className="block text-xs font-semibold uppercase tracking-wider text-neutral-700"
                >
                  {msg('Button label')}
                </label>
                <input
                  id="banner-cta-label"
                  name="ctaLabel"
                  type="text"
                  value={values.ctaLabel}
                  onChange={(e) => updateField('ctaLabel', e.target.value)}
                  placeholder={msg('Explore now')}
                  className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
                {errors.ctaLabel && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.ctaLabel}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="banner-display-order"
                  className="block text-xs font-semibold uppercase tracking-wider text-neutral-700"
                >
                  {msg('Display order')}
                </label>
                <input
                  id="banner-display-order"
                  name="displayOrder"
                  type="number"
                  min={0}
                  step={1}
                  value={values.displayOrder}
                  onChange={(e) => updateField('displayOrder', e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
                {errors.displayOrder && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.displayOrder}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="banner-starts-at"
                className="block text-xs font-semibold uppercase tracking-wider text-neutral-700"
              >
                {msg('Start time *')}
              </label>
              <input
                id="banner-starts-at"
                name="startsAt"
                type="datetime-local"
                value={values.startsAtLocal}
                onChange={(e) => updateField('startsAtLocal', e.target.value)}
                className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="banner-ends-at"
                className="block text-xs font-semibold uppercase tracking-wider text-neutral-700"
              >
                {msg('End time *')}
              </label>
              <input
                id="banner-ends-at"
                name="endsAt"
                type="datetime-local"
                value={values.endsAtLocal}
                onChange={(e) => updateField('endsAtLocal', e.target.value)}
                className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
              />
            </div>

            {errors.schedule && (
              <div className="sm:col-span-2">
                <p className="text-xs text-rose-600">{errors.schedule}</p>
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 px-3.5 py-2.5">
                <input
                  type="checkbox"
                  checked={values.active}
                  onChange={(e) => updateField('active', e.target.checked)}
                  className="h-4 w-4 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
                />
                <span className="text-sm text-neutral-800">
                  {msg('Enable banner during the scheduled period')}
                </span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-neutral-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50"
            >
              {msg('Cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50"
            >
              {isSubmitting
                ? msg('Saving...')
                : isEdit
                  ? msg('Save changes')
                  : msg('Create banner')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
