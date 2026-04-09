import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { authService } from './auth.service';
import { clearAccessToken, getStoredAccessToken, setAccessToken } from '../../shared/lib/httpClient';
import type { User, AuthResult } from '../../shared/types';

interface AuthContextValue {
  user:          User | null;
  loading:       boolean;
  login:         (email: string, password: string) => Promise<AuthResult>;
  register:      (name: string, email: string, password: string, phone: string, role?: string) => Promise<AuthResult>;
  updateProfile: (name: string, phone: string) => Promise<AuthResult>;
  logout:        () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LEGACY_STORAGE_KEYS = ['gp_token', 'gp_refresh_token', 'gp_orders', 'gp_users', 'gp_appointments', 'gp_user'];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    LEGACY_STORAGE_KEYS.forEach(key => localStorage.removeItem(key));

    const bootstrapFromRefresh = () => authService.refresh()
      .then(({ token, user: userData }) => {
        setAccessToken(token);
        setUser(userData);
      });

    const storedToken = getStoredAccessToken();
    if (storedToken) {
      setAccessToken(storedToken);
      authService.me()
        .then(userData => {
          setUser(userData);
        })
        .catch(() => bootstrapFromRefresh())
        .catch(() => {
          clearAccessToken();
          setUser(null);
        })
        .finally(() => setLoading(false));
      return;
    }

    bootstrapFromRefresh()
      .catch(() => {
        clearAccessToken();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string): Promise<AuthResult> => {
    try {
      const { token, user: userData } = await authService.login(email, password);
      setAccessToken(token);
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) { return { success: false, error: (err as Error).message }; }
  };

  const register = async (name: string, email: string, password: string, phone: string, role = 'client'): Promise<AuthResult> => {
    try {
      const { token, user: userData } = await authService.register(name, email, password, phone, role);
      setAccessToken(token);
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) { return { success: false, error: (err as Error).message }; }
  };

  const updateProfile = async (name: string, phone: string): Promise<AuthResult> => {
    try {
      const updated = await authService.updateProfile({ name: name || undefined, phone: phone || null });
      setUser(updated);
      return { success: true, user: updated };
    } catch (err) { return { success: false, error: (err as Error).message }; }
  };

  const logout = (): void => {
    authService.logout().catch(() => { /* silent */ });
    clearAccessToken();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
