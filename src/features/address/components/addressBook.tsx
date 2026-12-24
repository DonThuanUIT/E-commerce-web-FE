import { msg } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import { CheckCircle2, MapPin, Plus, RefreshCw, XCircle } from 'lucide-react';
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
            className={`flex items-center gap-2.5 rounded-xs border px-4 py-3 text-sm font-medium shadow-[0_16px_48px_rgb(36_18_26/0.16)] ${
              toast.type === 'success'
                ? 'border-ok/40 bg-mist-light text-ok'
                : 'border-danger/40 bg-mist-light text-danger'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main Address Book Content */}
      <div className="rounded-xs border border-line bg-white p-6">
        <div className="mb-6 flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="type-num text-[13px] text-ink-soft">
              {msg('Client Logistics')}
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-ink">
              {msg('Address Book')}
            </h1>
            <p className="mt-1 text-sm text-ink-soft">
              {msg(
                'Pre-registered locations for priority shipping and concierge returns.',
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xs bg-wine px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-wine-deep cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{msg('Add New Address')}</span>
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {[1, 2].map((item) => (
              <div
                key={item}
                className="h-44 animate-pulse rounded-xs border border-line bg-mist-light"
              />
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-xs border border-danger/40 bg-mist-light p-6 text-center">
            <p className="text-sm font-medium text-danger">
              {extractErrorMessage(
                error,
                msg('Unable to load your delivery addresses.'),
              )}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 inline-flex items-center gap-2 rounded-xs border border-danger/40 bg-white px-4 py-2 text-sm font-semibold text-danger hover:bg-mist-light cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{msg('Retry')}</span>
            </button>
          </div>
        ) : sortedAddresses.length === 0 ? (
          <div className="rounded-xs border border-dashed border-field bg-mist-light px-6 py-12 text-center">
            <MapPin className="mx-auto h-10 w-10 text-ink-soft" />
            <h2 className="mt-3 text-base font-semibold text-ink">
              {msg('No saved delivery addresses')}
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              {msg('Add your first shipping destination for faster checkout.')}
            </p>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="mt-5 inline-flex items-center gap-2 rounded-xs bg-wine px-4 py-2.5 text-sm font-semibold text-white hover:bg-wine-deep cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{msg('Add New Address')}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {sortedAddresses.map((address) => (
              <AddressCard
                key={address.id}
                address={address}
                isOnlyAddress={sortedAddresses.length <= 1}
                isSettingDefault={settingDefaultId === address.id}
                onEdit={handleOpenEdit}
                onDelete={setDeletingAddress}
                onSetDefault={handleSetDefault}
              />
            ))}
          </div>
        )}
      </div>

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
