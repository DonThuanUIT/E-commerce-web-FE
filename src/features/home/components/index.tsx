import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Reveal } from '../../../shared/components/Reveal';
import { msg } from '../../../shared/i18n/language.ts';
import { StorefrontLayout } from '../../../shared/layouts/StorefrontLayout';
import {
  HomeEditorialBanners,
  HomePromoBannerCarousel,
  isSafeBannerImageUrl,
  isSafeBannerLinkUrl,
  useActiveBanners,
} from '../../banner';
import { ProductCard, useCatalogProducts } from '../../catalog';
import { ProductGridSkeleton } from '../../catalog/components/productGridSkeleton';
import { CategoryTiles } from './categoryTiles';

function LogoutNotice() {
  const [visible, setVisible] = useState(() => {
    try {
      return sessionStorage.getItem('customer-logout-notice') === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (!visible) return;
    sessionStorage.removeItem('customer-logout-notice');
    const timer = window.setTimeout(() => setVisible(false), 4500);
    return () => window.clearTimeout(timer);
  }, [visible]);
  return visible ? (
    <p
      role="status"
      className="fixed bottom-6 left-1/2 z-50 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 bg-ink px-6 py-[15px] text-white"
    >
      {msg('Signed out successfully.')}
    </p>
  ) : null;
}

/** Storefront home page: promotions, categories, newest products (US-06). */
const Home = () => {
  const {
    data: banners = [],
    isLoading: bannersLoading,
    isError: bannersError,
  } = useActiveBanners();
  const {
    data: productPage,
    isLoading,
    isError,
    refetch,
  } = useCatalogProducts(undefined, {
    page: 0,
    size: 8,
    sort: 'createdAt,desc',
  });

  const visibleBanners = bannersError
    ? []
    : banners.filter(
        (banner) =>
          isSafeBannerImageUrl(banner.imageUrl, true) &&
          isSafeBannerLinkUrl(banner.linkUrl),
      );
  const heroBanners = visibleBanners.filter(
    (banner) => banner.placement !== 'FEED_BANNER',
  );
  const editorialBanners = visibleBanners.filter(
    (banner) => banner.placement === 'FEED_BANNER',
  );
  const featuredProducts = productPage?.items ?? [];

  return (
    <StorefrontLayout header={heroBanners.length > 0 ? 'overlay' : 'default'}>
      <main>
        <LogoutNotice />
        <h1 className="sr-only">{msg('Atelier fashion')}</h1>
        {bannersLoading ? (
          // Header plus this block is as tall as the banner, so nothing jumps.
          <div
            aria-hidden="true"
            className="shop-skeleton h-[calc(clamp(460px,84svh,620px)-3.5rem)] sm:h-[calc(clamp(460px,84svh,720px)-3.5rem)] desk:h-[calc(clamp(480px,84svh,810px)-4.5rem)]"
          />
        ) : (
          <HomePromoBannerCarousel banners={heroBanners} />
        )}

        <Reveal>
          <CategoryTiles />
        </Reveal>

        <Reveal>
          <section
            aria-labelledby="home-new"
            className="shop-wrap py-14 sm:py-18 desk:py-22"
          >
            <div className="flex items-center justify-between gap-4 pb-[19px]">
              <h2 id="home-new" className="shop-h2">
                {msg('New arrivals')}
              </h2>
              <Link
                to="/products"
                className="shop-link justify-end text-[15px] leading-[22px]"
              >
                {msg('View all')}
              </Link>
            </div>

            {isLoading ? (
              <ProductGridSkeleton count={4} />
            ) : isError ? (
              <div role="alert" className="border-t border-line pt-6">
                <p>{msg('Could not connect to the server.')}</p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="shop-btn shop-btn-outline mt-5"
                >
                  {msg('Retry')}
                </button>
              </div>
            ) : featuredProducts.length === 0 ? (
              <p className="border-t border-line pt-6">
                {msg('No products available here yet.')}
              </p>
            ) : (
              <div className="shop-grid">
                {featuredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </section>
        </Reveal>

        {editorialBanners.length > 0 ? (
          <HomeEditorialBanners banners={editorialBanners} />
        ) : (
          <EverydayBand />
        )}

        <Reveal>
          <section aria-label={msg('Services')} className="bg-ground">
            <div className="shop-wrap grid gap-6 py-10 sm:grid-cols-3 desk:gap-10 desk:py-12">
              <div>
                <h3 className="shop-h3">
                  {msg('Fabrics that keep their shape')}
                </h3>
                <p className="shop-sub mt-1.5 sm:max-w-[340px]">
                  {msg('Breathable fabrics that hold their shape.')}
                </p>
              </div>
              <div>
                <h3 className="shop-h3">{msg('Nationwide delivery')}</h3>
                <p className="shop-sub mt-1.5 sm:max-w-[340px]">
                  {msg('Carefully packed to protect every garment.')}
                </p>
              </div>
              <div>
                <h3 className="shop-h3">{msg('Returns within 14 days')}</h3>
                <p className="shop-sub mt-1.5 sm:max-w-[340px]">
                  {msg('Request an exchange or refund.')}
                </p>
              </div>
            </div>
          </section>
        </Reveal>
      </main>
    </StorefrontLayout>
  );
};

/** Two photos side by side; phones only show the first, which carries the text. */
function EverydayBand() {
  return (
    <section
      data-header-photo
      className="relative grid h-[520px] bg-ground text-white sm:h-[600px] sm:grid-cols-2 desk:h-[760px]"
    >
      <div className="relative min-h-0 min-w-0">
        <img
          src="/images/home-everyday-men.webp"
          alt=""
          loading="lazy"
          className="size-full object-cover object-[50%_22%]"
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.66),rgb(0_0_0/0.56)_150px,rgb(0_0_0/0.26)_230px,transparent_320px)] sm:bg-[linear-gradient(to_top,rgb(0_0_0/0.66),rgb(0_0_0/0.56)_260px,rgb(0_0_0/0.3)_360px,rgb(0_0_0/0.1)_470px,transparent_580px)]" />
      </div>
      <img
        src="/images/home-everyday-women.webp"
        alt=""
        loading="lazy"
        className="hidden size-full min-h-0 min-w-0 object-cover object-[50%_16%] sm:block"
      />
      <div className="absolute inset-x-0 bottom-0">
        <div className="shop-wrap pb-8 sm:pb-12 desk:pb-18">
          <h2 className="text-[28px] leading-9 font-medium text-balance sm:max-w-[min(480px,calc(50vw-32px))] sm:text-[40px] sm:leading-12">
            {msg('Everyday minimalism')}
          </h2>
          <Link
            to="/products"
            className="shop-btn mt-5 border-white bg-white text-ink hover:bg-ground focus-visible:outline-white sm:mt-7"
          >
            {msg('Explore the collection')}
          </Link>
        </div>
      </div>
    </section>
  );
}

export default Home;
