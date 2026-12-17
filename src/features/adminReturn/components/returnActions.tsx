import React, { useId, useState } from 'react';
import { Check, PackageCheck, X } from 'lucide-react';
import { formatVND } from '../../../shared/utils/formatters';
import {
  RETURN_CONDITION_OPTIONS,
  type ReturnItemCondition,
  type ReturnItemDetail,
} from '../../returns/types/returnType';
import { useProcessReturn } from '../hooks/useAdminReturns';
import type {
  AdminReturnAction,
  AdminReturnDetail,
} from '../types/adminReturnType';
import {
  getReturnActionError,
  isRestockable,
  validateRefundAmount,
} from '../utils/returnProcessing';

const FIELD_CLASS =
  'mt-1 w-full rounded-lg border border-[#e5e7eb] bg-surface-container-lowest px-3 py-2 font-body-sm text-on-surface focus:border-primary focus:outline-none';
const PRIMARY_CLASS =
  'inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-label-md text-on-primary disabled:cursor-not-allowed disabled:opacity-50';
const SECONDARY_CLASS =
  'inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#e5e7eb] px-3 py-2 font-label-md text-on-surface hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-50';
const REJECT_CLASS =
  'inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-error/40 px-3 py-2 font-label-md text-error hover:bg-error-container/40 disabled:cursor-not-allowed disabled:opacity-50';

interface ActionFormProps {
  detail: AdminReturnDetail;
  pending: boolean;
  run: (action: AdminReturnAction) => void;
}

/**
 * Staff actions available in the current status of a return. Mount it with a key of
 * id and status so that form values never carry over to another request or step.
 */
export const ReturnActions: React.FC<{ detail: AdminReturnDetail }> = ({
  detail,
}) => {
  const { status, id } = detail.request;
  const processReturn = useProcessReturn();
  const formProps: ActionFormProps = {
    detail,
    pending: processReturn.isPending,
    run: (action) => processReturn.mutate({ returnId: id, ...action }),
  };

  return (
    <div className="space-y-4">
      {processReturn.isError && (
        <p
          role="alert"
          className="rounded-lg border border-error/40 bg-error-container/30 px-3 py-2 font-body-sm text-error"
        >
          {getReturnActionError(processReturn.error)}
        </p>
      )}
      {(status === 'REQUESTED' || status === 'APPROVED') && (
        <InspectionForm {...formProps} />
      )}
      {status === 'RECEIVED' && <CompletionForm {...formProps} />}
    </div>
  );
};

/** Inspection of the returned goods, plus approval in advance and rejection. */
const InspectionForm: React.FC<ActionFormProps> = ({
  detail,
  pending,
  run,
}) => {
  const { items, refundAmount, status } = detail.request;
  const fieldId = useId();
  const [inspections, setInspections] = useState(() =>
    items.map((item) => ({
      returnItemId: item.id,
      condition: 'INTACT' as ReturnItemCondition,
      restock: true,
    })),
  );
  const [amount, setAmount] = useState(String(refundAmount));
  const [note, setNote] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const amountError =
    refundAmount > 0 ? validateRefundAmount(amount, refundAmount) : null;

  const updateInspection = (
    returnItemId: string,
    changes: { condition?: ReturnItemCondition; restock?: boolean },
  ) =>
    setInspections((current) =>
      current.map((inspection) => {
        if (inspection.returnItemId !== returnItemId) return inspection;
        const next = { ...inspection, ...changes };
        return {
          ...next,
          restock: next.restock && isRestockable(next.condition),
        };
      }),
    );

  if (rejecting) {
    return (
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          run({ action: 'reject', body: { reason: note.trim() } });
        }}
      >
        <label
          htmlFor={`${fieldId}-reason`}
          className="block font-label-sm text-secondary uppercase"
        >
          Lý do từ chối (khách hàng sẽ thấy)
          <textarea
            id={`${fieldId}-reason`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={1000}
            rows={3}
            className={`${FIELD_CLASS} normal-case`}
          />
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setRejecting(false)}
            className={SECONDARY_CLASS}
          >
            Quay lại
          </button>
          <button
            type="submit"
            disabled={pending || !note.trim()}
            className={REJECT_CLASS}
          >
            {pending ? 'Đang xử lý…' : 'Xác nhận từ chối'}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        run({
          action: 'receive',
          body: {
            items: inspections,
            refundAmount: refundAmount > 0 ? Number(amount) : undefined,
            staffNote: note.trim() || undefined,
          },
        });
      }}
    >
      <fieldset className="space-y-3">
        <legend className="font-label-sm text-secondary uppercase">
          Kiểm tra hàng thu hồi
        </legend>
        {inspections.map((inspection, index) => (
          <InspectionRow
            key={inspection.returnItemId}
            item={items[index]}
            condition={inspection.condition}
            restock={inspection.restock}
            onChange={(changes) =>
              updateInspection(inspection.returnItemId, changes)
            }
          />
        ))}
      </fieldset>

      {refundAmount > 0 && (
        <div>
          <label
            htmlFor={`${fieldId}-amount`}
            className="font-label-sm text-secondary uppercase"
          >
            Số tiền hoàn (VND)
          </label>
          <input
            id={`${fieldId}-amount`}
            inputMode="numeric"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            aria-invalid={Boolean(amountError)}
            aria-describedby={`${fieldId}-amount-help`}
            className={FIELD_CLASS}
          />
          <p
            id={`${fieldId}-amount-help`}
            className={`mt-1 font-body-sm ${amountError ? 'text-error' : 'text-secondary'}`}
          >
            {amountError ?? `Tối đa ${formatVND(refundAmount)}.`}
          </p>
          {detail.orderDiscountTotal > 0 && (
            <p className="mt-1 rounded border border-amber-200 bg-amber-50 px-2 py-1.5 font-body-sm text-amber-800">
              Đơn này được giảm {formatVND(detail.orderDiscountTotal)}. Số tiền
              yêu cầu tính theo giá gốc, hãy trừ phần giảm giá nếu cần.
            </p>
          )}
        </div>
      )}

      <label
        htmlFor={`${fieldId}-note`}
        className="block font-label-sm text-secondary uppercase"
      >
        Ghi chú cho khách (không bắt buộc)
        <textarea
          id={`${fieldId}-note`}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={1000}
          rows={2}
          className={`${FIELD_CLASS} normal-case`}
        />
      </label>

      <label className="flex cursor-pointer items-start gap-2 font-body-sm text-on-surface">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(event) => setConfirmed(event.target.checked)}
          className="mt-0.5 h-4 w-4"
        />
        Đã nhận đủ hàng và kiểm tra tình trạng từng sản phẩm.
      </label>

      <button
        type="submit"
        disabled={pending || !confirmed || Boolean(amountError)}
        className={PRIMARY_CLASS}
      >
        <PackageCheck aria-hidden="true" className="h-4 w-4" />
        {pending ? 'Đang xử lý…' : 'Xác nhận nhận hàng'}
      </button>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => setRejecting(true)}
          className={REJECT_CLASS}
        >
          <X aria-hidden="true" className="h-4 w-4" />
          Từ chối
        </button>
        {status === 'REQUESTED' && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              run({
                action: 'approve',
                body: { staffNote: note.trim() || undefined },
              })
            }
            className={SECONDARY_CLASS}
          >
            <Check aria-hidden="true" className="h-4 w-4" />
            Duyệt, chờ hàng về
          </button>
        )}
      </div>
    </form>
  );
};

