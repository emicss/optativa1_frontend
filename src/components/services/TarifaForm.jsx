import { useState } from "react";
import Icon from "../ui/Icon.jsx";
import { updateTarifa } from "../../api/services.js";
import { useToast } from "../../context/ToastContext.jsx";

export default function TarifaForm({ item, onClose, onUpdated }) {
  const toast = useToast();
  const [precio, setPrecio] = useState(item.precio_unitario || "");
  const [motivo, setMotivo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const updated = await updateTarifa(item.id_servicio, {
        precio_unitario: Number(precio),
        motivo,
      });
      toast.success("Tarifa actualizada (SP10 auditado).");
      onUpdated?.(updated);
      onClose();
    } catch (err) {
      setError(err.message || "No se pudo actualizar la tarifa.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="entity-detail" onSubmit={submit}>
      <p className="muted">
        Actualiza <strong>{item.nombre_servicio}</strong> ({item.codigo_interno}
        ). Cada cambio se registra en la Auditoría Inmutable (SP 10).
      </p>
      {error && (
        <p className="form-alert" role="alert">
          <Icon name="warning" size={16} /> {error}
        </p>
      )}
      <label htmlFor="precio_unitario">Nuevo precio unitario (MXN)</label>
      <input
        id="precio_unitario"
        type="number"
        step="0.01"
        min="0"
        required
        value={precio}
        onChange={(event) => setPrecio(event.target.value)}
      />
      <label htmlFor="motivo">Motivo del cambio (auditado)</label>
      <textarea
        id="motivo"
        required
        rows={3}
        placeholder="Ej. Ajuste por incremento de costos de infraestructura AWS."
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
          Cancelar
        </button>
        <button type="submit" className="button primary" disabled={busy}>
          {busy ? "Guardando…" : "Guardar y auditar"}
        </button>
      </div>
    </form>
  );
}
