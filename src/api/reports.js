import { api } from "./client.js";

export function cierreFiscal(fecha_inicio, fecha_fin) {
  const params = new URLSearchParams({ fecha_inicio, fecha_fin });
  return api.get(`/reportes/cierre-fiscal?${params.toString()}`);
}

export function antiguedadSaldos() {
  return api.get("/reportes/antiguedad-saldos");
}
