import { msg } from '../../../shared/i18n/language.ts';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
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
    color: 'bg-amber-50 text-amber-800',
  },
  loading: {
    title: msg('Checking payment'),
    icon: RefreshCw,
    color: 'bg-blue-50 text-blue-800',
  },
  unknown: {
    title: msg('Payment not verified'),
    icon: CircleAlert,
    color: 'bg-rose-50 text-rose-800',
  },
  paid: {
    title: msg('Paid'),
    icon: CheckCircle2,
    color: 'bg-emerald-50 text-emerald-800',
  },
  expired: {
    title: msg('Online payment expired'),
    icon: Hourglass,
    color: 'bg-neutral-100 text-neutral-700',
  },
  cancelled: {
    title: msg('Order cancelled'),
    icon: CircleX,
    color: 'bg-neutral-100 text-neutral-700',
  },
};
export function SepayPanel({
  placed,
  refresh,
  checking,
  phase,
  countdown,
}: {
  placed: PlacedOrder;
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
  const button =
    'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-black px-4 text-sm font-semibold text-white disabled:opacity-50';
  return (
    <section
      className="overflow-hidden rounded-2xl border border-stone-200 bg-white text-center shadow-sm"
      aria-label={msg('Order payment')}
    >
      <div className="flex flex-col items-center gap-3 bg-stone-50 px-4 py-6">
        <div
          className={'grid size-12 place-items-center rounded-full ' + color}
        >
          <Icon size={26} aria-hidden />
        </div>
        <h1
          aria-live="polite"
          className="text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          {pending && opened ? msg('Awaiting payment result') : title}
        </h1>
        <p className="text-sm text-neutral-600">
          {msg('Order code')}{' '}
          <strong className="font-mono text-black">
            {placed.order.orderCode}
          </strong>
        </p>
      </div>
      <div className="mx-auto max-w-md space-y-4 p-5 sm:p-7">
        <p className="text-3xl font-semibold tracking-tight">
          {formatVND(placed.order.pricing.grandTotal)}
        </p>
        {pending && (
          <div className="flex flex-wrap justify-center gap-x-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
            {msg('Time left to pay')}{' '}
            <strong className="tabular-nums">{countdown}</strong>
          </div>
        )}
        {(pending || phase === 'expired') && (
          <p className="text-sm leading-6 text-neutral-600">
            {msg(
              'Without a QR code, your order remains reserved for cash on delivery. If you generate a QR code and miss the payment deadline, the order will be cancelled.',
            )}
          </p>
        )}
        {phase === 'paid' && (
          <p className="text-sm text-emerald-800">
            {msg('SePay confirmed payment. No further payment is needed.')}
          </p>
        )}
        {phase === 'unknown' && (
          <p className="text-sm text-rose-800">
            {msg(
              'Check the status first. If you already paid, do not pay again.',
            )}
          </p>
        )}
        {(phase === 'expired' || phase === 'cancelled') && (
          <p className="text-sm leading-6">
            {msg(
              'Do not reuse the old QR code. If you paid, contact support with your order number.',
            )}
          </p>
        )}
        {pending && (
          <p className="text-sm leading-6 text-neutral-600">
            <strong className="block text-neutral-900">
              {msg('Test payment · Do not send real money')}
            </strong>
            {msg('Choose the simulated payment option in SePay Sandbox.')}
          </p>
        )}
        {pending && checkout.isError && (
          <p role="alert" className="text-sm text-rose-700">
            {msg(
              'Could not generate QR code. Check payment status before retrying.',
            )}
          </p>
        )}
        {pending && opened && (
          <div role="status" className="space-y-2 text-sm leading-6">
            <p>
              {msg('This page updates when SePay confirms payment.')}
              <strong className="block">
                {msg('If you already paid, do not pay again.')}
              </strong>
            </p>
            <button
              type="button"
              disabled={checking}
              className="min-h-11 underline underline-offset-4 disabled:opacity-60"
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
              <button className={button} type="submit" disabled={checking}>
                {msg('View QR code on SePay')} <ExternalLink size={16} />
              </button>
            </form>
          ) : (
            <button
              type="button"
              disabled={checkout.isPending || checking}
              className={button}
              onClick={() => checkout.mutate()}
            >
              {checkout.isPending
                ? msg('Generating QR code…')
                : msg('Generate payment QR code')}
            </button>
          ))}
        {pending && !opened && checkout.data && (
          <p className="text-sm text-neutral-600">
            {msg(
              'The QR code opens in a new tab. Return here after payment to see the result.',
            )}
          </p>
        )}
        {phase !== 'paid' && phase !== 'loading' && (
          <button
            type="button"
            disabled={checking || checkout.isPending}
            className="inline-flex min-h-11 items-center justify-center gap-2 text-sm font-medium disabled:opacity-60"
            onClick={() => {
              if (checkout.isError) checkout.reset();
              refresh();
            }}
          >
            <RefreshCw size={16} className={checking ? 'animate-spin' : ''} />
            {checking ? msg('Checking…') : msg('Check status')}
          </button>
        )}
      </div>
    </section>
  );
}
