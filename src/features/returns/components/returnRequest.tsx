import { useState, type FormEvent } from 'react';
import { ArrowLeft, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  AccountOrderLayout,
  formatOrderAmount,
  useOrderDetail,
  type OrderDetail,
} from '../../order';
import { useCreateReturn } from '../hooks/useCreateReturn';
import type {
  ReturnItemInput,
  ReturnReason,
  ReturnType,
} from '../types/returnType';
import { evidenceTypes, validateEvidence } from '../utils/returnEvidence';
import { ReturnOrderItem } from './returnOrderItem';

const input = 'w-full border border-neutral-300 bg-white px-3 py-2.5 text-sm';
const panel = 'space-y-4 border border-neutral-200 bg-white p-5 sm:p-6';

export function ReturnRequest({ orderId }: { orderId: string }) {
  const order = useOrderDetail(orderId);
  const detailUrl = `/account/orders/${orderId}`;

  return (
    <AccountOrderLayout>
      <Link
        to={detailUrl}
        className="inline-flex items-center gap-2 text-sm underline-offset-4 hover:underline"
      >
        <ArrowLeft size={16} /> Order details
      </Link>
      <h1 className="my-5 font-serif text-4xl sm:text-5xl">
        Return & Refund Request
      </h1>
      {order.isPending && <p role="status">Loading order…</p>}
      {order.isError && (
        <p role="alert" className="text-error">
          {order.error.message}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => void order.refetch()}
          >
            Try again
          </button>
        </p>
      )}
      {order.data &&
        (['DELIVERED', 'COMPLETED'].includes(order.data.status.code) ? (
          <ReturnForm key={order.data.id} order={order.data} />
        ) : (
          <p className="text-sm text-neutral-700">
            Only delivered orders can be returned or exchanged.
          </p>
        ))}
    </AccountOrderLayout>
  );
}

