import assert from 'node:assert/strict';
import test from 'node:test';
import { axiosInstance } from '../src/config/axios.ts';
import { adminShipmentService } from '../src/features/adminOrder/services/adminShipmentService.ts';
import { MANUAL_TRACKING_STATUS_OPTIONS } from '../src/features/adminOrder/types/adminShipmentType.ts';
import {
  canOrderHaveShipment,
  generateTrackingCode,
  getAdminShipmentBadgeClass,
  getShipmentErrorMessage,
  getSuggestedNextTrackingStatus,
  toIsoFromDateTimeLocal,
  validateCreateShipmentForm,
  validateTrackingEventForm,
} from '../src/features/adminOrder/utils/adminShipmentHelpers.ts';
import {
  getShipmentStatusLabel,
  getShipmentStepIndex,
  isTerminalNegativeShipmentStatus,
  isTerminalShipmentStatus,
  normalizeShipmentStatusCode,
} from '../src/features/order/utils/shipmentStatus.ts';
import { staffAxios } from '../src/features/staffAuth/services/staffAxios.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';

function jsonResponse(config, data, status = 200) {
  return {
    config,
    data,
    status,
    statusText: status >= 400 ? 'Error' : 'OK',
    headers: {},
  };
}

function errorResponse(config, status, code, message) {
  return Promise.reject({
    config,
    isAxiosError: true,
    response: {
      status,
      data: {
        success: false,
        data: null,
        error: {
          status,
          code,
          message,
          timestamp: '2026-12-22T15:00:00Z',
          path: config.url,
          fieldErrors: [],
        },
      },
    },
  });
}

test('shipmentStatus helpers support DELIVERY_FAILED and terminal status guards (US-37)', () => {
  assert.equal(normalizeShipmentStatusCode(8, null), 'DELIVERY_FAILED');
  assert.equal(
    normalizeShipmentStatusCode(8, ' delivery_failed '),
    'DELIVERY_FAILED',
  );
  assert.equal(
    getShipmentStatusLabel(8, 'DELIVERY_FAILED'),
    'Giao hàng thất bại',
  );
  assert.equal(getShipmentStepIndex(8, 'DELIVERY_FAILED'), 3);

  assert.equal(isTerminalShipmentStatus(4, 'DELIVERED'), true);
  assert.equal(isTerminalShipmentStatus(5, 'CANCELLED'), true);
  assert.equal(isTerminalShipmentStatus(6, 'RETURNED'), true);
  assert.equal(isTerminalShipmentStatus(8, 'DELIVERY_FAILED'), false);
  assert.equal(isTerminalShipmentStatus(3, 'DELIVERING'), false);
  assert.equal(isTerminalShipmentStatus(1, 'READY'), false);

  assert.equal(isTerminalNegativeShipmentStatus(4, 'DELIVERED'), false);
  assert.equal(isTerminalNegativeShipmentStatus(8, 'DELIVERY_FAILED'), false);
  assert.equal(isTerminalNegativeShipmentStatus(5, 'CANCELLED'), true);
  assert.equal(isTerminalNegativeShipmentStatus(6, 'RETURNED'), true);
});

