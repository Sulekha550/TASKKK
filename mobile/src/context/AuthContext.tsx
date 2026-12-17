import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  apiFetch,
  clearAuthStorage,
  getAuthStorage,
  saveAuthStorage,
} from '../api/client';

export interface MobileUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: 'CUSTOMER' | 'PROVIDER' | 'ADMIN';
  provider_status?: 'PENDING' | 'APPROVED' | 'SUSPENDED' | null;
  specialty?: string | null;
}

interface AuthContextValue {
  user: MobileUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    role: 'CUSTOMER' | 'PROVIDER';
    specialty?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<MobileUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const stored = await getAuthStorage();
        if (stored.token && stored.user) {
          setUser(stored.user);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function login(email: string, password: string) {
    const res = await apiFetch<{ user: MobileUser; token: string }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    );
    await saveAuthStorage(res.token, res.user);
    setUser(res.user);
  }

  async function register(payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    role: 'CUSTOMER' | 'PROVIDER';
    specialty?: string;
  }) {
    const res = await apiFetch<{ user: MobileUser; token: string }>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    await saveAuthStorage(res.token, res.user);
    setUser(res.user);
  }

  async function logout() {
    await clearAuthStorage();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
