import { msg } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import { Dialog } from '../../../shared/components/Dialog';
import {
  findProvinceByName,
  VIETNAM_PROVINCES,
} from '../data/vietnamProvinces';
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
  submitError?: string;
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
  submitError,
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
    () => findProvinceByName(province),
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
    <Dialog
      title={isEditing ? msg('Edit Delivery Address') : msg('Add New Address')}
      onClose={onClose}
      busy={isSubmitting}
      closeOnBackdrop={false}
    >
      <form onSubmit={handleSubmit} className="grid gap-4">
        <div className="grid items-start gap-x-3 gap-y-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="address-recipient" className="shop-label">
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
              aria-invalid={Boolean(errors.recipientName)}
              aria-describedby={
                errors.recipientName ? 'address-recipient-error' : undefined
              }
              className="shop-input"
            />
            {errors.recipientName && (
              <p id="address-recipient-error" className="shop-error">
                {errors.recipientName}
              </p>
            )}
          </div>
          <div className="min-w-0">
            <label htmlFor="address-phone" className="shop-label">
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
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={
                errors.phone ? 'address-phone-error' : undefined
              }
              className="shop-input"
            />
            {errors.phone && (
              <p id="address-phone-error" className="shop-error">
                {errors.phone}
              </p>
            )}
          </div>
        </div>

        <SearchableSelect
          id="address-province"
          label={msg('Province / City')}
          value={province}
          options={VIETNAM_PROVINCES}
          placeholder={msg('Select province')}
          error={errors.province}
          onChange={handleProvinceChange}
        />
        <div className="grid items-start gap-x-3 gap-y-4 sm:grid-cols-2">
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
          <label htmlFor="address-line" className="shop-label">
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
            aria-invalid={Boolean(errors.addressLine)}
            aria-describedby={
              errors.addressLine ? 'address-line-error' : undefined
            }
            className="shop-input"
          />
          {errors.addressLine && (
            <p id="address-line-error" className="shop-error">
              {errors.addressLine}
            </p>
          )}
        </div>

        <div>
          <label className="shop-check">
            <input
              type="checkbox"
              checked={isOnlyAddress ? true : isDefault}
              disabled={isOnlyAddress}
              onChange={(e) => setIsDefault(e.target.checked)}
            />
            <span>{msg('Set as default delivery address')}</span>
          </label>
          {isOnlyAddress && (
            <p className="shop-sub">{msg('Required for primary address')}</p>
          )}
        </div>

        {submitError && (
          <p role="alert" className="shop-note shop-note-alert">
            {submitError}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="shop-btn shop-btn-outline max-sm:flex-1 max-sm:px-4 sm:min-w-40"
          >
            {msg('Cancel')}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="shop-btn max-sm:flex-1 max-sm:px-4 sm:min-w-40"
          >
            {isSubmitting
              ? msg('Saving...')
              : isEditing
                ? msg('Save Changes')
                : msg('Save Address')}
          </button>
        </div>
      </form>
    </Dialog>
  );
};
