import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import { formatVND } from '../../../shared/utils/formatters';
import { useCart } from '../hooks/useCart';
import type { CartItem } from '../types/cartType';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=600&q=80';

/**
 * Shopping Cart view matching Stitch screen_3_shopping_cart ([UI-06]) for US-12 and US-13.
 */
export const ShoppingCartView: React.FC = () => {
  const navigate = useNavigate();
  const {
    items,
    itemCount,
    subtotal,
    isLoading,
    isError,
    error,
    refetch,
    updateQuantity,
    removeItem,
    isUpdating,
    isRemoving,
  } = useCart();

  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponNotice, setCouponNotice] = useState<string | null>(null);

  const hasValidPurchasableItems = items.some(
    (item) =>
      item.variant.purchasable &&
      item.variant.availableStock > 0 &&
      item.quantity <= item.variant.availableStock,
  );

  const hasInvalidLines = items.some(
    (item) =>
      !item.variant.purchasable || item.quantity > item.variant.availableStock,
  );

  const handleQuantityChange = async (item: CartItem, nextQty: number) => {
    const maxAllowed = Math.min(99, Math.max(1, item.variant.availableStock));
    if (nextQty < 1 || nextQty > maxAllowed || nextQty === item.quantity) {
      return;
    }

    setActionError(null);
    setPendingItemId(item.id);
    try {
      await updateQuantity(item.id, nextQty);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật số lượng sản phẩm.',
      );
    } finally {
      setPendingItemId(null);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    setActionError(null);
    setPendingItemId(itemId);
    try {
      await removeItem(itemId);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Không thể xóa sản phẩm khỏi giỏ hàng.',
      );
    } finally {
      setPendingItemId(null);
    }
  };

  const handleCouponPreview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponNotice(
      'Tính năng áp dụng mã giảm giá khi đặt hàng sẽ được mở khóa ở bản cập nhật US-17.',
    );
  };

  if (isLoading) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-56 rounded bg-[#eeeeee]" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="h-32 rounded-md bg-[#eeeeee]" />
              <div className="h-32 rounded-md bg-[#eeeeee]" />
            </div>
            <div className="h-72 rounded-md bg-[#eeeeee] lg:col-span-4" />
          </div>
        </div>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
        <ShoppingBag className="h-10 w-10 text-rose-500" />
        <h1 className="mt-4 text-xl font-semibold text-black">
          Không thể tải giỏ hàng
        </h1>
        <p className="mt-2 text-xs text-[#71717a]">
          {error instanceof Error
            ? error.message
            : 'Đã xảy ra sự cố kết nối máy chủ.'}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-md bg-black px-5 py-2.5 text-xs font-medium text-white uppercase hover:bg-[#1f1f1f]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Thử lại</span>
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
      {/* Header Title */}
      <div className="mb-8 flex flex-col gap-3 border-b border-[#eaeaea] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
            ATELIER / SHOPPING BAG
          </p>
          <div className="mt-1 flex items-baseline gap-3">
            <h1 className="text-2xl font-medium tracking-tight text-black sm:text-3xl">
              Giỏ Hàng Của Bạn
            </h1>
            <span className="text-xs text-[#71717a]">
              ({itemCount} sản phẩm)
            </span>
          </div>
        </div>
        <p className="text-xs text-[#71717a]">
          Tồn kho được kiểm tra trực tiếp trước khi thanh toán.
        </p>
      </div>

      {actionError && (
        <div className="mb-6 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {actionError}
        </div>
      )}

      {items.length === 0 ? (
        <div className="flex min-h-[48vh] flex-col items-center justify-center rounded-md border border-dashed border-[#cfc4c5] bg-white px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#fafafa] text-[#71717a]">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-black">
            Giỏ hàng của bạn đang trống
          </h2>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-[#71717a]">
            Hãy khám phá các thiết kế may đo mới nhất và chọn size phù hợp để
            thêm vào giỏ hàng của bạn.
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-black px-6 text-xs font-medium tracking-wider text-white uppercase transition hover:bg-[#1f1f1f]"
          >
            <Sparkles className="h-4 w-4" />
            <span>Khám phá sản phẩm ngay</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Cart Items List */}
          <div className="space-y-4 lg:col-span-8">
            {hasInvalidLines && (
              <div className="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    Một số sản phẩm trong giỏ hiện không đủ tồn kho hoặc đã
                    ngừng bán
                  </p>
                  <p className="mt-0.5 text-amber-800">
                    Các sản phẩm này sẽ không được tính vào tổng tiền thanh toán
                    cho tới khi bạn điều chỉnh số lượng hoặc xóa khỏi giỏ.
                  </p>
                </div>
              </div>
            )}

            <div className="divide-y divide-[#eaeaea] rounded-md border border-[#eaeaea] bg-white">
              {items.map((item) => {
                const isRowBusy =
                  pendingItemId === item.id || isUpdating || isRemoving;
                const isUnavailable =
                  !item.variant.purchasable || item.variant.availableStock <= 0;
                const exceedsStock =
                  item.variant.purchasable &&
                  item.quantity > item.variant.availableStock;
                const optionsLabel = item.variant.attributes
                  .map((a) => `${a.attributeName}: ${a.value}`)
                  .join(' / ');

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${
                      isUnavailable ? 'bg-[#fafafa] opacity-80' : ''
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <Link
                        to={`/products/${item.variant.productSlug}`}
                        className="h-24 w-20 shrink-0 overflow-hidden bg-[#f3f3f3]"
                      >
                        <img
                          src={item.variant.imageUrl || FALLBACK_IMAGE}
                          alt={item.variant.productName}
                          onError={(e) => {
                            if (e.currentTarget.src !== FALLBACK_IMAGE) {
                              e.currentTarget.src = FALLBACK_IMAGE;
                            }
                          }}
                          className="h-full w-full object-cover"
                        />
                      </Link>

                      <div className="space-y-1">
                        <p className="text-[10px] font-semibold tracking-wider text-[#71717a] uppercase">
                          SKU: {item.variant.sku}
                        </p>
                        <Link
                          to={`/products/${item.variant.productSlug}`}
                          className="block text-sm font-semibold text-black hover:underline"
                        >
                          {item.variant.productName}
                        </Link>
                        {optionsLabel && (
                          <p className="text-xs text-[#71717a]">
                            {optionsLabel}
                          </p>
                        )}
                        <p className="text-xs font-medium text-[#333333]">
                          Đơn giá: {formatVND(item.variant.price)}
                        </p>
                        {isUnavailable ? (
                          <p className="text-[11px] font-semibold text-rose-600">
                            Sản phẩm tạm hết hàng hoặc ngừng kinh doanh
                          </p>
                        ) : exceedsStock ? (
                          <p className="text-[11px] font-semibold text-amber-700">
                            Chỉ còn {item.variant.availableStock} sản phẩm khả
                            dụng
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end sm:gap-6">
                      {/* Quantity Controls */}
                      <div className="inline-flex h-9 items-center rounded-md border border-[#eaeaea] bg-white">
                        <button
                          type="button"
                          disabled={isRowBusy || item.quantity <= 1}
                          onClick={() =>
                            handleQuantityChange(item, item.quantity - 1)
                          }
                          aria-label="Giảm số lượng"
                          className="flex h-full w-8 cursor-pointer items-center justify-center text-[#333333] hover:bg-[#fafafa] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[32px] text-center text-xs font-semibold text-black">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={
                            isRowBusy ||
                            isUnavailable ||
                            item.quantity >=
                              Math.min(99, item.variant.availableStock)
                          }
                          onClick={() =>
                            handleQuantityChange(item, item.quantity + 1)
                          }
                          aria-label="Tăng số lượng"
                          className="flex h-full w-8 cursor-pointer items-center justify-center text-[#333333] hover:bg-[#fafafa] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Line Total */}
                      <div className="min-w-[100px] text-right">
                        <p className="text-sm font-semibold text-black">
                          {formatVND(item.lineTotal)}
                        </p>
                      </div>

                      {/* Delete Item */}
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => handleRemoveItem(item.id)}
                        title="Xóa sản phẩm"
                        aria-label={`Xóa ${item.variant.productName}`}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#71717a] transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 text-xs font-medium tracking-wider text-[#333333] uppercase hover:text-black"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Tiếp tục mua sắm</span>
              </Link>
            </div>
          </div>

          {/* Right: Order Summary */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 space-y-5 rounded-md border border-[#eaeaea] bg-white p-6">
              <div className="flex items-center justify-between border-b border-[#eaeaea] pb-4">
                <h2 className="text-lg font-medium text-black">
                  Tóm Tắt Đơn Hàng
                </h2>
                <span className="rounded border border-[#eaeaea] bg-[#fafafa] px-2 py-0.5 text-[10px] font-semibold text-[#71717a] uppercase">
                  VND
                </span>
              </div>

              {/* Coupon Preview Form (US-17 placeholder notice) */}
              <form onSubmit={handleCouponPreview} className="space-y-2">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#71717a] uppercase">
                  <Tag className="h-3 w-3" />
                  <span>Mã giảm giá</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Nhập mã ưu đãi..."
                    className="h-10 flex-1 rounded-md border border-[#eaeaea] bg-white px-3 text-xs text-[#333333] focus:border-black focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-10 cursor-pointer rounded-md border border-[#eaeaea] bg-white px-4 text-xs font-semibold text-black uppercase transition hover:border-black"
                  >
                    Áp dụng
                  </button>
                </div>
                {couponNotice && (
                  <p className="text-[11px] text-[#71717a]">{couponNotice}</p>
                )}
              </form>

              <div className="space-y-2.5 border-t border-[#eaeaea] pt-4 text-xs">
                <div className="flex justify-between text-[#71717a]">
                  <span>Tạm tính ({itemCount} món)</span>
                  <span className="font-medium text-[#333333]">
                    {formatVND(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#71717a]">
                  <span>Phí vận chuyển ước tính</span>
                  <span className="font-medium text-emerald-700">Miễn phí</span>
                </div>
              </div>

              <div className="flex items-baseline justify-between border-t border-[#eaeaea] pt-4">
                <span className="text-xs font-semibold tracking-wider text-black uppercase">
                  Tổng tạm tính
                </span>
                <span className="text-xl font-bold text-black">
                  {formatVND(subtotal)}
                </span>
              </div>

              <button
                type="button"
                disabled={!hasValidPurchasableItems || hasInvalidLines}
                onClick={() => navigate('/checkout')}
                className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-black text-xs font-medium tracking-wider text-white uppercase transition hover:bg-[#1f1f1f] disabled:cursor-not-allowed disabled:bg-neutral-300"
              >
                <span>Tiến hành thanh toán</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="space-y-2 rounded-md border border-[#eaeaea] bg-[#fafafa] p-3.5 text-[11px] text-[#71717a]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-black" />
                  <span>Giữ chỗ tồn kho an toàn ngay khi xác nhận đặt đơn</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 shrink-0 text-black" />
                  <span>Hỗ trợ đổi trả linh hoạt trong vòng 14 ngày</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
};
