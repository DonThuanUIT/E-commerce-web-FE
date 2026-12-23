import { LanguagePicker } from '../../../shared/i18n/languagePicker';
import { msg } from '../../../shared/i18n/language.ts';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Check, Loader2, Mail } from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { authService } from '../services/authService';
import { EditorialHero } from './editorialHero';

const ACTION =
  'flex min-h-12 w-full cursor-pointer items-center justify-center rounded-lg bg-black px-5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60';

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
      <p role="status" className="mt-4 text-base leading-7 text-neutral-600">
        {msg('Please wait.')}
      </p>
    );
  } else if (verified) {
    icon = <Check />;
    title = msg('Email verified');
    body = (
      <>
        <p role="status" className="my-6 text-base leading-7 text-neutral-600">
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
        <p role="alert" className="my-6 text-base leading-7">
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
    <main className="flex min-h-screen flex-col bg-white lg:flex-row">
      <EditorialHero />
      <div className="flex w-full flex-1 flex-col px-6 py-5 sm:px-12 sm:py-7 lg:w-1/2">
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/auth/login"
            className="inline-flex w-fit items-center gap-2 text-xs font-medium tracking-wider text-neutral-600 uppercase hover:text-black"
          >
            <ArrowLeft size={16} aria-hidden />
            {msg('Back to sign in')}
          </Link>
          <LanguagePicker />
        </div>
        <section className="m-auto w-full max-w-md py-10">
          <div
            aria-hidden
            className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-stone-100"
          >
            {icon}
          </div>
          <h1 className="text-3xl tracking-tight sm:text-4xl">{title}</h1>
          {body}
        </section>
      </div>
    </main>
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
        <p role="status" className="my-6 text-base leading-7 text-neutral-600">
          {msg('If')}{' '}
          <strong className="break-all text-black">{resend.variables}</strong>{' '}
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
        <p role="alert" className="mt-4 text-base leading-7">
          {problem}
        </p>
      )}
      {hint && (
        <p className="mt-4 text-base leading-7 text-neutral-600">{hint}</p>
      )}
      <form
        className="mt-6 space-y-5"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          resend.mutate(email.trim());
        }}
      >
        <label className="block text-sm font-medium">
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
            className="mt-2 block w-full rounded-lg border border-neutral-300 px-3 py-3 text-base focus:ring-1 focus:ring-black"
          />
        </label>
        {resend.isError && (
          <p role="alert" className="text-sm text-rose-700">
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
