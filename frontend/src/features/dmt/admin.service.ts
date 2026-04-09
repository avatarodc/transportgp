import { httpClient } from '../../shared/lib/httpClient';
import type {
  AdminStats, AdminOrder, AdminTransporter, AdminAppointment,
  User, PaginatedResponse,
} from '../../shared/types';

export const adminService = {
  // ── Statistiques ──────────────────────────────────────────────────────
  getStats: () =>
    httpClient.get<AdminStats>('/admin/stats').then(r => r.data),

  // ── Utilisateurs ──────────────────────────────────────────────────────
  getUsers: (page = 1, limit = 20, role?: string) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (role) params.set('role', role);
    return httpClient.get<PaginatedResponse<User>>(`/admin/users?${params}`).then(r => r.data);
  },

  setUserRole: (id: number, role: string) =>
    httpClient.patch<User>(`/admin/users/${id}/role`, { role }).then(r => r.data),

  setUserActive: (id: number, active: boolean) =>
    httpClient.patch<User>(`/admin/users/${id}/active`, { active }).then(r => r.data),

  // ── Rendez-vous ───────────────────────────────────────────────────────
  getAppointments: (page = 1, limit = 20) =>
    httpClient.get<PaginatedResponse<AdminAppointment>>(`/admin/appointments?page=${page}&limit=${limit}`).then(r => r.data),

  updateAppointmentStatus: (id: string, status: string) =>
    httpClient.patch(`/admin/appointments/${id}/status`, { status }).then(r => r.data),

  // ── Commandes ─────────────────────────────────────────────────────────
  getOrders: (page = 1, limit = 20) =>
    httpClient.get<PaginatedResponse<AdminOrder>>(`/admin/orders?page=${page}&limit=${limit}`).then(r => r.data),

  // ── Transporteurs ─────────────────────────────────────────────────────
  getTransporters: () =>
    httpClient.get<AdminTransporter[]>('/admin/transporters').then(r => r.data),

  createTransporter: (data: object) =>
    httpClient.post<AdminTransporter>('/admin/transporters', data).then(r => r.data),

  updateTransporter: (id: number, data: object) =>
    httpClient.patch<AdminTransporter>(`/admin/transporters/${id}`, data).then(r => r.data),

  deleteTransporter: (id: number) =>
    httpClient.delete<{ message: string }>(`/admin/transporters/${id}`).then(r => r.data),
};
