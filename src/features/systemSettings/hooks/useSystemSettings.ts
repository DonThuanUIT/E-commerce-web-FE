import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '../../../config/axios';
import { staffAxios } from '../../staffAuth/services/staffAxios';
import {
  createAdminSystemSettingsService,
  createStoreSettingsService,
} from '../services/systemSettingsService';
import type {
  SystemSettings,
  UpdateSystemSettingsPayload,
} from '../types/systemSettingsType';

/** Admin settings API bound to the authenticated staff client. */
export const adminSystemSettingsService =
  createAdminSystemSettingsService(staffAxios);

/** Public store policy API bound to the storefront client. */
export const storeSettingsService = createStoreSettingsService(axiosInstance);

const ADMIN_SETTINGS_KEY = ['admin-system-settings'] as const;
const STORE_SETTINGS_KEY = ['store-settings'] as const;

/**
 * Loads the admin view of the store settings.
 *
 * @returns Query result holding {@link SystemSettings}.
 */
export function useAdminSystemSettings() {
  return useQuery({
    queryKey: ADMIN_SETTINGS_KEY,
    queryFn: ({ signal }) => adminSystemSettingsService.getSettings(signal),
  });
}

/**
 * Saves the store settings. On success the admin cache is replaced with the
 * saved values and the storefront policy is refetched so cart and checkout
 * show the new fee in this browser too.
 *
 * @returns Mutation taking an {@link UpdateSystemSettingsPayload}.
 */
export function useUpdateSystemSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateSystemSettingsPayload) =>
      adminSystemSettingsService.updateSettings(payload),
    onSuccess: (saved: SystemSettings) => {
      queryClient.setQueryData(ADMIN_SETTINGS_KEY, saved);
      void queryClient.invalidateQueries({ queryKey: STORE_SETTINGS_KEY });
    },
  });
}

/**
 * Loads the public shipping, return and payment policy for cart and checkout.
 *
 * Refetches when the window regains focus and after one minute so a change saved
 * by an administrator reaches open storefront tabs; the server still recomputes
 * every amount when the order is placed.
 *
 * @returns Query result holding the store settings.
 */
export function useStoreSettings() {
  return useQuery({
    queryKey: STORE_SETTINGS_KEY,
    queryFn: ({ signal }) => storeSettingsService.getStoreSettings(signal),
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });
}
