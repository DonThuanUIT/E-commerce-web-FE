import { msg } from '../../../shared/i18n/language.ts';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, KeyRound, Mail } from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { authService } from '../services/authService';
import { customerTokenStorage } from '../utils/customerTokenStorage';
import { passwordProblem } from '../utils/validation';
import { AuthShell } from './authShell';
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
  const action = 'btn btn-primary w-full';
  return (
    <AuthShell back={{ to: '/auth/login', label: msg('Back to sign in') }}>
      <div className="mb-5 text-wine [&>svg]:size-8">
        {done ? <Check /> : reset ? <KeyRound /> : <Mail />}
      </div>
      <h1 className="type-h2">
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
          <p role="alert" className="my-6">
            {msg('Link missing, expired or already used.')}
          </p>
          <Link className={action} to="/auth/forgot-password">
            {msg('Request new link')}
          </Link>
        </>
      ) : done ? (
        <>
          <p role="status" className="my-6 text-ink-soft">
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
          <p className="mt-3 mb-7 text-ink-soft">
            {reset
              ? msg('Choose a new password different from the previous one.')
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
                <label className="field-label">
                  {msg('Email address')}
                  <input
                    type="email"
                    name="email"
                    required
                    maxLength={255}
                    autoComplete="email"
                    placeholder="ten@example.com"
                    className="field mt-1.5 font-normal"
                  />
                </label>
              )}
              {error && (
                <p role="alert" className="notice text-danger">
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
    </AuthShell>
  );
}
