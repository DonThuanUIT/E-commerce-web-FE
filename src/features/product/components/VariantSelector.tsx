import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Heart,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  Sparkles,
  Truck,
  ShieldCheck,
} from 'lucide-react';
import type { ProductDetail, ProductVariantDetail } from '../types/product';
import { useCart } from '../../cart';
import { SizeRecommendationModal } from '../../measurements';
import { useProductWishlistStatus } from '../../wishlist';
import { SizeGuideModal } from './SizeGuideModal';

interface VariantSelectorProps {
  product: ProductDetail;
  onAddToCart?: (variant: ProductVariantDetail, quantity: number) => void;
}

/**
 * Currency formatter for Vietnamese Dong (VND) adhering to project specifications.
 */
function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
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
      const colorAttr = v.attributes.find(
        (a) => a.attributeName === 'Màu sắc' || a.attributeName === 'Color',
      );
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
      const sizeAttr = v.attributes.find(
        (a) => a.attributeName === 'Kích cỡ' || a.attributeName === 'Size',
      );
      if (sizeAttr) set.add(sizeAttr.value);
    });
    return Array.from(set);
  }, [product.variants]);

  // Initial selections: Pick first available in-stock variant or default
  const defaultVariant =
    product.variants.find((v) => v.inStock && v.availableStock > 0) ||
    product.variants[0];

  const initialColor =
    defaultVariant?.attributes.find(
      (a) => a.attributeName === 'Màu sắc' || a.attributeName === 'Color',
    )?.value ||
    colorOptions[0]?.value ||
    '';

  const initialSize =
    defaultVariant?.attributes.find(
      (a) => a.attributeName === 'Kích cỡ' || a.attributeName === 'Size',
    )?.value ||
    sizeOptions[0] ||
    '';

  const navigate = useNavigate();
  const [selectedColor, setSelectedColor] = useState<string>(initialColor);
  const [selectedSize, setSelectedSize] = useState<string>(initialSize);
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
  const { isWishlisted, toggleWishlist, isAuthenticated, isToggling } =
    useProductWishlistStatus(product.id);

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) {
      setWishlistFeedback(
        'Vui lòng đăng nhập để lưu sản phẩm vào danh sách yêu thích.',
      );
      setTimeout(() => setWishlistFeedback(null), 4000);
      return;
    }
    try {
      await toggleWishlist();
      setWishlistFeedback(
        isWishlisted
          ? 'Đã xóa sản phẩm khỏi danh sách yêu thích'
          : 'Đã lưu sản phẩm vào danh sách yêu thích!',
      );
      setTimeout(() => setWishlistFeedback(null), 3000);
    } catch {
      setWishlistFeedback(
        'Không thể cập nhật danh sách yêu thích. Vui lòng thử lại.',
      );
      setTimeout(() => setWishlistFeedback(null), 3000);
    }
  };

  /**
   * Tells whether a size can be bought in the selected color.
   * @param {string} size - One of the product's size options.
   * @returns {boolean} True when a matching variant has available stock.
   */
  const isSizeInStock = (size: string): boolean =>
    product.variants.some(
      (v) =>
        v.availableStock > 0 &&
        (colorOptions.length === 0 ||
          v.attributes.some(
            (a) =>
              (a.attributeName === 'Màu sắc' || a.attributeName === 'Color') &&
              a.value === selectedColor,
          )) &&
        v.attributes.some(
          (a) =>
            (a.attributeName === 'Kích cỡ' || a.attributeName === 'Size') &&
            a.value === size,
        ),
    );

  // 2. Identify the active variant matching selected color & size
  const activeVariant = useMemo(() => {
    return product.variants.find((v) => {
      const matchColor = v.attributes.some(
        (a) =>
          (a.attributeName === 'Màu sắc' || a.attributeName === 'Color') &&
          a.value === selectedColor,
      );
      const matchSize = v.attributes.some(
        (a) =>
          (a.attributeName === 'Kích cỡ' || a.attributeName === 'Size') &&
          a.value === selectedSize,
      );
      return matchColor && matchSize;
    });
  }, [product.variants, selectedColor, selectedSize]);

  // Pricing calculations
  const currentPrice = activeVariant ? activeVariant.price : product.basePrice;
  const comparePrice = activeVariant?.compareAtPrice;
  const isOutOfStock = !activeVariant || activeVariant.availableStock <= 0;
  const maxSelectableQuantity = activeVariant
    ? Math.min(99, Math.max(1, activeVariant.availableStock))
    : 1;
  const clampedQuantity = Math.min(quantity, maxSelectableQuantity);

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
        message: `Đã thêm ${clampedQuantity} sản phẩm "${product.name}" (${selectedColor} - Size ${selectedSize}) vào giỏ hàng.`,
      });
    } catch (err) {
      setAddFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Không thể thêm vào giỏ hàng. Vui lòng thử lại.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Information: Collection & Title */}
      <div className="space-y-2 border-b border-neutral-200 pb-5">
        <div className="flex items-center justify-between text-xs tracking-wider text-neutral-500 uppercase">
          <span>{product.category.name} — AUTUMN / WINTER CAPSULE</span>
          <span className="rounded bg-neutral-100 px-2 py-0.5 text-[11px] font-mono font-medium text-neutral-700">
            SKU: {activeVariant?.sku || 'ATELIER-01'}
          </span>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
          {product.name}
        </h1>

        {/* Rating & Social Proof */}
        <div className="flex items-center gap-3 text-xs text-neutral-600">
          <div className="flex items-center gap-1 font-semibold text-neutral-900">
            <span className="text-amber-500">★</span>
            <span>{product.avgRating.toFixed(1)}</span>
          </div>
          <span>•</span>
          <Link to="#reviews" className="underline underline-offset-2">
            {product.reviewCount} đánh giá
          </Link>
          <span>•</span>
          <span className="flex items-center gap-1 text-emerald-700">
            <Sparkles className="h-3 w-3" />
            {product.soldCount}+ Pieces Acquired
          </span>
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
                Save {formatVND(comparePrice - currentPrice)}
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
              COLORWAY:{' '}
              <span className="font-normal text-neutral-600">
                {selectedColor}
              </span>
            </span>
            <span className="text-neutral-400">
              {colorOptions.length} Options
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
                  <span>{opt.value}</span>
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
              SELECT SIZE:{' '}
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
              <span>Size & Fit Guide</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsSizeRecommendationOpen(true)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-neutral-900 text-sm font-semibold text-neutral-900 transition-colors hover:bg-neutral-100"
          >
            <Ruler aria-hidden className="h-4 w-4" />
            Gợi ý chọn size
          </button>

          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
            {sizeOptions.map((size) => {
              // Find variant matching current selected color & this size
              const variantForSize = product.variants.find((v) => {
                const matchC = v.attributes.some(
                  (a) =>
                    (a.attributeName === 'Màu sắc' ||
                      a.attributeName === 'Color') &&
                    a.value === selectedColor,
                );
                const matchS = v.attributes.some(
                  (a) =>
                    (a.attributeName === 'Kích cỡ' ||
                      a.attributeName === 'Size') &&
                    a.value === size,
                );
                return matchC && matchS;
              });

              const isSelected = selectedSize === size;
              const stock = variantForSize ? variantForSize.availableStock : 0;
              const isSizeOutOfStock = !variantForSize || stock <= 0;
              const isLowStock = stock > 0 && stock <= 5;

              return (
                <button
                  key={size}
                  type="button"
                  disabled={isSizeOutOfStock}
                  onClick={() => setSelectedSize(size)}
                  title={
                    isSizeOutOfStock
                      ? `Size ${size} in ${selectedColor} is currently out of stock`
                      : `Size ${size} — ${stock} pieces in stock`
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
                      Sold Out
                    </span>
                  )}

                  {/* Low Stock Badge (Figma "2 left" equivalent) */}
                  {!isSizeOutOfStock && isLowStock && (
                    <span className="absolute -top-2 -right-1 rounded bg-amber-100 px-1.5 py-0.2 text-[9px] font-bold text-amber-800 shadow-xs">
                      Only {stock} left
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Fit Recommendation Note */}
          <div className="flex items-center gap-2 rounded-md bg-neutral-50 px-3 py-2 text-xs text-neutral-600">
            <Check className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              <strong>True to Size Fit:</strong> Model is 178cm wearing size M
              with tailored silhouette.
            </span>
          </div>
        </div>
      )}

      {/* Stock Status Notification for Active Variant */}
      {activeVariant && (
        <div className="text-xs">
          {activeVariant.availableStock > 0 ? (
            <p className="flex items-center gap-1.5 font-medium text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Ready for Dispatch •{' '}
              <strong>{activeVariant.availableStock}</strong> pieces remaining
              in atelier inventory
            </p>
          ) : (
            <p className="flex items-center gap-1.5 font-medium text-rose-600">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              This variant is currently out of stock. Please select an alternate
              colorway or sizing.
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
              aria-label="Giảm số lượng"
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
              aria-label="Tăng số lượng"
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
                ? 'HẾT HÀNG'
                : isAdding
                  ? 'ĐANG THÊM...'
                  : `THÊM VÀO GIỎ — ${formatVND(currentPrice * clampedQuantity)}`}
            </span>
          </button>

          {/* Wishlist Button */}
          <button
            type="button"
            disabled={isToggling}
            onClick={handleToggleWishlist}
            title={
              isWishlisted
                ? 'Xóa khỏi yêu thích'
                : 'Lưu vào danh sách yêu thích'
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
          <span>MUA NGAY</span>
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
                  Đăng nhập ngay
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
                Xem giỏ hàng →
              </Link>
            )}
          </div>
        )}
      </div>

      {/* 5. Trust Value Proposition Cards (Insured courier & Warranty) */}
      <div className="space-y-2.5 pt-2">
        <div className="flex items-start gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3.5 text-xs text-neutral-700">
          <Truck className="h-4 w-4 shrink-0 text-neutral-900" />
          <div>
            <p className="font-semibold text-neutral-900">
              EXPEDITED INSURED COURIER
            </p>
            <p className="text-neutral-600">
              Complimentary domestic delivery within 2-4 business days with
              signature inspection upon delivery.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3.5 text-xs text-neutral-700">
          <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-900" />
          <div>
            <p className="font-semibold text-neutral-900">
              ATELIER GUARANTEE & SERVICE
            </p>
            <p className="text-neutral-600">
              Complimentary 15-day return window for manufacturing defects with
              lifetime seam finishing advisory.
            </p>
          </div>
        </div>
      </div>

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
          isSizeInStock={isSizeInStock}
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
