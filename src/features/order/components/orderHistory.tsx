import { useState } from 'react';
import { ArrowUpRight, Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useOrders } from '../hooks/useOrders';
import { formatOrderAmount, formatOrderDate } from '../utils/orderPresentation';
import { AccountOrderLayout } from './accountOrderLayout';

export function OrderHistory() {
  const orders = useOrders();
  const [filter, setFilter] = useState('ALL');
  const allOrders = orders.data ?? [];
  const statuses = [
    ...new Map(
      allOrders.map((order) => [order.status.code, order.status.name]),
    ).entries(),
  ];
  const visible =
    filter === 'ALL'
      ? allOrders
      : allOrders.filter((order) => order.status.code === filter);

  return (
    <AccountOrderLayout>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6">
        <h1 className="font-serif text-4xl sm:text-5xl">Order History</h1>
        {allOrders.length > 0 && (
          <label className="grid gap-1 text-xs text-neutral-600">
            Order status
            <select
              className="border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="ALL">All orders</option>
              {statuses.map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {orders.isPending && (
        <p className="py-6" role="status">
          Loading your orders…
        </p>
      )}
      {orders.isError && (
        <p className="py-6 text-error" role="alert">
          {orders.error.message}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => void orders.refetch()}
          >
            Try again
          </button>
        </p>
      )}
      {orders.isSuccess && visible.length === 0 && (
        <div className="my-6 grid justify-items-center gap-4 border border-neutral-200 bg-white p-10 text-center">
          <Package aria-hidden="true" />
          <p>
            {allOrders.length
              ? 'No orders match this status.'
              : 'You have no orders yet.'}
          </p>
          {!allOrders.length && (
            <Link to="/products" className="underline underline-offset-4">
              Explore the collection
            </Link>
          )}
        </div>
      )}
      <div className="space-y-5 py-6">
        {visible.map((order) => (
          <article
            key={order.id}
            className="border border-neutral-200 bg-white"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-200 px-5 py-4">
              <div>
                <h2 className="font-serif text-2xl">{order.orderCode}</h2>
                <p className="mt-1 text-sm text-neutral-600">
                  {formatOrderDate(order.placedAt)}
                </p>
              </div>
              <span className="bg-neutral-100 px-3 py-1 text-xs">
                {order.status.name}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 p-5">
              {order.firstItem?.imageUrl && (
                <img
                  src={order.firstItem.imageUrl}
                  alt=""
                  className="h-20 w-16 bg-neutral-100 object-cover"
                />
              )}
              <div className="min-w-40 flex-1">
                <p>{order.firstItem?.productName ?? 'Order items'}</p>
                <p className="mt-1 text-sm text-neutral-600">
                  {order.totalItems} item(s) · {order.paymentStatus.name}
                </p>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium">
                  {formatOrderAmount(order.grandTotal)}
                </p>
                <Link
                  to={`/account/orders/${order.id}`}
                  className="inline-flex items-center gap-1 text-sm underline underline-offset-4"
                  aria-label={`View details for ${order.orderCode}`}
                >
                  View details <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </AccountOrderLayout>
  );
}
