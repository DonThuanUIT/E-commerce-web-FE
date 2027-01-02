import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { msg } from '../../../shared/i18n/language.ts';
import type { PublicBanner } from '../types/bannerType';
import {
  isExternalBannerUrl,
  isSafeBannerImageUrl,
} from '../utils/bannerHelpers';
import { BannerPlayback } from './bannerPlayback';

/**
 * Full-bleed vertical editorial banners stacked down the homepage (Uniqlo-style feed).
 * Supports both still images and desktop/mobile background videos managed in `/admin/banners`.
 */
export function HomeEditorialBanners({ banners }: { banners: PublicBanner[] }) {
  const [mobile, setMobile] = useState(
    () => window.matchMedia('(max-width: 639px)').matches,
  );
  const [pausedIds, setPausedIds] = useState<Record<string, boolean>>({});
  const defaultPaused =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    Boolean(
      (navigator as Navigator & { connection?: { saveData?: boolean } })
        .connection?.saveData,
    );

  useEffect(() => {
    const query = window.matchMedia('(max-width: 639px)');
    const change = () => setMobile(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);

  if (banners.length === 0) {
    return null;
  }

  const ctaClassName =
    'shop-btn mt-5 border-white bg-white text-ink hover:bg-ground focus-visible:outline-white sm:mt-7';

  return (
    <div
      aria-label={msg('Editorial banners')}
      data-testid="home-editorial-banners"
      className="flex flex-col gap-4 bg-white sm:gap-6 desk:gap-8"
    >
      {banners.map((banner) => {
        const video = mobile ? banner.mobileVideoUrl : banner.videoUrl;
        const paused = pausedIds[banner.id] ?? defaultPaused;
        const ctaText = banner.ctaLabel?.trim() || msg('Explore now');
        const mobileImageUrl = banner.mobileImageUrl;

        return (
          <section
            key={banner.id}
            data-header-photo
            className="relative flex min-h-[520px] flex-col justify-end bg-ink text-white sm:min-h-[600px] desk:min-h-[760px]"
          >
            <picture>
              {mobileImageUrl &&
                isSafeBannerImageUrl(mobileImageUrl, false) && (
                  <source media="(max-width: 639px)" srcSet={mobileImageUrl} />
                )}
              <img
                src={banner.imageUrl}
                alt={banner.title}
                loading="lazy"
                className="absolute inset-0 size-full object-cover object-[50%_14%]"
              />
            </picture>

            {video && (
              <BannerPlayback
                key={banner.id + '-' + video}
                src={video}
                slides={false}
                hold={false}
                paused={paused}
                toggle={() =>
                  setPausedIds((prev) => ({
                    ...prev,
                    [banner.id]: !(prev[banner.id] ?? defaultPaused),
                  }))
                }
                next={() => undefined}
              />
            )}

            <div className="relative bg-[linear-gradient(to_top,rgb(0_0_0/0.68),rgb(0_0_0/0.54)_calc(100%-140px),transparent)] pt-[140px]">
              <div className="shop-wrap pb-8 sm:pb-12 desk:pb-18">
                <h2 className="max-w-[520px] text-[28px] leading-9 font-medium text-balance wrap-anywhere sm:text-[40px] sm:leading-12">
                  {banner.title}
                </h2>
                {banner.subtitle && (
                  <p className="mt-2 max-w-[480px] sm:mt-3 sm:text-base sm:leading-6">
                    {banner.subtitle}
                  </p>
                )}
                {isExternalBannerUrl(banner.linkUrl) ? (
                  <a
                    href={banner.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={ctaClassName}
                  >
                    {ctaText}
                  </a>
                ) : (
                  <Link to={banner.linkUrl} className={ctaClassName}>
                    {ctaText}
                  </Link>
                )}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
