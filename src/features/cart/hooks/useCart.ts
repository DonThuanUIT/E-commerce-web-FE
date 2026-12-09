import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import { cartService } from '../services/cartService';
import {
  EMPTY_CART,
  type AddCartItemPayload,
  type Cart,
  type UpdateCartItemPayload,
} from '../types/cartType';

export const CART_QUERY_KEY = ['cart'] as const;

export function useCart() {
  const queryClient = useQueryClient();
  const authIdentity = customerTokenStorage.getAccessToken()
    ? 'customer'
    : 'guest';

  const query = useQuery<Cart>({
    queryKey: [...CART_QUERY_KEY, authIdentity],
    queryFn: ({ signal }) => cartService.getCart(signal),
    staleTime: 1000 * 30,
    retry: 1,
  });

  const syncCartCache = (updatedCart: Cart) => {
    queryClient.setQueryData([...CART_QUERY_KEY, authIdentity], updatedCart);
  };

  const addMutation = useMutation({
    mutationFn: (payload: AddCartItemPayload) => cartService.addItem(payload),
    onSuccess: syncCartCache,
  });

  const updateMutation = useMutation({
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
