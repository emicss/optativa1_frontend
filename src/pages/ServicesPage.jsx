import { useCallback, useMemo, useState } from "react";
import SearchField from "../components/ui/SearchField.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import FilterTabs from "../components/ui/FilterTabs.jsx";
import Icon from "../components/ui/Icon.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import { listServices } from "../api/services.js";
import useApi from "../hooks/useApi.js";
import { money } from "../utils/format.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

const CATEGORY_OPTIONS = [
  "Todos",
  "Cloud Computing",
  "Almacenamiento",
  "Redes",
  "Seguridad",
  "Bases de Datos",
];

export default function ServicesPage({ onOpenService, onAdjustTarifa }) {
  const { can } = useAuth();
  const { addItem } = useCart();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todos");
  const [addingId, setAddingId] = useState(null);

  const fetcher = useCallback(
    () =>
      listServices({
        categoria: category !== "Todos" ? category : undefined,
        limit: 50,
      }),
    [category],
  );
  const { data, loading, error, refetch } = useApi(fetcher, [category]);
  const services = useMemo(
    () => (Array.isArray(data) ? data : data?.items || []),
    [data],
  );

  const filtered = services.filter((service) =>
    `${service.nombre_servicio || ""} ${service.codigo_interno || ""}`
      .toLocaleLowerCase()
      .includes(query.toLocaleLowerCase()),
  );

  async function quickAdd(service) {
    setAddingId(service.id_servicio);
    try {
      await addItem(service.id_servicio, 1);
      toast.success(`${service.nombre_servicio} agregado al carrito.`);
    } catch (err) {
      toast.error(err.message || "No se pudo agregar al carrito.");
    } finally {
      setAddingId(null);
    }
  }

  return (
    <section>
      <div className="section-toolbar">
        <div>
          <h2>Catálogo técnico de servicios</h2>
          <p>
            {loading
              ? "Cargando…"
              : `${filtered.length} de ${services.length} servicios`}
          </p>
        </div>
        <div className="toolbar-actions">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Buscar por nombre o código…"
          />
          <button
            className="icon-button"
            aria-label="Recargar"
            onClick={refetch}
          >
            <Icon name="refresh" size={18} />
          </button>
        </div>
      </div>
      <FilterTabs
        className="category-filters"
        label="Categorías de servicios"
        options={CATEGORY_OPTIONS.map((value) => ({ value, label: value }))}
        value={category}
        onChange={setCategory}
      />
      {loading && <Spinner label="Consultando /servicios…" />}
      {error && (
        <EmptyState title="No se pudo cargar el catálogo" description={error}>
          <button className="button secondary" onClick={refetch}>
            Reintentar
          </button>
        </EmptyState>
      )}
      {!loading && !error && (
        <div className="service-table-wrap">
          <table className="service-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Servicio</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((service) => (
                <tr key={service.id_servicio}>
                  <td className="mono">{service.codigo_interno}</td>
                  <td>{service.nombre_servicio}</td>
                  <td>
                    <span className="badge category-badge">
                      {service.categoria}
                    </span>
                  </td>
                  <td className="mono">
                    {money(service.precio_unitario || 0)}
                  </td>
                  <td className="row-actions">
                    <button
                      className="button secondary small"
                      disabled={addingId === service.id_servicio}
                      onClick={() => quickAdd(service)}
                    >
                      <Icon name="cart" size={15} /> Carrito
                    </button>
                    <button
                      className="button secondary small"
                      onClick={() => onOpenService(service)}
                    >
                      Ver 50 características
                    </button>
                    {can("CHANGE_TARIFA") && (
                      <button
                        className="button secondary small"
                        onClick={() => onAdjustTarifa(service)}
                      >
                        Ajustar tarifa (SP10)
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && (
            <EmptyState
              title="No encontramos servicios"
              description="Prueba otra búsqueda o categoría."
            />
          )}
        </div>
      )}
    </section>
  );
}
