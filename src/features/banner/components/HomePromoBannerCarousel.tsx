import { msg } from '../../../shared/i18n/language.ts';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useActiveBanners } from '../hooks/useActiveBanners';
import {
  isExternalBannerUrl,
  isSafeBannerImageUrl,
  isSafeBannerLinkUrl,
} from '../utils/bannerHelpers';

/**
 * Rotating promotions at the top of the home page: photo on one side, text and
 * controls on the other. Rotation stops while the visitor points at or focuses it.
 *
 * @returns {React.JSX.Element | null} Carousel, or nothing while banners load,
 * when loading fails, or when none can be shown.
 */
export function HomePromoBannerCarousel() {
  const { data: banners = [], isLoading, isError } = useActiveBanners();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const visibleBanners = banners.filter(
    (banner) =>
      isSafeBannerImageUrl(banner.imageUrl, true) &&
      isSafeBannerLinkUrl(banner.linkUrl),
  );

  useEffect(() => {
    if (visibleBanners.length <= 1 || isPaused) {
      return;
    }
    const intervalId = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % visibleBanners.length);
    }, 6000);
    return () => window.clearInterval(intervalId);
  }, [visibleBanners.length, isPaused]);

  if (isLoading || isError || visibleBanners.length === 0) {
    return null;
  }

  const safeIndex = activeIndex % visibleBanners.length;
  const activeBanner = visibleBanners[safeIndex];
  const ctaText = activeBanner.ctaLabel?.trim() || msg('Explore now');
  const hasMultiple = visibleBanners.length > 1;
  const safeMobileSrc =
    activeBanner.mobileImageUrl &&
    isSafeBannerImageUrl(activeBanner.mobileImageUrl, false)
      ? activeBanner.mobileImageUrl
      : undefined;

  const ctaClassName = 'btn btn-primary w-fit';

  return (
    <section
      aria-label={msg('Homepage promotions')}
      data-testid="home-promo-banner-carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div className="mx-auto grid max-w-[1440px] lg:min-h-[clamp(480px,42vw,600px)] lg:grid-cols-[7fr_5fr]">
        <picture className="relative block aspect-4/3 overflow-hidden bg-mist sm:aspect-2/1 lg:aspect-auto">
          {safeMobileSrc && (
            <source media="(max-width: 639px)" srcSet={safeMobileSrc} />
          )}
          <img
            src={activeBanner.imageUrl}
            alt={activeBanner.title}
            className="absolute inset-0 size-full object-cover object-center"
          />
        </picture>

        <div className="flex min-w-0 flex-col justify-between gap-8 px-5 pt-6 lg:px-10 lg:pt-14 lg:pb-2 xl:pl-16">
          <div className="lg:my-auto">
            <h2 className="type-display wrap-break-word">
              {activeBanner.title}
            </h2>

            {activeBanner.subtitle && (
              <p className="mt-4 max-w-[520px] text-ink-mid lg:mt-6 lg:text-lg lg:leading-7">
                {activeBanner.subtitle}
              </p>
            )}

            <div className="mt-7 lg:mt-9">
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
            </div>
          </div>

          {hasMultiple && (
            <div className="flex items-center justify-between gap-4 border-t border-line pt-1">
              <div
                className="-ml-1 flex items-center"
                role="tablist"
                aria-label={msg('Promotional banners')}
              >
                {visibleBanners.map((banner, idx) => (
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
                    onClick={() => setActiveIndex(idx)}
                    className="group flex h-11 w-11 cursor-pointer items-center px-1"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-[3px] w-full transition-colors ${
                        idx === safeIndex
                          ? 'bg-wine'
                          : 'bg-line group-hover:bg-field'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <div className="-mr-3 flex items-center">
                <button
                  type="button"
                  aria-label={msg('Previous banner')}
                  onClick={() =>
                    setActiveIndex(
                      (safeIndex - 1 + visibleBanners.length) %
                        visibleBanners.length,
                    )
                  }
                  className="btn-icon"
                >
                  <ChevronLeft
                    aria-hidden="true"
                    className="size-5.5"
                    strokeWidth={1.6}
                  />
                </button>
                <button
                  type="button"
                  aria-label={msg('Next banner')}
                  onClick={() =>
                    setActiveIndex((safeIndex + 1) % visibleBanners.length)
                  }
                  className="btn-icon"
                >
                  <ChevronRight
                    aria-hidden="true"
                    className="size-5.5"
                    strokeWidth={1.6}
                  />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
