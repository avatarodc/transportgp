import { useQuery } from '@tanstack/react-query';
import { adminService } from './admin.service';
import type { AdminOrder, PaginatedResponse } from '../../shared/types';

export function useAdminOrders(page: number, limit: number) {
  const { data, isLoading, error, refetch } = useQuery<PaginatedResponse<AdminOrder>>({
    queryKey: ['admin-orders', page, limit],
    queryFn:  () => adminService.getOrders(page, limit),
    placeholderData: prev => prev,
  });

  return {
    orders:  data?.data    ?? [],
    total:   data?.meta.total ?? 0,
    loading: isLoading,
    error:   error ? (error as Error).message : '',
    refetch,
  };
}
