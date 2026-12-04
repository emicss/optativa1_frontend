import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { login as loginRequest } from "../api/auth.js";
import {
  clearSession,
  getStoredUser,
  getToken,
  setSession,
} from "../api/client.js";
import { hasPermission } from "../utils/permissions.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setToken] = useState(() => getToken());
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    setToken("");
  }, []);

  useEffect(() => {
    function onUnauthorized() {
      logout();
      setAuthError("Tu sesión expiró. Inicia sesión de nuevo.");
    }
    window.addEventListener("cloudtech:unauthorized", onUnauthorized);
    return () =>
      window.removeEventListener("cloudtech:unauthorized", onUnauthorized);
  }, [logout]);

  async function login(email, password) {
    setLoading(true);
    setAuthError("");
    try {
      const data = await loginRequest(email, password);
      setSession(data.access_token, data.usuario);
      setToken(data.access_token);
      setUser(data.usuario);
      return data.usuario;
    } catch (error) {
      setAuthError(error.message || "No se pudo iniciar sesión.");
      throw error;
    } finally {
      setLoading(false);
    }
  }

  const can = useCallback((action) => hasPermission(user?.rol, action), [user]);

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token && user),
    loading,
    authError,
    clearAuthError: () => setAuthError(""),
    login,
    logout,
    can,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
