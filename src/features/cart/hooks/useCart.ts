import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage.ts';
import { cartService } from '../services/cartService.ts';
import {
  EMPTY_CART,
  type AddCartItemPayload,
  type Cart,
  type UpdateCartItemPayload,
} from '../types/cartType.ts';

export const CART_QUERY_KEY = ['cart'] as const;

export const GUEST_CART_QUERY_KEY = [...CART_QUERY_KEY, 'guest'] as const;

export function cartQueryOptions(customerId?: string) {
  return queryOptions({
    queryKey: customerId
      ? ([...CART_QUERY_KEY, 'customer', customerId] as const)
      : GUEST_CART_QUERY_KEY,
    queryFn: ({ signal }) => cartService.getCart(signal),
    staleTime: 1000 * 30,
    retry: 1,
  });
}

export function useCart() {
  const queryClient = useQueryClient();
  const customerId = customerTokenStorage.getAccessToken()
    ? (customerTokenStorage.getCustomerProfile()?.id ?? 'signed-in')
    : undefined;
  const options = cartQueryOptions(customerId);
  const query = useQuery(options);
  const scope = { id: options.queryKey.join(':') };

  const syncCartCache = async (updatedCart: Cart) => {
    await queryClient.cancelQueries({
      queryKey: options.queryKey,
      exact: true,
    });
    queryClient.setQueryData(options.queryKey, updatedCart);
  };

  const addMutation = useMutation({
    scope,
    mutationFn: (payload: AddCartItemPayload) => cartService.addItem(payload),
    onSuccess: syncCartCache,
  });

  const updateMutation = useMutation({
    scope,
    mutationFn: ({
      itemId,
      payload,
    }: {
      itemId: string;
      payload: UpdateCartItemPayload;
    }) => cartService.updateItemQuantity(itemId, payload),
    onSuccess: syncCartCache,
  });

  const removeMutation = useMutation({
    scope,
    mutationFn: (itemId: string) => cartService.removeItem(itemId),
    onSuccess: syncCartCache,
  });

  const cart = query.data ?? EMPTY_CART;

  return {
    cart,
    items: cart.items,
    itemCount: cart.itemCount,
    subtotal: cart.subtotal,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    addItem: addMutation.mutateAsync,
    isAdding: addMutation.isPending,
    updateQuantity: (itemId: string, quantity: number) =>
      updateMutation.mutateAsync({ itemId, payload: { quantity } }),
    isUpdating: updateMutation.isPending,
    removeItem: removeMutation.mutateAsync,
    isRemoving: removeMutation.isPending,
  };
}
