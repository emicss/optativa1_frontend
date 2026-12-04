import { useCallback, useMemo, useState } from "react";
import Icon from "../ui/Icon.jsx";
import Spinner from "../ui/Spinner.jsx";
import useApi from "../../hooks/useApi.js";
import { getService } from "../../api/services.js";
import { money } from "../../utils/format.js";
import {
  BASE_FIELDS,
  SERVICE_FIELD_GROUPS,
  fieldLabel,
} from "../../data/serviceFields.js";

function renderValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  return String(value);
}

export default function ServiceDetails({ item, onAddToCart }) {
  const fetcher = useCallback(() => getService(item.id_servicio), [item]);
  const { data, loading, error } = useApi(fetcher, [item.id_servicio]);
  const [openGroup, setOpenGroup] = useState("infraestructura");

  const service = data || item;
  const knownKeys = useMemo(
    () =>
      new Set([
        ...BASE_FIELDS,
        ...SERVICE_FIELD_GROUPS.flatMap((g) => g.fields),
      ]),
    [],
  );
  const extraFields = useMemo(
    () => Object.keys(service || {}).filter((key) => !knownKeys.has(key)),
    [service, knownKeys],
  );

  return (
    <div className="entity-detail service-detail">
      <div className="service-detail-head">
        <div>
          <span className="badge category-badge">{service.categoria}</span>
          <h3>{service.nombre_servicio}</h3>
          <span className="mono muted">{service.codigo_interno}</span>
        </div>
        <strong className="service-price">
          {money(service.precio_unitario || 0)}
        </strong>
      </div>

      {loading && <Spinner label="Consultando GET /servicios/{id}…" />}
      {error && (
        <p className="form-alert" role="alert">
          <Icon name="warning" size={16} /> {error}
        </p>
      )}

      {!loading && (
        <div className="accordion">
          {SERVICE_FIELD_GROUPS.map((group) => (
            <div className="accordion-item" key={group.key}>
              <button
                type="button"
                className="accordion-trigger"
                aria-expanded={openGroup === group.key}
                onClick={() =>
                  setOpenGroup(openGroup === group.key ? "" : group.key)
                }
              >
                <Icon name={group.icon} size={16} />
                <span>{group.label}</span>
                <Icon name="arrow" size={14} />
              </button>
              {openGroup === group.key && (
                <dl className="field-grid">
                  {group.fields.map((field) => (
                    <div className="field-row" key={field}>
                      <dt>{fieldLabel(field)}</dt>
                      <dd>{renderValue(service[field])}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          ))}
          {extraFields.length > 0 && (
            <div className="accordion-item">
              <button
                type="button"
                className="accordion-trigger"
                aria-expanded={openGroup === "otros"}
                onClick={() =>
                  setOpenGroup(openGroup === "otros" ? "" : "otros")
                }
              >
                <Icon name="grid" size={16} />
                <span>Otras características</span>
                <Icon name="arrow" size={14} />
              </button>
              {openGroup === "otros" && (
                <dl className="field-grid">
                  {extraFields.map((field) => (
                    <div className="field-row" key={field}>
                      <dt>{fieldLabel(field)}</dt>
                      <dd>{renderValue(service[field])}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          )}
        </div>
      )}

      <button
        className="button primary full-width"
        onClick={() => onAddToCart(service)}
      >
        Agregar al carrito <Icon name="cart" size={16} />
      </button>
    </div>
  );
}
