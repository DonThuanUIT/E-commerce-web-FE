import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { X } from 'lucide-react';
import type { CustomerAddress } from '../types/addressType';

interface DeleteAddressModalProps {
  address: CustomerAddress | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

/**
 * Confirmation modal for deleting a customer delivery address.
 */
export const DeleteAddressModal: React.FC<DeleteAddressModalProps> = ({
  address,
  isDeleting,
  onCancel,
  onConfirm,
}) => {
  if (!address) return null;

  return (
    <div
      className="dialog-scrim fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-address-title"
    >
      <div className="dialog-panel max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto">
        <div className="flex items-center justify-between gap-3 px-6 pt-5">
          <h2 id="delete-address-title" className="type-h3">
            {msg('Delete delivery address')}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="btn-icon"
            aria-label={msg('Close dialog')}
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className="space-y-3 px-6 py-4 text-ink-soft">
          <p>
            {msg('Are you sure you want to remove the address for')}{' '}
            <span className="font-semibold text-ink">
              {address.recipientName}
            </span>
            ?
          </p>
          <p className="break-words text-ink">
            {address.addressLine}, {address.ward}, {address.district},{' '}
            {address.province}
          </p>
          {address.isDefault && (
            <div className="notice text-warn">
              {msg('This is currently your')}{' '}
              <strong>{msg('default address')}</strong>
              {msg(
                '. If you delete it, your most recent remaining address will automatically be set as the new default.',
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-3 px-6 pt-2 pb-6 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="btn btn-outline"
          >
            {msg('Cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="btn btn-danger"
          >
            {isDeleting ? msg('Deleting…') : msg('Delete address')}
          </button>
        </div>
      </div>
    </div>
  );
};
