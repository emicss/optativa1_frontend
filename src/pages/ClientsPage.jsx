import { useState } from "react";
import SearchField from "../components/ui/SearchField.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import Modal from "../components/ui/Modal.jsx";
import Icon from "../components/ui/Icon.jsx";
import ClientDetails from "../components/clients/ClientDetails.jsx";
import ClientForm from "../components/clients/ClientForm.jsx";
import CustomerIdentity from "../components/clients/CustomerIdentity.jsx";
import "../styles/catalogs.css";

export default function ClientsPage({
  clients,
  invoices,
  onAddClient,
  onCreateInvoice,
  onViewInvoices,
}) {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const filtered = clients.filter(
    (client) =>
      (!role || client.tipo_persona === role) &&
      `${client.razon_social} ${client.rfc} ${client.correo}`
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase().trim()),
  );
  function save(payload) {
    const result = onAddClient(payload);
    if (result?.ok) setCreating(false);
    return result;
  }
  return (
    <section className="catalog-page">
      <div className="catalog-toolbar">
        <div>
          <h2>Directorio fiscal</h2>
          <p>
            {
              clients.filter((client) => client.tipo_persona === "EMISOR")
                .length
            }{" "}
            emisores ·{" "}
            {
              clients.filter((client) => client.tipo_persona === "RECEPTOR")
                .length
            }{" "}
            receptores
          </p>
        </div>
        <button className="button primary" onClick={() => setCreating(true)}>
          <Icon name="plus" size={17} />
          Registrar cliente
        </button>
      </div>
      <div className="catalog-panel">
        <div className="catalog-filters">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Buscar razón social, RFC o correo…"
          />
          <select
            aria-label="Tipo de cliente"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="">Emisores y receptores</option>
            <option value="EMISOR">Emisores</option>
            <option value="RECEPTOR">Receptores</option>
          </select>
        </div>
        {filtered.length ? (
          <div className="table-scroll">
            <table className="catalog-table">
              <thead>
                <tr>
                  <th>Razón social / RFC</th>
                  <th>Tipo</th>
                  <th>Correo</th>
                  <th>Estado</th>
                  <th>
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((client) => (
                  <tr key={client.cliente_id}>
                    <td>
                      <CustomerIdentity client={client} />
                    </td>
                    <td>
                      {client.tipo_persona === "EMISOR" ? "Emisor" : "Receptor"}
                    </td>
                    <td>{client.correo}</td>
                    <td>
                      <span
                        className={`catalog-badge ${client.activo ? "active" : ""}`}
                      >
                        {client.activo ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="text-button"
                        onClick={() => setSelected(client)}
                        aria-label={`Ver datos de ${client.razon_social}`}
                      >
                        Ver datos <Icon name="arrow" size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="Sin resultados"
            description="Prueba otra razón social, RFC o tipo de cliente."
          />
        )}
        <div className="catalog-footer">
          {filtered.length} de {clients.length} clientes
        </div>
      </div>
      {creating && (
        <Modal title="Registrar cliente" onClose={() => setCreating(false)}>
          <ClientForm onSave={save} onCancel={() => setCreating(false)} />
        </Modal>
      )}
      {selected && (
        <Modal title="Datos fiscales" onClose={() => setSelected(null)}>
          <ClientDetails
            item={selected}
            invoices={invoices}
            onViewInvoices={(id) => {
              setSelected(null);
              onViewInvoices(id);
            }}
            onCreate={(preset) => {
              setSelected(null);
              onCreateInvoice(preset);
            }}
          />
        </Modal>
      )}
    </section>
  );
}
