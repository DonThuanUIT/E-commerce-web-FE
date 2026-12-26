import type { ReactNode } from 'react';
import { msg } from '../../../shared/i18n/language.ts';
import { formatVND } from '../../../shared/utils/formatters';

interface PaymentBlockProps {
  title: string;
  tone?: 'ok' | 'alert';
  amount: number;
  busy?: boolean;
  children?: ReactNode;
}

/** Frame of the payment section on the confirmation page: title, amount, then details. */
export function PaymentBlock({
  title,
  tone,
  amount,
  busy = false,
  children,
}: PaymentBlockProps) {
  return (
    <section
      aria-label={msg('Order payment')}
      aria-busy={busy}
      className="grid gap-4 border-t-2 border-ink pt-6"
    >
      <h2
        aria-live="polite"
        className={`text-[22px] leading-[30px] ${
          tone === 'ok' ? 'text-ok' : tone === 'alert' ? 'text-alert' : ''
        }`}
      >
        {title}
      </h2>
      <p className="flex flex-wrap items-baseline justify-between gap-2 border-y border-line py-3.5">
        {msg('Total due')}
        <span className="shop-price text-[32px] leading-[38px]">
          {formatVND(amount)}
        </span>
      </p>
      {children}
    </section>
  );
}
