import { api } from "./client.js";

export function getCart() {
  return api.get("/carrito");
}

export function addCartItem(id_servicio, cantidad) {
  return api.post("/carrito/items", { id_servicio, cantidad });
}

export function removeCartItem(id) {
  return api.delete(`/carrito/items/${id}`);
}
