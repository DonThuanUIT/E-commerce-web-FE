import { useQuery } from '@tanstack/react-query';
import { authService } from '../services/authService';
import type { OAuthProvider } from '../types/auth';
import { OAUTH_BRANDS } from '../utils/oauthBrands';

/**
 * Reads the social login providers customers can use now.
 *
 * @returns {OAuthProvider[]} Empty while loading, when there are none and when the
 * list cannot be read.
 */
export function useOAuthProviders(): OAuthProvider[] {
  const { data } = useQuery({
    queryKey: ['oauth-providers'],
    queryFn: ({ signal }) => authService.getOAuthProviders(signal),
    retry: false,
    staleTime: Infinity,
  });
  return (data ?? []).filter(({ provider }) =>
    Object.hasOwn(OAUTH_BRANDS, provider),
  );
}
