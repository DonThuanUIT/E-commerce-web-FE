import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import {
  matchesOrder,
  shouldPollPayment,
} from '../src/features/order/utils/sepayStatus.ts';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import {
  canRequestOrderReturn,
  validateCancelReason,
  validatePlaceOrderPayload,
} from '../src/features/order/utils/orderValidation.ts';
import {
  getShipmentStatusLabel,
  getShipmentStepIndex,
  isSafeExternalUrl,
  isTerminalNegativeShipmentStatus,
  normalizeShipmentStatusCode,
  sortTrackingEventsDesc,
} from '../src/features/order/utils/shipmentStatus.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';

test('SePay results must match both the invoice and the amount', () => {
  const order = { orderCode: 'ORD-A', pricing: { grandTotal: 249000 } };
  const result = {
    orderCode: 'ORD-A',
    amount: 249000,
    paymentStatus: 'PAID',
    orderStatus: 'CONFIRMED',
  };
  assert.equal(matchesOrder(result, order), true);
  assert.equal(matchesOrder({ ...result, orderCode: 'ORD-B' }, order), false);
  assert.equal(matchesOrder({ ...result, amount: 1 }, order), false);
  assert.equal(matchesOrder(null, order), false);
});

test('only poll pending unpaid orders during the short IPN grace period', () => {
  const status = { orderStatus: 'PENDING', paymentStatus: 'UNPAID' };
  const expiry = new Date(0).toISOString();
  assert.equal(shouldPollPayment(status, expiry, -1), true);
  assert.equal(shouldPollPayment(status, expiry, 59000), true);
  assert.equal(shouldPollPayment(status, expiry, 60000), false);
  assert.equal(
    shouldPollPayment({ ...status, paymentStatus: 'PAID' }, expiry, 1),
    false,
  );
  assert.equal(
    shouldPollPayment({ ...status, orderStatus: 'CANCELLED' }, expiry, 1),
    false,
  );
});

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

test('validatePlaceOrderPayload enforces guestEmail for guests and allows omitting it when authenticated', () => {
  const basePayload = {
    recipientName: 'Nguyễn Văn A',
    phone: '0901234567',
    address: '123 Lê Lợi, Quận 1, TP. Hồ Chí Minh',
    note: 'Giao giờ hành chính',
    guestEmail: '',
  };

  const guestErrors = validatePlaceOrderPayload(basePayload, false);
  assert.ok(guestErrors.guestEmail);
  assert.equal(guestErrors.recipientName, undefined);

  const authErrors = validatePlaceOrderPayload(basePayload, true);
  assert.deepEqual(authErrors, {});

  const invalidGuest = validatePlaceOrderPayload(
    {
      recipientName: ' ',
      phone: '123',
      address: '',
      guestEmail: 'not-an-email',
    },
    false,
  );
  assert.ok(invalidGuest.recipientName);
  assert.ok(invalidGuest.phone);
  assert.ok(invalidGuest.address);
  assert.ok(invalidGuest.guestEmail);
});

test('validateCancelReason rejects blank and oversized reasons', () => {
  assert.ok(validateCancelReason('   '));
  assert.ok(validateCancelReason('x'.repeat(501)));
  assert.equal(validateCancelReason('Muốn đổi sang màu khác'), null);
});

test('canRequestOrderReturn allows only DELIVERED orders and blocks COMPLETED orders (US-49)', () => {
  assert.equal(canRequestOrderReturn('DELIVERED'), true);
  assert.equal(canRequestOrderReturn(' delivered '), true);
  assert.equal(canRequestOrderReturn('COMPLETED'), false);
  assert.equal(canRequestOrderReturn('PENDING'), false);
  assert.equal(canRequestOrderReturn('CANCELLED'), false);
  assert.equal(canRequestOrderReturn(null), false);
});

