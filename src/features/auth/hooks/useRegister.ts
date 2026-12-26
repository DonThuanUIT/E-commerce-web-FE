import { msg } from '../../../shared/i18n/language.ts';
import { useState } from 'react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { authService } from '../services/authService';
import type {
  RegisterFormErrors,
  RegisterFormValues,
  RegisteredUser,
} from '../types/auth';
import { validateRegisterForm } from '../utils/validation';

const initialValues: RegisterFormValues = {
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
};

/**
 * Manages form state, client-side validation, and registration API interaction.
 */
export function useRegister() {
  const [values, setValues] = useState<RegisterFormValues>(initialValues);
  const [errors, setErrors] = useState<RegisterFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [registeredUser, setRegisteredUser] = useState<RegisteredUser | null>(
    null,
  );
  const [generalError, setGeneralError] = useState<string | null>(null);

  /**
   * Updates a single field value and clears its associated validation error.
   */
  const setFieldValue = (field: keyof RegisterFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (generalError) {
      setGeneralError(null);
    }
  };

  /**
   * Input change event handler.
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFieldValue(name as keyof RegisterFormValues, value);
  };

  /**
   * Resets form back to initial state.
   */
  const resetForm = () => {
    setValues(initialValues);
    setErrors({});
    setIsSubmitting(false);
    setIsSuccess(false);
    setRegisteredUser(null);
    setGeneralError(null);
  };

  /**
   * Handles form submission, running client validation first before invoking the API.
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Client-side validation
    const validationErrors = validateRegisterForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setGeneralError(msg('Check the highlighted fields.'));
      return;
    }

    // 2. Call registration API
    setIsSubmitting(true);
    setGeneralError(null);
    setErrors({});

    try {
      const result = await authService.register({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
      });

      setValues(initialValues);
      setRegisteredUser(result);
      setIsSuccess(true);
    } catch (err: unknown) {
      if (err instanceof ApiRequestError) {
        const serverErrors: RegisterFormErrors = {};
        if (err.fieldErrors && err.fieldErrors.length > 0) {
          for (const fe of err.fieldErrors) {
            if (fe.field === 'email')
              serverErrors.email = msg(
                'Enter a valid email, e.g. name@example.com.',
              );
            else if (fe.field === 'password')
              serverErrors.password = msg(
                'Use at least 8 characters including uppercase, lowercase and a digit.',
              );
            else if (fe.field === 'fullName' || fe.field === 'full_name')
              serverErrors.fullName = msg('Enter your full name.');
          }
        }

        // Map duplicate email status or code
        if (err.status === 409 || err.code === 'EMAIL_ALREADY_REGISTERED') {
          serverErrors.email = msg(
            'Email already registered. Sign in or reset your password.',
          );
        }

        setErrors(serverErrors);
        setGeneralError(
          Object.keys(serverErrors).length
            ? msg('Check the highlighted fields.')
            : msg('Could not create account. Try again.'),
        );
      } else {
        setGeneralError(msg('Connection failed. Try again.'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    values,
    errors,
    isSubmitting,
    isSuccess,
    registeredUser,
    generalError,
    handleChange,
    setFieldValue,
    handleSubmit,
    resetForm,
  };
}
