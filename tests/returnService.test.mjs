import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import {
  computeEstimatedRefundAmount,
  computeExchangeFinancialEstimate,
  isReturnEvidenceUrl,
  validateReturnForm,
} from '../src/features/returns/utils/returnValidation.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';

function createClient(adapter) {
  const client = axios.create({ adapter, baseURL: '/api' });
  setupResponseInterceptor(client);
  return client;
}

function jsonResponse(config, data, status = 200) {
  return {
    config,
    data,
    status,
    statusText: 'OK',
    headers: {},
  };
}

const VALID_UUID_1 = '11111111-1111-4111-8111-111111111111';
const VALID_UUID_2 = '22222222-2222-4222-8222-222222222222';

test('validateReturnForm accepts image files and existing links together', () => {
  const uploaded = 'data:image/png;base64,iVBORw0KGgo=';
  const validation = validateReturnForm({
    orderId: VALID_UUID_1,
    type: 'REFUND',
    reasonCategory: 'DEFECTIVE',
    items: [{ orderItemId: 'item-1', quantity: 1, maxQuantity: 1 }],
    imageUrls: [uploaded, 'https://example.com/proof.jpg'],
    bankName: 'Vietcombank',
    bankAccountNumber: '0123456789',
    bankAccountHolder: 'NGUYEN VAN A',
  });

  assert.equal(validation.valid, true);
  assert.deepEqual(validation.cleanedImageUrls, [
    uploaded,
    'https://example.com/proof.jpg',
  ]);
  assert.equal(
    isReturnEvidenceUrl('data:image/svg+xml;base64,PHN2Zz4='),
    false,
  );
  assert.equal(isReturnEvidenceUrl('blob:http://localhost/image'), false);
});

test('validateReturnForm enforces bank details for REFUND and proof image URLs', () => {
  const invalid = validateReturnForm({
    orderId: VALID_UUID_1,
    type: 'REFUND',
    reasonCategory: 'DEFECTIVE',
    items: [
      {
        orderItemId: 'item-1',
        quantity: 1,
        maxQuantity: 2,
        itemCondition: 'DEFECTIVE',
      },
    ],
    imageUrls: ['not-a-url'],
    bankName: '',
    bankAccountNumber: '',
    bankAccountHolder: '',
  });

  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.imageUrls);
  assert.ok(invalid.errors.bankName);
  assert.ok(invalid.errors.bankAccountNumber);
  assert.ok(invalid.errors.bankAccountHolder);

  const valid = validateReturnForm({
    orderId: VALID_UUID_1,
    type: 'REFUND',
    reasonCategory: 'DEFECTIVE',
    items: [
      {
        orderItemId: 'item-1',
        quantity: 2,
        maxQuantity: 2,
        itemCondition: 'INTACT',
      },
    ],
    imageUrls: [' https://example.com/proof-1.jpg ', ''],
    bankName: 'Vietcombank',
    bankAccountNumber: '0123456789',
    bankAccountHolder: 'NGUYEN VAN A',
  });

  assert.equal(valid.valid, true);
  assert.deepEqual(valid.cleanedImageUrls, ['https://example.com/proof-1.jpg']);
});

test('validateReturnForm and computeExchangeFinancialEstimate handle EXCHANGE variants, surcharges, and refund diffs', () => {
  const surchargeEstimate = computeExchangeFinancialEstimate([
    { quantity: 2, originalUnitPrice: 300000, exchangeUnitPrice: 450000 },
  ]);
  assert.deepEqual(surchargeEstimate, {
    knownPricesForAllItems: true,
    refundAmount: 0,
    surchargeAmount: 300000,
  });

  // Higher-priced exchange item should NOT require bank info
  const validExchangeSurcharge = validateReturnForm({
    orderId: VALID_UUID_1,
    type: 'EXCHANGE',
    reasonCategory: 'WRONG_SIZE',
    items: [
      {
        orderItemId: 'item-1',
        originalVariantId: VALID_UUID_1,
        quantity: 1,
        maxQuantity: 1,
        exchangeVariantId: VALID_UUID_2,
        originalUnitPrice: 300000,
        exchangeUnitPrice: 450000,
      },
    ],
    imageUrls: ['https://example.com/proof.jpg'],
    bankName: '',
    bankAccountNumber: '',
    bankAccountHolder: '',
  });
  assert.equal(validExchangeSurcharge.valid, true);

  // Lower-priced exchange item MUST require bank info for price-difference refund
  const missingBankOnRefundDiff = validateReturnForm({
    orderId: VALID_UUID_1,
    type: 'EXCHANGE',
    reasonCategory: 'WRONG_SIZE',
    items: [
      {
        orderItemId: 'item-1',
        originalVariantId: VALID_UUID_1,
        quantity: 1,
        maxQuantity: 1,
        exchangeVariantId: VALID_UUID_2,
        originalUnitPrice: 500000,
        exchangeUnitPrice: 350000,
      },
    ],
    imageUrls: ['https://example.com/proof.jpg'],
    bankName: '',
    bankAccountNumber: '',
    bankAccountHolder: '',
  });
  assert.equal(missingBankOnRefundDiff.valid, false);
  assert.ok(missingBankOnRefundDiff.errors.bankName);

  // Same variant ID as original must fail
  const sameVariant = validateReturnForm({
    orderId: VALID_UUID_1,
    type: 'EXCHANGE',
    reasonCategory: 'WRONG_SIZE',
    items: [
      {
        orderItemId: 'item-1',
        originalVariantId: VALID_UUID_1,
        quantity: 1,
        maxQuantity: 1,
        exchangeVariantId: VALID_UUID_1,
      },
    ],
    imageUrls: ['https://example.com/proof.jpg'],
    bankName: '',
    bankAccountNumber: '',
    bankAccountHolder: '',
  });
  assert.equal(sameVariant.valid, false);
  assert.ok(sameVariant.errors.exchangeVariantErrors?.['item-1']);
});

