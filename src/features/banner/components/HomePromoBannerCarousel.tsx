import { msg } from '../../../shared/i18n/language.ts';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { PublicBanner } from '../types/bannerType';
import {
  isExternalBannerUrl,
  isSafeBannerImageUrl,
} from '../utils/bannerHelpers';

/**
 * Full-bleed home banners. The page passes only banners that are safe to show, because it also
 * decides from them whether the header lies on top of the photo.
 */
export function HomePromoBannerCarousel({
  banners,
}: {
  banners: PublicBanner[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  // The first banner is there from the start; only later ones move in.
  const [moved, setMoved] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (banners.length <= 1 || isPaused) {
      return;
    }
    const intervalId = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % banners.length);
      setMoved(true);
    }, 6000);
    return () => window.clearInterval(intervalId);
  }, [banners.length, isPaused]);

  if (banners.length === 0) {
    return null;
  }

  const show = (index: number) => {
    setActiveIndex((index + banners.length) % banners.length);
    setMoved(true);
  };
  const safeIndex = activeIndex % banners.length;
  const activeBanner = banners[safeIndex];
  const ctaText = activeBanner.ctaLabel?.trim() || msg('Explore now');
  const hasMultiple = banners.length > 1;
  const ctaClassName =
    'shop-btn border-white bg-white text-ink hover:bg-ground focus-visible:outline-white';

  return (
    <section
      aria-label={msg('Homepage promotions')}
      data-testid="home-promo-banner-carousel"
      data-header-photo
      className="relative flex min-h-[clamp(460px,84svh,620px)] flex-col justify-end bg-ink text-white sm:min-h-[clamp(460px,84svh,720px)] desk:min-h-[clamp(480px,84svh,810px)]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      {/* All photos lie on top of each other and fade, so none loads in view. */}
      {banners.map((banner, index) => {
        const active = index === safeIndex;
        const mobileImageUrl = banner.mobileImageUrl;
        return (
          <picture key={banner.id} aria-hidden={!active}>
            {mobileImageUrl && isSafeBannerImageUrl(mobileImageUrl, false) && (
              <source media="(max-width: 639px)" srcSet={mobileImageUrl} />
            )}
            <img
              src={banner.imageUrl}
              alt={active ? banner.title : ''}
              className={`absolute inset-0 size-full object-cover object-[50%_12%] transition-opacity duration-700 ${
                active ? '' : 'opacity-0'
              }`}
            />
          </picture>
        );
      })}
      {/* The white header lies on this part of the photo. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-40 bg-[linear-gradient(rgb(0_0_0/0.42)_56px,transparent)]"
      />

      {/* The shade grows with the text: white stays above 4.5:1 even on a white photo. */}
      <div className="relative bg-[linear-gradient(to_top,rgb(0_0_0/0.68),rgb(0_0_0/0.56)_calc(100%-140px),transparent)] pt-[140px]">
        <div className="shop-wrap pb-8 sm:pb-12">
          <div key={activeBanner.id} className={moved ? 'shop-in' : ''}>
            <h2 className="max-w-[480px] text-[28px] leading-9 font-medium text-balance wrap-anywhere sm:text-[40px] sm:leading-12">
              {activeBanner.title}
            </h2>

            {activeBanner.subtitle && (
              <p className="mt-2 max-w-[460px] sm:mt-3 sm:text-base sm:leading-6">
                {activeBanner.subtitle}
              </p>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:mt-7">
            {isExternalBannerUrl(activeBanner.linkUrl) ? (
              <a
                href={activeBanner.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="home-promo-banner-cta"
                className={ctaClassName}
              >
                {ctaText}
              </a>
            ) : (
              <Link
                to={activeBanner.linkUrl}
                data-testid="home-promo-banner-cta"
                className={ctaClassName}
              >
                {ctaText}
              </Link>
            )}

            {hasMultiple && (
              <div className="-mr-2.5 ml-auto flex items-center">
                <div
                  className="flex flex-wrap sm:mr-3"
                  role="tablist"
                  aria-label={msg('Promotional banners')}
                >
                  {banners.map((banner, idx) => (
                    <button
                      key={banner.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === safeIndex}
                      aria-label={msg(
                        'Select banner {0}: {1}',
                        idx + 1,
                        banner.title,
                      )}
                      onClick={() => show(idx)}
                      className="group flex size-11 cursor-pointer items-center justify-center"
                    >
                      <span
                        className={`w-7 bg-current transition-[height] duration-200 group-hover:opacity-100 sm:w-8 ${
                          idx === safeIndex ? 'h-1' : 'h-0.5 opacity-75'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  aria-label={msg('Previous banner')}
                  onClick={() => show(safeIndex - 1)}
                  className="shop-icon-btn hover:bg-white/20 max-sm:hidden"
                >
                  <ChevronLeft
                    className="size-6"
                    strokeWidth={1.6}
                    aria-hidden
                  />
                </button>
                <button
                  type="button"
                  aria-label={msg('Next banner')}
                  onClick={() => show(safeIndex + 1)}
                  className="shop-icon-btn hover:bg-white/20 max-sm:hidden"
                >
                  <ChevronRight
                    className="size-6"
                    strokeWidth={1.6}
                    aria-hidden
                  />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
