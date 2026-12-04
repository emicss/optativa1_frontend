import { api } from "./client.js";

export function listClients() {
  return api.get("/clientes");
}
