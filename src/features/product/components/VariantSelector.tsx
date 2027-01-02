import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Minus, Plus } from 'lucide-react';
import { bump } from '../../../shared/utils/motion.ts';
import { formatVND } from '../../../shared/utils/formatters';
import { sortSizes } from '../../../shared/utils/sizeOrder.ts';
import type { ProductDetail, ProductVariantDetail } from '../types/product';
import { useCart } from '../../cart';
import { AddedToCart, type AddedItem } from '../../cart/components/addedToCart';
import {
  addToCartErrorMessage,
  MAX_CART_LINE_QUANTITY,
} from '../../cart/utils/cartErrors.ts';
import { SizeRecommendationModal } from '../../measurements';
import { useProductWishlistStatus } from '../../wishlist';
import {
  colorOf,
  matchVariants,
  sizeOf,
  variantLabel,
} from '../utils/variantSelection';
import { ChestBySize } from './chestBySize';
import { ProductHeading } from './productHeading';
import { ProductTerms } from './productTerms';
import { SizeGuideModal } from './SizeGuideModal';
import { ColorOptions, SizeOptions } from './variantOptions';

interface VariantSelectorProps {
  product: ProductDetail;
  onAddToCart?: (variant: ProductVariantDetail, quantity: number) => void;
}

/**
 * Purchase panel (US-09): name, price, color, size, quantity and actions. Stock comes from
 * `availableStock`, and sizes without stock in the chosen color cannot be picked.
 *
 * On phones the two parts are items of the page's column, so the price bar can stick to the
 * bottom of the screen until the end of the page content.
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

  // For display only: the default selection below keeps using the API order.
  const sortedSizes = useMemo(() => sortSizes(sizeOptions), [sizeOptions]);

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
  const [addError, setAddError] = useState<string | null>(null);
  const [added, setAdded] = useState<AddedItem | null>(null);
  const hideAdded = useCallback(() => setAdded(null), []);
  const heart = useRef<SVGSVGElement>(null);
  const [wishlistFeedback, setWishlistFeedback] = useState<string | null>(null);

  const { addItem, isAdding } = useCart();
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
      if (!isWishlisted) bump(heart.current);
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
    ? Math.min(
        MAX_CART_LINE_QUANTITY,
        Math.max(1, activeVariant.availableStock),
      )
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
    setAddError(null);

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
      setAdded({
        name: product.name,
        selection: selectionLabel,
        quantity: clampedQuantity,
        imageUrl: activeVariant.imageUrl || product.images[0]?.imageUrl || null,
      });
    } catch (err) {
      setAdded(null);
      setAddError(addToCartErrorMessage(err));
    }
  };

  const colorLabel = attributeLabel(selectedColor);
  const wishlistOnlyFeedback = wishlistFeedback && (
    <div
      role="status"
      className="shop-in flex flex-wrap items-center justify-between gap-x-4 bg-ground px-4 py-3 text-sm leading-5"
    >
      <p>{wishlistFeedback}</p>
      {!isAuthenticated && (
        <Link to="/auth/login" className="shop-link -my-3">
          {msg('Sign in now')}
        </Link>
      )}
    </div>
  );
  const addErrorAlert = addError && (
    <p
      role="alert"
      className="shop-in col-span-full border border-alert bg-alert/5 px-4 py-3 text-sm leading-5 font-medium wrap-anywhere text-alert"
    >
      {addError}
    </p>
  );

  return (
    <>
      <AddedToCart item={added} onClose={hideAdded} />
      <div className="min-w-0 max-sm:order-1 max-sm:px-4 max-sm:pt-2 sm:sticky sm:top-20 desk:top-24 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:self-start">
        <ProductHeading
          product={product}
          price={currentPrice}
          comparePrice={comparePrice}
        />

        {colorOptions.length > 0 && (
          <ColorOptions
            options={colorOptions}
            selected={selectedColor}
            onSelect={(color) => {
              setAddError(null);
              setSelectedColor(color);
            }}
          />
        )}

        {sortedSizes.length > 0 && (
          <>
            <SizeOptions
              sizes={sortedSizes}
              selected={selectedSize}
              colorLabel={colorLabel}
              stockOfSize={stockOfSize}
              onSelect={(size) => {
                setAddError(null);
                setSelectedSize(size);
              }}
            />
            <ChestBySize
              sizeChartId={product.sizeChartId}
              sizes={sortedSizes}
              selectedSize={selectedSize}
            />
            <div className="flex flex-wrap gap-x-6">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setIsSizeGuideOpen(true)}
                className="shop-link"
              >
                {msg('Size & Fit Guide')}
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setIsSizeRecommendationOpen(true)}
                className="shop-link"
              >
                {msg('Find your fit')}
              </button>
            </div>
          </>
        )}

        {/* Variants that color and size do not tell apart */}
        {matchingVariants.length > 1 && (
          <fieldset className="mt-3">
            <legend className="pb-2.5 text-sm leading-5 text-ink-soft">
              {msg('Variant')}
            </legend>
            <div className="flex flex-wrap gap-3">
              {matchingVariants.map((v) => {
                const isSoldOut = v.availableStock <= 0;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={isSoldOut}
                    aria-pressed={v.id === activeVariant?.id}
                    onClick={() => {
                      setAddError(null);
                      setSelectedVariantId(v.id);
                    }}
                    className="min-h-11 cursor-pointer border border-field px-3.5 text-sm hover:border-ink disabled:cursor-default disabled:bg-ground disabled:text-ink-soft disabled:hover:border-field aria-pressed:border-ink aria-pressed:ring-1 aria-pressed:ring-ink"
                  >
                    {variantLabel(v)}
                    {isSoldOut && ' (' + msg('Sold Out') + ')'}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="mt-3 grid grid-cols-[132px_minmax(0,1fr)] gap-x-2 gap-y-3 sm:max-desk:grid-cols-1">
          <div
            role="group"
            aria-label={msg('Quantity')}
            className="flex h-13 items-center justify-between rounded-full bg-ground px-1 sm:max-desk:w-37"
          >
            <button
              type="button"
              disabled={isOutOfStock || clampedQuantity <= 1}
              onClick={() => {
                setAddError(null);
                setQuantity((q) => Math.max(1, q - 1));
              }}
              aria-label={msg('Decrease quantity')}
              className="shop-icon-btn"
            >
              <Minus className="size-5" strokeWidth={1.6} aria-hidden />
            </button>
            <output aria-live="polite" className="text-base font-medium">
              {isOutOfStock ? 0 : clampedQuantity}
            </output>
            <button
              type="button"
              disabled={
                isOutOfStock || clampedQuantity >= maxSelectableQuantity
              }
              onClick={() => {
                setAddError(null);
                setQuantity((q) => Math.min(maxSelectableQuantity, q + 1));
              }}
              aria-label={msg('Increase quantity')}
              className="shop-icon-btn"
            >
              <Plus className="size-5" strokeWidth={1.6} aria-hidden />
            </button>
          </div>

          <button
            type="button"
            disabled={isOutOfStock || isAdding}
            onClick={() => handleAddToCart(false)}
            className="shop-btn px-3"
          >
            {isOutOfStock
              ? msg('OUT OF STOCK')
              : isAdding
                ? msg('Adding to cart…')
                : msg(
                    'Add to cart: {0}',
                    formatVND(currentPrice * clampedQuantity),
                  )}
          </button>

          {activeVariant && (
            <p
              className={`col-span-full text-sm leading-5 ${
                isOutOfStock ? 'text-alert' : 'text-ok'
              }`}
            >
              {isOutOfStock
                ? msg(
                    'This variant is currently out of stock. Please select an alternate colorway or sizing.',
                  )
                : msg('In stock, {0} items', activeVariant.availableStock)}
            </p>
          )}

          {addErrorAlert}

          <div className="col-span-full grid grid-cols-2 gap-2 sm:max-desk:grid-cols-1">
            <button
              type="button"
              disabled={isOutOfStock || isAdding}
              onClick={() => handleAddToCart(true)}
              className="shop-btn shop-btn-outline px-3"
            >
              {msg('Buy it now')}
            </button>
            <button
              type="button"
              disabled={isToggling}
              onClick={handleToggleWishlist}
              title={
                isWishlisted
                  ? msg('Remove from favorites')
                  : msg('Save to wishlist')
              }
              className="shop-btn shop-btn-outline gap-2 px-3"
            >
              <Heart
                ref={heart}
                className={`size-5 flex-none ${isWishlisted ? 'fill-current' : ''}`}
                strokeWidth={1.8}
                aria-hidden
              />
              {isWishlisted
                ? msg('Saved to favorites')
                : msg('Save to favorites')}
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-2 empty:hidden max-sm:hidden">
          {wishlistOnlyFeedback}
        </div>

        <ProductTerms sku={activeVariant?.sku} />
      </div>

      {/* Phones: price and cart button stay within reach. */}
      <div className="sticky bottom-0 z-10 order-last border-t border-line bg-white sm:hidden">
        {wishlistOnlyFeedback}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
          <p className="min-w-0">
            <span
              className={`shop-price block ${
                comparePrice && comparePrice > currentPrice ? 'text-alert' : ''
              }`}
            >
              {formatVND(currentPrice)}
            </span>
            <span className="shop-sub block truncate">
              {[colorLabel, selectedSize].filter(Boolean).join(', ')}
            </span>
          </p>
          <button
            type="button"
            disabled={isOutOfStock || isAdding}
            onClick={() => handleAddToCart(false)}
            className="shop-btn flex-none px-6"
          >
            {isOutOfStock
              ? msg('OUT OF STOCK')
              : isAdding
                ? msg('Adding to cart…')
                : msg('Add to cart')}
          </button>
        </div>
      </div>

      {isSizeGuideOpen && (
        <SizeGuideModal
          onClose={() => setIsSizeGuideOpen(false)}
          productName={product.name}
          sizeChartId={product.sizeChartId}
          selectedSize={selectedSize}
        />
      )}

      {/* Size recommendation from body measurements (US-10) */}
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
    </>
  );
};
