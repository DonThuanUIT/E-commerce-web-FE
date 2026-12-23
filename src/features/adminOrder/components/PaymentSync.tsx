import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { formatAdminVND } from '../utils/adminOrderFormatters';
import { RefreshCw, CircleAlert, CheckCircle2, Clock } from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { staffAxios } from '../../staffAuth/services/staffAxios';
import { useStaffAuthStore } from '../../staffAuth/stores/useStaffAuthStore';
import { adminOrderKeys } from '../hooks/useAdminOrders';
import type { AdminOrderDetail } from '../types/adminOrderType';
import type { ApiResponse } from '../../../shared/types/apiType';
import { matchesOrder, type SepayStatus } from '../../order/utils/sepayStatus';

function pendingTransfer(order: AdminOrderDetail) {
  if (
    order.paymentStatus.code !== 'UNPAID' ||
    !['PENDING', 'CANCELLED'].includes(order.status.code)
  )
    return;
  return order.payments.find(
    (p) =>
      p.provider === 'SEPAY_SANDBOX' &&
      p.methodCode === 'BANK_TRANSFER' &&
      p.statusCode === 'PENDING',
  );
}

export function PaymentSyncShortcut({ order }: { order: AdminOrderDetail }) {
  const staff = useStaffAuthStore((s) => s.staff);
  if (
    !staff?.permissions.includes('order:write') ||
    !pendingTransfer(order)?.expiresAt
  )
    return null;
  return (
    <button
      type="button"
      className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-outline-variant text-sm font-medium md:hidden"
      onClick={() => {
        const panel = document.getElementById('sepay-sync');
        panel?.focus({ preventScroll: true });
        panel?.scrollIntoView({ block: 'center' });
      }}
    >
      <RefreshCw size={16} aria-hidden />
      {msg('Go to SePay payment')}
    </button>
  );
}

export function PaymentSync({ order }: { order: AdminOrderDetail }) {
  const staff = useStaffAuthStore((s) => s.staff);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10000);
    return () => window.clearInterval(timer);
  }, []);
  const cache = useQueryClient();
  const sync = useMutation({
    retry: false,
    mutationFn: async () => {
      const { data } = await staffAxios.post<ApiResponse<SepayStatus>>(
        '/v1/admin/orders/' + order.id + '/payments/sync',
      );
      const result = data.data;
      if (
        !data.success ||
        !matchesOrder(result, order) ||
        (result.paymentStatus !== 'PAID' && result.paymentStatus !== 'UNPAID')
      )
        throw new Error(msg('Could not match transaction to order.'));
      return { status: result.paymentStatus, checkedAt: new Date() };
    },
    onSettled: () => cache.invalidateQueries({ queryKey: adminOrderKeys.all }),
  });
  if (!staff?.permissions.includes('order:write')) return null;
  const confirmed = sync.data?.status === 'PAID';
  if (order.paymentStatus.code === 'PAID' && confirmed)
    return (
      <p
        role="status"
        className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"
      >
        <CheckCircle2 size={18} />
        {msg('SePay payment confirmed.')}
      </p>
    );
  const payment = pendingTransfer(order);
  if (!payment?.expiresAt) return null;
  const closed =
    order.status.code === 'CANCELLED' || Date.parse(payment.expiresAt) <= now;
  const latePayment =
    sync.error instanceof ApiRequestError &&
    sync.error.code === 'PAID_AFTER_ORDER_CLOSED';

  const Icon = sync.isPending
    ? RefreshCw
    : sync.isError
      ? CircleAlert
      : confirmed
        ? CheckCircle2
        : Clock;
  const message = latePayment
    ? closed
      ? msg('SePay received payment but the order expired or was cancelled.')
      : msg('SePay received payment but the order could not be confirmed.')
    : sync.isPending
      ? msg('Checking SePay…')
      : sync.isError
        ? msg('Could not verify transaction.')
        : confirmed
          ? msg('SePay confirmed payment.')
          : sync.isSuccess
            ? msg('SePay has not confirmed payment for this order.')
            : closed
              ? msg('Order cancelled or expired.')
              : msg('Awaiting SePay confirmation.');
  return (
    <section
      id="sepay-sync"
      tabIndex={-1}
      aria-label={msg('SePay payment')}
      className="space-y-3 rounded-lg border border-neutral-200 p-3 text-sm"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-secondary">
          {msg('SePay Sandbox')}
        </span>
        <strong className="text-base tabular-nums">
          {formatAdminVND(payment.amount)}
        </strong>
      </div>
      <div className="flex flex-wrap justify-between gap-1 text-xs text-secondary">
        <span className="font-mono">{order.orderCode}</span>
        {sync.data && (
          <time dateTime={sync.data.checkedAt.toISOString()}>
            {msg('Last checked')}{' '}
            {sync.data.checkedAt.toLocaleTimeString(uiLocale)}
          </time>
        )}
      </div>
      <div
        role="status"
        className={
          'flex items-start gap-2 rounded-md p-3 leading-5 ' +
          (sync.isError
            ? 'bg-rose-50 text-rose-900'
            : confirmed
              ? 'bg-emerald-50 text-emerald-900'
              : sync.isPending
                ? 'bg-blue-50 text-blue-900'
                : 'bg-amber-50 text-amber-950')
        }
      >
        <Icon
          size={18}
          className={
            'mt-0.5 shrink-0 ' + (sync.isPending ? 'animate-spin' : '')
          }
          aria-hidden
        />
        <div>
          <strong>{message}</strong>
          {!sync.isPending && (
            <p className="mt-1">
              {latePayment ? (
                <>
                  {msg('Do not ask the customer to pay again.')}{' '}
                  <strong>
                    {msg('Check the transaction to arrange a refund.')}
                  </strong>
                </>
              ) : sync.isError ? (
                msg('Check SePay directly before proceeding.')
              ) : confirmed ? (
                msg('Reload for the latest order status.')
              ) : closed ? (
                msg('Check if SePay received a late payment.')
              ) : (
                msg(
                  'Only update when SePay confirms the matching order and amount.',
                )
              )}
            </p>
          )}
        </div>
      </div>
      {!confirmed && (
        <button
          type="button"
          disabled={sync.isPending}
          onClick={() => sync.mutate()}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-on-surface px-3 py-2 text-sm font-medium text-surface disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={sync.isPending ? 'animate-spin' : ''}
          />
          {sync.isPending
            ? msg('Checking…')
            : closed || latePayment
              ? msg('Check transaction')
              : msg('Check and update payment')}
        </button>
      )}
    </section>
  );
}
