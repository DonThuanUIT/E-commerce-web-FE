import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useOrderDetail } from '../hooks/useOrders';
import { formatOrderAmount, formatOrderDate } from '../utils/orderPresentation';
import { AccountOrderLayout } from './accountOrderLayout';
import { CancelOrderPanel } from './cancelOrderPanel';

export function CustomerOrderDetail({ orderId }: { orderId: string }) {
  const order = useOrderDetail(orderId);
  const data = order.data;

  return (
    <AccountOrderLayout>
      <Link
        to="/account/orders"
        className="inline-flex items-center gap-2 text-sm underline-offset-4 hover:underline"
      >
        <ArrowLeft size={16} /> Order History
      </Link>
      {order.isPending && (
        <p className="mt-5" role="status">
          Loading order…
        </p>
      )}
      {order.isError && (
        <p className="mt-5 text-error" role="alert">
          {order.error.message}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => void order.refetch()}
          >
            Try again
          </button>
        </p>
      )}
      {data && (
        <>
          <header className="mt-5 flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-6">
            <div>
              <h1 className="font-serif text-4xl sm:text-5xl">
                {data.orderCode}
              </h1>
              <p className="mt-2 text-sm text-neutral-600">
                Placed {formatOrderDate(data.placedAt)}
              </p>
            </div>
            <div className="space-y-2 text-right text-sm">
              <p className="bg-neutral-100 px-3 py-1">{data.status.name}</p>
              <p className="text-neutral-600">{data.paymentStatus.name}</p>
            </div>
          </header>
          {['PENDING', 'CONFIRMED'].includes(data.status.code) && (
            <section className="mt-5" aria-label="Order actions">
              <CancelOrderPanel key={data.id} orderId={data.id} />
            </section>
          )}
          {['DELIVERED', 'COMPLETED'].includes(data.status.code) && (
            <Link
              to={`/account/orders/${data.id}/return`}
              className="mt-5 inline-block border border-neutral-300 bg-white px-4 py-2 text-sm"
            >
              Request a return or exchange
            </Link>
          )}
          {data.cancelledAt && (
            <p
              role="status"
              className="mt-5 border border-neutral-200 bg-white p-4 text-sm"
            >
              Cancelled on {formatOrderDate(data.cancelledAt)}
              {data.cancelReason && ` · ${data.cancelReason}`}
            </p>
          )}
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_17rem]">
            <section className="border border-neutral-200 bg-white p-5">
              <h2 className="border-b border-neutral-200 pb-4 font-serif text-2xl">
                Items
              </h2>
              <ul className="divide-y divide-neutral-200">
                {data.items.map((item) => (
                  <li key={item.id} className="flex items-start gap-4 py-4">
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt=""
                        className="h-20 w-16 bg-neutral-100 object-cover"
                      />
                    )}
                    <div className="flex-1">
                      <p className="font-medium">{item.productName}</p>
                      <p className="mt-1 text-sm text-neutral-600">
                        {item.attributesSummary || item.sku}
                      </p>
                      <p className="mt-1 text-sm text-neutral-600">
                        Qty {item.quantity} ·{' '}
                        {formatOrderAmount(item.unitPrice)}
                      </p>
                    </div>
                    <p className="text-sm font-medium">
                      {formatOrderAmount(item.lineTotal)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
            <div className="space-y-5">
              <section className="border border-neutral-200 bg-white p-5">
                <h2 className="font-serif text-2xl">Delivery</h2>
                <address className="mt-3 space-y-1 text-sm not-italic">
                  <p className="font-medium">{data.recipient.name}</p>
                  <p>{data.recipient.phone}</p>
                  <p>{data.recipient.address}</p>
                  {data.recipient.note && <p>{data.recipient.note}</p>}
                </address>
              </section>
              <section className="border border-neutral-200 bg-white p-5">
                <h2 className="font-serif text-2xl">Order Summary</h2>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt>Subtotal</dt>
                    <dd>{formatOrderAmount(data.pricing.subtotal)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Shipping</dt>
                    <dd>{formatOrderAmount(data.pricing.shippingFee)}</dd>
                  </div>
                  {data.pricing.discountTotal > 0 && (
                    <div className="flex justify-between gap-3">
                      <dt>
                        Discount
                        {data.pricing.couponCode &&
                          ` (${data.pricing.couponCode})`}
                      </dt>
                      <dd>−{formatOrderAmount(data.pricing.discountTotal)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-3 border-t border-neutral-200 pt-2 font-semibold">
                    <dt>Total</dt>
                    <dd>{formatOrderAmount(data.pricing.grandTotal)}</dd>
                  </div>
                </dl>
              </section>
            </div>
          </div>
        </>
      )}
    </AccountOrderLayout>
  );
}
