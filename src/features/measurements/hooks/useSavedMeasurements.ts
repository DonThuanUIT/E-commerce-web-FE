import { useQuery } from '@tanstack/react-query';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import { getMeasurements } from '../services/measurementService';

/**
 * Reads the signed-in customer's saved measurements for display only.
 *
 * It has its own cache entry on purpose: the measurement form fills its inputs
 * from the `measurements` entry once, so keeping that entry alive from here
 * would show old numbers after saving. Every mount asks the server again.
 *
 * @returns {UseQueryResult<Measurements | null, Error>} Saved values, or null
 * when there are none. Signed-out visitors send no request and stay pending.
 */
export function useSavedMeasurements() {
  const customerId = customerTokenStorage.getCustomerProfile()?.id;
  return useQuery({
    queryKey: ['saved-measurements', customerId],
    queryFn: ({ signal }) => getMeasurements(signal),
    enabled: Boolean(customerTokenStorage.getAccessToken()),
    retry: false,
    staleTime: 0,
  });
}
