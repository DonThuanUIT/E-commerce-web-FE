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
    <div>
      <div className="flex items-center gap-4 py-5 text-sm text-ink-soft">
        <span aria-hidden className="h-px flex-1 bg-line" />
        {msg('Or')}
        <span aria-hidden className="h-px flex-1 bg-line" />
      </div>
      <div
        className={`grid gap-3 ${options.length > 1 ? 'sm:grid-cols-2' : ''}`}
      >
        {options.map((option) => (
          <button
            key={option.provider}
            type="button"
            disabled={leaving}
            onClick={() => start(option)}
            className="btn btn-outline px-3"
          >
            {OAUTH_BRANDS[option.provider].icon}
            {msg('Continue with {0}', OAUTH_BRANDS[option.provider].name)}
          </button>
        ))}
      </div>
    </div>
  );
}
