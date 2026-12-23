import { msg } from '../../../shared/i18n/language.ts';
import { useMemo, useState } from 'react';
import { FolderTree, Plus, RotateCcw, Search } from 'lucide-react';
import {
  CATEGORY_STATUS_OPTIONS,
  type AdminCategoryNode,
  type CategoryStatusFilter,
  type CategoryUpsertPayload,
} from '../types/adminCategoryType';
import {
  useAdminCategoryTree,
  useCreateCategory,
  useDeleteCategory,
  useReorderCategories,
  useSetCategoryStatus,
  useUpdateCategory,
} from '../hooks/useAdminCategories';
import {
  buildSiblingReorder,
  countCategories,
  filterCategoryTree,
  findSiblings,
  flattenCategoryTree,
  getCategoryErrorMessage,
} from '../utils/adminCategoryHelpers';
import { AdminCategoryFormModal } from './adminCategoryFormModal';
import { AdminCategoryTable } from './adminCategoryTable';
import { DeleteCategoryDialog } from './deleteCategoryDialog';

interface AdminCategoryManagementProps {
  canWrite: boolean;
}

type FormState =
  | { mode: 'create'; parentId: string | null }
  | { mode: 'edit'; category: AdminCategoryNode };

type Feedback = { type: 'success' | 'error'; message: string };

const EMPTY_TREE: AdminCategoryNode[] = [];
const NONE_COLLAPSED: ReadonlySet<string> = new Set();

/**
 * Admin category console (`/admin/categories`, US-30): browse the tree, create,
 * edit, hide, reorder and delete categories.
 */
