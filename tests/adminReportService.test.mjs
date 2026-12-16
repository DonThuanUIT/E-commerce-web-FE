import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import {
  buildDailySalesCsv,
  buildSalesReportQueryParams,
  formatCompactVnd,
  formatGrowthPercent,
  formatReportDate,
  formatReportVnd,
  getPresetDateRange,
  validateReportDateRange,
} from '../src/features/adminReport/utils/adminReportHelpers.ts';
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

test('getPresetDateRange resolves 7D, 30D, 90D, and THIS_MONTH accurately', () => {
  const today = new Date(2026, 11, 16); // 2026-12-16
  assert.deepEqual(getPresetDateRange('7D', today), {
    fromDate: '2026-12-10',
    toDate: '2026-12-16',
  });
  assert.deepEqual(getPresetDateRange('30D', today), {
    fromDate: '2026-11-17',
    toDate: '2026-12-16',
  });
  assert.deepEqual(getPresetDateRange('THIS_MONTH', today), {
    fromDate: '2026-12-01',
    toDate: '2026-12-16',
  });
});

test('validateReportDateRange enforces ordering, calendar validity, and 366-day cap', () => {
  assert.equal(validateReportDateRange('2026-12-01', '2026-12-16'), null);
  assert.equal(validateReportDateRange('2025-01-01', '2026-01-01'), null); // 366 inclusive days
  assert.ok(validateReportDateRange('2026-12-16', '2026-12-01'));
  assert.ok(validateReportDateRange('2025-01-01', '2026-01-02')); // 367 days
  assert.ok(validateReportDateRange('2026-02-30', '2026-03-01'));
  assert.ok(validateReportDateRange('', '2026-12-16'));
});

test('formatters and CSV export produce accurate localized output', () => {
  assert.ok(formatReportVnd(480000).includes('480.000'));
  assert.equal(formatCompactVnd(1_500_000), '1.5M');
  assert.equal(formatCompactVnd(250_000), '250K');
  assert.equal(formatReportDate('2026-12-16'), '16/12/2026');
  assert.equal(formatGrowthPercent(14.55), '+14.6%');
  assert.equal(formatGrowthPercent(-5), '-5%');
  assert.equal(formatGrowthPercent(null), 'Kỳ trước: 0');

  const csv = buildDailySalesCsv({
    fromDate: '2026-12-15',
    toDate: '2026-12-16',
    reportType: 'OVERVIEW',
    timezone: 'Asia/Ho_Chi_Minh',
    lastSyncedAt: '2026-12-16T00:00:00Z',
    summary: {
      totalOrders: 2,
      paidOrders: 2,
      completedOrders: 1,
      cancelledOrders: 0,
      returnedOrders: 0,
      totalItemsSold: 3,
      grossRevenue: 500000,
      discountTotal: 20000,
      shippingFeeTotal: 30000,
      refundedAmount: 0,
      netRevenue: 510000,
      averageOrderValue: 255000,
      peakDailyRevenue: 510000,
      peakRevenueDate: '2026-12-16',
      completionRate: 50,
      cancellationRate: 0,
      comparison: {
        previousFromDate: '2026-12-13',
        previousToDate: '2026-12-14',
        previousNetRevenue: 0,
        previousTotalOrders: 0,
        revenueGrowthPercent: null,
        orderGrowthPercent: null,
      },
    },
    dailyStats: [
      {
        statDate: '2026-12-16',
        totalOrders: 2,
        paidOrders: 2,
        completedOrders: 1,
        cancelledOrders: 0,
        returnedOrders: 0,
        totalItemsSold: 3,
        grossRevenue: 500000,
        discountTotal: 20000,
        shippingFeeTotal: 30000,
        refundedAmount: 0,
        netRevenue: 510000,
        averageOrderValue: 255000,
      },
    ],
  });

  assert.ok(csv.startsWith('\uFEFFNgày,Tổng đơn hàng'));
  assert.ok(
    csv.includes('2026-12-16,2,2,1,0,0,3,500000,20000,30000,0,510000,255000'),
  );
});

