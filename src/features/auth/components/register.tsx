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
            className="group inline-flex items-center gap-2 text-sm font-medium text-ink-soft transition hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-1" />
            <span>{msg('Back to home')}</span>
          </Link>
          <LanguagePicker />
        </div>

        {/* Form Container */}
        <div className="mx-auto my-auto w-full max-w-md py-6">
          {/* Segmented Tab Switcher */}
          <div className="mb-5 grid grid-cols-2 rounded-xs bg-mist-light p-1 text-sm">
            <Link
              to="/auth/login"
              className="rounded-xs py-2.5 text-center font-medium text-ink-soft transition hover:text-ink"
            >
              {msg('Sign in')}
            </Link>
            <span className="rounded-xs bg-white py-2.5 text-center font-semibold text-ink transition">
              {msg('Register')}
            </span>
          </div>

          {isSuccess && registeredUser ? (
            /* Success Confirmation State */
            <div
              role="status"
              className="rounded-xs border border-ok/40 bg-mist-light p-6 text-ink space-y-5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xs bg-mist-light text-ok">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-ok">
                    {msg('Account created')}
                  </h3>
                </div>
              </div>

              <div className="space-y-2 rounded-xs bg-white/80 p-4 text-sm leading-relaxed text-ink border border-ok/40">
                <p>
                  {msg('Open the email sent to')}
                  <strong className="block break-all font-semibold text-ink mt-1">
                    {registeredUser.email}
                  </strong>
                </p>
                <p className="text-ink-soft">
                  {msg(
                    'Follow the verification link to sign in. Check spam if needed.',
                  )}{' '}
                  <Link
                    to="/auth/verify-email"
                    state={{ email: registeredUser.email }}
                    className="font-medium text-ink underline underline-offset-4"
                  >
                    {msg('resend email')}
                  </Link>
                  .
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <Link
                  to="/auth/login"
                  className="flex w-full items-center justify-center gap-2 rounded-xs bg-wine py-3.5 px-4 text-sm font-semibold text-white transition hover:bg-wine-deep"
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
                  className="w-full py-2 text-center text-sm text-ink-soft underline underline-offset-4 transition hover:text-ink cursor-pointer"
                >
                  {msg('Register another account')}
                </button>
              </div>
            </div>
          ) : (
            /* Registration Form */
            <div>
              <div className="mb-6">
                <h1 className="text-3xl font-normal text-ink sm:text-4xl">
                  {msg('Create account')}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {msg('Save favorites and track orders.')}
                </p>
              </div>

              {/* General Error Banner */}
              {generalError && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-3 rounded-xs border border-danger/40 bg-mist-light p-3.5 text-sm text-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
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
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <label
                      htmlFor="fullName"
                      className="text-sm font-semibold text-ink"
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
                    className={`w-full rounded-xs border px-3.5 py-3 text-base text-ink placeholder:text-ink-soft transition focus:outline-none ${
                      errors.fullName
                        ? 'border-danger/40 focus:border-danger focus:ring-1 focus:ring-danger'
                        : 'border-line focus:border-wine focus:ring-1 focus:ring-wine'
                    }`}
                  />
                  {errors.fullName && (
                    <p
                      id="fullName-error"
                      className="mt-1.5 text-sm text-danger"
                    >
                      {errors.fullName}
                    </p>
                  )}
                </div>

                {/* Email Address */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <label
                      htmlFor="email"
                      className="text-sm font-semibold text-ink"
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
                    className={`w-full rounded-xs border px-3.5 py-3 text-base text-ink placeholder:text-ink-soft transition focus:outline-none ${
                      errors.email
                        ? 'border-danger/40 focus:border-danger focus:ring-1 focus:ring-danger'
                        : 'border-line focus:border-wine focus:ring-1 focus:ring-wine'
                    }`}
                  />
                  {errors.email && (
                    <p id="email-error" className="mt-1.5 text-sm text-danger">
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <label
                      htmlFor="password"
                      className="text-sm font-semibold text-ink"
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
                      className={`w-full rounded-xs border px-3.5 py-3 pr-10 text-base text-ink placeholder:text-ink-soft transition focus:outline-none ${
                        errors.password
                          ? 'border-danger/40 focus:border-danger focus:ring-1 focus:ring-danger'
                          : 'border-line focus:border-wine focus:ring-1 focus:ring-wine'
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
                      className="absolute right-0 grid size-11 place-items-center top-1/2 -translate-y-1/2 text-ink-soft transition hover:text-ink cursor-pointer"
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
                      className="mt-1.5 text-sm text-danger"
                    >
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <label
                      htmlFor="confirmPassword"
                      className="text-sm font-semibold text-ink"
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
                      className={`w-full rounded-xs border px-3.5 py-3 pr-10 text-base text-ink placeholder:text-ink-soft transition focus:outline-none ${
                        errors.confirmPassword
                          ? 'border-danger/40 focus:border-danger focus:ring-1 focus:ring-danger'
                          : 'border-line focus:border-wine focus:ring-1 focus:ring-wine'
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
                      className="absolute right-0 grid size-11 place-items-center top-1/2 -translate-y-1/2 text-ink-soft transition hover:text-ink cursor-pointer"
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
                      className="mt-1.5 text-sm text-danger"
                    >
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xs bg-wine py-3.5 px-4 text-sm font-semibold text-white transition hover:bg-wine-deep disabled:cursor-not-allowed disabled:bg-mist disabled:text-ink-soft cursor-pointer active:scale-[0.99]"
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

        <p className="text-center text-sm leading-5 text-ink-soft">
          {msg(
            'By continuing, you agree to ATELIER’s terms of service and privacy policy.',
          )}
        </p>
      </div>
    </div>
  );
};

export default Register;
