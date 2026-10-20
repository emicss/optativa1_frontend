import { useCallback, useEffect, useState } from "react";

// Autenticación simulada: valida el formato y mantiene la sesión en el
// navegador. No realiza consultas a base de datos ni llamadas de red.
const SESSION_KEY = "folio-sesion";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;

function validar(correo, password) {
  if (!EMAIL_RE.test(correo)) {
    throw new Error("Indica un correo electrónico válido.");
  }
  if (typeof password !== "string" || password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    throw new Error(`La contraseña debe tener entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres.`);
  }
}

export default function useAuth() {
  const [email, setEmail] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setEmail(sessionStorage.getItem(SESSION_KEY) || "");
    } catch {
      setEmail("");
    }
    setReady(true);
  }, []);

  const persistir = (correo) => {
    try {
      sessionStorage.setItem(SESSION_KEY, correo);
    } catch {
      /* la sesión sigue en memoria si el navegador bloquea el storage */
    }
    setEmail(correo);
  };

  const login = useCallback(async (correo, password) => {
    const normalizado = String(correo).trim().toLowerCase();
    validar(normalizado, password);
    persistir(normalizado);
    return { email: normalizado };
  }, []);

  const register = useCallback(async (correo, password) => {
    const normalizado = String(correo).trim().toLowerCase();
    validar(normalizado, password);
    persistir(normalizado);
    return { email: normalizado };
  }, []);

  const logout = useCallback(async () => {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* la sesión en memoria se cierra igualmente */
    }
    setEmail("");
  }, []);

  return { email, ready, login, register, logout };
}
