import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { api } from '../services/api';
import type { User, AuthResult } from '../types';

interface AuthContextValue {
  user:          User | null;
  loading:       boolean;
  login:         (email: string, password: string) => Promise<AuthResult>;
  register:      (name: string, email: string, password: string, phone: string, role?: string) => Promise<AuthResult>;
  updateProfile: (name: string, phone: string) => Promise<AuthResult>;
  logout:        () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_KEY   = 'gp_token';
const REFRESH_KEY = 'gp_refresh_token';
const USER_KEY    = 'gp_user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem(USER_KEY);
      return stored ? (JSON.parse(stored) as User) : null;
    } catch { return null; }
  });
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) { setLoading(false); return; }

    api.me()
      .then(userData => { setUser(userData); localStorage.setItem(USER_KEY, JSON.stringify(userData)); })
      .catch(() => {
        // L'auto-refresh dans api.ts a déjà tenté le renouvellement si refresh token présent
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_KEY);
        localStorage.removeItem(USER_KEY);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string): Promise<AuthResult> => {
    try {
      const { token, refreshToken, user: userData } = await api.login(email, password);
      localStorage.setItem(TOKEN_KEY,   token);
      localStorage.setItem(REFRESH_KEY, refreshToken);
      localStorage.setItem(USER_KEY,    JSON.stringify(userData));
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) { return { success: false, error: (err as Error).message }; }
  };

  const register = async (name: string, email: string, password: string, phone: string, role = 'client'): Promise<AuthResult> => {
    try {
      const { token, refreshToken, user: userData } = await api.register(name, email, password, phone, role);
      localStorage.setItem(TOKEN_KEY,   token);
      localStorage.setItem(REFRESH_KEY, refreshToken);
      localStorage.setItem(USER_KEY,    JSON.stringify(userData));
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) { return { success: false, error: (err as Error).message }; }
  };

  const updateProfile = async (name: string, phone: string): Promise<AuthResult> => {
    try {
      const updated = await api.updateProfile({ name: name || undefined, phone: phone || null });
      setUser(updated);
      localStorage.setItem(USER_KEY, JSON.stringify(updated));
      return { success: true, user: updated };
    } catch (err) { return { success: false, error: (err as Error).message }; }
  };

  const logout = (): void => {
    const rt = localStorage.getItem(REFRESH_KEY);
    if (rt) { api.logout(rt).catch(() => { /* silent */ }); }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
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