export function AdminCategoryManagement({
  canWrite,
}: AdminCategoryManagementProps) {
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<CategoryStatusFilter>('ALL');
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [formState, setFormState] = useState<FormState | null>(null);
  const [deleting, setDeleting] = useState<AdminCategoryNode | null>(null);
  const [busyCategoryId, setBusyCategoryId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const treeQuery = useAdminCategoryTree();
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const statusMutation = useSetCategoryStatus();
  const reorderMutation = useReorderCategories();
  const deleteMutation = useDeleteCategory();

  const tree = treeQuery.data ?? EMPTY_TREE;
  const isFiltered = keyword.trim() !== '' || statusFilter !== 'ALL';
  const stats = useMemo(() => countCategories(tree), [tree]);
  // Collapsing would hide the matches a search is looking for.
  const effectiveCollapsed = isFiltered ? NONE_COLLAPSED : collapsedIds;
  const rows = useMemo(
    () =>
      flattenCategoryTree(
        filterCategoryTree(tree, keyword, statusFilter),
        effectiveCollapsed,
      ),
    [tree, keyword, statusFilter, effectiveCollapsed],
  );

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const formMutation =
    formState?.mode === 'edit' ? updateMutation : createMutation;
  const formError = formMutation.error
    ? getCategoryErrorMessage(
        formMutation.error,
        msg('Could not save category.'),
      )
    : null;

  function openCreate(parent: AdminCategoryNode | null) {
    createMutation.reset();
    setFormState({ mode: 'create', parentId: parent?.id ?? null });
  }

  function openEdit(category: AdminCategoryNode) {
    updateMutation.reset();
    setFormState({ mode: 'edit', category });
  }

  function handleFormSubmit(payload: CategoryUpsertPayload) {
    if (!formState) return;
    setFeedback(null);

    if (formState.mode === 'edit') {
      updateMutation.mutate(
        { id: formState.category.id, payload },
        {
          onSuccess: (saved) => {
            setFormState(null);
            setFeedback({
              type: 'success',
              message: msg('Updated category "{0}".', saved.name),
            });
          },
        },
      );
      return;
    }

    createMutation.mutate(payload, {
      onSuccess: (saved) => {
        setFormState(null);
        if (saved.parentId) {
          // Make sure the new child is visible under its parent.
          setCollapsedIds((prev) => {
            const next = new Set(prev);
            next.delete(saved.parentId as string);
            return next;
          });
        }
        setFeedback({
          type: 'success',
          message: saved.parentName
            ? msg(
                'Created category "{0}" in "{1}".',
                saved.name,
                saved.parentName,
              )
            : msg('Created root category "{0}".', saved.name),
        });
      },
    });
  }

  function handleToggleActive(category: AdminCategoryNode) {
    setFeedback(null);
    setBusyCategoryId(category.id);
    statusMutation.mutate(
      { id: category.id, isActive: !category.isActive },
      {
        onSuccess: (saved) => {
          setFeedback({
            type: 'success',
            message: saved.isActive
              ? msg('Category "{0}" is visible again.', saved.name)
              : msg('Hidden category "{0}".', saved.name),
          });
        },
        onError: (error) => {
          setFeedback({
            type: 'error',
            message: getCategoryErrorMessage(
              error,
              msg('Could not change category status.'),
            ),
          });
        },
        onSettled: () => setBusyCategoryId(null),
      },
    );
  }

  function handleMove(category: AdminCategoryNode, direction: 'up' | 'down') {
    const siblings = findSiblings(tree, category.id);
    const items = siblings
      ? buildSiblingReorder(siblings, category.id, direction)
      : [];
    if (items.length === 0) return;

    setFeedback(null);
    setBusyCategoryId(category.id);
    reorderMutation.mutate(items, {
      onError: (error) => {
        setFeedback({
          type: 'error',
          message: getCategoryErrorMessage(
            error,
            msg('Could not reorder categories.'),
          ),
        });
      },
      onSettled: () => setBusyCategoryId(null),
    });
  }

  function openDelete(category: AdminCategoryNode) {
    deleteMutation.reset();
    setDeleting(category);
  }

  function handleConfirmDelete() {
    if (!deleting) return;
    setFeedback(null);
    const { id, name } = deleting;
    deleteMutation.mutate(id, {
      onSuccess: () => {
        setDeleting(null);
        setFeedback({
          type: 'success',
          message: msg('Deleted category "{0}".', name),
        });
      },
    });
  }

  function toggleCollapse(id: string) {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function resetFilters() {
    setKeyword('');
    setStatusFilter('ALL');
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <header className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight text-neutral-900">
            <FolderTree className="h-6 w-6 text-neutral-800" />
            <span>{msg('Category management')}</span>
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {msg('Manage categories and their order in the store menu.')}
          </p>
        </div>

        {canWrite && (
          <button
            type="button"
            data-testid="create-category-button"
            onClick={() => openCreate(null)}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 whitespace-nowrap text-sm font-medium text-white shadow-xs transition-colors hover:bg-neutral-800"
          >
            <Plus className="h-4 w-4" />
            <span>{msg('Add category')}</span>
          </button>
        )}
      </header>

      <section
        aria-label={msg('Category statistics')}
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium text-neutral-500">
            {msg('Total categories')}
          </p>
          <p className="mt-1 text-2xl font-semibold text-neutral-900">
            {treeQuery.data ? stats.total : '--'}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium text-neutral-500">
            {msg('Root category')}
          </p>
          <p className="mt-1 text-2xl font-semibold text-neutral-900">
            {treeQuery.data ? stats.roots : '--'}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
          <p className="text-xs font-medium text-emerald-700">
            {msg('Visible')}
          </p>
          <p className="mt-1 text-2xl font-semibold text-emerald-900">
            {treeQuery.data ? stats.active : '--'}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
          <p className="text-xs font-medium text-neutral-600">
            {msg('Hidden')}
          </p>
          <p className="mt-1 text-2xl font-semibold text-neutral-900">
            {treeQuery.data ? stats.hidden : '--'}
          </p>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="shrink-0 text-xs font-medium underline underline-offset-2"
          >
            {msg('Close')}
          </button>
        </div>
      )}

      <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setStatusFilter(option.value)}
              aria-pressed={statusFilter === option.value}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === option.value
                  ? 'bg-neutral-900 text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={msg('Search name or slug...')}
              aria-label={msg('Find category')}
              className="w-64 rounded-lg border border-neutral-300 py-1.5 pr-3 pl-9 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
            />
          </div>
          {isFiltered && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{msg('Reset')}</span>
            </button>
          )}
        </div>
      </section>

      <AdminCategoryTable
        rows={rows}
        isLoading={treeQuery.isLoading}
        isError={treeQuery.isError}
        isFiltered={isFiltered}
        canWrite={canWrite}
        collapsedIds={effectiveCollapsed}
        busyCategoryId={busyCategoryId}
        onRetry={() => treeQuery.refetch()}
        onToggleCollapse={toggleCollapse}
        onAddChild={openCreate}
        onEdit={openEdit}
        onDelete={openDelete}
        onToggleActive={handleToggleActive}
        onMove={handleMove}
      />

      {formState && (
        <AdminCategoryFormModal
          key={
            formState.mode === 'edit'
              ? formState.category.id
              : `create-${formState.parentId ?? 'root'}`
          }
          tree={tree}
          category={formState.mode === 'edit' ? formState.category : null}
          defaultParentId={
            formState.mode === 'create' ? formState.parentId : null
          }
          isSubmitting={isSubmitting}
          serverError={formError}
          onClose={() => setFormState(null)}
          onSubmit={handleFormSubmit}
        />
      )}

      {deleting && (
        <DeleteCategoryDialog
          category={deleting}
          isDeleting={deleteMutation.isPending}
          serverError={
            deleteMutation.error
              ? getCategoryErrorMessage(
                  deleteMutation.error,
                  msg('Could not delete category.'),
                )
              : null
          }
          onCancel={() => setDeleting(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
