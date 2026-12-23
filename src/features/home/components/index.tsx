import { msg } from '../../../shared/i18n/language.ts';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { StorefrontLayout } from '../../../shared/layouts/StorefrontLayout';
import { HomePromoBannerCarousel } from '../../banner';
import {
  ProductCard,
  useCatalogProducts,
  useCategoryTree,
} from '../../catalog';

/**
 * Monochrome Atelier Lookbook Home Page implementing US-06 (public catalog showcase).
 */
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
      className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-neutral-900 px-5 py-3 text-center text-sm whitespace-nowrap text-white shadow-lg"
    >
      {msg('Signed out successfully.')}
    </p>
  ) : null;
}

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

  return (
    <StorefrontLayout>
      <LogoutNotice />
      <HomePromoBannerCarousel />

      <h1 className="sr-only">{msg('Atelier fashion')}</h1>
      {(categories.length > 0 || categoryError) && (
        <section
          aria-label={msg('Category')}
          className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-10"
        >
          {categoryError && (
            <p role="alert" className="mb-4 text-sm">
              {msg('Could not load categories.')}{' '}
              <button
                type="button"
                onClick={() => reloadCategories()}
                className="underline underline-offset-4"
              >
                {msg('Retry')}
              </button>
            </p>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:gap-4">
            {categories.slice(0, 8).map((cat) => (
              <div
                key={cat.id}
                className="rounded-md border border-[#eaeaea] bg-stone-50 max-sm:last:odd:col-span-2 px-3 py-2 sm:p-4"
              >
                <Link
                  to={`/categories/${encodeURIComponent(cat.slug)}`}
                  className="group flex min-h-9 items-center justify-between gap-2 hover:underline"
                >
                  <span className="text-xs font-semibold tracking-wider text-black uppercase">
                    {cat.name}
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-[#71717a] transition group-hover:translate-x-1"
                  />
                </Link>
                {cat.children.length > 0 && (
                  <ul className="flex flex-wrap gap-x-3 gap-y-1">
                    {cat.children.map((child) => (
                      <li key={child.id}>
                        <Link
                          className="inline-block py-1 text-xs text-neutral-600 underline-offset-4 hover:underline"
                          to={`/categories/${encodeURIComponent(child.slug)}`}
                        >
                          {child.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Featured Active Products Grid */}
      <section className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-10">
        <div className="mb-6 flex items-end justify-between border-b border-[#eaeaea] pb-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
              {msg('Atelier / Collection')}
            </p>
            <h2 className="mt-1 text-2xl font-medium tracking-tight text-black">
              {msg('New arrivals')}
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-black uppercase hover:underline"
          >
            <span>{msg('View all')}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="animate-pulse border border-[#eaeaea] bg-white p-3"
              >
                <div className="aspect-3/4 bg-[#eeeeee]" />
                <div className="mt-3 h-4 w-3/4 bg-[#eeeeee]" />
                <div className="mt-2 h-4 w-1/3 bg-[#eeeeee]" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-md border border-rose-200 bg-rose-50 p-8 text-center">
            <p className="text-sm text-rose-800">
              {msg('Could not connect to the server.')}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-md border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{msg('Retry')}</span>
            </button>
          </div>
        ) : featuredProducts.length === 0 ? (
          <div className="rounded-md border border-dashed border-[#cfc4c5] bg-white p-10 text-center text-xs text-[#71717a]">
            {msg('No products available here yet.')}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      <section className="relative isolate mx-auto mt-12 flex min-h-80 max-w-[1440px] flex-col items-start justify-end gap-5 overflow-hidden bg-stone-900 px-6 py-10 text-white sm:justify-center lg:min-h-96 lg:px-16">
        <img
          src="/images/atelier-polo.webp"
          alt=""
          loading="lazy"
          className="absolute inset-0 -z-20 size-full object-cover object-[72%_center] sm:object-center"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 to-transparent sm:bg-gradient-to-r sm:from-black/45 sm:to-transparent" />
        <span className="text-xs tracking-[0.22em] uppercase">
          {msg('Atelier Maison')}
        </span>
        <h2 className="max-w-xs text-3xl leading-tight tracking-tight sm:max-w-sm sm:text-4xl">
          {msg('Everyday minimalism')}
        </h2>
        <Link
          to="/products"
          className="inline-flex min-h-11 items-center gap-3 border-b text-sm"
        >
          {msg('Explore the collection')} <ArrowRight size={16} />
        </Link>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pt-16 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-md border border-[#eaeaea] bg-white p-6">
            <Sparkles className="h-5 w-5 text-black" />
            <h3 className="mt-3 text-sm font-semibold text-black">
              {msg('Selected fabrics')}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#71717a]">
              {msg('Breathable fabrics that hold their shape.')}
            </p>
          </div>
          <div className="rounded-md border border-[#eaeaea] bg-white p-6">
            <Truck className="h-5 w-5 text-black" />
            <h3 className="mt-3 text-sm font-semibold text-black">
              {msg('Fast nationwide shipping')}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#71717a]">
              {msg('Carefully packed to protect every garment.')}
            </p>
          </div>
          <div className="rounded-md border border-[#eaeaea] bg-white p-6">
            <ShieldCheck className="h-5 w-5 text-black" />
            <h3 className="mt-3 text-sm font-semibold text-black">
              {msg('14-day returns')}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#71717a]">
              {msg('Request an exchange or refund.')}
            </p>
          </div>
        </div>
      </section>
    </StorefrontLayout>
  );
};

export default Home;
