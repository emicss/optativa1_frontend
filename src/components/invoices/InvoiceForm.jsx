import { useCallback, useMemo, useState } from "react";
import Icon from "../ui/Icon.jsx";
import Spinner from "../ui/Spinner.jsx";
import useApi from "../../hooks/useApi.js";
import { listClients } from "../../api/clients.js";
import { emitInvoice } from "../../api/invoices.js";
import { createIdempotencyKey } from "../../utils/idempotency.js";
import { money } from "../../utils/format.js";
import { useToast } from "../../context/ToastContext.jsx";
import { useCart } from "../../context/CartContext.jsx";

export default function InvoiceForm({ cartItems, onSaved, onCancel }) {
  const toast = useToast();
  const { empty: emptyCart } = useCart();
  const fetcher = useCallback(() => listClients(), []);
  const { data: clientsData, loading: loadingClients } = useApi(fetcher, []);
  const clients = useMemo(
    () => (Array.isArray(clientsData) ? clientsData : clientsData?.items || []),
    [clientsData],
  );
  const [clientId, setClientId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const items = cartItems || [];
  const subtotal = items.reduce(
    (sum, item) => sum + (item.precio_unitario || 0) * (item.cantidad || 1),
    0,
  );

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const idempotencyKey = createIdempotencyKey();
    try {
      const result = await emitInvoice(
        {
          id_cliente: clientId,
          items: items.map((item) => ({
            id_servicio: item.id_servicio,
            cantidad: item.cantidad,
          })),
        },
        idempotencyKey,
      );
      if (result?.idempotente) {
        toast.info(
          "Esta transacción ya había sido procesada previamente. Mostrando el comprobante original sin duplicar cargos.",
        );
      } else {
        toast.success(`Factura ${result?.folio || ""} emitida y timbrada.`);
      }
      await emptyCart();
      onSaved(result);
    } catch (err) {
      setError(err.message || "No se pudo emitir la factura.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="invoice-form" onSubmit={submit}>
      <p className="modal-description">
        Emite la factura con los servicios de tu carrito. Se enviará un
        <code> Idempotency-Key</code> único para evitar cobros duplicados (SP 1,
        2, 3, 8).
      </p>
      {error && (
        <p className="form-alert" role="alert">
          <Icon name="warning" size={16} /> {error}
        </p>
      )}
      <label htmlFor="billing-client">Cliente</label>
      {loadingClients ? (
        <Spinner label="Cargando clientes…" />
      ) : (
        <select
          required
          id="billing-client"
          value={clientId}
          onChange={(event) => setClientId(event.target.value)}
        >
          <option value="" disabled>
            Seleccionar cliente
          </option>
          {clients.map((client) => (
            <option
              value={client.id_cliente || client.id}
              key={client.id_cliente || client.id}
            >
              {client.nombre || client.razon_social}
            </option>
          ))}
        </select>
      )}

      <div className="line-label">
        Servicios en el carrito <small>Precio antes de IVA</small>
      </div>
      <div className="editable-lines readonly-lines">
        {items.map((item) => (
          <div className="editable-line" key={item.id_item || item.id_servicio}>
            <span>{item.nombre_servicio || item.id_servicio}</span>
            <span className="mono">
              {item.cantidad} × {money(item.precio_unitario || 0)}
            </span>
          </div>
        ))}
        {!items.length && (
          <p className="muted">
            No hay servicios en el carrito. Agrega al menos uno desde el
            Catálogo.
          </p>
        )}
      </div>

      <div className="total-summary">
        <p>
          <span>Subtotal</span>
          <strong>{money(subtotal)}</strong>
        </p>
        <p className="grand-total">
          <span>
            El IVA, descuentos (SP3) e impuestos se calculan en el backend
          </span>
        </p>
      </div>

      <div className="modal-actions">
        <button
          type="button"
          className="button secondary"
          onClick={onCancel}
          disabled={busy}
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="button primary"
          disabled={busy || !items.length}
        >
          {busy ? "Timbrando…" : "Emitir factura"}{" "}
          <Icon name="arrow" size={16} />
        </button>
      </div>
    </form>
  );
}
