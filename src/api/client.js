import { API_BASE_URL } from "../config.js";

const TOKEN_KEY = "cloudtech-token";
const USER_KEY = "cloudtech-user";

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

/** Notifica a la app (ej. para redirigir a login) cuando el token expira o es inválido. */
function emitUnauthorized() {
  window.dispatchEvent(new CustomEvent("cloudtech:unauthorized"));
}

export function getToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function getStoredUser() {
  try {
    const raw = sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(token, user) {
  try {
    sessionStorage.setItem(TOKEN_KEY, token || "");
    sessionStorage.setItem(USER_KEY, JSON.stringify(user || null));
  } catch {
    /* Si el almacenamiento está bloqueado, la sesión vive solo en memoria. */
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  } catch {
    /* no-op */
  }
}

/**
 * Cliente HTTP centralizado: agrega el token JWT, serializa JSON,
 * normaliza errores y dispara un evento global en 401.
 */
export async function apiRequest(
  path,
  { method = "GET", body, headers = {}, auth = true, idempotencyKey } = {},
) {
  const finalHeaders = {
    Accept: "application/json",
    ...headers,
  };
  if (body !== undefined) finalHeaders["Content-Type"] = "application/json";
  if (auth) {
    const token = getToken();
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }
  if (idempotencyKey) finalHeaders["Idempotency-Key"] = idempotencyKey;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: finalHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (networkError) {
    throw new ApiError(
      "No se pudo conectar con el servidor. Verifica tu conexión.",
      0,
      null,
    );
  }

  let payload = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (response.status === 401) {
    emitUnauthorized();
    throw new ApiError(
      payload?.detail || payload?.message || "Sesión expirada.",
      401,
      payload,
    );
  }

  if (!response.ok) {
    const message =
      (typeof payload === "object" && payload
        ? payload.detail || payload.message
        : null) || `Error ${response.status} al comunicarse con la API.`;
    throw new ApiError(message, response.status, payload);
  }

  return payload;
}

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: "GET" }),
  post: (path, body, options) =>
    apiRequest(path, { ...options, method: "POST", body }),
  put: (path, body, options) =>
    apiRequest(path, { ...options, method: "PUT", body }),
  delete: (path, options) => apiRequest(path, { ...options, method: "DELETE" }),
};
