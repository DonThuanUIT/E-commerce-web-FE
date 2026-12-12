import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import {
  formatCustomerVND,
  getCustomerInitials,
  getCustomerStatusMeta,
  getReturnReasonLabel,
  getReturnStatusMeta,
  getReturnTypeLabel,
} from '../src/features/adminCustomer/utils/adminCustomerFormatters.ts';
import { buildAdminCustomerQueryParams } from '../src/features/adminCustomer/utils/adminCustomerQuery.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';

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

test('buildAdminCustomerQueryParams trims email/phone/keyword and drops ALL status or blanks', () => {
  assert.deepEqual(
    buildAdminCustomerQueryParams({
      keyword: '  customer.test@example.com  ',
      email: '   ',
      phone: ' 0901234567 ',
      status: 'ALL',
      page: 0,
      size: 20,
    }),
    {
      keyword: 'customer.test@example.com',
      phone: '0901234567',
      page: 0,
      size: 20,
    },
  );

  assert.deepEqual(
    buildAdminCustomerQueryParams({
      email: 'a@shop.com',
      status: 'active',
      sort: 'createdAt,desc',
    }),
    {
      email: 'a@shop.com',
      status: 'ACTIVE',
      sort: 'createdAt,desc',
    },
  );
});

test('adminCustomerFormatters format VND, customer status, return labels, and initials', () => {
  assert.ok(formatCustomerVND(887000).includes('887.000'));
  assert.deepEqual(getCustomerStatusMeta('1'), {
    label: 'Hoạt động',
    tone: 'success',
  });
  assert.deepEqual(getCustomerStatusMeta('0'), {
    label: 'Tạm khóa',
    tone: 'danger',
  });
  assert.equal(getReturnTypeLabel('REFUND'), 'Hoàn tiền');
  assert.equal(getReturnTypeLabel('EXCHANGE'), 'Đổi hàng');
  assert.equal(getReturnReasonLabel('WRONG_SIZE'), 'Nhầm kích cỡ');
  assert.deepEqual(getReturnStatusMeta('REQUESTED'), {
    label: 'Chờ duyệt',
    tone: 'warning',
  });
  assert.equal(getCustomerInitials('Nguyễn Văn A'), 'NA');
});

test('admin customer HTTP contracts cover search, stats, 360 dossier, 403 RBAC, and 404 errors', async () => {
  const customerId = 'c0000001-0000-0000-0000-000000000001';

  const client = createMockClient(async (config) => {
    if (config.url === '/v1/admin/customers') {
      assert.equal(config.params?.keyword, '0901234567');
      return jsonResponse(config, {
        success: true,
        data: {
          items: [
            {
              id: customerId,
              email: 'customer.test@example.com',
              phone: '0901234567',
              fullName: 'Nguyễn Văn A',
              avatarUrl: null,
              status: '1',
              emailVerified: true,
              createdAt: '2026-11-08T10:00:00Z',
              totalOrders: 2,
              lifetimeValue: 887000,
              totalReturnRequests: 1,
              lastOrderAt: '2026-11-08T12:00:00Z',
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

    if (config.url === '/v1/admin/customers/stats') {
      return jsonResponse(config, {
        success: true,
        data: {
          totalCustomers: 12,
          activeCustomers: 11,
          verifiedCustomers: 9,
          customersWithOrders: 5,
        },
        error: null,
      });
    }

    if (config.url === `/v1/admin/customers/${customerId}`) {
      return jsonResponse(config, {
        success: true,
        data: {
          customer: {
            id: customerId,
            email: 'customer.test@example.com',
            phone: '0901234567',
            fullName: 'Nguyễn Văn A',
            avatarUrl: null,
            gender: 'MALE',
            dateOfBirth: '1995-03-15',
            status: '1',
            emailVerifiedAt: '2026-11-08T10:05:00Z',
            createdAt: '2026-11-08T10:00:00Z',
            updatedAt: '2026-11-08T10:05:00Z',
          },
          addresses: [],
          summary: {
            totalOrders: 2,
            completedOrders: 1,
            cancelledOrders: 0,
            lifetimeValue: 887000,
            totalReturnRequests: 1,
          },
          orders: [
            {
              id: 'e0000001-0000-0000-0000-000000000002',
              orderCode: 'ORD-20261101-0002',
              status: { id: 5, code: 'DELIVERED', name: 'Đã giao hàng' },
              paymentStatus: { id: 2, code: 'PAID', name: 'Đã thanh toán' },
              placedAt: '2026-11-01T10:00:00Z',
              grandTotal: 259000,
              totalItems: 1,
              firstItem: null,
            },
          ],
          returnRequests: [
            {
              id: 'r0000001-0000-0000-0000-000000000001',
              orderId: 'e0000001-0000-0000-0000-000000000002',
              orderCode: 'ORD-20261101-0002',
              type: 'REFUND',
              status: 'REQUESTED',
              reasonCategory: 'WRONG_SIZE',
              refundAmount: 249000,
              surchargeAmount: 0,
              totalItems: 1,
              createdAt: '2026-11-05T10:00:00Z',
            },
          ],
        },
        error: null,
      });
    }

    if (config.url === '/v1/admin/customers/forbidden') {
      return jsonResponse(
        config,
        {
          success: false,
          data: null,
          error: {
            status: 403,
            code: 'FORBIDDEN',
            message: 'Missing customer:read permission',
            timestamp: '2026-12-12T00:00:00Z',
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
          code: 'CUSTOMER_NOT_FOUND',
          message: 'Customer not found',
          timestamp: '2026-12-12T00:00:00Z',
          path: config.url,
          fieldErrors: [],
        },
      },
      404,
    );
  });

  const listRes = await client.get('/v1/admin/customers', {
    params: buildAdminCustomerQueryParams({ keyword: ' 0901234567 ' }),
  });
  assert.equal(listRes.data.data.items[0].email, 'customer.test@example.com');
  assert.equal(listRes.data.data.items[0].totalReturnRequests, 1);

  const statsRes = await client.get('/v1/admin/customers/stats');
  assert.equal(statsRes.data.data.customersWithOrders, 5);

  const detailRes = await client.get(`/v1/admin/customers/${customerId}`);
  assert.equal(detailRes.data.data.orders[0].orderCode, 'ORD-20261101-0002');
  assert.equal(detailRes.data.data.returnRequests[0].type, 'REFUND');

  await assert.rejects(
    client.get('/v1/admin/customers/forbidden'),
    (error) => error instanceof ApiRequestError && error.code === 'FORBIDDEN',
  );

  await assert.rejects(
    client.get('/v1/admin/customers/00000000-0000-0000-0000-000000000000'),
    (error) =>
      error instanceof ApiRequestError && error.code === 'CUSTOMER_NOT_FOUND',
  );
});
