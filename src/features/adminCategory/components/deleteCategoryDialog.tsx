import { AlertTriangle } from 'lucide-react';
import type { AdminCategoryNode } from '../types/adminCategoryType';

interface DeleteCategoryDialogProps {
  category: AdminCategoryNode;
  isDeleting: boolean;
  serverError: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Confirms a soft delete; the server still refuses categories that hold products.
 */
export function DeleteCategoryDialog({
  category,
  isDeleting,
  serverError,
  onCancel,
  onConfirm,
}: DeleteCategoryDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-category-title"
      aria-describedby="delete-category-description"
    >
      <div className="w-full max-w-md rounded-lg border border-neutral-200 bg-white p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div>
            <h2
              id="delete-category-title"
              className="text-base font-semibold text-neutral-900"
            >
              Xoá danh mục "{category.name}"?
            </h2>
            <p
              id="delete-category-description"
              className="mt-1 text-sm text-neutral-600"
            >
              Danh mục sẽ bị gỡ khỏi trang quản trị và cửa hàng. Danh mục đang
              có sản phẩm sẽ không xoá được; khi đó hãy ẩn danh mục thay vì xoá.
            </p>
          </div>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
          >
            {serverError}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
          >
            Huỷ
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            data-testid="confirm-delete-category"
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDeleting ? 'Đang xoá...' : 'Xoá danh mục'}
          </button>
        </div>
      </div>
    </div>
  );
}
