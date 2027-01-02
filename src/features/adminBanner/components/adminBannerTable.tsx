import { msg } from '../../../shared/i18n/language.ts';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pencil,
  Power,
  Trash2,
} from 'lucide-react';
import type { AdminBanner } from '../../banner/types/bannerType';
import {
  formatBannerDateTime,
  getBannerDisplayStatusMeta,
  isExternalBannerUrl,
  isSafeBannerImageUrl,
  isSafeBannerLinkUrl,
} from '../../banner/utils/bannerHelpers';

interface AdminBannerTableProps {
  banners: AdminBanner[];
  isLoading: boolean;
  isError: boolean;
  canWrite: boolean;
  page: number;
  totalPages: number;
  totalElements: number;
  togglingBannerId?: string | null;
  deletingBannerId?: string | null;
  onRetry: () => void;
  onEdit: (banner: AdminBanner) => void;
  onToggleActive: (banner: AdminBanner) => void;
  onDelete: (banner: AdminBanner) => void;
  onPageChange: (nextPage: number) => void;
}

export function AdminBannerTable({
  banners,
  isLoading,
  isError,
  canWrite,
  page,
  totalPages,
  totalElements,
  togglingBannerId,
  deletingBannerId,
  onRetry,
  onEdit,
  onToggleActive,
  onDelete,
  onPageChange,
}: AdminBannerTableProps) {
  if (isLoading && banners.length === 0) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500">
        {msg('Loading banners...')}
      </div>
    );
  }

  if (isError && banners.length === 0) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center">
        <p className="text-sm text-rose-700">
          {msg('Could not load homepage banners.')}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-md border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
        >
          {msg('Retry')}
        </button>
      </div>
    );
  }

  if (banners.length === 0) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center">
        <p className="text-sm font-medium text-neutral-800">
          {msg('No banners match these filters.')}
        </p>
        <p className="mt-1 text-xs text-neutral-500">
          {msg('Change the status filter or create a new promotional banner.')}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-neutral-200 text-left text-sm">
          <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
            <tr>
              <th className="px-3 py-3">{msg('Banner')}</th>
              <th className="px-3 py-3">{msg('Link & button')}</th>
              <th className="px-3 py-3">{msg('Display period')}</th>
              <th className="whitespace-nowrap px-3 py-3 text-center">
                {msg('Position')}
              </th>
              <th className="whitespace-nowrap px-3 py-3">{msg('Status')}</th>
              {canWrite && (
                <th className="whitespace-nowrap px-3 py-3 text-right">
                  {msg('Actions')}
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {banners.map((banner) => {
              const statusMeta = getBannerDisplayStatusMeta(
                banner.displayStatus,
              );
              const isToggling = togglingBannerId === banner.id;

              return (
                <tr
                  key={banner.id}
                  data-testid={`admin-banner-row-${banner.id}`}
                  className="transition-colors hover:bg-neutral-50/70"
                >
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-20 shrink-0 overflow-hidden rounded border border-neutral-200 bg-neutral-100">
                        {isSafeBannerImageUrl(banner.imageUrl, true) ? (
                          <img
                            src={banner.imageUrl}
                            alt={banner.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-neutral-400">
                            {msg('No preview')}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 max-w-[210px]">
                        <p className="truncate font-semibold text-neutral-900">
                          {banner.placement === 'FEED_BANNER' ? (
                            <span className="mr-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-medium text-indigo-700">
                              {msg('Vertical feed')}
                            </span>
                          ) : (
                            <span className="mr-1.5 rounded bg-neutral-100 px-1.5 py-0.5 text-xs font-medium text-neutral-700">
                              {msg('Hero')}
                            </span>
                          )}
                          {banner.videoUrl && (
                            <span className="mr-2 rounded bg-neutral-900 px-1.5 py-0.5 text-xs text-white">
                              {msg('Video')}
                            </span>
                          )}
                          {banner.title}
                        </p>
                        {banner.subtitle && (
                          <p className="mt-0.5 truncate text-xs text-neutral-500">
                            {banner.subtitle}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3">
                    <div className="max-w-[140px]">
                      {isSafeBannerLinkUrl(banner.linkUrl) ? (
                        <a
                          href={banner.linkUrl}
                          target={
                            isExternalBannerUrl(banner.linkUrl)
                              ? '_blank'
                              : '_self'
                          }
                          rel={
                            isExternalBannerUrl(banner.linkUrl)
                              ? 'noopener noreferrer'
                              : undefined
                          }
                          className="inline-flex max-w-full items-center gap-1 truncate font-mono text-xs text-neutral-700 underline decoration-neutral-300 underline-offset-2 hover:text-neutral-950"
                        >
                          <span className="truncate">
                            {banner.linkUrl === '/products'
                              ? msg('All products')
                              : banner.linkUrl}
                          </span>
                          {isExternalBannerUrl(banner.linkUrl) && (
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          )}
                        </a>
                      ) : (
                        <span className="font-mono text-xs text-neutral-500">
                          {banner.linkUrl}
                        </span>
                      )}
                      {banner.ctaLabel && (
                        <p className="mt-1 truncate text-xs text-neutral-500">
                          {msg('CTA:')} {banner.ctaLabel}
                        </p>
                      )}
                    </div>
                  </td>

                  <td className="px-3 py-3 text-xs text-neutral-700">
                    <div className="whitespace-nowrap">
                      <span className="text-neutral-400">{msg('From:')} </span>
                      <span className="font-mono">
                        {formatBannerDateTime(banner.startsAt)}
                      </span>
                    </div>
                    <div className="mt-1 whitespace-nowrap">
                      <span className="text-neutral-400">{msg('To:')} </span>
                      <span className="font-mono">
                        {formatBannerDateTime(banner.endsAt)}
                      </span>
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-3 py-3 text-center font-mono text-xs font-semibold text-neutral-800">
                    #{banner.displayOrder}
                  </td>

                  <td className="whitespace-nowrap px-3 py-3">
                    <span
                      className={`inline-flex whitespace-nowrap items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                  </td>

                  {canWrite && (
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(banner)}
                          className="inline-flex whitespace-nowrap items-center gap-1 rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>{msg('Edit')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => onToggleActive(banner)}
                          className={`inline-flex whitespace-nowrap items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                            banner.active
                              ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" />
                          <span>
                            {isToggling
                              ? msg('Processing...')
                              : banner.active
                                ? msg('Disable')
                                : msg('Enable')}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={deletingBannerId === banner.id}
                          onClick={() => onDelete(banner)}
                          aria-label={msg('Delete banner {0}', banner.title)}
                          className="inline-flex whitespace-nowrap items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{msg('Delete')}</span>
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-neutral-200 bg-neutral-50 px-4 py-3 text-xs text-neutral-600">
          <span>
            {msg('Page')} {page + 1} / {totalPages} {msg('• Total')}{' '}
            {totalElements} {msg('banner')}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 0}
              onClick={() => onPageChange(page - 1)}
              className="inline-flex items-center gap-1 rounded border border-neutral-300 bg-white px-2.5 py-1 text-neutral-700 hover:bg-neutral-100 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>{msg('Previous')}</span>
            </button>
            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="inline-flex items-center gap-1 rounded border border-neutral-300 bg-white px-2.5 py-1 text-neutral-700 hover:bg-neutral-100 disabled:opacity-40"
            >
              <span>{msg('Next')}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