function ReturnForm({ order }: { order: OrderDetail }) {
  const request = useCreateReturn();
  const [type, setType] = useState<ReturnType>('REFUND');
  const [items, setItems] = useState<Record<string, ReturnItemInput>>({});
  const [files, setFiles] = useState<File[]>([]);
  const [validation, setValidation] = useState('');
  const [evidenceError, setEvidenceError] = useState('');
  const exchange = type === 'EXCHANGE';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.isPending) return;
    setValidation('');
    const selected = Object.values(items);
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim();
    const bankName = value('bankName');
    const bankAccountNumber = value('bankAccountNumber');
    const bankAccountHolder = value('bankAccountHolder');
    const requiredBankFields = [bankName, bankAccountNumber, bankAccountHolder];
    if (!selected.length) {
      setValidation('Select at least one item to return.');
      return;
    }
    if (exchange && selected.some((item) => !item.exchangeVariantId)) {
      setValidation(
        'Choose an available exchange variant for each selected item.',
      );
      return;
    }
    if (!files.length) {
      setValidation('Attach at least one photo.');
      return;
    }
    if (
      (!exchange || requiredBankFields.some(Boolean)) &&
      !requiredBankFields.every(Boolean)
    ) {
      setValidation('Enter all bank transfer details.');
      return;
    }
    request.mutate({
      command: {
        orderId: order.id,
        type,
        reasonCategory: value('reasonCategory') as ReturnReason,
        customerNote: value('customerNote') || undefined,
        bankName: bankName || undefined,
        bankAccountNumber: bankAccountNumber || undefined,
        bankAccountHolder: bankAccountHolder || undefined,
        items: selected.map((item) =>
          exchange
            ? item
            : {
                orderItemId: item.orderItemId,
                quantity: item.quantity,
                itemCondition: item.itemCondition,
              },
        ),
      },
      evidence: files,
    });
  }

  if (request.data) {
    const receipt = request.data;
    return (
      <section className={panel} role="status">
        <h2 className="font-serif text-2xl">Request submitted</h2>
        <p>
          Order {receipt.orderCode} · Request {receipt.id}
        </p>
        {receipt.refundAmount > 0 && (
          <p>Refund amount {formatOrderAmount(receipt.refundAmount)}</p>
        )}
        {receipt.surchargeAmount > 0 && (
          <p>Exchange surcharge {formatOrderAmount(receipt.surchargeAmount)}</p>
        )}
        <Link
          className="inline-block underline underline-offset-4"
          to={`/account/orders/${order.id}`}
        >
          Back to order
        </Link>
      </section>
    );
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={request.isPending} className="space-y-5">
        <section className={panel}>
          <h2 className="font-serif text-2xl">Items from {order.orderCode}</h2>
          <label className="grid max-w-sm gap-1 text-sm">
            Request type
            <select
              className={input}
              value={type}
              onChange={(event) => setType(event.target.value as ReturnType)}
            >
              <option value="REFUND">Return for a refund</option>
              <option value="EXCHANGE">Exchange</option>
            </select>
          </label>
          {order.items.map((item) => (
            <ReturnOrderItem
              key={item.id}
              item={item}
              selection={items[item.id]}
              exchange={exchange}
              onChange={(selection) =>
                setItems((previous) => {
                  const next = { ...previous };
                  if (selection) next[item.id] = selection;
                  else delete next[item.id];
                  return next;
                })
              }
            />
          ))}
        </section>
        <section className={panel}>
          <h2 className="font-serif text-2xl">Reason & evidence</h2>
          <label className="grid max-w-sm gap-1 text-sm">
            Reason for return
            <select
              className={input}
              name="reasonCategory"
              defaultValue=""
              required
            >
              <option value="" disabled>
                Select a reason
              </option>
              <option value="DEFECTIVE">Defective or damaged</option>
              <option value="WRONG_SIZE">Wrong size</option>
              <option value="NOT_AS_DESCRIBED">
                Different from the description
              </option>
              <option value="OTHER">Other</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            Additional details (optional)
            <textarea
              name="customerNote"
              rows={3}
              maxLength={1000}
              className={input}
            />
          </label>
          <label className="grid gap-2 border border-dashed border-neutral-300 bg-neutral-50 p-4 text-sm">
            <span className="flex items-center gap-2 font-medium">
              <Upload size={16} aria-hidden="true" /> Add proof photos
            </span>
            <span className="text-neutral-600">
              JPEG, PNG or WebP. Up to 3 photos and 2 MB total.
            </span>
            <input
              type="file"
              accept={evidenceTypes.join(',')}
              multiple
              onChange={(event) => {
                const next = [
                  ...files,
                  ...Array.from(event.target.files ?? []),
                ];
                const error = validateEvidence(next);
                setEvidenceError(error ?? '');
                if (!error) setFiles(next);
                event.target.value = '';
              }}
            />
          </label>
          {evidenceError && (
            <p role="alert" className="text-sm text-error">
              {evidenceError}
            </p>
          )}
          {files.length > 0 && (
            <ul className="space-y-2 text-sm">
              {files.map((file, index) => (
                <li
                  key={`${file.name}-${index}`}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="break-all">{file.name}</span>
                  <button
                    type="button"
                    className="underline underline-offset-4"
                    onClick={() => {
                      setFiles(
                        files.filter((_, position) => position !== index),
                      );
                      setEvidenceError('');
                    }}
                  >
                    Remove<span className="sr-only"> {file.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className={panel}>
          <h2 className="font-serif text-2xl">Refund details</h2>
          {exchange && (
            <p className="text-sm text-neutral-600">
              Enter bank details if your replacement costs less than your
              original item.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">
              Bank name
              <input
                className={input}
                name="bankName"
                maxLength={100}
                required={!exchange}
              />
            </label>
            <label className="grid gap-1 text-sm">
              Account number
              <input
                className={input}
                name="bankAccountNumber"
                maxLength={50}
                inputMode="numeric"
                required={!exchange}
              />
            </label>
            <label className="grid gap-1 text-sm">
              Account holder
              <input
                className={input}
                name="bankAccountHolder"
                maxLength={100}
                required={!exchange}
              />
            </label>
          </div>
        </section>
        {(validation || request.isError) && (
          <p role="alert" className="text-sm text-error">
            {validation || request.error?.message}
          </p>
        )}
        <button
          type="submit"
          className="bg-neutral-900 px-5 py-3 text-sm tracking-widest text-white uppercase disabled:opacity-50"
        >
          {request.isPending ? 'Submitting…' : 'Submit request'}
        </button>
      </fieldset>
    </form>
  );
}
