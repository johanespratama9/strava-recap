import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stravaConfigured, setStravaConfigured] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const [configRes, meRes] = await Promise.allSettled([
        api.get('/auth/config'),
        api.get('/auth/me'),
      ]);

      if (configRes.status === 'fulfilled') {
        setStravaConfigured(Boolean(configRes.value.data?.data?.stravaConfigured));
      }

      if (meRes.status === 'fulfilled') {
        setUser(meRes.value.data?.data?.user || null);
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const logout = useCallback(async () => {
    await api.post('/auth/logout');
    setUser(null);
  }, []);

  const disconnect = useCallback(async () => {
    await api.delete('/auth/strava/disconnect');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        stravaConfigured,
        refreshAuth,
        logout,
        disconnect,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
