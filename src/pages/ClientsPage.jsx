import { useCallback, useMemo, useState } from "react";
import SearchField from "../components/ui/SearchField.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import Icon from "../components/ui/Icon.jsx";
import useApi from "../hooks/useApi.js";
import { listClients } from "../api/clients.js";

const LEVEL_CLASS = {
  VIP: "level-vip",
  ORO: "level-oro",
  PLATA: "level-plata",
  ESTANDAR: "level-estandar",
};

export default function ClientsPage() {
  const [query, setQuery] = useState("");
  const fetcher = useCallback(() => listClients(), []);
  const { data, loading, error, refetch } = useApi(fetcher, []);
  const clients = useMemo(
    () => (Array.isArray(data) ? data : data?.items || []),
    [data],
  );

  const filtered = clients.filter((client) =>
    `${client.nombre || client.razon_social || ""} ${client.email || ""}`
      .toLocaleLowerCase()
      .includes(query.toLocaleLowerCase()),
  );

  return (
    <section>
      <div className="section-toolbar">
        <div>
          <h2>Clientes</h2>
          <p>
            {loading ? "Cargando…" : `${filtered.length} clientes registrados`}
          </p>
        </div>
        <div className="toolbar-actions">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Buscar cliente o correo…"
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

      {loading && <Spinner label="Consultando GET /clientes…" />}
      {error && (
        <EmptyState
          title="No se pudo cargar a los clientes"
          description={error}
        >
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
                <th>Cliente</th>
                <th>Correo</th>
                <th>Nivel</th>
                <th>Descuento</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((client) => {
                const level =
                  client.nivel || client.nivel_cliente || "ESTANDAR";
                return (
                  <tr key={client.id_cliente || client.id}>
                    <td>{client.nombre || client.razon_social}</td>
                    <td className="mono">{client.email}</td>
                    <td>
                      <span
                        className={
                          "badge " + (LEVEL_CLASS[level] || "level-estandar")
                        }
                      >
                        {level}
                      </span>
                    </td>
                    <td className="mono">
                      {client.descuento_porc ?? client.descuento ?? 0}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!filtered.length && (
            <EmptyState
              title="No encontramos clientes"
              description="Prueba con otro nombre o correo."
            />
          )}
        </div>
      )}
    </section>
  );
}
