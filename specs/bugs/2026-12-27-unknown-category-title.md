---
bug: 2026-12-27-unknown-category-title
status: fixed
severity: low
related_spec:
---

# Bug: An unknown category is titled "Tất cả sản phẩm" (BUG-12, TC-56)

## Report

- **Expected**: the page says that the category does not exist.
- **Actual**: the title is "Tất cả sản phẩm" above an English backend message.
- **Environment**: `dev` at ca6fdc3, local backend.

## Reproduce

Open `/categories/khong-co-danh-muc`.

## Root Cause

`ProductCatalog.tsx` used "All products" whenever the category had not loaded, including
when the backend answered 404.

**Blast radius**: the same title also flashed while a real category was loading.

## Fix

- Choose the title in `src/features/catalog/utils/catalogTitle.ts`.
- On a 404, `ProductCatalog.tsx` explains the problem and links to all products.

## Regression Test

- `tests/catalogTitle.test.mjs`: returned "Tất cả sản phẩm" before the fix.

## Follow-ups

- Other English backend messages belong to BUG-10.