interface InspectionRowProps {
  item: ReturnItemDetail;
  condition: ReturnItemCondition;
  restock: boolean;
  onChange: (changes: {
    condition?: ReturnItemCondition;
    restock?: boolean;
  }) => void;
}

const InspectionRow: React.FC<InspectionRowProps> = ({
  item,
  condition,
  restock,
  onChange,
}) => (
  <div className="rounded-lg border border-[#e5e7eb] p-3">
    <p className="font-body-sm font-medium text-on-surface">
      {item.productName} × {item.quantity}
    </p>
    <select
      aria-label={`Tình trạng ${item.productName}`}
      value={condition}
      onChange={(event) =>
        onChange({ condition: event.target.value as ReturnItemCondition })
      }
      className={FIELD_CLASS}
    >
      {RETURN_CONDITION_OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
    <label className="mt-2 flex cursor-pointer items-center gap-2 font-body-sm text-on-surface">
      <input
        type="checkbox"
        checked={restock}
        disabled={!isRestockable(condition)}
        onChange={(event) => onChange({ restock: event.target.checked })}
        className="h-4 w-4"
      />
      {isRestockable(condition)
        ? 'Nhập lại kho bán'
        : 'Hàng hỏng, không nhập lại kho bán'}
    </label>
  </div>
);

/** Refund payment confirmation and, for an exchange, handover of the replacement. */
const CompletionForm: React.FC<ActionFormProps> = ({
  detail,
  pending,
  run,
}) => {
  const { refundAmount, surchargeAmount, type } = detail.request;
  const fieldId = useId();
  const [transactionRef, setTransactionRef] = useState('');
  const needsReference = refundAmount > 0;

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        run({
          action: 'complete',
          body: { transactionRef: transactionRef.trim() || undefined },
        });
      }}
    >
      {type === 'EXCHANGE' && (
        <p className="font-body-sm text-secondary">
          Hàng đổi sẽ được xuất khỏi kho khi hoàn tất.
          {surchargeAmount > 0 &&
            ` Cần thu thêm ${formatVND(surchargeAmount)} khi giao hàng.`}
        </p>
      )}
      {needsReference && (
        <div>
          <label
            htmlFor={`${fieldId}-ref`}
            className="font-label-sm text-secondary uppercase"
          >
            Mã giao dịch hoàn tiền
          </label>
          <input
            id={`${fieldId}-ref`}
            value={transactionRef}
            onChange={(event) => setTransactionRef(event.target.value)}
            maxLength={100}
            className={FIELD_CLASS}
          />
          <p className="mt-1 font-body-sm text-secondary">
            Chuyển khoản cho khách trước, rồi nhập mã giao dịch ngân hàng.
          </p>
        </div>
      )}
      <button
        type="submit"
        disabled={pending || (needsReference && !transactionRef.trim())}
        className={PRIMARY_CLASS}
      >
        <Check aria-hidden="true" className="h-4 w-4" />
        {pending
          ? 'Đang xử lý…'
          : needsReference
            ? `Xác nhận đã hoàn ${formatVND(refundAmount)}`
            : 'Hoàn tất đổi hàng'}
      </button>
    </form>
  );
};
