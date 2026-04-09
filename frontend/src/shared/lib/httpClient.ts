/**
 * httpClient — instance Axios centrale.
 *
 * Responsabilités :
 *  - Injection automatique du Bearer token
 *  - Refresh token silencieux sur 401
 *  - Normalisation des erreurs serveur → Error JS standard
 *  - Tous les services héritent de cette instance
 */
import axios, { type AxiosInstance, type AxiosError } from 'axios';

// ── Constantes ────────────────────────────────────────────────────────────
const ACCESS_TOKEN_KEY = 'gp_access_token';
const PUBLIC_AUTH_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
]);

type ServerError = {
  error?:   string;
  details?: { field: string; message: string }[];
};

type RefreshResponse = {
  token: string;
};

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

function formatError(data: ServerError): Error {
  if (data?.details?.length) {
    const msgs = data.details.map(d => {
      const label = d.field !== 'body' ? `${FIELD_LABELS[d.field] ?? d.field} : ` : '';
      return label + d.message;
    });
    return new Error(msgs.join('\n'));
  }
  return new Error(data?.error ?? 'Erreur serveur.');
}

function getRequestPath(url?: string): string {
  if (!url) return '';
  return url.replace(/^https?:\/\/[^/]+/i, '').replace(/^\/api/, '').split('?')[0] ?? '';
}

function isPublicAuthRequest(url?: string): boolean {
  return PUBLIC_AUTH_PATHS.has(getRequestPath(url));
}

let accessToken: string | null = typeof window !== 'undefined'
  ? window.sessionStorage.getItem(ACCESS_TOKEN_KEY)
  : null;

export function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return accessToken;
  return window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
  if (typeof window === 'undefined') return;

  if (token) window.sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
  else window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
}

export function clearAccessToken(): void {
  setAccessToken(null);
}

// ── Instance Axios ────────────────────────────────────────────────────────
export const httpClient: AxiosInstance = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// ── Intercepteur requête : injection du token ─────────────────────────────
httpClient.interceptors.request.use(config => {
  if (accessToken && !isPublicAuthRequest(config.url)) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// ── Intercepteur réponse : refresh 401 + normalisation erreurs ────────────
let isRefreshing = false;
let pendingQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: Error) => void;
}> = [];

function flushQueue(token: string | null, error?: Error) {
  pendingQueue.forEach(entry => {
    if (token) entry.resolve(token);
    else entry.reject(error ?? new Error('Refresh échoué.'));
  });
  pendingQueue = [];
}

httpClient.interceptors.response.use(
  response => response,
  async (error: AxiosError<ServerError>) => {
    const original = error.config as typeof error.config & { _retry?: boolean };
    const shouldRefresh = !isPublicAuthRequest(original?.url);

    // ── 401 : tentative de refresh ──────────────────────────────────────
    if (error.response?.status === 401 && original && !original._retry && shouldRefresh) {
      if (isRefreshing) {
        // On met la requête en attente jusqu'au nouveau token
        return new Promise((resolve, reject) => {
          pendingQueue.push({
            resolve: (newToken: string) => {
              if (original.headers) original.headers['Authorization'] = `Bearer ${newToken}`;
              resolve(httpClient(original));
            },
            reject: (refreshError: Error) => reject(refreshError),
          });
        });
      }

      original._retry = true;
      isRefreshing    = true;

      try {
        const { data } = await axios.post<RefreshResponse>(
          '/api/auth/refresh',
          undefined,
          { withCredentials: true },
        );
        setAccessToken(data.token);
        httpClient.defaults.headers.common.Authorization = `Bearer ${data.token}`;
        flushQueue(data.token);
        if (original.headers) original.headers['Authorization'] = `Bearer ${data.token}`;
        return httpClient(original);
      } catch {
        const sessionError = new Error('Session expirée.');
        clearAccessToken();
        delete httpClient.defaults.headers.common.Authorization;
        flushQueue(null, sessionError);
        window.location.href = '/connexion';
        return Promise.reject(sessionError);
      } finally {
        isRefreshing = false;
      }
    }

    // ── Autre erreur : normalisation ────────────────────────────────────
    return Promise.reject(formatError(error.response?.data ?? {}));
  },
);
