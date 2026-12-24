import type { ReactNode } from 'react';

interface FieldControlProps {
  id: string;
  className: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

interface CheckoutFieldProps {
  id: string;
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  className?: string;
  /** Renders the input or textarea with the props that tie it to its label and error. */
  children: (control: FieldControlProps) => ReactNode;
}

export function CheckoutField({
  id,
  label,
  error,
  hint,
  className = '',
  children,
}: CheckoutFieldProps) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className="shop-label">
        {label}
      </label>
      {children({
        id,
        className: 'shop-input',
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy || undefined,
      })}
      {error && (
        <p id={`${id}-error`} className="shop-error">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="shop-hint">
          {hint}
        </p>
      )}
    </div>
  );
}
