import { useQuery } from '@tanstack/react-query';
import { adminService } from './admin.service';
import type { AdminStats } from '../../shared/types';

export function useAdminStats() {
  const { data, isLoading, error, refetch } = useQuery<AdminStats>({
    queryKey: ['admin-stats'],
    queryFn:  () => adminService.getStats(),
  });

  return {
    stats:   data ?? null,
    loading: isLoading,
    error:   error ? (error as Error).message : '',
    refetch,
  };
}
