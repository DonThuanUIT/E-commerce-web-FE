import { msg } from '../../../shared/i18n/language.ts';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ChevronLeft } from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { authService } from '../services/authService';
import { AuthShell } from './authShell';

const ACTION = 'shop-btn w-full';

/** Problem with the link itself, or null when the request failed and can be tried again. */
function linkProblem(error: unknown): string | null {
  switch (error instanceof ApiRequestError ? error.code : '') {
    case 'EXPIRED_VERIFICATION_TOKEN':
      return msg('This link expired after 24 hours.');
    case 'TOKEN_ALREADY_USED':
      return msg('Link already used or replaced.');
    case 'INVALID_VERIFICATION_TOKEN':
    case 'VALIDATION_ERROR':
      return msg('Invalid or incomplete link.');
    default:
      return null;
  }
}

/** Landing page of the link in the registration email; without a token it only offers a new link. */
export function EmailVerification() {
  const [params] = useSearchParams();
  const token = params.get('token')?.trim() ?? '';
  // A token works once, so the result is kept and never requested again on its own.
  const verification = useQuery({
    queryKey: ['verify-email', token],
    queryFn: () => authService.verifyEmail(token),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });

  const verified =
    verification.isSuccess ||
    (verification.error instanceof ApiRequestError &&
      verification.error.code === 'EMAIL_ALREADY_VERIFIED');
  const problem = verification.isError ? linkProblem(verification.error) : null;

  let title = msg('Get verification link');
  let body = (
    <ResendForm hint={msg('Enter your registered email for a new link.')} />
  );
  if (token && verification.isFetching) {
    title = msg('Verifying email');
    body = <p role="status">{msg('Please wait.')}</p>;
  } else if (verified) {
    title = msg('Email verified');
    body = (
      <>
        <p role="status">
          {msg('Your account is ready. Sign in to continue.')}
        </p>
        <Link className={ACTION} to="/auth/login">
          {msg('Sign in')}
        </Link>
      </>
    );
  } else if (problem) {
    title = msg('New link needed');
    body = <ResendForm problem={problem} />;
  } else if (verification.isError) {
    title = msg('Verification failed');
    body = (
      <>
        <p role="alert" className="shop-note shop-note-alert">
          {msg('Cannot reach the server. Try again.')}
        </p>
        <button
          type="button"
          className={ACTION}
          onClick={() => verification.refetch()}
        >
          {msg('Retry')}
        </button>
      </>
    );
  }

  return (
    <AuthShell title={title}>
      <div className="grid gap-5">{body}</div>
      <Link to="/auth/login" className="shop-link mt-6">
        <ChevronLeft aria-hidden size={16} strokeWidth={1.6} />
        {msg('Back to sign in')}
      </Link>
    </AuthShell>
  );
}

function ResendForm({ hint, problem }: { hint?: string; problem?: string }) {
  const location = useLocation();
  // Registration and login pass the address the customer just typed.
  const [email, setEmail] = useState(
    () => (location.state as { email?: string } | null)?.email ?? '',
  );
  const resend = useMutation({ mutationFn: authService.resendVerification });

  if (resend.isSuccess) {
    return (
      <>
        <p role="status">
          {msg('If')}{' '}
          <strong className="font-semibold break-all">
            {resend.variables}
          </strong>{' '}
          {msg(
            'belongs to an unverified account, you will receive a new link.',
          )}
        </p>
        <button
          type="button"
          className="shop-btn shop-btn-outline w-full"
          onClick={() => resend.reset()}
        >
          {msg('Re-enter email')}
        </button>
      </>
    );
  }

  return (
    <>
      {problem && (
        <p role="alert" className="shop-note shop-note-alert">
          {problem}
        </p>
      )}
      {hint && <p>{hint}</p>}
      <form
        className="grid gap-5"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          resend.mutate(email.trim());
        }}
      >
        <label className="block">
          <span className="shop-label">{msg('Email address')}</span>
          <input
            type="email"
            name="email"
            required
            maxLength={255}
            autoComplete="email"
            placeholder="ten@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="shop-input"
          />
        </label>
        {resend.isError && (
          <p role="alert" className="shop-note shop-note-alert">
            {resend.error instanceof ApiRequestError &&
            resend.error.status === 429
              ? msg('Too many requests. Try again later.')
              : msg('Could not send request. Try again.')}
          </p>
        )}
        <button className={ACTION} type="submit" disabled={resend.isPending}>
          {resend.isPending ? msg('Sending…') : msg('Send new link')}
        </button>
      </form>
    </>
  );
}
