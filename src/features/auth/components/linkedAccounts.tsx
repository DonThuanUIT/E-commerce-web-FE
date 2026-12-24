import { useEffect, useState } from 'react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { msg } from '../../../shared/i18n/language.ts';
import { useOAuthProviders } from '../hooks/useOAuthProviders';
import { profileService, type Profile } from '../services/profileService';
import type { OAuthProvider } from '../types/auth';
import { OAUTH_BRANDS } from '../utils/oauthBrands';
import { rememberOAuthStart } from '../utils/oauthStart';

const BUTTON = 'shop-btn shop-btn-outline shop-btn-sm shrink-0';

interface LinkedAccountsProps {
  profile: Profile;
  className: string;
  /** Checks that no other tab switched customers; reloads the page when one did. */
  sameAccount: () => boolean;
  onUpdated: (profile: Profile) => void;
}

/**
 * Lets a customer add or remove Google and Facebook as ways to sign in.
 *
 * Shows providers that are linked or that the backend offers, and nothing when there
 * are none. The only way to sign in cannot be removed.
 */
export function LinkedAccounts({
  profile,
  className,
  sameAccount,
  onUpdated,
}: LinkedAccountsProps) {
  const available = useOAuthProviders();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  // Going back from the provider can restore this page with its buttons still disabled.
  useEffect(() => {
    const enable = () => setPending(false);
    window.addEventListener('pageshow', enable);
    return () => window.removeEventListener('pageshow', enable);
  }, []);

  const { linkedProviders } = profile;
  const onlyWayIn = !profile.hasPassword && linkedProviders.length === 1;
  const rows = (
    Object.keys(OAUTH_BRANDS) as OAuthProvider['provider'][]
  ).flatMap((provider) => {
    const linked = linkedProviders.includes(provider);
    const option = available.find((item) => item.provider === provider);
    return linked || option ? [{ provider, linked, option }] : [];
  });
  if (!rows.length) return null;

  async function link(option: OAuthProvider) {
    if (!sameAccount()) return;
    setPending(true);
    setError('');
    try {
      const url = await profileService.startLinking(option);
      rememberOAuthStart('/account/profile', true);
      window.location.assign(url);
    } catch (cause) {
      setError(failure(cause));
      setPending(false);
    }
  }

  async function unlink(provider: OAuthProvider['provider']) {
    const { name } = OAUTH_BRANDS[provider];
    if (
      !sameAccount() ||
      !window.confirm(
        msg('Unlink {0}? You can no longer sign in with it.', name),
      )
    )
      return;
    setPending(true);
    setError('');
    try {
      const updated = await profileService.unlinkProvider(provider);
      if (sameAccount()) onUpdated(updated);
    } catch (cause) {
      setError(failure(cause));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={className}>
      <h2 className="shop-h2">{msg('Linked accounts')}</h2>
      <p className="shop-sub pt-1">
        {msg('Sign in faster with an account you already have.')}
      </p>
      <ul className="mt-5 max-w-[480px] divide-y divide-line border-y border-line">
        {rows.map(({ provider, linked, option }) => {
          const { name } = OAUTH_BRANDS[provider];
          return (
            <li key={provider} className="flex items-center gap-4 py-4">
              <div className="min-w-0 flex-1">
                <p>{name}</p>
                <p className="shop-sub">
                  {linked ? msg('Linked') : msg('Not linked')}
                </p>
              </div>
              {linked ? (
                <button
                  type="button"
                  aria-label={msg('Unlink {0}', name)}
                  aria-describedby={onlyWayIn ? 'only-way-in' : undefined}
                  disabled={pending || onlyWayIn}
                  onClick={() => void unlink(provider)}
                  className={BUTTON}
                >
                  {msg('Unlink')}
                </button>
              ) : (
                option && (
                  <button
                    type="button"
                    aria-label={msg('Link {0}', name)}
                    disabled={pending}
                    onClick={() => void link(option)}
                    className={BUTTON}
                  >
                    {msg('Link')}
                  </button>
                )
              )}
            </li>
          );
        })}
      </ul>
      {onlyWayIn && (
        <p id="only-way-in" className="shop-hint max-w-[480px]">
          {msg('This is your only way to sign in, so it cannot be unlinked.')}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="shop-note shop-note-alert mt-4 max-w-[480px]"
        >
          {error}
        </p>
      )}
    </section>
  );
}

function failure(cause: unknown): string {
  if (cause instanceof ApiRequestError) {
    if (cause.status === 401) return msg('Session expired. Sign in again.');
    if (cause.code === 'OAUTH_LAST_SIGN_IN_METHOD')
      return msg('This is your only way to sign in, so it cannot be unlinked.');
  }
  return msg('Could not update linked accounts. Try again.');
}
