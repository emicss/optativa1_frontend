import { useCallback, useMemo, useState } from "react";
import Icon from "../components/ui/Icon.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import FilterTabs from "../components/ui/FilterTabs.jsx";
import useApi from "../hooks/useApi.js";
import { antiguedadSaldos, cierreFiscal } from "../api/reports.js";
import { money, dateLabel } from "../utils/format.js";

const todayIso = () => new Date().toISOString().slice(0, 10);
const firstOfMonthIso = () => {
  const date = new Date();
  return new Date(date.getFullYear(), date.getMonth(), 1)
    .toISOString()
    .slice(0, 10);
};

const BUCKETS = [
  { key: "corriente", label: "Corriente" },
  { key: "1_30", label: "1-30 días" },
  { key: "31_60", label: "31-60 días" },
  { key: "90_mas", label: "90+ días" },
];

function CierreFiscalPanel() {
  const [fechaInicio, setFechaInicio] = useState(firstOfMonthIso());
  const [fechaFin, setFechaFin] = useState(todayIso());
  const fetcher = useCallback(
    () => cierreFiscal(fechaInicio, fechaFin),
    [fechaInicio, fechaFin],
  );
  const { data, loading, error, refetch } = useApi(fetcher, [
    fechaInicio,
    fechaFin,
  ]);
  const rows = useMemo(
    () => (Array.isArray(data) ? data : data?.items || data?.detalle || []),
    [data],
  );
  const totals = Array.isArray(data) ? null : data;

  return (
    <div>
      <div className="section-toolbar">
        <div className="form-columns date-range">
          <div>
            <label htmlFor="fecha_inicio">Desde</label>
            <input
              id="fecha_inicio"
              type="date"
              value={fechaInicio}
              onChange={(event) => setFechaInicio(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="fecha_fin">Hasta</label>
            <input
              id="fecha_fin"
              type="date"
              value={fechaFin}
              onChange={(event) => setFechaFin(event.target.value)}
            />
          </div>
        </div>
        <button className="icon-button" aria-label="Recargar" onClick={refetch}>
          <Icon name="refresh" size={18} />
        </button>
      </div>

      {loading && <Spinner label="Consultando GET /reportes/cierre-fiscal…" />}
      {error && (
        <EmptyState title="No se pudo generar el reporte" description={error}>
          <button className="button secondary" onClick={refetch}>
            Reintentar
          </button>
        </EmptyState>
      )}
      {!loading && !error && (
        <>
          {totals && (
            <div className="overview-stats compact-stats">
              <article className="metric">
                <span>Total facturado</span>
                <strong>{money(totals.total_facturado || 0)}</strong>
              </article>
              <article className="metric">
                <span>Total cobrado</span>
                <strong>{money(totals.total_cobrado || 0)}</strong>
              </article>
              <article className="metric">
                <span>IVA retenido</span>
                <strong>{money(totals.total_iva || 0)}</strong>
              </article>
            </div>
          )}
          {rows.length > 0 && (
            <table className="service-table">
              <thead>
                <tr>
                  <th>Folio</th>
                  <th>Cliente</th>
                  <th>Fecha</th>
                  <th>Total</th>
                  <th>Cobrado</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.folio || index}>
                    <td className="mono">{row.folio}</td>
                    <td>{row.cliente}</td>
                    <td>{dateLabel(row.fecha_emision || row.fecha)}</td>
                    <td className="mono">{money(row.total || 0)}</td>
                    <td className="mono">{money(row.cobrado || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!rows.length && !totals && (
            <EmptyState
              title="Sin movimientos en el periodo"
              description="Ajusta el rango de fechas para generar el cierre fiscal (SP 5)."
            />
          )}
        </>
      )}
    </div>
  );
}

function AntiguedadSaldosPanel() {
  const fetcher = useCallback(() => antiguedadSaldos(), []);
  const { data, loading, error, refetch } = useApi(fetcher, []);
  const rows = useMemo(
    () => (Array.isArray(data) ? data : data?.items || []),
    [data],
  );

  const totalsByBucket = BUCKETS.map((bucket) => ({
    ...bucket,
    total: rows.reduce(
      (sum, row) => sum + (row[bucket.key] || row[bucket.label] || 0),
      0,
    ),
  }));

  return (
    <div>
      <div className="section-toolbar">
        <p className="muted">
          Cartera vencida clasificada en buckets (SP 7): Corriente, 1-30, 31-60
          y 90+ días.
        </p>
        <button className="icon-button" aria-label="Recargar" onClick={refetch}>
          <Icon name="refresh" size={18} />
        </button>
      </div>
      {loading && (
        <Spinner label="Consultando GET /reportes/antiguedad-saldos…" />
      )}
      {error && (
        <EmptyState title="No se pudo generar el reporte" description={error}>
          <button className="button secondary" onClick={refetch}>
            Reintentar
          </button>
        </EmptyState>
      )}
      {!loading && !error && (
        <>
          <div className="overview-stats compact-stats">
            {totalsByBucket.map((bucket) => (
              <article className="metric" key={bucket.key}>
                <span>{bucket.label}</span>
                <strong>{money(bucket.total)}</strong>
              </article>
            ))}
          </div>
          {rows.length > 0 ? (
            <table className="service-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Folio</th>
                  {BUCKETS.map((bucket) => (
                    <th key={bucket.key}>{bucket.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.folio || index}>
                    <td>{row.cliente}</td>
                    <td className="mono">{row.folio}</td>
                    {BUCKETS.map((bucket) => (
                      <td className="mono" key={bucket.key}>
                        {money(row[bucket.key] || 0)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState
              title="Sin cartera vencida"
              description="No hay saldos pendientes registrados."
            />
          )}
        </>
      )}
    </div>
  );
}

export default function ReportsPage() {
  const [tab, setTab] = useState("cierre");
  return (
    <section className="documents-panel">
      <div className="panel-toolbar">
        <div>
          <h2>Reportes fiscales</h2>
          <span>Cierre fiscal (SP 5) y antigüedad de saldos (SP 7)</span>
        </div>
      </div>
      <FilterTabs
        label="Tipo de reporte"
        options={[
          { value: "cierre", label: "Cierre fiscal" },
          { value: "antiguedad", label: "Antigüedad de saldos" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "cierre" ? <CierreFiscalPanel /> : <AntiguedadSaldosPanel />}
    </section>
  );
}
