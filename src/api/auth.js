import { api } from "./client.js";

export function login(email, password) {
  return api.post("/auth/login", { email, password }, { auth: false });
}

export function registerUser(payload) {
  return api.post("/auth/register", payload);
}

export function health() {
  return api.get("/health", { auth: false });
}
