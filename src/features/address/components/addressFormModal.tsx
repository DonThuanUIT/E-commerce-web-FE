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
      className="dialog-scrim fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="address-modal-title"
    >
      <div className="dialog-panel max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto">
        <div className="flex items-center justify-between gap-3 px-6 pt-5">
          <h2 id="address-modal-title" className="type-h3">
            {isEditing ? msg('Edit delivery address') : msg('Add new address')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon"
            aria-label={msg('Close modal')}
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 pt-4 pb-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="address-recipient" className="field-label">
                {msg('Recipient name')}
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
                aria-invalid={Boolean(errors.recipientName)}
                className="field"
              />
              {errors.recipientName && (
                <p className="field-error">{errors.recipientName}</p>
              )}
            </div>

            <div>
              <label htmlFor="address-phone" className="field-label">
                {msg('Phone number')}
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
                aria-invalid={Boolean(errors.phone)}
                className="field"
              />
              {errors.phone && <p className="field-error">{errors.phone}</p>}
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
            <label htmlFor="address-line" className="field-label">
              {msg('Street address')}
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
              aria-invalid={Boolean(errors.addressLine)}
              className="field"
            />
            {errors.addressLine && (
              <p className="field-error">{errors.addressLine}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm select-none">
              <input
                type="checkbox"
                checked={isOnlyAddress ? true : isDefault}
                disabled={isOnlyAddress}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="size-5 accent-wine disabled:cursor-not-allowed"
              />
              <span>{msg('Set as default delivery address')}</span>
            </label>
            {isOnlyAddress && (
              <span className="text-[13px] text-ink-soft">
                {msg('Required for primary address')}
              </span>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="btn btn-outline"
            >
              {msg('Cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn btn-primary"
            >
              {isSubmitting
                ? msg('Saving…')
                : isEditing
                  ? msg('Save changes')
                  : msg('Save address')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
