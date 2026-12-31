import { msg } from '../../../shared/i18n/language.ts';
import React, { useId, useState } from 'react';
import { Check, PackageCheck, X } from 'lucide-react';
import {
  formatVND,
  formatVndInput,
  stripVndInput,
} from '../../../shared/utils/formatters';
import {
  RETURN_CONDITION_OPTIONS,
  type ReturnItemCondition,
  type ReturnItemDetail,
} from '../../returns/types/returnType';
import { useStaffPermission } from '../../staffAuth/hooks/useStaffPermission';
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
  canApprove: boolean;
  canReceive: boolean;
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
  const hasReturnWrite = useStaffPermission('return:write');
  const canApprove = useStaffPermission('return:approve') || hasReturnWrite;
  const canReceive = useStaffPermission('return:receive') || hasReturnWrite;
  const canRefund = useStaffPermission('return:refund') || hasReturnWrite;
  const processReturn = useProcessReturn();
  const formProps: ActionFormProps = {
    detail,
    pending: processReturn.isPending,
    canApprove,
    canReceive,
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
      {status === 'RECEIVED' &&
        (canRefund ? (
          <CompletionForm {...formProps} />
        ) : (
          <p className="rounded-lg border border-[#e5e7eb] bg-surface-container-low px-3 py-2.5 font-body-sm text-secondary">
            {msg(
              'Items received by warehouse. Awaiting refund or exchange completion.',
            )}
          </p>
        ))}
    </div>
  );
};

/** Inspection of the returned goods, plus approval in advance and rejection. */
const InspectionForm: React.FC<ActionFormProps> = ({
  detail,
  pending,
  canApprove,
  canReceive,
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
          {msg('Rejection reason (visible to customer)')}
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
            {msg('Back')}
          </button>
          <button
            type="submit"
            disabled={pending || !note.trim()}
            className={REJECT_CLASS}
          >
            {pending ? msg('Processing…') : msg('Confirm rejection')}
          </button>
        </div>
      </form>
    );
  }

  if (status === 'APPROVED' && !canReceive) {
    return (
      <div className="space-y-3">
        <p className="rounded-lg border border-[#e5e7eb] bg-surface-container-low px-3 py-2.5 font-body-sm text-secondary">
          {msg('Awaiting warehouse receipt and inspection.')}
        </p>
        {canApprove && (
          <button
            type="button"
            disabled={pending}
            onClick={() => setRejecting(true)}
            className={`${REJECT_CLASS} w-full`}
          >
            <X aria-hidden="true" className="h-4 w-4" />
            {msg('Rejected')}
          </button>
        )}
      </div>
    );
  }

  if (status === 'REQUESTED' && !canReceive && !canApprove) {
    return (
      <p className="rounded-lg border border-[#e5e7eb] bg-surface-container-low px-3 py-2.5 font-body-sm text-secondary">
        {msg('Awaiting order support approval.')}
      </p>
    );
  }

  if (status === 'REQUESTED' && !canReceive && canApprove) {
    return (
      <div className="space-y-3">
        <label
          htmlFor={`${fieldId}-note`}
          className="block font-label-sm text-secondary uppercase"
        >
          {msg('Customer note (optional)')}
          <textarea
            id={`${fieldId}-note`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={1000}
            rows={2}
            className={`${FIELD_CLASS} normal-case`}
          />
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => setRejecting(true)}
            className={REJECT_CLASS}
          >
            <X aria-hidden="true" className="h-4 w-4" />
            {msg('Rejected')}
          </button>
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
            {msg('Approve and await return')}
          </button>
        </div>
      </div>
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
          {msg('Inspect returns')}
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
            {msg('Refund amount (VND)')}
          </label>
          <input
            id={`${fieldId}-amount`}
            type="text"
            inputMode="numeric"
            value={formatVndInput(amount)}
            onChange={(event) => setAmount(stripVndInput(event.target.value))}
            aria-invalid={Boolean(amountError)}
            aria-describedby={`${fieldId}-amount-help`}
            className={FIELD_CLASS}
          />
          <p
            id={`${fieldId}-amount-help`}
            className={`mt-1 font-body-sm ${amountError ? 'text-error' : 'text-secondary'}`}
          >
            {amountError ?? msg('Maximum {0}.', formatVND(refundAmount))}
          </p>
          {detail.orderDiscountTotal > 0 && (
            <p className="mt-1 rounded border border-amber-200 bg-amber-50 px-2 py-1.5 font-body-sm text-amber-800">
              {msg('Order discount')} {formatVND(detail.orderDiscountTotal)}
              {msg(
                '. Proportional discount has already been deducted from the requested amount.',
              )}
            </p>
          )}
        </div>
      )}

      <label
        htmlFor={`${fieldId}-note`}
        className="block font-label-sm text-secondary uppercase"
      >
        {msg('Customer note (optional)')}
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
        {msg('All items received and inspected.')}
      </label>

      <button
        type="submit"
        disabled={pending || !confirmed || Boolean(amountError)}
        className={PRIMARY_CLASS}
      >
        <PackageCheck aria-hidden="true" className="h-4 w-4" />
        {pending ? msg('Processing…') : msg('Confirm receipt')}
      </button>
      {canApprove && (
        <div className="flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => setRejecting(true)}
            className={REJECT_CLASS}
          >
            <X aria-hidden="true" className="h-4 w-4" />
            {msg('Rejected')}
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
              {msg('Approve and await return')}
            </button>
          )}
        </div>
      )}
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
      aria-label={msg('Condition of {0}', item.productName)}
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
        ? msg('Restock')
        : msg('Damaged, do not restock')}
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
          {msg('Replacement stock will be deducted on completion.')}
          {surchargeAmount > 0 &&
            msg(
              ' Collect an additional {0} on delivery.',
              formatVND(surchargeAmount),
            )}
        </p>
      )}
      {needsReference && (
        <div>
          <label
            htmlFor={`${fieldId}-ref`}
            className="font-label-sm text-secondary uppercase"
          >
            {msg('Refund transaction ID')}
          </label>
          <input
            id={`${fieldId}-ref`}
            value={transactionRef}
            onChange={(event) => setTransactionRef(event.target.value)}
            maxLength={100}
            className={FIELD_CLASS}
          />
          <p className="mt-1 font-body-sm text-secondary">
            {msg('Transfer the refund first, then enter the bank reference.')}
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
          ? msg('Processing…')
          : needsReference
            ? msg('Confirm refund of {0}', formatVND(refundAmount))
            : msg('Complete exchange')}
      </button>
    </form>
  );
};
