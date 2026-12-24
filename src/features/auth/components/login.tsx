import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { guestCartTokenStorage } from '../../cart/utils/guestCartTokenStorage';
import { authService } from '../services/authService';
import { adoptCustomerCart } from '../utils/adoptCustomerCart';
import { customerTokenStorage } from '../utils/customerTokenStorage';
import { safeRedirectPath } from '../utils/redirectPath';
import { AuthShell, RevealButton } from './authShell';
import { OAuthOptions } from './oauthOptions';

/**
 * Customer sign in screen.
 */
const Login: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setNeedsVerification(false);

    if (!email.trim() || !password) {
      setErrorMessage(
        msg('Please enter both your email address and password.'),
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const guestToken = guestCartTokenStorage.getToken();
      const session = await authService.login(
        { email: email.trim(), password },
        undefined,
        guestToken,
      );
      customerTokenStorage.setSession(session.accessToken, session.customer);
      await adoptCustomerCart(queryClient, session.customer.id, guestToken);
      navigate(safeRedirectPath(searchParams.get('redirect')), {
        replace: true,
      });
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'EMAIL_NOT_VERIFIED') {
        setNeedsVerification(true);
        setErrorMessage(msg('Email not verified.'));
      } else if (err instanceof ApiRequestError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(msg('Sign in failed. Please try again.'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      back={{ to: '/', label: msg('Back to store') }}
      footer={
        <p className="text-center text-sm leading-5 text-ink-soft">
          {msg("By continuing, you agree to ATELIER's")}{' '}
          <a href="#terms" className="underline underline-offset-4">
            {msg('Terms of Service')}
          </a>{' '}
          {msg('and')}{' '}
          <a href="#privacy" className="underline underline-offset-4">
            {msg('Privacy Policy')}
          </a>
          .
        </p>
      }
    >
      <h1 className="type-h2">{msg('Welcome back')}</h1>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        {errorMessage && (
          <div role="alert" className="notice text-danger">
            {errorMessage}
            {needsVerification && (
              <>
                {' '}
                <Link
                  to="/auth/verify-email"
                  state={{ email: email.trim() }}
                  className="font-semibold underline underline-offset-4"
                >
                  {msg('Resend verification email')}
                </Link>
              </>
            )}
          </div>
        )}
        <div>
          <label htmlFor="login-email" className="field-label">
            {msg('Email Address')}
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
          />
        </div>

        <div className="relative">
          <label htmlFor="login-password" className="field-label">
            {msg('Password')}
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field pr-14"
            />
            <RevealButton
              shown={showPassword}
              label={showPassword ? msg('Hide password') : msg('Show password')}
              tabIndex={-1}
              onClick={() => setShowPassword((prev) => !prev)}
            />
          </div>
          {/* After the input in the DOM so Tab goes from email to password. */}
          <Link
            to="/auth/forgot-password"
            className="btn-text absolute -top-4.5 right-0 inline-flex items-end pb-1.5 text-sm"
          >
            {msg('Forgot Password?')}
          </Link>
        </div>

        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold select-none">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="size-5 accent-wine"
          />
          {msg('Remember this device')}
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn btn-primary w-full"
        >
          {isSubmitting ? msg('Signing in…') : msg('Sign in')}
        </button>
      </form>
      <OAuthOptions />

      <p className="flex flex-wrap items-center justify-center gap-x-2.5 pt-5">
        {msg('No account yet?')}
        <Link
          to="/auth/register"
          className="btn-text inline-flex items-center font-semibold text-wine"
        >
          {msg('Create account')}
        </Link>
      </p>
    </AuthShell>
  );
};

export default Login;
