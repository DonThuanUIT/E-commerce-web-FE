import type { AdminCustomerQueryParams } from '../types/adminCustomerType';

/**
 * Normalizes optional customer search and filter parameters before sending to Axios.
 */
export function buildAdminCustomerQueryParams(
  params: AdminCustomerQueryParams = {},
): Record<string, string | number> {
  const cleaned: Record<string, string | number> = {};

  if (params.keyword && params.keyword.trim()) {
    cleaned.keyword = params.keyword.trim();
  }
  if (params.email && params.email.trim()) {
    cleaned.email = params.email.trim();
  }
  if (params.phone && params.phone.trim()) {
    cleaned.phone = params.phone.trim();
  }
  if (
    params.status &&
    params.status.trim() &&
    params.status.trim().toUpperCase() !== 'ALL'
  ) {
    cleaned.status = params.status.trim().toUpperCase();
  }
  if (typeof params.page === 'number' && params.page >= 0) {
    cleaned.page = params.page;
  }
  if (typeof params.size === 'number' && params.size > 0) {
    cleaned.size = params.size;
  }
  if (params.sort && params.sort.trim()) {
    cleaned.sort = params.sort.trim();
  }

  return cleaned;
}
