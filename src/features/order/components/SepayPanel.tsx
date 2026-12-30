import { msg } from '../../../shared/i18n/language.ts';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { prepare } from '../services/sepay';
import type { PlacedOrder } from '../types/orderType';
import {
  paymentChoiceStorage,
  type PaymentPhase,
} from '../utils/paymentChoice';
import { PaymentBlock } from './paymentBlock';

const phases: Record<PaymentPhase, { title: string; tone?: 'ok' | 'alert' }> = {
  pending: { title: msg('Awaiting payment') },
  loading: { title: msg('Checking payment') },
  unknown: { title: msg('Payment not verified') },
  paid: { title: msg('Paid'), tone: 'ok' },
  expired: { title: msg('Online payment expired'), tone: 'alert' },
  cancelled: { title: msg('Cancelled'), tone: 'alert' },
};

const BUTTON = 'shop-btn w-full sm:w-auto sm:min-w-[260px]';

export function SepayPanel({
  placed,
  refresh,
  checking,
  phase,
  countdown,
  autoRequest,
}: {
  placed: PlacedOrder;
  refresh: () => void;
  checking: boolean;
  phase: PaymentPhase;
  countdown: string;
  /** Request the QR code without a click, at most once per order. */
  autoRequest: boolean;
}) {
  const checkout = useMutation({
    mutationFn: () => prepare(placed),
    retry: false,
  });
  const [opened, setOpened] = useState(false);
  const { title, tone } = phases[phase];
  const pending = phase === 'pending';
  const orderId = placed.order.id;
  const requestQr = checkout.mutate;

  useEffect(() => {
    if (!autoRequest) return;
    // The timer skips the extra mount of StrictMode; the claim covers reloads.
    const timer = window.setTimeout(() => {
      if (paymentChoiceStorage.claimQrRequest(orderId)) requestQr();
    });
    return () => window.clearTimeout(timer);
  }, [autoRequest, orderId, requestQr]);

  return (
    <PaymentBlock
      title={pending && opened ? msg('Awaiting payment result') : title}
      tone={tone}
      amount={placed.order.pricing.grandTotal}
      busy={phase === 'loading'}
    >
      {pending && (
        <div>
          <p className="shop-sub">{msg('Time left to pay')}</p>
          <p role="timer" className="shop-price text-[40px] leading-12">
            {countdown}
          </p>
          {checkout.data && (
            <p>
              {msg('Pay before the time runs out, or the order is cancelled.')}
            </p>
          )}
        </div>
      )}
      {((pending && !checkout.data) || phase === 'expired') && (
        <p>
          {msg(
            'If you chose bank transfer when ordering, the order is cancelled when it is not paid in time. A cash on delivery order stays reserved until you create a QR code.',
          )}
        </p>
      )}
      {phase === 'paid' && (
        <p>{msg('SePay confirmed payment. No further payment is needed.')}</p>
      )}
      {phase === 'unknown' && (
        <p>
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
      {pending && checkout.isError && (
        <p
          role="alert"
          className="shop-note shop-note-alert text-sm leading-5 font-semibold"
        >
          {msg(
            'Could not generate QR code. Check payment status before retrying.',
          )}
        </p>
      )}
      {pending && opened && (
        <div role="status">
          <p>{msg('If you already paid, do not pay again.')}</p>
          <button
            type="button"
            disabled={checking}
            className="shop-link"
            onClick={() => setOpened(false)}
          >
            {msg('Not paid yet? View the QR code again.')}
          </button>
        </div>
      )}
      {pending && !opened && checkout.data && (
        <p className="shop-sub">
          {msg(
            'The QR code opens in a new tab. Return here after payment to see the result.',
          )}
        </p>
      )}
      {phase !== 'paid' && phase !== 'loading' && (
        <div className="flex flex-wrap gap-3">
          {pending &&
            !checkout.isError &&
            (checkout.data ? (
              <form
                action="https://pay-sandbox.sepay.vn/v1/checkout/init"
                target="_blank"
                rel="noopener noreferrer"
                method="post"
                hidden={opened}
                className="max-sm:w-full"
                onSubmit={() => setOpened(true)}
              >
                {Object.entries(checkout.data.fields).map(([name, value]) => (
                  <input key={name} type="hidden" name={name} value={value} />
                ))}
                <button className={BUTTON} type="submit" disabled={checking}>
                  {msg('View QR code on SePay')}
                </button>
              </form>
            ) : (
              <button
                type="button"
                disabled={checkout.isPending || checking}
                className={BUTTON}
                onClick={() => checkout.mutate()}
              >
                {checkout.isPending
                  ? msg('Generating QR code…')
                  : msg('Generate payment QR code')}
              </button>
            ))}
          <button
            type="button"
            disabled={checking || checkout.isPending}
            className={`${BUTTON} shop-btn-outline`}
            onClick={() => {
              if (checkout.isError) checkout.reset();
              refresh();
            }}
          >
            {checking ? msg('Checking…') : msg('Check status')}
          </button>
        </div>
      )}
      {pending && (
        <div className="shop-note text-sm leading-5">
          <p className="font-semibold">
            {msg('Test payment · Do not send real money')}
          </p>
          <p>{msg('Choose the simulated payment option in SePay Sandbox.')}</p>
          <p>{msg('This page updates when SePay confirms payment.')}</p>
        </div>
      )}
    </PaymentBlock>
  );
}
