import { LanguagePicker } from '../../../shared/i18n/languagePicker';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Headphones } from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { guestCartTokenStorage } from '../../cart/utils/guestCartTokenStorage';
import { authService } from '../services/authService';
import { adoptCustomerCart } from '../utils/adoptCustomerCart';
import { customerTokenStorage } from '../utils/customerTokenStorage';
import { safeRedirectPath } from '../utils/redirectPath';
import { EditorialHero } from './editorialHero';
import { OAuthOptions } from './oauthOptions';

/**
 * Customer sign in screen matching the Atelier luxury editorial lookbook.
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
    <div className="flex min-h-screen w-full flex-col bg-white lg:flex-row">
      {/* Left Column: Dynamic Editorial Fashion Carousel */}
      <EditorialHero />

      {/* Right Column: Sign In Form */}
      <div className="flex w-full flex-1 flex-col justify-between overflow-y-auto px-6 py-8 sm:px-12 sm:py-10 md:px-16 lg:w-1/2 lg:px-16 xl:px-24">
        {/* Top Header Navigation */}
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="group inline-flex items-center gap-2 text-sm font-medium text-ink-soft transition hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-1" />
            <span>{msg('Return to Atelier')}</span>
          </Link>
          <LanguagePicker />
        </div>

        {/* Form Container */}
        <div className="mx-auto my-auto w-full max-w-md py-8">
          {/* Segmented Tab Switcher */}
          <div className="mb-8 grid grid-cols-2 rounded-xs bg-mist-light p-1 text-sm">
            <span className="rounded-xs bg-white py-2.5 text-center font-semibold text-ink transition">
              {msg('Sign In')}
            </span>
            <Link
              to="/auth/register"
              className="rounded-xs py-2.5 text-center font-medium text-ink-soft transition hover:text-ink"
            >
              {msg('Create Account')}
            </Link>
          </div>

          <div className="mb-6">
            <h1 className="text-3xl font-normal text-ink sm:text-4xl">
              {msg('Welcome Back')}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft sm:text-sm">
              {msg(
                'Access your bespoke orders, curated wishlist, and personal atelier concierge.',
              )}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && (
              <div
                role="alert"
                className="rounded-xs border border-danger/40 bg-mist-light px-3.5 py-2.5 text-sm text-danger"
              >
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
            {/* Email Address */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <label
                  htmlFor="login-email"
                  className="text-[13px] font-semibold text-ink"
                >
                  {msg('Email Address')}
                </label>
                <span className="text-[13px] text-ink-soft">
                  {msg('Required')}
                </span>
              </div>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="elena.rostova@maison.vn"
                className="w-full rounded-xs border border-line px-3.5 py-3 text-sm text-ink placeholder:text-ink-soft transition focus:border-wine focus:outline-none focus:ring-1 focus:ring-wine"
              />
            </div>

            {/* Password */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <label
                  htmlFor="login-password"
                  className="text-[13px] font-semibold text-ink"
                >
                  {msg('Password')}
                </label>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xs border border-line px-3.5 py-3 pr-10 text-sm text-ink placeholder:text-ink-soft transition focus:border-wine focus:outline-none focus:ring-1 focus:ring-wine"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft transition hover:text-ink cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember & Forgot Password */}
            <div className="flex items-center justify-between pt-1 text-sm">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded-xs border-field accent-wine text-ink focus:ring-wine"
                />
                <span className="text-ink-soft">
                  {msg('Remember this device')}
                </span>
              </label>
              <Link
                to="/auth/forgot-password"
                className="text-ink-soft transition hover:text-ink"
              >
                {msg('Forgot Password?')}
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xs bg-wine py-3.5 px-4 text-sm font-semibold text-white transition hover:bg-wine-deep disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer active:scale-[0.99]"
            >
              <span>
                {isSubmitting ? msg('SIGNING IN...') : msg('SIGN IN')}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>
          <OAuthOptions />
        </div>

        {/* Footer info & Concierge */}
        <div className="pt-6 text-center">
          <p className="text-[13px] leading-relaxed text-ink-soft">
            {msg("By continuing, you agree to ATELIER's")}{' '}
            <a
              href="#terms"
              className="underline underline-offset-2 transition hover:text-ink"
            >
              {msg('Terms of Service')}
            </a>{' '}
            {msg('and')}{' '}
            <a
              href="#privacy"
              className="underline underline-offset-2 transition hover:text-ink"
            >
              {msg('Privacy Policy')}
            </a>
            .
          </p>
          <div className="mt-3 flex items-center justify-center gap-2 text-[13px] font-semibold text-ink-soft">
            <Headphones className="h-3.5 w-3.5" />
            <span>{msg('Concierge Assistance Available 24/7')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
