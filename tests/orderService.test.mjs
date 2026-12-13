import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import {
  validateCancelReason,
  validatePlaceOrderPayload,
} from '../src/features/order/utils/orderValidation.ts';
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
            status: 2,
            statusName: 'Đang giao hàng',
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
              status: 2,
              statusName: 'Đang trung chuyển',
              location: 'Kho phân loại TP.HCM',
              note: null,
              occurredAt: '2026-12-09T10:00:00Z',
            },
          ],
        },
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
