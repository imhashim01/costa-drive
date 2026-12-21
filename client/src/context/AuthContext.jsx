import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../services/adminApi.js';
import { setUnauthorizedHandler } from '../services/api.js';

const AuthContext = createContext(null);

// The session lives in an httpOnly cookie; the client only knows *who* is logged in (from /auth/me).
export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let alive = true;
    adminApi
      .me()
      .then((a) => alive && setAdmin(a))
      .catch(() => alive && setAdmin(null))
      .finally(() => alive && setChecking(false));
    setUnauthorizedHandler(() => setAdmin(null));
    return () => {
      alive = false;
      setUnauthorizedHandler(null);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const a = await adminApi.login(email, password);
    setAdmin(a);
    return a;
  }, []);

  const logout = useCallback(async () => {
    try {
      await adminApi.logout();
    } finally {
      setAdmin(null);
    }
  }, []);

  const can = useCallback((...roles) => Boolean(admin && roles.includes(admin.role)), [admin]);

  const value = useMemo(() => ({ admin, checking, login, logout, can }), [admin, checking, login, logout, can]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