test('order and shipment tracking HTTP contracts match backend endpoints', async () => {
  const requests = [];
  const client = createClient(async (config) => {
    requests.push({
      method: config.method?.toUpperCase(),
      url: config.url,
      guestHeader: config.headers?.['X-Guest-Cart-Token'],
    });

    if (
      config.method?.toUpperCase() === 'POST' &&
      config.url === '/v1/orders'
    ) {
      return jsonResponse(
        config,
        {
          success: true,
          data: {
            order: {
              id: 'ord-1',
              orderCode: 'ORD-20261209-001',
              status: { id: 1, code: 'PENDING', name: 'Chờ xử lý' },
              paymentStatus: { id: 1, code: 'UNPAID', name: 'Chưa thanh toán' },
              recipient: {
                name: 'Nguyễn Văn A',
                phone: '0901234567',
                address: '123 Lê Lợi',
                note: null,
              },
              pricing: {
                subtotal: 299000,
                discountTotal: 0,
                shippingFee: 30000,
                grandTotal: 329000,
                couponCode: null,
              },
              placedAt: '2026-12-09T12:00:00Z',
              cancelledAt: null,
              cancelReason: null,
              items: [],
            },
            reservationExpiresAt: '2026-12-09T12:15:00Z',
          },
          error: null,
        },
        201,
      );
    }

    if (config.url === '/v1/orders') {
      return jsonResponse(config, {
        success: true,
        data: [],
        error: null,
      });
    }

    if (config.url === '/v1/orders/ord-1/cancel') {
      return jsonResponse(config, {
        success: true,
        data: {
          id: 'ord-1',
          orderCode: 'ORD-20261209-001',
          status: { id: 7, code: 'CANCELLED', name: 'Đã huỷ' },
          cancelReason: 'Thay đổi địa chỉ',
        },
        error: null,
      });
    }

    if (config.url === '/v1/shipments/track/GHN-2026-0001') {
      return jsonResponse(config, {
        success: true,
        data: {
          shipment: {
            id: 'ship-1',
            orderId: 'ord-1',
            carrierId: 'car-1',
            carrierName: 'Giao Hàng Nhanh',
            carrierCode: 'GHN',
            trackingCode: 'GHN-2026-0001',
            status: 7,
            statusName: 'IN_TRANSIT',
            shippingFeeActual: 30000,
            packedBy: null,
            packedAt: '2026-12-09T09:00:00Z',
            shippedAt: '2026-12-09T10:00:00Z',
            deliveredAt: null,
            trackingUrl: null,
            createdAt: '2026-12-09T09:00:00Z',
            updatedAt: '2026-12-09T10:00:00Z',
          },
          events: [
            {
              id: 'ev-1',
              shipmentId: 'ship-1',
              status: 7,
              statusName: 'IN_TRANSIT',
              location: 'Kho phân loại TP.HCM',
              description: 'Kiện hàng đang trung chuyển',
              occurredAt: '2026-12-09T10:00:00Z',
              createdAt: '2026-12-09T10:00:00Z',
            },
          ],
        },
        error: null,
      });
    }

    if (config.url === '/v1/orders/ord-1/tracking') {
      return jsonResponse(config, {
        success: true,
        data: {
          shipment: {
            id: 'ship-1',
            orderId: 'ord-1',
            carrierId: 'car-1',
            carrierName: 'Giao Hàng Nhanh',
            carrierCode: 'GHN',
            trackingCode: 'GHN-20261101-0002',
            status: 4,
            statusName: 'DELIVERED',
            shippingFeeActual: 30000,
            packedBy: null,
            packedAt: '2026-12-09T09:00:00Z',
            shippedAt: '2026-12-10T09:00:00Z',
            deliveredAt: '2026-12-12T15:00:00Z',
            trackingUrl: 'https://donhang.ghn.vn/?order_code=GHN-20261101-0002',
            createdAt: '2026-12-09T09:00:00Z',
            updatedAt: '2026-12-12T15:00:00Z',
          },
          events: [
            {
              id: 'ev-3',
              shipmentId: 'ship-1',
              status: 4,
              statusName: 'DELIVERED',
              location: '123 Nguyễn Huệ, Q1',
              description: 'Giao hàng thành công',
              occurredAt: '2026-12-12T15:00:00Z',
              createdAt: '2026-12-12T15:00:00Z',
            },
            {
              id: 'ev-2',
              shipmentId: 'ship-1',
              status: 7,
              statusName: 'IN_TRANSIT',
              location: 'Kho trung chuyển Miền Nam',
              description: 'Đang trung chuyển',
              occurredAt: '2026-12-11T10:00:00Z',
              createdAt: '2026-12-11T10:00:00Z',
            },
            {
              id: 'ev-1',
              shipmentId: 'ship-1',
              status: 2,
              statusName: 'PICKED_UP',
              location: 'Bưu cục GHN Quận 1',
              description: 'Đã lấy hàng',
              occurredAt: '2026-12-10T09:00:00Z',
              createdAt: '2026-12-10T09:00:00Z',
            },
          ],
        },
        error: null,
      });
    }

    if (config.url === '/v1/orders/ord-empty/tracking') {
      return jsonResponse(config, {
        success: true,
        data: null,
        error: null,
      });
    }

    return jsonResponse(
      config,
      {
        success: false,
        data: null,
        error: {
          status: 404,
          code: 'SHIPMENT_NOT_FOUND',
          message: 'Tracking code not found',
          timestamp: '2026-12-09T12:00:00Z',
          path: config.url,
          fieldErrors: [],
        },
      },
      404,
    );
  });

  const placed = await client.post(
    '/v1/orders',
    {
      recipientName: 'Nguyễn Văn A',
      phone: '0901234567',
      address: '123 Lê Lợi',
      guestEmail: 'guest@example.com',
    },
    { headers: { 'X-Guest-Cart-Token': 'guest-1' } },
  );
  assert.equal(placed.data.data.order.orderCode, 'ORD-20261209-001');

  const list = await client.get('/v1/orders');
  assert.deepEqual(list.data.data, []);

  const cancelled = await client.post('/v1/orders/ord-1/cancel', {
    reason: 'Thay đổi địa chỉ',
  });
  assert.equal(cancelled.data.data.status.code, 'CANCELLED');

  const tracked = await client.get('/v1/shipments/track/GHN-2026-0001');
  assert.equal(tracked.data.data.shipment.carrierCode, 'GHN');
  assert.equal(tracked.data.data.events.length, 1);

  const orderTracked = await client.get('/v1/orders/ord-1/tracking');
  assert.equal(
    orderTracked.data.data.shipment.trackingCode,
    'GHN-20261101-0002',
  );
  assert.deepEqual(
    orderTracked.data.data.events.map((e) => e.statusName),
    ['DELIVERED', 'IN_TRANSIT', 'PICKED_UP'],
  );

  const emptyOrderTracking = await client.get('/v1/orders/ord-empty/tracking');
  assert.equal(emptyOrderTracking.data.success, true);
  assert.equal(emptyOrderTracking.data.data, null);

  await assert.rejects(
    () => client.get('/v1/shipments/track/MISSING'),
    (err) => {
      assert.ok(err instanceof ApiRequestError);
      assert.equal(err.code, 'SHIPMENT_NOT_FOUND');
      return true;
    },
  );

  assert.equal(requests[0].guestHeader, 'guest-1');
});

