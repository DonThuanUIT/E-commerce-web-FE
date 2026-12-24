import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { Check, MapPin, Pencil, Phone, Trash2 } from 'lucide-react';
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
    <div
      className={`flex flex-col justify-between rounded-xs border bg-white p-5 transition ${
        address.isDefault ? 'border-ink ring-1 ring-wine' : 'border-line'
      }`}
    >
      <div>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-ink">
              {address.recipientName}
            </h3>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
              <Phone className="h-3.5 w-3.5 text-ink-soft" />
              <span className="type-num">{address.phone}</span>
            </p>
          </div>
          {address.isDefault && (
            <span className="inline-flex items-center gap-1 rounded-xs bg-wine px-2.5 py-1 type-num text-[13px] font-semibold text-white">
              <Check className="h-3 w-3" />
              {msg('Default')}
            </span>
          )}
        </div>

        <div className="mt-3 flex items-start gap-2 text-sm text-ink-soft">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft" />
          <p className="leading-relaxed">
            {address.addressLine}, {address.ward}, {address.district},{' '}
            {address.province}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        <div>
          {!address.isDefault && (
            <button
              type="button"
              disabled={isSettingDefault}
              onClick={() => onSetDefault(address.id)}
              className="rounded-xs border border-field bg-white px-3 py-1.5 text-sm font-medium text-ink transition hover:bg-mist-light disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {isSettingDefault ? msg('Updating...') : msg('Set as Default')}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(address)}
            className="inline-flex items-center gap-1.5 rounded-xs border border-line px-3 py-1.5 text-sm font-medium text-ink transition hover:bg-mist-light cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>{msg('Edit')}</span>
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
            className="inline-flex items-center gap-1.5 rounded-xs border border-danger/40 px-3 py-1.5 text-sm font-medium text-danger transition hover:bg-mist-light disabled:cursor-not-allowed disabled:border-line disabled:text-ink-soft disabled:hover:bg-transparent cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{msg('Delete')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
