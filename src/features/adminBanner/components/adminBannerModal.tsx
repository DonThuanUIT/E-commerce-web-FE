import { msg } from '../../../shared/i18n/language.ts';
import { BannerFile } from './bannerFile';
import { useState, type FormEvent } from 'react';
import { Image as ImageIcon, X, Film, Monitor, Smartphone } from 'lucide-react';
import type {
  AdminBanner,
  BannerPlacement,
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

const SAMPLE_IMAGE_PRESETS = [
  { label: msg('Atelier Hero'), url: '/images/atelier-hero.png' },
  { label: msg('Editorial Lookbook'), url: '/images/auth-editorial.png' },
];

function buildInitialValues(banner?: AdminBanner | null): BannerFormValues {
  if (banner) {
    return {
      title: banner.title,
      placement: banner.placement ?? 'HERO',
      videoMode: Boolean(banner.videoUrl),
      videoUrl: banner.videoUrl ?? '',
      mobileVideoUrl: banner.mobileVideoUrl ?? '',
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
    placement: 'HERO',
    subtitle: '',
    imageUrl: '/images/atelier-hero.png',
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

  const [customLink, setCustomLink] = useState(values.linkUrl !== '/products');
  const [otherAddress, setOtherAddress] = useState(
    customLink ? values.linkUrl : '',
  );
  const [uploading, setUploading] = useState(false);
  const [mobile, setMobile] = useState(false);
  const busy = uploading || isSubmitting;
  const previewVideo = values.videoMode
    ? mobile
      ? values.mobileVideoUrl
      : values.videoUrl
    : null;
  const isEdit = Boolean(banner);
  const trimmedImageUrl =
    (mobile && values.mobileImageUrl.trim()) || values.imageUrl.trim();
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
    if (busy) return;
    const validationErrors = validateBannerForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) {
      const form = event.currentTarget;
      requestAnimationFrame(() =>
        form
          .querySelector<HTMLElement>('[role="alert"], .text-rose-600')
          ?.scrollIntoView({ block: 'center' }),
      );
    }
    if (validationErrors.videoUrl) {
      event.currentTarget
        .querySelector<HTMLInputElement>('input[type=file]')
        ?.focus();
    }

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    onSubmit({
      mediaMode: values.videoMode ? 'VIDEO' : 'IMAGE',
      placement: values.placement ?? 'HERO',
      videoUrl: values.videoMode ? values.videoUrl : null,
      mobileVideoUrl: values.videoMode ? values.mobileVideoUrl || null : null,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 font-headline text-neutral-900 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="banner-modal-title"
    >
      <div className="flex h-dvh w-full max-w-[1160px] flex-col overflow-hidden sm:h-[92dvh] sm:rounded-2xl border border-neutral-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 sm:px-6 sm:py-4">
          <div>
            <h2
              id="banner-modal-title"
              className="text-lg font-semibold text-neutral-900"
            >
              {isEdit
                ? msg('Edit homepage banner')
                : msg('Create homepage banner')}
            </h2>
            <p className="mt-1 text-xs text-neutral-600">
              {msg('Choose images, destination and display dates.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={msg('Close banner form')}
            className="rounded-md p-1.5 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
          noValidate
        >
          <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:gap-x-7">
            <section className="min-w-0 space-y-3">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-neutral-700">
                  {msg('Display placement')}
                </p>
                <div className="flex rounded-lg bg-neutral-100 p-1">
                  {(
                    [
                      { value: 'HERO', label: msg('Top hero carousel') },
                      {
                        value: 'FEED_BANNER',
                        label: msg('Homepage vertical feed'),
                      },
                    ] as ReadonlyArray<{
                      value: BannerPlacement;
                      label: string;
                    }>
                  ).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      disabled={busy}
                      aria-pressed={
                        (values.placement ?? 'HERO') === option.value
                      }
                      onClick={() => updateField('placement', option.value)}
                      className="flex flex-1 items-center justify-center rounded-md px-2 py-2 text-xs font-medium text-neutral-600 sm:text-sm aria-pressed:bg-white aria-pressed:text-black aria-pressed:shadow-sm"
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex rounded-lg bg-neutral-100 p-1">
                {[false, true].map((mode) => (
                  <button
                    key={String(mode)}
                    type="button"
                    disabled={busy}
                    aria-pressed={Boolean(values.videoMode) === mode}
                    onClick={() => updateField('videoMode', mode)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-md py-2 text-sm font-medium text-neutral-600 aria-pressed:bg-white aria-pressed:text-black aria-pressed:shadow-sm"
                  >
                    {mode ? <Film size={16} /> : <ImageIcon size={16} />}
                    {mode ? msg('Video') : msg('Still image')}
                  </button>
                ))}
              </div>
              {banner?.videoUrl && !values.videoMode && (
                <p className="text-sm text-amber-800">
                  {msg(
                    'Saving as an image removes the video from this banner.',
                  )}
                </p>
              )}
              {values.videoMode && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <BannerFile
                    slot="VIDEO"
                    label={msg('Desktop video *')}
                    url={values.videoUrl ?? ''}
                    disabled={busy}
                    onBusy={setUploading}
                    onChange={(url) => {
                      updateField('videoUrl', url);
                      setErrors((prev) => ({ ...prev, videoUrl: undefined }));
                      setMobile(false);
                    }}
                  />
                  <BannerFile
                    slot="MOBILE_VIDEO"
                    label={msg('Mobile video')}
                    url={values.mobileVideoUrl ?? ''}
                    disabled={busy}
                    onBusy={setUploading}
                    onChange={(url) => {
                      updateField('mobileVideoUrl', url);
                      setMobile(true);
                    }}
                  />
                  {errors.videoUrl && (
                    <p
                      role="alert"
                      className="text-sm text-rose-700 sm:col-span-2"
                    >
                      {errors.videoUrl}
                    </p>
                  )}
                  <p className="text-xs text-neutral-600 sm:col-span-2">
                    {msg(
                      'Images serve as posters. Without a mobile video, phones show the poster.',
                    )}
                  </p>
                </div>
              )}
              <h3 className="text-sm font-semibold">
                {values.videoMode ? msg('Cover images') : msg('Banner images')}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {(['imageUrl', 'mobileImageUrl'] as const).map((field) => {
                  const phone = field === 'mobileImageUrl';
                  const changeImage = (url: string) => {
                    updateField(field, url);
                    setMobile(phone);
                    setErrors((prev) => ({ ...prev, [field]: undefined }));
                  };
                  return (
                    <div key={field} className="min-w-0">
                      <BannerFile
                        removable={phone}
                        slot="IMAGE"
                        label={
                          phone
                            ? msg('Upload mobile image')
                            : msg('Upload desktop image')
                        }
                        url={values[field]}
                        disabled={busy}
                        onBusy={setUploading}
                        onChange={changeImage}
                      />
                      {errors[field] && (
                        <p role="alert" className="mt-1 text-xs text-rose-700">
                          {errors[field]}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-xs leading-5 text-neutral-600">
                {msg('Leave blank to use the desktop image')}
              </p>
              <details className="text-sm">
                <summary className="cursor-pointer font-medium text-neutral-700 hover:underline">
                  {msg('Use a sample or paste an image link')}
                </summary>
                <div className="mt-3 space-y-3 rounded-lg bg-neutral-50 p-3">
                  <div className="flex flex-wrap gap-1.5">
                    {SAMPLE_IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          updateField('imageUrl', preset.url);
                          setMobile(false);
                        }}
                        className="rounded border border-neutral-300 bg-neutral-50 px-2 py-0.5 text-[11px] text-neutral-700 hover:bg-neutral-100"
                      >
                        {msg('Example:')} {preset.label}
                      </button>
                    ))}
                  </div>
                  {(['imageUrl', 'mobileImageUrl'] as const).map((field) => (
                    <label key={field} className="block">
                      {field === 'imageUrl'
                        ? msg('Desktop image URL *')
                        : msg('Mobile image URL (optional)')}
                      <input
                        type="text"
                        disabled={busy}
                        name={field}
                        value={values[field]}
                        onChange={(e) => {
                          updateField(field, e.target.value);
                          setMobile(field === 'mobileImageUrl');
                        }}
                        className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-3 py-2"
                      />
                    </label>
                  ))}
                </div>
              </details>
            </section>
            {/* Live banner preview */}
            <div className="min-w-0 rounded-xl bg-neutral-100 p-3 sm:p-4 lg:sticky lg:top-0 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-start">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-neutral-600">
                <h3 className="text-sm font-semibold text-neutral-900">
                  {msg('Banner preview')}
                </h3>
                <div className="flex rounded-lg bg-neutral-200/70 p-1">
                  {[false, true].map((mode) => (
                    <button
                      type="button"
                      key={String(mode)}
                      aria-pressed={mobile === mode}
                      onClick={() => setMobile(mode)}
                      className="flex min-h-8 items-center gap-1.5 rounded-md px-2 aria-pressed:bg-white aria-pressed:text-black aria-pressed:shadow-sm"
                    >
                      {mode ? <Smartphone size={15} /> : <Monitor size={15} />}
                      {mode ? msg('Phone preview') : msg('Desktop preview')}
                    </button>
                  ))}
                </div>
              </div>
              <div
                className={
                  'relative mx-auto flex items-end overflow-hidden rounded-lg bg-neutral-900 ' +
                  (mobile
                    ? 'aspect-[9/16] w-[min(100%,26dvh,260px)]'
                    : 'aspect-[16/10] min-h-48 w-full')
                }
              >
                {previewVideo ? (
                  <video
                    key={previewVideo}
                    src={previewVideo}
                    muted
                    playsInline
                    controls
                    poster={canPreviewImage ? trimmedImageUrl : undefined}
                    className="absolute inset-0 size-full object-cover"
                  />
                ) : canPreviewImage ? (
                  <img
                    src={trimmedImageUrl}
                    alt={values.title || msg('Preview banner')}
                    onError={() => setFailedPreviewUrl(trimmedImageUrl)}
                    className="absolute inset-0 h-full w-full object-cover object-[50%_12%] opacity-70"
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
                <div
                  className={
                    'pointer-events-none relative z-10 w-full bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 ' +
                    (previewVideo ? 'mb-12' : '')
                  }
                >
                  <p className="line-clamp-2 break-words text-base font-semibold text-white">
                    {values.title.trim() || msg('Promotion title')}
                  </p>
                  {values.subtitle.trim() && (
                    <p className="mt-0.5 line-clamp-2 break-words text-xs text-neutral-200">
                      {values.subtitle.trim()}
                    </p>
                  )}
                  <span className="mt-2 inline-block max-w-full truncate rounded-full bg-white px-3 py-1 text-xs text-black">
                    {values.ctaLabel || msg('Explore now')}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-4 border-t border-neutral-200 pt-5 sm:grid-cols-2">
              <h3 className="font-semibold sm:col-span-2">
                {msg('Text on the banner')}
              </h3>
              <div className="sm:col-span-2">
                <label
                  htmlFor="banner-title"
                  className="block text-sm font-medium text-neutral-800"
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
                  className="mt-1.5 min-w-0 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-rose-600">{errors.title}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="banner-subtitle"
                  className="block text-sm font-medium text-neutral-800"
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
                  className="mt-1.5 min-w-0 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
                {errors.subtitle && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.subtitle}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="banner-link-url"
                  className="block text-sm font-medium text-neutral-800"
                >
                  {msg('Destination link *')}
                </label>
                <select
                  id="banner-link-url"
                  value={customLink ? 'custom' : 'products'}
                  onChange={(e) => {
                    const custom = e.target.value === 'custom';
                    setCustomLink(custom);
                    if (!custom) setOtherAddress(values.linkUrl);
                    updateField('linkUrl', custom ? otherAddress : '/products');
                    setErrors((prev) => ({ ...prev, linkUrl: undefined }));
                  }}
                  className="mt-1.5 min-h-10 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900"
                >
                  <option value="products">{msg('All products')}</option>
                  <option value="custom">{msg('Another page')}</option>
                </select>
                {customLink && (
                  <input
                    aria-label={msg('Page address')}
                    name="linkUrl"
                    type="text"
                    value={values.linkUrl}
                    onChange={(e) => updateField('linkUrl', e.target.value)}
                    placeholder={msg('Paste a link or enter a page address')}
                    className="mt-1.5 min-w-0 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                  />
                )}
                {errors.linkUrl && (
                  <p className="mt-1 text-xs text-rose-600">{errors.linkUrl}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="banner-cta-label"
                  className="block text-sm font-medium text-neutral-800"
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
                  className="mt-1.5 min-w-0 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
                {errors.ctaLabel && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.ctaLabel}
                  </p>
                )}
              </div>

              <h3 className="border-t border-neutral-200 pt-5 font-semibold sm:col-span-2">
                {msg('Display schedule')}
              </h3>
              <div className="flex items-center gap-3 sm:col-span-2">
                <div className="w-36 shrink-0">
                  <label
                    htmlFor="banner-display-order"
                    className="block text-sm font-medium text-neutral-800"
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
                    onChange={(e) =>
                      updateField('displayOrder', e.target.value)
                    }
                    className="mt-1.5 min-w-0 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                  />
                  {errors.displayOrder && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.displayOrder}
                    </p>
                  )}
                </div>
                <p className="text-xs leading-5 text-neutral-600">
                  {msg('Lower numbers appear first. Start at 0.')}
                </p>
              </div>
              <div>
                <label
                  htmlFor="banner-starts-at"
                  className="block text-sm font-medium text-neutral-800"
                >
                  {msg('Start time *')}
                </label>
                <input
                  id="banner-starts-at"
                  name="startsAt"
                  type="datetime-local"
                  value={values.startsAtLocal}
                  onChange={(e) => updateField('startsAtLocal', e.target.value)}
                  className="mt-1.5 min-w-0 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="banner-ends-at"
                  className="block text-sm font-medium text-neutral-800"
                >
                  {msg('End time *')}
                </label>
                <input
                  id="banner-ends-at"
                  name="endsAt"
                  type="datetime-local"
                  value={values.endsAtLocal}
                  onChange={(e) => updateField('endsAtLocal', e.target.value)}
                  className="mt-1.5 min-w-0 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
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
          </div>
          {serverError && (
            <p
              role="alert"
              className="bg-rose-50 px-4 py-2 text-sm text-rose-700"
            >
              {serverError}
            </p>
          )}
          <div className="flex items-center justify-end gap-3 border-t border-neutral-200 px-4 py-3 sm:px-6">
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
              disabled={busy}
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
