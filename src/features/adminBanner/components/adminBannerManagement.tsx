import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { useState, type FormEvent } from 'react';
import { Image as ImageIcon, Plus, RotateCcw, Search } from 'lucide-react';
import {
  BANNER_STATUS_OPTIONS,
  type AdminBanner,
  type BannerStatusFilter,
  type BannerUpsertPayload,
} from '../../banner/types/bannerType';
import {
  useAdminBanners,
  useAdminBannerStats,
  useCreateBanner,
  useDeleteBanner,
  useDisableBanner,
  useEnableBanner,
  useUpdateBanner,
} from '../hooks/useAdminBanners';
import { AdminBannerModal } from './adminBannerModal';
import { AdminBannerTable } from './adminBannerTable';

interface AdminBannerManagementProps {
  canWrite: boolean;
}

function getApiErrorMessage(err: unknown): string {
  if (err && typeof err === 'object') {
    const axiosLike = err as {
      response?: {
        data?: { message?: string; error?: { message?: string } };
      };
      message?: string;
    };
    if (axiosLike.response?.data?.error?.message) {
      return axiosLike.response.data.error.message;
    }
    if (axiosLike.response?.data?.message) {
      return axiosLike.response.data.message;
    }
    if (axiosLike.message) {
      return axiosLike.message;
    }
  }
  return msg('Could not save banner.');
}

