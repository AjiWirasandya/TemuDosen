import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearSession,
  getMe,
  getStoredUser,
  getToken,
  login as apiLogin,
  register as apiRegister,
  saveSession,
  saveUser,
} from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);
  // Jika ada token tersimpan, tunggu hasil GET /auth/me dulu sebelum route diproteksi.
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    getMe()
      .then((me) => {
        if (!active) return;
        saveUser(me);
        setUser(me);
      })
      .catch((err) => {
        // 401: api() sudah menghapus sesi. Error lain (mis. backend mati): pertahankan sesi tersimpan.
        if (active && err.status === 401) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user: loggedIn } = await apiLogin(email, password);
    saveSession(token, loggedIn);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  // Daftar akun baru; backend langsung mengembalikan token, jadi user otomatis masuk.
  const register = useCallback(async (payload) => {
    const { token, user: created } = await apiRegister(payload);
    saveSession(token, created);
    setUser(created);
    return created;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  return ctx;
}
