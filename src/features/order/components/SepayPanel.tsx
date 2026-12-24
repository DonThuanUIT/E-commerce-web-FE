import { msg } from '../../../shared/i18n/language.ts';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import {
  Clock,
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  RefreshCw,
  Hourglass,
  CircleX,
} from 'lucide-react';
import { formatVND } from '../../../shared/utils/formatters';
import { prepare } from '../services/sepay';
import type { PlacedOrder } from '../types/orderType';

const phases = {
  pending: {
    title: msg('Awaiting payment'),
    icon: Clock,
    color: 'text-warn',
  },
  loading: {
    title: msg('Checking payment'),
    icon: RefreshCw,
    color: 'text-info',
  },
  unknown: {
    title: msg('Payment not verified'),
    icon: CircleAlert,
    color: 'text-danger',
  },
  paid: {
    title: msg('Paid'),
    icon: CheckCircle2,
    color: 'text-ok',
  },
  expired: {
    title: msg('Online payment expired'),
    icon: Hourglass,
    color: 'text-ink',
  },
  cancelled: {
    title: msg('Order cancelled'),
    icon: CircleX,
    color: 'text-ink',
  },
};
export function SepayPanel({
  placed,
  startNow,
  refresh,
  checking,
  phase,
  countdown,
}: {
  placed: PlacedOrder;
  /** Creates the QR code without a click, for customers who chose it at checkout. */
  startNow: boolean;
  refresh: () => void;
  checking: boolean;
  phase: keyof typeof phases;
  countdown: string;
}) {
  const checkout = useMutation({
    mutationFn: () => prepare(placed),
    retry: false,
  });
  const [opened, setOpened] = useState(false);
  const { title, icon: Icon, color } = phases[phase];
  const pending = phase === 'pending';

  const { mutate: createQr } = checkout;
  const started = useRef(false);
  useEffect(() => {
    if (!startNow || !pending || started.current) return;
    // Deferred so that React Strict Mode's extra mount does not send it twice.
    const timer = window.setTimeout(() => {
      started.current = true;
      createQr();
    });
    return () => window.clearTimeout(timer);
  }, [startNow, pending, createQr]);
  return (
    <section
      className="-mx-5 bg-mist-light px-5 py-7 lg:mx-0 lg:p-10"
      aria-label={msg('Order payment')}
    >
      <div className="flex items-start gap-3">
        <Icon
          size={28}
          strokeWidth={1.6}
          aria-hidden
          className={'mt-0.5 shrink-0 lg:mt-1.5 ' + color}
        />
        <h2 aria-live="polite" className="type-h2">
          {pending && opened ? msg('Awaiting payment result') : title}
        </h2>
      </div>
      <p className="pt-5 text-sm text-ink-soft">
        {phase === 'paid' || phase === 'cancelled'
          ? msg('Total')
          : msg('Total due')}
      </p>
      <p className="type-h1">{formatVND(placed.order.pricing.grandTotal)}</p>
      <div className="grid max-w-[560px] justify-items-start gap-4 pt-3">
        {pending && (
          <p className="flex flex-wrap items-baseline gap-x-3 text-warn">
            {msg('Time left to pay')}{' '}
            <strong className="text-lg">{countdown}</strong>
          </p>
        )}
        {pending && startNow && (
          <p>
            {msg('Pay before the time runs out, or the order is cancelled.')}
          </p>
        )}
        {(pending || phase === 'expired') && !startNow && (
          <p>
            {msg(
              'Without a QR code, your order remains reserved for cash on delivery. If you generate a QR code and miss the payment deadline, the order will be cancelled.',
            )}
          </p>
        )}
        {phase === 'paid' && (
          <p className="text-ok">
            {msg('SePay confirmed payment. No further payment is needed.')}
          </p>
        )}
        {phase === 'unknown' && (
          <p className="text-danger">
            {msg(
              'Check the status first. If you already paid, do not pay again.',
            )}
          </p>
        )}
        {(phase === 'expired' || phase === 'cancelled') && (
          <p>
            {msg(
              'Do not reuse the old QR code. If you paid, contact support with your order number.',
            )}
          </p>
        )}
        {pending && (
          <p className="text-sm leading-6 text-ink-soft">
            <strong className="block text-ink">
              {msg('Test payment · Do not send real money')}
            </strong>
            {msg('Choose the simulated payment option in SePay Sandbox.')}
          </p>
        )}
        {pending && checkout.isError && (
          <p role="alert" className="font-semibold text-danger">
            {msg(
              'Could not generate QR code. Check payment status before retrying.',
            )}
          </p>
        )}
        {pending && opened && (
          <div role="status">
            <p>
              {msg('This page updates when SePay confirms payment.')}
              <strong className="block">
                {msg('If you already paid, do not pay again.')}
              </strong>
            </p>
            <button
              type="button"
              disabled={checking}
              className="btn btn-text"
              onClick={() => setOpened(false)}
            >
              {msg('Not paid yet? View the QR code again.')}
            </button>
          </div>
        )}
        {pending &&
          !checkout.isError &&
          (checkout.data ? (
            <form
              action="https://pay-sandbox.sepay.vn/v1/checkout/init"
              target="_blank"
              rel="noopener noreferrer"
              method="post"
              hidden={opened}
              onSubmit={() => setOpened(true)}
            >
              {Object.entries(checkout.data.fields).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}
              <button
                className="btn btn-primary"
                type="submit"
                disabled={checking}
              >
                {msg('View QR code on SePay')}{' '}
                <ExternalLink size={16} aria-hidden />
              </button>
            </form>
          ) : (
            <button
              type="button"
              disabled={checkout.isPending || checking}
              className="btn btn-primary"
              onClick={() => checkout.mutate()}
            >
              {checkout.isPending
                ? msg('Generating QR code…')
                : msg('Generate payment QR code')}
            </button>
          ))}
        {pending && !opened && checkout.data && (
          <p className="text-sm text-ink-soft">
            {msg(
              'The QR code opens in a new tab. Return here after payment to see the result.',
            )}
          </p>
        )}
        {phase !== 'paid' && phase !== 'loading' && (
          <button
            type="button"
            disabled={checking || checkout.isPending}
            className="btn btn-text"
            onClick={() => {
              if (checkout.isError) checkout.reset();
              refresh();
            }}
          >
            <RefreshCw
              size={16}
              aria-hidden
              className={checking ? 'animate-spin' : ''}
            />
            {checking ? msg('Checking…') : msg('Check status')}
          </button>
        )}
      </div>
    </section>
  );
}
