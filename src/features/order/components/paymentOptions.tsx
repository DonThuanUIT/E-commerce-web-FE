import { msg } from '../../../shared/i18n/language.ts';
import type { PaymentChoice } from '../utils/paymentChoice';

interface PaymentOptionsProps {
  value: PaymentChoice;
  onChange: (choice: PaymentChoice) => void;
  /** Without SePay, cash on delivery is the only way to pay and there is nothing to pick. */
  qrAvailable: boolean;
  disabled: boolean;
  labelledBy: string;
}

export function PaymentOptions({
  value,
  onChange,
  qrAvailable,
  disabled,
  labelledBy,
}: PaymentOptionsProps) {
  const cod = (
    <span className="min-w-0">
      <span className="block font-semibold">{msg('Cash on delivery')}</span>
      <span className="shop-sub block pt-1">
        {msg('Pay the courier when your order arrives.')}
      </span>
    </span>
  );
  if (!qrAvailable) return cod;

  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="grid gap-3">
      <label className="shop-option">
        <input
          type="radio"
          name="payment-choice"
          value="cod"
          checked={value === 'cod'}
          disabled={disabled}
          onChange={() => onChange('cod')}
        />
        {cod}
      </label>
      <label className="shop-option">
        <input
          type="radio"
          name="payment-choice"
          value="qr"
          checked={value === 'qr'}
          disabled={disabled}
          onChange={() => onChange('qr')}
        />
        <span className="min-w-0">
          <span className="block font-semibold">
            {msg('Bank transfer by QR code')}
          </span>
          <span className="shop-sub block pt-1">
            {msg(
              'We create the QR code right after you order. If you do not pay in time, the order is cancelled.',
            )}
          </span>
          <span className="shop-sub block pt-1">
            {msg('SePay test mode. Do not send real money.')}
          </span>
        </span>
      </label>
    </div>
  );
}
