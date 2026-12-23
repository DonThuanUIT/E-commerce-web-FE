import { msg } from '../../../shared/i18n/language.ts';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { ProductDetail } from '../../product/types/product';
import { useCatalogProducts } from '../hooks/useCatalog';
import { ProductCard } from './ProductCard';

const MAX_PRODUCTS = 4;

/** Other in-stock products of the same category. Shows nothing when there are none. */
export function RelatedProducts({ product }: { product: ProductDetail }) {
  const { category } = product;
  // One extra, because the category also returns the product being viewed.
  const { data } = useCatalogProducts(category.slug, {
    size: MAX_PRODUCTS + 1,
    inStock: true,
  });
  const related = (data?.items ?? [])
    .filter((item) => item.id !== product.id)
    .slice(0, MAX_PRODUCTS);

  if (related.length === 0) return null;

  return (
    <section
      aria-labelledby="related-products"
      className="mt-20 border-t border-neutral-200 pt-12"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pb-6">
        <h2
          id="related-products"
          className="text-xl font-bold tracking-tight text-neutral-900"
        >
          {msg('More in this category')}
        </h2>
        <Link
          to={`/categories/${category.slug}`}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-neutral-900 hover:underline"
        >
          {msg('View all')} {category.name}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {related.map((item) => (
          <ProductCard key={item.id} product={item} />
        ))}
      </div>
    </section>
  );
}
