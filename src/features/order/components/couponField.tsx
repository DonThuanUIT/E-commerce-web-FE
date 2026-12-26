import { msg } from '../../../shared/i18n/language.ts';
import type { CouponPricing } from '../types/orderType';

interface CouponFieldProps {
  code: string;
  onCodeChange: (code: string) => void;
  /** Pricing of the coupon in effect; undefined when there is none or it went stale. */
  pricing: CouponPricing | undefined;
  /** A coupon was applied earlier, even if it now has to be applied again. */
  hasCoupon: boolean;
  isStale: boolean;
  error: string | null;
  isChecking: boolean;
  isPlacingOrder: boolean;
  onApply: () => void;
  onRemove: () => void;
}

export function CouponField({
  code,
  onCodeChange,
  pricing,
  hasCoupon,
  isStale,
  error,
  isChecking,
  isPlacingOrder,
  onApply,
  onRemove,
}: CouponFieldProps) {
  const busy = isChecking || isPlacingOrder;
  const removeButton = (
    <button
      type="button"
      onClick={onRemove}
      disabled={busy}
      className="shop-link shrink-0"
    >
      {msg('Remove coupon')}
    </button>
  );

  if (pricing) {
    return (
      <div className="flex items-center justify-between gap-3 border border-ok bg-white px-4 py-1.5 text-sm leading-5 text-ok">
        <p role="status" className="min-w-0 wrap-anywhere">
          {msg('Coupon applied')}{' '}
          <strong className="font-semibold">{pricing.couponCode}</strong>
        </p>
        {removeButton}
      </div>
    );
  }

  return (
    <div>
      <label htmlFor="checkout-coupon" className="shop-label">
        {msg('Coupon')}
      </label>
      <div className="flex gap-2">
        <input
          id="checkout-coupon"
          value={code}
          maxLength={50}
          autoComplete="off"
          disabled={busy}
          onChange={(event) => onCodeChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            if (code.trim() && !isChecking) onApply();
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error || isStale ? 'checkout-coupon-note' : undefined
          }
          className="shop-input min-w-0 flex-1"
        />
        <button
          type="button"
          onClick={onApply}
          disabled={!code.trim() || busy}
          className="shop-btn shop-btn-outline bg-ground px-6 hover:bg-white disabled:border-line disabled:bg-white"
        >
          {isChecking ? msg('Checking…') : msg('Apply')}
        </button>
      </div>
      {error ? (
        <p id="checkout-coupon-note" role="alert" className="shop-error">
          {error}
        </p>
      ) : isStale ? (
        <p id="checkout-coupon-note" role="status" className="shop-error">
          {msg('Reapply or remove this coupon.')}
        </p>
      ) : null}
      {hasCoupon && removeButton}
    </div>
  );
}
