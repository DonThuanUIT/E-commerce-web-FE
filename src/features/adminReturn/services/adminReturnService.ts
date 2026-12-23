import { msg } from '../../../shared/i18n/language.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import { staffAxios } from '../../staffAuth/services/staffAxios.ts';
import type {
  AdminReturnAction,
  AdminReturnDetail,
  AdminReturnPage,
  AdminReturnQuery,
} from '../types/adminReturnType';

const BASE_URL = '/v1/admin/returns';

function unwrap<T>(response: { data: ApiResponse<T> }, fallback: string): T {
  if (response.data?.success && response.data.data) return response.data.data;
  throw new Error(response.data?.error?.message || fallback);
}

/** Staff return processing API (`/api/v1/admin/returns`, US-25). */
export const adminReturnService = {
  async getReturns(
    query: AdminReturnQuery,
    signal?: AbortSignal,
  ): Promise<AdminReturnPage> {
    const response = await staffAxios.get<ApiResponse<AdminReturnPage>>(
      BASE_URL,
      {
        params: {
          ...query,
          q: query.q?.trim() || undefined,
          status: query.status || undefined,
          type: query.type || undefined,
        },
        signal,
      },
    );
    return unwrap(response, msg('Could not load returns.'));
  },

  async getReturn(
    returnId: string,
    signal?: AbortSignal,
  ): Promise<AdminReturnDetail> {
    const response = await staffAxios.get<ApiResponse<AdminReturnDetail>>(
      `${BASE_URL}/${encodeURIComponent(returnId)}`,
      { signal },
    );
    return unwrap(response, msg('Could not load return details.'));
  },

  async process({
    returnId,
    action,
    body,
  }: { returnId: string } & AdminReturnAction): Promise<AdminReturnDetail> {
    const response = await staffAxios.post<ApiResponse<AdminReturnDetail>>(
      `${BASE_URL}/${encodeURIComponent(returnId)}/${action}`,
      body,
    );
    return unwrap(response, msg('Could not update return.'));
  },
};
