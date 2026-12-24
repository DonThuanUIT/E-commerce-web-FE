import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { Dialog } from '../../../shared/components/Dialog';
import type { CustomerAddress } from '../types/addressType';

interface DeleteAddressModalProps {
  address: CustomerAddress | null;
  isDeleting: boolean;
  deleteError?: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

/**
 * Confirmation modal for deleting a customer delivery address.
 */
export const DeleteAddressModal: React.FC<DeleteAddressModalProps> = ({
  address,
  isDeleting,
  deleteError,
  onCancel,
  onConfirm,
}) => {
  if (!address) return null;

  return (
    <Dialog
      title={msg('Delete Delivery Address')}
      onClose={onCancel}
      busy={isDeleting}
    >
      <p className="wrap-anywhere">
        {msg('Are you sure you want to remove the address for')}{' '}
        <span className="font-semibold">{address.recipientName}</span>?
      </p>
      <p className="shop-sub pt-2 wrap-anywhere">
        {address.addressLine}, {address.ward}, {address.district},{' '}
        {address.province}
      </p>
      {address.isDefault && (
        <p className="pt-2">
          {msg('This is currently your')}{' '}
          <strong>{msg('default address')}</strong>
          {msg(
            '. If you delete it, your most recent remaining address will automatically be set as the new default.',
          )}
        </p>
      )}
      {deleteError && (
        <p role="alert" className="shop-note shop-note-alert mt-4">
          {deleteError}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-6">
        <button
          type="button"
          onClick={onCancel}
          disabled={isDeleting}
          className="shop-btn shop-btn-outline max-sm:flex-1 max-sm:px-4 sm:min-w-40"
        >
          {msg('Cancel')}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isDeleting}
          className="shop-btn max-sm:flex-1 max-sm:px-4 sm:min-w-40"
        >
          {isDeleting ? msg('Deleting...') : msg('Delete Address')}
        </button>
      </div>
    </Dialog>
  );
};