test('adminShipmentHelpers handle gating, suggested transitions, validators, and error mapping', () => {
  assert.equal(canOrderHaveShipment('PENDING'), false);
  assert.equal(canOrderHaveShipment('CONFIRMED'), false);
  assert.equal(canOrderHaveShipment('PACKING'), false);
  assert.equal(canOrderHaveShipment(''), false);
  assert.equal(canOrderHaveShipment('SHIPPING'), true);
  assert.equal(canOrderHaveShipment('DELIVERED'), true);
  assert.equal(canOrderHaveShipment('COMPLETED'), true);
  assert.equal(canOrderHaveShipment('CANCELLED'), true);
  assert.equal(canOrderHaveShipment('RETURNED'), true);

  assert.equal(getSuggestedNextTrackingStatus('READY'), 'PICKED_UP');
  assert.equal(getSuggestedNextTrackingStatus('PICKED_UP'), 'IN_TRANSIT');
  assert.equal(getSuggestedNextTrackingStatus('IN_TRANSIT'), 'DELIVERING');
  assert.equal(getSuggestedNextTrackingStatus('DELIVERING'), 'DELIVERED');
  assert.equal(getSuggestedNextTrackingStatus('DELIVERY_FAILED'), 'DELIVERING');
  assert.equal(getSuggestedNextTrackingStatus('UNKNOWN'), 'IN_TRANSIT');

  assert.ok(
    MANUAL_TRACKING_STATUS_OPTIONS.some((o) => o.code === 'DELIVERY_FAILED'),
  );
  assert.ok(getAdminShipmentBadgeClass('DELIVERY_FAILED').includes('orange'));

  const createInvalid = validateCreateShipmentForm({
    carrierId: '',
    trackingCode: '   ',
    shippingFeeActual: '-500',
  });
  assert.ok(createInvalid.carrierId);
  assert.ok(createInvalid.trackingCode);
  assert.ok(createInvalid.shippingFeeActual);

  assert.deepEqual(
    validateCreateShipmentForm({
      carrierId: 'carrier-1',
      trackingCode: 'GHN-20261222-ABCD',
      shippingFeeActual: '30000',
    }),
    {},
  );
  assert.deepEqual(
    validateCreateShipmentForm({
      carrierId: 'carrier-1',
      trackingCode: 'GHN-20261222-ABCD',
      shippingFeeActual: '',
    }),
    {},
  );

  const eventInvalid = validateTrackingEventForm({
    status: '',
    location: '   ',
    description: 'x'.repeat(1001),
    occurredAtLocal: 'not-a-date',
  });
  assert.ok(eventInvalid.status);
  assert.ok(eventInvalid.location);
  assert.ok(eventInvalid.description);
  assert.ok(eventInvalid.occurredAtLocal);

  assert.deepEqual(
    validateTrackingEventForm({
      status: 'DELIVERY_FAILED',
      location: 'Bưu cục Quận 1',
      description: 'Khách không nghe máy',
      occurredAtLocal: '2026-12-22T14:30',
    }),
    {},
  );

  assert.equal(toIsoFromDateTimeLocal(''), undefined);
  assert.equal(toIsoFromDateTimeLocal('invalid'), undefined);
  assert.ok(toIsoFromDateTimeLocal('2026-12-22T14:30')?.endsWith('Z'));
  assert.match(generateTrackingCode('GHN'), /^GHN-\d{8}-[A-Z0-9]{4}$/);

  const mkErr = (status, code, message = 'Raw') =>
    new ApiRequestError({
      status,
      code,
      message,
      timestamp: '2026-12-22T00:00:00Z',
      path: '/test',
      fieldErrors: [],
    });

  assert.ok(
    getShipmentErrorMessage(mkErr(409, 'DUPLICATE_TRACKING_CODE')).includes(
      'đã tồn tại',
    ),
  );
  assert.ok(
    getShipmentErrorMessage(
      mkErr(400, 'INVALID_ORDER_STATUS_FOR_SHIPMENT'),
    ).includes('đang đóng gói'),
  );
  assert.ok(
    getShipmentErrorMessage(
      mkErr(409, 'SHIPMENT_ALREADY_EXISTS_FOR_ORDER'),
    ).includes('đã có vận đơn'),
  );
  assert.ok(
    getShipmentErrorMessage(mkErr(409, 'SHIPMENT_ALREADY_TERMINAL')).includes(
      'kết thúc',
    ),
  );
  assert.equal(
    getShipmentErrorMessage(mkErr(400, 'DELIVERED_BEFORE_PACKED')),
    'Thời gian giao không được sớm hơn lúc đóng gói đơn hàng.',
  );
  assert.ok(
    getShipmentErrorMessage(mkErr(403, 'FORBIDDEN')).includes(
      'không có quyền tạo hoặc cập nhật vận đơn',
    ),
  );
  assert.ok(
    getShipmentErrorMessage(mkErr(404, 'CARRIER_NOT_FOUND')).includes(
      'Đơn vị vận chuyển',
    ),
  );
  assert.ok(
    getShipmentErrorMessage(mkErr(400, 'INVALID_SHIPMENT_STATUS')).includes(
      'không hợp lệ',
    ),
  );
  assert.ok(
    getShipmentErrorMessage(mkErr(404, 'SHIPMENT_NOT_FOUND')).includes(
      'Không tìm thấy vận đơn',
    ),
  );
});

