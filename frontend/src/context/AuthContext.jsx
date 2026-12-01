import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import api, { TOKEN_STORAGE_KEY } from "../services/api";
import { connectSocket, disconnectSocket } from "../services/socket";

const AuthContext = createContext(null);

const emptyPayload = {
  user: null,
  driver: null,
  terminal: null,
  administrator: null,
  permissions: [],
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [payload, setPayload] = useState(emptyPayload);
  const [loading, setLoading] = useState(true);

  const applySession = useCallback((data) => {
    if (data?.token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
      setToken(data.token);
      connectSocket(data.token);
    }
    const next = { ...emptyPayload };
    for (const key of Object.keys(emptyPayload)) {
      if (data?.[key] !== undefined) next[key] = data[key];
    }
    setPayload(next);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setPayload(emptyPayload);
    disconnectSocket();
  }, []);

  useEffect(() => {
    let mounted = true;
    async function bootstrap() {
      const stored = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!stored) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get("/auth/me");
        if (!mounted) return;
        applySession(data);
      } catch (_) {
        if (mounted) clearSession();
      } finally {
        if (mounted) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      mounted = false;
    };
  }, [applySession, clearSession]);

  useEffect(() => {
    const onUnauthorized = () => clearSession();
    window.addEventListener("yy:unauthorized", onUnauthorized);
    return () => window.removeEventListener("yy:unauthorized", onUnauthorized);
  }, [clearSession]);

  const loginDriver = useCallback(
    async (identifier, password) => {
      const { data } = await api.post("/auth/login", { identifier, password });
      if (data.mfaRequired) return data;
      applySession(data);
      return data;
    },
    [applySession]
  );

  const verifyMfa = useCallback(
    async (ticket, code) => {
      const { data } = await api.post("/auth/verify-mfa", { ticket, code });
      applySession(data);
      return data;
    },
    [applySession]
  );

  const loginAdmin = useCallback(
    async (identifier, password) => {
      const { data } = await api.post("/admin/login", { identifier, password });
      applySession(data);
      return data;
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch (_) {
      /* ignore */
    }
    clearSession();
  }, [clearSession]);

  const refreshMe = useCallback(async () => {
    const { data } = await api.get("/auth/me");
    applySession(data);
    return data;
  }, [applySession]);

  const value = useMemo(() => {
    const role = payload.user?.role || null;
    return {
      ...payload,
      token,
      role,
      loading,
      isAuthenticated: !!token && !!payload.user,
      isDriver: role === "DRIVER",
      isAdmin: role === "ADMIN" || role === "SUPER_ADMIN",
      isSuperAdmin: role === "SUPER_ADMIN",
      loginDriver,
      loginAdmin,
      verifyMfa,
      logout,
      refreshMe,
      updateSession: applySession,
      setPayload,
    };
  }, [payload, token, loading, loginDriver, loginAdmin, verifyMfa, logout, refreshMe, applySession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export default AuthContext;
