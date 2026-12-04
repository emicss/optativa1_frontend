import { useState } from "react";
import Icon from "../ui/Icon.jsx";
import { registerPayment } from "../../api/invoices.js";
import { createIdempotencyKey } from "../../utils/idempotency.js";
import { money } from "../../utils/format.js";
import { useToast } from "../../context/ToastContext.jsx";

export default function PaymentForm({ item, onClose, onPaid }) {
  const toast = useToast();
  const folio = item.folio || item.id_factura || item.id;
  const [monto, setMonto] = useState(item.saldo ?? item.total ?? "");
  const [metodo, setMetodo] = useState("SPEI");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const idempotencyKey = createIdempotencyKey();
    try {
      const result = await registerPayment(
        folio,
        { monto: Number(monto), metodo_pago: metodo },
        idempotencyKey,
      );
      if (result?.idempotente) {
        toast.info(
          "Esta transacción ya había sido procesada previamente. Mostrando el comprobante original sin duplicar cargos.",
        );
      } else {
        toast.success("Pago registrado y saldo recalculado (SP 6).");
      }
      onPaid?.(result);
      onClose();
    } catch (err) {
      setError(err.message || "No se pudo registrar el pago.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="entity-detail" onSubmit={submit}>
      <p className="muted">
        Factura <strong>{folio}</strong> · Saldo actual:{" "}
        {money(item.saldo ?? 0)}
      </p>
      {error && (
        <p className="form-alert" role="alert">
          <Icon name="warning" size={16} /> {error}
        </p>
      )}
      <label htmlFor="monto">Monto a abonar</label>
      <input
        id="monto"
        type="number"
        step="0.01"
        min="0.01"
        required
        value={monto}
        onChange={(event) => setMonto(event.target.value)}
      />
      <label htmlFor="metodo">Método de pago</label>
      <select
        id="metodo"
        value={metodo}
        onChange={(event) => setMetodo(event.target.value)}
      >
        <option value="SPEI">SPEI</option>
        <option value="Tarjeta">Tarjeta</option>
      </select>
      <div className="form-actions">
        <button
          type="button"
          className="button secondary"
          onClick={onClose}
          disabled={busy}
        >
          Cancelar
        </button>
        <button type="submit" className="button primary" disabled={busy}>
          {busy ? "Procesando…" : "Registrar pago"}
        </button>
      </div>
    </form>
  );
}
