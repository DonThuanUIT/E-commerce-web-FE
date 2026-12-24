import { msg } from '../../shared/i18n/language.ts';
import { Link, useLocation } from 'react-router-dom';
import { StorefrontLayout } from '../../shared/layouts/StorefrontLayout';

/** Shown for every URL that no route matches. */
export default function NotFoundPage() {
  const { pathname } = useLocation();

  if (pathname.startsWith('/admin/')) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-start justify-center px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight text-black sm:text-4xl">
          {msg('Page not found')}
        </h1>
        <p className="mt-4 text-base leading-7 text-neutral-600">
          {msg('Address')}{' '}
          <span className="font-medium break-all text-black">{pathname}</span>{' '}
          {msg('does not exist or has moved. Check the link and try again.')}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/admin"
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-black px-5 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            {msg('Back to admin')}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <StorefrontLayout>
      <main className="shop-wrap shop-page desk:pt-16 desk:pb-40">
        <h1 className="shop-h1 shop-title max-sm:pb-4">
          {msg('Page not found')}
        </h1>
        <p className="max-w-160 pt-6 text-pretty wrap-anywhere sm:pt-8">
          {msg('Address')} <b className="font-semibold">{pathname}</b>{' '}
          {msg('does not exist or has moved. Check the link and try again.')}
        </p>
        <div className="flex flex-wrap gap-3 pt-7">
          <Link to="/products" className="shop-btn max-sm:flex-[1_1_140px]">
            {msg('View products')}
          </Link>
          <Link
            to="/track-order"
            className="shop-btn shop-btn-outline max-sm:flex-[1_1_140px]"
          >
            {msg('Track order')}
          </Link>
        </div>
      </main>
    </StorefrontLayout>
  );
}
