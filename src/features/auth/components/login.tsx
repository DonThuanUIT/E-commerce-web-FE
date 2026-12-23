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

/** The server sends these messages in English. */
const signInErrors: Partial<Record<string, string>> = {
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
  ACCOUNT_NOT_ACTIVE:
    'Tài khoản hiện không hoạt động. Vui lòng liên hệ hỗ trợ khách hàng.',
  TOO_MANY_LOGIN_ATTEMPTS:
    'Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau.',
};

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
      setErrorMessage('Vui lòng nhập email và mật khẩu.');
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
        setErrorMessage('Email chưa được xác minh.');
      } else if (err instanceof ApiRequestError) {
        setErrorMessage(signInErrors[err.code] ?? err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Không thể đăng nhập. Vui lòng thử lại.');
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
            <span>Về trang chủ</span>
          </Link>
          <span className="text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
            Tài khoản khách hàng
          </span>
        </div>

        {/* Form Container */}
        <div className="mx-auto my-auto w-full max-w-md py-8">
          {/* Segmented Tab Switcher */}
          <div className="mb-8 grid grid-cols-2 rounded-xl bg-neutral-100 p-1 text-xs">
            <span className="rounded-lg bg-white py-2.5 text-center font-semibold text-neutral-900 shadow-sm transition">
              Đăng nhập
            </span>
            <Link
              to="/auth/register"
              className="rounded-lg py-2.5 text-center font-medium text-neutral-500 transition hover:text-neutral-900"
            >
              Tạo tài khoản
            </Link>
          </div>

          <div className="mb-6">
            <h1 className="text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
              Chào mừng trở lại
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Đăng nhập để xem đơn hàng và danh sách yêu thích của bạn.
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
                      Gửi lại email xác minh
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
                  Email
                </label>
                <span className="text-[11px] text-neutral-400">Bắt buộc</span>
              </div>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ten@example.com"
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
                  Mật khẩu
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
                <span className="text-neutral-600">Ghi nhớ thiết bị này</span>
              </label>
              <Link
                to="/auth/forgot-password"
                className="text-neutral-500 transition hover:text-neutral-900"
              >
                Quên mật khẩu?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-black py-3.5 px-4 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer shadow-sm active:scale-[0.99]"
            >
              <span>{isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>

        {/* Footer info & Concierge */}
        <div className="pt-6 text-center">
          <p className="text-[11px] leading-relaxed text-neutral-400">
            Khi tiếp tục, bạn đồng ý với{' '}
            <a
              href="#terms"
              className="underline underline-offset-2 transition hover:text-neutral-700"
            >
              Điều khoản dịch vụ
            </a>{' '}
            và{' '}
            <a
              href="#privacy"
              className="underline underline-offset-2 transition hover:text-neutral-700"
            >
              Chính sách bảo mật
            </a>{' '}
            của ATELIER.
          </p>
          <div className="mt-3 flex items-center justify-center gap-2 text-[10px] font-semibold tracking-widest text-neutral-400 uppercase">
            <Headphones className="h-3.5 w-3.5" />
            <span>Hỗ trợ khách hàng 24/7</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
