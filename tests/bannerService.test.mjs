import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import {
  buildAdminBannerQueryParams,
  fromDateTimeLocalValue,
  getBannerDisplayStatusMeta,
  isExternalBannerUrl,
  isSafeBannerImageUrl,
  isSafeBannerLinkUrl,
  toDateTimeLocalValue,
  validateBannerForm,
} from '../src/features/banner/utils/bannerHelpers.ts';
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

test('URL safety helpers accept internal paths and http(s) URLs while rejecting dangerous schemes', () => {
  assert.equal(isSafeBannerImageUrl('/images/atelier-hero.png'), true);
  assert.equal(isSafeBannerImageUrl('https://cdn.example.com/promo.jpg'), true);
  assert.equal(
    isSafeBannerImageUrl('http://localhost:5173/images/a.png'),
    true,
  );
  assert.equal(isSafeBannerImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeBannerImageUrl('data:text/html,<script>'), false);
  assert.equal(isSafeBannerImageUrl('//evil.com/banner.jpg'), false);
  assert.equal(isSafeBannerImageUrl('   '), false);
  assert.equal(isSafeBannerImageUrl('', false), true);

  assert.equal(isSafeBannerLinkUrl('/products?sort=newest'), true);
  assert.equal(isSafeBannerLinkUrl('https://shop.example.com/sale'), true);
  assert.equal(isSafeBannerLinkUrl('//evil.com/phish'), false);
  assert.equal(isSafeBannerLinkUrl('vbscript:msgbox'), false);

  assert.equal(isExternalBannerUrl('https://shop.example.com/sale'), true);
  assert.equal(isExternalBannerUrl('/products'), false);
});

test('validateBannerForm enforces title, safe URLs, displayOrder, and schedule ordering', () => {
  const validErrors = validateBannerForm({
    title: 'Khuyến mãi mùa đông',
    subtitle: 'Giảm 20%',
    imageUrl: '/images/atelier-hero.png',
    mobileImageUrl: '',
    linkUrl: '/products',
    ctaLabel: 'Mua ngay',
    displayOrder: '0',
    startsAtLocal: '2026-12-18T10:00',
    endsAtLocal: '2026-12-25T10:00',
    active: true,
  });
  assert.deepEqual(validErrors, {});

  const invalidErrors = validateBannerForm({
    title: '   ',
    subtitle: '',
    imageUrl: 'javascript:alert(1)',
    mobileImageUrl: '//evil.com/mobile.jpg',
    linkUrl: '//evil.com/redirect',
    ctaLabel: '',
    displayOrder: '-1',
    startsAtLocal: '2026-12-25T10:00',
    endsAtLocal: '2026-12-18T10:00',
    active: true,
  });
  assert.ok(invalidErrors.title);
  assert.ok(invalidErrors.imageUrl);
  assert.ok(invalidErrors.mobileImageUrl);
  assert.ok(invalidErrors.linkUrl);
  assert.ok(invalidErrors.displayOrder);
  assert.ok(invalidErrors.schedule);
});

