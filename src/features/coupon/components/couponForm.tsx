import { msg } from '../../../shared/i18n/language.ts';
import { useState, type FormEvent } from 'react';
import {
  formatVndInput,
  stripVndInput,
} from '../../../shared/utils/formatters';
import type { Coupon, CouponCommand } from '../types/couponType';

export const uuidPattern =
  '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const uuid = new RegExp(`^${uuidPattern}$`);
const fieldClass =
  'w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm';

function localDateTime(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

interface CouponFormProps {
  coupon?: Coupon;
  busy: boolean;
  error?: string;
  onSubmit: (command: CouponCommand) => void;
  onClose: () => void;
}

export function CouponForm({
  coupon,
  busy,
  error,
  onSubmit,
  onClose,
}: CouponFormProps) {
  const [scope, setScope] = useState<CouponCommand['scopeType']>(
    coupon?.scopeType ?? 'ALL',
  );
  const [discount, setDiscount] = useState<CouponCommand['discountType']>(
    coupon?.discountType ?? 'PERCENTAGE',
  );
  const [discountValue, setDiscountValue] = useState(
    coupon?.value != null ? String(coupon.value) : '',
  );
  const [maxDiscount, setMaxDiscount] = useState(
    coupon?.maxDiscount != null ? String(coupon.maxDiscount) : '',
  );
  const [minOrderValue, setMinOrderValue] = useState(
    String(coupon?.minOrderValue ?? 0),
  );
  const [validation, setValidation] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidation('');
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim();
    const number = (name: string) =>
      value(name) === '' ? null : Number(value(name));
    const parsedDiscountValue = Number(stripVndInput(discountValue));
    const parsedMaxDiscount =
      maxDiscount.trim() === '' ? null : Number(stripVndInput(maxDiscount));
    const parsedMinOrderValue =
      minOrderValue.trim() === '' ? 0 : Number(stripVndInput(minOrderValue));
    const start = new Date(value('startsAt'));
    const end = new Date(value('endsAt'));
    const scopeIds =
      scope === 'ALL'
        ? []
        : [
            ...new Set(
              value('scopeIds')
                .split(/[\s,]+/)
                .filter(Boolean),
            ),
          ];
    if (
      !Number.isFinite(parsedDiscountValue) ||
      parsedDiscountValue < 1 ||
      (discount === 'PERCENTAGE' && parsedDiscountValue > 100)
    ) {
      setValidation(
        discount === 'PERCENTAGE'
          ? msg('Discount (%) must be between 1 and 100.')
          : msg('Discount (VND) must be at least 1.'),
      );
      return;
    }
    if (
      discount === 'PERCENTAGE' &&
      parsedMaxDiscount !== null &&
      parsedMaxDiscount < 1
    ) {
      setValidation(msg('Discount cap (VND) must be at least 1.'));
      return;
    }
    if (start >= end) {
      setValidation(msg('End date must be after the start date.'));
      return;
    }
    if (
      scope !== 'ALL' &&
      (!scopeIds.length || scopeIds.some((id) => !uuid.test(id)))
    ) {
      setValidation(msg('Enter at least one valid product or category ID.'));
      return;
    }
    onSubmit({
      code: value('code'),
      discountType: discount,
      value: parsedDiscountValue,
      maxDiscount: discount === 'PERCENTAGE' ? parsedMaxDiscount : null,
      minOrderValue: parsedMinOrderValue,
      usageLimit: number('usageLimit'),
      perCustomerLimit: number('perCustomerLimit'),
      startsAt: start.toISOString(),
      endsAt: end.toISOString(),
      scopeType: scope,
      scopeIds,
    });
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-5 rounded-xl border border-neutral-200 bg-white p-4 sm:p-5"
    >
      <h2 className="font-headline-sm">
        {coupon ? msg('Edit coupon') : msg('Create coupon')}
      </h2>
      {(validation || error) && (
        <p role="alert" className="text-sm text-error">
          {validation || error}
        </p>
      )}
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          {msg('Coupon code')}
          <input
            name="code"
            className={fieldClass}
            defaultValue={coupon?.code}
            pattern="[A-Za-z0-9_\x2D]{1,50}"
            maxLength={50}
            required
          />
        </label>
        <label className="space-y-1 text-sm">
          {msg('Discount type')}
          <select
            className={fieldClass}
            value={discount}
            onChange={(event) =>
              setDiscount(event.target.value as CouponCommand['discountType'])
            }
          >
            <option value="PERCENTAGE">{msg('Percentage')}</option>
            <option value="FIXED_AMOUNT">{msg('Fixed amount')}</option>
          </select>
        </label>
        <label className="space-y-1 text-sm">
          {discount === 'PERCENTAGE'
            ? msg('Discount (%)')
            : msg('Discount (VND)')}
          {discount === 'PERCENTAGE' ? (
            <input
              name="value"
              type="number"
              min={1}
              max={100}
              value={discountValue}
              onChange={(event) => setDiscountValue(event.target.value)}
              className={fieldClass}
              required
            />
          ) : (
            <input
              name="value"
              type="text"
              inputMode="numeric"
              value={formatVndInput(discountValue)}
              onChange={(event) =>
                setDiscountValue(stripVndInput(event.target.value))
              }
              placeholder="100.000"
              className={fieldClass}
              required
            />
          )}
        </label>
        {discount === 'PERCENTAGE' && (
          <label className="space-y-1 text-sm">
            {msg('Discount cap (VND)')}
            <input
              name="maxDiscount"
              type="text"
              inputMode="numeric"
              value={formatVndInput(maxDiscount)}
              onChange={(event) =>
                setMaxDiscount(stripVndInput(event.target.value))
              }
              placeholder="500.000"
              className={fieldClass}
            />
          </label>
        )}
        <label className="space-y-1 text-sm">
          {msg('Minimum spend (VND)')}
          <input
            name="minOrderValue"
            type="text"
            inputMode="numeric"
            value={formatVndInput(minOrderValue)}
            onChange={(event) =>
              setMinOrderValue(stripVndInput(event.target.value))
            }
            placeholder="0"
            className={fieldClass}
          />
        </label>
        <label className="space-y-1 text-sm">
          {msg('Total usage limit')}
          <input
            name="usageLimit"
            type="number"
            min={1}
            max={2147483647}
            defaultValue={coupon?.usageLimit ?? ''}
            className={fieldClass}
          />
        </label>
        <label className="space-y-1 text-sm">
          {msg('Limit per customer')}
          <input
            name="perCustomerLimit"
            type="number"
            min={1}
            max={2147483647}
            defaultValue={coupon?.perCustomerLimit ?? ''}
            className={fieldClass}
          />
        </label>
        <label className="space-y-1 text-sm">
          {msg('Starts at')}
          <input
            name="startsAt"
            type="datetime-local"
            defaultValue={localDateTime(coupon?.startsAt)}
            className={fieldClass}
            required
          />
        </label>
        <label className="space-y-1 text-sm">
          {msg('Ends at')}
          <input
            name="endsAt"
            type="datetime-local"
            defaultValue={localDateTime(coupon?.endsAt)}
            className={fieldClass}
            required
          />
        </label>
        <label className="space-y-1 text-sm">
          {msg('Applies to')}
          <select
            className={fieldClass}
            value={scope}
            onChange={(event) =>
              setScope(event.target.value as CouponCommand['scopeType'])
            }
          >
            <option value="ALL">{msg('All products')}</option>
            <option value="CATEGORY">{msg('Selected categories')}</option>
            <option value="PRODUCT">{msg('Selected products')}</option>
          </select>
        </label>
        {scope !== 'ALL' && (
          <label className="space-y-1 text-sm sm:col-span-2">
            {scope === 'PRODUCT' ? msg('Product IDs') : msg('Category IDs')}
            <textarea
              name="scopeIds"
              className={fieldClass}
              defaultValue={
                coupon?.scopeType === scope ? coupon.scopeIds.join(', ') : ''
              }
              placeholder={msg('Separate IDs with commas')}
              key={scope}
              aria-describedby={
                scope === 'CATEGORY' ? 'coupon-scope-hint' : undefined
              }
              required
            />
            {scope === 'CATEGORY' && (
              <span
                id="coupon-scope-hint"
                className="block text-xs text-neutral-500"
              >
                {msg('Subcategories are included automatically.')}
              </span>
            )}
          </label>
        )}
      </fieldset>
      <div className="flex justify-end gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className="border border-neutral-300 px-4 py-2 text-sm"
        >
          {msg('Cancel')}
        </button>
        <button
          type="submit"
          disabled={busy}
          className="bg-primary px-4 py-2 text-sm text-on-primary disabled:opacity-50"
        >
          {busy ? msg('Saving…') : msg('Save coupon')}
        </button>
      </div>
    </form>
  );
}
