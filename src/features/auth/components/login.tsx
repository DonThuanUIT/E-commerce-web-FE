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
import { AuthShell } from './authShell';
import { OAuthOptions } from './oauthOptions';
import { PasswordToggle } from './passwordFields';

/**
 * Customer sign-in screen.
 */
const Login: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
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

  // The other page keeps sending the customer where they were going.
  const redirect = searchParams.get('redirect');
  const registerPath = redirect
    ? `/auth/register?redirect=${encodeURIComponent(redirect)}`
    : '/auth/register';

  return (
    <AuthShell
      title={msg('Welcome Back')}
      aside={
        <>
          <h2 className="pb-3 text-[22px] leading-[30px]">
            {msg('No account yet?')}
          </h2>
          <p className="pb-6">{msg('Save favorites and track orders.')}</p>
          <Link to={registerPath} className="shop-btn shop-btn-outline w-full">
            {msg('Create Account')}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="grid gap-5">
        {errorMessage && (
          <div role="alert" className="shop-note shop-note-alert">
            {errorMessage}
            {needsVerification && (
              <Link
                to="/auth/verify-email"
                state={{ email: email.trim() }}
                className="-mb-3 flex min-h-11 w-fit items-center text-link underline underline-offset-4"
              >
                {msg('Resend verification email')}
              </Link>
            )}
          </div>
        )}
        <div>
          <label htmlFor="login-email" className="shop-label">
            {msg('Email address')}
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="shop-input"
          />
        </div>

        <div>
          <label htmlFor="login-password" className="shop-label">
            {msg('Password')}
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="shop-input pr-14"
            />
            <PasswordToggle
              visible={showPassword}
              label={showPassword ? msg('Hide password') : msg('Show password')}
              onClick={() => setShowPassword((prev) => !prev)}
            />
          </div>
        </div>

        <Link
          to="/auth/forgot-password"
          className="shop-link -mt-2 justify-self-end"
        >
          {msg('Forgot Password?')}
        </Link>

        <button
          type="submit"
          disabled={isSubmitting}
          className="shop-btn w-full"
        >
          {isSubmitting ? msg('Signing in…') : msg('Sign in')}
        </button>
      </form>
      <OAuthOptions />
      <p className="shop-sub pt-6">
        {msg("By continuing, you agree to ATELIER's")}{' '}
        <a href="#terms" className="-my-3 inline-block py-3 text-link">
          {msg('Terms of Service')}
        </a>{' '}
        {msg('and')}{' '}
        <a href="#privacy" className="-my-3 inline-block py-3 text-link">
          {msg('Privacy Policy')}
        </a>
        .
      </p>
    </AuthShell>
  );
};

export default Login;
