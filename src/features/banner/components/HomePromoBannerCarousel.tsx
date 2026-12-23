import { msg } from '../../../shared/i18n/language.ts';
import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useActiveBanners } from '../hooks/useActiveBanners';
import {
  isExternalBannerUrl,
  isSafeBannerImageUrl,
  isSafeBannerLinkUrl,
} from '../utils/bannerHelpers';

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

  const ctaContent = (
    <>
      <span>{ctaText}</span>
      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
    </>
  );

  const ctaClassName =
    'group inline-flex w-fit items-center gap-2 rounded-sm bg-white px-6 py-3 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] transition-colors hover:bg-neutral-200';

  return (
    <section
      aria-label={msg('Homepage promotions')}
      data-testid="home-promo-banner-carousel"
      className="border-b border-[#eaeaea] bg-[#141414] text-white"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div className="relative mx-auto max-w-[1440px] overflow-hidden">
        <div className="relative min-h-[260px] sm:min-h-[340px] lg:min-h-[400px]">
          <picture>
            {safeMobileSrc && (
              <source media="(max-width: 639px)" srcSet={safeMobileSrc} />
            )}
            <img
              src={activeBanner.imageUrl}
              alt={activeBanner.title}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          </picture>

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#111111]/90 via-[#111111]/60 to-[#111111]/15"
          />

          <div className="relative z-10 flex min-h-[260px] max-w-2xl flex-col justify-end px-4 py-8 sm:min-h-[340px] sm:px-6 sm:py-10 lg:min-h-[400px] lg:justify-center lg:px-10">
            <div className="inline-flex w-fit items-center gap-2 border border-white/25 bg-black/35 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-neutral-100 backdrop-blur-xs">
              <span>{msg('Featured campaign')}</span>
              {hasMultiple && (
                <span className="text-neutral-300">
                  {String(safeIndex + 1).padStart(2, '0')}/
                  {String(visibleBanners.length).padStart(2, '0')}
                </span>
              )}
            </div>

            <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              {activeBanner.title}
            </h2>

            {activeBanner.subtitle && (
              <p className="mt-3 max-w-xl font-sans text-sm leading-relaxed text-neutral-200 sm:text-base">
                {activeBanner.subtitle}
              </p>
            )}

            <div className="mt-6">
              {isExternalBannerUrl(activeBanner.linkUrl) ? (
                <a
                  href={activeBanner.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="home-promo-banner-cta"
                  className={ctaClassName}
                >
                  {ctaContent}
                </a>
              ) : (
                <Link
                  to={activeBanner.linkUrl}
                  data-testid="home-promo-banner-cta"
                  className={ctaClassName}
                >
                  {ctaContent}
                </Link>
              )}
            </div>
          </div>

          {hasMultiple && (
            <div className="absolute right-4 bottom-4 z-10 flex items-center gap-3 sm:right-6 sm:bottom-6 lg:right-10">
              <div
                className="flex items-center gap-1.5"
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
                    className={`h-1.5 rounded-full transition-all ${
                      idx === safeIndex
                        ? 'w-6 bg-white'
                        : 'w-2 bg-white/45 hover:bg-white/75'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label={msg('Previous banner')}
                  onClick={() =>
                    setActiveIndex(
                      (safeIndex - 1 + visibleBanners.length) %
                        visibleBanners.length,
                    )
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-sm border border-white/30 bg-black/45 text-white transition-colors hover:bg-white hover:text-[#111111]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={msg('Next banner')}
                  onClick={() =>
                    setActiveIndex((safeIndex + 1) % visibleBanners.length)
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-sm border border-white/30 bg-black/45 text-white transition-colors hover:bg-white hover:text-[#111111]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
