import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleAlert, Loader2, Mail } from 'lucide-react';
import { LanguagePicker } from '../../../shared/i18n/languagePicker';
import { msg } from '../../../shared/i18n/language.ts';
import { completeOAuthSignIn } from '../services/oauthSignIn';
import { adoptCustomerCart } from '../utils/adoptCustomerCart';
import { EditorialHero } from './editorialHero';

const ACTION =
  'flex min-h-12 w-full items-center justify-center rounded-lg px-5 text-sm font-semibold';

/** Explains a result code of the backend's OAuth callback and what to do next. */
function failureMessage(code: string | null, linking: boolean): string {
  switch (code) {
    case 'EMAIL_VERIFICATION_REQUIRED':
      return msg(
        'We sent a verification link to your email. Open it, then sign in again.',
      );
    case 'OAUTH_ACCOUNT_LINK_REQUIRED':
      return msg(
        'This email already has an account. Sign in the way you did before, then link Google or Facebook in your profile.',
      );
    case 'OAUTH_EMAIL_REQUIRED':
      return msg('Allow access to your email address to continue.');
    case 'OAUTH_IDENTITY_CONFLICT':
      return msg(
        'This Google or Facebook account belongs to another customer.',
      );
    case 'UNAUTHORIZED':
      return linking
        ? msg('Your session has ended. Sign in again, then link the account.')
        : msg('This account cannot sign in. Contact support for help.');
    default:
      if (linking)
        return msg(
          'Linking was not completed within 2 minutes. Please try again.',
        );
      return msg('The sign-in was not completed. Please try again.');
  }
}

/** Page the backend returns to after Google or Facebook; opens the session or explains why not. */
export function OAuthCallback() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const code = searchParams.get('result');
  // The refresh cookie works once, so the outcome is kept and never requested again.
  const { data: outcome } = useQuery({
    queryKey: ['oauth-callback'],
    queryFn: () => completeOAuthSignIn(code),
    retry: false,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (outcome?.status !== 'signedIn') return;
    void adoptCustomerCart(
      queryClient,
      outcome.customerId,
      outcome.mergedGuestToken,
    );
    navigate(outcome.redirect, { replace: true });
  }, [outcome, navigate, queryClient]);

  const failed = outcome?.status === 'failed' ? outcome : null;
  const needsVerification = failed?.code === 'EMAIL_VERIFICATION_REQUIRED';
  const linking = failed?.linking ?? false;
  const loginPath =
    failed && failed.redirect !== '/'
      ? `/auth/login?redirect=${encodeURIComponent(failed.redirect)}`
      : '/auth/login';

  return (
    <main className="flex min-h-screen flex-col bg-white lg:flex-row">
      <EditorialHero />
      <div className="flex w-full flex-1 flex-col px-6 py-5 sm:px-12 sm:py-7 lg:w-1/2">
        <div className="flex justify-end">
          <LanguagePicker />
        </div>
        <section className="m-auto w-full max-w-md py-10">
          <div
            aria-hidden
            className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-stone-100"
          >
            {!failed ? (
              <Loader2 className="motion-safe:animate-spin" />
            ) : needsVerification ? (
              <Mail />
            ) : (
              <CircleAlert />
            )}
          </div>
          <h1 className="text-3xl tracking-tight sm:text-4xl">
            {!failed
              ? msg('Signing you in')
              : needsVerification
                ? msg('Verify your email')
                : linking
                  ? msg('Could not link the account')
                  : msg('Could not sign in')}
          </h1>
          {failed ? (
            <>
              <p role="alert" className="my-6 text-base leading-7">
                {failureMessage(failed.code, linking)}
              </p>
              <div className="space-y-3">
                <Link
                  replace
                  to={linking ? failed.redirect : loginPath}
                  className={`${ACTION} bg-black text-white hover:bg-neutral-800`}
                >
                  {linking ? msg('Back to my profile') : msg('Back to sign in')}
                </Link>
                {needsVerification && (
                  <Link
                    to="/auth/verify-email"
                    className={`${ACTION} border border-neutral-300 hover:bg-neutral-50`}
                  >
                    {msg('Resend verification email')}
                  </Link>
                )}
              </div>
            </>
          ) : (
            <p
              role="status"
              className="mt-4 text-base leading-7 text-neutral-600"
            >
              {msg('Please wait.')}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
