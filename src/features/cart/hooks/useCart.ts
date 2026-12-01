import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import { cartService } from '../services/cartService';
import type { Cart } from '../types/cartType';
import { guestCartTokenStorage } from '../utils/guestCartTokenStorage';

export const guestCartKey = ['cart', 'guest'] as const;
const customerCartKey = (id: string) => ['cart', 'customer', id] as const;

export function customerCartQuery(id: string) {
  return queryOptions({
    queryKey: customerCartKey(id),
    queryFn: ({ signal }) => cartService.get(null, signal),
  });
}

function useCartIdentity() {
  return customerTokenStorage.getAccessToken()
    ? (customerTokenStorage.getCustomerProfile()?.id ?? 'signed-in')
    : null;
}

export function useCart() {
  const customerId = useCartIdentity();
  return useQuery({
    queryKey: customerId ? customerCartKey(customerId) : guestCartKey,
    queryFn: ({ signal }) =>
      cartService.get(customerId ? null : guestCartTokenStorage.get(), signal),
  });
}

export function useCartMutations() {
  const queryClient = useQueryClient();
  const customerId = useCartIdentity();
  const queryKey = customerId ? customerCartKey(customerId) : guestCartKey;
  const getGuestToken = () => (customerId ? null : guestCartTokenStorage.get());
  const scope = { id: queryKey.join(':') };
  const onSuccess = async (cart: Cart) => {
    if (
      !customerId &&
      cart.guestToken &&
      !customerTokenStorage.getAccessToken()
    ) {
      guestCartTokenStorage.set(cart.guestToken);
    }
    await queryClient.cancelQueries({ queryKey, exact: true });
    queryClient.setQueryData(queryKey, cart);
  };
  const add = useMutation({
    scope,
    onSuccess,
    mutationFn: ({
      variantId,
      quantity,
    }: {
      variantId: string;
      quantity: number;
    }) => cartService.add(variantId, quantity, getGuestToken()),
  });
  const update = useMutation({
    scope,
    onSuccess,
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) =>
      cartService.update(id, quantity, getGuestToken()),
  });
  const remove = useMutation({
    scope,
    onSuccess,
    mutationFn: (id: string) => cartService.remove(id, getGuestToken()),
  });
  return { add, update, remove };
}
