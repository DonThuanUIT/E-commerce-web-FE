import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import type { CustomerAddress } from '../types/addressType';

interface AddressCardProps {
  address: CustomerAddress;
  isOnlyAddress: boolean;
  isSettingDefault: boolean;
  onEdit: (address: CustomerAddress) => void;
  onDelete: (address: CustomerAddress) => void;
  onSetDefault: (id: string) => void;
}

/**
 * Displays a single customer delivery address card matching Stitch Screen 6.
 */
export const AddressCard: React.FC<AddressCardProps> = ({
  address,
  isOnlyAddress,
  isSettingDefault,
  onEdit,
  onDelete,
  onSetDefault,
}) => {
  const disableDelete = address.isDefault && isOnlyAddress;

  return (
    <li className="grid items-start gap-x-6 gap-y-1 border-b border-line py-6 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0 wrap-anywhere">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pb-1">
          <h2 className="font-semibold">{address.recipientName}</h2>
          <span>{address.phone}</span>
          {address.isDefault && (
            <span className="shop-tag">{msg('Default')}</span>
          )}
        </div>
        <p>
          {address.addressLine}, {address.ward}, {address.district},{' '}
          {address.province}
        </p>
      </div>

      <div className="flex flex-wrap gap-x-4 max-sm:mt-1 max-sm:-mb-2.5 sm:-mt-[11px]">
        <button
          type="button"
          onClick={() => onEdit(address)}
          className="shop-link"
        >
          {msg('Edit')}
        </button>
        <button
          type="button"
          disabled={disableDelete}
          title={
            disableDelete
              ? msg('Cannot delete your only default address')
              : msg('Delete address')
          }
          onClick={() => onDelete(address)}
          className="shop-link"
        >
          {msg('Delete')}
        </button>
        {!address.isDefault && (
          <button
            type="button"
            disabled={isSettingDefault}
            onClick={() => onSetDefault(address.id)}
            className="shop-link"
          >
            {isSettingDefault ? msg('Updating...') : msg('Set as Default')}
          </button>
        )}
      </div>

      {disableDelete && (
        <p className="shop-hint col-span-full">
          {msg('Cannot delete your only default address')}
        </p>
      )}
    </li>
  );
};
