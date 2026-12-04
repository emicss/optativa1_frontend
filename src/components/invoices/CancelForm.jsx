import { useState } from "react";
import Icon from "../ui/Icon.jsx";
import { cancelInvoice } from "../../api/invoices.js";
import { useToast } from "../../context/ToastContext.jsx";

export default function CancelForm({ item, onClose, onCancelled }) {
  const toast = useToast();
  const folio = item.folio || item.id_factura || item.id;
  const [motivo, setMotivo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await cancelInvoice(folio, motivo);
      toast.success(`Factura ${folio} cancelada (SP 4).`);
      onCancelled?.(result);
      onClose();
    } catch (err) {
      setError(err.message || "No se pudo cancelar la factura.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="entity-detail" onSubmit={submit}>
      <p className="muted">
        Vas a cancelar la factura <strong>{folio}</strong>. Esta acción revierte
        saldos y queda registrada en la Auditoría Inmutable.
      </p>
      {error && (
        <p className="form-alert" role="alert">
          <Icon name="warning" size={16} /> {error}
        </p>
      )}
      <label htmlFor="motivo-cancelacion">Motivo fiscal de cancelación</label>
      <textarea
        id="motivo-cancelacion"
        required
        rows={3}
        placeholder="Ej. Error en los datos fiscales del receptor."
        value={motivo}
        onChange={(event) => setMotivo(event.target.value)}
      />
      <div className="form-actions">
        <button
          type="button"
          className="button secondary"
          onClick={onClose}
          disabled={busy}
        >
          Volver
        </button>
        <button type="submit" className="button destructive" disabled={busy}>
          {busy ? "Cancelando…" : "Confirmar cancelación"}
        </button>
      </div>
    </form>
  );
}
