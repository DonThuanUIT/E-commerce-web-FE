import { msg } from '../../shared/i18n/language.ts';
import { Link, useLocation } from 'react-router-dom';
import { StorefrontLayout } from '../../shared/layouts/StorefrontLayout';

const PRIMARY =
  'inline-flex min-h-11 items-center justify-center rounded-xs bg-wine px-5 text-sm font-semibold text-white hover:bg-wine-deep';

/** Shown for every URL that no route matches. */
export default function NotFoundPage() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin/');

  if (!isAdmin)
    return (
      <StorefrontLayout>
        <main className="page-frame flex min-h-[60vh] flex-col items-start justify-center py-16">
          <h1 className="type-h1">{msg('Page not found')}</h1>
          <p className="mt-4 max-w-xl text-ink-soft">
            {msg('Address')}{' '}
            <span className="font-semibold break-all text-ink">{pathname}</span>{' '}
            {msg('does not exist or has moved. Check the link and try again.')}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/products" className="btn btn-primary">
              {msg('View products')}
            </Link>
            <Link to="/track-order" className="btn btn-outline">
              {msg('Track order')}
            </Link>
          </div>
        </main>
      </StorefrontLayout>
    );

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-start justify-center px-6 py-16">
      <h1 className="text-3xl font-semibold text-ink sm:text-4xl">
        {msg('Page not found')}
      </h1>
      <p className="mt-4 text-base leading-7 text-ink-soft">
        {msg('Address')}{' '}
        <span className="font-medium break-all text-ink">{pathname}</span>{' '}
        {msg('does not exist or has moved. Check the link and try again.')}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/admin" className={PRIMARY}>
          {msg('Back to admin')}
        </Link>
      </div>
    </main>
  );
}
