import { useQuery } from '@tanstack/react-query';
import { appointmentsService } from './appointments.service';
import type { Appointment, PaginatedResponse } from '../../shared/types';

export function useAppointments(page = 1, limit = 10) {
  const { data, isLoading, error, refetch } = useQuery<PaginatedResponse<Appointment>>({
    queryKey: ['appointments', page, limit],
    queryFn:  () => appointmentsService.getAll(page, limit),
    placeholderData: prev => prev,
  });

  return {
    appointments: data?.data       ?? [],
    total:        data?.meta.total ?? 0,
    loading:      isLoading,
    error:        error ? (error as Error).message : '',
    refetch,
  };
}
