import { useQuery } from '@tanstack/react-query';
import { ordersService } from './orders.service';
import type { Order, PaginatedResponse } from '../../shared/types';

export function useOrders(page = 1, limit = 10) {
  const { data, isLoading, error, refetch } = useQuery<PaginatedResponse<Order>>({
    queryKey: ['orders', page, limit],
    queryFn:  () => ordersService.getAll(page, limit),
    placeholderData: prev => prev,
  });

  return {
    orders:  data?.data       ?? [],
    total:   data?.meta.total ?? 0,
    loading: isLoading,
    error:   error ? (error as Error).message : '',
    refetch,
  };
}
