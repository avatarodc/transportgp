import { httpClient } from '../../shared/lib/httpClient';
import type {
  Appointment, CreateAppointmentPayload,
  AppointmentStatus, PaginatedResponse,
} from '../../shared/types';

export const appointmentsService = {
  getAll: (page = 1, limit = 10) =>
    httpClient.get<PaginatedResponse<Appointment>>(`/appointments?page=${page}&limit=${limit}`).then(r => r.data),

  create: (data: CreateAppointmentPayload) =>
    httpClient.post<Appointment>('/appointments', data).then(r => r.data),

  updateStatus: (id: string, status: AppointmentStatus) =>
    httpClient.patch<Appointment>(`/appointments/${id}/status`, { status }).then(r => r.data),
};
