import { msg } from '../../../shared/i18n/language.ts';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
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
  const action = 'shop-btn w-full';
  return (
    <AuthShell
      title={
        done
          ? reset
            ? msg('Password reset')
            : msg('Check your inbox')
          : invalid
            ? msg('You need a new password reset link')
            : reset
              ? msg('Reset password')
              : msg('Forgot password?')
      }
    >
      <div className="grid gap-5">
        {invalid ? (
          <>
            <p role="alert" className="shop-note shop-note-alert">
              {msg('Link missing, expired or already used.')}
            </p>
            <Link className={action} to="/auth/forgot-password">
              {msg('Request new link')}
            </Link>
          </>
        ) : done ? (
          <>
            <p role="status">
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
              <button
                type="button"
                className="shop-btn shop-btn-outline w-full"
                onClick={() => setDone(false)}
              >
                {msg('Re-enter email')}
              </button>
            )}
          </>
        ) : (
          <>
            <p>
              {reset
                ? msg('Choose a new password different from the previous one.')
                : msg('Enter your registered email to receive a reset link.')}
            </p>
            <form onSubmit={submit} onChange={() => setError('')}>
              <fieldset disabled={pending} className="grid gap-5">
                {reset ? (
                  <PasswordFields />
                ) : (
                  <label className="block">
                    <span className="shop-label">{msg('Email address')}</span>
                    <input
                      type="email"
                      name="email"
                      required
                      maxLength={255}
                      autoComplete="email"
                      placeholder="ten@example.com"
                      className="shop-input"
                    />
                  </label>
                )}
                {error && (
                  <p role="alert" className="shop-note shop-note-alert">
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
      </div>
      {!(done && reset) && (
        <Link to="/auth/login" className="shop-link mt-6">
          <ChevronLeft aria-hidden size={16} strokeWidth={1.6} />
          {msg('Back to sign in')}
        </Link>
      )}
    </AuthShell>
  );
}
