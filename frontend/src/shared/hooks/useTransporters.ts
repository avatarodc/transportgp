import { useQuery } from '@tanstack/react-query';
import { transportersService } from '../services';
import type { Transporter, TransporterFilters } from '../types';

export function useTransporters(filters: TransporterFilters = {}) {
  const { data, isLoading, error, refetch } = useQuery<Transporter[]>({
    queryKey: ['transporters', filters],
    queryFn:  () => transportersService.getAll(filters),
  });

  return {
    transporters: data    ?? [],
    loading:      isLoading,
    error:        error ? (error as Error).message : '',
    refetch,
  };
}
