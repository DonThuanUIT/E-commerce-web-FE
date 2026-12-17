import type { ReactNode } from 'react';

/** Shared input appearance within the product form, using existing admin tokens. */
export const productInputClassName =
  'w-full min-w-0 rounded-lg border border-[#edeef0] bg-surface-container-lowest px-4 py-2.5 font-body text-sm leading-6 text-on-surface shadow-2xs focus:outline-none focus:ring-1 focus:ring-primary aria-invalid:border-error aria-invalid:focus:ring-error disabled:bg-surface-container-low disabled:text-secondary';

/** Label, hint and error for a single product control. */
interface ProductFormFieldProps {
  /** Input ID used by the label; hint/error IDs append their respective suffix. */
  id: string;
  /** Visible input label. */
  label: string;
  /** Shows a required marker; defaults to false. */
  required?: boolean;
  /** Optional explanatory text, associated by the input when present. */
  hint?: string;
  /** Inline feedback; omitted when the field is valid or untouched. */
  error?: string;
  /** Controlled input, select or textarea supplied by the owning section. */
  children: ReactNode;
}

/**
 * Associates a product field label with its control and renders inline feedback.
 * @param {ProductFormFieldProps} props - Label metadata and controlled child input.
 * @returns {React.JSX.Element} Labeled control with optional hint/error paragraphs.
 */
export function ProductFormField({
  id,
  label,
  required = false,
  hint,
  error,
  children,
}: ProductFormFieldProps) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label
        htmlFor={id}
        className="block font-label text-sm font-normal uppercase tracking-[0.05em] text-secondary"
      >
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-error">
            *
          </span>
        )}
      </label>
      {children}
      {hint && (
        <p
          id={`${id}-hint`}
          className="font-body text-xs leading-relaxed text-secondary"
        >
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="font-body text-xs text-error">
          {error}
        </p>
      )}
    </div>
  );
}
