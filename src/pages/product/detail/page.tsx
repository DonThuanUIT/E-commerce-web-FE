import { msg } from '../../../shared/i18n/language.ts';
import React, { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { RelatedProducts } from '../../../features/catalog';
import { useProductDetail } from '../../../features/product/hooks/useProductDetail';
import { ImageGallery } from '../../../features/product/components/ImageGallery';
import { VariantSelector } from '../../../features/product/components/VariantSelector';
import {
  ProductDescription,
  ProductReviews,
} from '../../../features/product/components/ProductAccordion';
import { StorefrontLayout } from '../../../shared/layouts/StorefrontLayout';

const TOP_CLASS =
  'mx-auto grid max-w-[1440px] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:grid-rows-[auto_1fr]';

/**
 * Product page (US-09): photos, purchase column, description, reviews and
 * related products.
 *
 * @returns {React.JSX.Element} Page inside the storefront layout.
 */
export const ProductDetailPage: React.FC = () => {
  const location = useLocation();
  const { slug } = useParams<{ slug: string }>();
  const [barSlot, setBarSlot] = useState<HTMLDivElement | null>(null);

  // If no slug param is present in URL, default to our active seeded product
  const targetSlug = slug || 'ao-polo-the-thao-nam-phoi-vien';
  const {
    data: product,
    isLoading,
    isError,
    error,
    refetch,
  } = useProductDetail(targetSlug);

  // Related products link to this same page, so the browser keeps the old scroll position.
  const showReviews = location.hash === '#reviews';
  useEffect(() => {
    if (!showReviews) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [targetSlug, showReviews]);

  // 1. Loading State (Skeleton)
  if (isLoading) {
    return (
      <StorefrontLayout>
        <div className={`${TOP_CLASS} animate-pulse`}>
          <div className="aspect-4/5 bg-mist lg:aspect-auto lg:h-[min(62.5vw,900px)]" />
          <div className="space-y-6 px-5 pt-8 lg:pr-10 lg:pl-14">
            <div className="h-4 w-40 bg-mist" />
            <div className="h-14 w-3/4 bg-mist" />
            <div className="h-6 w-1/3 bg-mist" />
            <div className="h-24 w-full bg-mist" />
            <div className="h-13 w-full bg-mist" />
            <div className="h-13 w-full bg-mist" />
          </div>
        </div>
      </StorefrontLayout>
    );
  }

  // 2. Error State (e.g. 404 Product Not Found)
  if (isError || !product) {
    return (
      <StorefrontLayout>
        <main className="page-frame py-12 lg:py-20">
          <h1 className="type-h1">{msg('Product Not Found')}</h1>
          <p className="max-w-[520px] pt-3 text-ink-soft">
            {error?.message ||
              msg(
                'The piece you are looking for does not exist or has been retired from the collection.',
              )}
          </p>
          <div className="flex flex-wrap gap-3 pt-7">
            <Link to="/products" className="btn btn-primary">
              {msg('Back to list')}
            </Link>
            <button
              type="button"
              onClick={() => refetch()}
              className="btn btn-outline"
            >
              {msg('Retry')}
            </button>
          </div>
        </main>
      </StorefrontLayout>
    );
  }

  return (
    <StorefrontLayout>
      <main>
        {/* Keyed so another product starts with its own selection */}
        <div key={product.id} className={TOP_CLASS}>
          <ImageGallery images={product.images} productName={product.name} />

          <div className="px-5 lg:row-span-2 lg:pr-10 lg:pl-14">
            <div className="pt-2 lg:sticky lg:top-19 lg:pt-4 lg:pb-8">
              <nav
                aria-label={msg('Breadcrumb')}
                className="flex flex-wrap items-center gap-x-2.5 text-sm text-ink-soft"
              >
                <Link
                  to="/"
                  className="inline-flex min-h-11 items-center text-ink hover:text-wine"
                >
                  {msg('Home')}
                </Link>
                <span aria-hidden="true">/</span>
                <Link
                  to={`/categories/${product.category.slug}`}
                  className="inline-flex min-h-11 items-center text-ink hover:text-wine"
                >
                  {product.category.name}
                </Link>
              </nav>
              <VariantSelector product={product} barSlot={barSlot} />
            </div>
          </div>

          <div className="px-5 pt-14 lg:pt-18 lg:pr-14 lg:pl-10">
            <ProductDescription product={product} />
          </div>
        </div>

        <div className="page-frame">
          <div className="pt-18 lg:pt-28">
            <ProductReviews
              key={location.key}
              product={product}
              showReviews={showReviews}
            />
          </div>
          <RelatedProducts product={product} />
        </div>

        {/* Filled by VariantSelector; leaves with the page before the footer */}
        <div
          ref={setBarSlot}
          className="sticky bottom-0 z-30 mt-18 -mb-20 lg:hidden"
        />
      </main>
    </StorefrontLayout>
  );
};

export default ProductDetailPage;
