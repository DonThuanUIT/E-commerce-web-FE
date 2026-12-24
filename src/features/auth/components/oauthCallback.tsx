import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { msg } from '../../../shared/i18n/language.ts';
import { completeOAuthSignIn } from '../services/oauthSignIn';
import { adoptCustomerCart } from '../utils/adoptCustomerCart';
import { AuthShell } from './authShell';

/** Explains a result code of the backend's OAuth callback and what to do next. */
function failureMessage(code: string | null, linking: boolean): string {
  switch (code) {
    case 'EMAIL_VERIFICATION_REQUIRED':
      return msg(
        'We sent a verification link to your email. Open it, then sign in again.',
      );
    case 'OAUTH_ACCOUNT_LINK_REQUIRED':
      return msg(
        'This email already has an account. Sign in the way you did before, then link Google in your profile.',
      );
    case 'OAUTH_EMAIL_REQUIRED':
      return msg('Allow access to your email address to continue.');
    case 'OAUTH_IDENTITY_CONFLICT':
      return msg('This Google account belongs to another customer.');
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
    <AuthShell
      title={
        !failed
          ? msg('Signing you in')
          : needsVerification
            ? msg('Verify your email')
            : linking
              ? msg('Could not link the account')
              : msg('Could not sign in')
      }
    >
      {failed ? (
        <div className="grid gap-5">
          <p role="alert" className="shop-note shop-note-alert">
            {failureMessage(failed.code, linking)}
          </p>
          <Link
            replace
            to={linking ? failed.redirect : loginPath}
            className="shop-btn w-full"
          >
            {linking ? msg('Back to my profile') : msg('Back to sign in')}
          </Link>
          {needsVerification && (
            <Link
              to="/auth/verify-email"
              className="shop-btn shop-btn-outline w-full"
            >
              {msg('Resend verification email')}
            </Link>
          )}
        </div>
      ) : (
        <p role="status">{msg('Please wait.')}</p>
      )}
    </AuthShell>
  );
}
