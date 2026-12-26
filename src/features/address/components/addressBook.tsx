import { msg } from '../../../shared/i18n/language.ts';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import {
  useAddresses,
  useCreateAddress,
  useDeleteAddress,
  useSetDefaultAddress,
  useUpdateAddress,
} from '../hooks/useAddresses';
import type {
  CreateAddressPayload,
  CustomerAddress,
} from '../types/addressType';
import { AddressCard } from './addressCard';
import { AddressFormModal } from './addressFormModal';
import { DeleteAddressModal } from './deleteAddressModal';

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

/**
 * Customer Address Book screen matching Stitch Screen 6 (My Account & Address Book).
 */
export const AddressBook: React.FC = () => {
  const {
    data: addresses = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useAddresses();
  const createMutation = useCreateAddress();
  const updateMutation = useUpdateAddress();
  const deleteMutation = useDeleteAddress();
  const setDefaultMutation = useSetDefaultAddress();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(
    null,
  );
  const [deletingAddress, setDeletingAddress] =
    useState<CustomerAddress | null>(null);
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  /** Why the open dialog could not save or delete; stays until it is retried or closed. */
  const [dialogError, setDialogError] = useState<string>();
  const toastRef = useRef<HTMLParagraphElement>(null);

  // The message sits above the list, which can be longer than the screen.
  useEffect(() => {
    toastRef.current?.scrollIntoView({ block: 'nearest' });
  }, [toast]);

  const sortedAddresses = useMemo(() => {
    return [...addresses].sort(
      (a, b) => Number(b.isDefault) - Number(a.isDefault),
    );
  }, [addresses]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 4000);
  };

  const extractErrorMessage = (err: unknown, fallback: string): string => {
    if (err instanceof ApiRequestError) {
      if (err.status === 401) {
        return msg('Your session has expired. Please sign in again.');
      }
      if (err.status === 404) {
        return err.message || msg('Address not found.');
      }
      if (err.status === 409 || err.status === 400) {
        return err.message || fallback;
      }
      return err.message || fallback;
    }
    if (err instanceof Error) return err.message;
    return fallback;
  };

  const handleOpenCreate = () => {
    setDialogError(undefined);
    setEditingAddress(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (address: CustomerAddress) => {
    setDialogError(undefined);
    setEditingAddress(address);
    setIsFormOpen(true);
  };

  const handleOpenDelete = (address: CustomerAddress) => {
    setDialogError(undefined);
    setDeletingAddress(address);
  };

  const handleFormSubmit = async (payload: CreateAddressPayload) => {
    setDialogError(undefined);
    try {
      if (editingAddress) {
        await updateMutation.mutateAsync({ id: editingAddress.id, payload });
        showToast('success', msg('Delivery address updated successfully.'));
      } else {
        await createMutation.mutateAsync(payload);
        showToast('success', msg('New delivery address added.'));
      }
      setIsFormOpen(false);
      setEditingAddress(null);
    } catch (err) {
      setDialogError(
        extractErrorMessage(err, msg('Failed to save delivery address.')),
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingAddress) return;
    setDialogError(undefined);
    try {
      await deleteMutation.mutateAsync(deletingAddress.id);
      showToast('success', msg('Delivery address removed.'));
      setDeletingAddress(null);
    } catch (err) {
      setDialogError(
        extractErrorMessage(err, msg('Failed to delete delivery address.')),
      );
    }
  };

  const handleSetDefault = async (id: string) => {
    setSettingDefaultId(id);
    try {
      await setDefaultMutation.mutateAsync(id);
      showToast('success', msg('Default delivery address updated.'));
    } catch (err) {
      showToast(
        'error',
        extractErrorMessage(err, msg('Failed to update default address.')),
      );
    } finally {
      setSettingDefaultId(null);
    }
  };

  return (
    <div>
      <div className="shop-title flex flex-wrap items-end justify-between gap-4">
        <h1 className="shop-h1">{msg('Address Book')}</h1>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="shop-btn shop-btn-sm max-sm:w-full"
        >
          {msg('Add New Address')}
        </button>
      </div>

      {/* A failed save or delete is reported inside its open dialog instead. */}
      {toast && (
        <p
          ref={toastRef}
          role="status"
          className={`shop-note mt-5 ${
            toast.type === 'success' ? 'shop-note-ok' : 'shop-note-alert'
          }`}
        >
          {toast.message}
        </p>
      )}

      {isLoading ? (
        <div>
          {[1, 2].map((item) => (
            <div key={item} className="border-b border-line py-7">
              <div className="shop-skeleton mb-2.5 h-[18px] w-60 max-w-full" />
              <div className="shop-skeleton h-[18px] w-[480px] max-w-full" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="grid justify-items-start gap-3 pt-8">
          <p role="alert">
            {extractErrorMessage(
              error,
              msg('Unable to load your delivery addresses.'),
            )}
          </p>
          <button type="button" onClick={() => refetch()} className="shop-btn">
            {msg('Retry')}
          </button>
        </div>
      ) : sortedAddresses.length === 0 ? (
        <div className="grid justify-items-start gap-3 pt-8">
          <h2 className="font-semibold">
            {msg('No saved delivery addresses')}
          </h2>
          <p>
            {msg('Add your first shipping destination for faster checkout.')}
          </p>
          <button type="button" onClick={handleOpenCreate} className="shop-btn">
            {msg('Add New Address')}
          </button>
        </div>
      ) : (
        <ul>
          {sortedAddresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              isOnlyAddress={sortedAddresses.length <= 1}
              isSettingDefault={settingDefaultId === address.id}
              onEdit={handleOpenEdit}
              onDelete={handleOpenDelete}
              onSetDefault={handleSetDefault}
            />
          ))}
        </ul>
      )}

      {isFormOpen && (
        <AddressFormModal
          key={editingAddress?.id ?? 'new'}
          isOpen={isFormOpen}
          editingAddress={editingAddress}
          totalAddressCount={sortedAddresses.length}
          isSubmitting={createMutation.isPending || updateMutation.isPending}
          submitError={dialogError}
          onClose={() => {
            setIsFormOpen(false);
            setEditingAddress(null);
          }}
          onSubmit={handleFormSubmit}
        />
      )}

      <DeleteAddressModal
        address={deletingAddress}
        isDeleting={deleteMutation.isPending}
        deleteError={dialogError}
        onCancel={() => setDeletingAddress(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