export function AdminBannerManagement({
  canWrite,
}: AdminBannerManagementProps) {
  const [statusFilter, setStatusFilter] = useState<BannerStatusFilter>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [page, setPage] = useState(0);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingBanner, setEditingBanner] = useState<AdminBanner | null>(null);
  const [deletingBanner, setDeletingBanner] = useState<AdminBanner | null>(
    null,
  );
  const [togglingBannerId, setTogglingBannerId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const bannersQuery = useAdminBanners({
    status: statusFilter,
    keyword: appliedKeyword,
    page,
    size: 20,
  });
  const statsQuery = useAdminBannerStats();

  const createMutation = useCreateBanner();
  const updateMutation = useUpdateBanner();
  const disableMutation = useDisableBanner();
  const enableMutation = useEnableBanner();
  const deleteMutation = useDeleteBanner();

  const isModalOpen = modalMode !== null;
  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const modalError =
    modalMode === 'edit'
      ? updateMutation.error
        ? getApiErrorMessage(updateMutation.error)
        : null
      : createMutation.error
        ? getApiErrorMessage(createMutation.error)
        : null;

  function openCreateModal() {
    createMutation.reset();
    updateMutation.reset();
    setEditingBanner(null);
    setModalMode('create');
  }

  function openEditModal(banner: AdminBanner) {
    createMutation.reset();
    updateMutation.reset();
    setEditingBanner(banner);
    setModalMode('edit');
  }

  function closeModal() {
    setModalMode(null);
    setEditingBanner(null);
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAppliedKeyword(searchInput.trim());
    setPage(0);
  }

  function handleStatusChange(nextStatus: BannerStatusFilter) {
    setStatusFilter(nextStatus);
    setPage(0);
  }

  function handleResetFilters() {
    setStatusFilter('ALL');
    setSearchInput('');
    setAppliedKeyword('');
    setPage(0);
  }

  function handleModalSubmit(payload: BannerUpsertPayload) {
    setFeedback(null);
    if (modalMode === 'edit' && editingBanner) {
      updateMutation.mutate(
        { bannerId: editingBanner.id, payload },
        {
          onSuccess: () => {
            closeModal();
            setFeedback({
              type: 'success',
              message: msg('Updated banner "{0}".', payload.title),
            });
          },
        },
      );
      return;
    }

    createMutation.mutate(payload, {
      onSuccess: () => {
        closeModal();
        setPage(0);
        setFeedback({
          type: 'success',
          message: msg('Created banner "{0}".', payload.title),
        });
      },
    });
  }

  function handleToggleActive(banner: AdminBanner) {
    setFeedback(null);
    setTogglingBannerId(banner.id);
    const mutation = banner.active ? disableMutation : enableMutation;

    mutation.mutate(banner.id, {
      onSuccess: () => {
        setFeedback({
          type: 'success',
          message: banner.active
            ? msg(
                'Disabled "{0}". It will disappear from the homepage immediately.',
                banner.title,
              )
            : msg('Enabled banner "{0}".', banner.title),
        });
      },
      onError: (err) => {
        setFeedback({
          type: 'error',
          message: getApiErrorMessage(err),
        });
      },
      onSettled: () => {
        setTogglingBannerId(null);
      },
    });
  }

  function handleConfirmDelete() {
    if (!deletingBanner || deleteMutation.isPending) return;
    const target = deletingBanner;
    setFeedback(null);
    deleteMutation.mutate(target.id, {
      onSuccess: () => {
        setDeletingBanner(null);
        setFeedback({
          type: 'success',
          message: msg('Deleted banner "{0}".', target.title),
        });
      },
      onError: (err) => {
        setDeletingBanner(null);
        setFeedback({
          type: 'error',
          message: localizeApiError(err, msg('Could not delete banner')),
        });
      },
    });
  }

  const stats = statsQuery.data;
  const pageData = bannersQuery.data;

  return (
    <div className="space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <header className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight text-neutral-900">
            <ImageIcon className="h-6 w-6 text-neutral-800" />
            <span>{msg('Homepage banners')}</span>
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {msg('Create, edit, schedule and manage homepage promotions.')}
          </p>
        </div>

        {canWrite && (
          <button
            type="button"
            data-testid="create-banner-button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-neutral-800"
          >
            <Plus className="h-4 w-4" />
            <span>{msg('New banner')}</span>
          </button>
        )}
      </header>

      {/* Summary metrics */}
      <section
        aria-label={msg('Banner statistics')}
        className="grid grid-cols-2 gap-3 sm:grid-cols-5"
      >
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium text-neutral-500">
            {msg('Total banners')}
          </p>
          <p className="mt-1 text-2xl font-semibold text-neutral-900">
            {stats?.total ?? '--'}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
          <p className="text-xs font-medium text-emerald-700">
            {msg('Visible')}
          </p>
          <p className="mt-1 text-2xl font-semibold text-emerald-900">
            {stats?.active ?? '--'}
          </p>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4">
          <p className="text-xs font-medium text-sky-700">{msg('Scheduled')}</p>
          <p className="mt-1 text-2xl font-semibold text-sky-900">
            {stats?.scheduled ?? '--'}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
          <p className="text-xs font-medium text-amber-700">{msg('Expired')}</p>
          <p className="mt-1 text-2xl font-semibold text-amber-900">
            {stats?.expired ?? '--'}
          </p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
          <p className="text-xs font-medium text-rose-700">{msg('Disabled')}</p>
          <p className="mt-1 text-2xl font-semibold text-rose-900">
            {stats?.disabled ?? '--'}
          </p>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline underline-offset-2"
          >
            {msg('Close')}
          </button>
        </div>
      )}

      {/* Filters & search */}
      <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {BANNER_STATUS_OPTIONS.map((option) => {
            const isSelected = statusFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => handleStatusChange(option.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'bg-neutral-900 text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-wrap items-center gap-2"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={msg('Search titles or links...')}
              className="w-60 rounded-lg border border-neutral-300 py-1.5 pr-3 pl-9 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            {msg('Search')}
          </button>
          {(statusFilter !== 'ALL' || appliedKeyword || searchInput) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{msg('Reset')}</span>
            </button>
          )}
        </form>
      </section>

      <AdminBannerTable
        banners={pageData?.items ?? []}
        isLoading={bannersQuery.isLoading}
        isError={bannersQuery.isError}
        canWrite={canWrite}
        page={pageData?.page ?? page}
        totalPages={pageData?.totalPages ?? 0}
        totalElements={pageData?.totalElements ?? 0}
        togglingBannerId={togglingBannerId}
        deletingBannerId={
          deleteMutation.isPending ? (deletingBanner?.id ?? null) : null
        }
        onRetry={() => bannersQuery.refetch()}
        onEdit={openEditModal}
        onToggleActive={handleToggleActive}
        onDelete={setDeletingBanner}
        onPageChange={setPage}
      />

      {isModalOpen && (
        <AdminBannerModal
          key={editingBanner?.id ?? 'create'}
          banner={editingBanner}
          isSubmitting={isSubmitting}
          serverError={modalError}
          onClose={closeModal}
          onSubmit={handleModalSubmit}
        />
      )}

      {deletingBanner && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-banner-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(event) => {
            if (
              event.target === event.currentTarget &&
              !deleteMutation.isPending
            ) {
              setDeletingBanner(null);
            }
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl">
            <h2
              id="delete-banner-title"
              className="text-lg font-semibold text-neutral-900"
            >
              {msg('Confirm banner deletion')}
            </h2>
            <p className="mt-2 text-sm text-neutral-600">
              {msg(
                'Are you sure you want to permanently delete banner "{0}"?',
                deletingBanner.title,
              )}
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => setDeletingBanner(null)}
                className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-50"
              >
                {msg('Cancel')}
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-medium text-white hover:bg-rose-800 disabled:opacity-50"
              >
                {deleteMutation.isPending
                  ? msg('Deleting...')
                  : msg('Delete banner')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
