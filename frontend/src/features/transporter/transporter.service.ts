import { httpClient } from '../../shared/lib/httpClient';
import type {
  AdminTransporter, PaginatedResponse,
  TransporterOrder, Order, OrderStatus,
} from '../../shared/types';

/** Service dédié au tableau de bord transporteur (rôle transporter). */
export const transporterService = {
  getProfile: () =>
    httpClient.get<AdminTransporter>('/transporter/profile').then(r => r.data),

  getOrders: (page = 1, limit = 10) =>
    httpClient.get<PaginatedResponse<TransporterOrder>>(`/transporter/orders?page=${page}&limit=${limit}`).then(r => r.data),

  updateOrderStatus: (id: string, status: OrderStatus, note?: string) =>
    httpClient.patch<Order>(`/transporter/orders/${id}/status`, { status, note }).then(r => r.data),

  updateLocation: (id: string, latitude: number, longitude: number) =>
    httpClient.patch<{ message: string; latitude: number; longitude: number }>(
      `/transporter/orders/${id}/location`,
      { latitude, longitude },
    ).then(r => r.data),
};
