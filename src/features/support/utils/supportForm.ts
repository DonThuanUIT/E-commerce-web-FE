import type { CreateSupportTicketPayload } from '../types/supportType';

export const SUBJECT_MAX_LENGTH = 200;
export const MESSAGE_MAX_LENGTH = 4000;

export interface SupportFormValues {
  name: string;
  email: string;
  orderCode: string;
  subject: string;
  message: string;
}

export type SupportFormErrors = Partial<
  Record<keyof SupportFormValues, string>
>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Returns one message per invalid field; only guests must give their contact details. */
export function validateSupportForm(
  values: SupportFormValues,
  isGuest: boolean,
): SupportFormErrors {
  const errors: SupportFormErrors = {};
  if (isGuest && !values.name.trim()) errors.name = 'Vui lòng nhập họ tên.';
  if (isGuest && !EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Vui lòng nhập email hợp lệ để nhận phản hồi.';
  }
  if (!values.subject.trim()) errors.subject = 'Vui lòng nhập chủ đề.';
  if (!values.message.trim()) errors.message = 'Vui lòng nhập nội dung.';
  return errors;
}

/** Trims the form into a request body without empty or account-owned fields. */
export function toSupportPayload(
  values: SupportFormValues,
  isGuest: boolean,
): CreateSupportTicketPayload {
  return {
    name: isGuest ? values.name.trim() : undefined,
    email: isGuest ? values.email.trim() : undefined,
    orderCode: values.orderCode.trim().replace(/^#/, '') || undefined,
    subject: values.subject.trim(),
    message: values.message.trim(),
  };
}

const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  FORBIDDEN: 'Bạn không có quyền xử lý yêu cầu hỗ trợ.',
  VALIDATION_ERROR: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.',
};

/** Vietnamese message for a failed support request. */
export function getSupportError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : '';
  if (ERROR_MESSAGES[code]) return ERROR_MESSAGES[code];
  return error instanceof Error
    ? error.message
    : 'Không thể xử lý yêu cầu hỗ trợ.';
}
