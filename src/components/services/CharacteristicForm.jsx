import { useState } from "react";

function fieldType(type) {
  const normalized = String(type).toUpperCase();
  if (["BOOLEAN", "BOOLEANO", "BOOL"].includes(normalized)) return "boolean";
  if (
    [
      "NUMBER",
      "NUMERO",
      "NÚMERO",
      "DECIMAL",
      "ENTERO",
      "INT",
      "INTEGER",
      "NUMERICO",
      "NUMÉRICO",
    ].includes(normalized)
  )
    return "number";
  return ["DATE", "FECHA"].includes(normalized) ? "date" : "text";
}

export default function CharacteristicForm({
  serviceId,
  characteristics,
  assignments,
  onAssign,
}) {
  const [selectedId, setSelectedId] = useState("");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const selected = characteristics.find(
    (item) => String(item.caracteristica_id) === selectedId,
  );
  const type = fieldType(selected?.tipo_dato);
  const isAssigned = assignments.some(
    (item) => String(item.caracteristica_id) === selectedId,
  );
  function choose(id) {
    setSelectedId(id);
    const existing = assignments.find(
      (item) => String(item.caracteristica_id) === id,
    );
    setValue(existing ? String(existing.valor_caracteristica) : "");
    setError("");
    setSuccess("");
  }
  function submit(event) {
    event.preventDefault();
    if (!selected || !value.trim()) {
      setError("Selecciona una característica y captura su valor.");
      return;
    }
    const typedValue =
      type === "boolean"
        ? value === "true"
        : type === "number"
          ? Number(value)
          : value.trim();
    if (type === "number" && !Number.isFinite(typedValue)) {
      setError("Ingresa un valor numérico válido.");
      return;
    }
    const result = onAssign(serviceId, selected.caracteristica_id, typedValue);
    if (!result?.ok) {
      setError(result?.error || "No se pudo guardar la característica.");
      return;
    }
    setSuccess("Característica guardada.");
    setError("");
  }
  return (
    <form className="catalog-form catalog-assignment" onSubmit={submit}>
      <h3>Asignar característica</h3>
      <label>
        Característica
        <select
          required
          value={selectedId}
          onChange={(event) => choose(event.target.value)}
        >
          <option value="">Seleccionar…</option>
          {characteristics.map((item) => (
            <option key={item.caracteristica_id} value={item.caracteristica_id}>
              {item.nombre_caracteristica} · {item.tipo_dato}
            </option>
          ))}
        </select>
      </label>
      <label>
        Valor
        {type === "boolean" ? (
          <select
            required
            value={value}
            onChange={(event) => setValue(event.target.value)}
          >
            <option value="">Seleccionar…</option>
            <option value="true">Sí</option>
            <option value="false">No</option>
          </select>
        ) : (
          <input
            required
            disabled={!selected}
            type={type}
            step={type === "number" ? "any" : undefined}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        )}
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="catalog-success" role="status">
          {success}
        </p>
      )}
      <button className="button secondary" disabled={!selected}>
        {isAssigned ? "Actualizar valor" : "Asignar al servicio"}
      </button>
    </form>
  );
}
