import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { StatusMark } from '../../../shared/components/statusMark';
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
 * Displays one saved delivery address as a row of the address book.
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
    <div className="flex flex-col gap-3 py-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h3 className="font-semibold">{address.recipientName}</h3>
          <span className="type-num text-ink-soft">{address.phone}</span>
          {address.isDefault && (
            <StatusMark tone="ok">{msg('Default')}</StatusMark>
          )}
        </div>
        <p className="mt-1 break-words text-ink-soft">
          {address.addressLine}, {address.ward}, {address.district},{' '}
          {address.province}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 text-sm">
        {!address.isDefault && (
          <button
            type="button"
            disabled={isSettingDefault}
            onClick={() => onSetDefault(address.id)}
            className="btn-text cursor-pointer disabled:cursor-not-allowed"
          >
            {isSettingDefault ? msg('Updating…') : msg('Set as default')}
          </button>
        )}
        <button
          type="button"
          onClick={() => onEdit(address)}
          className="btn-text cursor-pointer"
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
          className="btn-text cursor-pointer text-danger disabled:cursor-not-allowed"
        >
          {msg('Delete')}
        </button>
      </div>
    </div>
  );
};
