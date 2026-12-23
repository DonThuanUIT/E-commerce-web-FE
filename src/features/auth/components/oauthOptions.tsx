import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { msg } from '../../../shared/i18n/language.ts';
import { useOAuthProviders } from '../hooks/useOAuthProviders';
import type { OAuthProvider } from '../types/auth';
import { OAUTH_BRANDS } from '../utils/oauthBrands';
import { rememberOAuthStart } from '../utils/oauthStart';

/**
 * Google and Facebook buttons below the sign-in and registration forms.
 *
 * Shows only the providers the backend offers, and nothing while they load, when
 * there are none or when the list cannot be read: the form above keeps working.
 * Keeps the page's `redirect` parameter for after the sign-in.
 */
export function OAuthOptions() {
  const [searchParams] = useSearchParams();
  const [leaving, setLeaving] = useState(false);
  const options = useOAuthProviders();

  // Going back from the provider can restore this page with its buttons still disabled.
  useEffect(() => {
    const enable = () => setLeaving(false);
    window.addEventListener('pageshow', enable);
    return () => window.removeEventListener('pageshow', enable);
  }, []);

  if (!options.length) return null;

  function start(option: OAuthProvider) {
    setLeaving(true);
    rememberOAuthStart(searchParams.get('redirect'));
    window.location.assign(option.authorizationUrl);
  }

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3 text-xs text-neutral-600">
        <span aria-hidden className="h-px flex-1 bg-neutral-200" />
        {msg('Or')}
        <span aria-hidden className="h-px flex-1 bg-neutral-200" />
      </div>
      <div
        className={`mt-4 grid gap-3 ${options.length > 1 ? 'sm:grid-cols-2' : ''}`}
      >
        {options.map((option) => (
          <button
            key={option.provider}
            type="button"
            disabled={leaving}
            onClick={() => start(option)}
            className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-60"
          >
            {OAUTH_BRANDS[option.provider].icon}
            {msg('Continue with {0}', OAUTH_BRANDS[option.provider].name)}
          </button>
        ))}
      </div>
    </div>
  );
}
