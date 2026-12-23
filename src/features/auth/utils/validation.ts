import { msg } from '../../../shared/i18n/language.ts';
import type { RegisterFormErrors, RegisterFormValues } from '../types/auth';

/**
 * Email format matching standard addresses with valid domain extensions.
 */
export const EMAIL_REGEX =
  /^[a-zA-Z0-9._%+-]+@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;

/**
 * Password policy requiring at least 1 uppercase, 1 lowercase, and 1 numeric digit.
 */
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;

/**
 * Validates registration form values on the client side.
 *
 * @param values - Current form input values
 * @returns Object containing field-level error messages, if any
 */
export function validateRegisterForm(
  values: RegisterFormValues,
): RegisterFormErrors {
  const errors: RegisterFormErrors = {};

  // 1. Full name validation
  if (!values.fullName || !values.fullName.trim()) {
    errors.fullName = msg('Enter your full name.');
  } else if (values.fullName.trim().length < 2) {
    errors.fullName = msg('Enter at least 2 characters.');
  }

  // 2. Email validation
  if (!values.email || !values.email.trim()) {
    errors.email = msg('Enter your email.');
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = msg('Enter a valid email, e.g. name@example.com.');
  }

  // 3. Password validation
  if (!values.password) {
    errors.password = msg('Enter your password.');
  } else if (values.password.length < 8) {
    errors.password = msg('Use at least 8 characters.');
  } else if (!PASSWORD_REGEX.test(values.password)) {
    errors.password = msg('Include uppercase, lowercase and a number.');
  }

  // 4. Confirm password validation
  if (!values.confirmPassword) {
    errors.confirmPassword = msg('Confirm your password.');
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = msg('Passwords do not match.');
  }

  return errors;
}

export function passwordProblem(data: FormData) {
  const password = String(data.get('newPassword') ?? '');
  if (new TextEncoder().encode(password).length > 72)
    return msg('Password too long. Shorten it and try again.');
  if (password.length < 8 || !PASSWORD_REGEX.test(password))
    return msg(
      'Use at least 8 characters including uppercase, lowercase and a digit.',
    );
  if (password !== data.get('confirmPassword'))
    return msg('Passwords do not match.');
}
