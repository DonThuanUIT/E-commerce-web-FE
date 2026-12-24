import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { msg } from '../i18n/language.ts';

interface DialogProps {
  title: ReactNode;
  children: ReactNode;
  /** Runs when the shopper dismisses the dialog. The parent then unmounts it. */
  onClose: () => void;
  /** While true (a request is running), the dialog cannot be dismissed. */
  busy?: boolean;
  /**
   * `wide` is 720px instead of 560px; `drawer` sits on the right edge; `top` is a full-width
   * sheet at the top of the screen, whose title is only read out.
   */
  variant?: 'default' | 'wide' | 'drawer' | 'top';
  /** Shown beside the close button of a `top` dialog. */
  header?: ReactNode;
  /** Turn off for forms, where a stray click would lose what was typed. */
  closeOnBackdrop?: boolean;
  /** Pinned to the bottom of a drawer. Other variants put actions in `children`. */
  footer?: ReactNode;
}

/**
 * Storefront dialog on top of the native `<dialog>`, which keeps focus inside, makes the page
 * behind it inert and closes on Escape. Phones show it as a bottom sheet.
 *
 * Mount it only while it is open. Focus returns to the control that opened it. To focus a
 * field first, give it `data-autofocus`; otherwise the dialog itself takes focus.
 */
export function Dialog({
  title,
  children,
  onClose,
  busy = false,
  variant = 'default',
  header,
  closeOnBackdrop = true,
  footer,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.showModal();
    (dialog.querySelector<HTMLElement>('[data-autofocus]') ?? dialog).focus();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  const closeButton = (
    <button
      type="button"
      onClick={onClose}
      disabled={busy}
      aria-label={msg('Close dialog')}
      className="shop-icon-btn -mr-2.5"
    >
      <X className="size-6" strokeWidth={1.6} aria-hidden />
    </button>
  );
  const heading = (
    <h2
      id={titleId}
      className="min-w-0 flex-1 text-[22px] leading-[30px] wrap-anywhere"
    >
      {title}
    </h2>
  );

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-labelledby={titleId}
      aria-busy={busy}
      className={`shop-dialog ${
        variant === 'wide'
          ? 'shop-dialog-wide'
          : variant === 'drawer'
            ? 'shop-dialog-drawer'
            : variant === 'top'
              ? 'shop-dialog-top'
              : ''
      }`}
      // Browsers let `cancel` be prevented once; a second Escape would close it anyway.
      onKeyDown={(event) => {
        if (busy && event.key === 'Escape') event.preventDefault();
      }}
      onCancel={(event) => {
        // A file picker inside the dialog also fires `cancel`, and it bubbles.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (!busy) onClose();
      }}
      // Compare press and release, so dragging a text selection out does not close it.
      onPointerDown={(event) => {
        pressedBackdrop.current = isOutside(event);
      }}
      onClick={(event) => {
        if (
          closeOnBackdrop &&
          !busy &&
          pressedBackdrop.current &&
          event.target === event.currentTarget &&
          isOutside(event)
        )
          onClose();
      }}
    >
      {variant === 'drawer' ? (
        <div className="flex min-h-full flex-col">
          <div className="sticky top-0 z-10 flex min-h-14 items-center gap-2 border-b border-line bg-white px-4 sm:min-h-18 sm:px-8">
            {heading}
            {closeButton}
          </div>
          <div className="flex-1">{children}</div>
          {footer && (
            <div className="sticky bottom-0 z-10 border-t border-line bg-white px-4 py-3 sm:px-8 sm:py-4">
              {footer}
            </div>
          )}
        </div>
      ) : variant === 'top' ? (
        <>
          <h2 id={titleId} className="sr-only">
            {title}
          </h2>
          <div className="sticky top-0 z-10 bg-white">
            <div className="shop-wrap flex h-14 items-center gap-3 desk:h-18">
              {header}
              {closeButton}
            </div>
          </div>
          {children}
        </>
      ) : (
        <>
          <div className="mb-4 flex items-start gap-4">
            {heading}
            <div className="-mt-[7px] flex">{closeButton}</div>
          </div>
          {children}
          {footer}
        </>
      )}
    </dialog>
  );
}

/** The backdrop belongs to the dialog element, so tell it apart by position. */
function isOutside(event: React.MouseEvent<HTMLDialogElement>): boolean {
  const box = event.currentTarget.getBoundingClientRect();
  return (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  );
}
