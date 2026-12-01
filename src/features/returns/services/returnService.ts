import { axiosInstance } from '../../../config/axios';
import type { ApiResponse } from '../../../shared/types/apiType';
import type { ReturnCommand, ReturnReceipt } from '../types/returnType';

export const returnService = {
  async create(command: ReturnCommand) {
    const { data } = await axiosInstance.post<ApiResponse<ReturnReceipt>>(
      '/v1/returns',
      command,
    );
    if (!data.success) throw new Error(data.error.message);
    return data.data;
  },
};