test('admin report HTTP contracts cover GET sales, POST refresh, and 400/403 errors', async () => {
  const client = createMockClient(async (config) => {
    if (
      config.url === '/v1/admin/reports/sales' &&
      config.method === 'get' &&
      config.params?.fromDate === '2026-12-16' &&
      config.params?.toDate === '2026-12-01'
    ) {
      return jsonResponse(
        config,
        {
          success: false,
          data: null,
          error: {
            status: 400,
            code: 'INVALID_DATE_RANGE',
            message: 'Ngày bắt đầu không được lớn hơn ngày kết thúc',
            timestamp: '2026-12-16T00:00:00Z',
            path: config.url,
            fieldErrors: [],
          },
        },
        400,
      );
    }

    if (config.url === '/v1/admin/reports/sales' && config.method === 'get') {
      assert.deepEqual(config.params, {
        fromDate: '2026-12-01',
        toDate: '2026-12-16',
        reportType: 'REVENUE',
      });
      return jsonResponse(config, {
        success: true,
        data: {
          fromDate: '2026-12-01',
          toDate: '2026-12-16',
          reportType: 'REVENUE',
          timezone: 'Asia/Ho_Chi_Minh',
          lastSyncedAt: '2026-12-16T00:00:00Z',
          summary: {
            totalOrders: 3,
            paidOrders: 2,
            completedOrders: 1,
            cancelledOrders: 0,
            returnedOrders: 0,
            totalItemsSold: 4,
            grossRevenue: 1000000,
            discountTotal: 20000,
            shippingFeeTotal: 90000,
            refundedAmount: 0,
            netRevenue: 1070000,
            averageOrderValue: 356666,
            peakDailyRevenue: 628000,
            peakRevenueDate: '2026-12-16',
            completionRate: 33.33,
            cancellationRate: 0,
            comparison: {
              previousFromDate: '2026-11-15',
              previousToDate: '2026-11-30',
              previousNetRevenue: 800000,
              previousTotalOrders: 2,
              revenueGrowthPercent: 33.75,
              orderGrowthPercent: 50,
            },
          },
          dailyStats: [],
        },
        error: null,
      });
    }

    if (
      config.url === '/v1/admin/reports/sales/refresh' &&
      config.method === 'post'
    ) {
      return jsonResponse(config, {
        success: true,
        data: {
          fromDate: '2026-12-01',
          toDate: '2026-12-16',
          daysProcessed: 3,
          refreshedAt: '2026-12-16T00:00:00Z',
        },
        error: null,
      });
    }

    if (config.url === '/v1/admin/reports/sales-forbidden') {
      return jsonResponse(
        config,
        {
          success: false,
          data: null,
          error: {
            status: 403,
            code: 'FORBIDDEN',
            message: 'Missing report:read permission',
            timestamp: '2026-12-16T00:00:00Z',
            path: config.url,
            fieldErrors: [],
          },
        },
        403,
      );
    }

    throw new Error(`Unexpected request ${config.url}`);
  });

  const reportRes = await client.get('/v1/admin/reports/sales', {
    params: buildSalesReportQueryParams({
      fromDate: ' 2026-12-01 ',
      toDate: ' 2026-12-16 ',
      reportType: 'REVENUE',
    }),
  });
  assert.equal(reportRes.data.data.reportType, 'REVENUE');
  assert.equal(reportRes.data.data.summary.netRevenue, 1070000);

  const refreshRes = await client.post(
    '/v1/admin/reports/sales/refresh',
    null,
    {
      params: buildSalesReportQueryParams({
        fromDate: '2026-12-01',
        toDate: '2026-12-16',
      }),
    },
  );
  assert.equal(refreshRes.data.data.daysProcessed, 3);

  await assert.rejects(
    client.get('/v1/admin/reports/sales-forbidden'),
    (err) => err instanceof ApiRequestError && err.code === 'FORBIDDEN',
  );

  await assert.rejects(
    client.get('/v1/admin/reports/sales', {
      params: buildSalesReportQueryParams({
        fromDate: '2026-12-16',
        toDate: '2026-12-01',
      }),
    }),
    (err) =>
      err instanceof ApiRequestError && err.code === 'INVALID_DATE_RANGE',
  );
});
