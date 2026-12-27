import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogTitle } from '../src/features/catalog/utils/catalogTitle.ts';

const page = { categoryMissing: false, keyword: '' };

test('names an unknown category as not found', () => {
  assert.equal(
    catalogTitle({
      ...page,
      categorySlug: 'khong-co-danh-muc',
      categoryMissing: true,
    }),
    'Không tìm thấy danh mục này',
  );
  assert.equal(
    catalogTitle({
      categorySlug: 'khong-co-danh-muc',
      categoryMissing: true,
      keyword: 'áo',
    }),
    'Không tìm thấy danh mục này',
  );
});

test('does not call a category that is still loading "all products"', () => {
  assert.equal(catalogTitle({ ...page, categorySlug: 'dam-nu' }), 'Sản phẩm');
});

test('keeps the titles of a category, a search and all products', () => {
  assert.equal(
    catalogTitle({ ...page, categorySlug: 'dam-nu', categoryName: 'Đầm' }),
    'Đầm',
  );
  assert.equal(
    catalogTitle({ ...page, keyword: 'áo len' }),
    'Kết quả tìm kiếm: "áo len"',
  );
  assert.equal(catalogTitle(page), 'Tất cả sản phẩm');
});
