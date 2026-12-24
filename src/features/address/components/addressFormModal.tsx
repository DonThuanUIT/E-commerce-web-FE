import { msg } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { VIETNAM_PROVINCES } from '../data/vietnamProvinces';
import type {
  CreateAddressPayload,
  CustomerAddress,
} from '../types/addressType';
import {
  type AddressFormErrors,
  hasAddressErrors,
  validateAddressPayload,
} from '../utils/addressValidation';
import { SearchableSelect } from './searchableSelect';

interface AddressFormModalProps {
  isOpen: boolean;
  editingAddress: CustomerAddress | null;
  totalAddressCount: number;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateAddressPayload) => Promise<void>;
}

/**
 * Shared modal for creating and editing a customer delivery address.
 */
export const AddressFormModal: React.FC<AddressFormModalProps> = ({
  isOpen,
  editingAddress,
  totalAddressCount,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const isEditing = Boolean(editingAddress);
  const isOnlyAddress = isEditing
    ? totalAddressCount <= 1
    : totalAddressCount === 0;

  const [recipientName, setRecipientName] = useState(
    editingAddress?.recipientName ?? '',
  );
  const [phone, setPhone] = useState(editingAddress?.phone ?? '');
  const [province, setProvince] = useState(editingAddress?.province ?? '');
  const [district, setDistrict] = useState(editingAddress?.district ?? '');
  const [ward, setWard] = useState(editingAddress?.ward ?? '');
  const [addressLine, setAddressLine] = useState(
    editingAddress?.addressLine ?? '',
  );
  const [isDefault, setIsDefault] = useState<boolean>(
    editingAddress ? editingAddress.isDefault : totalAddressCount === 0,
  );
  const [errors, setErrors] = useState<AddressFormErrors>({});

  const selectedProvince = useMemo(
    () => VIETNAM_PROVINCES.find((p) => p.name === province),
    [province],
  );
  const districtOptions = useMemo(
    () => selectedProvince?.districts ?? [],
    [selectedProvince],
  );

  const selectedDistrict = useMemo(
    () => districtOptions.find((d) => d.name === district),
    [districtOptions, district],
  );
  const wardOptions = useMemo(
    () => selectedDistrict?.wards ?? [],
    [selectedDistrict],
  );

  if (!isOpen) return null;

  const handleProvinceChange = (nextProvince: string) => {
    setProvince(nextProvince);
    setDistrict('');
    setWard('');
    setErrors((prev) => ({
      ...prev,
      province: undefined,
      district: undefined,
      ward: undefined,
    }));
  };

  const handleDistrictChange = (nextDistrict: string) => {
    setDistrict(nextDistrict);
    setWard('');
    setErrors((prev) => ({
      ...prev,
      district: undefined,
      ward: undefined,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: CreateAddressPayload = {
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      province: province.trim(),
      district: district.trim(),
      ward: ward.trim(),
      addressLine: addressLine.trim(),
      isDefault: isOnlyAddress ? true : isDefault,
    };

    const validationErrors = validateAddressPayload(payload);
    if (hasAddressErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    await onSubmit(payload);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="address-modal-title"
    >
      <div className="w-full max-w-lg rounded-xs border border-line bg-white shadow-[0_16px_48px_rgb(36_18_26/0.16)]">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div>
            <p className="type-num text-[13px] text-ink-soft">
              {isEditing
                ? msg('Update Destination')
                : msg('Register Destination')}
            </p>
            <h2
              id="address-modal-title"
              className="text-lg font-semibold text-ink"
            >
              {isEditing
                ? msg('Edit Delivery Address')
                : msg('Add New Address')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xs p-1.5 text-ink-soft transition hover:bg-mist-light hover:text-ink cursor-pointer"
            aria-label={msg('Close modal')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="address-recipient"
                className="mb-1.5 block text-[13px] font-semibold text-ink"
              >
                {msg('Recipient Name')}
              </label>
              <input
                id="address-recipient"
                type="text"
                value={recipientName}
                onChange={(e) => {
                  setRecipientName(e.target.value);
                  setErrors((prev) => ({ ...prev, recipientName: undefined }));
                }}
                placeholder={msg('Nguyen Van A')}
                className={`w-full rounded-xs border px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft focus:border-wine focus:outline-none ${
                  errors.recipientName ? 'border-danger/40' : 'border-field'
                }`}
              />
              {errors.recipientName && (
                <p className="mt-1 text-sm text-danger">
                  {errors.recipientName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="address-phone"
                className="mb-1.5 block text-[13px] font-semibold text-ink"
              >
                {msg('Phone Number')}
              </label>
              <input
                id="address-phone"
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                placeholder="0912345678"
                className={`w-full rounded-xs border px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft focus:border-wine focus:outline-none ${
                  errors.phone ? 'border-danger/40' : 'border-field'
                }`}
              />
              {errors.phone && (
                <p className="mt-1 text-sm text-danger">{errors.phone}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SearchableSelect
              id="address-province"
              label={msg('Province / City')}
              value={province}
              options={VIETNAM_PROVINCES}
              placeholder={msg('Select province')}
              error={errors.province}
              onChange={handleProvinceChange}
            />
            <SearchableSelect
              id="address-district"
              label={msg('District')}
              value={district}
              options={districtOptions}
              placeholder={msg('Select district')}
              disabled={!province}
              error={errors.district}
              onChange={handleDistrictChange}
            />
            <SearchableSelect
              id="address-ward"
              label={msg('Ward')}
              value={ward}
              options={wardOptions}
              placeholder={msg('Select ward')}
              disabled={!district}
              error={errors.ward}
              onChange={(nextWard) => {
                setWard(nextWard);
                setErrors((prev) => ({ ...prev, ward: undefined }));
              }}
            />
          </div>

          <div>
            <label
              htmlFor="address-line"
              className="mb-1.5 block text-[13px] font-semibold text-ink"
            >
              {msg('Street Address')}
            </label>
            <textarea
              id="address-line"
              rows={2}
              value={addressLine}
              onChange={(e) => {
                setAddressLine(e.target.value);
                setErrors((prev) => ({ ...prev, addressLine: undefined }));
              }}
              placeholder={msg('1 Vo Van Ngan Street, Apt 4B')}
              className={`w-full rounded-xs border px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft focus:border-wine focus:outline-none ${
                errors.addressLine ? 'border-danger/40' : 'border-field'
              }`}
            />
            {errors.addressLine && (
              <p className="mt-1 text-sm text-danger">{errors.addressLine}</p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xs border border-line bg-mist-light px-4 py-3">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink select-none">
              <input
                type="checkbox"
                checked={isOnlyAddress ? true : isDefault}
                disabled={isOnlyAddress}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="h-4 w-4 rounded-xs border-field accent-wine disabled:cursor-not-allowed disabled:opacity-60"
              />
              <span>{msg('Set as default delivery address')}</span>
            </label>
            {isOnlyAddress && (
              <span className="text-[13px] text-ink-soft">
                {msg('Required for primary address')}
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xs border border-field bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist-light cursor-pointer"
            >
              {msg('Cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xs bg-wine px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-wine-deep disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting
                ? msg('Saving...')
                : isEditing
                  ? msg('Save Changes')
                  : msg('Save Address')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
