import { msg } from '../../../shared/i18n/language.ts';
import { PasswordChecklist } from './passwordChecklist';
import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useRegister } from '../hooks/useRegister';
import { AuthShell, RevealButton } from './authShell';
import { OAuthOptions } from './oauthOptions';

/**
 * Customer registration screen.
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
    <AuthShell
      back={{ to: '/', label: msg('Back to store') }}
      footer={
        <p className="text-center text-sm leading-5 text-ink-soft">
          {msg(
            'By continuing, you agree to ATELIER’s terms of service and privacy policy.',
          )}
        </p>
      }
    >
      {isSuccess && registeredUser ? (
        /* Success Confirmation State */
        <div role="status" className="space-y-5">
          <CheckCircle2
            aria-hidden="true"
            className="size-8 text-ok"
            strokeWidth={1.6}
          />
          <h1 className="type-h2">{msg('Account created')}</h1>
          <div className="space-y-3">
            <p>
              {msg('Open the email sent to')}
              <strong className="mt-1 block font-semibold break-all">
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
                className="font-semibold text-ink underline underline-offset-4"
              >
                {msg('resend email')}
              </Link>
              .
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <Link to="/auth/login" className="btn btn-primary w-full">
              {msg('Go to sign in')}
            </Link>
            <button
              type="button"
              onClick={() => {
                setShowPassword(false);
                setShowConfirmPassword(false);
                resetForm();
              }}
              className="btn-text w-full cursor-pointer text-sm"
            >
              {msg('Register another account')}
            </button>
          </div>
        </div>
      ) : (
        /* Registration Form */
        <div>
          <div className="mb-7">
            <h1 className="type-h2">{msg('Create account')}</h1>
            <p className="mt-2 text-ink-soft">
              {msg('Save favorites and track orders.')}
            </p>
          </div>

          {/* General Error Banner */}
          {generalError && (
            <div role="alert" className="notice mb-5 text-danger">
              {generalError}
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
              <label htmlFor="fullName" className="field-label">
                {msg('Full name')}
              </label>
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
                autoComplete="name"
                disabled={isSubmitting}
                className="field"
              />
              {errors.fullName && (
                <p id="fullName-error" className="field-error">
                  {errors.fullName}
                </p>
              )}
            </div>

            {/* Email Address */}
            <div>
              <label htmlFor="email" className="field-label">
                {msg('Email address')}
              </label>
              <input
                id="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
                name="email"
                type="email"
                value={values.email}
                onChange={handleChange}
                autoComplete="email"
                disabled={isSubmitting}
                className="field"
              />
              {errors.email && (
                <p id="email-error" className="field-error">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="field-label">
                {msg('Password')}
              </label>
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
                  autoComplete="new-password"
                  disabled={isSubmitting}
                  className="field pr-14"
                />
                <RevealButton
                  shown={showPassword}
                  label={
                    showPassword ? msg('Hide password') : msg('Show password')
                  }
                  onClick={() => setShowPassword((prev) => !prev)}
                />
              </div>
              <PasswordChecklist password={values.password} />
              {errors.password && (
                <p id="password-error" className="field-error">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirmPassword" className="field-label">
                {msg('Confirm password')}
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword ? 'confirmPassword-error' : undefined
                  }
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={values.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                  disabled={isSubmitting}
                  className="field pr-14"
                />
                <RevealButton
                  shown={showConfirmPassword}
                  label={
                    showConfirmPassword
                      ? msg('Hide confirmation')
                      : msg('Show confirmation')
                  }
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                />
              </div>
              {errors.confirmPassword && (
                <p id="confirmPassword-error" className="field-error">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn btn-primary w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 motion-safe:animate-spin" />
                  <span>{msg('Creating account…')}</span>
                </>
              ) : (
                msg('Create account')
              )}
            </button>
          </form>
          <OAuthOptions />
          <p className="flex flex-wrap items-center justify-center gap-x-2.5 pt-5">
            {msg('Already have an account?')}
            <Link
              to="/auth/login"
              className="btn-text inline-flex items-center font-semibold text-wine"
            >
              {msg('Sign in')}
            </Link>
          </p>
        </div>
      )}
    </AuthShell>
  );
};

export default Register;
