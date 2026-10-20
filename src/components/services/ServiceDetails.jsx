import { money } from "../../utils/format.js";
import CharacteristicForm from "./CharacteristicForm.jsx";

export default function ServiceDetails({
  item,
  characteristics,
  serviceCharacteristics,
  onAssignCharacteristic,
  onCreate,
}) {
  const assignments = serviceCharacteristics.filter(
    (entry) => String(entry.servicio_id) === String(item.servicio_id),
  );
  return (
    <div className="catalog-detail">
      <div className="catalog-service-heading">
        <span className="catalog-code">{item.sku}</span>
        <h3>{item.descripcion}</h3>
      </div>
      <dl className="catalog-definition">
        <dt>Clave SAT</dt>
        <dd>{item.clave_sat}</dd>
        <dt>Precio base</dt>
        <dd>{money(item.precio_base)} MXN</dd>
      </dl>
      <button
        className="button primary"
        onClick={() => onCreate({ service: item.servicio_id })}
      >
        Agregar a nueva factura
      </button>
      <h3 className="catalog-detail-heading">
        Características asignadas{" "}
        <span className="count-pill">{assignments.length}</span>
      </h3>
      {assignments.length ? (
        <dl className="catalog-characteristics">
          {assignments.map((entry) => {
            const characteristic = characteristics.find(
              (definition) =>
                String(definition.caracteristica_id) ===
                String(entry.caracteristica_id),
            );
            return (
              <div key={entry.caracteristica_id}>
                <dt>
                  {characteristic?.nombre_caracteristica ??
                    entry.caracteristica_id}
                  <small>{characteristic?.tipo_dato}</small>
                </dt>
                <dd>
                  {typeof entry.valor_caracteristica === "boolean"
                    ? entry.valor_caracteristica
                      ? "Sí"
                      : "No"
                    : String(entry.valor_caracteristica)}
                </dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <p className="catalog-hint">
          Este servicio aún no tiene características asignadas.
        </p>
      )}
      <CharacteristicForm
        serviceId={item.servicio_id}
        characteristics={characteristics}
        assignments={assignments}
        onAssign={onAssignCharacteristic}
      />
    </div>
  );
}
