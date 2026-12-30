import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Search, Tag } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useCoupons } from '../hooks/useCoupons';
import type { Coupon } from '../types/couponType';
import { CouponForm, uuidPattern } from './couponForm';

const money = new Intl.NumberFormat(uiLocale, {
  style: 'currency',
  currency: 'VND',
});
const date = new Intl.DateTimeFormat(uiLocale, { dateStyle: 'medium' });
const uuid = new RegExp(`^${uuidPattern}$`);
const scopeLabels = {
  ALL: msg('All products'),
  CATEGORY: msg('Selected categories'),
  PRODUCT: msg('Selected products'),
};
const statusLabels = {
  Active: msg('Active'),
  Scheduled: msg('Scheduled'),
  Expired: msg('Expired'),
  Disabled: msg('Disabled'),
};
const statusStyles = {
  Active: 'bg-emerald-50 text-emerald-800',
  Scheduled: 'bg-sky-50 text-sky-800',
  Expired: 'bg-amber-50 text-amber-900',
  Disabled: 'bg-neutral-100 text-neutral-700',
};

export function CouponManagement({ staffId }: { staffId: string }) {
  const [params, setParams] = useSearchParams();
  const linkedIds = [
    ...new Set(
      params
        .getAll('coupon')
        .map((id) => id.toLowerCase())
        .filter((id) => uuid.test(id)),
    ),
  ];
  const [page, setPage] = useState(0);
  const { rows, queries, pagination, lookup, save, disable, enable } =
    useCoupons(staffId, linkedIds, page);
  const [editor, setEditor] = useState<Coupon | 'new' | null>(null);
  const [disabling, setDisabling] = useState<Coupon | null>(null);
  const [now, setNow] = useState(Date.now);
  const busy =
    lookup.isPending || save.isPending || disable.isPending || enable.isPending;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = String(new FormData(event.currentTarget).get('id') ?? '')
      .trim()
      .toLowerCase();
    lookup.mutate(id, {
      onSuccess: (coupon) => setParams({ coupon: coupon.id }),
    });
  }

  return (
    <section className="space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <header className="flex flex-col items-start gap-4 sm:flex-row sm:justify-between">
        <div className="min-w-0">
          <h1 className="flex items-start gap-3 font-headline-md">
            <Tag aria-hidden="true" className="mt-1.5 size-5 shrink-0" />
            {msg('Coupons & Promotions')}
          </h1>
          <p className="mt-2 text-sm text-secondary">
            {msg('Manage discount codes, validity periods and product scope.')}
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            save.reset();
            setEditor('new');
          }}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg bg-primary px-4 text-sm text-on-primary disabled:opacity-50"
        >
          <Plus size={16} /> {msg('Create coupon')}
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
              {
                onSuccess: () => {
                  setEditor(null);
                  if (editor === 'new') {
                    setPage(0);
                    if (linkedIds.length) setParams({});
                  }
                },
              },
            )
          }
        />
      )}
      <form
        onSubmit={search}
        className="flex flex-col items-start gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:flex-row sm:items-end sm:px-5"
      >
        <label className="grid w-full gap-2 text-sm font-medium sm:max-w-sm">
          {msg('Coupon ID')}
          <input
            name="id"
            required
            className="h-10 w-full min-w-0 rounded-lg border border-neutral-300 bg-white px-3 font-normal"
            placeholder={msg('Enter a coupon ID')}
            pattern={uuidPattern}
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 text-sm disabled:opacity-50"
        >
          <Search aria-hidden="true" size={16} /> {msg('Find coupon')}
        </button>
      </form>
      {lookup.isError && (
        <p role="alert" className="text-sm text-error">
          {lookup.error.message}
        </p>
      )}
      {enable.isError && (
        <p role="alert" className="text-sm text-error">
          {enable.error.message}
        </p>
      )}
      {queries.some((query) => query.isError) && (
        <p role="alert" className="text-sm text-error">
          {msg('Some coupons could not be loaded.')}{' '}
          <button
            type="button"
            className="underline"
            onClick={() =>
              queries
                .filter((query) => query.isError)
                .forEach((query) => void query.refetch())
            }
          >
            {msg('Retry')}
          </button>
        </p>
      )}
      {disabling && (
        <div
          className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-300 bg-white p-4"
          aria-label={msg('Confirm coupon deactivation')}
        >
          <p className="flex-1 text-sm">
            {msg('Disable')} <strong>{disabling.code}</strong>?
          </p>
          <button
            type="button"
            disabled={disable.isPending}
            className="px-3 py-2 text-sm underline"
            onClick={() => setDisabling(null)}
          >
            {msg('Keep active')}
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
            {disable.isPending ? msg('Disabling…') : msg('Confirm disable')}
          </button>
          {disable.isError && (
            <p role="alert" className="w-full text-sm text-error">
              {disable.error.message}
            </p>
          )}
        </div>
      )}
      <div className="rounded-xl border border-neutral-200 bg-white">
        <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <h2 id="coupon-table-title" className="text-sm font-semibold">
            {linkedIds.length ? msg('Opened coupons') : msg('All coupons')}
          </h2>
          {linkedIds.length > 0 && (
            <button
              type="button"
              className="text-sm underline"
              onClick={() => {
                lookup.reset();
                setParams({});
              }}
            >
              {msg('Back to all coupons')}
            </button>
          )}
        </div>
        <div
          role="region"
          aria-labelledby="coupon-table-title"
          tabIndex={0}
          className="relative overflow-x-auto rounded-b-xl"
        >
          <table
            aria-labelledby="coupon-table-title"
            className="w-full min-w-[52rem] text-left text-sm"
          >
            <thead className="border-b border-neutral-200 bg-surface-container-low text-secondary">
              <tr>
                {[
                  msg('Coupon'),
                  msg('Discount'),
                  msg('Scope'),
                  msg('Validity'),
                  msg('Uses'),
                  msg('Status'),
                  msg('Actions'),
                ].map((label) => (
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3"
                    key={label}
                  >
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
                    <td className="px-4 py-3">
                      {scopeLabels[coupon.scopeType]}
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
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[status]}`}
                      >
                        {statusLabels[status]}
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
                        {msg('Edit')}
                        <span className="sr-only"> {coupon.code}</span>
                      </button>
                      {coupon.active ? (
                        <button
                          type="button"
                          disabled={busy}
                          className="text-error underline"
                          onClick={() => {
                            disable.reset();
                            enable.reset();
                            setDisabling(coupon);
                          }}
                        >
                          {msg('Disable')}
                          <span className="sr-only"> {coupon.code}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          className="text-emerald-700 underline"
                          onClick={() => {
                            enable.reset();
                            disable.reset();
                            enable.mutate(coupon.id);
                          }}
                        >
                          {msg('Enable')}
                          <span className="sr-only"> {coupon.code}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!rows.length && !queries.some((query) => query.isError) && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-secondary"
                  >
                    {queries.some((query) => query.isPending)
                      ? msg('Loading coupons…')
                      : msg('No coupons yet. Create a coupon to get started.')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {pagination && pagination.totalPages > 1 && (
          <nav
            aria-label={msg('Coupon pages')}
            className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-4 py-3 text-sm sm:px-5"
          >
            <span>
              {msg('Page')} {pagination.page + 1} {msg('of')}{' '}
              {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className="rounded-lg border border-neutral-300 px-3 py-2 disabled:opacity-50"
                disabled={pagination.first || busy}
                onClick={() => setPage(page - 1)}
              >
                {msg('Previous')}
              </button>
              <button
                type="button"
                className="rounded-lg border border-neutral-300 px-3 py-2 disabled:opacity-50"
                disabled={pagination.last || busy}
                onClick={() => setPage(page + 1)}
              >
                {msg('Next')}
              </button>
            </div>
          </nav>
        )}
      </div>
    </section>
  );
}
