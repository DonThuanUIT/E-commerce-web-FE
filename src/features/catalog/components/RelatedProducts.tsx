import { categoryLabel } from '../../../shared/i18n/labels.ts';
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
    <section
      aria-labelledby="related-products"
      className="mt-12 border-t border-line pt-10 sm:mt-16 sm:pt-14 desk:mt-20 desk:pt-16"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 pb-[19px]">
        <h2 id="related-products" className="shop-h2">
          {msg('More in this category')}
        </h2>
        <Link
          to={`/categories/${category.slug}`}
          className="shop-link text-[15px] leading-[22px]"
        >
          {msg('View all')} {categoryLabel(category.name)}
        </Link>
      </div>
      <div className="shop-grid">
        {related.map((item) => (
          <ProductCard key={item.id} product={item} />
        ))}
      </div>
    </section>
  );
}
