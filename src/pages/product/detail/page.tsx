import React, { useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { RelatedProducts } from '../../../features/catalog';
import { useProductDetail } from '../../../features/product/hooks/useProductDetail';
import { ImageGallery } from '../../../features/product/components/ImageGallery';
import { VariantSelector } from '../../../features/product/components/VariantSelector';
import { ProductAccordion } from '../../../features/product/components/ProductAccordion';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { StorefrontLayout } from '../../../shared/layouts/StorefrontLayout';
import { ArrowLeft, RefreshCw } from 'lucide-react';

/**
 * Product Detail Page implementing User Story [US-09].
 *
 * Designed in luxury fashion aesthetic inspired by Figma Atelier lookbook.
 */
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

  // Related products link to this same page, so the browser keeps the old scroll position.
  const showReviews = location.hash === '#reviews';
  useEffect(() => {
    if (!showReviews) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [targetSlug, showReviews]);

  // 1. Loading State (Skeleton)
  if (isLoading) {
    return (
      <StorefrontLayout>
        <div className="mx-auto min-h-screen max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-8">
            <div className="h-4 w-48 rounded bg-neutral-200" />
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
              <div className="grid grid-cols-2 gap-4 lg:col-span-7">
                <div className="aspect-3/4 rounded bg-neutral-200" />
                <div className="aspect-3/4 rounded bg-neutral-200" />
                <div className="aspect-3/4 rounded bg-neutral-200" />
                <div className="aspect-3/4 rounded bg-neutral-200" />
              </div>
              <div className="space-y-6 lg:col-span-5">
                <div className="h-8 w-3/4 rounded bg-neutral-200" />
                <div className="h-6 w-1/4 rounded bg-neutral-200" />
                <div className="h-24 w-full rounded bg-neutral-200" />
                <div className="h-12 w-full rounded bg-neutral-200" />
              </div>
            </div>
          </div>
        </div>
      </StorefrontLayout>
    );
  }

  // 2. Error State (e.g. 404 Product Not Found)
  if (isError || !product) {
    const failed =
      error && !(error instanceof ApiRequestError && error.status === 404);
    return (
      <StorefrontLayout>
        <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
            {failed ? 'Không tải được sản phẩm' : 'Không tìm thấy sản phẩm'}
          </h2>
          <p className="mt-2 text-sm text-neutral-500">
            {failed
              ? error.message
              : 'Sản phẩm này không tồn tại hoặc đã ngừng bán.'}
          </p>
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={() => refetch()}
              className="flex items-center gap-2 rounded-md border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-800 hover:border-neutral-900"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Thử lại</span>
            </button>
            <Link
              to="/products"
              className="flex items-center gap-2 rounded-md bg-neutral-900 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Quay lại danh sách</span>
            </Link>
          </div>
        </div>
      </StorefrontLayout>
    );
  }

  return (
    <StorefrontLayout>
      <div className="bg-white">
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {/* Breadcrumbs */}
          <nav className="mb-6 flex items-center space-x-2 text-xs text-neutral-500">
            <Link to="/" className="transition-colors hover:text-neutral-900">
              Trang chủ
            </Link>
            <span>/</span>
            <Link
              to={`/categories/${product.category.slug}`}
              className="transition-colors hover:text-neutral-900"
            >
              {product.category.name}
            </Link>
            <span>/</span>
            <span className="font-semibold text-neutral-900">
              {product.name}
            </span>
          </nav>

          {/* 2-Column Luxury Split Layout; keyed so another product starts with its own selection */}
          <div
            key={product.id}
            className="grid grid-cols-1 gap-12 lg:grid-cols-12"
          >
            {/* Left Column: Image Gallery (cols 7) */}
            <div className="lg:col-span-7">
              <ImageGallery
                images={product.images}
                productName={product.name}
              />
            </div>

            {/* Right Column: Sticky Variant Selection & Accordion (cols 5) */}
            <div className="space-y-8 lg:col-span-5">
              <div className="sticky top-6 space-y-6">
                <VariantSelector product={product} />
                <ProductAccordion
                  key={location.key}
                  product={product}
                  showReviews={showReviews}
                />
              </div>
            </div>
          </div>

          <RelatedProducts product={product} />
        </main>
      </div>
    </StorefrontLayout>
  );
};

export default ProductDetailPage;
