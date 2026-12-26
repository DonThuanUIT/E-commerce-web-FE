import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { categoryLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { formatVND } from '../../../shared/utils/formatters';
import { useCategoryTree } from '../../catalog/hooks/useCatalog';
import type { ProductDetail } from '../types/product';

const CRUMB =
  'inline-flex min-h-11 min-w-11 items-center underline-offset-4 hover:text-ink hover:underline';

/** Breadcrumb, name, price and rating at the top of the purchase panel. */
export function ProductHeading({
  product,
  price,
  comparePrice,
}: {
  product: ProductDetail;
  price: number;
  comparePrice: number | null | undefined;
}) {
  const { category } = product;
  const { data: categories = [] } = useCategoryTree();
  const parent = categories.find((top) =>
    top.children.some((child) => child.id === category.id),
  );
  const isReduced = Boolean(comparePrice && comparePrice > price);

  return (
    <>
      <nav
        aria-label={msg('Breadcrumb')}
        className="shop-sub mb-1 flex flex-wrap items-center gap-x-3 sm:-mt-3"
      >
        <Link to="/" className={CRUMB}>
          {msg('Home')}
        </Link>
        {parent && (
          <>
            <span aria-hidden="true">/</span>
            <Link
              to={`/categories/${parent.slug}`}
              className={`${CRUMB} -mx-3.5 px-3.5`}
            >
              {categoryLabel(parent.name)}
            </Link>
          </>
        )}
        <span aria-hidden="true">/</span>
        <Link to={`/categories/${category.slug}`} className={CRUMB}>
          {categoryLabel(category.name)}
        </Link>
      </nav>

      <h1 className="text-xl leading-7 font-medium wrap-anywhere sm:text-[22px] sm:leading-[30px]">
        {product.name}
      </h1>

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4">
        <p
          className={`shop-price text-[28px] leading-[34px] sm:text-[32px] sm:leading-[38px] ${
            isReduced ? 'text-alert' : ''
          }`}
        >
          {formatVND(price)}
        </p>
        <div className="flex items-center gap-1.5 text-sm leading-5">
          {product.reviewCount > 0 && (
            <>
              <Star className="size-4 fill-current" aria-hidden />
              <b className="font-semibold">{product.avgRating.toFixed(1)}</b>
            </>
          )}
          <Link to="#reviews" className="shop-link">
            {product.reviewCount > 0
              ? msg('{0} reviews', product.reviewCount)
              : msg('No reviews yet')}
          </Link>
          {product.soldCount > 0 && (
            <span className="pl-1.5 text-ink-soft">
              {msg('{0} sold', product.soldCount)}
            </span>
          )}
        </div>
      </div>
      {isReduced && comparePrice && (
        <p className="flex flex-wrap items-baseline gap-x-3 text-sm leading-5">
          <s className="shop-price text-base leading-5 text-ink-soft">
            {formatVND(comparePrice)}
          </s>
          <span className="text-alert">
            {msg('You save {0}', formatVND(comparePrice - price))}
          </span>
        </p>
      )}
    </>
  );
}
