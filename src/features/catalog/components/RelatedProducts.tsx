import { msg } from '../../../shared/i18n/language.ts';
import { Link } from 'react-router-dom';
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
    <section aria-labelledby="related-products" className="mt-18 lg:mt-28">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 pb-6 lg:pb-8">
        <h2 id="related-products" className="type-h2">
          {msg('More in this category')}
        </h2>
        <Link to={`/categories/${category.slug}`} className="btn btn-text px-0">
          {msg('View all')} {category.name}
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-9 lg:grid-cols-4 lg:gap-x-5">
        {related.map((item) => (
          <ProductCard key={item.id} product={item} />
        ))}
      </div>
    </section>
  );
}
