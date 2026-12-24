import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Minus, Plus, Star } from 'lucide-react';
import { StatusMark } from '../../../shared/components/statusMark';
import { sortBySize } from '../../../shared/utils/sizeOrder';
import type { ProductDetail, ProductVariantDetail } from '../types/product';
import { useCart } from '../../cart';
import { SizeRecommendationModal } from '../../measurements';
import { describeShippingFee, useStoreSettings } from '../../systemSettings';
import { useProductWishlistStatus } from '../../wishlist';
import {
  colorOf,
  matchVariants,
  sizeOf,
  variantLabel,
} from '../utils/variantSelection';
import { ChestTape } from './chestTape';
import { SizeGuideModal } from './SizeGuideModal';

interface VariantSelectorProps {
  product: ProductDetail;
  onAddToCart?: (variant: ProductVariantDetail, quantity: number) => void;
  /**
   * Element pinned to the bottom of the screen on phones. The price and the
   * add button are drawn there, and the in-page add button is hidden below lg.
   */
  barSlot?: HTMLElement | null;
}

/** With more sizes than this the buttons wrap and no longer follow the tape. */
const MAX_SIZES_IN_ROW = 5;

/**
 * Currency formatter for Vietnamese Dong (VND) adhering to project specifications.
 */
function formatVND(amount: number): string {
  return new Intl.NumberFormat(uiLocale, {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
}

/**
 * Name, price, variant choice and purchase actions of a product (US-09).
 *
 * Stock is availableStock = onHand - reserved; sizes sold out in the chosen
 * color cannot be selected.
 *
 * @param {VariantSelectorProps} props - Product, callback and the phone buy bar.
 * @returns {React.JSX.Element} Purchase column of the product page.
 */
export const VariantSelector: React.FC<VariantSelectorProps> = ({
  product,
  onAddToCart,
  barSlot,
}) => {
  // 1. Extract unique colors and sizes from variants
  const colorOptions = useMemo(() => {
    const map = new Map<string, { value: string; colorHex: string | null }>();
    product.variants.forEach((v) => {
      const colorAttr = colorOf(v);
      if (colorAttr && !map.has(colorAttr.value)) {
        map.set(colorAttr.value, {
          value: colorAttr.value,
          colorHex: colorAttr.colorHex,
        });
      }
    });
    return Array.from(map.values());
  }, [product.variants]);

  const sizeOptions = useMemo(() => {
    const set = new Set<string>();
    product.variants.forEach((v) => {
      const sizeAttr = sizeOf(v);
      if (sizeAttr) set.add(sizeAttr.value);
    });
    return sortBySize(Array.from(set), (size) => size);
  }, [product.variants]);

  // Initial selections: Pick first available in-stock variant or default
  const defaultVariant =
    product.variants.find((v) => v.inStock && v.availableStock > 0) ||
    product.variants[0];

  const initialColor =
    (defaultVariant && colorOf(defaultVariant)?.value) ||
    colorOptions[0]?.value ||
    '';

  const initialSize =
    (defaultVariant && sizeOf(defaultVariant)?.value) || sizeOptions[0] || '';

  const navigate = useNavigate();
  const [selectedColor, setSelectedColor] = useState<string>(initialColor);
  const [selectedSize, setSelectedSize] = useState<string>(initialSize);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    null,
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isSizeRecommendationOpen, setIsSizeRecommendationOpen] =
    useState(false);
  const [addFeedback, setAddFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [wishlistFeedback, setWishlistFeedback] = useState<string | null>(null);

  const { addItem, isAdding } = useCart();
  const { data: storeSettings } = useStoreSettings();
  const { isWishlisted, toggleWishlist, isAuthenticated, isToggling } =
    useProductWishlistStatus(product.id);

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) {
      setWishlistFeedback(msg('Sign in to save favorites.'));
      setTimeout(() => setWishlistFeedback(null), 4000);
      return;
    }
    try {
      await toggleWishlist();
      setWishlistFeedback(
        isWishlisted
          ? msg('Removed from wishlist.')
          : msg('Added to wishlist.'),
      );
      setTimeout(() => setWishlistFeedback(null), 3000);
    } catch {
      setWishlistFeedback(msg('Could not update wishlist.'));
      setTimeout(() => setWishlistFeedback(null), 3000);
    }
  };

  /** Stock of a size in the selected color; the best-stocked variant when there are several. */
  const stockOfSize = (size: string): number =>
    Math.max(
      0,
      ...matchVariants(product.variants, selectedColor, size)
        .filter((v) => sizeOf(v))
        .map((v) => v.availableStock),
    );

  // 2. Identify the active variant matching selected color & size
  const matchingVariants = matchVariants(
    product.variants,
    selectedColor,
    selectedSize,
  );
  const activeVariant =
    matchingVariants.find((v) => v.id === selectedVariantId) ??
    matchingVariants.find((v) => v.availableStock > 0) ??
    matchingVariants[0];

  // Pricing calculations
  const currentPrice = activeVariant ? activeVariant.price : product.basePrice;
  const comparePrice = activeVariant?.compareAtPrice;
  const isOutOfStock = !activeVariant || activeVariant.availableStock <= 0;
  const maxSelectableQuantity = activeVariant
    ? Math.min(99, Math.max(1, activeVariant.availableStock))
    : 1;
  const clampedQuantity = Math.min(quantity, maxSelectableQuantity);

  const selectionLabel = [
    attributeLabel(selectedColor),
    selectedSize && `${msg('Size')} ${selectedSize}`,
    activeVariant && matchingVariants.length > 1 && variantLabel(activeVariant),
  ]
    .filter(Boolean)
    .join(' - ');

  // Handle Add to Cart / Buy Now
  const handleAddToCart = async (redirectToCheckout = false) => {
    if (isOutOfStock || !activeVariant || isAdding) return;
    setAddFeedback(null);

    try {
      await addItem({
        variantId: activeVariant.id,
        quantity: clampedQuantity,
      });
      if (onAddToCart) {
        onAddToCart(activeVariant, clampedQuantity);
      }
      if (redirectToCheckout) {
        navigate('/checkout');
        return;
      }
      setAddFeedback({
        type: 'success',
        message: msg(
          'Added {0} × "{1}"{2} to cart.',
          clampedQuantity,
          product.name,
          selectionLabel ? ' (' + selectionLabel + ')' : '',
        ),
      });
    } catch (err) {
      setAddFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : msg('Could not add to cart. Try again.'),
      });
    }
  };

  const wishlistLabel = isWishlisted
    ? msg('Remove from favorites')
    : msg('Save to wishlist');

  const addFeedbackAlert = addFeedback && (
    <p
      role={addFeedback.type === 'success' ? 'status' : 'alert'}
      className={`flex flex-wrap items-center gap-x-3 text-sm leading-5 font-medium ${
        addFeedback.type === 'success' ? 'text-ok' : 'text-danger'
      }`}
    >
      <span className="min-w-0 py-1 wrap-anywhere">{addFeedback.message}</span>
      {addFeedback.type === 'success' && (
        <Link
          to="/cart"
          className="inline-flex min-h-11 items-center text-ink underline underline-offset-4 hover:text-wine"
        >
          {msg('View cart')}
        </Link>
      )}
    </p>
  );

  return (
    <div>
      {/* 1. Header Information: Title, Price & Social Proof */}
      <h1 className="type-h1 max-w-[520px] wrap-break-word">{product.name}</h1>

      <div className="flex flex-wrap items-center gap-x-3 pt-1 text-sm text-ink-soft">
        {product.reviewCount > 0 && (
          <span className="inline-flex items-center gap-1 font-semibold text-ink">
            <Star aria-hidden="true" className="size-3.5 fill-wine text-wine" />
            {product.avgRating.toFixed(1)}
          </span>
        )}
        <Link
          to="#reviews"
          className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wine"
        >
          {product.reviewCount > 0
            ? msg('{0} reviews', product.reviewCount)
            : msg('No reviews yet')}
        </Link>
        {product.soldCount > 0 && (
          <span>{msg('{0} sold', product.soldCount)}</span>
        )}
      </div>

      <div className="flex min-h-13 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="text-xl leading-7 font-[550]">
            {formatVND(currentPrice)}
          </span>
          {comparePrice && comparePrice > currentPrice && (
            <>
              <s className="text-ink-soft">{formatVND(comparePrice)}</s>
              <span className="text-sm font-medium text-wine">
                {msg('Save {0}', formatVND(comparePrice - currentPrice))}
              </span>
            </>
          )}
        </p>

        {/* Wishlist Button */}
        <button
          type="button"
          disabled={isToggling}
          onClick={handleToggleWishlist}
          title={wishlistLabel}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium hover:text-wine disabled:cursor-wait disabled:opacity-60"
        >
          <Heart
            aria-hidden="true"
            strokeWidth={1.6}
            className={`size-5.5 ${isWishlisted ? 'fill-wine text-wine' : ''}`}
          />
          {isWishlisted ? msg('Saved to favorites') : msg('Save to favorites')}
        </button>
      </div>

      {wishlistFeedback && (
        <p role="status" className="notice mb-3">
          {wishlistFeedback}
          {!isAuthenticated && (
            <>
              {' '}
              <Link
                to="/auth/login"
                className="font-semibold underline underline-offset-4 hover:text-wine"
              >
                {msg('Sign in now')}
              </Link>
            </>
          )}
        </p>
      )}

      {/* 2. Color Palette Selector */}
      {colorOptions.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line pt-3">
          <p>
            <span className="font-semibold">{msg('Color')}:</span>{' '}
            {attributeLabel(selectedColor)}
          </p>
          <div
            role="group"
            aria-label={msg('Color')}
            className="-mx-1 flex flex-wrap gap-1"
          >
            {colorOptions.map((opt) => {
              const isSelected = selectedColor === opt.value;
              const colorName = attributeLabel(opt.value);
              return opt.colorHex ? (
                <button
                  key={opt.value}
                  type="button"
                  title={colorName}
                  aria-label={colorName}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedColor(opt.value)}
                  className={`size-11 cursor-pointer border p-1 ${
                    isSelected
                      ? 'border-ink'
                      : 'border-transparent hover:border-line-muted'
                  }`}
                >
                  <span
                    className="block size-full border border-ink/30"
                    style={{ backgroundColor: opt.colorHex }}
                  />
                </button>
              ) : (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedColor(opt.value)}
                  className={`min-h-11 cursor-pointer border px-3.5 text-[15px] font-medium ${
                    isSelected
                      ? 'border-wine bg-wine text-white'
                      : 'border-field hover:bg-mist-light'
                  }`}
                >
                  {colorName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Size Selector with Real-time Stock Calculation & Disabling */}
      {sizeOptions.length > 0 && (
        <div className="pt-1">
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <p>
              <span className="font-semibold">{msg('Size')}:</span>{' '}
              {selectedSize}
            </p>
            <button
              type="button"
              onClick={() => setIsSizeGuideOpen(true)}
              className="btn btn-text px-0 text-sm font-medium"
            >
              {msg('Size & Fit Guide')}
            </button>
          </div>

          <ChestTape
            sizeChartId={product.sizeChartId}
            sizes={sizeOptions}
            selectedSize={selectedSize}
          />

          <div
            role="group"
            aria-label={msg('Size')}
            className="grid pt-px pl-px"
            style={{
              gridTemplateColumns: `repeat(${Math.min(sizeOptions.length, MAX_SIZES_IN_ROW)}, minmax(0, 1fr))`,
            }}
          >
            {sizeOptions.map((size) => {
              const isSelected = selectedSize === size;
              const stock = stockOfSize(size);
              const isSizeOutOfStock = stock <= 0;
              const isLowStock = stock > 0 && stock <= 5;

              return (
                <button
                  key={size}
                  type="button"
                  disabled={isSizeOutOfStock}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedSize(size)}
                  title={
                    isSizeOutOfStock
                      ? msg(
                          'Size {0} in {1} is currently out of stock',
                          size,
                          attributeLabel(selectedColor),
                        )
                      : msg('Size {0}: {1} in stock', size, stock)
                  }
                  className={`-mt-px -ml-px flex min-h-15 min-w-0 flex-col items-center justify-center border px-1 leading-5.5 font-semibold transition-colors ${
                    isSizeOutOfStock
                      ? 'cursor-not-allowed border-field bg-white text-ink-soft'
                      : isSelected
                        ? 'relative cursor-pointer border-wine bg-wine text-white'
                        : 'cursor-pointer border-field bg-white hover:bg-mist-light'
                  } ${isSelected && isSizeOutOfStock ? 'relative border-wine' : ''}`}
                >
                  <span
                    className={
                      isSizeOutOfStock ? 'font-medium line-through' : ''
                    }
                  >
                    {size}
                  </span>

                  {isSizeOutOfStock && (
                    <span className="text-[13px] leading-4.5 font-medium">
                      {msg('Sold Out')}
                    </span>
                  )}

                  {!isSizeOutOfStock && isLowStock && (
                    <span className="text-[13px] leading-4.5 font-medium">
                      {msg('{0} left', stock)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsSizeRecommendationOpen(true)}
            className="btn btn-text mt-1 px-0 text-sm font-medium"
          >
            {msg('Suggest a size')}
          </button>
        </div>
      )}

      {/* Variants that color and size do not tell apart */}
      {matchingVariants.length > 1 && (
        <fieldset className="mt-2 border-t border-line pt-3">
          <legend className="sr-only">{msg('Variant')}</legend>
          <p aria-hidden="true" className="pb-2 font-semibold">
            {msg('Variant')}
          </p>
          <div className="flex flex-wrap gap-2">
            {matchingVariants.map((v) => {
              const isSelected = v.id === activeVariant?.id;
              const isSoldOut = v.availableStock <= 0;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={isSoldOut}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedVariantId(v.id)}
                  className={`min-h-11 cursor-pointer border px-3.5 text-[15px] font-medium wrap-anywhere transition-colors disabled:cursor-not-allowed disabled:border-field disabled:bg-white disabled:text-ink-soft ${
                    isSelected
                      ? 'border-wine bg-wine text-white'
                      : 'border-field bg-white hover:bg-mist-light'
                  }`}
                >
                  {variantLabel(v)}
                  {isSoldOut && ' (' + msg('Sold Out') + ')'}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Stock Status Notification for Active Variant */}
      {activeVariant && (
        <div className="pt-2">
          {activeVariant.availableStock > 0 ? (
            <StatusMark tone="ok">
              {msg('In stock, {0} left', activeVariant.availableStock)}
            </StatusMark>
          ) : (
            <p className="text-sm font-medium text-danger">
              {msg(
                'This variant is currently out of stock. Please select an alternate colorway or sizing.',
              )}
            </p>
          )}
        </div>
      )}

      {/* 4. Action Buttons (Quantity, Add to Cart & Buy Now) */}
      <div
        className={`grid items-center gap-3 pt-4 ${
          barSlot
            ? 'grid-cols-[minmax(0,1fr)_140px] lg:grid-cols-[140px_minmax(0,1fr)]'
            : 'grid-cols-[140px_minmax(0,1fr)]'
        }`}
      >
        {barSlot && (
          <span aria-hidden="true" className="font-semibold lg:hidden">
            {msg('Quantity')}
          </span>
        )}
        <div
          role="group"
          aria-label={msg('Quantity')}
          className="grid min-h-13 grid-cols-[44px_minmax(0,1fr)_44px] items-stretch rounded-xs border border-field text-center font-semibold"
        >
          <button
            type="button"
            disabled={isOutOfStock || clampedQuantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            aria-label={msg('Decrease quantity')}
            className="flex cursor-pointer items-center justify-center hover:bg-mist-light disabled:cursor-not-allowed disabled:bg-transparent disabled:text-line-muted"
          >
            <Minus aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </button>
          <span aria-live="polite" className="self-center">
            {isOutOfStock ? 0 : clampedQuantity}
          </span>
          <button
            type="button"
            disabled={isOutOfStock || clampedQuantity >= maxSelectableQuantity}
            onClick={() =>
              setQuantity((q) => Math.min(maxSelectableQuantity, q + 1))
            }
            aria-label={msg('Increase quantity')}
            className="flex cursor-pointer items-center justify-center hover:bg-mist-light disabled:cursor-not-allowed disabled:bg-transparent disabled:text-line-muted"
          >
            <Plus aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </button>
        </div>

        <button
          type="button"
          disabled={isOutOfStock || isAdding}
          onClick={() => handleAddToCart(false)}
          className={`btn btn-primary px-3 ${barSlot ? 'max-lg:hidden' : ''}`}
        >
          {isOutOfStock
            ? msg('Sold Out')
            : isAdding
              ? msg('Adding to cart…')
              : msg(
                  'Add to cart: {0}',
                  formatVND(currentPrice * clampedQuantity),
                )}
        </button>

        {/* Buy Now CTA */}
        <button
          type="button"
          disabled={isOutOfStock || isAdding}
          onClick={() => handleAddToCart(true)}
          className="btn btn-outline col-span-2"
        >
          {msg('Buy now')}
        </button>
      </div>

      {addFeedbackAlert && (
        <div className={`pt-2 ${barSlot ? 'max-lg:hidden' : ''}`}>
          {addFeedbackAlert}
        </div>
      )}

      {barSlot &&
        createPortal(
          <div className="border-t border-line bg-white px-5 pt-2.5 pb-3.5">
            {addFeedbackAlert && (
              <div className="pb-1.5">{addFeedbackAlert}</div>
            )}
            <div className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] items-center gap-4">
              <p className="text-sm leading-5">
                <span className="block text-base leading-5.5 font-semibold whitespace-nowrap">
                  {formatVND(currentPrice * clampedQuantity)}
                </span>
                <span className="line-clamp-1 text-ink-soft">
                  {selectionLabel}
                </span>
              </p>
              <button
                type="button"
                disabled={isOutOfStock || isAdding}
                onClick={() => handleAddToCart(false)}
                className="btn btn-primary px-3"
              >
                {isOutOfStock
                  ? msg('Sold Out')
                  : isAdding
                    ? msg('Adding to cart…')
                    : msg('Add to cart')}
              </button>
            </div>
          </div>,
          barSlot,
        )}

      {/* 5. Shipping and return policy from the store settings, and the SKU */}
      {(storeSettings || activeVariant) && (
        <dl className="mt-5 border-t border-line text-sm leading-5 *:grid *:grid-cols-[84px_minmax(0,1fr)] *:gap-3 *:border-b *:border-line *:py-2.5 [&_dt]:text-ink-soft">
          {storeSettings && (
            <>
              <div>
                <dt>{msg('Delivery')}</dt>
                <dd>{describeShippingFee(storeSettings)}</dd>
              </div>
              <div>
                <dt>{msg('Exchanges and refunds')}</dt>
                <dd>
                  {msg(
                    'Returns accepted within {0} days of delivery.',
                    storeSettings.returnWindowDays,
                  )}
                </dd>
              </div>
            </>
          )}
          {activeVariant && (
            <div>
              <dt>{msg('SKU code')}</dt>
              <dd className="type-num text-[15px] wrap-anywhere">
                {activeVariant.sku}
              </dd>
            </div>
          )}
        </dl>
      )}

      {/* 6. Size & Fit Guide Modal (US-09 / US-32) */}
      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
        productName={product.name}
        sizeChartId={product.sizeChartId}
        selectedSize={selectedSize}
      />

      {/* 7. Size recommendation from body measurements (US-10) */}
      {isSizeRecommendationOpen && (
        <SizeRecommendationModal
          productId={product.id}
          productName={product.name}
          sizes={sizeOptions}
          isSizeInStock={(size) => stockOfSize(size) > 0}
          onApply={(size) => {
            setSelectedSize(size);
            setIsSizeRecommendationOpen(false);
          }}
          onClose={() => setIsSizeRecommendationOpen(false)}
        />
      )}
    </div>
  );
};
