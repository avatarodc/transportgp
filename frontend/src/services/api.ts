import type {
  LoginResponse, User, Transporter, TransporterFilters,
  Order, CreateOrderPayload, OrderStatus, PaginatedResponse,
  Appointment, CreateAppointmentPayload, AppointmentStatus,
  Destination, UpdateProfilePayload, AdminStats, AdminOrder, AdminTransporter,
  OrderLocation,
} from '../types';

const BASE_URL = '/api';
const TOKEN_KEY   = 'gp_token';
const REFRESH_KEY = 'gp_refresh_token';

type ApiError = { error?: string; details?: { field: string; message: string }[] };

const FIELD_LABELS: Record<string, string> = {
  name:           'Nom',
  email:          'Email',
  password:       'Mot de passe',
  phone:          'Téléphone',
  origin:         'Ville de départ',
  destination:    'Destination',
  weight:         'Poids',
  transporter_id: 'Transporteur',
  description:    'Description',
  order_id:       'Commande',
  date:           'Date',
  time:           'Heure',
  address:        'Adresse',
};

function buildError(data: ApiError, fallback = 'Erreur serveur.'): Error {
  if (data.details?.length) {
    const msgs = data.details.map(d => {
      const label = d.field !== 'body' ? (FIELD_LABELS[d.field] ?? d.field) + ' : ' : '';
      return label + d.message;
    });
    return new Error(msgs.join('\n'));
  }
  return new Error(data.error ?? fallback);
}

function getToken(): string | null        { return localStorage.getItem(TOKEN_KEY); }
function getRefreshToken(): string | null { return localStorage.getItem(REFRESH_KEY); }

let isRefreshing = false;
let refreshQueue: Array<(token: string) => void> = [];

function flushQueue(token: string) {
  refreshQueue.forEach(cb => cb(token));
  refreshQueue = [];
}

