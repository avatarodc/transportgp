import { httpClient } from '../../shared/lib/httpClient';
import type {
  Order, CreateOrderPayload, OrderStatus,
  PaginatedResponse, OrderLocation,
} from '../../shared/types';

export const ordersService = {
  getAll: (page = 1, limit = 10) =>
    httpClient.get<PaginatedResponse<Order>>(`/orders?page=${page}&limit=${limit}`).then(r => r.data),

  getById: (id: string) =>
    httpClient.get<Order>(`/orders/${id}`).then(r => r.data),

  create: (data: CreateOrderPayload) =>
    httpClient.post<Order>('/orders', data).then(r => r.data),

  updateStatus: (id: string, status: OrderStatus, note?: string) =>
    httpClient.patch<Order>(`/orders/${id}/status`, { status, note }).then(r => r.data),

  getLocation: (id: string) =>
    httpClient.get<OrderLocation>(`/orders/${id}/location`).then(r => r.data),
};