test('returns HTTP contracts cover create, list, detail, and business rule errors', async () => {
  const client = createClient(async (config) => {
    if (
      config.method?.toUpperCase() === 'POST' &&
      config.url === '/v1/returns'
    ) {
      return jsonResponse(
        config,
        {
          success: true,
          data: {
            id: 'ret-1',
            orderId: VALID_UUID_1,
            orderCode: 'ORD-2026-001',
            customerId: 'cust-1',
            type: 'REFUND',
            status: 'REQUESTED',
            reasonCategory: 'DEFECTIVE',
            customerNote: 'Rách đường may',
            refundAmount: 299000,
            surchargeAmount: 0,
            refundMethod: 'BANK_TRANSFER',
            refundStatus: 'UNPAID',
            bankName: 'Vietcombank',
            bankAccountNumber: '0123456789',
            bankAccountHolder: 'NGUYEN VAN A',
            staffNote: null,
            items: [],
            imageUrls: ['https://example.com/proof.jpg'],
            createdAt: '2026-12-09T12:00:00Z',
            updatedAt: '2026-12-09T12:00:00Z',
          },
          error: null,
        },
        201,
      );
    }

    if (config.url === '/v1/returns') {
      return jsonResponse(config, {
        success: true,
        data: [
          {
            id: 'ret-1',
            orderId: VALID_UUID_1,
            orderCode: 'ORD-2026-001',
            type: 'REFUND',
            status: 'REQUESTED',
            reasonCategory: 'DEFECTIVE',
            refundAmount: 299000,
            surchargeAmount: 0,
            totalItems: 1,
            createdAt: '2026-12-09T12:00:00Z',
          },
        ],
        error: null,
      });
    }

    if (config.url === '/v1/returns/ret-1') {
      return jsonResponse(config, {
        success: true,
        data: { id: 'ret-1', status: 'REQUESTED' },
        error: null,
      });
    }

    return jsonResponse(
      config,
      {
        success: false,
        data: null,
        error: {
          status: 400,
          code: 'RETURN_WINDOW_EXPIRED',
          message: 'Return window of 14 days has expired',
          timestamp: '2026-12-09T12:00:00Z',
          path: config.url,
          fieldErrors: [],
        },
      },
      400,
    );
  });

  const created = await client.post('/v1/returns', {
    orderId: VALID_UUID_1,
    type: 'REFUND',
    reasonCategory: 'DEFECTIVE',
    items: [{ orderItemId: 'item-1', quantity: 1 }],
    imageUrls: ['https://example.com/proof.jpg'],
    bankName: 'Vietcombank',
    bankAccountNumber: '0123456789',
    bankAccountHolder: 'NGUYEN VAN A',
  });
  assert.equal(created.data.data.status, 'REQUESTED');

  const list = await client.get('/v1/returns');
  assert.equal(list.data.data[0].orderCode, 'ORD-2026-001');

  const detail = await client.get('/v1/returns/ret-1');
  assert.equal(detail.data.data.id, 'ret-1');

  await assert.rejects(
    () => client.post('/v1/returns/expired-check', {}),
    (err) => {
      assert.ok(err instanceof ApiRequestError);
      assert.equal(err.code, 'RETURN_WINDOW_EXPIRED');
      return true;
    },
  );
});

test('BUG-04: computeEstimatedRefundAmount deducts proportional order discount and caps final rounding', () => {
  // No discount -> gross price
  assert.equal(
    computeEstimatedRefundAmount(
      [{ unitPrice: 290000, quantity: 1 }],
      { subtotal: 290000, discountTotal: 0 },
      { isReturningAllRemainingItems: true },
    ),
    290000,
  );

  // Single item with MUADONG10 10% -> 261,000
  assert.equal(
    computeEstimatedRefundAmount(
      [{ unitPrice: 290000, quantity: 1 }],
      { subtotal: 290000, discountTotal: 29000 },
      { isReturningAllRemainingItems: true },
    ),
    261000,
  );

  // Partial return on multi-item discounted order -> 261,000
  assert.equal(
    computeEstimatedRefundAmount(
      [{ unitPrice: 290000, quantity: 1 }],
      { subtotal: 640000, discountTotal: 64000 },
      { isReturningAllRemainingItems: false },
    ),
    261000,
  );

  // Sequential rounding cap: 3 x 100,000, discount 10,000 -> 96,667 + 96,667 + 96,666 = 290,000
  const first = computeEstimatedRefundAmount(
    [{ unitPrice: 100000, quantity: 1 }],
    { subtotal: 300000, discountTotal: 10000 },
    { isReturningAllRemainingItems: false, previousRefundAllocated: 0 },
  );
  const second = computeEstimatedRefundAmount(
    [{ unitPrice: 100000, quantity: 1 }],
    { subtotal: 300000, discountTotal: 10000 },
    { isReturningAllRemainingItems: false, previousRefundAllocated: first },
  );
  const third = computeEstimatedRefundAmount(
    [{ unitPrice: 100000, quantity: 1 }],
    { subtotal: 300000, discountTotal: 10000 },
    {
      isReturningAllRemainingItems: true,
      previousRefundAllocated: first + second,
    },
  );
  assert.equal(first, 96667);
  assert.equal(second, 96667);
  assert.equal(third, 96666);
  assert.equal(first + second + third, 290000);
});
