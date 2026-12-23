import { LanguagePicker } from '../../../shared/i18n/languagePicker';
import { msg } from '../../../shared/i18n/language.ts';
import { PasswordChecklist } from './passwordChecklist';
import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useRegister } from '../hooks/useRegister';
import { EditorialHero } from './editorialHero';
import { OAuthOptions } from './oauthOptions';

/**
 * Customer registration screen designed following the Atelier luxury editorial lookbook.
 */
const Register: React.FC = () => {
  const {
    values,
    errors,
    isSubmitting,
    isSuccess,
    registeredUser,
    generalError,
    handleChange,
    handleSubmit,
    resetForm,
  } = useRegister();

  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState<boolean>(false);

  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (generalError && !isSubmitting)
      form.current
        ?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
        ?.focus();
  }, [generalError, errors, isSubmitting]);
  return (
    <div className="flex min-h-screen w-full flex-col bg-white lg:flex-row">
      {/* Left Column: Dynamic Editorial Fashion Carousel */}
      <EditorialHero />

      {/* Right Column: Authentication & Registration Form */}
      <div className="flex w-full flex-1 flex-col justify-between overflow-y-auto px-6 py-5 sm:px-12 sm:py-7 md:px-16 lg:w-1/2 lg:px-16 xl:px-24">
        {/* Top Header Navigation */}
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="group inline-flex items-center gap-2 text-xs font-medium tracking-wider text-neutral-600 transition hover:text-black uppercase"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-1" />
            <span>{msg('Back to home')}</span>
          </Link>
          <LanguagePicker />
        </div>

        {/* Form Container */}
        <div className="mx-auto my-auto w-full max-w-md py-6">
          {/* Segmented Tab Switcher */}
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-neutral-100 p-1 text-xs">
            <Link
              to="/auth/login"
              className="rounded-lg py-2.5 text-center font-medium text-neutral-500 transition hover:text-neutral-900"
            >
              {msg('Sign in')}
            </Link>
            <span className="rounded-lg bg-white py-2.5 text-center font-semibold text-neutral-900 shadow-sm transition">
              {msg('Register')}
            </span>
          </div>

          {isSuccess && registeredUser ? (
            /* Success Confirmation State */
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 text-neutral-900 shadow-sm space-y-5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-emerald-900">
                    {msg('Account created')}
                  </h3>
                </div>
              </div>

              <div className="space-y-2 rounded-lg bg-white/80 p-4 text-xs leading-relaxed text-neutral-700 border border-emerald-100">
                <p>
                  {msg('Open the email sent to')}
                  <strong className="block break-all font-semibold text-neutral-900 mt-1">
                    {registeredUser.email}
                  </strong>
                </p>
                <p className="text-neutral-500">
                  {msg(
                    'Follow the verification link to sign in. Check spam if needed.',
                  )}{' '}
                  <Link
                    to="/auth/verify-email"
                    state={{ email: registeredUser.email }}
                    className="font-medium text-neutral-900 underline underline-offset-4"
                  >
                    {msg('resend email')}
                  </Link>
                  .
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <Link
                  to="/auth/login"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-black py-3.5 px-4 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-neutral-800"
                >
                  <span>{msg('Go to sign in')}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setShowPassword(false);
                    setShowConfirmPassword(false);
                    resetForm();
                  }}
                  className="w-full py-2 text-center text-xs text-neutral-500 underline underline-offset-4 transition hover:text-neutral-900 cursor-pointer"
                >
                  {msg('Register another account')}
                </button>
              </div>
            </div>
          ) : (
            /* Registration Form */
            <div>
              <div className="mb-6">
                <h1 className="text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
                  {msg('Create account')}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                  {msg('Save favorites and track orders.')}
                </p>
              </div>

              {/* General Error Banner */}
              {generalError && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span className="leading-relaxed">{generalError}</span>
                </div>
              )}

              <form
                ref={form}
                onSubmit={handleSubmit}
                className="space-y-4"
                noValidate
              >
                {/* Full Name */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label
                      htmlFor="fullName"
                      className="text-xs font-semibold tracking-wider text-neutral-700 uppercase"
                    >
                      {msg('Full name')}
                    </label>
                  </div>
                  <input
                    id="fullName"
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={
                      errors.fullName ? 'fullName-error' : undefined
                    }
                    name="fullName"
                    type="text"
                    value={values.fullName}
                    onChange={handleChange}
                    placeholder="Nguyễn Minh Anh"
                    autoComplete="name"
                    disabled={isSubmitting}
                    className={`w-full rounded-lg border px-3.5 py-3 text-base text-neutral-900 placeholder-neutral-400 transition focus:outline-none ${
                      errors.fullName
                        ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                        : 'border-neutral-200 focus:border-black focus:ring-1 focus:ring-black'
                    }`}
                  />
                  {errors.fullName && (
                    <p
                      id="fullName-error"
                      className="mt-1.5 text-xs text-red-600"
                    >
                      {errors.fullName}
                    </p>
                  )}
                </div>

                {/* Email Address */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label
                      htmlFor="email"
                      className="text-xs font-semibold tracking-wider text-neutral-700 uppercase"
                    >
                      {msg('Email address')}
                    </label>
                  </div>
                  <input
                    id="email"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'email-error' : undefined}
                    name="email"
                    type="email"
                    value={values.email}
                    onChange={handleChange}
                    placeholder="ten@example.com"
                    autoComplete="email"
                    disabled={isSubmitting}
                    className={`w-full rounded-lg border px-3.5 py-3 text-base text-neutral-900 placeholder-neutral-400 transition focus:outline-none ${
                      errors.email
                        ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                        : 'border-neutral-200 focus:border-black focus:ring-1 focus:ring-black'
                    }`}
                  />
                  {errors.email && (
                    <p id="email-error" className="mt-1.5 text-xs text-red-600">
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label
                      htmlFor="password"
                      className="text-xs font-semibold tracking-wider text-neutral-700 uppercase"
                    >
                      {msg('Password')}
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      id="password"
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={
                        errors.password
                          ? 'password-help password-error'
                          : 'password-help'
                      }
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={values.password}
                      onChange={handleChange}
                      placeholder="••••••••••••"
                      autoComplete="new-password"
                      disabled={isSubmitting}
                      className={`w-full rounded-lg border px-3.5 py-3 pr-10 text-base text-neutral-900 placeholder-neutral-400 transition focus:outline-none ${
                        errors.password
                          ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                          : 'border-neutral-200 focus:border-black focus:ring-1 focus:ring-black'
                      }`}
                    />
                    <button
                      type="button"

                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? msg('Hide password')
                          : msg('Show password')
                      }
                      className="absolute right-0 grid size-11 place-items-center top-1/2 -translate-y-1/2 text-neutral-600 transition hover:text-neutral-700 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <PasswordChecklist password={values.password} />
                  {errors.password && (
                    <p
                      id="password-error"
                      className="mt-1.5 text-xs text-red-600"
                    >
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label
                      htmlFor="confirmPassword"
                      className="text-xs font-semibold tracking-wider text-neutral-700 uppercase"
                    >
                      {msg('Confirm password')}
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      aria-invalid={Boolean(errors.confirmPassword)}
                      aria-describedby={
                        errors.confirmPassword
                          ? 'confirmPassword-error'
                          : undefined
                      }
                      name="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={values.confirmPassword}
                      onChange={handleChange}
                      placeholder="••••••••••••"
                      autoComplete="new-password"
                      disabled={isSubmitting}
                      className={`w-full rounded-lg border px-3.5 py-3 pr-10 text-base text-neutral-900 placeholder-neutral-400 transition focus:outline-none ${
                        errors.confirmPassword
                          ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                          : 'border-neutral-200 focus:border-black focus:ring-1 focus:ring-black'
                      }`}
                    />
                    <button
                      type="button"

                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword
                          ? msg('Hide confirmation')
                          : msg('Show confirmation')
                      }
                      className="absolute right-0 grid size-11 place-items-center top-1/2 -translate-y-1/2 text-neutral-600 transition hover:text-neutral-700 cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p
                      id="confirmPassword-error"
                      className="mt-1.5 text-xs text-red-600"
                    >
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-black py-3.5 px-4 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-400 cursor-pointer shadow-sm active:scale-[0.99]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{msg('Creating account…')}</span>
                    </>
                  ) : (
                    <>
                      <span>{msg('Create account')}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </form>
              <OAuthOptions />
            </div>
          )}
        </div>

        <p className="text-center text-xs leading-5 text-neutral-600">
          {msg(
            'By continuing, you agree to ATELIER’s terms of service and privacy policy.',
          )}
        </p>
      </div>
    </div>
  );
};

export default Register;
