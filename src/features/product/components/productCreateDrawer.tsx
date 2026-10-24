import { useEffect, useRef } from 'react';
import { PackagePlus, X } from 'lucide-react';

/** Visibility and dismissal contract for the product creation shell. */
interface ProductCreateDrawerProps {
  /** Opens the modal drawer; false keeps it hidden and outside keyboard navigation. */
  isOpen: boolean;
  /** Requests dismissal when the user presses Escape or activates a close button. */
  onClose: () => void;
}

/**
 * Presents the creation entry while the product form is being implemented.
 * Native dialog behavior traps keyboard focus, handles Escape and restores focus
 * when closed. This shell has no fields, submit action or API requests.
 * @param {ProductCreateDrawerProps} props - Controlled visibility and dismissal.
 * @returns {React.JSX.Element} Modal drawer with an editor availability notice.
 */
export function ProductCreateDrawer({
  isOpen,
  onClose,
}: ProductCreateDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;

    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      id="product-create-drawer"
      aria-labelledby="product-create-heading"
      aria-describedby="product-create-description"
      onCancel={onClose}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-lg flex-col border-0 bg-surface-container-lowest p-0 text-on-surface shadow-xl backdrop:bg-black/40 open:flex"
    >
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[#e5e7eb] p-4 sm:p-6">
        <div className="min-w-0">
          <p className="mb-1 font-label-sm uppercase tracking-widest text-secondary">
            Catalog management
          </p>
          <h2 id="product-create-heading" className="font-headline-md">
            Create product
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product creation"
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-secondary transition-colors hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="rounded-lg border border-[#e5e7eb] bg-surface-container-low p-5">
          <PackagePlus
            aria-hidden="true"
            className="mb-4 h-6 w-6 text-secondary"
          />
          <h3 className="font-label-md text-on-surface">
            The product editor is not available yet
          </h3>
          <p
            id="product-create-description"
            className="mt-3 font-body-sm leading-relaxed text-secondary"
          >
            Product details, categories, images and variants will be managed
            here. Product creation will be available when the editor is ready.
          </p>
        </div>
      </div>

      <div className="flex shrink-0 justify-end border-t border-[#e5e7eb] p-4 sm:p-6">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-outline-variant px-space-lg py-2 font-label-md uppercase tracking-wider transition-colors hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Close
        </button>
      </div>
    </dialog>
  );
}
