import { useState, type FormEvent } from 'react';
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
  const [validation, setValidation] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidation('');
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim();
    const number = (name: string) =>
      value(name) === '' ? null : Number(value(name));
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
    if (start >= end) {
      setValidation('Ngày kết thúc phải sau ngày bắt đầu.');
      return;
    }
    if (
      scope !== 'ALL' &&
      (!scopeIds.length || scopeIds.some((id) => !uuid.test(id)))
    ) {
      setValidation('Nhập ít nhất một mã sản phẩm hoặc danh mục hợp lệ.');
      return;
    }
    onSubmit({
      code: value('code'),
      discountType: discount,
      value: Number(value('value')),
      maxDiscount: discount === 'PERCENTAGE' ? number('maxDiscount') : null,
      minOrderValue: number('minOrderValue') ?? 0,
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
        {coupon ? 'Sửa mã giảm giá' : 'Tạo mã giảm giá'}
      </h2>
      {(validation || error) && (
        <p role="alert" className="text-sm text-error">
          {validation || error}
        </p>
      )}
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          Mã giảm giá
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
          Loại giảm giá
          <select
            className={fieldClass}
            value={discount}
            onChange={(event) =>
              setDiscount(event.target.value as CouponCommand['discountType'])
            }
          >
            <option value="PERCENTAGE">Phần trăm</option>
            <option value="FIXED_AMOUNT">Số tiền cố định</option>
          </select>
        </label>
        <label className="space-y-1 text-sm">
          {discount === 'PERCENTAGE' ? 'Mức giảm (%)' : 'Mức giảm (VND)'}
          <input
            name="value"
            type="number"
            min={1}
            max={discount === 'PERCENTAGE' ? 100 : Number.MAX_SAFE_INTEGER}
            defaultValue={coupon?.value}
            className={fieldClass}
            required
          />
        </label>
        {discount === 'PERCENTAGE' && (
          <label className="space-y-1 text-sm">
            Giảm tối đa (VND)
            <input
              name="maxDiscount"
              type="number"
              min={1}
              defaultValue={coupon?.maxDiscount ?? ''}
              className={fieldClass}
            />
          </label>
        )}
        <label className="space-y-1 text-sm">
          Đơn tối thiểu (VND)
          <input
            name="minOrderValue"
            type="number"
            min={0}
            defaultValue={coupon?.minOrderValue ?? 0}
            className={fieldClass}
          />
        </label>
        <label className="space-y-1 text-sm">
          Tổng số lượt dùng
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
          Số lượt mỗi khách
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
          Bắt đầu
          <input
            name="startsAt"
            type="datetime-local"
            defaultValue={localDateTime(coupon?.startsAt)}
            className={fieldClass}
            required
          />
        </label>
        <label className="space-y-1 text-sm">
          Kết thúc
          <input
            name="endsAt"
            type="datetime-local"
            defaultValue={localDateTime(coupon?.endsAt)}
            className={fieldClass}
            required
          />
        </label>
        <label className="space-y-1 text-sm">
          Áp dụng cho
          <select
            className={fieldClass}
            value={scope}
            onChange={(event) =>
              setScope(event.target.value as CouponCommand['scopeType'])
            }
          >
            <option value="ALL">Tất cả sản phẩm</option>
            <option value="CATEGORY">Danh mục được chọn</option>
            <option value="PRODUCT">Sản phẩm được chọn</option>
          </select>
        </label>
        {scope !== 'ALL' && (
          <label className="space-y-1 text-sm sm:col-span-2">
            {scope === 'PRODUCT' ? 'Mã sản phẩm (UUID)' : 'Mã danh mục (UUID)'}
            <textarea
              name="scopeIds"
              className={fieldClass}
              defaultValue={
                coupon?.scopeType === scope ? coupon.scopeIds.join(', ') : ''
              }
              placeholder="Ngăn cách các mã bằng dấu phẩy"
              key={scope}
              required
            />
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
          Hủy
        </button>
        <button
          type="submit"
          disabled={busy}
          className="bg-primary px-4 py-2 text-sm text-on-primary disabled:opacity-50"
        >
          {busy ? 'Đang lưu…' : 'Lưu mã giảm giá'}
        </button>
      </div>
    </form>
  );
}
