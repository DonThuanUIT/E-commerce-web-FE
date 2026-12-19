import React, { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Eye, Plus, RefreshCw, RotateCcw, X } from 'lucide-react';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import {
  useMyReturnRequests,
  useReturnRequestDetail,
} from '../hooks/useReturns';
import {
  getReturnStatusMeta,
  RETURN_CONDITION_LABELS,
  RETURN_REASON_LABELS,
  RETURN_REFUND_METHOD_LABELS,
  RETURN_REFUND_STATUS_LABELS,
  type ReturnRequestSummary,
} from '../types/returnType';
import { useStoreSettings } from '../../systemSettings';
import { HTTP_URL_REGEX, isReturnEvidenceUrl } from '../utils/returnValidation';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=400&q=80';

interface ReturnLocationState {
  createdReturnId?: string;
  createdMessage?: string;
}

const TYPE_TABS = [
  { code: 'ALL', label: 'Tất cả' },
  { code: 'REFUND', label: 'Hoàn tiền' },
  { code: 'EXCHANGE', label: 'Đổi hàng' },
];

/**
 * Customer Returns & Refunds list view + detail modal (US-24).
 */
export const ReturnListView: React.FC = () => {
  const location = useLocation();
  const routeState = (location.state as ReturnLocationState | null) ?? null;
  const returnWindowDays = useStoreSettings().data?.returnWindowDays ?? 14;

  const {
    data: requests = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useMyReturnRequests();

  const [typeFilter, setTypeFilter] = useState('ALL');
  const [selectedReturnId, setSelectedReturnId] = useState<string | null>(null);

  const {
    data: detail,
    isLoading: detailLoading,
    isError: detailError,
    error: detailErrorObj,
  } = useReturnRequestDetail(selectedReturnId);

  const filteredRequests = useMemo(() => {
    if (typeFilter === 'ALL') return requests;
    return requests.filter((req) => req.type.toUpperCase() === typeFilter);
  }, [requests, typeFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eaeaea] pb-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
            HỖ TRỢ SAU BÁN HÀNG • US-24
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-black">
            Đổi Trả &amp; Hoàn Tiền
          </h1>
          <p className="mt-1 text-xs text-[#71717a]">
            Theo dõi trạng thái xử lý đổi size, đổi mẫu hoặc hoàn tiền cho các
            đơn hàng đã giao.
          </p>
        </div>

        <Link
          to="/account/returns/new"
          className="inline-flex h-10 items-center gap-2 rounded-md bg-black px-5 text-xs font-medium tracking-[0.06em] text-white uppercase transition hover:bg-[#222222]"
        >
          <Plus className="h-3.5 w-3.5" />
          Tạo yêu cầu đổi trả
        </Link>
      </div>

      {/* Created Feedback Banner */}
      {routeState?.createdMessage && (
        <div className="flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <div>
            <p className="font-semibold">{routeState.createdMessage}</p>
            <p className="mt-1 text-[11px] text-emerald-800">
              Bộ phận chăm sóc khách hàng sẽ phản hồi qua trạng thái yêu cầu bên
              dưới.
            </p>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {TYPE_TABS.map((tab) => {
          const active = typeFilter === tab.code;
          return (
            <button
              key={tab.code}
              type="button"
              onClick={() => setTypeFilter(tab.code)}
              className={`rounded-md border px-3.5 py-2 text-xs font-medium transition ${
                active
                  ? 'border-black bg-black text-white'
                  : 'border-[#eaeaea] bg-white text-[#52525b] hover:border-black hover:text-black'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-md border border-[#eaeaea] bg-[#fafafa]"
            />
          ))}
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="rounded-md border border-rose-200 bg-rose-50 p-6 text-center">
          <p className="text-sm font-medium text-rose-700">
            {error instanceof Error
              ? error.message
              : 'Không thể tải danh sách yêu cầu đổi trả.'}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 inline-flex items-center gap-2 rounded-md border border-black bg-white px-4 py-2 text-xs font-medium text-black hover:bg-[#fafafa]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Thử lại
          </button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && filteredRequests.length === 0 && (
        <div className="rounded-md border border-[#eaeaea] bg-[#fafafa] px-6 py-16 text-center">
          <RotateCcw className="mx-auto h-9 w-9 text-[#a1a1aa]" />
          <p className="mt-4 text-sm font-medium text-black">
            {requests.length === 0
              ? 'Bạn chưa có yêu cầu đổi trả nào'
              : 'Không có yêu cầu nào khớp bộ lọc đã chọn'}
          </p>
          <p className="mt-1 text-xs text-[#71717a]">
            Nếu sản phẩm chưa vừa ý hoặc có lỗi, bạn có thể gửi yêu cầu trong
            vòng {returnWindowDays} ngày kể từ khi nhận hàng.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/account/returns/new"
              className="inline-flex h-10 items-center rounded-md bg-black px-5 text-xs font-medium tracking-[0.06em] text-white uppercase hover:bg-[#222222]"
            >
              Gửi yêu cầu đổi trả
            </Link>
            <Link
              to="/account/orders"
              className="inline-flex h-10 items-center rounded-md border border-[#eaeaea] bg-white px-5 text-xs font-medium text-black hover:border-black"
            >
              Xem đơn hàng
            </Link>
          </div>
        </div>
      )}

      {/* Requests List */}
      {!isLoading && !isError && filteredRequests.length > 0 && (
        <div className="space-y-3">
          {filteredRequests.map((item: ReturnRequestSummary) => {
            const statusMeta = getReturnStatusMeta(item.status);
            const isExchange = item.type.toUpperCase() === 'EXCHANGE';

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-md border border-[#eaeaea] bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-[#eaeaea] bg-[#fafafa] px-2 py-0.5 text-[11px] font-semibold text-black uppercase">
                      {isExchange ? 'Đổi hàng' : 'Hoàn tiền'}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                    <span className="text-xs text-[#71717a]">
                      • {formatDateTime(item.createdAt)}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-black">
                    Đơn hàng:{' '}
                    <Link
                      to={`/account/orders/${item.orderId}`}
                      className="underline underline-offset-4 hover:text-[#52525b]"
                    >
                      {item.orderCode}
                    </Link>
                  </p>

                  <p className="text-xs text-[#52525b]">
                    Lý do:{' '}
                    <span className="font-medium text-black">
                      {RETURN_REASON_LABELS[item.reasonCategory] ||
                        item.reasonCategory}
                    </span>{' '}
                    • {item.totalItems} sản phẩm
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#eaeaea] pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    {item.refundAmount > 0 ? (
                      <>
                        <p className="text-[11px] text-[#71717a]">
                          Hoàn dự kiến
                        </p>
                        <p className="text-sm font-semibold text-emerald-700">
                          {formatVND(item.refundAmount)}
                        </p>
                      </>
                    ) : item.surchargeAmount > 0 ? (
                      <>
                        <p className="text-[11px] text-[#71717a]">
                          Phụ thu COD đổi hàng
                        </p>
                        <p className="text-sm font-semibold text-black">
                          {formatVND(item.surchargeAmount)}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[11px] text-[#71717a]">Giá trị</p>
                        <p className="text-xs font-medium text-black">
                          {isExchange ? 'Đổi ngang giá' : formatVND(0)}
                        </p>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedReturnId(item.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#eaeaea] bg-white px-3.5 text-xs font-medium text-black transition hover:border-black"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Xem chi tiết
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {selectedReturnId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-md border border-[#eaeaea] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#eaeaea] pb-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
                  CHI TIẾT YÊU CẦU ĐỔI TRẢ
                </p>
                <h2 className="mt-1 text-lg font-medium text-black">
                  {detail ? `Đơn ${detail.orderCode}` : 'Đang tải...'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReturnId(null)}
                aria-label="Đóng chi tiết"
                className="rounded p-1 text-[#71717a] hover:bg-[#fafafa] hover:text-black"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {detailLoading && (
              <div className="space-y-3 py-6">
                <div className="h-20 animate-pulse rounded bg-[#fafafa]" />
                <div className="h-28 animate-pulse rounded bg-[#fafafa]" />
              </div>
            )}

            {detailError && (
              <div className="mt-4 rounded border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
                {detailErrorObj instanceof Error
                  ? detailErrorObj.message
                  : 'Không thể tải chi tiết yêu cầu.'}
              </div>
            )}

            {detail && (
              <div className="mt-5 space-y-6">
                {/* Summary Metadata */}
                <div className="grid gap-4 rounded-md border border-[#eaeaea] bg-[#fafafa] p-4 sm:grid-cols-2">
                  <div className="space-y-1.5 text-xs">
                    <p className="text-[#71717a]">
                      Trạng thái:{' '}
                      <span
                        className={`ml-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          getReturnStatusMeta(detail.status).badgeClass
                        }`}
                      >
                        {getReturnStatusMeta(detail.status).label}
                      </span>
                    </p>
                    <p className="text-[#71717a]">
                      Hình thức:{' '}
                      <span className="font-medium text-black">
                        {detail.type.toUpperCase() === 'EXCHANGE'
                          ? 'Đổi sản phẩm khác'
                          : 'Trả hàng & hoàn tiền'}
                      </span>
                    </p>
                    <p className="text-[#71717a]">
                      Lý do:{' '}
                      <span className="font-medium text-black">
                        {RETURN_REASON_LABELS[detail.reasonCategory] ||
                          detail.reasonCategory}
                      </span>
                    </p>
                    <p className="text-[#71717a]">
                      Ngày gửi:{' '}
                      <span className="text-black">
                        {formatDateTime(detail.createdAt)}
                      </span>
                    </p>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <p className="text-[#71717a]">
                      Số tiền hoàn:{' '}
                      <span className="font-semibold text-emerald-700">
                        {formatVND(detail.refundAmount)}
                      </span>
                    </p>
                    {detail.surchargeAmount > 0 && (
                      <p className="text-[#71717a]">
                        Phụ thu đổi hàng:{' '}
                        <span className="font-semibold text-black">
                          {formatVND(detail.surchargeAmount)}
                        </span>
                      </p>
                    )}
                    {detail.refundMethod && (
                      <p className="text-[#71717a]">
                        Phương thức:{' '}
                        <span className="font-medium text-black">
                          {RETURN_REFUND_METHOD_LABELS[detail.refundMethod] ||
                            detail.refundMethod}
                        </span>
                      </p>
                    )}
                    {detail.refundStatus && (
                      <p className="text-[#71717a]">
                        Trạng thái thanh toán:{' '}
                        <span className="font-medium text-black">
                          {RETURN_REFUND_STATUS_LABELS[detail.refundStatus] ||
                            detail.refundStatus}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Bank Info */}
                {detail.bankName && (
                  <div className="rounded-md border border-[#eaeaea] p-4 text-xs">
                    <p className="font-semibold tracking-[0.06em] text-[#71717a] uppercase">
                      Thông tin tài khoản nhận hoàn tiền
                    </p>
                    <p className="mt-2 font-medium text-black">
                      {detail.bankName} — {detail.bankAccountNumber}
                    </p>
                    <p className="mt-0.5 text-[#52525b]">
                      Chủ tài khoản: {detail.bankAccountHolder}
                    </p>
                  </div>
                )}

                {/* Notes */}
                {(detail.customerNote || detail.staffNote) && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {detail.customerNote && (
                      <div className="rounded-md border border-[#eaeaea] p-3.5 text-xs">
                        <p className="font-semibold text-black">
                          Ghi chú của bạn
                        </p>
                        <p className="mt-1 whitespace-pre-line text-[#52525b]">
                          {detail.customerNote}
                        </p>
                      </div>
                    )}
                    {detail.staffNote && (
                      <div className="rounded-md border border-blue-200 bg-blue-50/70 p-3.5 text-xs">
                        <p className="font-semibold text-blue-900">
                          Phản hồi từ cửa hàng
                        </p>
                        <p className="mt-1 whitespace-pre-line text-blue-800">
                          {detail.staffNote}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Return Items */}
                <div>
                  <h3 className="mb-3 text-xs font-semibold tracking-[0.06em] text-[#71717a] uppercase">
                    Sản phẩm trong yêu cầu
                  </h3>
                  <div className="divide-y divide-[#eaeaea] rounded-md border border-[#eaeaea]">
                    {detail.items.map((item) => (
                      <div key={item.id} className="space-y-2 p-4">
                        <div className="flex gap-3">
                          <img
                            src={item.imageUrl || FALLBACK_IMAGE}
                            alt={item.productName}
                            className="h-14 w-12 shrink-0 rounded bg-[#fafafa] object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-black">
                              {item.productName}
                            </p>
                            <p className="mt-0.5 text-xs text-[#71717a]">
                              SKU: {item.sku}
                              {item.attributesSummary
                                ? ` • ${item.attributesSummary}`
                                : ''}
                            </p>
                            <p className="mt-1 text-xs text-[#52525b]">
                              Tình trạng:{' '}
                              <span className="font-medium text-black">
                                {RETURN_CONDITION_LABELS[item.itemCondition] ||
                                  item.itemCondition}
                              </span>{' '}
                              • SL: {item.quantity} ×{' '}
                              {formatVND(item.unitPrice)}
                            </p>
                          </div>
                          <div className="text-right text-sm font-medium text-black">
                            {formatVND(item.lineTotal)}
                          </div>
                        </div>

                        {item.exchangeVariantId && (
                          <div className="rounded border border-blue-200 bg-blue-50/60 px-3 py-2 text-xs text-blue-950">
                            Đổi sang biến thể:{' '}
                            <span className="font-semibold">
                              {item.exchangeVariantSku ||
                                item.exchangeVariantId}
                            </span>
                            {item.exchangeVariantAttributesSummary
                              ? ` (${item.exchangeVariantAttributesSummary})`
                              : ''}
                            {typeof item.exchangeUnitPrice === 'number'
                              ? ` — Giá mới: ${formatVND(item.exchangeUnitPrice)}`
                              : ''}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Proof Images */}
                {detail.imageUrls.length > 0 && (
                  <div>
                    <h3 className="mb-3 text-xs font-semibold tracking-[0.06em] text-[#71717a] uppercase">
                      Ảnh bằng chứng đã gửi ({detail.imageUrls.length})
                    </h3>
                    <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                      {detail.imageUrls
                        .filter(isReturnEvidenceUrl)
                        .map((url, idx) => (
                          <a
                            key={`${url}-${idx}`}
                            href={url}
                            target={
                              HTTP_URL_REGEX.test(url) ? '_blank' : undefined
                            }
                            download={HTTP_URL_REGEX.test(url) ? undefined : ''}
                            rel="noreferrer"
                            className="group block overflow-hidden rounded border border-[#eaeaea] bg-[#fafafa]"
                          >
                            <img
                              src={url}
                              alt={`Ảnh bằng chứng ${idx + 1}`}
                              className="aspect-square w-full object-cover transition group-hover:scale-105"
                            />
                          </a>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
