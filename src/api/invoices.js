import { api } from "./client.js";

export function listInvoices() {
  return api.get("/facturas");
}

export function emitInvoice(payload, idempotencyKey) {
  return api.post("/facturas/emitir", payload, { idempotencyKey });
}

export function getInvoiceTimbrado(id) {
  return api.get(`/facturas/${id}/timbrado`);
}

export function registerPayment(id, payload, idempotencyKey) {
  return api.post(`/facturas/${id}/pagos`, payload, { idempotencyKey });
}

export function cancelInvoice(id, motivo) {
  return api.post(`/facturas/${id}/cancelar`, { motivo });
}