test('datetime, status metadata, and query builders behave consistently', () => {
  const local = toDateTimeLocalValue('2026-12-18T10:00:00Z');
  assert.match(local, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  assert.equal(fromDateTimeLocalValue(local), new Date(local).toISOString());

  assert.deepEqual(
    buildAdminBannerQueryParams({
      status: 'ALL',
      keyword: '  winter sale  ',
      page: 0,
      size: 20,
    }),
    { keyword: 'winter sale', page: 0, size: 20 },
  );

  assert.equal(getBannerDisplayStatusMeta('ACTIVE').label, 'Đang hiển thị');
  assert.equal(getBannerDisplayStatusMeta('DISABLED').label, 'Đã tắt');
});

test('banner HTTP contracts cover public active list, admin CRUD/toggle, and 400/403 errors', async () => {
  const bannerId = 'd1000000-0000-0000-0000-000000000001';

  const client = createMockClient(async (config) => {
    if (config.url === '/v1/banners/active' && config.method === 'get') {
      return jsonResponse(config, {
        success: true,
        data: [
          {
            id: bannerId,
            title: 'Atelier Winter Archive',
            subtitle: 'Ưu đãi 20%',
            imageUrl: '/images/atelier-hero.png',
            mobileImageUrl: null,
            linkUrl: '/products',
            ctaLabel: 'Khám phá',
            displayOrder: 0,
            startsAt: '2026-12-17T00:00:00Z',
            endsAt: '2026-12-30T00:00:00Z',
          },
        ],
        error: null,
      });
    }

    if (config.url === '/v1/admin/banners' && config.method === 'get') {
      return jsonResponse(config, {
        success: true,
        data: {
          items: [],
          page: 0,
          size: 20,
          totalElements: 0,
          totalPages: 0,
          first: true,
          last: true,
        },
        error: null,
      });
    }

    if (config.url === '/v1/admin/banners' && config.method === 'post') {
      const body = JSON.parse(config.data);
      if (body.endsAt <= body.startsAt) {
        return jsonResponse(
          config,
          {
            success: false,
            data: null,
            error: {
              status: 400,
              code: 'INVALID_BANNER_SCHEDULE',
              message: 'Thời gian kết thúc phải sau thời gian bắt đầu',
              timestamp: '2026-12-18T12:00:00Z',
              path: config.url,
              fieldErrors: [],
            },
          },
          400,
        );
      }
      return jsonResponse(
        config,
        {
          success: true,
          data: {
            id: bannerId,
            ...body,
            displayStatus: 'ACTIVE',
          },
          error: null,
        },
        201,
      );
    }

    if (
      config.url === `/v1/admin/banners/${bannerId}/disable` &&
      config.method === 'patch'
    ) {
      return jsonResponse(config, {
        success: true,
        data: {
          id: bannerId,
          active: false,
          displayStatus: 'DISABLED',
        },
        error: null,
      });
    }

    if (
      config.url === `/v1/admin/banners/${bannerId}` &&
      config.method === 'delete'
    ) {
      return jsonResponse(config, {
        success: true,
        data: null,
        error: null,
      });
    }

    if (
      config.url === '/v1/admin/banners/missing-id' &&
      config.method === 'delete'
    ) {
      return jsonResponse(
        config,
        {
          success: false,
          data: null,
          error: {
            status: 404,
            code: 'BANNER_NOT_FOUND',
            message: 'Banner not found',
            timestamp: '2026-12-18T12:00:00Z',
            path: config.url,
            fieldErrors: [],
          },
        },
        404,
      );
    }

    return jsonResponse(
      config,
      {
        success: false,
        data: null,
        error: {
          status: 403,
          code: 'FORBIDDEN',
          message: 'Missing banner:write permission',
          timestamp: '2026-12-18T12:00:00Z',
          path: config.url,
          fieldErrors: [],
        },
      },
      403,
    );
  });

  const activeRes = await client.get('/v1/banners/active');
  assert.equal(activeRes.data.data.length, 1);
  assert.equal(activeRes.data.data[0].title, 'Atelier Winter Archive');

  const createdRes = await client.post('/v1/admin/banners', {
    title: 'New Promo',
    imageUrl: '/images/atelier-hero.png',
    linkUrl: '/products',
    displayOrder: 0,
    startsAt: '2026-12-18T00:00:00Z',
    endsAt: '2026-12-25T00:00:00Z',
    active: true,
  });
  assert.equal(createdRes.status, 201);
  assert.equal(createdRes.data.data.displayStatus, 'ACTIVE');

  const disabledRes = await client.patch(
    `/v1/admin/banners/${bannerId}/disable`,
  );
  assert.equal(disabledRes.data.data.displayStatus, 'DISABLED');

  const deletedRes = await client.delete(`/v1/admin/banners/${bannerId}`);
  assert.equal(deletedRes.status, 200);
  assert.equal(deletedRes.data.success, true);

  await assert.rejects(
    client.delete('/v1/admin/banners/missing-id'),
    (err) => err instanceof ApiRequestError && err.code === 'BANNER_NOT_FOUND',
  );

  await assert.rejects(
    client.post('/v1/admin/banners', {
      title: 'Bad Schedule',
      imageUrl: '/images/atelier-hero.png',
      linkUrl: '/products',
      displayOrder: 0,
      startsAt: '2026-12-25T00:00:00Z',
      endsAt: '2026-12-18T00:00:00Z',
      active: true,
    }),
    (err) =>
      err instanceof ApiRequestError && err.code === 'INVALID_BANNER_SCHEDULE',
  );

  await assert.rejects(
    client.get('/v1/admin/banners/stats'),
    (err) => err instanceof ApiRequestError && err.code === 'FORBIDDEN',
  );
});

test('video requires a desktop source and keeps the image fallback mandatory', () => {
  const form = {
    title: 'Sale',
    subtitle: '',
    linkUrl: '/products',
    displayOrder: '0',
    ctaLabel: '',
    imageUrl: '/cover.webp',
    mobileImageUrl: '',
    videoMode: true,
    mobileVideoUrl: 'https://example.com/phone.mp4',
    startsAtLocal: '2026-01-01T00:00',
    endsAtLocal: '2026-01-02T00:00',
  };
  assert.ok(validateBannerForm(form).videoUrl);
  assert.deepEqual(validateBannerForm({ ...form, videoMode: false }), {});
  const video = { ...form, videoUrl: 'https://example.com/desktop.mp4' };
  assert.deepEqual(validateBannerForm(video), {});
  assert.ok(validateBannerForm({ ...video, imageUrl: '' }).imageUrl);
});
