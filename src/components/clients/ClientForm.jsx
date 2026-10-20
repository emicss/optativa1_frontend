import { useState } from "react";

export default function ClientForm({ onSave, onCancel }) {
  const [error, setError] = useState("");
  function submit(event) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const payload = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [key, value.trim()]),
    );
    payload.rfc = payload.rfc.toUpperCase();
    if (![12, 13].includes(payload.rfc.length)) {
      setError("El RFC debe tener 12 o 13 caracteres.");
      return;
    }
    const result = onSave({ ...payload, activo: true });
    if (!result?.ok)
      setError(result?.error || "No se pudo registrar el cliente.");
  }
  return (
    <form className="catalog-form" onSubmit={submit}>
      <div className="catalog-form-grid">
        <label className="catalog-span">
          Razón social
          <input name="razon_social" required maxLength={150} autoFocus />
        </label>
        <label>
          RFC
          <input
            name="rfc"
            required
            minLength={12}
            maxLength={13}
            autoCapitalize="characters"
          />
        </label>
        <label>
          Tipo de cliente
          <select name="tipo_persona" defaultValue="RECEPTOR">
            <option value="RECEPTOR">Receptor</option>
            <option value="EMISOR">Emisor</option>
          </select>
        </label>
        <label>
          Régimen fiscal
          <input
            name="regimen_fiscal"
            required
            placeholder="Ej. 601"
            maxLength={100}
          />
        </label>
        <label>
          Código postal
          <input
            name="codigo_postal"
            required
            inputMode="numeric"
            pattern="[0-9]{5}"
            maxLength={5}
            title="Ingresa un código postal de 5 dígitos."
          />
        </label>
        <label className="catalog-span">
          Correo electrónico
          <input type="email" name="correo" required maxLength={150} />
        </label>
      </div>
      <p className="catalog-hint">
        La validación de RFC comprueba su longitud.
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
        <button className="button primary">Registrar cliente</button>
      </div>
    </form>
  );
}
