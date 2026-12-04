import { api } from "./client.js";

export function listServices({ categoria, limit } = {}) {
  const params = new URLSearchParams();
  if (categoria) params.set("categoria", categoria);
  if (limit) params.set("limit", limit);
  const qs = params.toString();
  return api.get(`/servicios${qs ? `?${qs}` : ""}`);
}

export function getService(id) {
  return api.get(`/servicios/${id}`);
}

export function updateTarifa(id, { precio_unitario, motivo }) {
  return api.put(`/servicios/${id}/tarifa`, { precio_unitario, motivo });
}

export function assignMassCharacteristics(payload) {
  return api.post("/servicios/asignar-caracteristicas-masivas", payload);
}
