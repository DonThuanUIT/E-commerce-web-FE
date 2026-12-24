import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import {
  formatVND,
  normalizeSearchText,
} from '../../../shared/utils/formatters';
import { catalogService } from '../../catalog/services/catalogService';
import type { ProductSummary } from '../../catalog/types/catalogType';
import type { OrderItemSummary } from '../../order/types/orderType';
import { productService } from '../../product/services/productService';
import type { ProductVariantDetail } from '../../product/types/product';

interface ExchangeVariantPickerProps {
  orderItem: OrderItemSummary;
  selectedVariantId: string;
  onSelectVariant: (variant: ProductVariantDetail, productName: string) => void;
  onClose: () => void;
}

export const ExchangeVariantPicker: React.FC<ExchangeVariantPickerProps> = ({
  orderItem,
  selectedVariantId,
  onSelectVariant,
  onClose,
}) => {
  const [searchKeyword, setSearchKeyword] = useState(orderItem.productName);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const {
    data: productPage,
    isLoading: loadingProducts,
    isError: productsFailed,
    refetch: reloadProducts,
  } = useQuery({
    queryKey: ['returns', 'exchange-catalog'],
    queryFn: ({ signal }) =>
      catalogService.getProducts({ page: 0, size: 50, inStock: true }, signal),
    staleTime: 1000 * 60 * 5,
  });

  const matchingProducts = useMemo(() => {
    const items = productPage?.items || [];
    const normalizedQuery = normalizeSearchText(searchKeyword.trim());
    if (!normalizedQuery) return items.slice(0, 8);

    const exactOrSub = items.filter((p) =>
      normalizeSearchText(p.name).includes(normalizedQuery),
    );
    if (exactOrSub.length > 0) return exactOrSub.slice(0, 8);

    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    return items
      .filter((p) => {
        const name = normalizeSearchText(p.name);
        return tokens.some((token) => name.includes(token));
      })
      .slice(0, 8);
  }, [productPage, searchKeyword]);

  const activeSlug = selectedSlug || matchingProducts[0]?.slug || null;

  const { data: productDetail, isLoading: loadingDetail } = useQuery({
    queryKey: ['returns', 'exchange-product', activeSlug],
    queryFn: () => productService.getProductBySlug(activeSlug!),
    enabled: Boolean(activeSlug),
    staleTime: 1000 * 60,
  });

  const availableVariants = useMemo(() => {
    if (!productDetail) return [];
    return productDetail.variants.filter(
      (v) => v.isActive && v.availableStock > 0 && v.id !== orderItem.variantId,
    );
  }, [productDetail, orderItem.variantId]);

  return (
    <div className="border border-ink">
      <p className="px-3.5 pt-3 font-medium">
        {msg('Choose another variant of the same product')}
      </p>

      <div className="p-3.5">
        <input
          type="text"
          value={searchKeyword}
          onChange={(e) => {
            setSearchKeyword(e.target.value);
            setSelectedSlug(null);
          }}
          placeholder={msg('Search catalog...')}
          aria-label={msg('Search catalog...')}
          className="shop-input h-11"
        />
      </div>

      {loadingProducts ? (
        <p className="shop-sub px-3.5 pb-3">{msg('Loading products...')}</p>
      ) : productsFailed ? (
        <div role="alert" className="px-3.5 pb-3">
          <p>{msg('Could not load products')}</p>
          <button
            type="button"
            onClick={() => void reloadProducts()}
            className="shop-link"
          >
            {msg('Retry')}
          </button>
        </div>
      ) : matchingProducts.length === 0 ? (
        <p className="shop-sub px-3.5 pb-3">{msg('No matching products.')}</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 px-3.5 pb-3">
            {matchingProducts.map((prod: ProductSummary) => {
              const active = prod.slug === activeSlug;
              return (
                <button
                  key={prod.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedSlug(prod.slug)}
                  className="min-h-11 cursor-pointer border border-field px-3 py-1 text-left text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
                >
                  {prod.name}
                </button>
              );
            })}
          </div>

          {loadingDetail && (
            <p className="shop-sub px-3.5 pb-3">{msg('Loading variants...')}</p>
          )}

          {productDetail && (
            <ul className="max-h-66 overflow-y-auto border-t border-line">
              {availableVariants.length === 0 ? (
                <li className="shop-sub px-3.5 py-3">
                  {msg('No alternative variants available.')}
                </li>
              ) : (
                availableVariants.map((variant) => {
                  const isChosen =
                    selectedVariantId.toLowerCase() ===
                    variant.id.toLowerCase();
                  const attrText = variant.attributes
                    .map(
                      (a) =>
                        `${attributeLabel(a.attributeName)}: ${attributeLabel(a.value)}`,
                    )
                    .join(' / ');
                  const diff = variant.price - orderItem.unitPrice;

                  return (
                    <li key={variant.id} className="border-b border-line">
                      <button
                        type="button"
                        aria-pressed={isChosen}
                        onClick={() =>
                          onSelectVariant(variant, productDetail.name)
                        }
                        className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left hover:bg-ground aria-pressed:bg-ground"
                      >
                        <span className="min-w-0 wrap-anywhere">
                          <span className="block font-medium">
                            {variant.sku}
                          </span>
                          <span className="shop-sub block">
                            {attrText || msg('Standard variant')}{' '}
                            {msg('• Stock:')} {variant.availableStock}
                          </span>
                          <span className="shop-sub block">
                            {formatVND(variant.price)}
                            {diff > 0
                              ? msg(' (+{0} surcharge)', formatVND(diff))
                              : diff < 0
                                ? msg(
                                    ' (Refund {0})',
                                    formatVND(Math.abs(diff)),
                                  )
                                : msg(' (Even exchange)')}
                          </span>
                        </span>
                        {isChosen && (
                          <Check
                            className="size-4 flex-none"
                            strokeWidth={1.6}
                            aria-hidden
                          />
                        )}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          )}
        </>
      )}

      <button type="button" onClick={onClose} className="shop-link px-3.5">
        {msg('Collapse')}
      </button>
    </div>
  );
};