test('adminShipmentService HTTP contracts cover all 5 endpoints and 400/403/404/409 errors', async (t) => {
  const originalStaffAdapter = staffAxios.defaults.adapter;
  const originalPublicAdapter = axiosInstance.defaults.adapter;
  t.after(() => {
    staffAxios.defaults.adapter = originalStaffAdapter;
    axiosInstance.defaults.adapter = originalPublicAdapter;
  });

  const orderId = 'ord-packing-1';
  const shipmentId = 'ship-uuid-1';
  const carrierId = 'carrier-ghn';
  const trackingCode = 'GHN-20261222-TEST';
  const sampleShipment = {
    id: shipmentId,
    orderId,
    carrierId,
    carrierName: 'Giao Hàng Nhanh',
    carrierCode: 'GHN',
    trackingCode,
    status: 1,
    statusName: 'READY',
    shippingFeeActual: 30000,
    packedBy: 'staff-1',
    packedAt: '2026-12-22T10:00:00Z',
    shippedAt: null,
    deliveredAt: null,
    trackingUrl: `https://donhang.ghn.vn/?order_code=${trackingCode}`,
    createdAt: '2026-12-22T10:00:00Z',
    updatedAt: '2026-12-22T10:00:00Z',
  };

  staffAxios.defaults.adapter = async (config) => {
    const method = config.method?.toUpperCase();
    if (method === 'GET' && config.url === '/v1/admin/shipping-carriers') {
      return jsonResponse(config, {
        success: true,
        data: [
          {
            id: carrierId,
            code: 'GHN',
            name: 'Giao Hàng Nhanh',
            trackingUrlTemplate:
              'https://donhang.ghn.vn/?order_code={tracking_code}',
            createdAt: '2026-10-14T00:00:00Z',
            updatedAt: '2026-10-14T00:00:00Z',
          },
        ],
        error: null,
      });
    }
    if (
      method === 'GET' &&
      config.url === `/v1/admin/orders/${orderId}/shipments`
    ) {
      return jsonResponse(config, {
        success: true,
        data: sampleShipment,
        error: null,
      });
    }
    if (
      method === 'GET' &&
      config.url === '/v1/admin/orders/ord-none/shipments'
    ) {
      return errorResponse(
        config,
        404,
        'SHIPMENT_NOT_FOUND',
        'Shipment not found',
      );
    }
    if (
      method === 'POST' &&
      config.url === `/v1/admin/orders/${orderId}/shipments`
    ) {
      const body = JSON.parse(config.data);
      assert.equal(body.carrierId, carrierId);
      assert.equal(body.trackingCode, trackingCode);
      assert.equal(body.shippingFeeActual, 30000);
      return jsonResponse(
        config,
        { success: true, data: sampleShipment, error: null },
        201,
      );
    }
    if (
      method === 'POST' &&
      config.url === '/v1/admin/orders/ord-bad-status/shipments'
    ) {
      return errorResponse(
        config,
        400,
        'INVALID_ORDER_STATUS_FOR_SHIPMENT',
        'Order must be in PACKING status',
      );
    }
    if (
      method === 'POST' &&
      config.url === `/v1/admin/shipments/${shipmentId}/events`
    ) {
      const body = JSON.parse(config.data);
      assert.equal(body.status, 'DELIVERY_FAILED');
      assert.equal(body.location, 'Bưu cục Quận 1');
      return jsonResponse(
        config,
        {
          success: true,
          data: {
            id: 'ev-1',
            shipmentId,
            status: 8,
            statusName: 'DELIVERY_FAILED',
            location: body.location,
            description: body.description,
            occurredAt: '2026-12-22T14:00:00Z',
            createdAt: '2026-12-22T14:00:00Z',
          },
          error: null,
        },
        201,
      );
    }
    if (
      method === 'POST' &&
      config.url === '/v1/admin/shipments/ship-terminal/events'
    ) {
      return errorResponse(
        config,
        409,
        'SHIPMENT_ALREADY_TERMINAL',
        'Shipment is terminal',
      );
    }
    if (
      method === 'POST' &&
      config.url === '/v1/admin/shipments/ship-forbidden/events'
    ) {
      return errorResponse(config, 403, 'FORBIDDEN', 'Missing shipment:write');
    }
    return errorResponse(config, 404, 'NOT_FOUND', 'Unexpected route');
  };

  axiosInstance.defaults.adapter = async (config) => {
    assert.equal(config.headers?.Authorization, undefined);
    if (config.url === `/v1/shipments/track/${trackingCode}`) {
      return jsonResponse(config, {
        success: true,
        data: {
          shipment: sampleShipment,
          events: [
            {
              id: 'ev-ready',
              shipmentId,
              status: 1,
              statusName: 'READY',
              location: 'Kho trung tâm',
              description: 'Sẵn sàng bàn giao',
              occurredAt: '2026-12-22T10:00:00Z',
              createdAt: '2026-12-22T10:00:00Z',
            },
          ],
        },
        error: null,
      });
    }
    return errorResponse(config, 404, 'SHIPMENT_NOT_FOUND', 'Not found');
  };

  const carriers = await adminShipmentService.getCarriers();
  assert.equal(carriers.length, 1);
  assert.equal(carriers[0].code, 'GHN');

  const existing = await adminShipmentService.getShipmentByOrderId(orderId);
  assert.equal(existing?.trackingCode, trackingCode);

  const missing = await adminShipmentService.getShipmentByOrderId('ord-none');
  assert.equal(missing, null);

  const created = await adminShipmentService.createShipment(orderId, {
    carrierId,
    trackingCode,
    shippingFeeActual: 30000,
  });
  assert.equal(created.id, shipmentId);

  const addedEvent = await adminShipmentService.addTrackingEvent(shipmentId, {
    status: 'DELIVERY_FAILED',
    location: 'Bưu cục Quận 1',
    description: 'Khách hẹn lại',
  });
  assert.equal(addedEvent.statusName, 'DELIVERY_FAILED');

  const timeline = await adminShipmentService.getTrackingTimeline(trackingCode);
  assert.equal(timeline?.events.length, 1);
  assert.equal(
    await adminShipmentService.getTrackingTimeline('MISSING-CODE'),
    null,
  );

  await assert.rejects(
    () =>
      adminShipmentService.createShipment('ord-bad-status', {
        carrierId,
        trackingCode,
        shippingFeeActual: null,
      }),
    (err) =>
      err instanceof ApiRequestError &&
      err.status === 400 &&
      err.code === 'INVALID_ORDER_STATUS_FOR_SHIPMENT',
  );

  await assert.rejects(
    () =>
      adminShipmentService.addTrackingEvent('ship-terminal', {
        status: 'DELIVERING',
        location: 'Hub',
      }),
    (err) =>
      err instanceof ApiRequestError &&
      err.status === 409 &&
      err.code === 'SHIPMENT_ALREADY_TERMINAL',
  );

  await assert.rejects(
    () =>
      adminShipmentService.addTrackingEvent('ship-forbidden', {
        status: 'PICKED_UP',
        location: 'Hub',
      }),
    (err) => err instanceof ApiRequestError && err.status === 403,
  );
});
