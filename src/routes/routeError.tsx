import { msg } from '../shared/i18n/language.ts';
import { useEffect } from 'react';
import { useRouteError } from 'react-router-dom';

/**
 * Replaces React Router's developer error screen. Uses no layout and plain links, because the
 * layout may be what failed and a full page load also fetches fresh files after a deploy.
 */
export function RouteError() {
  const error = useRouteError();
  useEffect(() => console.error(error), [error]);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-start justify-center px-6 py-16 font-storefront">
      <h1 className="text-3xl font-semibold tracking-tight text-black sm:text-4xl">
        {msg('Something went wrong')}
      </h1>
      <p role="alert" className="mt-4 text-base leading-7 text-neutral-600">
        {msg(
          'This page could not be displayed. Reload it or return home and try again later.',
        )}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-11 cursor-pointer rounded-md bg-black px-5 text-sm font-semibold text-white hover:bg-neutral-800"
        >
          {msg('Reload page')}
        </button>
        <a
          href="/"
          className="inline-flex min-h-11 items-center rounded-md border border-neutral-300 px-5 text-sm font-semibold text-black hover:border-black"
        >
          {msg('Back to home')}
        </a>
      </div>
    </main>
  );
}
