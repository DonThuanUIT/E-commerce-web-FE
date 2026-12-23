import { msg } from '../../../shared/i18n/language.ts';
import { axiosInstance } from '../../../config/axios';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import type { ApiResponse } from '../../../shared/types/apiType';

export interface Measurements {
  heightCm: number;
  weightKg: number;
  chest: number;
  waist: number;
  hip: number;
}

const endpoint = '/v1/customer-measurements';

function unwrap(response: ApiResponse<Measurements>) {
  if (!response.success || !response.data)
    throw new Error(msg('Invalid measurement response'));
  return response.data;
}

export async function getMeasurements(signal: AbortSignal) {
  try {
    const response = await axiosInstance.get<ApiResponse<Measurements>>(
      endpoint,
      { signal },
    );
    return unwrap(response.data);
  } catch (error) {
    if (
      error instanceof ApiRequestError &&
      error.code === 'MEASUREMENT_NOT_FOUND'
    )
      return null;
    throw error;
  }
}

export async function saveMeasurements(values: Measurements) {
  const response = await axiosInstance.put<ApiResponse<Measurements>>(
    endpoint,
    values,
  );
  return unwrap(response.data);
}
