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
    errors.fullName = 'Vui lòng nhập họ tên.';
  } else if (values.fullName.trim().length < 2) {
    errors.fullName = 'Họ tên cần ít nhất 2 ký tự.';
  }

  // 2. Email validation
  if (!values.email || !values.email.trim()) {
    errors.email = 'Vui lòng nhập email.';
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Nhập email hợp lệ, ví dụ ten@example.com.';
  }

  // 3. Password validation
  if (!values.password) {
    errors.password = 'Vui lòng nhập mật khẩu.';
  } else if (values.password.length < 8) {
    errors.password = 'Mật khẩu cần ít nhất 8 ký tự.';
  } else if (!PASSWORD_REGEX.test(values.password)) {
    errors.password = 'Mật khẩu cần có chữ hoa, chữ thường và số.';
  }

  // 4. Confirm password validation
  if (!values.confirmPassword) {
    errors.confirmPassword = 'Vui lòng nhập lại mật khẩu.';
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Mật khẩu xác nhận chưa khớp.';
  }

  return errors;
}

export function passwordProblem(data: FormData) {
  const password = String(data.get('newPassword') ?? '');
  if (new TextEncoder().encode(password).length > 72)
    return 'Mật khẩu quá dài. Hãy rút ngắn rồi thử lại.';
  if (password.length < 8 || !PASSWORD_REGEX.test(password))
    return 'Mật khẩu cần ít nhất 8 ký tự, có chữ hoa, chữ thường và số.';
  if (password !== data.get('confirmPassword'))
    return 'Mật khẩu xác nhận chưa khớp.';
}
