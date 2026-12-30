import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import {
  formatAdminVND,
  shouldShowOrderTransitionBanner,
} from '../src/features/adminOrder/utils/adminOrderFormatters.ts';
import {
  ORDER_STATUS_OPTIONS,
  getOrderStatusBadgeClass,
} from '../src/features/adminOrder/types/adminOrderType.ts';
import {
  buildAdminOrderQueryParams,
  buildLocalDateRangeIso,
} from '../src/features/adminOrder/utils/adminOrderQuery.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';
import { adminOrderService } from '../src/features/adminOrder/services/adminOrderService.ts';
import { staffAxios } from '../src/features/staffAuth/services/staffAxios.ts';

function createMockClient(adapter) {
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

test('buildAdminOrderQueryParams trims inputs and omits empty or ALL status values', () => {
  assert.deepEqual(
    buildAdminOrderQueryParams({
      orderCode: '  ORD-20261108-0001  ',
      status: 'ALL',
      paymentStatus: '   ',
      fromDate: '',
      page: 0,
      size: 20,
    }),
    {
      orderCode: 'ORD-20261108-0001',
      page: 0,
      size: 20,
    },
  );

  assert.deepEqual(
    buildAdminOrderQueryParams({
      orderCode: 'ORD-01',
      status: 'delivered',
      paymentStatus: 'paid',
      fromDate: '2026-11-01T00:00:00.000Z',
      toDate: '2026-11-30T23:59:59.999Z',
      page: 1,
      size: 10,
    }),
    {
      orderCode: 'ORD-01',
      status: 'DELIVERED',
      paymentStatus: 'PAID',
      fromDate: '2026-11-01T00:00:00.000Z',
      toDate: '2026-11-30T23:59:59.999Z',
      page: 1,
      size: 10,
    },
  );
});

test('buildLocalDateRangeIso builds start/end local boundaries and detects inverted ranges', () => {
  const invalid = buildLocalDateRangeIso('2026-12-10', '2026-12-01');
  assert.equal(invalid.invalidRange, true);
  assert.equal(invalid.fromDate, undefined);
  assert.equal(invalid.toDate, undefined);

  const valid = buildLocalDateRangeIso('2026-12-01', '2026-12-10');
  assert.equal(valid.invalidRange, false);
  assert.ok(valid.fromDate);
  assert.ok(valid.toDate);
  assert.ok(valid.fromDate < valid.toDate);
});

test('formatAdminVND formats Vietnamese currency consistently', () => {
  const formatted = formatAdminVND(628000);
  assert.ok(formatted.includes('628.000'));
});

test('admin order HTTP contracts cover list filters, full detail payload, 403 RBAC, and 404 errors', async () => {
  const orderId = 'e0000001-0000-0000-0000-000000000002';

  const client = createMockClient(async (config) => {
    if (config.url === '/v1/admin/orders') {
      assert.equal(config.params?.orderCode, 'ORD-20261101-0002');
      assert.equal(config.params?.status, 'DELIVERED');

      return jsonResponse(config, {
        success: true,
        data: {
          items: [
            {
              id: orderId,
              orderCode: 'ORD-20261101-0002',
              customerId: 'c0000001-0000-0000-0000-000000000001',
              guestEmail: null,
              recipientName: 'Nguyễn Văn A',
              recipientPhone: '0901234567',
              status: { id: 5, code: 'DELIVERED', name: 'Đã giao hàng' },
              paymentStatus: { id: 2, code: 'PAID', name: 'Đã thanh toán' },
              grandTotal: 259000,
              totalItems: 1,
              placedAt: '2026-11-01T10:00:00Z',
            },
          ],
          page: 0,
          size: 20,
          totalElements: 1,
          totalPages: 1,
          first: true,
          last: true,
        },
        error: null,
      });
    }

    if (config.url === `/v1/admin/orders/${orderId}`) {
      return jsonResponse(config, {
        success: true,
        data: {
          id: orderId,
          orderCode: 'ORD-20261101-0002',
          customerId: 'c0000001-0000-0000-0000-000000000001',
          guestEmail: null,
          guestPhone: null,
          status: { id: 5, code: 'DELIVERED', name: 'Đã giao hàng' },
          paymentStatus: { id: 2, code: 'PAID', name: 'Đã thanh toán' },
          recipient: {
            name: 'Nguyễn Văn A',
            phone: '0901234567',
            address: '123 Nguyễn Huệ, TP.HCM',
            note: null,
          },
          pricing: {
            subtotal: 249000,
            discountTotal: 20000,
            shippingFee: 30000,
            grandTotal: 259000,
            couponCode: 'WELCOME20',
          },
          placedAt: '2026-11-01T10:00:00Z',
          cancelledAt: null,
          cancelReason: null,
          createdAt: '2026-11-01T10:00:00Z',
          updatedAt: '2026-11-04T10:00:00Z',
          items: [
            {
              id: 'item-1',
              variantId: 'var-1',
              productName: 'Áo Polo Basic Trơn',
              sku: 'POLO-BASIC-M',
              attributesSummary: 'Màu: Xám | Size: M',
              imageUrl: null,
              unitPrice: 249000,
              quantity: 1,
              lineTotal: 249000,
            },
          ],
          payments: [
            {
              id: 'pay-1',
              methodCode: 'VNPAY_QR',
              methodName: 'Quét mã VNPAY / VietQR',
              provider: 'VNPAY',
              providerTxnId: 'TXN_VNPAY_20261101_0002',
              amount: 259000,
              statusCode: 'SUCCESS',
              statusName: 'Thanh toán thành công',
              expiresAt: null,
              paidAt: '2026-11-01T10:05:00Z',
              createdAt: '2026-11-01T10:00:00Z',
            },
          ],
          refunds: [],
          statusHistory: [
            {
              id: 'hist-1',
              fromStatus: null,
              toStatus: { id: 1, code: 'PENDING', name: 'Chờ xử lý' },
              changedByStaffId: null,
              note: 'Khách hàng đặt đơn hàng mới',
              createdAt: '2026-11-01T10:00:00Z',
            },
          ],
        },
        error: null,
      });
    }

    if (config.url === '/v1/admin/orders/forbidden-test') {
      return jsonResponse(
        config,
        {
          success: false,
          data: null,
          error: {
            status: 403,
            code: 'ACCESS_DENIED',
            message: 'Missing required permission order:read',
            timestamp: '2026-12-10T00:00:00Z',
            path: config.url,
            fieldErrors: [],
          },
        },
        403,
      );
    }

    return jsonResponse(
      config,
      {
        success: false,
        data: null,
        error: {
          status: 404,
          code: 'ORDER_NOT_FOUND',
          message: 'Order not found',
          timestamp: '2026-12-10T00:00:00Z',
          path: config.url,
          fieldErrors: [],
        },
      },
      404,
    );
  });

  const listRes = await client.get('/v1/admin/orders', {
    params: buildAdminOrderQueryParams({
      orderCode: 'ORD-20261101-0002',
      status: 'DELIVERED',
    }),
  });
  assert.equal(listRes.data.data.items.length, 1);
  assert.equal(listRes.data.data.items[0].totalItems, 1);

  const detailRes = await client.get(`/v1/admin/orders/${orderId}`);
  assert.equal(detailRes.data.data.items.length, 1);
  assert.equal(
    detailRes.data.data.payments[0].providerTxnId,
    'TXN_VNPAY_20261101_0002',
  );
  assert.equal(detailRes.data.data.statusHistory.length, 1);

  await assert.rejects(
    () => client.get('/v1/admin/orders/forbidden-test'),
    (err) => {
      assert.ok(err instanceof ApiRequestError);
      assert.equal(err.code, 'ACCESS_DENIED');
      assert.equal(err.status, 403);
      return true;
    },
  );

  await assert.rejects(
    () => client.get('/v1/admin/orders/00000000-0000-0000-0000-000000000000'),
    (err) => {
      assert.ok(err instanceof ApiRequestError);
      assert.equal(err.code, 'ORDER_NOT_FOUND');
      return true;
    },
  );
});

test('ORDER_STATUS_OPTIONS and getOrderStatusBadgeClass support COMPLETED status (US-49)', () => {
  assert.ok(
    ORDER_STATUS_OPTIONS.some(
      (opt) => opt.code === 'COMPLETED' && opt.label === 'Hoàn tất',
    ),
  );
  assert.equal(
    getOrderStatusBadgeClass('COMPLETED'),
    getOrderStatusBadgeClass('DELIVERED'),
  );
});

test('transitionOrder sends the reason only when an order is cancelled', async (t) => {
  const adapter = staffAxios.defaults.adapter;
  t.after(() => {
    staffAxios.defaults.adapter = adapter;
  });
  const requests = [];
  staffAxios.defaults.adapter = async (config) => {
    requests.push([config.method, config.url, config.data]);
    return jsonResponse(config, { success: true, data: { id: 'order-1' } });
  };

  await adminOrderService.transitionOrder({
    orderId: 'order-1',
    action: 'cancel',
    reason: 'Hết hàng',
  });
  await adminOrderService.transitionOrder({
    orderId: 'order-1',
    action: 'confirm',
  });
  await adminOrderService.transitionOrder({
    orderId: 'order-1',
    action: 'complete-refund',
    transactionRef: 'FT123',
  });

  assert.deepEqual(requests, [
    ['post', '/v1/admin/orders/order-1/cancel', '{"reason":"Hết hàng"}'],
    ['post', '/v1/admin/orders/order-1/confirm', undefined],
    [
      'post',
      '/v1/admin/orders/order-1/complete-refund',
      '{"transactionRef":"FT123"}',
    ],
  ]);
});

test('BUG-08: shouldShowOrderTransitionBanner clears stale banner when status advances or order changes', () => {
  assert.equal(
    shouldShowOrderTransitionBanner({
      isSuccess: true,
      mutatedOrderId: 'order-1',
      mutatedAction: 'start-packing',
      currentOrderId: 'order-1',
      currentStatusCode: 'PACKING',
    }),
    true,
  );
  assert.equal(
    shouldShowOrderTransitionBanner({
      isSuccess: true,
      mutatedOrderId: 'order-1',
      mutatedAction: 'start-packing',
      currentOrderId: 'order-1',
      currentStatusCode: 'SHIPPING',
    }),
    false,
  );
  assert.equal(
    shouldShowOrderTransitionBanner({
      isSuccess: true,
      mutatedOrderId: 'order-1',
      mutatedAction: 'start-packing',
      currentOrderId: 'order-1',
      currentStatusCode: 'DELIVERED',
    }),
    false,
  );
  assert.equal(
    shouldShowOrderTransitionBanner({
      isSuccess: true,
      mutatedOrderId: 'order-1',
      mutatedAction: 'start-packing',
      currentOrderId: 'order-2',
      currentStatusCode: 'PACKING',
    }),
    false,
  );
  assert.equal(
    shouldShowOrderTransitionBanner({
      isSuccess: false,
      mutatedOrderId: 'order-1',
      mutatedAction: 'confirm',
      currentOrderId: 'order-1',
      currentStatusCode: 'CONFIRMED',
    }),
    false,
  );
});
