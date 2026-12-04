import { useCallback, useMemo, useState } from "react";
import Icon from "../components/ui/Icon.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import useApi from "../hooks/useApi.js";
import { listAuditEvents } from "../api/audit.js";
import { dateTimeLabel, money } from "../utils/format.js";

export default function AuditPage() {
  const fetcher = useCallback(() => listAuditEvents(), []);
  const { data, loading, error, refetch } = useApi(fetcher, []);
  const events = useMemo(
    () => (Array.isArray(data) ? data : data?.items || []),
    [data],
  );
  const [expanded, setExpanded] = useState(null);

  return (
    <section className="documents-panel">
      <div className="panel-toolbar">
        <div>
          <h2>
            Auditoría inmutable{" "}
            <span className="count-pill">{events.length}</span>
          </h2>
          <span>
            FacturacionEventos (GSI1 TYPE#AUDIT) — DynamoDB, no editable
          </span>
        </div>
        <button className="icon-button" aria-label="Recargar" onClick={refetch}>
          <Icon name="refresh" size={18} />
        </button>
      </div>

      {loading && <Spinner label="Consultando GET /auditoria/eventos…" />}
      {error && (
        <EmptyState title="No se pudo cargar la auditoría" description={error}>
          <button className="button secondary" onClick={refetch}>
            Reintentar
          </button>
        </EmptyState>
      )}

      {!loading && !error && (
        <div className="audit-list">
          {events.map((event, index) => {
            const key = event.id_evento || event.id || index;
            const detail = event.detalle || {};
            return (
              <div className="audit-row" key={key}>
                <button
                  type="button"
                  className="audit-row-trigger"
                  onClick={() => setExpanded(expanded === key ? null : key)}
                >
                  <span className="mono audit-time">
                    {dateTimeLabel(event.fecha_hora || event.timestamp)}
                  </span>
                  <span className="audit-user">
                    {event.usuario || event.email}
                  </span>
                  <span className="audit-action">{event.accion}</span>
                  <StatusBadge status={event.estado} />
                  <Icon name="arrow" size={14} />
                </button>
                {expanded === key && (
                  <dl className="field-grid audit-detail">
                    <div className="field-row">
                      <dt>Folio</dt>
                      <dd className="mono">{detail.folio || "—"}</dd>
                    </div>
                    <div className="field-row">
                      <dt>Emisor</dt>
                      <dd>{detail.emisor || "—"}</dd>
                    </div>
                    <div className="field-row">
                      <dt>Receptor</dt>
                      <dd>{detail.receptor || "—"}</dd>
                    </div>
                    <div className="field-row">
                      <dt>Monto</dt>
                      <dd className="mono">
                        {detail.monto != null ? money(detail.monto) : "—"}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>
            );
          })}
          {!events.length && (
            <EmptyState
              title="Sin eventos registrados"
              description="Las acciones (LOGIN, EMISION_FACTURA, PAGO_PARCIAL, etc.) aparecerán aquí."
            />
          )}
        </div>
      )}
    </section>
  );
}
