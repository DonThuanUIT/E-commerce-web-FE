import { LanguagePicker } from '../../../shared/i18n/languagePicker';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Headphones } from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import {
  cartQueryOptions,
  GUEST_CART_QUERY_KEY,
} from '../../cart/hooks/useCart';
import { guestCartTokenStorage } from '../../cart/utils/guestCartTokenStorage';
import { authService } from '../services/authService';
import { customerTokenStorage } from '../utils/customerTokenStorage';
import { EditorialHero } from './editorialHero';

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
      if (guestToken && guestCartTokenStorage.getToken() === guestToken) {
        guestCartTokenStorage.clear();
      }
      queryClient.removeQueries({
        queryKey: GUEST_CART_QUERY_KEY,
        exact: true,
      });
      const customerCart = cartQueryOptions(session.customer.id);
      await queryClient.invalidateQueries({
        queryKey: customerCart.queryKey,
        refetchType: 'none',
      });
      void queryClient.prefetchQuery(customerCart);
      const rawRedirect = searchParams.get('redirect');
      const target =
        rawRedirect &&
        rawRedirect.startsWith('/') &&
        !rawRedirect.startsWith('//') &&
        !rawRedirect.includes('\\')
          ? rawRedirect
          : '/';
      navigate(target, { replace: true });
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
            className="group inline-flex items-center gap-2 text-xs font-medium tracking-wider text-neutral-600 transition hover:text-black uppercase"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-1" />
            <span>{msg('Return to Atelier')}</span>
          </Link>
          <LanguagePicker />
        </div>

        {/* Form Container */}
        <div className="mx-auto my-auto w-full max-w-md py-8">
          {/* Segmented Tab Switcher */}
          <div className="mb-8 grid grid-cols-2 rounded-xl bg-neutral-100 p-1 text-xs">
            <span className="rounded-lg bg-white py-2.5 text-center font-semibold text-neutral-900 shadow-sm transition">
              {msg('Sign In')}
            </span>
            <Link
              to="/auth/register"
              className="rounded-lg py-2.5 text-center font-medium text-neutral-500 transition hover:text-neutral-900"
            >
              {msg('Create Account')}
            </Link>
          </div>

          <div className="mb-6">
            <h1 className="text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
              {msg('Welcome Back')}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-neutral-500 sm:text-sm">
              {msg(
                'Access your bespoke orders, curated wishlist, and personal atelier concierge.',
              )}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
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
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label
                  htmlFor="login-email"
                  className="text-[11px] font-semibold tracking-wider text-neutral-700 uppercase"
                >
                  {msg('Email Address')}
                </label>
                <span className="text-[11px] text-neutral-400">
                  {msg('Required')}
                </span>
              </div>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="elena.rostova@maison.vn"
                className="w-full rounded-lg border border-neutral-200 px-3.5 py-3 text-sm text-neutral-900 placeholder-neutral-400 transition focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            {/* Password */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label
                  htmlFor="login-password"
                  className="text-[11px] font-semibold tracking-wider text-neutral-700 uppercase"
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
                  className="w-full rounded-lg border border-neutral-200 px-3.5 py-3 pr-10 text-sm text-neutral-900 placeholder-neutral-400 transition focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 transition hover:text-neutral-700 cursor-pointer"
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
            <div className="flex items-center justify-between pt-1 text-xs">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-neutral-300 accent-black text-black focus:ring-black"
                />
                <span className="text-neutral-600">
                  {msg('Remember this device')}
                </span>
              </label>
              <Link
                to="/auth/forgot-password"
                className="text-neutral-500 transition hover:text-neutral-900"
              >
                {msg('Forgot Password?')}
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-black py-3.5 px-4 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer shadow-sm active:scale-[0.99]"
            >
              <span>
                {isSubmitting ? msg('SIGNING IN...') : msg('SIGN IN')}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>

        {/* Footer info & Concierge */}
        <div className="pt-6 text-center">
          <p className="text-[11px] leading-relaxed text-neutral-400">
            {msg("By continuing, you agree to ATELIER's")}{' '}
            <a
              href="#terms"
              className="underline underline-offset-2 transition hover:text-neutral-700"
            >
              {msg('Terms of Service')}
            </a>{' '}
            {msg('and')}{' '}
            <a
              href="#privacy"
              className="underline underline-offset-2 transition hover:text-neutral-700"
            >
              {msg('Privacy Policy')}
            </a>
            .
          </p>
          <div className="mt-3 flex items-center justify-center gap-2 text-[10px] font-semibold tracking-widest text-neutral-400 uppercase">
            <Headphones className="h-3.5 w-3.5" />
            <span>{msg('Concierge Assistance Available 24/7')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
