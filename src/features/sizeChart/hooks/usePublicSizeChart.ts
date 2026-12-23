import { msg } from '../../../shared/i18n/language.ts';
import { useQuery } from '@tanstack/react-query';
import { axiosInstance } from '../../../config/axios';
import { createPublicSizeChartService } from '../services/publicSizeChartService';

const publicSizeChartService = createPublicSizeChartService(axiosInstance);

/**
 * Loads a size chart for shoppers, cached apart from the staff size chart queries.
 *
 * @param {string | null} id - Size chart ID, or null when the product has none.
 * @returns {UseQueryResult<SizeChart, Error>} Chart, loading/error state and refetch.
 * Without an ID nothing is requested and the query stays pending.
 */
export function usePublicSizeChart(id: string | null) {
  return useQuery({
    queryKey: ['size-chart', id],
    queryFn: ({ signal }) => {
      if (!id) throw new Error(msg('Missing size chart ID'));
      return publicSizeChartService.getSizeChart(id, signal);
    },
    enabled: Boolean(id),
  });
}
