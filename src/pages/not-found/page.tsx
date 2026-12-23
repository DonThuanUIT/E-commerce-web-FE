import { msg } from '../../shared/i18n/language.ts';
import { Link, useLocation } from 'react-router-dom';
import { StorefrontLayout } from '../../shared/layouts/StorefrontLayout';

const PRIMARY =
  'inline-flex min-h-11 items-center justify-center rounded-md bg-black px-5 text-sm font-semibold text-white hover:bg-neutral-800';
const SECONDARY =
  'inline-flex min-h-11 items-center justify-center rounded-md border border-neutral-300 px-5 text-sm font-semibold text-black hover:border-black';

/** Shown for every URL that no route matches. */
export default function NotFoundPage() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin/');

  const content = (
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
        {isAdmin ? (
          <Link to="/admin" className={PRIMARY}>
            {msg('Back to admin')}
          </Link>
        ) : (
          <>
            <Link to="/products" className={PRIMARY}>
              {msg('View products')}
            </Link>
            <Link to="/track-order" className={SECONDARY}>
              {msg('Track order')}
            </Link>
          </>
        )}
      </div>
    </main>
  );

  return isAdmin ? content : <StorefrontLayout>{content}</StorefrontLayout>;
}
