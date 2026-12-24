import { msg } from '../../../shared/i18n/language.ts';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { StorefrontLayout } from '../../../shared/layouts/StorefrontLayout';
import { HomePromoBannerCarousel } from '../../banner';
import {
  ProductCard,
  ProductCardSkeleton,
  useCatalogProducts,
  useCategoryTree,
  type CategoryTreeNode,
} from '../../catalog';
import { ProductImage } from '../../../shared/components/ProductImage';

const GRID_CLASS = 'grid grid-cols-2 gap-x-3 gap-y-8 lg:gap-x-5 lg:gap-y-12';
/** With fewer products than this, a lead product would leave the grid empty. */
const MIN_LEAD_PRODUCTS = 5;

/** Confirms the sign-out that led here; disappears by itself. */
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
      className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xs bg-ink px-5 py-3 text-center text-sm whitespace-nowrap text-white shadow-[0_16px_48px_rgb(36_18_26/0.16)]"
    >
      {msg('Signed out successfully.')}
    </p>
  ) : null;
}

/** Top-level category as a large word, with its subcategories listed below. */
function CategoryColumn({ category }: { category: CategoryTreeNode }) {
  return (
    <div className="min-w-0">
      <h3>
        <Link
          to={`/categories/${encodeURIComponent(category.slug)}`}
          className={`block pb-3 font-[450] font-stretch-expanded wrap-break-word hover:text-wine lg:pb-5 ${
            category.name.length <= 6
              ? '-ml-[0.05em] text-[clamp(88px,12.5vw,180px)] leading-[1.12] tracking-[-0.05em]'
              : 'text-[clamp(32px,3.4vw,48px)] leading-tight tracking-[-0.03em]'
          }`}
        >
          {category.name}
        </Link>
      </h3>
      <ul className="border-t border-ink">
        {category.children.map((child) => (
          <li key={child.id} className="border-b border-line">
            <Link
              className="flex min-h-21 items-center justify-between gap-5 py-2 text-2xl leading-tight font-[450] tracking-[-0.02em] font-stretch-expanded hover:text-wine lg:min-h-24 lg:text-[clamp(24px,2.36vw,34px)]"
              to={`/categories/${encodeURIComponent(child.slug)}`}
            >
              {child.name}
              {child.imageUrl && (
                <ProductImage
                  src={child.imageUrl}
                  alt=""
                  loading="lazy"
                  className="h-16 w-13 shrink-0 bg-mist object-cover lg:h-20 lg:w-16"
                />
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Storefront home page: promotions, new arrivals, the polo feature, categories
 * and service notes (US-06).
 *
 * @returns {React.JSX.Element} Page inside the storefront layout.
 */
const Home = () => {
  const {
    data: categories = [],
    isError: categoryError,
    refetch: reloadCategories,
  } = useCategoryTree();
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

  const featuredProducts = productPage?.items ?? [];

  const hasLead = featuredProducts.length >= MIN_LEAD_PRODUCTS;
  const lead = hasLead ? featuredProducts[0] : null;
  const besideLead = hasLead ? featuredProducts.slice(1, 5) : featuredProducts;
  const belowLead = hasLead ? featuredProducts.slice(5) : [];
  const shownCategories = categories.slice(0, 8);

  const arrivalsHeading = (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-5 pb-6 lg:px-10 lg:pb-10">
      <h2 className="type-h1">{msg('New arrivals')}</h2>
      <Link to="/products" className="btn btn-text px-0">
        {msg('View all')}
      </Link>
    </div>
  );

  return (
    <StorefrontLayout>
      <LogoutNotice />
      <HomePromoBannerCarousel />

      <h1 className="sr-only">{msg('Atelier fashion')}</h1>

      <section
        aria-label={msg('New arrivals')}
        className="mx-auto mt-14 max-w-[1440px] lg:mt-24"
      >
        {lead ? (
          <>
            <div className="lg:grid lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
              {arrivalsHeading}
              <div className="mb-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mb-0">
                <ProductCard product={lead} featured />
              </div>
              <div
                className={`${GRID_CLASS} px-5 sm:max-lg:grid-cols-4 lg:px-10`}
              >
                {besideLead.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
            {belowLead.length > 0 && (
              <div
                className={`${GRID_CLASS} mt-8 px-5 sm:grid-cols-3 lg:mt-14 lg:px-10 ${
                  belowLead.length % 2 === 1 ? 'max-sm:*:first:col-span-2' : ''
                }`}
              >
                {belowLead.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            {arrivalsHeading}
            <div className="px-5 lg:px-10">
              {isLoading ? (
                <div className={`${GRID_CLASS} lg:grid-cols-4`}>
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <ProductCardSkeleton key={idx} />
                  ))}
                </div>
              ) : isError ? (
                <div className="flex flex-col items-start gap-5">
                  <p role="alert" className="notice w-full text-danger">
                    {msg('Could not connect to the server.')}
                  </p>
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="btn btn-outline"
                  >
                    {msg('Retry')}
                  </button>
                </div>
              ) : featuredProducts.length === 0 ? (
                <p className="border-t border-line pt-6 text-ink-soft">
                  {msg('No products available here yet.')}
                </p>
              ) : (
                <div className={`${GRID_CLASS} lg:grid-cols-4`}>
                  {besideLead.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>

      <section className="relative isolate mt-18 overflow-hidden bg-ink text-white lg:mt-28">
        <img
          src="/images/atelier-polo.webp"
          alt=""
          loading="lazy"
          className="aspect-390/360 w-full object-cover object-[82%_50%] lg:aspect-auto lg:h-[clamp(440px,38.9vw,640px)] lg:object-[100%_60%]"
        />
        <div className="lg:absolute lg:inset-0">
          <div className="page-frame flex h-full flex-col items-start justify-center gap-7 pt-8 pb-10 lg:py-0 [&_:focus-visible]:outline-white">
            <h2 className="type-h1 max-w-[12em] lg:max-w-[9em]">
              {msg('Everyday minimalism')}
            </h2>
            <Link
              to="/products"
              className="btn bg-white text-ink hover:bg-mist"
            >
              {msg('Explore the collection')}
            </Link>
          </div>
        </div>
      </section>

      {(categories.length > 0 || categoryError) && (
        <section
          aria-label={msg('Category')}
          className="page-frame mt-18 lg:mt-28"
        >
          <h2 className="sr-only">{msg('Category')}</h2>
          {categoryError && (
            <div className="flex flex-col items-start gap-5">
              <p role="alert" className="notice w-full text-danger">
                {msg('Could not load categories.')}
              </p>
              <button
                type="button"
                onClick={() => reloadCategories()}
                className="btn btn-outline"
              >
                {msg('Retry')}
              </button>
            </div>
          )}
          <div
            className={`grid gap-x-10 gap-y-14 xl:gap-x-20 ${
              shownCategories.length % 3 === 0
                ? 'md:grid-cols-3'
                : 'md:grid-cols-2'
            }`}
          >
            {shownCategories.map((cat) => (
              <CategoryColumn key={cat.id} category={cat} />
            ))}
          </div>
        </section>
      )}

      <section className="page-frame mt-18 grid gap-x-10 gap-y-8 md:grid-cols-3 lg:mt-28 xl:gap-x-20">
        <div>
          <h3 className="type-h3">{msg('Fabrics that keep their shape')}</h3>
          <p className="mt-2 max-w-md text-ink-soft">
            {msg('Breathable fabrics that hold their shape.')}
          </p>
        </div>
        <div>
          <h3 className="type-h3">{msg('Delivery across the country')}</h3>
          <p className="mt-2 max-w-md text-ink-soft">
            {msg('Carefully packed to protect every garment.')}
          </p>
        </div>
        <div>
          <h3 className="type-h3">{msg('Returns within 14 days')}</h3>
          <p className="mt-2 max-w-md text-ink-soft">
            {msg('Request an exchange or refund.')}
          </p>
        </div>
      </section>
    </StorefrontLayout>
  );
};

export default Home;
