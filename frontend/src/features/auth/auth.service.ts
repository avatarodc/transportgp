import { httpClient } from '../../shared/lib/httpClient';
import type { LoginResponse, User, UpdateProfilePayload } from '../../shared/types';

export const authService = {
  login: (email: string, password: string) =>
    httpClient.post<LoginResponse>('/auth/login', { email, password }).then(r => r.data),

  register: (name: string, email: string, password: string, phone: string, role: string) =>
    httpClient.post<LoginResponse>('/auth/register', { name, email, password, phone, role }).then(r => r.data),

  refresh: () =>
    httpClient.post<LoginResponse>('/auth/refresh').then(r => r.data),

  logout: () =>
    httpClient.post<{ message: string }>('/auth/logout').then(r => r.data),

  me: () =>
    httpClient.get<User>('/auth/me').then(r => r.data),

  updateProfile: (data: UpdateProfilePayload) =>
    httpClient.patch<User>('/auth/profile', data).then(r => r.data),
};
