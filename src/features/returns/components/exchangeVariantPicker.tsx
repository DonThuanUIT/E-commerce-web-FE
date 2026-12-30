import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { formatVND } from '../../../shared/utils/formatters';
import { useCatalogProducts } from '../../catalog';
import type {
  OrderItemSummary,
  OrderPricing,
} from '../../order/types/orderType';
import { productService } from '../../product/services/productService';
import type { ProductVariantDetail } from '../../product/types/product';
import { computeExchangeFinancialEstimate } from '../utils/returnValidation';

interface ExchangeVariantPickerProps {
  orderItem: OrderItemSummary;
  pricing: OrderPricing;
  selectedVariantId: string;
  onSelectVariant: (variant: ProductVariantDetail, productName: string) => void;
  onClose: () => void;
}

export const ExchangeVariantPicker: React.FC<ExchangeVariantPickerProps> = ({
  orderItem,
  pricing,
  selectedVariantId,
  onSelectVariant,
  onClose,
}) => {
  const [searchKeyword, setSearchKeyword] = useState(orderItem.productName);
  const [keyword, setKeyword] = useState(orderItem.productName);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setKeyword(searchKeyword.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchKeyword]);

  const {
    data: productPage,
    isLoading: loadingProducts,
    isError: productsFailed,
    refetch: reloadProducts,
  } = useCatalogProducts(undefined, {
    page: 0,
    size: 8,
    inStock: true,
    keyword: keyword || undefined,
  });
  const products = productPage?.items ?? [];

  // Preselects the bought product, because its name can also match other products.
  const activeSlug =
    selectedSlug ??
    (products.find((p) => p.name === orderItem.productName) ?? products[0])
      ?.slug ??
    null;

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
      ) : products.length === 0 ? (
        <div className="px-3.5 pb-3">
          <p className="shop-sub">{msg('No matching products.')}</p>
          {/* The order keeps the name at purchase, which may have changed since. */}
          {keyword && (
            <button
              type="button"
              onClick={() => setSearchKeyword('')}
              className="shop-link"
            >
              {msg('All products')}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 px-3.5 pb-3">
            {products.map((prod) => {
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
                  const { refundAmount, surchargeAmount } =
                    computeExchangeFinancialEstimate(
                      [
                        {
                          quantity: 1,
                          originalUnitPrice: orderItem.unitPrice,
                          exchangeUnitPrice: variant.price,
                        },
                      ],
                      pricing,
                    );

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
                            {surchargeAmount > 0
                              ? msg(
                                  ' (+{0} surcharge)',
                                  formatVND(surchargeAmount),
                                )
                              : refundAmount > 0
                                ? msg(' (Refund {0})', formatVND(refundAmount))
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
