import assert from 'node:assert/strict';
import test, { afterEach, beforeEach } from 'node:test';
import {
  availablePaymentChoice,
  getPaymentPhase,
  getPaymentView,
  parsePaymentChoice,
  paymentChoiceStorage,
  shouldRequestQr,
} from '../src/features/order/utils/paymentChoice.ts';

const KEY = 'last_payment_choice';
let items;

function useStorage(sessionStorage) {
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { sessionStorage },
  });
}

beforeEach(() => {
  items = new Map();
  useStorage({
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, String(value)),
  });
});
afterEach(() => {
  delete globalThis.window;
});

test('keeps the choice of an order across a reload', () => {
  assert.equal(paymentChoiceStorage.save('order-a', 'cod'), true);
  assert.deepEqual(paymentChoiceStorage.read('order-a'), {
    choice: 'cod',
    qrRequested: false,
  });
  paymentChoiceStorage.save('order-a', 'qr');
  assert.equal(paymentChoiceStorage.read('order-a').choice, 'qr');
});

test('ignores the choice of another order', () => {
  paymentChoiceStorage.save('order-a', 'qr');
  assert.equal(paymentChoiceStorage.read('order-b'), null);
  assert.equal(paymentChoiceStorage.claimQrRequest('order-b'), false);
  assert.equal(paymentChoiceStorage.read('order-a').qrRequested, false);
});

test('ignores missing, corrupted or unknown data', () => {
  assert.equal(paymentChoiceStorage.read('order-a'), null);
  for (const raw of [
    '',
    '{broken',
    'null',
    '"qr"',
    '[]',
    '{"orderId":"order-a"}',
    '{"orderId":"order-a","choice":"card"}',
    '{"choice":"qr"}',
  ]) {
    items.set(KEY, raw);
    assert.equal(paymentChoiceStorage.read('order-a'), null, raw);
  }
  assert.equal(parsePaymentChoice('qr'), 'qr');
  assert.equal(parsePaymentChoice('card'), null);
  assert.equal(parsePaymentChoice(undefined), null);
});

test('claims the automatic QR request once, also after a reload', () => {
  paymentChoiceStorage.save('order-a', 'qr');
  assert.equal(paymentChoiceStorage.claimQrRequest('order-a'), true);
  assert.equal(paymentChoiceStorage.claimQrRequest('order-a'), false);
  assert.deepEqual(paymentChoiceStorage.read('order-a'), {
    choice: 'qr',
    qrRequested: true,
  });
});

test('never claims a QR request for COD, no choice or an unclear record', () => {
  assert.equal(paymentChoiceStorage.claimQrRequest('order-a'), false);
  paymentChoiceStorage.save('order-a', 'cod');
  assert.equal(paymentChoiceStorage.claimQrRequest('order-a'), false);
  items.set(KEY, '{"orderId":"order-a","choice":"qr"}');
  assert.equal(paymentChoiceStorage.claimQrRequest('order-a'), false);
});

test('does not claim or throw when the browser blocks storage', () => {
  useStorage({
    getItem: () => '{"orderId":"order-a","choice":"qr","qrRequested":false}',
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
  });
  assert.equal(paymentChoiceStorage.save('order-a', 'qr'), false);
  assert.equal(paymentChoiceStorage.claimQrRequest('order-a'), false);

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      get sessionStorage() {
        throw new Error('SecurityError');
      },
    },
  });
  assert.equal(paymentChoiceStorage.read('order-a'), null);
  assert.equal(paymentChoiceStorage.save('order-a', 'cod'), false);
});

test('offers QR only while SePay is on', () => {
  assert.equal(availablePaymentChoice('qr', true), 'qr');
  assert.equal(availablePaymentChoice('cod', true), 'cod');
  assert.equal(availablePaymentChoice('qr', false), 'cod');
  assert.equal(availablePaymentChoice('qr', undefined), 'cod');
});

const order = { orderCode: 'ORD-A', pricing: { grandTotal: 249000 } };
const open = {
  orderCode: 'ORD-A',
  amount: 249000,
  orderStatus: 'PENDING',
  paymentStatus: 'UNPAID',
};
const phaseOf = (overrides) =>
  getPaymentPhase({
    status: open,
    order,
    isLoading: false,
    isError: false,
    sepayEnabled: true,
    remainingMs: 1000,
    ...overrides,
  });

test('reads the payment phase from the server status', () => {
  assert.equal(phaseOf({}), 'pending');
  assert.equal(phaseOf({ remainingMs: 0 }), 'expired');
  assert.equal(phaseOf({ status: undefined, isLoading: true }), 'loading');
  assert.equal(phaseOf({ status: undefined }), 'unknown');
  assert.equal(phaseOf({ isError: true }), 'unknown');
  assert.equal(phaseOf({ sepayEnabled: false }), 'unknown');
  assert.equal(phaseOf({ sepayEnabled: undefined }), 'unknown');
  assert.equal(phaseOf({ status: { ...open, amount: 1 } }), 'unknown');
  assert.equal(
    phaseOf({ status: { ...open, orderStatus: 'CONFIRMED' } }),
    'unknown',
  );
});

test('a known payment or cancellation wins over loading, errors and expiry', () => {
  const noise = { isLoading: true, isError: true, remainingMs: 0 };
  assert.equal(
    phaseOf({ ...noise, status: { ...open, paymentStatus: 'PAID' } }),
    'paid',
  );
  assert.equal(
    phaseOf({ ...noise, status: { ...open, orderStatus: 'CANCELLED' } }),
    'cancelled',
  );
  assert.equal(
    phaseOf({
      status: { ...open, orderCode: 'ORD-B', paymentStatus: 'PAID' },
    }),
    'unknown',
  );
});

const PHASES = [
  'pending',
  'loading',
  'unknown',
  'paid',
  'expired',
  'cancelled',
];
const viewsOf = (input) =>
  Object.fromEntries(
    PHASES.map((phase) => [
      phase,
      getPaymentView({
        qrRequested: false,
        sepayEnabled: true,
        ...input,
        phase,
      }),
    ]),
  );
const allSepay = Object.fromEntries(PHASES.map((phase) => [phase, 'sepay']));

test('COD offers the switch only while payment is open and never expires', () => {
  assert.deepEqual(viewsOf({ choice: 'cod' }), {
    pending: 'cod-switch',
    loading: 'cod',
    unknown: 'cod',
    expired: 'cod',
    paid: 'sepay',
    cancelled: 'sepay',
  });
});

test('QR and a missing choice show the SePay panel in every phase', () => {
  assert.deepEqual(viewsOf({ choice: 'qr' }), allSepay);
  assert.deepEqual(viewsOf({ choice: null }), allSepay);
});

test('with SePay off every order is COD unless a QR code was requested', () => {
  for (const choice of ['cod', 'qr', null]) {
    const views = viewsOf({ choice, sepayEnabled: false });
    assert.equal(views.unknown, 'cod');
    assert.equal(views.paid, 'sepay');
    assert.equal(views.cancelled, 'sepay');
  }
  assert.equal(
    viewsOf({ choice: 'qr', sepayEnabled: false, qrRequested: true }).unknown,
    'sepay',
  );
});

test('requests the QR code by itself only for QR while payment is open', () => {
  for (const phase of PHASES) {
    assert.equal(shouldRequestQr('qr', phase), phase === 'pending', phase);
    assert.equal(shouldRequestQr('cod', phase), false);
    assert.equal(shouldRequestQr(null, phase), false);
  }
});
