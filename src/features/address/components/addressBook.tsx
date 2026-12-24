import { msg } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, RefreshCw, XCircle } from 'lucide-react';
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
 * Customer address book: saved delivery addresses as a ruled list.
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
    setEditingAddress(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (address: CustomerAddress) => {
    setEditingAddress(address);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (payload: CreateAddressPayload) => {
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
      showToast(
        'error',
        extractErrorMessage(err, msg('Failed to save delivery address.')),
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingAddress) return;
    try {
      await deleteMutation.mutateAsync(deletingAddress.id);
      showToast('success', msg('Delivery address removed.'));
      setDeletingAddress(null);
    } catch (err) {
      showToast(
        'error',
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
      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-4 bottom-4 z-50 max-w-sm">
          <div
            role="status"
            className={`notice flex items-center gap-2.5 shadow-[0_16px_48px_rgb(36_18_26/0.16)] ${
              toast.type === 'success' ? 'text-ok' : 'text-danger'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : (
              <XCircle className="size-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="type-h1">{msg('Address book')}</h1>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="btn btn-primary"
        >
          <Plus aria-hidden="true" className="size-4" />
          <span>{msg('Add new address')}</span>
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-4 py-6">
          {[1, 2].map((item) => (
            <div key={item} className="h-24 animate-pulse bg-mist-light" />
          ))}
        </div>
      ) : isError ? (
        <div className="notice mt-6 text-danger">
          <p>
            {extractErrorMessage(
              error,
              msg('Unable to load your delivery addresses.'),
            )}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="btn-text mt-2 inline-flex cursor-pointer items-center gap-2"
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            <span>{msg('Retry')}</span>
          </button>
        </div>
      ) : sortedAddresses.length === 0 ? (
        <div className="py-12">
          <h2 className="type-h3">{msg('No saved delivery addresses')}</h2>
          <p className="mt-2 text-ink-soft">
            {msg('Add your first shipping destination for faster checkout.')}
          </p>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="btn btn-outline mt-6"
          >
            <Plus aria-hidden="true" className="size-4" />
            <span>{msg('Add new address')}</span>
          </button>
        </div>
      ) : (
        <ul>
          {sortedAddresses.map((address) => (
            <li key={address.id} className="border-b border-line">
              <AddressCard
                address={address}
                isOnlyAddress={sortedAddresses.length <= 1}
                isSettingDefault={settingDefaultId === address.id}
                onEdit={handleOpenEdit}
                onDelete={setDeletingAddress}
                onSetDefault={handleSetDefault}
              />
            </li>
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
        onCancel={() => setDeletingAddress(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
