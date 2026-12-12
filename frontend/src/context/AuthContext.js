import React, { createContext, useCallback, useEffect, useState } from 'react';
import { authApi } from '../services/hirehubApi';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('hirehub_user');
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const persistSession = useCallback((data) => {
    if (data.access) localStorage.setItem('hirehub_access', data.access);
    if (data.refresh) localStorage.setItem('hirehub_refresh', data.refresh);
    if (data.user) {
      localStorage.setItem('hirehub_user', JSON.stringify(data.user));
      setUser(data.user);
    }
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem('hirehub_access');
    localStorage.removeItem('hirehub_refresh');
    localStorage.removeItem('hirehub_user');
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('hirehub_access');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await authApi.getMe();
      localStorage.setItem('hirehub_user', JSON.stringify(res.data));
      setUser(res.data);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    persistSession(res.data);
    return res.data.user;
  };

  const registerJobSeeker = async (payload) => {
    const res = await authApi.registerJobSeeker(payload);
    persistSession(res.data);
    return res.data.user;
  };

  const registerRecruiter = async (payload) => {
    const res = await authApi.registerRecruiter(payload);
    persistSession(res.data);
    return res.data.user;
  };

  const logout = async () => {
    const refresh = localStorage.getItem('hirehub_refresh');
    try {
      if (refresh) {
        await authApi.logout(refresh);
      }
    } catch {
      // Ignore blacklist failure if token already expired
    } finally {
      clearSession();
    }
  };

  const getDashboardPath = (role = user?.role) => {
    if (role === 'JOB_SEEKER') return '/job-seeker/dashboard';
    if (role === 'RECRUITER') return '/recruiter/dashboard';
    if (role === 'ADMIN') return '/admin/dashboard';
    return '/';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        registerJobSeeker,
        registerRecruiter,
        logout,
        refreshUser,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
