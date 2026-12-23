import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
  ShoppingBag,
  Truck,
} from 'lucide-react';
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
import { SizeGuideModal } from './SizeGuideModal';

interface VariantSelectorProps {
  product: ProductDetail;
  onAddToCart?: (variant: ProductVariantDetail, quantity: number) => void;
}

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
 * Interactive Variant Selector component implementing User Story [US-09].
 *
 * Provides real-time stock calculation (availableStock = onHand - reserved)
 * and automatically disables out-of-stock combinations matching the Figma Atelier design.
 */
export const VariantSelector: React.FC<VariantSelectorProps> = ({
  product,
  onAddToCart,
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
    return Array.from(set);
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
    selectedSize && `Size ${selectedSize}`,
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

  return (
    <div className="space-y-6">
      {/* 1. Header Information: Collection & Title */}
      <div className="space-y-2 border-b border-neutral-200 pb-5">
        <div className="flex items-center justify-between text-xs tracking-wider text-neutral-500 uppercase">
          <span>{product.category.name}</span>
          {activeVariant && (
            <span className="rounded bg-neutral-100 px-2 py-0.5 text-[11px] font-mono font-medium text-neutral-700">
              SKU: {activeVariant.sku}
            </span>
          )}
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
          {product.name}
        </h1>

        {/* Rating & Social Proof */}
        <div className="flex items-center gap-3 text-xs text-neutral-600">
          {product.reviewCount > 0 && (
            <div className="flex items-center gap-1 font-semibold text-neutral-900">
              <span className="text-amber-500">★</span>
              <span>{product.avgRating.toFixed(1)}</span>
            </div>
          )}
          <Link to="#reviews" className="underline underline-offset-2">
            {product.reviewCount > 0
              ? msg('{0} reviews', product.reviewCount)
              : msg('No reviews yet')}
          </Link>
          {product.soldCount > 0 && (
            <span>{msg('{0} sold', product.soldCount)}</span>
          )}
        </div>

        {/* Price Display */}
        <div className="flex items-baseline gap-3 pt-2">
          <span className="text-2xl font-bold tracking-tight text-neutral-900">
            {formatVND(currentPrice)}
          </span>
          {comparePrice && comparePrice > currentPrice && (
            <>
              <span className="text-base text-neutral-400 line-through">
                {formatVND(comparePrice)}
              </span>
              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                {msg('Save')} {formatVND(comparePrice - currentPrice)}
              </span>
            </>
          )}
        </div>
      </div>

      {/* 2. Color Palette Selector */}
      {colorOptions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold tracking-wider text-neutral-900 uppercase">
              {msg('COLORWAY:')}{' '}
              <span className="font-normal text-neutral-600">
                {attributeLabel(selectedColor)}
              </span>
            </span>
            <span className="text-neutral-400">
              {colorOptions.length} {msg('Options')}
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {colorOptions.map((opt) => {
              const isSelected = selectedColor === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSelectedColor(opt.value)}
                  className={`flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-all ${
                    isSelected
                      ? 'border-neutral-900 bg-neutral-900 text-white shadow-xs'
                      : 'border-neutral-300 bg-white text-neutral-800 hover:border-neutral-400'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-black/20"
                    style={{
                      backgroundColor: opt.colorHex || '#1A1A1A',
                    }}
                  />
                  <span>{attributeLabel(opt.value)}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Size Selector with Real-time Stock Calculation & Disabling */}
      {sizeOptions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold tracking-wider text-neutral-900 uppercase">
              {msg('SELECT SIZE:')}{' '}
              <span className="font-normal text-neutral-600">
                {selectedSize}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setIsSizeGuideOpen(true)}
              className="flex cursor-pointer items-center gap-1 text-neutral-600 underline underline-offset-2 transition-colors hover:text-neutral-900"
            >
              <Ruler className="h-3.5 w-3.5" />
              <span>{msg('Size & Fit Guide')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsSizeRecommendationOpen(true)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-neutral-900 text-sm font-semibold text-neutral-900 transition-colors hover:bg-neutral-100"
          >
            <Ruler aria-hidden className="h-4 w-4" />
            {msg('Size guide')}
          </button>

          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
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
                  onClick={() => setSelectedSize(size)}
                  title={
                    isSizeOutOfStock
                      ? msg(
                          'Size {0} in {1} is currently out of stock',
                          size,
                          attributeLabel(selectedColor),
                        )
                      : msg('Size {0} — {1} pieces in stock', size, stock)
                  }
                  className={`relative flex flex-col items-center justify-center rounded-md border py-3 text-xs font-semibold transition-all ${
                    isSizeOutOfStock
                      ? 'cursor-not-allowed border-dashed border-neutral-300 bg-neutral-100 text-neutral-400 line-through opacity-50'
                      : isSelected
                        ? 'border-neutral-900 bg-neutral-900 text-white shadow-xs'
                        : 'border-neutral-300 bg-white text-neutral-800 hover:border-neutral-900'
                  }`}
                >
                  <span>{size}</span>

                  {/* Out of Stock Label */}
                  {isSizeOutOfStock && (
                    <span className="text-[10px] font-normal not-italic text-rose-500">
                      {msg('Sold Out')}
                    </span>
                  )}

                  {/* Low Stock Badge (Figma "2 left" equivalent) */}
                  {!isSizeOutOfStock && isLowStock && (
                    <span className="absolute -top-2 -right-1 rounded bg-amber-100 px-1.5 py-0.2 text-[9px] font-bold text-amber-800 shadow-xs">
                      {msg('Only')} {stock} {msg('left')}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Variants that color and size do not tell apart */}
      {matchingVariants.length > 1 && (
        <fieldset className="space-y-3">
          <legend className="text-xs font-semibold tracking-wider text-neutral-900 uppercase">
            {msg('Variant')}
          </legend>
          <div className="flex flex-wrap gap-2.5">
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
                  className={`min-h-11 cursor-pointer rounded-md border px-3.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:border-dashed disabled:bg-neutral-100 disabled:text-neutral-500 ${
                    isSelected
                      ? 'border-neutral-900 bg-neutral-900 text-white'
                      : 'border-neutral-300 bg-white text-neutral-800 hover:border-neutral-900'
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
        <div className="text-xs">
          {activeVariant.availableStock > 0 ? (
            <p className="flex items-center gap-1.5 font-medium text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {msg('Ready for Dispatch •')}{' '}
              <strong>{activeVariant.availableStock}</strong>{' '}
              {msg('pieces remaining in atelier inventory')}
            </p>
          ) : (
            <p className="flex items-center gap-1.5 font-medium text-rose-600">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              {msg(
                'This variant is currently out of stock. Please select an alternate colorway or sizing.',
              )}
            </p>
          )}
        </div>
      )}

      {/* 4. Action Buttons (Quantity, Add to Cart, Buy Now & Wishlist) */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center gap-3">
          {/* Quantity Selector */}
          <div className="inline-flex h-12 items-center rounded-md border border-neutral-300 bg-white">
            <button
              type="button"
              disabled={isOutOfStock || clampedQuantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label={msg('Decrease quantity')}
              className="flex h-full w-9 cursor-pointer items-center justify-center text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[30px] text-center text-sm font-semibold text-neutral-900">
              {isOutOfStock ? 0 : clampedQuantity}
            </span>
            <button
              type="button"
              disabled={
                isOutOfStock || clampedQuantity >= maxSelectableQuantity
              }
              onClick={() =>
                setQuantity((q) => Math.min(maxSelectableQuantity, q + 1))
              }
              aria-label={msg('Increase quantity')}
              className="flex h-full w-9 cursor-pointer items-center justify-center text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={isOutOfStock || isAdding}
            onClick={() => handleAddToCart(false)}
            className={`flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md text-xs font-semibold tracking-wide uppercase transition-all sm:text-sm ${
              isOutOfStock
                ? 'cursor-not-allowed bg-neutral-200 text-neutral-400'
                : 'bg-neutral-900 text-white hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-60'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>
              {isOutOfStock
                ? msg('OUT OF STOCK')
                : isAdding
                  ? msg('ADDING...')
                  : msg(
                      'ADD TO CART — {0}',
                      formatVND(currentPrice * clampedQuantity),
                    )}
            </span>
          </button>

          {/* Wishlist Button */}
          <button
            type="button"
            disabled={isToggling}
            onClick={handleToggleWishlist}
            title={
              isWishlisted
                ? msg('Remove from favorites')
                : msg('Save to wishlist')
            }
            className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded-md border transition-all ${
              isWishlisted
                ? 'border-rose-500 bg-rose-50 text-rose-600'
                : 'border-neutral-300 text-neutral-600 hover:border-neutral-900 hover:text-neutral-900'
            } ${isToggling ? 'cursor-wait opacity-50' : ''}`}
          >
            <Heart
              className={`h-5 w-5 ${isWishlisted ? 'fill-current' : ''}`}
            />
          </button>
        </div>

        {/* Buy Now CTA */}
        <button
          type="button"
          disabled={isOutOfStock || isAdding}
          onClick={() => handleAddToCart(true)}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-neutral-900 bg-white text-xs font-semibold tracking-wider text-neutral-900 uppercase transition hover:bg-neutral-900 hover:text-white disabled:cursor-not-allowed disabled:border-neutral-200 disabled:text-neutral-400 disabled:hover:bg-white"
        >
          <span>{msg('BUY NOW')}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>

        {/* Feedback Alerts */}
        {wishlistFeedback && (
          <div className="rounded-md border border-neutral-300 bg-neutral-50 p-3 text-xs text-neutral-800">
            {wishlistFeedback}
            {!isAuthenticated && (
              <>
                {' '}
                <Link
                  to="/auth/login"
                  className="font-semibold text-black underline underline-offset-2"
                >
                  {msg('Sign in now')}
                </Link>
              </>
            )}
          </div>
        )}
        {addFeedback && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-xs ${
              addFeedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            <span>{addFeedback.message}</span>
            {addFeedback.type === 'success' && (
              <Link
                to="/cart"
                className="font-semibold underline underline-offset-2 hover:text-emerald-950"
              >
                {msg('View cart →')}
              </Link>
            )}
          </div>
        )}
      </div>

      {/* 5. Shipping and return policy from the store settings */}
      {storeSettings && (
        <ul className="space-y-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-3.5 text-sm text-neutral-700">
          <li className="flex items-start gap-3">
            <Truck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {describeShippingFee(storeSettings)}
          </li>
          <li className="flex items-start gap-3">
            <RotateCcw className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {msg(
              'Returns accepted within {0} days of delivery.',
              storeSettings.returnWindowDays,
            )}
          </li>
        </ul>
      )}

      {/* 6. Size & Fit Guide Modal (US-09 / US-32) */}
      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
        productName={product.name}
        sizeChartId={product.sizeChartId}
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
