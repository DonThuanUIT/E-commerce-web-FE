import React, { useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import { useCreateSupportTicket } from '../hooks/useSupport';
import {
  getSupportError,
  MESSAGE_MAX_LENGTH,
  SUBJECT_MAX_LENGTH,
  toSupportPayload,
  validateSupportForm,
  type SupportFormErrors,
  type SupportFormValues,
} from '../utils/supportForm';

const FIELD_CLASS =
  'mt-1.5 w-full rounded-md border border-[#eaeaea] bg-white px-3 py-2.5 text-sm text-[#333333] placeholder-[#71717a] focus:border-black focus:outline-none aria-invalid:border-rose-500';

/**
 * Question or complaint form for guests and customers (US-27).
 * `?order=CODE` prefills the order the request is about.
 */
export const SupportForm: React.FC = () => {
  const [searchParams] = useSearchParams();
  const isGuest = !customerTokenStorage.getAccessToken();
  const [values, setValues] = useState<SupportFormValues>(() => ({
    name: '',
    email: '',
    orderCode: searchParams.get('order') ?? '',
    subject: '',
    message: '',
  }));
  const [errors, setErrors] = useState<SupportFormErrors>({});
  const createTicket = useCreateSupportTicket();
  const created = createTicket.data;

  const update = (field: keyof SupportFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors = validateSupportForm(values, isGuest);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    createTicket.mutate(toSupportPayload(values, isGuest));
  };

  if (created) {
    return (
      <div
        role="status"
        className="rounded-md border border-[#eaeaea] bg-white p-8 text-center"
      >
        <CheckCircle2
          aria-hidden="true"
          className="mx-auto h-9 w-9 text-emerald-700"
        />
        <h2 className="mt-4 text-lg font-medium text-black">
          Đã nhận yêu cầu {created.ticketCode}
        </h2>
        <p className="mt-2 text-sm break-words text-[#71717a]">
          Phản hồi sẽ được gửi tới {created.contactEmail}.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {!isGuest && (
            <Link
              to={`/account/support?id=${created.id}`}
              className="inline-flex h-10 items-center rounded-md bg-black px-5 text-xs font-medium text-white hover:bg-[#222222]"
            >
              Theo dõi yêu cầu
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              setValues((current) => ({
                ...current,
                orderCode: '',
                subject: '',
                message: '',
              }));
              createTicket.reset();
            }}
            className="inline-flex h-10 cursor-pointer items-center rounded-md border border-[#eaeaea] bg-white px-5 text-xs font-medium text-black hover:border-black"
          >
            Gửi yêu cầu khác
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="space-y-5 rounded-md border border-[#eaeaea] bg-white p-5 sm:p-8"
    >
      {isGuest && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Họ tên" error={errors.name}>
            {(field) => (
              <input
                {...field}
                value={values.name}
                autoComplete="name"
                maxLength={255}
                onChange={(event) => update('name', event.target.value)}
              />
            )}
          </Field>
          <Field label="Email nhận phản hồi" error={errors.email}>
            {(field) => (
              <input
                {...field}
                type="email"
                value={values.email}
                autoComplete="email"
                maxLength={255}
                onChange={(event) => update('email', event.target.value)}
              />
            )}
          </Field>
        </div>
      )}
      <Field
        label="Mã đơn hàng (nếu có)"
        hint={
          isGuest
            ? 'Email phía trên phải trùng với email đã dùng khi đặt đơn.'
            : undefined
        }
      >
        {(field) => (
          <input
            {...field}
            value={values.orderCode}
            maxLength={50}
            onChange={(event) => update('orderCode', event.target.value)}
          />
        )}
      </Field>
      <Field label="Chủ đề" error={errors.subject}>
        {(field) => (
          <input
            {...field}
            value={values.subject}
            maxLength={SUBJECT_MAX_LENGTH}
            onChange={(event) => update('subject', event.target.value)}
          />
        )}
      </Field>
      <Field label="Nội dung" error={errors.message}>
        {(field) => (
          <textarea
            {...field}
            rows={6}
            value={values.message}
            maxLength={MESSAGE_MAX_LENGTH}
            onChange={(event) => update('message', event.target.value)}
          />
        )}
      </Field>
      {createTicket.isError && (
        <p
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          {getSupportError(createTicket.error)}
        </p>
      )}
      <button
        type="submit"
        disabled={createTicket.isPending}
        className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-md bg-black px-6 text-sm font-medium text-white hover:bg-[#222222] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        {createTicket.isPending ? 'Đang gửi…' : 'Gửi yêu cầu'}
      </button>
    </form>
  );
};

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  children: (field: {
    id: string;
    className: string;
    'aria-invalid': boolean;
    'aria-describedby': string | undefined;
  }) => React.ReactNode;
}

const Field: React.FC<FieldProps> = ({ label, error, hint, children }) => {
  const id = useId();
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="text-xs font-medium text-[#333333]">
        {label}
      </label>
      {children({
        id,
        className: FIELD_CLASS,
        'aria-invalid': Boolean(error),
        'aria-describedby': note ? `${id}-note` : undefined,
      })}
      {note && (
        <p
          id={`${id}-note`}
          className={`mt-1 text-xs ${error ? 'text-rose-700' : 'text-[#71717a]'}`}
        >
          {note}
        </p>
      )}
    </div>
  );
};
