import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { localizeApiError } from '../../../shared/api/localizeApiError';
import { RelatedProducts } from '../../../features/catalog';
import { useProductDetail } from '../../../features/product/hooks/useProductDetail';
import { ImageGallery } from '../../../features/product/components/ImageGallery';
import { VariantSelector } from '../../../features/product/components/VariantSelector';
import {
  ProductReviews,
  ProductText,
} from '../../../features/product/components/ProductAccordion';
import { StorefrontLayout } from '../../../shared/layouts/StorefrontLayout';

/** One product: photos, purchase panel, reviews and related products (US-09). */
export const ProductDetailPage: React.FC = () => {
  const location = useLocation();
  const { slug } = useParams<{ slug: string }>();

  // If no slug param is present in URL, default to our active seeded product
  const targetSlug = slug || 'ao-polo-the-thao-nam-phoi-vien';
  const {
    data: product,
    isLoading,
    isError,
    error,
    refetch,
  } = useProductDetail(targetSlug);

  const showReviews = location.hash === '#reviews';

  if (isLoading) {
    return (
      <StorefrontLayout>
        <main
          aria-busy="true"
          aria-label={msg('Loading…')}
          className={`${FRAME} pb-14`}
        >
          <div aria-hidden="true" className={COLUMNS}>
            <div className="grid gap-1 desk:grid-cols-2">
              <div className="shop-skeleton aspect-3/4" />
              <div className="shop-skeleton aspect-3/4 max-sm:hidden" />
              <div className="shop-skeleton aspect-3/4 max-desk:hidden" />
              <div className="shop-skeleton aspect-3/4 max-desk:hidden" />
            </div>
            <div className="max-sm:px-4 max-sm:pt-5">
              <div className="shop-skeleton h-4 w-[45%]" />
              <div className="shop-skeleton mt-5 h-7 w-4/5" />
              <div className="shop-skeleton mt-3 h-9 w-2/5" />
              <div className="shop-skeleton mt-10 h-11 w-22" />
              <div className="shop-skeleton mt-10 h-12" />
              <div className="shop-skeleton mt-14 h-13 rounded-full" />
              <div className="shop-skeleton mt-3 h-13 rounded-full" />
              <div className="shop-skeleton mt-6 h-30" />
            </div>
          </div>
        </main>
      </StorefrontLayout>
    );
  }

  if (isError || !product) {
    const productNotFound =
      !error || (error instanceof ApiRequestError && error.status === 404);

    return (
      <StorefrontLayout>
        <main className="shop-wrap shop-page">
          <h1 className="shop-h1 shop-title">
            {productNotFound
              ? msg('Product Not Found')
              : msg('Failed to load product details')}
          </h1>
          <p className="pt-6 sm:pt-8">
            {error
              ? localizeApiError(
                  error,
                  msg(
                    'The piece you are looking for does not exist or has been retired from the collection.',
                  ),
                )
              : msg(
                  'The piece you are looking for does not exist or has been retired from the collection.',
                )}
          </p>
          <div className="flex flex-wrap gap-3 pt-6">
            <Link to="/products" className="shop-btn">
              {msg('Back to list')}
            </Link>
            <button
              type="button"
              onClick={() => refetch()}
              className="shop-btn shop-btn-outline"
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
      {/* On phones every part is an item of this column, in the order they set. */}
      <main className={`${FRAME} max-sm:flex max-sm:flex-col`}>
        {/* Keyed so another product starts with its own selection. */}
        <div key={product.id} className={`${COLUMNS} max-sm:contents`}>
          <ImageGallery images={product.images} productName={product.name} />
          <VariantSelector product={product} />
          <div className="min-w-0 max-sm:contents sm:col-start-1 sm:row-start-2">
            {(product.description || product.material) && (
              <ProductText product={product} />
            )}
            <ProductReviews
              key={location.key}
              product={product}
              showReviews={showReviews}
            />
          </div>
        </div>

        <div className="pb-4 max-sm:order-4 max-sm:px-4 sm:pb-18 desk:pb-22">
          <RelatedProducts product={product} />
        </div>
      </main>
    </StorefrontLayout>
  );
};

const FRAME = 'shop-wrap max-sm:px-0 sm:pt-4 desk:pt-6';
const COLUMNS =
  'sm:grid sm:grid-cols-[minmax(0,1fr)_312px] sm:grid-rows-[auto_1fr] sm:items-start sm:gap-x-8 desk:grid-cols-[minmax(0,1fr)_380px] desk:gap-x-14';

export default ProductDetailPage;
