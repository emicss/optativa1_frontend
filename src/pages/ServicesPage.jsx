import { useState } from "react";
import SearchField from "../components/ui/SearchField.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import FilterTabs from "../components/ui/FilterTabs.jsx";
import Modal from "../components/ui/Modal.jsx";
import Icon from "../components/ui/Icon.jsx";
import ServiceDetails from "../components/services/ServiceDetails.jsx";
import ServiceForm from "../components/services/ServiceForm.jsx";
import CatalogPagination from "../components/services/CatalogPagination.jsx";
import { money } from "../utils/format.js";
import "../styles/catalogs.css";

const PAGE_SIZE = 12;
export default function ServicesPage({
  services,
  characteristics,
  serviceCharacteristics,
  onAddService,
  onAssignCharacteristic,
  onCreateInvoice,
}) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("services");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [creating, setCreating] = useState(false);
  const selected = services.find(
    (service) => service.servicio_id === selectedId,
  );
  const filtered = (tab === "services" ? services : characteristics).filter(
    (item) =>
      (tab === "services"
        ? `${item.sku} ${item.descripcion} ${item.clave_sat}`
        : `${item.nombre_caracteristica} ${item.tipo_dato}`
      )
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase().trim()),
  );
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)),
  );
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  function save(payload) {
    const result = onAddService(payload);
    if (result?.ok) setCreating(false);
    return result;
  }
  return (
    <section className="catalog-page">
      <div className="catalog-toolbar">
        <div>
          <h2>Catálogo de servicios</h2>
          <p>Precios base y características de cada servicio.</p>
        </div>
        <button className="button primary" onClick={() => setCreating(true)}>
          <Icon name="plus" size={17} />
          Registrar servicio
        </button>
      </div>
      <div className="catalog-panel">
        <FilterTabs
          label="Catálogos"
          options={[
            { value: "services", label: "Servicios", count: services.length },
            {
              value: "characteristics",
              label: "Características",
              count: characteristics.length,
            },
          ]}
          value={tab}
          onChange={(next) => {
            setTab(next);
            setQuery("");
            setPage(1);
          }}
        />
        <div className="catalog-filters">
          <SearchField
            value={query}
            onChange={(next) => {
              setQuery(next);
              setPage(1);
            }}
            placeholder={
              tab === "services"
                ? "Buscar SKU, descripción o clave SAT…"
                : "Buscar característica o tipo de dato…"
            }
          />
          <span className="catalog-result-count">
            {filtered.length} resultados
          </span>
        </div>
        {visible.length ? (
          <div className="table-scroll">
            {tab === "services" ? (
              <table className="catalog-table">
                <thead>
                  <tr>
                    <th>SKU / Servicio</th>
                    <th>Clave SAT</th>
                    <th>Precio base</th>
                    <th>Características</th>
                    <th>
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((service) => (
                    <tr key={service.servicio_id}>
                      <td>
                        <span className="catalog-code">{service.sku}</span>
                        <strong className="catalog-service-name">
                          {service.descripcion}
                        </strong>
                      </td>
                      <td>{service.clave_sat}</td>
                      <td className="catalog-amount">
                        {money(service.precio_base)}
                      </td>
                      <td>
                        {
                          serviceCharacteristics.filter(
                            (entry) =>
                              String(entry.servicio_id) ===
                              String(service.servicio_id),
                          ).length
                        }
                      </td>
                      <td>
                        <button
                          className="text-button"
                          onClick={() => setSelectedId(service.servicio_id)}
                          aria-label={`Ver servicio ${service.sku}`}
                        >
                          Ver detalle <Icon name="arrow" size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="catalog-table">
                <thead>
                  <tr>
                    <th>Característica</th>
                    <th>Tipo de dato</th>
                    <th>Servicios asociados</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((characteristic) => (
                    <tr key={characteristic.caracteristica_id}>
                      <td>
                        <strong>{characteristic.nombre_caracteristica}</strong>
                      </td>
                      <td>
                        <span className="catalog-badge">
                          {characteristic.tipo_dato}
                        </span>
                      </td>
                      <td>
                        {
                          serviceCharacteristics.filter(
                            (entry) =>
                              String(entry.caracteristica_id) ===
                              String(characteristic.caracteristica_id),
                          ).length
                        }
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <EmptyState
            title="Sin resultados"
            description="Prueba con otro término de búsqueda."
          />
        )}
        <CatalogPagination
          count={filtered.length}
          page={currentPage}
          pageSize={PAGE_SIZE}
          onChange={setPage}
        />
      </div>
      {creating && (
        <Modal title="Registrar servicio" onClose={() => setCreating(false)}>
          <ServiceForm onSave={save} onCancel={() => setCreating(false)} />
        </Modal>
      )}
      {selected && (
        <Modal title="Detalle del servicio" onClose={() => setSelectedId(null)}>
          <ServiceDetails
            item={selected}
            characteristics={characteristics}
            serviceCharacteristics={serviceCharacteristics}
            onAssignCharacteristic={onAssignCharacteristic}
            onCreate={(preset) => {
              setSelectedId(null);
              onCreateInvoice(preset);
            }}
          />
        </Modal>
      )}
    </section>
  );
}
