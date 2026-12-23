import { LanguagePicker } from '../../../shared/i18n/languagePicker';
import { msg } from '../../../shared/i18n/language.ts';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, KeyRound, Mail } from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { authService } from '../services/authService';
import { customerTokenStorage } from '../utils/customerTokenStorage';
import { passwordProblem } from '../utils/validation';
import { EditorialHero } from './editorialHero';
import { PasswordFields } from './passwordFields';

export function PasswordRecovery({ reset = false }: { reset?: boolean }) {
  const [params, setParams] = useSearchParams();
  const [token] = useState(() => params.get('token')?.trim());
  const [invalid, setInvalid] = useState(reset && !token);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (reset && params.has('token')) setParams({}, { replace: true });
  }, [params, reset, setParams]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const problem = reset && passwordProblem(data);
    if (problem) {
      setError(problem);
      return;
    }
    setPending(true);
    setError('');
    try {
      if (reset) {
        if (!token) {
          setInvalid(true);
          return;
        }
        await authService.resetPassword(token, String(data.get('newPassword')));
        customerTokenStorage.clear();
      } else await authService.forgotPassword(String(data.get('email')).trim());
      setDone(true);
    } catch (e) {
      if (e instanceof ApiRequestError && e.code === 'INVALID_RESET_TOKEN')
        setInvalid(true);
      else if (e instanceof ApiRequestError && e.code === 'PASSWORD_UNCHANGED')
        setError(msg('Choose a different password.'));
      else if (e instanceof ApiRequestError && e.status === 429)
        setError(msg('Too many requests. Try again later.'));
      else setError(msg('Unable to process request. Try again.'));
    } finally {
      setPending(false);
    }
  }
  const action =
    'flex min-h-12 w-full cursor-pointer items-center justify-center rounded-lg bg-black px-5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60';
  return (
    <main className="flex min-h-screen flex-col bg-white lg:flex-row">
      <EditorialHero />
      <div className="flex w-full flex-1 flex-col px-6 py-5 sm:px-12 sm:py-7 lg:w-1/2">
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/auth/login"
            className="inline-flex w-fit items-center gap-2 text-xs font-medium tracking-wider text-neutral-600 uppercase hover:text-black"
          >
            <ArrowLeft size={16} />
            {msg('Back to sign in')}
          </Link>
          <LanguagePicker />
        </div>
        <section className="m-auto w-full max-w-md py-10">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-stone-100">
            {done ? <Check /> : reset ? <KeyRound /> : <Mail />}
          </div>
          <h1 className="text-3xl tracking-tight sm:text-4xl">
            {done
              ? reset
                ? msg('Password reset')
                : msg('Check your inbox')
              : invalid
                ? msg('New link needed')
                : reset
                  ? msg('Reset password')
                  : msg('Forgot password?')}
          </h1>
          {invalid ? (
            <>
              <p role="alert" className="my-6 text-base leading-7">
                {msg('Link missing, expired or already used.')}
              </p>
              <Link className={action} to="/auth/forgot-password">
                {msg('Request new link')}
              </Link>
            </>
          ) : done ? (
            <>
              <p role="status" className="my-6 text-sm leading-6">
                {reset
                  ? msg('Sign in again with your new password on your devices.')
                  : msg(
                      'If this email can be used to reset your password, you will receive a link. Check spam too.',
                    )}
              </p>
              {reset ? (
                <a className={action} href="/auth/login">
                  {msg('Sign in')}
                </a>
              ) : (
                <button className={action} onClick={() => setDone(false)}>
                  {msg('Re-enter email')}
                </button>
              )}
            </>
          ) : (
            <>
              <p className="mt-3 mb-7 text-sm leading-6 text-neutral-600">
                {reset
                  ? msg(
                      'Choose a new password different from the previous one.',
                    )
                  : msg('Enter your registered email to receive a reset link.')}
              </p>
              <form
                className="space-y-5"
                onSubmit={submit}
                onChange={() => setError('')}
              >
                <fieldset disabled={pending} className="space-y-5">
                  {reset ? (
                    <PasswordFields />
                  ) : (
                    <label className="block text-sm font-medium">
                      {msg('Email address')}
                      <input
                        type="email"
                        name="email"
                        required
                        maxLength={255}
                        autoComplete="email"
                        placeholder="ten@example.com"
                        className="mt-2 block w-full rounded-lg border border-neutral-300 px-3 py-3 text-base focus:ring-1 focus:ring-black"
                      />
                    </label>
                  )}
                  {error && (
                    <p role="alert" className="text-sm text-rose-700">
                      {error}
                    </p>
                  )}
                  <button className={action} type="submit">
                    {pending
                      ? msg('Processing…')
                      : reset
                        ? msg('Save new password')
                        : msg('Send link')}
                  </button>
                </fieldset>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
