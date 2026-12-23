import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { axiosInstance } from '../src/config/axios.ts';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import { createPublicSizeChartService } from '../src/features/sizeChart/services/publicSizeChartService.ts';
import { buildSizeChartTable } from '../src/features/sizeChart/utils/sizeChartTable.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';

const emptyRow = {
  chestMin: null,
  chestMax: null,
  waistMin: null,
  waistMax: null,
  hipMin: null,
  hipMax: null,
  heightMin: null,
  heightMax: null,
  weightMin: null,
  weightMax: null,
};

/** Builds a row from [chest, waist, height, weight] ranges. */
function shirtRow(sizeCode, chest, waist, height, weight) {
  return {
    ...emptyRow,
    sizeCode,
    chestMin: chest[0],
    chestMax: chest[1],
    waistMin: waist[0],
    waistMax: waist[1],
    heightMin: height[0],
    heightMax: height[1],
    weightMin: weight[0],
    weightMax: weight[1],
  };
}

// Same values as the backend seed V20261126090500__seed_sample_size_charts.sql.
const poloChart = {
  id: 'd1000000-0000-0000-0000-000000000001',
  name: 'Áo Polo (Uniqlo Standard)',
  rows: [
    shirtRow('S', [80, 88], [68, 76], [155, 165], [48, 56]),
    shirtRow('M', [88, 96], [76, 84], [165, 175], [56, 66]),
    shirtRow('L', [96, 104], [84, 92], [172, 180], [66, 76]),
    shirtRow('XL', [104, 112], [92, 100], [176, 185], [76, 88]),
  ],
  createdAt: '2026-11-26T00:00:00Z',
  updatedAt: '2026-11-26T00:00:00Z',
};

function reply(config, data, status = 200) {
  return { data, status, statusText: '', headers: {}, config };
}

function createService(adapter) {
  const client = axios.create({ adapter, baseURL: '/api' });
  setupResponseInterceptor(client);
  return createPublicSizeChartService(client);
}

test('getSizeChart reads the public chart of the product', async () => {
  const service = createService(async (config) => {
    assert.equal(config.method, 'get');
    assert.equal(config.url, '/v1/size-charts/a%2Fb');
    return reply(config, { success: true, data: poloChart, error: null });
  });
  assert.deepEqual(await service.getSizeChart('a/b'), poloChart);
});

test('getSizeChart rejects failures and empty successes', async () => {
  const missing = createService(async (config) =>
    reply(config, {
      success: false,
      data: null,
      error: {
        status: 404,
        code: 'SIZE_CHART_NOT_FOUND',
        message: 'not found',
        timestamp: '2026-12-23T00:00:00Z',
        path: null,
        fieldErrors: [],
      },
    }),
  );
  await assert.rejects(
    missing.getSizeChart('x'),
    (error) =>
      error instanceof ApiRequestError && error.code === 'SIZE_CHART_NOT_FOUND',
  );

  const empty = createService(async (config) =>
    reply(config, { success: true, data: null, error: null }),
  );
  await assert.rejects(
    empty.getSizeChart('x'),
    /Dữ liệu bảng kích thước không hợp lệ/,
  );
});

test('an expired session is not sent with the public chart request', async () => {
  const previousWindow = globalThis.window;
  const previousAdapter = axiosInstance.defaults.adapter;
  globalThis.window = { localStorage: { getItem: () => 'expired' } };
  let authorization;
  axiosInstance.defaults.adapter = async (config) => {
    authorization = config.headers.Authorization;
    return reply(config, { success: true, data: poloChart, error: null });
  };
  try {
    await createPublicSizeChartService(axiosInstance).getSizeChart('x');
  } finally {
    axiosInstance.defaults.adapter = previousAdapter;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
  assert.equal(authorization, undefined);
});

test('the Polo chart shows its own ranges without an empty hip column', () => {
  assert.deepEqual(buildSizeChartTable(poloChart.rows), {
    columns: ['Vòng Ngực', 'Vòng Eo', 'Chiều Cao Gợi Ý', 'Cân Nặng Gợi Ý'],
    rows: [
      {
        size: 'S',
        cells: ['80 - 88 cm', '68 - 76 cm', '155 - 165 cm', '48 - 56 kg'],
      },
      {
        size: 'M',
        cells: ['88 - 96 cm', '76 - 84 cm', '165 - 175 cm', '56 - 66 kg'],
      },
      {
        size: 'L',
        cells: ['96 - 104 cm', '84 - 92 cm', '172 - 180 cm', '66 - 76 kg'],
      },
      {
        size: 'XL',
        cells: ['104 - 112 cm', '92 - 100 cm', '176 - 185 cm', '76 - 88 kg'],
      },
    ],
  });
});

test('one-sided and missing limits stay readable', () => {
  const table = buildSizeChartTable([
    { ...emptyRow, sizeCode: '28', hipMin: 86 },
    { ...emptyRow, sizeCode: '29', hipMax: 94, waistMin: 0, waistMax: 78 },
  ]);
  assert.deepEqual(table, {
    columns: ['Vòng Eo', 'Vòng Hông'],
    rows: [
      { size: '28', cells: ['—', 'Từ 86 cm'] },
      { size: '29', cells: ['0 - 78 cm', 'Đến 94 cm'] },
    ],
  });
});
