import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { msg } from '../../../shared/i18n/language.ts';
import { authService } from '../services/authService';
import type { OAuthProvider } from '../types/auth';
import { rememberOAuthStart } from '../utils/oauthStart';

const PROVIDERS: Record<
  OAuthProvider['provider'],
  { name: string; icon: ReactNode }
> = {
  google: {
    name: 'Google',
    icon: (
      <svg aria-hidden className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        />
      </svg>
    ),
  },
  facebook: {
    name: 'Facebook',
    icon: (
      <svg
        aria-hidden
        className="h-4 w-4 shrink-0 fill-[#1877F2]"
        viewBox="0 0 24 24"
      >
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
};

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
  const { data } = useQuery({
    queryKey: ['oauth-providers'],
    queryFn: ({ signal }) => authService.getOAuthProviders(signal),
    retry: false,
    staleTime: Infinity,
  });

  // Going back from the provider can restore this page with its buttons still disabled.
  useEffect(() => {
    const enable = () => setLeaving(false);
    window.addEventListener('pageshow', enable);
    return () => window.removeEventListener('pageshow', enable);
  }, []);

  const options = (data ?? []).filter(({ provider }) =>
    Object.hasOwn(PROVIDERS, provider),
  );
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
            {PROVIDERS[option.provider].icon}
            {msg('Continue with {0}', PROVIDERS[option.provider].name)}
          </button>
        ))}
      </div>
    </div>
  );
}
