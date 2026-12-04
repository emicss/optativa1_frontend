import { useCallback, useMemo, useState } from "react";
import SearchField from "../components/ui/SearchField.jsx";
import FilterTabs from "../components/ui/FilterTabs.jsx";
import Icon from "../components/ui/Icon.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import InvoiceTable from "../components/invoices/InvoiceTable.jsx";
import useApi from "../hooks/useApi.js";
import { listInvoices } from "../api/invoices.js";

const statuses = [
  { value: "Todas", label: "Todas" },
  { value: "PAGADA", label: "Pagadas" },
  { value: "PARCIAL", label: "Parciales" },
  { value: "PENDIENTE", label: "Pendientes" },
  { value: "CANCELADA", label: "Canceladas" },
];

export default function InvoicesPage({
  initialQuery = "",
  initialFilter = "Todas",
  onOpenInvoice,
  onPay,
  onCancel,
  refreshToken,
}) {
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState(initialFilter);

  const fetcher = useCallback(() => listInvoices(), [refreshToken]);
  const { data, loading, error, refetch } = useApi(fetcher, [refreshToken]);
  const invoices = useMemo(
    () => (Array.isArray(data) ? data : data?.items || []),
    [data],
  );

  const filtered = invoices.filter(
    (item) =>
      (filter === "Todas" || item.estado === filter) &&
      `${item.folio || item.id_factura || ""} ${item.cliente || ""}`
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()),
  );
  const options = statuses.map((status) => ({
    ...status,
    count:
      status.value === "Todas"
        ? invoices.length
        : invoices.filter((item) => item.estado === status.value).length,
  }));

  return (
    <section className="documents-panel">
      <div className="panel-toolbar">
        <div>
          <h2>
            Facturas <span className="count-pill">{invoices.length}</span>
          </h2>
          <span>Últimas 50 facturas emitidas con saldos (GET /facturas)</span>
        </div>
        <div className="toolbar-actions">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Buscar cliente o folio…"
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
        options={options}
        value={filter}
        onChange={setFilter}
        label="Filtrar por estado"
      />
      {loading && <Spinner label="Consultando GET /facturas…" />}
      {error && (
        <EmptyState
          title="No se pudieron cargar las facturas"
          description={error}
        >
          <button className="button secondary" onClick={refetch}>
            Reintentar
          </button>
        </EmptyState>
      )}
      {!loading && !error && (
        <>
          <InvoiceTable
            rows={filtered}
            onOpen={onOpenInvoice}
            onPay={onPay}
            onCancel={onCancel}
            onClear={() => {
              setQuery("");
              setFilter("Todas");
            }}
          />
          <div className="panel-footer">
            <span>{filtered.length} resultados</span>
            <span>IMPORTES EN MXN · IVA INCLUIDO</span>
          </div>
        </>
      )}
    </section>
  );
}