async function doRefresh(): Promise<string> {
  const rt = getRefreshToken();
  if (!rt) throw new Error('Session expirée. Veuillez vous reconnecter.');

  const res  = await fetch(`${BASE_URL}/auth/refresh`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ refreshToken: rt }),
  });
  const data = await res.json() as LoginResponse & { error?: string };
  if (!res.ok) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    throw new Error(data.error ?? 'Session expirée.');
  }
  localStorage.setItem(TOKEN_KEY,   data.token);
  localStorage.setItem(REFRESH_KEY, data.refreshToken);
  return data.token;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method, headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Auto-refresh sur 401 si on a un refresh token
  if (res.status === 401 && getRefreshToken()) {
    if (isRefreshing) {
      return new Promise<T>((resolve, reject) => {
        refreshQueue.push(async (newToken: string) => {
          try {
            const h = { ...headers, Authorization: `Bearer ${newToken}` };
            const retry = await fetch(`${BASE_URL}${path}`, {
              method, headers: h,
              body: body !== undefined ? JSON.stringify(body) : undefined,
            });
            const retryData = await retry.json() as T & ApiError;
            if (!retry.ok) reject(buildError(retryData as ApiError));
            else resolve(retryData);
          } catch (e) { reject(e); }
        });
      });
    }

    isRefreshing = true;
    try {
      const newToken = await doRefresh();
      flushQueue(newToken);
      headers['Authorization'] = `Bearer ${newToken}`;
      const retry = await fetch(`${BASE_URL}${path}`, {
        method, headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const retryData = await retry.json() as T & ApiError;
      if (!retry.ok) throw buildError(retryData as ApiError);
      return retryData;
    } finally {
      isRefreshing = false;
    }
  }

  const data = await res.json() as T & ApiError;
  if (!res.ok) throw buildError(data as ApiError);
  return data;
}

export const api = {
  // ── Auth ─────────────────────────────────────────────────────
  login: (email: string, password: string) =>
    request<LoginResponse>('POST', '/auth/login', { email, password }),

  register: (name: string, email: string, password: string, phone: string, role: string) =>
    request<LoginResponse>('POST', '/auth/register', { name, email, password, phone, role }),

  logout: (refreshToken: string) =>
    request<{ message: string }>('POST', '/auth/logout', { refreshToken }),

  me: () =>
    request<User>('GET', '/auth/me'),

  updateProfile: (data: UpdateProfilePayload) =>
    request<User>('PATCH', '/auth/profile', data),

  // ── Transporters ─────────────────────────────────────────────
  getTransporters: (params: TransporterFilters = {}) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString();
    return request<Transporter[]>('GET', `/transporters${qs ? '?' + qs : ''}`);
  },

  getTransporter: (id: number) =>
    request<Transporter>('GET', `/transporters/${id}`),

  // ── Orders ───────────────────────────────────────────────────
  getOrders: (page = 1, limit = 10) =>
    request<PaginatedResponse<Order>>('GET', `/orders?page=${page}&limit=${limit}`),

  getOrder: (id: string) =>
    request<Order>('GET', `/orders/${id}`),

  createOrder: (data: CreateOrderPayload) =>
    request<Order>('POST', '/orders', data),

  updateStatus: (id: string, status: OrderStatus, note?: string) =>
    request<Order>('PATCH', `/orders/${id}/status`, { status, note }),

  getOrderLocation: (id: string) =>
    request<OrderLocation>('GET', `/orders/${id}/location`),

  // ── Appointments ─────────────────────────────────────────────
  getAppointments: (page = 1, limit = 10) =>
    request<PaginatedResponse<Appointment>>('GET', `/appointments?page=${page}&limit=${limit}`),

  createAppointment: (data: CreateAppointmentPayload) =>
    request<Appointment>('POST', '/appointments', data),

  updateApptStatus: (id: string, status: AppointmentStatus) =>
    request<Appointment>('PATCH', `/appointments/${id}/status`, { status }),

  // ── Destinations ─────────────────────────────────────────────
  getDestinations: () =>
    request<Destination[]>('GET', '/destinations'),

  addDestination: (name: string, region?: string) =>
    request<Destination>('POST', '/destinations', { name, region }),

  updateDestination: (id: number, data: Partial<Pick<Destination, 'name' | 'region' | 'active'>>) =>
    request<Destination>('PATCH', `/destinations/${id}`, data),

  deleteDestination: (id: number) =>
    request<{ message: string; destination: Destination }>('DELETE', `/destinations/${id}`),

  // ── Transporter dashboard ────────────────────────────────────
  transporter: {
    getProfile: () =>
      request<import('../types').AdminTransporter>('GET', '/transporter/profile'),

    getOrders: (page = 1, limit = 10) =>
      request<import('../types').PaginatedResponse<import('../types').TransporterOrder>>('GET', `/transporter/orders?page=${page}&limit=${limit}`),

    updateOrderStatus: (id: string, status: import('../types').OrderStatus, note?: string) =>
      request<import('../types').Order>('PATCH', `/transporter/orders/${id}/status`, { status, note }),

    updateLocation: (id: string, latitude: number, longitude: number) =>
      request<{ message: string; latitude: number; longitude: number }>('PATCH', `/transporter/orders/${id}/location`, { latitude, longitude }),
  },

  // ── Admin ─────────────────────────────────────────────────────
  admin: {
    getStats: () =>
      request<AdminStats>('GET', '/admin/stats'),

    getUsers: (page = 1, limit = 20) =>
      request<PaginatedResponse<User>>('GET', `/admin/users?page=${page}&limit=${limit}`),

    setUserRole: (id: number, role: string) =>
      request<User>('PATCH', `/admin/users/${id}/role`, { role }),

    setUserActive: (id: number, active: boolean) =>
      request<User>('PATCH', `/admin/users/${id}/active`, { active }),

    getOrders: (page = 1, limit = 20) =>
      request<PaginatedResponse<AdminOrder>>('GET', `/admin/orders?page=${page}&limit=${limit}`),

    getTransporters: () =>
      request<AdminTransporter[]>('GET', '/admin/transporters'),

    createTransporter: (data: object) =>
      request<AdminTransporter>('POST', '/admin/transporters', data),

    updateTransporter: (id: number, data: object) =>
      request<AdminTransporter>('PATCH', `/admin/transporters/${id}`, data),

    deleteTransporter: (id: number) =>
      request<{ message: string }>('DELETE', `/admin/transporters/${id}`),
  },
} as const;
