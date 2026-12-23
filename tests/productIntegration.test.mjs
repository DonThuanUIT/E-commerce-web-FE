import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, test } from 'node:test';
import { staffAxios } from '../src/features/staffAuth/services/staffAxios.ts';
import { axiosInstance } from '../src/config/axios.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';
import { categoryService } from '../src/features/product/services/categoryService.ts';
import { productAttributeOptions } from '../src/features/product/services/productAttributeSource.ts';
import { staffAuthService } from '../src/features/staffAuth/services/staffAuthService.ts';
import { productAdminService } from '../src/features/product/services/productAdminService.ts';
import { getProductFormFailure } from '../src/features/product/utils/productErrors.ts';

/** Live checks require Vite and the backend; npm test remains independent of both. */
const origin = new URL(
  process.env.CNWEB_INTEGRATION_ORIGIN || 'http://127.0.0.1:5173',
);
assert.ok(
  ['http:', 'https:'].includes(origin.protocol) &&
    origin.pathname === '/' &&
    !origin.search &&
    !origin.hash &&
    !origin.username &&
    !origin.password,
  'CNWEB_INTEGRATION_ORIGIN must be a frontend origin without a path or credentials',
);
const previousBaseURL = staffAxios.defaults.baseURL;
staffAxios.defaults.baseURL = `${origin.origin}/api`;
// The storefront is read as a guest: public endpoints reject staff tokens.
axiosInstance.defaults.baseURL = `${origin.origin}/api`;
after(() => {
  staffAxios.defaults.baseURL = previousBaseURL;
  axiosInstance.defaults.baseURL = previousBaseURL;
});

test('live anonymous category lookup is rejected by staff security', async () => {
  await assert.rejects(categoryService.getAdminCategoryTree(), (error) => {
    assert.ok(error instanceof ApiRequestError);
    assert.equal(error.status, 401);
    return true;
  });
});

test('live anonymous writes return 401 with usable form feedback', async (t) => {
  // Invalid create data and a fresh publish ID cannot modify real products even
  // if access rules regress. Authentication must run before payload validation.
  for (const [operation, write] of [
    ['create', () => productAdminService.createProduct({})],
    ['publish', () => productAdminService.publishProduct(randomUUID())],
  ]) {
    await t.test(operation, async () => {
      await assert.rejects(write(), (error) => {
        assert.ok(error instanceof ApiRequestError);
        assert.equal(error.status, 401);
        assert.equal(error.code, 'UNAUTHORIZED');
        assert.deepEqual(getProductFormFailure(error, operation), {
          message:
            'Vui lòng đăng nhập bằng tài khoản nhân viên để tạo hoặc đăng bán sản phẩm.',
          fieldErrors: {},
        });
        return true;
      });
    });
  }
});

/**
 * Runs an operation with one staff session, as the browser client would send it.
 * @param {string} prefix - Environment prefix holding _EMAIL and _PASSWORD.
 * @param {(() => Promise<void>)} operation - Requests sharing the session.
 * @returns {Promise<void>} Removes the token and revokes the session afterwards.
 */
async function withStaffSession(prefix, operation) {
  const session = await staffAuthService.login({
    email: process.env[`${prefix}_EMAIL`],
    password: process.env[`${prefix}_PASSWORD`],
  });
  staffAxios.defaults.headers.common.Authorization = `Bearer ${session.accessToken}`;
  try {
    await operation();
  } finally {
    await staffAuthService.logout(session.refreshToken).catch(() => {});
    delete staffAxios.defaults.headers.common.Authorization;
  }
}

/**
 * Builds a unique two-variant draft with a gallery and the supplied references.
 * @param {string} categoryId - Existing category UUID.
 * @param {string | null} sizeChartId - Existing chart UUID, or null for none.
 * @returns {object} Valid create command that cannot collide with existing data.
 */
