import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { addCartItem, getCart, removeCartItem } from "../api/cart.js";
import { useAuth } from "./AuthContext.jsx";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const data = await getCart();
      setItems(Array.isArray(data) ? data : data?.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function addItem(id_servicio, cantidad = 1) {
    await addCartItem(id_servicio, cantidad);
    await refresh();
  }

  async function removeItem(id) {
    await removeCartItem(id);
    await refresh();
  }

  async function empty() {
    await Promise.all(
      items.map((item) => removeCartItem(item.id_item || item.id)),
    );
    await refresh();
  }

  const count = items.reduce((sum, item) => sum + (item.cantidad || 1), 0);

  const value = { items, count, loading, refresh, addItem, removeItem, empty };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de CartProvider");
  return ctx;
}
