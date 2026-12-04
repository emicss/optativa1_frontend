import { api } from "./client.js";

export function listAuditEvents() {
  return api.get("/auditoria/eventos");
}
