import { msg } from '../../../shared/i18n/language.ts';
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

const FIELD_CLASS = 'field';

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
      <div role="status">
        <CheckCircle2
          aria-hidden="true"
          className="size-8 text-ok"
          strokeWidth={1.6}
        />
        <h2 className="type-h3 mt-4 break-words">
          {msg('Request received')} {created.ticketCode}
        </h2>
        <p className="mt-2 break-words text-ink-soft">
          {msg('Replies will go to')} {created.contactEmail}.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {!isGuest && (
            <Link
              to={`/account/support?id=${created.id}`}
              className="btn btn-primary"
            >
              {msg('Track request')}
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
            className="btn btn-outline"
          >
            {msg('Send another request')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5">
      {isGuest && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={msg('Full name')} error={errors.name}>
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
          <Field label={msg('Reply email')} error={errors.email}>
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
        label={msg('Order number (optional)')}
        hint={isGuest ? msg('Use the same email as your order.') : undefined}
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
      <Field label={msg('Subject')} error={errors.subject}>
        {(field) => (
          <input
            {...field}
            value={values.subject}
            maxLength={SUBJECT_MAX_LENGTH}
            onChange={(event) => update('subject', event.target.value)}
          />
        )}
      </Field>
      <Field label={msg('Message')} error={errors.message}>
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
        <p role="alert" className="notice text-danger">
          {getSupportError(createTicket.error)}
        </p>
      )}
      <button
        type="submit"
        disabled={createTicket.isPending}
        className="btn btn-primary w-full sm:w-auto"
      >
        {createTicket.isPending ? msg('Sending…') : msg('Submit request')}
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
      <label htmlFor={id} className="field-label">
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
          className={error ? 'field-error' : 'mt-1.5 text-sm text-ink-soft'}
        >
          {note}
        </p>
      )}
    </div>
  );
};
