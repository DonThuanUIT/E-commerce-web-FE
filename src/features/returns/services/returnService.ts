import { msg } from '../../../shared/i18n/language.ts';
import { axiosInstance } from '../../../config/axios';
import type { ApiResponse } from '../../../shared/types/apiType';
import type {
  CreateReturnRequestPayload,
  ReturnRequestDetail,
  ReturnRequestSummary,
} from '../types/returnType';

/**
 * Service communicating with Customer Returns APIs (`/api/v1/returns`, US-24).
 */
export const returnService = {
  async createReturnRequest(
    payload: CreateReturnRequestPayload,
  ): Promise<ReturnRequestDetail> {
    const response = await axiosInstance.post<ApiResponse<ReturnRequestDetail>>(
      '/v1/returns',
      payload,
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message ||
        msg('Could not submit return. Try again.'),
    );
  },

  async getMyReturnRequests(
    signal?: AbortSignal,
  ): Promise<ReturnRequestSummary[]> {
    const response = await axiosInstance.get<
      ApiResponse<ReturnRequestSummary[]>
    >('/v1/returns', { signal });

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || msg('Could not load returns.'),
    );
  },

  async getMyReturnRequestDetail(
    returnId: string,
    signal?: AbortSignal,
  ): Promise<ReturnRequestDetail> {
    const response = await axiosInstance.get<ApiResponse<ReturnRequestDetail>>(
      `/v1/returns/${encodeURIComponent(returnId)}`,
      { signal },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || msg('Could not load return details.'),
    );
  },
};
