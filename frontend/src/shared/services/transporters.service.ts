import { httpClient } from '../lib/httpClient';
import type { Transporter, TransporterFilters } from '../types';

export const transportersService = {
  getAll: (filters: TransporterFilters = {}) => {
    const qs = new URLSearchParams(filters as Record<string, string>).toString();
    return httpClient.get<Transporter[]>(`/transporters${qs ? '?' + qs : ''}`).then(r => r.data);
  },

  getById: (id: number) =>
    httpClient.get<Transporter>(`/transporters/${id}`).then(r => r.data),
};
