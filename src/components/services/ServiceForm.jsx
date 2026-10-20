import { useState } from "react";

export default function ServiceForm({ onSave, onCancel }) {
  const [error, setError] = useState("");
  function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const payload = {
      sku: values.sku.trim().toUpperCase(),
      descripcion: values.descripcion.trim(),
      precio_base: Number(values.precio_base),
      clave_sat: values.clave_sat.trim(),
    };
    if (
      !payload.sku ||
      !payload.descripcion ||
      !Number.isFinite(payload.precio_base) ||
      payload.precio_base < 0
    ) {
      setError("Completa el SKU, la descripción y un precio válido.");
      return;
    }
    const result = onSave(payload);
    if (!result?.ok)
      setError(result?.error || "No se pudo registrar el servicio.");
  }
  return (
    <form className="catalog-form" onSubmit={submit}>
      <div className="catalog-form-grid">
        <label>
          SKU
          <input name="sku" required maxLength={40} autoFocus />
        </label>
        <label>
          Clave SAT
          <input
            name="clave_sat"
            required
            inputMode="numeric"
            pattern="[0-9]{8}"
            maxLength={8}
            title="Ingresa una clave de 8 dígitos."
          />
        </label>
        <label className="catalog-span">
          Descripción
          <input name="descripcion" required maxLength={200} />
        </label>
        <label className="catalog-span">
          Precio base (MXN)
          <input
            name="precio_base"
            required
            type="number"
            min="0"
            step="0.01"
          />
        </label>
      </div>
      <p className="catalog-hint">
        Podrás asignar características después de registrar el servicio.
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="modal-actions">
        <button type="button" className="button secondary" onClick={onCancel}>
          Cancelar
        </button>
        <button className="button primary">Registrar servicio</button>
      </div>
    </form>
  );
}
