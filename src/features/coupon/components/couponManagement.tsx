import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Tag } from 'lucide-react';
import { useCoupons } from '../hooks/useCoupons';
import type { Coupon } from '../types/couponType';
import { CouponForm, uuidPattern } from './couponForm';

const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});
const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });

export function CouponManagement({ staffId }: { staffId: string }) {
  const { rows, queries, lookup, save, disable } = useCoupons(staffId);
  const [editor, setEditor] = useState<Coupon | 'new' | null>(null);
  const [disabling, setDisabling] = useState<Coupon | null>(null);
  const [now, setNow] = useState(Date.now);
  const busy = lookup.isPending || save.isPending || disable.isPending;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = String(new FormData(event.currentTarget).get('id') ?? '')
      .trim()
      .toLowerCase();
    lookup.mutate(id);
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 font-headline-lg">
            <Tag aria-hidden="true" /> Coupons & Promotions
          </h1>
          <p className="mt-2 text-sm text-secondary">
            Manage discount codes, validity periods and product scope.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            save.reset();
            setEditor('new');
          }}
          className="inline-flex items-center gap-2 bg-primary px-4 py-2.5 text-sm text-on-primary"
        >
          <Plus size={16} /> Create coupon
        </button>
      </header>
      {editor && (
        <CouponForm
          key={editor === 'new' ? editor : editor.id}
          coupon={editor === 'new' ? undefined : editor}
          busy={save.isPending}
          error={save.error?.message}
          onClose={() => setEditor(null)}
          onSubmit={(command) =>
            save.mutate(
              { command, id: editor === 'new' ? undefined : editor.id },
              { onSuccess: () => setEditor(null) },
            )
          }
        />
      )}
      <form onSubmit={search} className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">
          Find an existing coupon by ID
          <input
            name="id"
            required
            className="w-full min-w-64 rounded-lg border border-neutral-300 bg-white p-2"
            pattern={uuidPattern}
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="border border-neutral-300 bg-white px-4 py-2 text-sm"
        >
          Find coupon
        </button>
      </form>
      {lookup.isError && (
        <p role="alert" className="text-sm text-error">
          {lookup.error.message}
        </p>
      )}
      {queries.some((query) => query.isError) && (
        <p role="alert" className="text-sm text-error">
          Some previously opened coupons could not be loaded.{' '}
          <button
            type="button"
            className="underline"
            onClick={() =>
              queries
                .filter((query) => query.isError)
                .forEach((query) => void query.refetch())
            }
          >
            Retry
          </button>
        </p>
      )}
      {disabling && (
        <div
          className="flex flex-wrap items-center gap-3 border border-neutral-300 bg-white p-4"
          aria-label="Confirm coupon deactivation"
        >
          <p className="flex-1 text-sm">
            Disable <strong>{disabling.code}</strong>?
          </p>
          <button
            type="button"
            disabled={disable.isPending}
            className="px-3 py-2 text-sm underline"
            onClick={() => setDisabling(null)}
          >
            Keep active
          </button>
          <button
            type="button"
            disabled={disable.isPending}
            className="bg-error px-3 py-2 text-sm text-on-error"
            onClick={() =>
              disable.mutate(disabling.id, {
                onSuccess: () => setDisabling(null),
              })
            }
          >
            {disable.isPending ? 'Disabling…' : 'Confirm disable'}
          </button>
          {disable.isError && (
            <p role="alert" className="w-full text-sm text-error">
              {disable.error.message}
            </p>
          )}
        </div>
      )}
      <div className="overflow-x-auto border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <caption className="px-4 py-3 text-left font-medium">
            Recently opened coupons
          </caption>
          <thead className="border-b border-neutral-200 bg-surface-container-low text-secondary">
            <tr>
              {[
                'Code',
                'Discount',
                'Scope',
                'Validity',
                'Uses',
                'Status',
                'Actions',
              ].map((label) => (
                <th scope="col" className="px-4 py-3" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((coupon) => {
              const status = !coupon.active
                ? 'Disabled'
                : now >= Date.parse(coupon.endsAt)
                  ? 'Expired'
                  : now < Date.parse(coupon.startsAt)
                    ? 'Scheduled'
                    : 'Active';
              return (
                <tr className="border-b border-neutral-100" key={coupon.id}>
                  <td className="px-4 py-3 font-semibold">
                    <div>{coupon.code}</div>
                    <div className="mt-1 text-xs font-normal text-secondary">
                      {coupon.id}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {coupon.discountType === 'PERCENTAGE'
                      ? `${coupon.value}%`
                      : money.format(coupon.value)}
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {coupon.scopeType.toLowerCase()}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {date.format(new Date(coupon.startsAt))} –{' '}
                    {date.format(new Date(coupon.endsAt))}
                  </td>
                  <td className="px-4 py-3">
                    {coupon.usedCount}
                    {coupon.usageLimit !== null && ` / ${coupon.usageLimit}`}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-pill bg-neutral-100 px-2 py-1">
                      {status}
                    </span>
                  </td>
                  <td className="space-x-3 whitespace-nowrap px-4 py-3">
                    <button
                      type="button"
                      disabled={busy}
                      className="underline"
                      onClick={() => {
                        save.reset();
                        setEditor(coupon);
                      }}
                    >
                      Edit<span className="sr-only"> {coupon.code}</span>
                    </button>
                    {coupon.active && (
                      <button
                        type="button"
                        disabled={busy}
                        className="text-error underline"
                        onClick={() => {
                          disable.reset();
                          setDisabling(coupon);
                        }}
                      >
                        Disable<span className="sr-only"> {coupon.code}</span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-secondary"
                >
                  {queries.some((query) => query.isPending)
                    ? 'Loading coupons…'
                    : 'Find a coupon by ID or create your first coupon.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
