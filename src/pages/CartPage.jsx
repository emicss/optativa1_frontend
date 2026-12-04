import { useCallback } from "react";
import Icon from "../components/ui/Icon.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { money } from "../utils/format.js";

export default function CartPage({ onCheckout }) {
  const { items, loading, removeItem, empty, refresh } = useCart();
  const toast = useToast();

  const total = items.reduce(
    (sum, item) => sum + (item.precio_unitario || 0) * (item.cantidad || 1),
    0,
  );

  const handleRemove = useCallback(
    async (item) => {
      try {
        await removeItem(item.id_item || item.id);
        toast.success("Elemento eliminado del carrito.");
      } catch (err) {
        toast.error(err.message || "No se pudo eliminar el elemento.");
      }
    },
    [removeItem, toast],
  );

  async function handleEmpty() {
    try {
      await empty();
      toast.success("Carrito vaciado.");
    } catch (err) {
      toast.error(err.message || "No se pudo vaciar el carrito.");
    }
  }

  return (
    <section className="documents-panel">
      <div className="panel-toolbar">
        <div>
          <h2>
            Carrito temporal <span className="count-pill">{items.length}</span>
          </h2>
          <span>Sincronizado en DynamoDB (CART#id_usuario)</span>
        </div>
        <button className="icon-button" aria-label="Recargar" onClick={refresh}>
          <Icon name="refresh" size={18} />
        </button>
      </div>

      {loading && <Spinner label="Consultando GET /carrito…" />}

      {!loading && !items.length && (
        <EmptyState
          title="Tu carrito está vacío"
          description="Agrega servicios desde el Catálogo para emitir una factura."
        />
      )}

      {!loading && items.length > 0 && (
        <>
          <table className="service-table">
            <thead>
              <tr>
                <th>Servicio</th>
                <th>Cantidad</th>
                <th>Precio unitario</th>
                <th>Subtotal</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id_item || item.id}>
                  <td>{item.nombre_servicio || item.id_servicio}</td>
                  <td className="mono">{item.cantidad}</td>
                  <td className="mono">{money(item.precio_unitario || 0)}</td>
                  <td className="mono">
                    {money((item.precio_unitario || 0) * (item.cantidad || 1))}
                  </td>
                  <td className="row-actions">
                    <button
                      className="icon-button danger"
                      aria-label="Eliminar"
                      onClick={() => handleRemove(item)}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="panel-footer">
            <span>Total estimado (antes de IVA): {money(total)}</span>
            <div className="toolbar-actions">
              <button className="button secondary" onClick={handleEmpty}>
                Vaciar carrito
              </button>
              <button
                className="button primary"
                onClick={() => onCheckout(items)}
              >
                Facturar desde el carrito <Icon name="arrow" size={15} />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