function smokeCommand(categoryId, sizeChartId) {
  const key = randomUUID();
  const [size, color] = productAttributeOptions;
  return {
    categoryId,
    sizeChartId,
    name: `Smoke ${key}`,
    slug: `smoke-${key}`,
    description: 'Integration smoke product',
    material: 'Cotton',
    basePrice: 299000,
    images: [
      {
        imageUrl: 'https://example.com/smoke-front.jpg',
        displayOrder: 0,
        isPrimary: true,
      },
      {
        imageUrl: 'https://example.com/smoke-back.jpg',
        displayOrder: 1,
        isPrimary: false,
      },
    ],
    variants: [size.values[0], size.values.at(-1)].map((value) => ({
      sku: `SMOKE-${key}-${value.label}`,
      price: 299000,
      attributes: [
        { attributeId: size.id, attributeValueId: value.id },
        { attributeId: color.id, attributeValueId: color.values[0].id },
      ],
    })),
  };
}

const writerConfigured =
  process.env.CNWEB_STAFF_EMAIL && process.env.CNWEB_STAFF_PASSWORD;
const readerConfigured =
  process.env.CNWEB_READONLY_STAFF_EMAIL &&
  process.env.CNWEB_READONLY_STAFF_PASSWORD;

test(
  'live staff creates, publishes and reads back a product with real conflicts',
  {
    skip: !writerConfigured && 'set CNWEB_STAFF_EMAIL and CNWEB_STAFF_PASSWORD',
  },
  () =>
    withStaffSession('CNWEB_STAFF', async () => {
      const [category] = await categoryService.getAdminCategoryTree();
      assert.ok(category, 'the target database needs at least one category');
      const charts = await staffAxios.get('/v1/admin/size-charts');
      const sizeChartId = charts.data.data.items[0]?.id ?? null;
      const command = smokeCommand(category.id, sizeChartId);

      const draft = await productAdminService.createProduct(command);
      assert.equal(draft.status, 2);
      assert.equal(draft.sizeChartId, sizeChartId);
      await assert.rejects(
        axiosInstance.get(`/v1/products/${command.slug}`),
        (error) => error.status === 404,
        'a DRAFT must stay hidden from the storefront',
      );

      const rejectsWith = (write, code, operation) =>
        assert.rejects(write, (error) => {
          assert.equal(error.status, 409);
          assert.equal(error.code, code);
          const { message } = getProductFormFailure(error, operation);
          assert.doesNotMatch(message, /^Không thể (tạo|đăng bán) sản phẩm\./);
          return true;
        });
      const other = smokeCommand(category.id, sizeChartId);
      await rejectsWith(
        productAdminService.createProduct({ ...other, slug: command.slug }),
        'PRODUCT_SLUG_CONFLICT',
        'create',
      );
      await rejectsWith(
        productAdminService.createProduct({
          ...other,
          variants: command.variants,
        }),
        'PRODUCT_SKU_CONFLICT',
        'create',
      );

      const active = await productAdminService.publishProduct(draft.id);
      assert.equal(active.status, 1);
      await rejectsWith(
        productAdminService.publishProduct(draft.id),
        'PRODUCT_ALREADY_ACTIVE',
        'publish',
      );

      const { data } = await axiosInstance.get(`/v1/products/${command.slug}`);
      const detail = data.data;
      assert.equal(detail.id, draft.id);
      assert.equal(detail.basePrice, command.basePrice);
      assert.deepEqual(
        detail.images.map((image) => image.imageUrl),
        command.images.map((image) => image.imageUrl),
      );
      assert.deepEqual(
        detail.variants.map((variant) => variant.sku).sort(),
        command.variants.map((variant) => variant.sku).sort(),
      );
      for (const variant of detail.variants)
        assert.equal(variant.attributes.length, 2);
    }),
);

test(
  'live staff without product:write receives 403 with usable form feedback',
  {
    skip:
      !readerConfigured &&
      'set CNWEB_READONLY_STAFF_EMAIL and CNWEB_READONLY_STAFF_PASSWORD',
  },
  () =>
    withStaffSession('CNWEB_READONLY_STAFF', async () => {
      for (const [operation, write] of [
        ['create', () => productAdminService.createProduct({})],
        ['publish', () => productAdminService.publishProduct(randomUUID())],
      ])
        await assert.rejects(write(), (error) => {
          assert.equal(error.status, 403);
          assert.match(
            getProductFormFailure(error, operation).message,
            /không có quyền/,
          );
          return true;
        });
    }),
);
