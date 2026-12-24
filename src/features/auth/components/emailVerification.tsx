import { msg } from '../../../shared/i18n/language.ts';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, Loader2, Mail } from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { authService } from '../services/authService';
import { AuthShell } from './authShell';

const ACTION = 'btn btn-primary w-full';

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

  let icon = <Mail />;
  let title = msg('Get verification link');
  let body = (
    <ResendForm hint={msg('Enter your registered email for a new link.')} />
  );
  if (token && verification.isFetching) {
    icon = <Loader2 className="motion-safe:animate-spin" />;
    title = msg('Verifying email');
    body = (
      <p role="status" className="mt-4 text-ink-soft">
        {msg('Please wait.')}
      </p>
    );
  } else if (verified) {
    icon = <Check />;
    title = msg('Email verified');
    body = (
      <>
        <p role="status" className="my-6 text-ink-soft">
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
        <p role="alert" className="my-6">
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
    <AuthShell back={{ to: '/auth/login', label: msg('Back to sign in') }}>
      <div aria-hidden className="mb-5 text-wine [&>svg]:size-8">
        {icon}
      </div>
      <h1 className="type-h2">{title}</h1>
      {body}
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
        <p role="status" className="my-6 text-ink-soft">
          {msg('If')}{' '}
          <strong className="break-all text-ink">{resend.variables}</strong>{' '}
          {msg(
            'belongs to an unverified account, you will receive a new link.',
          )}
        </p>
        <button type="button" className={ACTION} onClick={() => resend.reset()}>
          {msg('Re-enter email')}
        </button>
      </>
    );
  }

  return (
    <>
      {problem && (
        <p role="alert" className="mt-4">
          {problem}
        </p>
      )}
      {hint && <p className="mt-4 text-ink-soft">{hint}</p>}
      <form
        className="mt-6 space-y-5"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          resend.mutate(email.trim());
        }}
      >
        <label className="field-label">
          {msg('Email address')}
          <input
            type="email"
            name="email"
            required
            maxLength={255}
            autoComplete="email"
            placeholder="ten@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="field mt-1.5 font-normal"
          />
        </label>
        {resend.isError && (
          <p role="alert" className="notice text-danger">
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
