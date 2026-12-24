import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-address-title"
    >
      <div className="w-full max-w-md rounded-xs border border-line bg-white shadow-[0_16px_48px_rgb(36_18_26/0.16)]">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div className="flex items-center gap-2 text-danger">
            <AlertTriangle className="h-5 w-5" />
            <h2
              id="delete-address-title"
              className="text-base font-semibold text-ink"
            >
              {msg('Delete Delivery Address')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xs p-1 text-ink-soft hover:bg-mist-light hover:text-ink cursor-pointer"
            aria-label={msg('Close dialog')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 px-6 py-5 text-sm text-ink-soft">
          <p>
            {msg('Are you sure you want to remove the address for')}{' '}
            <span className="font-semibold text-ink">
              {address.recipientName}
            </span>
            ?
          </p>
          <p className="rounded-xs border border-line bg-mist-light px-3.5 py-2.5 text-sm text-ink">
            {address.addressLine}, {address.ward}, {address.district},{' '}
            {address.province}
          </p>
          {address.isDefault && (
            <div className="rounded-xs border border-warn/40 bg-mist-light px-3.5 py-2.5 text-sm text-warn">
              {msg('This is currently your')}{' '}
              <strong>{msg('default address')}</strong>
              {msg(
                '. If you delete it, your most recent remaining address will automatically be set as the new default.',
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-xs border border-field bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-mist-light cursor-pointer"
          >
            {msg('Cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="rounded-xs bg-danger px-4 py-2 text-sm font-semibold text-white hover:bg-danger/90 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {isDeleting ? msg('Deleting...') : msg('Delete Address')}
          </button>
        </div>
      </div>
    </div>
  );
};
