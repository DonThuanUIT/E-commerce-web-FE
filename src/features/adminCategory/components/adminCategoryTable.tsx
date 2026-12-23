import { msg } from '../../../shared/i18n/language.ts';
import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  FolderTree,
  ImageOff,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  AdminCategoryNode,
  CategoryTreeRow,
} from '../types/adminCategoryType';

interface AdminCategoryTableProps {
  rows: CategoryTreeRow[];
  isLoading: boolean;
  isError: boolean;
  isFiltered: boolean;
  canWrite: boolean;
  collapsedIds: ReadonlySet<string>;
  /** Category with a request in flight; its actions are disabled meanwhile. */
  busyCategoryId: string | null;
  onRetry: () => void;
  onToggleCollapse: (id: string) => void;
  onAddChild: (parent: AdminCategoryNode) => void;
  onEdit: (category: AdminCategoryNode) => void;
  onDelete: (category: AdminCategoryNode) => void;
  onToggleActive: (category: AdminCategoryNode) => void;
  onMove: (category: AdminCategoryNode, direction: 'up' | 'down') => void;
}

const ICON_BUTTON =
  'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white';

function CategoryThumbnail({ imageUrl }: { imageUrl: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!imageUrl || failed) {
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-400">
        {imageUrl ? (
          <ImageOff className="h-4 w-4" />
        ) : (
          <FolderTree className="h-4 w-4" />
        )}
      </span>
    );
  }
  return (
    <img
      src={imageUrl}
      alt=""
      onError={() => setFailed(true)}
      className="h-9 w-9 shrink-0 rounded-lg border border-neutral-200 object-cover"
    />
  );
}

/**
 * Indented category tree table with visibility, ordering and edit actions (US-30).
 */
export function AdminCategoryTable({
  rows,
  isLoading,
  isError,
  isFiltered,
  canWrite,
  collapsedIds,
  busyCategoryId,
  onRetry,
  onToggleCollapse,
  onAddChild,
  onEdit,
  onDelete,
  onToggleActive,
  onMove,
}: AdminCategoryTableProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500">
        {msg('Loading categories...')}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-8 text-center text-sm text-rose-700">
        <p>{msg('Could not load categories. Try again.')}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
        >
          {msg('Reload')}
        </button>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-500">
        {isFiltered
          ? msg('No categories match these filters.')
          : msg('No categories yet. Create one to start.')}
      </div>
    );
  }

  const moveHint = isFiltered ? msg('Clear filters to reorder') : undefined;

  return (
    <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
      <table className="w-full min-w-[780px] text-left text-sm">
        <thead className="border-b border-neutral-200 bg-neutral-50 text-xs font-medium tracking-wide text-neutral-500 uppercase">
          <tr>
            <th className="px-4 py-3">{msg('Category')}</th>
            <th className="px-4 py-3">{msg('Slug')}</th>
            <th className="px-4 py-3">{msg('Position')}</th>
            <th className="px-4 py-3">{msg('Status')}</th>
            <th className="px-4 py-3 text-right">{msg('Actions')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {rows.map(
            ({ node, depth, siblingIndex, siblingCount, hiddenByAncestor }) => {
              const hasChildren = node.children.length > 0;
              const isCollapsed = collapsedIds.has(node.id);
              const isBusy = busyCategoryId !== null;
              const isRowBusy = busyCategoryId === node.id;

              return (
                <tr
                  key={node.id}
                  data-testid={`category-row-${node.slug}`}
                  className={`${isRowBusy ? 'opacity-60' : ''} hover:bg-neutral-50/70`}
                >
                  <td className="px-4 py-3">
                    <div
                      className="flex items-center gap-2"
                      style={{ paddingLeft: `${depth * 24}px` }}
                    >
                      {hasChildren ? (
                        <button
                          type="button"
                          onClick={() => onToggleCollapse(node.id)}
                          aria-label={
                            isCollapsed
                              ? msg('Expand children of {0}', node.name)
                              : msg('Collapse children of {0}', node.name)
                          }
                          aria-expanded={!isCollapsed}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-neutral-500 hover:bg-neutral-200"
                        >
                          {isCollapsed ? (
                            <ChevronRight className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      ) : (
                        <span className="w-6 shrink-0" />
                      )}
                      <CategoryThumbnail
                        key={node.imageUrl ?? ''}
                        imageUrl={node.imageUrl}
                      />
                      <div className="min-w-0">
                        <p
                          className={`truncate font-medium ${
                            node.isActive
                              ? 'text-neutral-900'
                              : 'text-neutral-500'
                          }`}
                        >
                          {node.name}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {hasChildren
                            ? msg('{0} subcategories', node.children.length)
                            : depth === 0
                              ? msg('Root category')
                              : msg('Subcategory')}
                          {hiddenByAncestor && node.isActive && (
                            <span className="ml-1.5 text-amber-700">
                              {msg('· Hidden by parent')}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-neutral-600">
                    {node.slug}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="w-10 text-neutral-700 tabular-nums">
                        {node.sortOrder}
                      </span>
                      {canWrite && (
                        <>
                          <button
                            type="button"
                            className={ICON_BUTTON}
                            onClick={() => onMove(node, 'up')}
                            disabled={
                              isBusy || isFiltered || siblingIndex === 0
                            }
                            title={moveHint ?? msg('Move up')}
                            aria-label={msg('Move {0} up', node.name)}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            className={ICON_BUTTON}
                            onClick={() => onMove(node, 'down')}
                            disabled={
                              isBusy ||
                              isFiltered ||
                              siblingIndex === siblingCount - 1
                            }
                            title={moveHint ?? msg('Move down')}
                            aria-label={msg('Move {0} down', node.name)}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {canWrite ? (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={node.isActive}
                        aria-label={
                          node.isActive
                            ? msg('Hide category {0}', node.name)
                            : msg('Show category {0}', node.name)
                        }
                        onClick={() => onToggleActive(node)}
                        disabled={isBusy}
                        className="group inline-flex items-center gap-2 disabled:cursor-not-allowed"
                      >
                        <span
                          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                            node.isActive ? 'bg-emerald-500' : 'bg-neutral-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                              node.isActive
                                ? 'translate-x-4'
                                : 'translate-x-0.5'
                            }`}
                          />
                        </span>
                        <span
                          className={`text-xs font-medium whitespace-nowrap ${
                            node.isActive
                              ? 'text-emerald-700'
                              : 'text-neutral-500'
                          }`}
                        >
                          {node.isActive ? msg('Show') : msg('Hidden')}
                        </span>
                      </button>
                    ) : (
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          node.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-neutral-100 text-neutral-600'
                        }`}
                      >
                        {node.isActive ? msg('Show') : msg('Hidden')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {canWrite ? (
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          className={ICON_BUTTON}
                          onClick={() => onAddChild(node)}
                          disabled={isBusy}
                          title={msg('Add subcategory')}
                          aria-label={msg('Add subcategory to {0}', node.name)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          className={ICON_BUTTON}
                          onClick={() => onEdit(node)}
                          disabled={isBusy}
                          title={msg('Edit')}
                          aria-label={msg('Edit {0}', node.name)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          className={`${ICON_BUTTON} hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700`}
                          onClick={() => onDelete(node)}
                          disabled={isBusy || hasChildren}
                          title={
                            hasChildren
                              ? msg('Move or delete subcategories first')
                              : msg('Delete category')
                          }
                          aria-label={msg('Delete {0}', node.name)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="block text-right text-xs text-neutral-400">
                        {msg('Read only')}
                      </span>
                    )}
                  </td>
                </tr>
              );
            },
          )}
        </tbody>
      </table>
    </div>
  );
}
