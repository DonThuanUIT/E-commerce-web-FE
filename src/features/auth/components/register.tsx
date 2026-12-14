import { OAuthOptions } from './OAuthOptions';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Headphones,
} from 'lucide-react';
import { useRegister } from '../hooks/useRegister';
import { EditorialHero } from './editorialHero';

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

  return (
    <div className="flex min-h-screen w-full flex-col bg-white lg:flex-row">
      {/* Left Column: Dynamic Editorial Fashion Carousel */}
      <EditorialHero />

      {/* Right Column: Authentication & Registration Form */}
      <div className="flex w-full flex-1 flex-col justify-between overflow-y-auto px-6 py-8 sm:px-12 sm:py-10 md:px-16 lg:w-1/2 lg:px-16 xl:px-24">
        {/* Top Header Navigation */}
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="group inline-flex items-center gap-2 text-xs font-medium tracking-wider text-neutral-600 transition hover:text-black uppercase"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-1" />
            <span>Return to Atelier</span>
          </Link>
          <span className="text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
            Client Portal
          </span>
        </div>

        {/* Form Container */}
        <div className="mx-auto my-auto w-full max-w-md py-8">
          {/* Segmented Tab Switcher */}
          <div className="mb-8 grid grid-cols-2 rounded-xl bg-neutral-100 p-1 text-xs">
            <Link
              to="/auth/login"
              className="rounded-lg py-2.5 text-center font-medium text-neutral-500 transition hover:text-neutral-900"
            >
              Sign In
            </Link>
            <span className="rounded-lg bg-white py-2.5 text-center font-semibold text-neutral-900 shadow-sm transition">
              Create Account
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
                    Account Registered Successfully!
                  </h3>
                  <p className="text-xs text-emerald-700">
                    Verify your email before signing in.
                  </p>
                </div>
              </div>

              <div className="space-y-2 rounded-lg bg-white/80 p-4 text-xs leading-relaxed text-neutral-700 border border-emerald-100">
                <p>
                  Check your inbox for a verification link at
                  <strong className="block break-all font-semibold text-neutral-900 mt-1">
                    {registeredUser.email}
                  </strong>
                </p>
                <p className="text-neutral-500">
                  Open the link to confirm your email address. If you can’t find
                  the message, check your spam folder.
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <Link
                  to="/auth/login"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-black py-3.5 px-4 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-neutral-800"
                >
                  <span>Proceed to Sign In</span>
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
                  Register another account
                </button>
              </div>
            </div>
          ) : (
            /* Registration Form */
            <div>
              <div className="mb-6">
                <h1 className="text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
                  Create Account
                </h1>
                <p className="mt-2 text-xs leading-relaxed text-neutral-500 sm:text-sm">
                  Join Atelier to access bespoke orders, curated wishlist, and
                  personal atelier concierge.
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

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {/* Full Name */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label
                      htmlFor="fullName"
                      className="text-[11px] font-semibold tracking-wider text-neutral-700 uppercase"
                    >
                      Full Name
                    </label>
                    <span className="text-[11px] text-neutral-400">
                      Required
                    </span>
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
                    placeholder="Elena Rostova"
                    autoComplete="name"
                    disabled={isSubmitting}
                    className={`w-full rounded-lg border px-3.5 py-3 text-sm text-neutral-900 placeholder-neutral-400 transition focus:outline-none ${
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
                      className="text-[11px] font-semibold tracking-wider text-neutral-700 uppercase"
                    >
                      Email Address
                    </label>
                    <span className="text-[11px] text-neutral-400">
                      Required
                    </span>
                  </div>
                  <input
                    id="email"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'email-error' : undefined}
                    name="email"
                    type="email"
                    value={values.email}
                    onChange={handleChange}
                    placeholder="elena.rostova@maison.vn"
                    autoComplete="email"
                    disabled={isSubmitting}
                    className={`w-full rounded-lg border px-3.5 py-3 text-sm text-neutral-900 placeholder-neutral-400 transition focus:outline-none ${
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
                      className="text-[11px] font-semibold tracking-wider text-neutral-700 uppercase"
                    >
                      Password
                    </label>
                    <span className="text-[11px] text-neutral-400">
                      Min 8 chars, 1 uppercase, 1 digit
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="password"
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={
                        errors.password ? 'password-error' : undefined
                      }
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={values.password}
                      onChange={handleChange}
                      placeholder="••••••••••••"
                      autoComplete="new-password"
                      disabled={isSubmitting}
                      className={`w-full rounded-lg border px-3.5 py-3 pr-10 text-sm text-neutral-900 placeholder-neutral-400 transition focus:outline-none ${
                        errors.password
                          ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                          : 'border-neutral-200 focus:border-black focus:ring-1 focus:ring-black'
                      }`}
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 transition hover:text-neutral-700 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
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
                      className="text-[11px] font-semibold tracking-wider text-neutral-700 uppercase"
                    >
                      Confirm Password
                    </label>
                    <span className="text-[11px] text-neutral-400">
                      Required
                    </span>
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
                      className={`w-full rounded-lg border px-3.5 py-3 pr-10 text-sm text-neutral-900 placeholder-neutral-400 transition focus:outline-none ${
                        errors.confirmPassword
                          ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                          : 'border-neutral-200 focus:border-black focus:ring-1 focus:ring-black'
                      }`}
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword
                          ? 'Hide confirm password'
                          : 'Show confirm password'
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 transition hover:text-neutral-700 cursor-pointer"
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

                {/* Terms agreement */}
                <div className="pt-1">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      name="acceptTerms"
                      checked={values.acceptTerms}
                      onChange={handleChange}
                      disabled={isSubmitting}
                      className="mt-0.5 h-4 w-4 rounded border-neutral-300 accent-black text-black focus:ring-black"
                    />
                    <span className="text-xs text-neutral-600 leading-tight">
                      I agree to receive lookbook updates and bespoke service
                      notifications from Atelier.
                    </span>
                  </label>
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
                      <span>CREATING ACCOUNT...</span>
                    </>
                  ) : (
                    <>
                      <span>CREATE ACCOUNT</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </form>

              <OAuthOptions />
            </div>
          )}
        </div>

        {/* Footer info & Concierge */}
        <div className="pt-6 text-center">
          <p className="text-[11px] leading-relaxed text-neutral-400">
            By continuing, you agree to ATELIER's{' '}
            <a
              href="#terms"
              className="underline underline-offset-2 transition hover:text-neutral-700"
            >
              Terms of Service
            </a>{' '}
            and{' '}
            <a
              href="#privacy"
              className="underline underline-offset-2 transition hover:text-neutral-700"
            >
              Privacy Policy
            </a>
            .
          </p>
          <div className="mt-3 flex items-center justify-center gap-2 text-[10px] font-semibold tracking-widest text-neutral-400 uppercase">
            <Headphones className="h-3.5 w-3.5" />
            <span>Concierge Assistance Available 24/7</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
