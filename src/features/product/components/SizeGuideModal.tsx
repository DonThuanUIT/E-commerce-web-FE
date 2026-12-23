import React, { useEffect } from 'react';
import { X, Ruler, Info, CheckCircle2 } from 'lucide-react';
import { buildSizeChartTable, usePublicSizeChart } from '../../sizeChart';

/** Product shown in the size guide and the dialog's visibility. */
interface SizeGuideModalProps {
  isOpen: boolean;
  /** Runs on Escape, the backdrop or either close button. */
  onClose: () => void;
  productName: string;
  /** Size chart assigned to the product, or null when it has none. */
  sizeChartId: string | null;
}

/**
 * Size & Fit Guide Modal component.
 *
 * Shows the size chart assigned to the product, how to take measurements and
 * fit advice. The chart is requested when the modal first opens.
 *
 * @param {SizeGuideModalProps} props - Product, its size chart and visibility.
 * @returns {React.JSX.Element | null} Modal, or null while closed.
 */
export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({
  isOpen,
  onClose,
  productName,
  sizeChartId,
}) => {
  // Support closing with Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs transition-opacity duration-300"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-900">
              <Ruler className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight text-neutral-900 uppercase">
                Bảng Quy Đổi Kích Cỡ & Chọn Size
              </h3>
              <p className="text-xs text-neutral-500">
                Hướng dẫn đo chuẩn Atelier Maison • {productName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="space-y-6 overflow-y-auto px-6 py-5">
          {/* Section 1: Size Measurement Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-neutral-900 uppercase">
                Thông Số Kích Cỡ (Đơn Vị: CM / KG)
              </span>
              <span className="text-[11px] font-medium text-neutral-400">
                Độ co giãn 4 chiều
              </span>
            </div>

            <SizeChartSection sizeChartId={sizeChartId} />
          </div>

          {/* Section 2: How to Measure */}
          <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
            <h4 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-neutral-900 uppercase">
              <Info className="h-3.5 w-3.5 text-neutral-700" />
              <span>Cách Lấy Số Đo Cơ Thể Chuẩn Xác</span>
            </h4>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1 rounded-lg bg-white p-3 shadow-xs">
                <span className="text-[11px] font-bold text-neutral-800">
                  1. Vòng ngực (Chest)
                </span>
                <p className="text-[11px] leading-relaxed text-neutral-600">
                  Dùng thước dây vòng quanh phần nở nhất của ngực, giữ thước dây
                  thẳng song song với mặt sàn.
                </p>
              </div>

              <div className="space-y-1 rounded-lg bg-white p-3 shadow-xs">
                <span className="text-[11px] font-bold text-neutral-800">
                  2. Vòng eo (Waist)
                </span>
                <p className="text-[11px] leading-relaxed text-neutral-600">
                  Đo quanh phần hẹp nhất của eo tự nhiên (khoảng trên rốn
                  2-3cm), thả lỏng cơ thể khi đo.
                </p>
              </div>

              <div className="space-y-1 rounded-lg bg-white p-3 shadow-xs">
                <span className="text-[11px] font-bold text-neutral-800">
                  3. Chiều dài lưng (Length)
                </span>
                <p className="text-[11px] leading-relaxed text-neutral-600">
                  Đo từ điểm cao nhất của đường nối vai - cổ áo thẳng đứng xuống
                  đến mép gấu áo mong muốn.
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Silhouette & Fit Recommendation */}
          <div className="flex items-start gap-3 rounded-xl border border-neutral-900/10 bg-neutral-900/5 p-4 text-xs text-neutral-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-neutral-900" />
            <div className="space-y-1">
              <span className="font-semibold text-neutral-900">
                Gợi ý phom dáng (Fit Recommendation):
              </span>
              <p className="text-neutral-600">
                Mẫu áo Polo được thiết kế theo phom dáng **Tailored Slim-Fit**
                hiện đại, ôm nhẹ phần ngực và vai để tôn dáng. Nếu bạn phân vân
                giữa 2 kích cỡ hoặc muốn mặc rộng rãi thoải mái (Regular Fit),
                chúng tôi khuyến nghị bạn nên chọn lớn hơn 1 size.
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end border-t border-neutral-100 bg-neutral-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-neutral-900 px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-neutral-800"
          >
            Đã hiểu, quay lại chọn size
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Loads and prints one product's size chart.
 *
 * Mount it only while the guide is open; mounting starts the request.
 *
 * @param {{ sizeChartId: string | null }} props - Chart assigned to the product.
 * @returns {React.JSX.Element} Table, or a loading, error or "no chart" message.
 * A chart without rows counts as no chart.
 */
function SizeChartSection({ sizeChartId }: { sizeChartId: string | null }) {
  const chart = usePublicSizeChart(sizeChartId);

  if (!sizeChartId || chart.data?.rows.length === 0) {
    return (
      <p className="rounded-xl border border-neutral-200 px-4 py-8 text-center text-xs text-neutral-600">
        Sản phẩm này chưa có bảng size.
      </p>
    );
  }

  if (chart.data) {
    const { columns, rows } = buildSizeChartTable(chart.data.rows);
    return (
      <div className="overflow-x-auto rounded-xl border border-neutral-200">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-700">
            <tr>
              {['Size', ...columns].map((label) => (
                <th
                  key={label}
                  scope="col"
                  className="px-4 py-3 font-semibold uppercase"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {rows.map(({ size, cells }) => (
              <tr
                key={size}
                className="transition-colors hover:bg-neutral-50/80"
              >
                <td className="px-4 py-3 font-bold text-neutral-900">{size}</td>
                {cells.map((cell, index) => (
                  <td
                    key={columns[index]}
                    className="px-4 py-3 text-neutral-600"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (chart.isError) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-neutral-200 px-4 py-6 text-center text-xs text-neutral-600"
      >
        <p>Không tải được bảng size.</p>
        <button
          type="button"
          disabled={chart.isFetching}
          onClick={() => void chart.refetch()}
          className="mt-2 min-h-11 cursor-pointer px-3 font-semibold text-neutral-900 underline underline-offset-2 disabled:opacity-60"
        >
          {chart.isFetching ? 'Đang tải…' : 'Thử lại'}
        </button>
      </div>
    );
  }

  return (
    <p
      role="status"
      className="rounded-xl border border-neutral-200 px-4 py-8 text-center text-xs text-neutral-600"
    >
      Đang tải bảng size…
    </p>
  );
}