test('shipmentStatus helpers normalize statuses, map Vietnamese labels, and sort events newest-first', () => {
  assert.equal(normalizeShipmentStatusCode(7, null), 'IN_TRANSIT');
  assert.equal(normalizeShipmentStatusCode(2, 'picked_up'), 'PICKED_UP');
  assert.equal(getShipmentStatusLabel(7, 'IN_TRANSIT'), 'Đang trung chuyển');
  assert.equal(getShipmentStatusLabel(4, 'DELIVERED'), 'Giao hàng thành công');
  assert.equal(getShipmentStepIndex(2, 'PICKED_UP'), 1);
  assert.equal(getShipmentStepIndex(7, 'IN_TRANSIT'), 2);
  assert.equal(getShipmentStepIndex(4, 'DELIVERED'), 4);
  assert.equal(getShipmentStepIndex(5, 'CANCELLED'), -1);
  assert.equal(isTerminalNegativeShipmentStatus(5, 'CANCELLED'), true);
  assert.equal(isTerminalNegativeShipmentStatus(7, 'IN_TRANSIT'), false);
  assert.equal(
    isSafeExternalUrl('https://donhang.ghn.vn/?order_code=GHN-1'),
    true,
  );
  assert.equal(isSafeExternalUrl('http://localhost:8080/track'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl(''), false);
  assert.equal(isSafeExternalUrl(null), false);

  const rawEvents = [
    {
      id: 'ev-picked',
      shipmentId: 's-1',
      status: 2,
      statusName: 'PICKED_UP',
      location: 'Bưu cục Q1',
      description: 'Đã lấy hàng',
      occurredAt: '2026-12-01T10:00:00Z',
      createdAt: '2026-12-01T10:00:00Z',
    },
    {
      id: 'ev-delivered',
      shipmentId: 's-1',
      status: 4,
      statusName: 'DELIVERED',
      location: '123 Nguyễn Huệ',
      description: 'Đã giao',
      occurredAt: '2026-12-03T15:00:00Z',
      createdAt: '2026-12-03T15:00:00Z',
    },
    {
      id: 'ev-transit',
      shipmentId: 's-1',
      status: 7,
      statusName: 'IN_TRANSIT',
      location: 'Kho Bình Tân',
      description: 'Đang trung chuyển',
      occurredAt: '2026-12-02T12:00:00Z',
      createdAt: '2026-12-02T12:00:00Z',
    },
  ];

  const sorted = sortTrackingEventsDesc(rawEvents);
  assert.deepEqual(
    sorted.map((e) => e.id),
    ['ev-delivered', 'ev-transit', 'ev-picked'],
  );
  // Original array must remain untouched
  assert.equal(rawEvents[0].id, 'ev-picked');
});
