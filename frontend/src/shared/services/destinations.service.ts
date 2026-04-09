import { httpClient } from '../lib/httpClient';
import type { Destination } from '../types';

export const destinationsService = {
  getAll: () =>
    httpClient.get<Destination[]>('/destinations').then(r => r.data),

  create: (name: string, region?: string) =>
    httpClient.post<Destination>('/destinations', { name, region }).then(r => r.data),

  update: (id: number, data: Partial<Pick<Destination, 'name' | 'region' | 'active'>>) =>
    httpClient.patch<Destination>(`/destinations/${id}`, data).then(r => r.data),

  delete: (id: number) =>
    httpClient.delete<{ message: string; destination: Destination }>(`/destinations/${id}`).then(r => r.data),
};
