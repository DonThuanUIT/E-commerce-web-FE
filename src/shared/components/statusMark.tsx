import type { ReactNode } from 'react';

/** Meaning of a status, mapped to one of the storefront status colors. */
export type StatusTone = 'ok' | 'info' | 'warn' | 'danger' | 'neutral';

const TONE_CLASS: Record<StatusTone, string> = {
  ok: 'text-ok',
  info: 'text-info',
  warn: 'text-warn',
  danger: 'text-danger',
  neutral: 'text-ink-soft',
};

/** Label and look of one status. */
interface StatusMarkProps {
  /** Color of the square and the text. */
  tone: StatusTone;
  /** Draws an outlined square, for states that are open or not started. */
  hollow?: boolean;
  /** Visible status text; the color only supports it. */
  children: ReactNode;
}

/**
 * Shows a storefront status as a small colored square followed by its text.
 *
 * @param {StatusMarkProps} props - Tone, square style and status text.
 * @returns {React.JSX.Element} Inline status label.
 */
export function StatusMark({ tone, hollow, children }: StatusMarkProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap ${TONE_CLASS[tone]}`}
    >
      <i
        aria-hidden="true"
        className={`size-[9px] shrink-0 border-2 border-current ${hollow ? '' : 'bg-current'}`}
      />
      {children}
    </span>
  );
}
